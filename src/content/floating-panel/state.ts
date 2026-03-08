/**
 * 悬浮面板状态管理
 */

import type { RecordingState } from '@/types/state';

/** 面板尺寸常量 */
export const PANEL_WIDTH = 280;
export const PANEL_HEIGHT = 200;
export const DEFAULT_MARGIN = 20;

/** 面板状态接口 */
export interface PanelState {
  recordingState: RecordingState;
  recordCount: number;
  isMinimized: boolean;
  isVisible: boolean;
  position: { x: number; y: number };
}

/** 存储键名 */
const STORAGE_KEYS = {
  POSITION: 'browser-recorder-position',
  VISIBLE: 'browser-recorder-visible',
  MINIMIZED: 'browser-recorder-minimized',
} as const;

/** 当前状态 */
let state: PanelState = {
  recordingState: 'idle',
  recordCount: 0,
  isMinimized: false,
  isVisible: true,
  position: getDefaultPosition(),
};

/**
 * 获取默认位置（右下角）
 */
export function getDefaultPosition(): { x: number; y: number } {
  return {
    x: window.innerWidth - PANEL_WIDTH - DEFAULT_MARGIN,
    y: window.innerHeight - PANEL_HEIGHT - DEFAULT_MARGIN,
  };
}

/**
 * 获取当前状态
 */
export function getState(): PanelState {
  return { ...state };
}

/**
 * 更新状态
 */
export function setState(newState: Partial<PanelState>): void {
  state = { ...state, ...newState };
}

/**
 * 获取录制状态
 */
export function getRecordingState(): RecordingState {
  return state.recordingState;
}

/**
 * 设置录制状态
 */
export function setRecordingState(recordingState: RecordingState): void {
  state.recordingState = recordingState;
}

/**
 * 获取记录数
 */
export function getRecordCount(): number {
  return state.recordCount;
}

/**
 * 更新记录数
 */
export function setRecordCount(count: number): void {
  state.recordCount = count;
}

/**
 * 是否最小化
 */
export function isMinimized(): boolean {
  return state.isMinimized;
}

/**
 * 设置最小化状态
 */
export function setMinimized(minimized: boolean): void {
  state.isMinimized = minimized;
  saveMinimizedState(minimized);
}

/**
 * 是否可见
 */
export function isVisible(): boolean {
  return state.isVisible;
}

/**
 * 设置可见性
 */
export function setVisible(visible: boolean): void {
  state.isVisible = visible;
  saveVisibleState(visible);
}

/**
 * 获取位置
 */
export function getPosition(): { x: number; y: number } {
  return { ...state.position };
}

/**
 * 设置位置
 */
export function setPosition(position: { x: number; y: number }): void {
  state.position = { ...position };
}

/**
 * 保存可见性状态到存储
 */
function saveVisibleState(visible: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.VISIBLE, JSON.stringify(visible));
  } catch {
    // 忽略存储错误
  }
}

/**
 * 保存最小化状态到存储
 */
function saveMinimizedState(minimized: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MINIMIZED, JSON.stringify(minimized));
  } catch {
    // 忽略存储错误
  }
}

/**
 * 从存储加载状态
 */
export function loadPersistedState(): void {
  try {
    // 加载可见性
    const visibleStr = localStorage.getItem(STORAGE_KEYS.VISIBLE);
    if (visibleStr !== null) {
      state.isVisible = JSON.parse(visibleStr);
    }

    // 加载最小化状态
    const minimizedStr = localStorage.getItem(STORAGE_KEYS.MINIMIZED);
    if (minimizedStr !== null) {
      state.isMinimized = JSON.parse(minimizedStr);
    }
  } catch {
    // 使用默认值
  }
}

/**
 * 重置状态到默认值
 */
export function resetState(): void {
  state = {
    recordingState: 'idle',
    recordCount: 0,
    isMinimized: false,
    isVisible: true,
    position: getDefaultPosition(),
  };
}

