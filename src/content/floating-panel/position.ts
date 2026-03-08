/**
 * 悬浮面板位置管理
 * 处理拖拽和位置持久化
 */

import { 
  PANEL_WIDTH, 
  PANEL_HEIGHT,
  getDefaultPosition,
  getPosition,
  setPosition,
  isMinimized,
} from './state';

/** 存储键名 */
const STORAGE_KEY = 'browser-recorder-position';

/** 拖拽状态 */
let isDragging = false;
let dragOffset = { x: 0, y: 0 };

/** RAF 状态 */
let rafId: number | null = null;
let pendingPosition: { x: number; y: number } | null = null;

/** 位置更新回调 */
let onPositionUpdate: ((x: number, y: number) => void) | null = null;

/**
 * 设置位置更新回调
 */
export function setPositionUpdateCallback(callback: (x: number, y: number) => void): void {
  onPositionUpdate = callback;
}

/**
 * 将位置限制在视口内
 */
export function clampToViewport(x: number, y: number): { x: number; y: number } {
  const maxX = window.innerWidth - PANEL_WIDTH - 10;
  const maxY = window.innerHeight - PANEL_HEIGHT - 10;
  
  return {
    x: Math.max(10, Math.min(maxX, x)),
    y: Math.max(10, Math.min(maxY, y)),
  };
}

/**
 * 拖拽开始处理
 */
export function handleDragStart(e: MouseEvent, panelRect: DOMRect): void {
  if (isMinimized()) return;
  
  isDragging = true;
  dragOffset.x = e.clientX - panelRect.left;
  dragOffset.y = e.clientY - panelRect.top;
  
  // 防止文字选中
  e.preventDefault();
}

/**
 * 使用 requestAnimationFrame 更新位置
 */
function updatePositionWithRAF(): void {
  if (pendingPosition && onPositionUpdate) {
    onPositionUpdate(pendingPosition.x, pendingPosition.y);
  }
  rafId = null;
  pendingPosition = null;
}

/**
 * 拖拽移动处理（使用 RAF 优化）
 */
export function handleDragMove(e: MouseEvent): void {
  if (!isDragging) return;

  const newX = e.clientX - dragOffset.x;
  const newY = e.clientY - dragOffset.y;
  
  const clamped = clampToViewport(newX, newY);
  setPosition(clamped);
  
  // 使用 RAF 合并多次更新，保证 60fps
  pendingPosition = clamped;
  if (!rafId) {
    rafId = requestAnimationFrame(updatePositionWithRAF);
  }
}

/**
 * 拖拽结束处理
 */
export function handleDragEnd(): void {
  if (isDragging) {
    isDragging = false;
    
    // 取消挂起的 RAF
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    
    // 确保最终位置被应用
    if (pendingPosition && onPositionUpdate) {
      onPositionUpdate(pendingPosition.x, pendingPosition.y);
      pendingPosition = null;
    }
    
    savePosition();
  }
}

/**
 * 是否正在拖拽
 */
export function isDraggingNow(): boolean {
  return isDragging;
}

/**
 * 保存位置到存储
 */
export function savePosition(): void {
  try {
    const position = getPosition();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
  } catch {
    // 忽略存储错误
  }
}

/**
 * 从存储加载位置
 */
export function loadPosition(): { x: number; y: number } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const pos = JSON.parse(saved);
      // 确保位置在当前视口内
      const clamped = clampToViewport(pos.x, pos.y);
      setPosition(clamped);
      return clamped;
    }
  } catch {
    // 使用默认位置
  }
  
  // 返回默认位置（右下角）
  const defaultPos = getDefaultPosition();
  setPosition(defaultPos);
  return defaultPos;
}

/**
 * 处理窗口大小变化（带防抖）
 */
let resizeTimeout: ReturnType<typeof setTimeout> | null = null;

export function handleWindowResize(): void {
  // 防抖处理
  if (resizeTimeout) {
    clearTimeout(resizeTimeout);
  }
  
  resizeTimeout = setTimeout(() => {
    const currentPos = getPosition();
    const clamped = clampToViewport(currentPos.x, currentPos.y);
    
    if (clamped.x !== currentPos.x || clamped.y !== currentPos.y) {
      setPosition(clamped);
      if (onPositionUpdate) {
        onPositionUpdate(clamped.x, clamped.y);
      }
    }
    resizeTimeout = null;
  }, 100);
}

/**
 * 初始化位置管理
 */
export function initPositionManager(): void {
  // 绑定全局事件
  document.addEventListener('mousemove', handleDragMove);
  document.addEventListener('mouseup', handleDragEnd);
  window.addEventListener('resize', handleWindowResize);
}

/**
 * 销毁位置管理
 */
export function destroyPositionManager(): void {
  document.removeEventListener('mousemove', handleDragMove);
  document.removeEventListener('mouseup', handleDragEnd);
  window.removeEventListener('resize', handleWindowResize);
  
  // 清理状态
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (resizeTimeout) {
    clearTimeout(resizeTimeout);
    resizeTimeout = null;
  }
  
  onPositionUpdate = null;
  pendingPosition = null;
}
