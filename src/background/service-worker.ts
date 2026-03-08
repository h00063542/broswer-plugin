/**
 * 浏览器行为记录器 - Service Worker
 * 后台服务工作线程，处理消息路由和状态管理
 */

import { storageService, type Settings } from '@/services';
import { stateMachine } from '@/services';
import { exporterService } from '@/services';
import { createSession, addRecordToSession, removeRecordFromSession, updateSessionState } from '@/models/session';
import type { RecordingSession } from '@/models/session';
import type { ActionRecord } from '@/models/action-record';
import type { RecordingState } from '@/types/state';
import type { MessageType } from '@/types/messages';
import type { ExportFormat, AssertionType } from '@/types/action-types';
import { createAssertionMenus, getAssertionTypeFromMenuId, getMenuItemById } from '@/context-menu/assertion-menu';

// 当前会话（内存缓存）
let currentSession: RecordingSession | null = null;

// 待处理的断言信息
let pendingAssertion: {
  tabId: number;
  type: AssertionType;
  needsInput: boolean;
} | null = null;

/**
 * 初始化扩展
 */
async function initializeExtension() {
  console.log('浏览器行为记录器 - 初始化中...');

  // 设置点击图标时打开 Side Panel
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

  // 恢复会话状态
  currentSession = await storageService.getSession();
  if (currentSession) {
    stateMachine.setState(currentSession.state);
    console.log('恢复会话:', currentSession.name, '状态:', currentSession.state);
  }

  // 恢复待保存记录
  const pendingRecords = await storageService.recoverPendingRecords();
  if (pendingRecords.length > 0) {
    console.log('发现', pendingRecords.length, '条待恢复记录');
  }

  // 创建右键菜单
  createAssertionMenus();

  console.log('浏览器行为记录器已初始化');
}

// 扩展安装/更新时初始化
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('扩展安装/更新:', details.reason);
  await initializeExtension();
});

// Service Worker 启动时初始化
chrome.runtime.onStartup.addListener(async () => {
  await initializeExtension();
});

// 消息监听器
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const messageType = message.type as MessageType | string;
  console.log('收到消息:', messageType, '来自:', sender.tab?.id || 'popup');

  // 异步处理消息
  handleMessage(messageType, message.payload, sender)
    .then(response => sendResponse(response))
    .catch(error => {
      console.error('消息处理错误:', error);
      sendResponse({ success: false, error: error.message || '未知错误' });
    });

  // 返回 true 表示异步响应
  return true;
});

// 右键菜单点击处理
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;

  const menuId = info.menuItemId as string;
  console.log('右键菜单点击:', menuId);

  // 检查是否是断言菜单
  if (!menuId.startsWith('assert-')) return;

  const assertionType = getAssertionTypeFromMenuId(menuId);
  if (!assertionType) return;

  const menuItem = getMenuItemById(menuId);
  if (!menuItem) return;

  // 获取被点击的元素信息
  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: 'GET_CLICKED_ELEMENT',
      payload: {},
    });

    if (!response.success || !response.data) {
      console.warn('无法获取元素信息');
      return;
    }

    const elementInfo = response.data;

    // 如果需要用户输入，保存待处理状态并通知 popup
    if (menuItem.needsInput) {
      pendingAssertion = {
        tabId: tab.id,
        type: assertionType,
        needsInput: true,
      };

      // 打开 popup 并发送断言请求
      // 由于 Chrome 限制，无法直接打开 popup，改用通知方式
      // 这里我们直接添加断言，对于需要输入的类型，使用元素的当前值
      let expectedValue = '';
      let attributeName = '';

      if (assertionType === 'text') {
        expectedValue = elementInfo.textContent || elementInfo.innerText || '';
      } else if (assertionType === 'attribute') {
        // 默认检查 class 属性
        attributeName = 'class';
        expectedValue = elementInfo.classList?.join(' ') || '';
      } else if (assertionType === 'url') {
        expectedValue = tab.url || '';
      }

      await addAssertionRecord(assertionType, elementInfo, expectedValue, attributeName, tab.url || '', tab.title || '');
    } else {
      // 直接添加断言
      await addAssertionRecord(assertionType, elementInfo, undefined, undefined, tab.url || '', tab.title || '');
    }
  } catch (error) {
    console.error('处理断言失败:', error);
  }
});

/**
 * 添加断言记录
 */
