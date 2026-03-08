/**
 * 服务导出
 */

// 存储服务
export { StorageService, storageService, DEFAULT_SETTINGS } from './storage';
export type { Settings } from './storage';

// 状态机
export { RecordingStateMachine, stateMachine, canStart, canPause, canResume, canStop, canClear } from './state-machine';
export type { TransitionResult, StateChangeListener } from './state-machine';

// 导出服务
export { ExporterService, exporterService } from './exporter';
export type { ExportOptions } from './exporter';
