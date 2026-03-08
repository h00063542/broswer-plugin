/**
 * 浏览器行为记录器 - Side Panel 脚本
 * 处理 UI 交互和与 Service Worker 的通信
 */

import type { RecordingState } from '@/types/state';
import type { ActionRecord, AssertionData } from '@/models/action-record';
import { ACTION_TYPE_NAMES, ACTION_TYPE_ICONS, ASSERTION_TYPE_NAMES } from '@/types/action-types';

/** 当前状态 */
let currentState: RecordingState = 'idle';
let recordStartTime: number | null = null;
let durationTimer: ReturnType<typeof setInterval> | null = null;

/** 虚拟列表配置 */
const VIRTUAL_LIST_CONFIG = {
  itemHeight: 56,     // 每项高度（像素）
  visibleCount: 10,   // 可见项数量（Side Panel 更大，增加可见数量）
  bufferCount: 3,     // 缓冲项数量
};

/** 所有记录（用于虚拟列表） */
let allRecords: ActionRecord[] = [];

/** 当前滚动位置 */
let scrollTop = 0;

/** DOM 元素引用 */
const elements = {
  btnRecord: document.getElementById('btnRecord')!,
  btnPause: document.getElementById('btnPause')!,
  btnStop: document.getElementById('btnStop')!,
  btnClear: document.getElementById('btnClear')!,
  btnExportJson: document.getElementById('btnExportJson')!,
  btnExportPlaywright: document.getElementById('btnExportPlaywright')!,
  btnExportPuppeteer: document.getElementById('btnExportPuppeteer')!,
  statusBadge: document.getElementById('statusBadge')!,
  recordCount: document.getElementById('recordCount')!,
  assertionCount: document.getElementById('assertionCount')!,
  duration: document.getElementById('duration')!,
  recordsList: document.getElementById('recordsList')!,
  toast: document.getElementById('toast')!,
};

/**
 * 初始化
 */
async function init() {
  console.log('Side Panel 初始化');

  // 绑定事件
  bindEvents();

  // 检查是否有待恢复的会话
  await checkPendingRecovery();

  // 获取当前状态
  await refreshState();

  // 获取记录列表
  await refreshRecords();

  // 监听来自 Service Worker 的状态变更
  chrome.runtime.onMessage.addListener(handleBackgroundMessage);
}

/**
 * 处理来自 Service Worker 的消息
 */
function handleBackgroundMessage(
  message: { type: string; payload?: unknown },
  _sender: chrome.runtime.MessageSender,
  _sendResponse: (response: unknown) => void
): boolean {
  switch (message.type) {
    case 'STATE_CHANGED': {
      const payload = message.payload as { currentState: RecordingState; recordCount?: number };
      currentState = payload.currentState;
      updateUI();
      
      if (payload.recordCount !== undefined) {
        elements.recordCount.textContent = String(payload.recordCount);
      }
      break;
    }
    case 'RECORD_ADDED': {
      // 刷新记录列表
      refreshRecords();
      break;
    }
  }
  return false;
}

/**
 * 检查待恢复的会话
 */
async function checkPendingRecovery() {
  try {
    const response = await sendMessage<{
      hasPending: boolean;
      pendingCount: number;
      lastSaveTime: number;
    }>('CHECK_PENDING_RECOVERY');

    if (response.success && response.data?.hasPending) {
      const { pendingCount, lastSaveTime } = response.data;
      const timeStr = formatTime(lastSaveTime);
      
      const shouldRecover = confirm(
        `发现 ${pendingCount} 条未保存的记录\n` +
        `上次保存时间: ${timeStr}\n\n` +
        `是否恢复这些记录？`
      );

      if (shouldRecover) {
        await sendMessage('RECOVER_PENDING_RECORDS');
        showToast(`已恢复 ${pendingCount} 条记录`);
      } else {
        await sendMessage('CLEAR_PENDING_RECORDS');
      }
    }
  } catch {
    // 忽略恢复检查错误
  }
}

/**
 * 绑定事件处理器
 */