async function addAssertionRecord(
  assertionType: AssertionType,
  elementInfo: unknown,
  expectedValue?: string,
  attributeName?: string,
  pageUrl = '',
  pageTitle = ''
) {
  if (!currentSession) {
    console.warn('没有活动会话，无法添加断言');
    return;
  }

  const record: ActionRecord = {
    id: crypto.randomUUID(),
    type: 'assertion',
    element: elementInfo as ActionRecord['element'],
    data: {
      assertionType,
      expectedValue,
      attributeName,
      description: getAssertionDescription(assertionType, expectedValue, attributeName),
    },
    timestamp: Date.now(),
    pageUrl,
    pageTitle,
  };

  // 添加到会话
  currentSession = addRecordToSession(currentSession, record);
  await storageService.saveSession(currentSession);

  console.log('断言已添加:', assertionType, expectedValue);
}

/**
 * 获取断言描述
 */
function getAssertionDescription(
  type: AssertionType,
  expectedValue?: string,
  attributeName?: string
): string {
  switch (type) {
    case 'exists':
      return '验证元素存在';
    case 'visible':
      return '验证元素可见';
    case 'text':
      return `验证文本内容: "${expectedValue || ''}"`;
    case 'attribute':
      return `验证属性 ${attributeName}="${expectedValue || ''}"`;
    case 'url':
      return `验证 URL: "${expectedValue || ''}"`;
    default:
      return '断言';
  }
}

/**
 * 处理消息
 */
async function handleMessage(
  type: MessageType | string,
  payload: unknown,
  _sender: chrome.runtime.MessageSender
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  switch (type) {
    // ==================== 状态查询 ====================
    case 'GET_STATE':
      return handleGetState();

    case 'GET_RECORDS':
      return handleGetRecords(payload as { offset?: number; limit?: number });

    case 'GET_SETTINGS':
      return handleGetSettings();

    // ==================== 录制控制 ====================
    case 'RECORDING_START':
      return handleRecordingStart(payload as { append?: boolean });

    case 'RECORDING_PAUSE':
      return handleRecordingPause();

    case 'RECORDING_RESUME':
      return handleRecordingResume();

    case 'RECORDING_STOP':
      return handleRecordingStop();

    case 'RECORDING_CLEAR':
      return handleRecordingClear();

    // ==================== 数据操作 ====================
    case 'ADD_RECORD':
      return handleAddRecord(payload as { record: Omit<ActionRecord, 'id'> });

    case 'DELETE_RECORD':
      return handleDeleteRecord(payload as { recordId: string });

    case 'ADD_ASSERTION':
      return handleAddAssertion(payload as {
        assertionType: AssertionType;
        elementInfo: unknown;
        expectedValue?: string;
        attributeName?: string;
        pageUrl: string;
        pageTitle: string;
      });

    case 'UPDATE_SETTINGS':
      return handleUpdateSettings(payload as { settings: Partial<Settings> });

    // ==================== 导出 ====================
    case 'EXPORT_JSON':
      return handleExport('json');

    case 'EXPORT_PLAYWRIGHT':
      return handleExport('playwright');

    case 'EXPORT_PUPPETEER':
      return handleExport('puppeteer');

    // ==================== 断言相关 ====================
    case 'GET_PENDING_ASSERTION':
      return { success: true, data: pendingAssertion };

    case 'CLEAR_PENDING_ASSERTION':
      pendingAssertion = null;
      return { success: true };

    // ==================== 恢复相关 ====================
    case 'CHECK_PENDING_RECOVERY':
      return handleCheckPendingRecovery();

    case 'RECOVER_PENDING_RECORDS':
      return handleRecoverPendingRecords();

    case 'CLEAR_PENDING_RECORDS':
      return handleClearPendingRecords();

    // ==================== 悬浮面板 ====================
    case 'TOGGLE_FLOATING_PANEL':
      return handleToggleFloatingPanel();

    default:
      return { success: false, error: `未知消息类型: ${type}` };
  }
}

// ==================== 处理函数实现 ====================

async function handleGetState() {
  return {
    success: true,
    data: {
      state: stateMachine.getState(),
      session: currentSession,
      recordCount: currentSession?.recordCount || 0,
    },
  };
}

async function handleGetRecords(payload: { offset?: number; limit?: number } = {}) {
  const { offset = 0, limit = 100 } = payload;

  if (!currentSession) {
    return { success: true, data: { records: [], total: 0, hasMore: false } };
  }

  const records = currentSession.records.slice(offset, offset + limit);
  return {
    success: true,
    data: {
      records,
      total: currentSession.recordCount,
      hasMore: offset + limit < currentSession.recordCount,
    },
  };
}

async function handleGetSettings() {
  const settings = await storageService.getSettings();
  return { success: true, data: settings };
}

