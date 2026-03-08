/**
 * 浏览器行为记录器 - 内容脚本
 * 负责捕获用户在页面上的操作
 */

import type { RecordingState } from '@/types/state';
import type { ActionType } from '@/types/action-types';
import { generateSelector, generateXPath, getElementInfo, type SimpleElementInfo } from '@/utils/element-selector';
import type { ActionRecord, ScrollData, KeyData, InputData, NavigateData, UploadData, DragData, ActionData } from '@/models/action-record';
import { initFloatingPanel, updateRecordCount } from './floating-panel/index';
import { getPageTextContent } from '@/utils/html-to-text';

/** 当前录制状态 */
let currentState: RecordingState = 'idle';

/** 当前记录数 */
let currentRecordCount = 0;

/** 最近右键点击的元素信息 */
let lastClickedElementInfo: SimpleElementInfo | null = null;

/** 滚动防抖定时器 */
let scrollDebounceTimer: ReturnType<typeof setTimeout> | null = null;

/** 最后滚动位置 */
let lastScrollPosition = { x: 0, y: 0 };

/** 输入防抖定时器 */
let inputDebounceTimer: ReturnType<typeof setTimeout> | null = null;

/** 输入缓存 */
let pendingInput: { element: Element; value: string } | null = null;

/** 拖拽状态 */
let dragState: {
  element: Element;
  startX: number;
  startY: number;
} | null = null;

/** 待发送记录缓冲区（用于批量发送） */
let recordBuffer: Omit<ActionRecord, 'id'>[] = [];

/** 批量发送定时器 */
let batchSendTimer: ReturnType<typeof setTimeout> | null = null;

/** 批量发送配置 */
const BATCH_CONFIG = {
  maxRecords: 10,      // 最大缓冲记录数
  flushInterval: 5000, // 批量发送间隔（毫秒）
};

/** 页面内容缓存（用于去重） */
let lastPageContentId: string | null = null;

/** 事件监听器配置 */
const EVENT_OPTIONS = { capture: true, passive: true };

/** iframe 信息 */
interface IFrameContext {
  isInIframe: boolean;
  isCrossOrigin: boolean;
  frameSelector?: string;
}

/** 获取当前 iframe 上下文 */
function getIFrameContext(): IFrameContext {
  const isInIframe = window !== window.top;
  
  if (!isInIframe) {
    return { isInIframe: false, isCrossOrigin: false };
  }

  // 检测是否跨域
  let isCrossOrigin = false;
  let frameSelector: string | undefined;

  try {
    // 尝试访问父窗口，如果跨域会抛出异常
    const parentDoc = window.parent.document;
    
    // 查找当前 iframe 的选择器
    const iframes = parentDoc.querySelectorAll('iframe');
    for (const iframe of iframes) {
      try {
        if (iframe.contentWindow === window) {
          frameSelector = generateSelector(iframe);
          break;
        }
      } catch {
        // 忽略跨域错误
      }
    }
  } catch {
    isCrossOrigin = true;
  }

  return { isInIframe, isCrossOrigin, frameSelector };
}

/**
 * 初始化内容脚本
 */
async function init() {
  const iframeContext = getIFrameContext();
  
  if (iframeContext.isCrossOrigin) {
    console.log('浏览器行为记录器 - 跨域 iframe，无法记录内部操作');
    return;
  }

  console.log('浏览器行为记录器 - 内容脚本已加载', 
    iframeContext.isInIframe ? '(iframe 内)' : '(主框架)');

  // 监听来自 Service Worker 的消息
  chrome.runtime.onMessage.addListener(handleMessage);

  // 监听右键点击，保存目标元素
  document.addEventListener('contextmenu', onContextMenu, true);

  // 注册事件监听器
  registerEventListeners();

  // 初始化悬浮面板（仅在主框架中显示）
  if (!iframeContext.isInIframe) {
    initFloatingPanel();
  }

  // 启动批量发送定时器
  startBatchSendTimer();

  // 页面卸载时刷新缓冲区
  window.addEventListener('beforeunload', flushRecordBuffer);

  // 从 Service Worker 同步当前录制状态
  await syncRecordingState();

  // 如果正在录制，记录页面导航事件
  if (currentState === 'recording') {
    recordPageNavigation();
  }
}

/**
 * 从 Service Worker 同步录制状态
 */
