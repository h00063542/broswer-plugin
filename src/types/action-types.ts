/**
 * 操作类型定义
 */

/** 用户操作类型 */
export type ActionType =
  | 'click'      // 点击
  | 'dblclick'   // 双击
  | 'input'      // 输入
  | 'change'     // 值变化
  | 'keydown'    // 按下键
  | 'keyup'      // 释放键
  | 'scroll'     // 滚动
  | 'navigate'   // 导航
  | 'hover'      // 悬停
  | 'drag'       // 拖拽
  | 'submit'     // 表单提交
  | 'upload'     // 文件上传
  | 'assertion'; // 断言

/** 断言类型 */
export type AssertionType =
  | 'exists'     // 元素存在
  | 'visible'    // 元素可见
  | 'text'       // 文本内容
  | 'attribute'  // 属性值
  | 'url';       // URL 匹配

/** 导出格式 */
export type ExportFormat =
  | 'json'       // JSON 格式
  | 'playwright' // Playwright 脚本
  | 'puppeteer'; // Puppeteer 脚本

/** 选择器策略 */
export type SelectorStrategy =
  | 'id'         // ID 选择器
  | 'css'        // CSS 选择器
  | 'xpath'      // XPath
  | 'text'       // 文本内容
  | 'combined'   // 组合选择器
  | 'aria'       // ARIA 标签
  | 'data-testid' // data-testid
  | 'name'       // name 属性
  | 'css-path';  // CSS 路径

/** 操作类型中文映射 */
export const ACTION_TYPE_NAMES: Record<ActionType, string> = {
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

/** 操作类型图标映射 */
export const ACTION_TYPE_ICONS: Record<ActionType, string> = {
  click: '👆',
  dblclick: '👆',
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

/** 断言类型中文映射 */
export const ASSERTION_TYPE_NAMES: Record<AssertionType, string> = {
  exists: '元素存在',
  visible: '元素可见',
  text: '文本内容',
  attribute: '属性值',
  url: 'URL 匹配',
};