async function handleRecordingStart(payload: { append?: boolean } = {}) {
  const { append = false } = payload;

  // 检查状态转换是否有效
  const result = stateMachine.transition('start');
  if (!result.success) {
    return { success: false, error: result.error };
  }

  // 获取当前标签页信息
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const startUrl = tab?.url || 'about:blank';

  // 创建或恢复会话
  if (!append || !currentSession) {
    currentSession = createSession({ startUrl });
  } else {
    currentSession = updateSessionState(currentSession, 'recording');
  }

  // 保存会话
  await storageService.saveSession(currentSession);

  // 启动自动保存
  const settings = await storageService.getSettings();
  if (settings.autoSave) {
    storageService.startAutoSave(settings.autoSaveInterval);
  }

  // 通知所有标签页
  await broadcastStateChange(result.previousState, 'recording');

  return {
    success: true,
    data: {
      sessionId: currentSession.id,
      startTime: currentSession.startTime,
    },
  };
}

async function handleRecordingPause() {
  const result = stateMachine.transition('pause');
  if (!result.success) {
    return { success: false, error: result.error };
  }

  if (currentSession) {
    currentSession = updateSessionState(currentSession, 'paused');
    await storageService.saveSession(currentSession);
  }

  await broadcastStateChange(result.previousState, 'paused');

  return {
    success: true,
    data: {
      pausedAt: Date.now(),
      recordCount: currentSession?.recordCount || 0,
    },
  };
}

async function handleRecordingResume() {
  const result = stateMachine.transition('resume');
  if (!result.success) {
    return { success: false, error: result.error };
  }

  if (currentSession) {
    currentSession = updateSessionState(currentSession, 'recording');
    await storageService.saveSession(currentSession);
  }

  await broadcastStateChange(result.previousState, 'recording');

  return {
    success: true,
    data: { resumedAt: Date.now() },
  };
}

async function handleRecordingStop() {
  const result = stateMachine.transition('stop');
  if (!result.success) {
    return { success: false, error: result.error };
  }

  // 停止自动保存
  storageService.stopAutoSave();

  // 刷新待保存记录
  await storageService.flushPendingRecords();

  if (currentSession) {
    currentSession = updateSessionState(currentSession, 'stopped');
    await storageService.saveSession(currentSession);
  }

  await broadcastStateChange(result.previousState, 'stopped');

  return {
    success: true,
    data: { session: currentSession },
  };
}

async function handleRecordingClear() {
  const result = stateMachine.transition('clear');
  if (!result.success) {
    return { success: false, error: result.error };
  }

  // 停止自动保存
  storageService.stopAutoSave();

  // 刷新待保存记录
  await storageService.flushPendingRecords();

  // 清除存储
  await storageService.clearSession();
  
  // 清除页面内容
  await storageService.clearPageContents();
  
  currentSession = null;

  await broadcastStateChange(result.previousState, 'idle');

  return { success: true };
}

async function handleAddRecord(payload: { 
  record: Omit<ActionRecord, 'id'>; 
  pageContent?: { id: string; textContent: string; url: string; title: string };
}) {
  if (!currentSession || !stateMachine.isRecording()) {
    return { success: false, error: '当前未在录制状态' };
  }

  // 检查记录数量限制
  const settings = await storageService.getSettings();
  if (currentSession.recordCount >= settings.maxRecords) {
    return { success: false, error: '已达到最大记录数量限制' };
  }

  // 如果有新的页面内容，存储它
  if (payload.pageContent) {
    await storageService.savePageContent(payload.pageContent);
  }

  // 创建完整记录
  const record: ActionRecord = {
    ...payload.record,
    id: crypto.randomUUID(),
    timestamp: Date.now(),
  } as ActionRecord;

  // 添加到待保存队列
  storageService.addPendingRecord(record);

  // 更新内存中的会话
  currentSession = addRecordToSession(currentSession, record);

  // 广播记录数更新
  await broadcastRecordCount(currentSession.recordCount);

  return {
    success: true,
    data: {
      recordId: record.id,
      recordCount: currentSession.recordCount,
    },
  };
}

async function handleDeleteRecord(payload: { recordId: string }) {
  if (!currentSession) {
    return { success: false, error: '没有活动会话' };
  }

  currentSession = removeRecordFromSession(currentSession, payload.recordId);
  await storageService.saveSession(currentSession);

  return {
    success: true,
    data: { recordCount: currentSession.recordCount },
  };
}

