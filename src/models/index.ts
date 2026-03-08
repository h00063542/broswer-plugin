/**
 * 模型导出
 */

// 元素信息
export type { ElementInfo, SelectorStrategy, SelectorType, FrameInfo, BoundingRect } from './element-info';
export { createElementInfo, generateSelectors, getBestSelector } from './element-info';

// 操作记录
export type {
  ActionRecord,
  ActionData,
  ClickData,
  InputData,
  KeyData,
  KeyModifiers,
  ScrollData,
  NavigateData,
  HoverData,
  DragData,
  UploadData,
  SubmitData,
  AssertionData,
  ChangeData,
  RecordElementInfo,
} from './action-record';
export {
  createActionRecord,
  getActionTypeName,
  getActionTypeIcon,
} from './action-record';

// 断言
export type { Assertion } from './assertion';
export { createAssertion } from './assertion';

// 会话
export type { RecordingSession } from './session';
export {
  createSession,
  addRecordToSession,
  removeRecordFromSession,
  updateSessionState,
} from './session';