async function syncRecordingState() {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_STATE' });
    if (response.success && response.data) {
      currentState = response.data.state;
      currentRecordCount = response.data.recordCount || 0;
      console.log('同步录制状态:', currentState, '记录数:', currentRecordCount);
      
      // 更新悬浮面板显示
      updateRecordCount(currentRecordCount);
    }
  } catch (error) {
    console.warn('同步状态失败:', error);
  }
}

/**
 * 记录页面导航事件
 */
function recordPageNavigation() {
  // 记录页面加载作为导航事件
  sendRecordImmediate('navigate', null, {
    url: window.location.href,
    navigationType: 'pageload',
  });
  console.log('记录页面导航:', window.location.href);
}

/**
 * 启动批量发送定时器
 */
function startBatchSendTimer() {
  if (batchSendTimer) {
    clearInterval(batchSendTimer);
  }
  
  batchSendTimer = setInterval(() => {
    if (recordBuffer.length > 0) {
      flushRecordBuffer();
    }
  }, BATCH_CONFIG.flushInterval);
}

/**
 * 刷新记录缓冲区
 */
async function flushRecordBuffer() {
  if (recordBuffer.length === 0) return;

  const records = [...recordBuffer];
  recordBuffer = [];

  // 逐条发送（Service Worker 会处理批量保存）
  for (const record of records) {
    try {
      await chrome.runtime.sendMessage({
        type: 'ADD_RECORD',
        payload: { record },
      });
    } catch (error) {
      console.error('发送记录错误:', error);
      // 失败的记录放回缓冲区
      recordBuffer.push(record);
    }
  }
}

/**
 * 处理来自 Service Worker 的消息
 */
function handleMessage(
  message: { type: string; payload?: unknown },
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void
): boolean {
  console.log('内容脚本收到消息:', message.type);

  switch (message.type) {
    case 'STATE_CHANGED': {
      const payload = message.payload as { currentState: RecordingState; recordCount?: number };
      const previousState = currentState;
      currentState = payload.currentState;
      
      if (payload.recordCount !== undefined) {
        currentRecordCount = payload.recordCount;
        updateRecordCount(currentRecordCount);
      }

      // 状态变为非录制时，立即刷新缓冲区
      if (previousState === 'recording' && currentState !== 'recording') {
        flushRecordBuffer();
      }

      console.log('录制状态变更:', currentState);
      return false; // 不需要异步响应
    }

    case 'RECORD_ADDED': {
      const payload = message.payload as { recordCount: number };
      currentRecordCount = payload.recordCount;
      updateRecordCount(currentRecordCount);
      return false; // 不需要异步响应
    }

    case 'GET_CLICKED_ELEMENT': {
      // 返回最近右键点击的元素信息
      sendResponse({
        success: !!lastClickedElementInfo,
        data: lastClickedElementInfo,
      });
      return true;
    }

    case 'PING': {
      sendResponse({ success: true, data: 'pong' });
      return true;
    }

    default:
      // 不处理的消息类型，让其他监听器（如 floating-panel）处理
      return false;
  }
}

/**
 * 右键菜单事件处理
 */
function onContextMenu(event: MouseEvent) {
  const target = event.target as Element;
  if (!target) return;

  lastClickedElementInfo = getElementInfo(target);

  console.log('保存右键点击元素:', lastClickedElementInfo);
}

/**
 * 注册事件监听器
 */
function registerEventListeners() {
  // 点击事件
  document.addEventListener('click', onClickEvent, EVENT_OPTIONS);
  document.addEventListener('dblclick', onDblClickEvent, EVENT_OPTIONS);

  // 输入事件
  document.addEventListener('input', onInputEvent, EVENT_OPTIONS);
  document.addEventListener('change', onChangeEvent, EVENT_OPTIONS);

  // 键盘事件
  document.addEventListener('keydown', onKeyDownEvent, EVENT_OPTIONS);

  // 滚动事件
  document.addEventListener('scroll', onScrollEvent, EVENT_OPTIONS);

  // 拖拽事件
  document.addEventListener('dragstart', onDragStart, EVENT_OPTIONS);
  document.addEventListener('dragend', onDragEnd, EVENT_OPTIONS);

  // 表单提交
  document.addEventListener('submit', onFormSubmit, EVENT_OPTIONS);

  // 文件上传
  document.addEventListener('change', onFileUpload, EVENT_OPTIONS);

  // 导航变化
  window.addEventListener('popstate', onNavigate, false);
}

/**
 * 检查是否应该记录
 */
function shouldRecord(): boolean {
  return currentState === 'recording';
}

/**
 * 添加记录到缓冲区
 */
