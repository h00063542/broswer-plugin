/**
 * 记录会话模型
 * 表示一次完整的录制会话
 */

import { generateUUID } from '@/utils/helpers';
import type { ActionRecord } from './action-record';
import type { RecordingState } from '@/types/state';

/** 会话元数据 */
export interface SessionMetadata {
  /** Chrome 版本 */
  chromeVersion: string;
  /** 插件版本 */
  extensionVersion: string;
  /** 用户代理 */
  userAgent: string;
}

/** 记录会话接口 */
export interface RecordingSession {
  /** 唯一标识符 */
  id: string;
  /** 会话名称（用户可编辑） */
  name: string;
  /** 录制开始时间 */
  startTime: number;
  /** 录制结束时间 */
  endTime?: number;
  /** 起始 URL */
  startUrl: string;
  /** 当前录制状态 */
  state: RecordingState;
  /** 操作记录列表 */
  records: ActionRecord[];
  /** 记录总数 */
  recordCount: number;
  /** 最后修改时间 */
  lastModified: number;
  /** 元数据 */
  metadata: SessionMetadata;
}

/** 创建会话的参数 */
export interface CreateSessionParams {
  name?: string;
  startUrl: string;
}

/**
 * 获取会话元数据
 */
function getSessionMetadata(): SessionMetadata {
  const userAgent = navigator.userAgent;
  const chromeMatch = userAgent.match(/Chrome\/(\d+\.\d+\.\d+\.\d+)/);
  
  return {
    chromeVersion: chromeMatch ? chromeMatch[1] : 'unknown',
    extensionVersion: '1.0.0', // TODO: 从 manifest 获取
    userAgent,
  };
}

/**
 * 生成会话默认名称
 */
function generateSessionName(): string {
  const now = new Date();
  const date = now.toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  });
  const time = now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `录制 ${date} ${time}`;
}

/**
 * 创建新会话
 */
export function createSession(params: CreateSessionParams): RecordingSession {
  const now = Date.now();
  
  return {
    id: generateUUID(),
    name: params.name || generateSessionName(),
    startTime: now,
    startUrl: params.startUrl,
    state: 'recording',
    records: [],
    recordCount: 0,
    lastModified: now,
    metadata: getSessionMetadata(),
  };
}

/**
 * 添加记录到会话
 */
export function addRecordToSession(
  session: RecordingSession,
  record: ActionRecord
): RecordingSession {
  return {
    ...session,
    records: [...session.records, record],
    recordCount: session.recordCount + 1,
    lastModified: Date.now(),
  };
}

/**
 * 从会话中删除记录
 */
export function removeRecordFromSession(
  session: RecordingSession,
  recordId: string
): RecordingSession {
  return {
    ...session,
    records: session.records.filter(r => r.id !== recordId),
    recordCount: session.recordCount - 1,
    lastModified: Date.now(),
  };
}

/**
 * 更新会话状态
 */
export function updateSessionState(
  session: RecordingSession,
  state: RecordingState
): RecordingSession {
  const updates: Partial<RecordingSession> = {
    state,
    lastModified: Date.now(),
  };

  // 如果停止录制，记录结束时间
  if (state === 'stopped') {
    updates.endTime = Date.now();
  }

  return {
    ...session,
    ...updates,
  };
}

/**
 * 更新会话名称
 */
export function updateSessionName(
  session: RecordingSession,
  name: string
): RecordingSession {
  return {
    ...session,
    name,
    lastModified: Date.now(),
  };
}

/**
 * 清空会话记录
 */
export function clearSessionRecords(session: RecordingSession): RecordingSession {
  return {
    ...session,
    records: [],
    recordCount: 0,
    lastModified: Date.now(),
  };
}

/**
 * 获取会话持续时间（毫秒）
 */
export function getSessionDuration(session: RecordingSession): number {
  const endTime = session.endTime || Date.now();
  return endTime - session.startTime;
}

/**
 * 格式化会话持续时间
 */
export function formatSessionDuration(session: RecordingSession): string {
  const duration = getSessionDuration(session);
  const seconds = Math.floor(duration / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}小时${minutes % 60}分钟`;
  } else if (minutes > 0) {
    return `${minutes}分钟${seconds % 60}秒`;
  } else {
    return `${seconds}秒`;
  }
}

