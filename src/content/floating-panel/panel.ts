/**
 * 悬浮面板核心类
 * 管理面板的生命周期和交互
 */

import type { RecordingState } from '@/types/state';
import { getPanelStyles } from './styles';
import { getPanelTemplate } from './template';
import {
  getState,
  setRecordingState,
  setRecordCount,
  isMinimized,
  setMinimized,
  isVisible,
  setVisible,
  loadPersistedState,
  getRecordCount,
} from './state';
import {
  loadPosition,
  handleDragStart,
  setPositionUpdateCallback,
  initPositionManager,
  destroyPositionManager,
} from './position';
import { initKeyboardShortcuts, destroyKeyboardShortcuts } from './keyboard';

/** DOM 元素 */
let panelRoot: HTMLElement | null = null;
let shadowRoot: ShadowRoot | null = null;

/** 防抖状态 */
let isProcessing = false;

/** 离线状态 */
let isOffline = false;

/**
 * 初始化悬浮面板
 */
export function initFloatingPanel(): void {
  // 检查是否已存在
  if (document.getElementById('browser-recorder-panel')) {
    return;
  }

  // 加载持久化状态
  loadPersistedState();

  // 创建容器
  panelRoot = document.createElement('div');
  panelRoot.id = 'browser-recorder-panel';
  panelRoot.setAttribute('data-browser-recorder-ignore', 'true');

  // 使用 Shadow DOM 隔离样式
  shadowRoot = panelRoot.attachShadow({ mode: 'closed' });

  // 注入样式和内容
  shadowRoot.innerHTML = getPanelStyles() + getPanelTemplate();

  // 添加到页面
  document.body.appendChild(panelRoot);

  // 初始化位置
  const position = loadPosition();
  updatePanelPosition(position.x, position.y);

  // 设置位置更新回调
  setPositionUpdateCallback(updatePanelPosition);

  // 初始化位置管理器
  initPositionManager();

  // 绑定事件
  bindEvents();

  // 初始化快捷键
  initKeyboardShortcuts(toggleVisibility);

  // 同步状态
  syncState();

  // 应用初始可见性
  if (!isVisible()) {
    hidePanel();
  }

  // 应用初始最小化状态
  if (isMinimized()) {
    applyMinimizedState(true);
  }

  console.log('悬浮控制面板已初始化');
}

/**
 * 销毁悬浮面板
 */
export function destroyFloatingPanel(): void {
  destroyPositionManager();
  destroyKeyboardShortcuts();
  
  if (panelRoot) {
    panelRoot.remove();
    panelRoot = null;
    shadowRoot = null;
  }
}

/**
 * 绑定事件
 */
function bindEvents(): void {
  if (!shadowRoot) return;

  const panel = shadowRoot.getElementById('floatingPanel');
  const header = shadowRoot.getElementById('panelHeader');
  const btnMinimize = shadowRoot.getElementById('btnMinimize');
  const btnClose = shadowRoot.getElementById('btnClose');
  const btnRecord = shadowRoot.getElementById('btnRecord');
  const btnPause = shadowRoot.getElementById('btnPause');
  const btnStop = shadowRoot.getElementById('btnStop');

  // 拖拽事件
  header?.addEventListener('mousedown', (e) => {
    if (panel) {
      handleDragStart(e, panel.getBoundingClientRect());
    }
  });

  // 最小化
  btnMinimize?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMinimize();
  });

  // 关闭
  btnClose?.addEventListener('click', (e) => {
    e.stopPropagation();
    hidePanel();
  });

  // 点击最小化状态的面板展开
  panel?.addEventListener('click', () => {
    if (isMinimized()) {
      toggleMinimize();
    }
  });

  // 录制控制
  btnRecord?.addEventListener('click', (e) => {
    e.stopPropagation();
    handleRecordClick();
  });
  btnPause?.addEventListener('click', (e) => {
    e.stopPropagation();
    handlePauseClick();
  });
  btnStop?.addEventListener('click', (e) => {
    e.stopPropagation();
    handleStopClick();
  });

  // 监听来自 Service Worker 的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    return handleMessage(message, sender, sendResponse);
  });
}

