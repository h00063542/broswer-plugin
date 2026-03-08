/**
 * 状态机服务
 * 管理录制状态转换
 */

import type { RecordingState, StateAction } from '@/types/state';
import { VALID_TRANSITIONS } from '@/types/state';

/** 状态转换结果 */
export interface TransitionResult {
  success: boolean;
  previousState: RecordingState;
  currentState: RecordingState;
  error?: string;
}

/** 状态变更监听器 */
export type StateChangeListener = (
  previousState: RecordingState,
  currentState: RecordingState
) => void;

/**
 * 录制状态机
 */
export class RecordingStateMachine {
  private state: RecordingState = 'idle';
  private listeners: StateChangeListener[] = [];

  /**
   * 获取当前状态
   */
  getState(): RecordingState {
    return this.state;
  }

  /**
   * 检查是否可以执行指定动作
   */
  canTransition(action: StateAction): boolean {
    return VALID_TRANSITIONS.some(
      t => t.from === this.state && t.action === action
    );
  }

  /**
   * 获取指定动作的目标状态
   */
  getTargetState(action: StateAction): RecordingState | null {
    const transition = VALID_TRANSITIONS.find(
      t => t.from === this.state && t.action === action
    );
    return transition?.to ?? null;
  }

  /**
   * 执行状态转换
   */
  transition(action: StateAction): TransitionResult {
    const previousState = this.state;
    const targetState = this.getTargetState(action);

    if (!targetState) {
      return {
        success: false,
        previousState,
        currentState: this.state,
        error: `无效的状态转换: ${this.state} --[${action}]--> ?`,
      };
    }

    this.state = targetState;
    this.notifyListeners(previousState, targetState);

    return {
      success: true,
      previousState,
      currentState: targetState,
    };
  }

  /**
   * 强制设置状态（用于恢复）
   */
  setState(state: RecordingState): void {
    const previousState = this.state;
    this.state = state;
    if (previousState !== state) {
      this.notifyListeners(previousState, state);
    }
  }

  /**
   * 添加状态变更监听器
   */
  addListener(listener: StateChangeListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * 移除所有监听器
   */
  removeAllListeners(): void {
    this.listeners = [];
  }

  /**
   * 通知所有监听器
   */
  private notifyListeners(previousState: RecordingState, currentState: RecordingState): void {
    this.listeners.forEach(listener => {
      try {
        listener(previousState, currentState);
      } catch (error) {
        console.error('状态变更监听器执行错误:', error);
      }
    });
  }

  /**
   * 检查是否正在录制
   */
  isRecording(): boolean {
    return this.state === 'recording';
  }

  /**
   * 检查是否已暂停
   */
  isPaused(): boolean {
    return this.state === 'paused';
  }

  /**
   * 检查是否已停止
   */
  isStopped(): boolean {
    return this.state === 'stopped';
  }

  /**
   * 检查是否空闲
   */
  isIdle(): boolean {
    return this.state === 'idle';
  }

  /**
   * 检查是否处于活动状态（录制中或暂停）
   */
  isActive(): boolean {
    return this.state === 'recording' || this.state === 'paused';
  }

  /**
   * 重置为初始状态
   */
  reset(): void {
    const previousState = this.state;
    this.state = 'idle';
    if (previousState !== 'idle') {
      this.notifyListeners(previousState, 'idle');
    }
  }

  /**
   * 获取可用的动作列表
   */
  getAvailableActions(): StateAction[] {
    return VALID_TRANSITIONS
      .filter(t => t.from === this.state)
      .map(t => t.action);
  }
}

// 创建单例实例
export const stateMachine = new RecordingStateMachine();

// 辅助函数
export function canStart(): boolean {
  return stateMachine.canTransition('start');
}

export function canPause(): boolean {
  return stateMachine.canTransition('pause');
}

export function canResume(): boolean {
  return stateMachine.canTransition('resume');
}

export function canStop(): boolean {
  return stateMachine.canTransition('stop');
}

export function canClear(): boolean {
  return stateMachine.canTransition('clear');
}

