/**
 * 操作记录模型
 * 表示用户的单个操作
 */

import type { ActionType, AssertionType } from '@/types/action-types';

/** 简化的元素信息（用于操作记录） */
export interface RecordElementInfo {
  tagName: string;
  id?: string;
  classList?: string[];
  textContent?: string;
  innerText?: string;
  selectors?: { type: string; value: string; confidence?: number; priority?: number }[];
  rect?: { x: number; y: number; width: number; height: number };
  [key: string]: unknown;
}

/** 点击数据 */
export interface ClickData {
  x: number;
  y: number;
  button?: 'left' | 'right' | 'middle';
  modifiers?: KeyModifiers;
}

/** 输入数据 */
export interface InputData {
  value: string;
  inputType?: string;
  previousValue?: string;
}

/** 按键修饰符 */
export interface KeyModifiers {
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  meta?: boolean;
}

/** 按键数据 */
export interface KeyData {
  key: string;
  code: string;
  modifiers?: KeyModifiers;
}

/** 滚动数据 */
export interface ScrollData {
  scrollTop: number;
  scrollLeft: number;
  direction: 'up' | 'down' | 'left' | 'right';
  distance: number;
}

/** 导航数据 */
export interface NavigateData {
  url: string;
  navigationType?: 'pushState' | 'replaceState' | 'popstate' | 'link' | 'form';
  fromUrl?: string;
}

/** 悬停数据 */
export interface HoverData {
  duration?: number;
}

/** 拖拽数据 */
export interface DragData {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  targetElement?: RecordElementInfo;
}

/** 文件上传数据 */
export interface UploadData {
  fileNames: string[];
  fileCount: number;
}

/** 表单提交数据 */
export interface SubmitData {
  action?: string;
  method?: string;
}

/** 断言数据 */
export interface AssertionData {
  assertionType: AssertionType;
  expectedValue?: string;
  attributeName?: string;
  description?: string;
}

/** 值变化数据 */
export interface ChangeData {
  value: string;
  inputType?: string;
  selectType?: boolean;
  checked?: boolean;
  selectedText?: string;
}

/** 操作数据类型联合 */
export type ActionData =
  | ClickData
  | InputData
  | KeyData
  | ScrollData
  | NavigateData
  | HoverData
  | DragData
  | UploadData
  | SubmitData
  | AssertionData
  | ChangeData
  | Record<string, unknown>;

/**
 * 操作记录接口
 */
export interface ActionRecord {
  /** 唯一标识 */
  id: string;
  /** 操作类型 */
  type: ActionType;
  /** 目标元素信息 */
  element?: RecordElementInfo;
  /** 操作相关数据 */
  data?: ActionData;
  /** 时间戳 */
  timestamp: number;
  /** 可读时间格式 */
  timeFormatted?: string;
  /** 页面 URL */
  pageUrl?: string;
  /** 页面标题 */
  pageTitle?: string;
  /** 截图（Base64，可选） */
  screenshot?: string;
  /** 关联的页面内容ID */
  pageContentId?: string;
}

/**
 * 创建操作记录
 */
export function createActionRecord(
  type: ActionType,
  element?: RecordElementInfo,
  data?: ActionData,
  pageInfo?: { url: string; title: string }
): ActionRecord {
  return {
    id: crypto.randomUUID(),
    type,
    element,
    data,
    timestamp: Date.now(),
    pageUrl: pageInfo?.url,
    pageTitle: pageInfo?.title,
  };
}

/**
 * 获取操作类型的中文名称
 */
export function getActionTypeName(type: ActionType): string {
  const names: Record<ActionType, string> = {
    click: '点击',
    dblclick: '双击',
    input: '输入',
    change: '变更',
    keydown: '按键',
    keyup: '释放键',
    scroll: '滚动',
    navigate: '导航',
    hover: '悬停',
    drag: '拖拽',
    submit: '提交',
    upload: '上传',
    assertion: '断言',
  };
  return names[type] || type;
}

/**
 * 获取操作类型的图标
 */
export function getActionTypeIcon(type: ActionType): string {
  const icons: Record<ActionType, string> = {
    click: '👆',
    dblclick: '👆👆',
    input: '⌨️',
    change: '🔄',
    keydown: '⌨️',
    keyup: '⌨️',
    scroll: '📜',
    navigate: '🔗',
    hover: '👀',
    drag: '✋',
    submit: '📤',
    upload: '📁',
    assertion: '✅',
  };
  return icons[type] || '❓';
}