async function handleAddAssertion(payload: {
  assertionType: AssertionType;
  elementInfo: unknown;
  expectedValue?: string;
  attributeName?: string;
  pageUrl: string;
  pageTitle: string;
}) {
  if (!currentSession) {
    return { success: false, error: '没有活动会话' };
  }

  await addAssertionRecord(
    payload.assertionType,
    payload.elementInfo,
    payload.expectedValue,
    payload.attributeName,
    payload.pageUrl,
    payload.pageTitle
  );

  return {
    success: true,
    data: { recordCount: currentSession.recordCount },
  };
}

async function handleUpdateSettings(payload: { settings: Partial<Settings> }) {
  const success = await storageService.saveSettings(payload.settings);
  return { success };
}

async function handleExport(format: ExportFormat) {
  if (!currentSession) {
    return { success: false, error: '没有可导出的记录' };
  }

  try {
    // 获取页面内容用于导出
    const pageContents = await storageService.getPageContents();
    const { content, filename } = exporterService.export(currentSession, format, {}, pageContents);
    return {
      success: true,
      data: { content, filename },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '导出失败',
    };
  }
}

/**
 * 广播状态变更到所有标签页和扩展页面
 */
async function broadcastStateChange(
  previousState: RecordingState,
  currentState: RecordingState
) {
  const message = {
    type: 'STATE_CHANGED',
    payload: {
      previousState,
      currentState,
      recordCount: currentSession?.recordCount || 0,
      timestamp: Date.now(),
    },
    source: 'background',
  };

  // 向所有标签页发送（content scripts）
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, message);
      } catch {
        // 忽略无法发送消息的标签页（如 chrome:// 页面）
      }
    }
  }

  // 向扩展页面发送（Side Panel、Popup 等）
  try {
    await chrome.runtime.sendMessage(message);
  } catch {
    // 忽略没有监听器的情况
  }
}

/**
 * 检查待恢复记录
 */
async function handleCheckPendingRecovery() {
  try {
    const pendingRecords = await storageService.recoverPendingRecords();
    
    if (pendingRecords.length > 0) {
      // 获取最后保存时间
      const result = await chrome.storage.local.get('lastSave');
      const lastSaveTime = result.lastSave || Date.now();

      return {
        success: true,
        data: {
          hasPending: true,
          pendingCount: pendingRecords.length,
          lastSaveTime,
        },
      };
    }

    return {
      success: true,
      data: {
        hasPending: false,
        pendingCount: 0,
        lastSaveTime: 0,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '检查恢复状态失败',
    };
  }
}

/**
 * 恢复待保存记录
 */
async function handleRecoverPendingRecords() {
  try {
    const pendingRecords = await storageService.recoverPendingRecords();
    
    if (pendingRecords.length === 0) {
      return { success: true, data: { recoveredCount: 0 } };
    }

    // 如果没有当前会话，创建一个新的
    if (!currentSession) {
      currentSession = createSession({ startUrl: 'about:blank' });
    }

    // 添加恢复的记录到会话
    for (const record of pendingRecords) {
      currentSession = addRecordToSession(currentSession, record);
    }

    // 保存会话
    await storageService.saveSession(currentSession);

    // 清除临时记录
    await chrome.storage.local.remove('pending');

    return {
      success: true,
      data: { recoveredCount: pendingRecords.length },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '恢复记录失败',
    };
  }
}

/**
 * 清除待恢复记录
 */
async function handleClearPendingRecords() {
  try {
    await chrome.storage.local.remove('pending');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '清除待恢复记录失败',
    };
  }
}

/**
 * 广播记录数更新到所有标签页和扩展页面
 */
async function broadcastRecordCount(recordCount: number) {
  const message = {
    type: 'RECORD_ADDED',
    payload: {
      recordCount,
      timestamp: Date.now(),
    },
    source: 'background',
  };

  // 向所有标签页发送（content scripts）
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, message);
      } catch {
        // 忽略无法发送消息的标签页
      }
    }
  }

  // 向扩展页面发送（Side Panel、Popup 等）
  try {
    await chrome.runtime.sendMessage(message);
  } catch {
    // 忽略没有监听器的情况
  }
}

/**
 * 切换悬浮面板显示状态
 */
async function handleToggleFloatingPanel() {
  try {
    // 向当前活动标签页发送切换消息
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab?.id) {
      return { success: false, error: '未找到活动标签页' };
    }

    const response = await chrome.tabs.sendMessage(tab.id, {
      type: 'TOGGLE_FLOATING_PANEL',
    });

    return {
      success: true,
      data: { visible: response?.visible ?? true },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '切换悬浮面板失败',
    };
  }
}

export {};
