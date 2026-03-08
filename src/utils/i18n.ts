/**
 * 国际化工具 - 中文字符串
 */

/** 录制状态文本 */
export const STATE_TEXT = {
  idle: '空闲',
  recording: '记录中',
  paused: '已暂停',
  stopped: '已停止',
} as const;

/** 操作类型文本 */
export const ACTION_TEXT = {
  click: '点击',
  dblclick: '双击',
  input: '输入',
  change: '变更',
  scroll: '滚动',
  navigate: '导航',
  submit: '提交',
  hover: '悬停',
  drag: '拖拽',
  drop: '放置',
  upload: '上传',
  keydown: '按键',
  assertion: '断言',
} as const;

/** 断言类型文本 */
export const ASSERTION_TEXT = {
  exists: '元素存在',
  visible: '元素可见',
  text: '文本内容',
  attribute: '属性值',
  url: 'URL匹配',
} as const;

/** 导出格式文本 */
export const EXPORT_TEXT = {
  json: 'JSON 数据',
  playwright: 'Playwright 脚本',
  puppeteer: 'Puppeteer 脚本',
} as const;

/** 错误消息 */
export const ERROR_TEXT = {
  STORAGE_FULL: '存储空间已满，请导出并清空记录',
  MAX_RECORDS_REACHED: '已达到最大记录数量限制',
  INJECTION_FAILED: '无法注入内容脚本，请刷新页面重试',
  INVALID_STATE_TRANSITION: '当前状态不允许此操作',
  EXPORT_FAILED: '导出失败，请重试',
} as const;

/** 通用文本 */
export const COMMON_TEXT = {
  confirm: '确定',
  cancel: '取消',
  save: '保存',
  delete: '删除',
  clear: '清空',
  export: '导出',
  start: '开始',
  stop: '停止',
  pause: '暂停',
  resume: '继续',
} as const;

