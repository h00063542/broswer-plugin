/**
 * 悬浮面板模块入口
 * 导出公共 API
 */

// 核心功能
export {
  initFloatingPanel,
  destroyFloatingPanel,
  updateRecordCount,
} from './panel';

// 可见性控制
export {
  showPanel,
  hidePanel,
  toggleVisibility,
  isPanelVisible,
} from './panel';

// 状态查询（如需要）
export {
  isVisible,
  isMinimized,
  getState,
} from './state';

