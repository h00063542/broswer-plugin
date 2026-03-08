/**
 * 状态相关类型定义
 */

/** 录制状态枚举 */
export type RecordingState = 'idle' | 'recording' | 'paused' | 'stopped';

/** 状态转换动作 */
export type StateAction = 'start' | 'pause' | 'resume' | 'stop' | 'clear';

/** 有效的状态转换 */
export interface StateTransition {
  from: RecordingState;
  to: RecordingState;
  action: StateAction;
}

/** 有效状态转换列表 */
export const VALID_TRANSITIONS: StateTransition[] = [
  { from: 'idle', to: 'recording', action: 'start' },
  { from: 'recording', to: 'paused', action: 'pause' },
  { from: 'recording', to: 'stopped', action: 'stop' },
  { from: 'recording', to: 'idle', action: 'clear' },
  { from: 'paused', to: 'recording', action: 'resume' },
  { from: 'paused', to: 'stopped', action: 'stop' },
  { from: 'paused', to: 'idle', action: 'clear' },
  { from: 'stopped', to: 'idle', action: 'clear' },
  { from: 'stopped', to: 'recording', action: 'start' },
];

