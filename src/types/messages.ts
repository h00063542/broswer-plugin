/**
 * 消息相关类型定义
 */

import type { RecordingState } from './state';

/** 消息类型枚举 */
export type MessageType =
  // 录制控制
  | 'RECORDING_START'
  | 'RECORDING_PAUSE'
  | 'RECORDING_RESUME'
  | 'RECORDING_STOP'
  | 'RECORDING_CLEAR'
  // 状态查询
  | 'GET_STATE'
  | 'GET_RECORDS'
  | 'GET_SETTINGS'
  // 数据操作
  | 'ADD_RECORD'
  | 'DELETE_RECORD'
  | 'ADD_ASSERTION'
  | 'UPDATE_SETTINGS'
  // 导出
  | 'EXPORT_JSON'
  | 'EXPORT_PLAYWRIGHT'
  | 'EXPORT_PUPPETEER'
  // 同步通知
  | 'STATE_CHANGED'
  | 'RECORD_ADDED'
  | 'ERROR_OCCURRED';

/** 消息来源 */
export type MessageSource = 'popup' | 'content' | 'background';

/** 基础消息结构 */
export interface Message<T = unknown> {
  type: MessageType;
  payload?: T;
  source: MessageSource;
  messageId?: string;
}

/** 基础响应结构 */
export interface Response<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/** 状态变更通知负载 */
export interface StateChangedPayload {
  previousState: RecordingState;
  currentState: RecordingState;
  timestamp: number;
}

/** 错误码枚举 */
export type ErrorCode =
  | 'STORAGE_FULL'
  | 'MAX_RECORDS_REACHED'
  | 'INJECTION_FAILED'
  | 'INVALID_STATE_TRANSITION'
  | 'EXPORT_FAILED';