/**
 * 更新面板位置
 */
function updatePanelPosition(x: number, y: number): void {
  const panel = shadowRoot?.getElementById('floatingPanel');
  if (panel) {
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
  }
}

/**
 * 同步状态
 */
async function syncState(): Promise<void> {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_STATE' });
    if (response.success && response.data) {
      setRecordingState(response.data.state);
      setRecordCount(response.data.recordCount || 0);
      updateUI();
    }
  } catch (error) {
    console.warn('同步状态失败:', error);
  }
}

/**
 * 处理来自 Service Worker 的消息
 */
function handleMessage(
  message: { type: string; payload?: unknown },
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response?: unknown) => void
): boolean {
  if (message.type === 'STATE_CHANGED') {
    const payload = message.payload as { currentState: RecordingState; recordCount?: number };
    setRecordingState(payload.currentState);
    if (payload.recordCount !== undefined) {
      setRecordCount(payload.recordCount);
    }
    updateUI();
  } else if (message.type === 'RECORD_ADDED') {
    const payload = message.payload as { recordCount: number };
    setRecordCount(payload.recordCount);
    updateRecordCountUI();
  } else if (message.type === 'TOGGLE_FLOATING_PANEL') {
    toggleVisibility();
    sendResponse({ visible: isVisible() });
    return true;
  }
  return false;
}

/**
 * 更新 UI
 */
function updateUI(): void {
  if (!shadowRoot) return;

  const state = getState();
  const panel = shadowRoot.getElementById('floatingPanel');
  const statusBadge = shadowRoot.getElementById('statusBadge');
  const statusText = shadowRoot.getElementById('statusText');
  const btnRecord = shadowRoot.getElementById('btnRecord') as HTMLButtonElement;
  const btnRecordText = shadowRoot.getElementById('btnRecordText');
  const btnPause = shadowRoot.getElementById('btnPause') as HTMLButtonElement;
  const btnStop = shadowRoot.getElementById('btnStop') as HTMLButtonElement;

  // 更新面板样式
  panel?.classList.toggle('recording', state.recordingState === 'recording');

  // 更新状态徽章
  statusBadge?.classList.remove('recording', 'paused');
  if (state.recordingState === 'recording') {
    statusBadge?.classList.add('recording');
    if (statusText) statusText.textContent = '录制中';
  } else if (state.recordingState === 'paused') {
    statusBadge?.classList.add('paused');
    if (statusText) statusText.textContent = '已暂停';
  } else if (state.recordingState === 'stopped') {
    if (statusText) statusText.textContent = '已停止';
  } else {
    if (statusText) statusText.textContent = '就绪';
  }

  // 更新按钮状态
  if (btnRecord && btnRecordText) {
    if (state.recordingState === 'recording') {
      btnRecord.classList.add('recording');
      btnRecordText.textContent = '录制中';
      btnRecord.disabled = true;
    } else if (state.recordingState === 'paused') {
      btnRecord.classList.remove('recording');
      btnRecordText.textContent = '继续';
      btnRecord.disabled = false;
    } else {
      btnRecord.classList.remove('recording');
      btnRecordText.textContent = '开始';
      btnRecord.disabled = false;
    }
  }

  if (btnPause) {
    btnPause.disabled = state.recordingState !== 'recording' && state.recordingState !== 'paused';
    const icon = btnPause.querySelector('.btn-icon');
    if (icon) {
      icon.textContent = state.recordingState === 'paused' ? '▶' : '⏸';
    }
  }

  if (btnStop) {
    btnStop.disabled = state.recordingState === 'idle' || state.recordingState === 'stopped';
  }

  // 更新记录数
  updateRecordCountUI();
}

/**
 * 更新记录数显示
 */
function updateRecordCountUI(): void {
  const recordCountEl = shadowRoot?.getElementById('recordCount');
  if (recordCountEl) {
    recordCountEl.textContent = String(getRecordCount());
  }
}