function addToBuffer(type: ActionType, element: Element | null, data?: ActionData) {
  if (!shouldRecord()) return;

  const iframeContext = getIFrameContext();
  
  let elementInfo: ActionRecord['element'] | undefined;
  
  if (element) {
    const baseInfo = getElementInfo(element) as unknown as ActionRecord['element'];
    if (iframeContext.isInIframe && baseInfo) {
      elementInfo = {
        ...baseInfo,
        frameInfo: {
          isInIframe: true,
          frameSelector: iframeContext.frameSelector,
        },
      } as ActionRecord['element'];
    } else {
      elementInfo = baseInfo;
    }
  }
  
  const record: Omit<ActionRecord, 'id'> = {
    type,
    element: elementInfo,
    data,
    timestamp: Date.now(),
    pageUrl: window.location.href,
    pageTitle: document.title,
  };

  recordBuffer.push(record);

  // 如果缓冲区满了，立即发送
  if (recordBuffer.length >= BATCH_CONFIG.maxRecords) {
    flushRecordBuffer();
  }
}

/**
 * 发送操作记录到 Service Worker（立即发送，用于重要操作）
 */
async function sendRecordImmediate(type: ActionType, element: Element | null, data?: ActionData) {
  if (!shouldRecord()) return;

  // 捕获页面内容
  const { textContent, contentId } = getPageTextContent();
  const isNewContent = contentId !== lastPageContentId;
  
  // 更新缓存
  if (isNewContent) {
    lastPageContentId = contentId;
  }

  const now = Date.now();
  const record: Omit<ActionRecord, 'id'> = {
    type,
    element: element ? getElementInfo(element) as unknown as ActionRecord['element'] : undefined,
    data,
    timestamp: now,
    timeFormatted: new Date(now).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    pageUrl: window.location.href,
    pageTitle: document.title,
    pageContentId: contentId,
  };

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'ADD_RECORD',
      payload: { 
        record,
        // 只有内容变化时才发送完整内容
        pageContent: isNewContent ? {
          id: contentId,
          textContent,
          url: window.location.href,
          title: document.title,
        } : undefined,
      },
    });

    if (!response.success) {
      console.warn('发送记录失败:', response.error);
    }
  } catch (error) {
    console.error('发送记录错误:', error);
  }
}

/**
 * 点击事件处理
 */
function onClickEvent(event: MouseEvent) {
  if (!shouldRecord()) return;

  // 忽略右键和中键
  if (event.button !== 0) return;

  const target = event.target as Element;
  if (!target) return;

  // 检查是否是可以忽略的元素
  if (shouldIgnoreElement(target)) return;

  // 点击事件立即发送
  sendRecordImmediate('click', target, {
    x: event.clientX,
    y: event.clientY,
    modifiers: {
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey,
    },
  });
}

/**
 * 双击事件处理
 */
function onDblClickEvent(event: MouseEvent) {
  if (!shouldRecord()) return;

  const target = event.target as Element;
  if (!target || shouldIgnoreElement(target)) return;

  sendRecordImmediate('dblclick', target, {
    x: event.clientX,
    y: event.clientY,
  });
}

/**
 * 输入事件处理（带防抖）
 */
function onInputEvent(event: Event) {
  if (!shouldRecord()) return;

  const target = event.target as HTMLInputElement | HTMLTextAreaElement;
  if (!target) return;

  // 跳过特定类型的输入
  const inputType = target.getAttribute('type');
  if (inputType === 'file') return; // 文件上传单独处理

  // 防抖处理
  pendingInput = { element: target, value: target.value };

  if (inputDebounceTimer) {
    clearTimeout(inputDebounceTimer);
  }

  inputDebounceTimer = setTimeout(() => {
    if (pendingInput) {
      const data: InputData = {
        value: pendingInput.value,
        inputType: pendingInput.element.getAttribute('type') || 'text',
      };
      // 输入使用缓冲发送
      addToBuffer('input', pendingInput.element, data);
      pendingInput = null;
    }
  }, 500); // 500ms 防抖
}

/**
 * 值变化事件处理
 */
function onChangeEvent(event: Event) {
  if (!shouldRecord()) return;

  const target = event.target as HTMLInputElement | HTMLSelectElement;
  if (!target) return;

  // 处理下拉选择框
  if (target.tagName === 'SELECT') {
    const select = target as HTMLSelectElement;
    addToBuffer('change', target, {
      value: select.value,
      inputType: 'select',
    });
    return;
  }

  // 处理复选框和单选框
  const inputType = target.getAttribute('type');
  if (inputType === 'checkbox' || inputType === 'radio') {
    addToBuffer('change', target, {
      value: target.value,
      inputType,
    });
  }
}