function bindEvents() {
  elements.btnRecord.addEventListener('click', handleRecordClick);
  elements.btnPause.addEventListener('click', handlePauseClick);
  elements.btnStop.addEventListener('click', handleStopClick);
  elements.btnClear.addEventListener('click', handleClearClick);
  elements.btnExportJson.addEventListener('click', () => handleExport('json'));
  elements.btnExportPlaywright.addEventListener('click', () => handleExport('playwright'));
  elements.btnExportPuppeteer.addEventListener('click', () => handleExport('puppeteer'));

  // 虚拟列表滚动事件
  elements.recordsList.addEventListener('scroll', handleListScroll);
}

/**
 * 处理列表滚动（虚拟列表）
 */
function handleListScroll() {
  scrollTop = elements.recordsList.scrollTop;
  renderVirtualList();
}

/**
 * 发送消息到 Service Worker
 */
async function sendMessage<T = unknown>(
  type: string,
  payload?: unknown
): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    return await chrome.runtime.sendMessage({ type, payload });
  } catch (error) {
    console.error('发送消息失败:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * 刷新状态
 */
async function refreshState() {
  const response = await sendMessage<{
    state: RecordingState;
    session: { startTime: number; recordCount: number } | null;
    recordCount: number;
  }>('GET_STATE');

  if (response.success && response.data) {
    currentState = response.data.state;
    updateUI();

    // 如果有会话，恢复计时器
    if (response.data.session && currentState === 'recording') {
      recordStartTime = response.data.session.startTime;
      startDurationTimer();
    }
  }
}

/**
 * 刷新记录列表
 */
async function refreshRecords() {
  const response = await sendMessage<{
    records: ActionRecord[];
    total: number;
  }>('GET_RECORDS', { offset: 0, limit: 1000 }); // 获取所有记录用于虚拟列表

  if (response.success && response.data) {
    allRecords = response.data.records;
    renderVirtualList();
    updateCounts(response.data.records);
    updateExportButtons(response.data.total);
  }
}

/**
 * 渲染虚拟列表
 */
function renderVirtualList() {
  const { itemHeight, visibleCount, bufferCount } = VIRTUAL_LIST_CONFIG;

  if (allRecords.length === 0) {
    elements.recordsList.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📝</span>
        <span class="empty-text">暂无记录</span>
        <span class="empty-hint">点击"开始录制"开始捕获操作</span>
      </div>
    `;
    return;
  }

  // 倒序显示，最新的在最上面
  const reversedRecords = [...allRecords].reverse();
  const totalHeight = reversedRecords.length * itemHeight;
  
  // 计算可见范围
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferCount);
  const endIndex = Math.min(
    reversedRecords.length,
    startIndex + visibleCount + bufferCount * 2
  );

  // 获取可见记录
  const visibleRecords = reversedRecords.slice(startIndex, endIndex);

  // 构建 HTML
  const paddingTop = startIndex * itemHeight;
  const paddingBottom = Math.max(0, totalHeight - endIndex * itemHeight);

  let html = `<div style="height: ${paddingTop}px;"></div>`;
  
  html += visibleRecords.map(record => {
    const icon = ACTION_TYPE_ICONS[record.type] || '❓';
    const typeName = ACTION_TYPE_NAMES[record.type] || record.type;
    const detail = getRecordDetail(record);
    const time = formatTime(record.timestamp);
    const isAssertion = record.type === 'assertion';

    return `
      <div class="record-item ${isAssertion ? 'assertion' : ''}" data-id="${record.id}" style="height: ${itemHeight}px;">
        <span class="record-icon">${icon}</span>
        <div class="record-content">
          <div class="record-type">${typeName}</div>
          <div class="record-detail" title="${escapeHtml(detail)}">${escapeHtml(detail)}</div>
        </div>
        <span class="record-time">${time}</span>
        <button class="record-delete" title="删除" data-id="${record.id}">✕</button>
      </div>
    `;
  }).join('');

  html += `<div style="height: ${paddingBottom}px;"></div>`;

  elements.recordsList.innerHTML = html;

  // 绑定删除事件
  elements.recordsList.querySelectorAll('.record-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const recordId = (btn as HTMLElement).dataset.id;
      if (recordId) {
        await handleDeleteRecord(recordId);
      }
    });
  });
}

/**
 * 更新统计数字
 */
function updateCounts(records: ActionRecord[]) {
  const total = records.length;
  const assertions = records.filter(r => r.type === 'assertion').length;

  elements.recordCount.textContent = String(total);
  elements.assertionCount.textContent = String(assertions);
}

/**
 * 更新导出按钮状态
 */
function updateExportButtons(recordCount: number) {
  const hasRecords = recordCount > 0;
  (elements.btnExportJson as HTMLButtonElement).disabled = !hasRecords;
  (elements.btnExportPlaywright as HTMLButtonElement).disabled = !hasRecords;
  (elements.btnExportPuppeteer as HTMLButtonElement).disabled = !hasRecords;
}

/**
 * 更新 UI 状态
 */
function updateUI() {
  // 更新状态徽章
  const badge = elements.statusBadge;
  badge.classList.remove('recording', 'paused', 'stopped');
  
  const statusText = badge.querySelector('.status-text')!;
  
  switch (currentState) {
    case 'recording':
      badge.classList.add('recording');
      statusText.textContent = '录制中';
      break;
    case 'paused':
      badge.classList.add('paused');
      statusText.textContent = '已暂停';
      break;
    case 'stopped':
      badge.classList.add('stopped');
      statusText.textContent = '已停止';
      break;
    default:
      statusText.textContent = '就绪';
  }

  // 更新按钮状态
  const btnRecord = elements.btnRecord as HTMLButtonElement;
  const btnPause = elements.btnPause as HTMLButtonElement;
  const btnStop = elements.btnStop as HTMLButtonElement;

  switch (currentState) {
    case 'idle':
    case 'stopped':
      btnRecord.innerHTML = '<span class="btn-icon">⏺️</span><span class="btn-text">开始录制</span>';
      btnRecord.classList.remove('recording');
      btnRecord.disabled = false;
      btnPause.disabled = true;
      btnStop.disabled = true;
      break;
    case 'recording':
      btnRecord.innerHTML = '<span class="btn-icon">⏺️</span><span class="btn-text">录制中...</span>';
      btnRecord.classList.add('recording');
      btnRecord.disabled = true;
      btnPause.innerHTML = '<span class="btn-icon">⏸️</span>';
      btnPause.disabled = false;
      btnStop.disabled = false;
      break;
    case 'paused':
      btnRecord.innerHTML = '<span class="btn-icon">⏺️</span><span class="btn-text">继续录制</span>';
      btnRecord.classList.remove('recording');
      btnRecord.disabled = false;
      btnPause.innerHTML = '<span class="btn-icon">▶️</span>';
      btnPause.disabled = false;
      btnStop.disabled = false;
      break;
  }
}

/**
 * 获取记录详情描述
 */
function getRecordDetail(record: ActionRecord): string {
  const element = record.element;
  
  switch (record.type) {
    case 'click':
    case 'dblclick':
      return element?.tagName || '元素';
    case 'input':
      return `输入: "${(record.data as { value?: string })?.value || ''}"`;
    case 'change':
      return element?.tagName === 'select' 
        ? `选择: ${(record.data as { selectedText?: string })?.selectedText || ''}`
        : element?.tagName || '值变更';
    case 'keydown':
      const keyData = record.data as { key?: string };
      return `按键: ${keyData?.key || ''}`;
    case 'scroll':
      const scrollData = record.data as { direction?: string };
      return `方向: ${scrollData?.direction || ''}`;
    case 'navigate':
      return (record.data as { url?: string })?.url || '';
    case 'assertion':
      const assertData = record.data as AssertionData;
      return assertData?.description || ASSERTION_TYPE_NAMES[assertData?.assertionType] || '断言';
    case 'upload':
      const uploadData = record.data as { fileNames?: string[] };
      return uploadData?.fileNames?.join(', ') || '文件';
    default:
      return element?.tagName || '';
  }
}

/**
 * 格式化时间
 */
function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * 格式化持续时间
 */
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

/**
 * HTML 转义
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * 开始计时器
 */
function startDurationTimer() {
  if (durationTimer) {
    clearInterval(durationTimer);
  }

  durationTimer = setInterval(() => {
    if (recordStartTime && currentState === 'recording') {
      const duration = Date.now() - recordStartTime;
      elements.duration.textContent = formatDuration(duration);
    }
  }, 1000);
}

/**
 * 停止计时器
 */
function stopDurationTimer() {
  if (durationTimer) {
    clearInterval(durationTimer);
    durationTimer = null;
  }
}

/**
 * 显示 Toast 消息
 */
function showToast(message: string, isError = false) {
  const toast = elements.toast;
  const textEl = toast.querySelector('.toast-text')!;
  const iconEl = toast.querySelector('.toast-icon')!;

  textEl.textContent = message;
  iconEl.textContent = isError ? '✕' : '✓';
  toast.classList.toggle('error', isError);
  toast.hidden = false;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.hidden = true;
    }, 300);
  }, 2500);
}

// ==================== 事件处理函数 ====================

async function handleRecordClick() {
  console.log('handleRecordClick called, currentState:', currentState);
  if (currentState === 'idle' || currentState === 'stopped') {
    // 开始录制
    const response = await sendMessage('RECORDING_START', { append: false });
    console.log('RECORDING_START response:', response);
    if (response.success) {
      currentState = 'recording';
      recordStartTime = Date.now();
      startDurationTimer();
      updateUI();
      showToast('开始录制');
    } else {
      showToast(response.error || '开始录制失败', true);
    }
  } else if (currentState === 'paused') {
    // 继续录制
    const response = await sendMessage('RECORDING_RESUME');
    if (response.success) {
      currentState = 'recording';
      startDurationTimer();
      updateUI();
      showToast('继续录制');
    } else {
      showToast(response.error || '继续录制失败', true);
    }
  }
}

async function handlePauseClick() {
  console.log('handlePauseClick called, currentState:', currentState);
  if (currentState === 'recording') {
    // 暂停
    const response = await sendMessage('RECORDING_PAUSE');
    console.log('RECORDING_PAUSE response:', response);
    if (response.success) {
      currentState = 'paused';
      stopDurationTimer();
      updateUI();
      showToast('录制已暂停');
    }
  } else if (currentState === 'paused') {
    // 继续
    const response = await sendMessage('RECORDING_RESUME');
    if (response.success) {
      currentState = 'recording';
      startDurationTimer();
      updateUI();
      showToast('继续录制');
    }
  }
}

async function handleStopClick() {
  console.log('handleStopClick called, currentState:', currentState);
  const response = await sendMessage('RECORDING_STOP');
  console.log('RECORDING_STOP response:', response);
  if (response.success) {
    currentState = 'stopped';
    stopDurationTimer();
    updateUI();
    await refreshRecords();
    showToast('录制已停止');
  }
}

async function handleClearClick() {
  if (!confirm('确定要清空所有记录吗？此操作不可撤销。')) {
    return;
  }

  const response = await sendMessage('RECORDING_CLEAR');
  if (response.success) {
    currentState = 'idle';
    recordStartTime = null;
    elements.duration.textContent = '00:00';
    stopDurationTimer();
    updateUI();
    allRecords = [];
    renderVirtualList();
    updateCounts([]);
    updateExportButtons(0);
    showToast('记录已清空');
  }
}

async function handleDeleteRecord(recordId: string) {
  const response = await sendMessage('DELETE_RECORD', { recordId });
  if (response.success) {
    // 从本地数组中移除
    allRecords = allRecords.filter(r => r.id !== recordId);
    renderVirtualList();
    updateCounts(allRecords);
    updateExportButtons(allRecords.length);
  }
}

async function handleExport(format: 'json' | 'playwright' | 'puppeteer') {
  const messageType = format === 'json' 
    ? 'EXPORT_JSON' 
    : format === 'playwright' 
      ? 'EXPORT_PLAYWRIGHT' 
      : 'EXPORT_PUPPETEER';

  const response = await sendMessage<{ content: string; filename: string }>(messageType);
  
  if (response.success && response.data) {
    // 下载文件
    downloadFile(response.data.content, response.data.filename);
    showToast(`已导出为 ${format.toUpperCase()}`);
  } else {
    showToast(response.error || '导出失败', true);
  }
}

/**
 * 下载文件
 */
function downloadFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  
  URL.revokeObjectURL(url);
}

// 启动
document.addEventListener('DOMContentLoaded', init);