/**
 * 切换最小化状态
 */
function toggleMinimize(): void {
  const newState = !isMinimized();
  setMinimized(newState);
  applyMinimizedState(newState);
}

/**
 * 应用最小化状态
 */
function applyMinimizedState(minimized: boolean): void {
  const panel = shadowRoot?.getElementById('floatingPanel');
  panel?.classList.toggle('minimized', minimized);
  
  const btnMinimize = shadowRoot?.getElementById('btnMinimize');
  if (btnMinimize) {
    btnMinimize.textContent = minimized ? '+' : '−';
    btnMinimize.title = minimized ? '展开' : '最小化';
  }
}

/**
 * 显示面板
 */
export function showPanel(): void {
  setVisible(true);
  const panel = shadowRoot?.getElementById('floatingPanel');
  panel?.classList.remove('hidden');
}

/**
 * 隐藏面板
 */
export function hidePanel(): void {
  setVisible(false);
  const panel = shadowRoot?.getElementById('floatingPanel');
  panel?.classList.add('hidden');
}

/**
 * 切换可见性
 */
export function toggleVisibility(): void {
  if (isVisible()) {
    hidePanel();
  } else {
    showPanel();
  }
}

/**
 * 获取面板是否可见
 */
export function isPanelVisible(): boolean {
  return isVisible();
}

/**
 * 更新记录数（外部 API）
 */
export function updateRecordCount(count: number): void {
  setRecordCount(count);
  updateRecordCountUI();
}

// ==================== 按钮事件处理（带防抖） ====================

/**
 * 防抖包装器，防止快速点击
 */
function withDebounce<T extends (...args: unknown[]) => Promise<void>>(
  fn: T,
  delay = 300
): (...args: Parameters<T>) => Promise<void> {
  return async (...args: Parameters<T>) => {
    if (isProcessing) return;
    
    isProcessing = true;
    try {
      await fn(...args);
    } finally {
      setTimeout(() => {
        isProcessing = false;
      }, delay);
    }
  };
}

async function handleRecordClickImpl(): Promise<void> {
  const state = getState();
  if (state.recordingState === 'idle' || state.recordingState === 'stopped') {
    await sendMessage('RECORDING_START', { append: false });
  } else if (state.recordingState === 'paused') {
    await sendMessage('RECORDING_RESUME');
  }
  await syncState();
}

async function handlePauseClickImpl(): Promise<void> {
  const state = getState();
  if (state.recordingState === 'recording') {
    await sendMessage('RECORDING_PAUSE');
  } else if (state.recordingState === 'paused') {
    await sendMessage('RECORDING_RESUME');
  }
  await syncState();
}

async function handleStopClickImpl(): Promise<void> {
  await sendMessage('RECORDING_STOP');
  await syncState();
}

// 应用防抖
const handleRecordClick = withDebounce(handleRecordClickImpl);
const handlePauseClick = withDebounce(handlePauseClickImpl);
const handleStopClick = withDebounce(handleStopClickImpl);

async function sendMessage(type: string, payload?: unknown): Promise<unknown> {
  try {
    const result = await chrome.runtime.sendMessage({ type, payload });
    // 通信成功，更新离线状态
    if (isOffline) {
      isOffline = false;
      updateOfflineUI(false);
    }
    return result;
  } catch (error) {
    console.error('发送消息失败:', error);
    // 通信失败，标记为离线
    if (!isOffline) {
      isOffline = true;
      updateOfflineUI(true);
    }
    return { success: false };
  }
}

/**
 * 更新离线状态 UI
 */
function updateOfflineUI(offline: boolean): void {
  const statusBadge = shadowRoot?.getElementById('statusBadge');
  const statusText = shadowRoot?.getElementById('statusText');
  
  if (offline) {
    statusBadge?.classList.add('offline');
    if (statusText) statusText.textContent = '离线';
  } else {
    statusBadge?.classList.remove('offline');
    // 恢复后重新同步状态
    syncState();
  }
}