/**
 * 键盘事件处理
 */
function onKeyDownEvent(event: KeyboardEvent) {
  if (!shouldRecord()) return;

  // 只记录特殊按键组合
  if (!event.ctrlKey && !event.altKey && !event.metaKey) {
    // 忽略普通输入键（由 input 事件处理）
    if (event.key.length === 1 && !event.ctrlKey) return;
    
    // 只记录功能键
    const functionKeys = ['Enter', 'Escape', 'Tab', 'Backspace', 'Delete', 
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Home', 'End', 'PageUp', 'PageDown', 'F1', 'F2', 'F3', 'F4', 
      'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'];
    if (!functionKeys.includes(event.key)) return;
  }

  const data: KeyData = {
    key: event.key,
    code: event.code,
    modifiers: {
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey,
    },
  };

  // 快捷键立即发送
  sendRecordImmediate('keydown', event.target as Element, data);
}

/**
 * 滚动事件处理（带防抖）
 */
function onScrollEvent() {
  if (!shouldRecord()) return;

  if (scrollDebounceTimer) {
    clearTimeout(scrollDebounceTimer);
  }

  scrollDebounceTimer = setTimeout(() => {
    const currentX = window.scrollX || document.documentElement.scrollLeft;
    const currentY = window.scrollY || document.documentElement.scrollTop;

    // 计算滚动距离
    const deltaX = currentX - lastScrollPosition.x;
    const deltaY = currentY - lastScrollPosition.y;

    // 只记录有意义的滚动（阈值 100px）
    if (Math.abs(deltaX) > 100 || Math.abs(deltaY) > 100) {
      const data: ScrollData = {
        scrollTop: currentY,
        scrollLeft: currentX,
        direction: deltaY > 0 ? 'down' : deltaY < 0 ? 'up' : deltaX > 0 ? 'right' : 'left',
        distance: Math.max(Math.abs(deltaX), Math.abs(deltaY)),
      };

      // 滚动使用缓冲发送
      addToBuffer('scroll', document.documentElement, data);
    }

    lastScrollPosition = { x: currentX, y: currentY };
  }, 100); // 100ms 防抖
}

/**
 * 拖拽开始事件
 */
function onDragStart(event: DragEvent) {
  if (!shouldRecord()) return;

  const target = event.target as Element;
  if (!target) return;

  dragState = {
    element: target,
    startX: event.clientX,
    startY: event.clientY,
  };
}

/**
 * 拖拽结束事件
 */
function onDragEnd(event: DragEvent) {
  if (!shouldRecord() || !dragState) return;

  const data: DragData = {
    startX: dragState.startX,
    startY: dragState.startY,
    endX: event.clientX,
    endY: event.clientY,
    targetElement: event.target !== dragState.element 
      ? getElementInfo(event.target as Element) as unknown as DragData['targetElement']
      : undefined,
  };

  // 拖拽立即发送
  sendRecordImmediate('drag', dragState.element, data);
  dragState = null;
}

/**
 * 表单提交事件
 */
function onFormSubmit(event: Event) {
  if (!shouldRecord()) return;

  const form = event.target as HTMLFormElement;
  if (!form) return;

  // 表单提交立即发送
  sendRecordImmediate('submit', form, {
    action: form.action,
    method: form.method,
  });
}

/**
 * 文件上传事件
 */
function onFileUpload(event: Event) {
  if (!shouldRecord()) return;

  const target = event.target as HTMLInputElement;
  if (!target || target.type !== 'file') return;

  const files = target.files;
  if (!files || files.length === 0) return;

  const data: UploadData = {
    fileNames: Array.from(files).map(f => f.name),
    fileCount: files.length,
  };

  // 文件上传立即发送
  sendRecordImmediate('upload', target, data);
}

/**
 * 导航事件
 */
function onNavigate() {
  if (!shouldRecord()) return;

  // 导航前先刷新缓冲区
  flushRecordBuffer();

  const data: NavigateData = {
    url: window.location.href,
    navigationType: 'popstate',
  };

  sendRecordImmediate('navigate', null, data);
}

/**
 * 检查是否应该忽略某个元素
 */
function shouldIgnoreElement(element: Element): boolean {
  // 忽略扩展自身的 UI 元素
  if (element.closest('[data-browser-recorder-ignore]')) return true;

  return false;
}

// 初始化
init();

// 导出工具函数供其他模块使用
export { generateSelector, generateXPath };
