# 数据模型：浏览器行为记录器 Chrome 插件

**分支**: `001-browser-behavior-recorder` | **日期**: 2024-11-27

## 概述

本文档定义了浏览器行为记录器的核心数据模型，包括实体定义、字段说明、验证规则和状态转换。

---

## 核心实体

### 1. ActionRecord（操作记录）

表示用户在页面上执行的单次操作。

```typescript
interface ActionRecord {
  /** 唯一标识符 */
  id: string;
  
  /** 操作类型 */
  type: ActionType;
  
  /** 目标元素信息 */
  element: ElementInfo | null;
  
  /** 操作相关数据 */
  data: ActionData;
  
  /** 操作发生时间戳 (Unix timestamp) */
  timestamp: number;
  
  /** 操作发生时的页面 URL */
  pageUrl: string;
  
  /** 操作发生时的页面标题 */
  pageTitle: string;
  
  /** 备注信息（如跨域 iframe 提示） */
  note?: string;
}
```

#### ActionType（操作类型枚举）

```typescript
type ActionType = 
  | 'click'      // 点击
  | 'dblclick'   // 双击
  | 'input'      // 输入
  | 'change'     // 值变更
  | 'scroll'     // 滚动
  | 'navigate'   // 页面导航
  | 'submit'     // 表单提交
  | 'hover'      // 鼠标悬停
  | 'drag'       // 拖拽
  | 'drop'       // 放置
  | 'upload'     // 文件上传
  | 'keydown'    // 按键
  | 'assertion'; // 断言标记
```

#### ActionData（操作数据联合类型）

```typescript
type ActionData = 
  | ClickData
  | InputData
  | ScrollData
  | NavigateData
  | DragData
  | UploadData
  | KeyData
  | AssertionData;

interface ClickData {
  /** 点击坐标 X */
  x: number;
  /** 点击坐标 Y */
  y: number;
  /** 鼠标按键 */
  button: 'left' | 'right' | 'middle';
}

interface InputData {
  /** 输入的文本内容 */
  value: string;
  /** 输入前的值 */
  previousValue?: string;
}

interface ScrollData {
  /** 滚动方向 */
  direction: 'up' | 'down' | 'left' | 'right';
  /** 滚动距离 (px) */
  distance: number;
  /** 滚动后的位置 */
  scrollTop: number;
  scrollLeft: number;
}

interface NavigateData {
  /** 目标 URL */
  url: string;
  /** 导航类型 */
  navigationType: 'link' | 'typed' | 'reload' | 'back' | 'forward';
}

interface DragData {
  /** 起始位置 */
  startX: number;
  startY: number;
  /** 结束位置 */
  endX: number;
  endY: number;
  /** 目标元素（放置位置） */
  targetElement?: ElementInfo;
}

interface UploadData {
  /** 上传的文件名列表（不含路径） */
  fileNames: string[];
}

interface KeyData {
  /** 按键名称 */
  key: string;
  /** 修饰键 */
  modifiers: {
    ctrl: boolean;
    alt: boolean;
    shift: boolean;
    meta: boolean;
  };
}

interface AssertionData {
  /** 断言类型 */
  assertionType: AssertionType;
  /** 期望值 */
  expectedValue?: string;
  /** 属性名（属性值断言使用） */
  attributeName?: string;
  /** 断言描述 */
  description?: string;
}
```

#### 验证规则

| 字段 | 规则 |
|------|------|
| id | 必填，UUID v4 格式 |
| type | 必填，必须是有效的 ActionType |
| timestamp | 必填，必须是正整数 |
| pageUrl | 必填，必须是有效的 URL |
| element | click/input/drag/upload 类型时必填 |

---

### 2. ElementInfo（元素信息）

表示页面上的一个 DOM 元素。

```typescript
interface ElementInfo {
  /** 元素标签名（小写） */
  tagName: string;
  
  /** 元素选择器列表（按优先级排序） */
  selectors: SelectorStrategy[];
  
  /** 元素的 id 属性 */
  id?: string;
  
  /** 元素的 class 列表 */
  classList: string[];
  
  /** 元素的文本内容（截取前 100 字符） */
  textContent?: string;
  
  /** 元素的 innerText（截取前 100 字符） */
  innerText?: string;
  
  /** 元素在 DOM 中的路径（用于调试） */
  domPath: string;
  
  /** 元素的边界矩形 */
  boundingRect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  
  /** 所在 iframe 的信息（如果在 iframe 中） */
  frameInfo?: {
    /** iframe 的选择器 */
    frameSelector: string;
    /** 是否跨域 */
    isCrossOrigin: boolean;
  };
}
```

#### SelectorStrategy（选择器策略）

```typescript
interface SelectorStrategy {
  /** 选择器类型 */
  type: 'data-testid' | 'id' | 'aria' | 'class' | 'xpath' | 'css';
  
  /** 选择器值 */
  value: string;
  
  /** 置信度 (0-1) */
  confidence: number;
}
```

#### 选择器优先级

1. `data-testid` (confidence: 1.0)
2. `id` - 非动态生成的 (confidence: 0.9)
3. `aria` - aria-label, role 等 (confidence: 0.8)
4. `class` - 唯一类名组合 (confidence: 0.6)
5. `xpath` - DOM 路径 (confidence: 0.4)
6. `css` - 复合 CSS 选择器 (confidence: 0.5)

---

### 3. Assertion（断言标记）

表示用户添加的验证检查点。

```typescript
interface Assertion {
  /** 唯一标识符 */
  id: string;
  
  /** 断言类型 */
  type: AssertionType;
  
  /** 目标元素 */
  element: ElementInfo;
  
  /** 期望值（文本内容、属性值断言使用） */
  expectedValue?: string;
  
  /** 属性名（属性值断言使用） */
  attributeName?: string;
  
  /** 用户自定义描述 */
  description?: string;
  
  /** 创建时间戳 */
  timestamp: number;
  
  /** 创建时的页面 URL */
  pageUrl: string;
}
```

#### AssertionType（断言类型枚举）

```typescript
type AssertionType = 
  | 'exists'        // 元素存在
  | 'visible'       // 元素可见
  | 'text'          // 文本内容匹配
  | 'attribute'     // 属性值匹配
  | 'url';          // URL 匹配
```

#### 断言验证规则

| 断言类型 | 必填字段 |
|----------|----------|
| exists | element |
| visible | element |
| text | element, expectedValue |
| attribute | element, attributeName, expectedValue |
| url | expectedValue（URL 或正则） |

---

### 4. RecordingSession（记录会话）

表示一次完整的录制会话。

```typescript
interface RecordingSession {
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
  metadata: {
    /** Chrome 版本 */
    chromeVersion: string;
    /** 插件版本 */
    extensionVersion: string;
    /** 用户代理 */
    userAgent: string;
  };
}
```

#### RecordingState（录制状态枚举）

```typescript
type RecordingState = 
  | 'idle'       // 空闲（未开始）
  | 'recording'  // 记录中
  | 'paused'     // 已暂停
  | 'stopped';   // 已停止
```

#### 状态转换规则

```
idle      → recording  (action: start)
recording → paused     (action: pause)
recording → stopped    (action: stop)
paused    → recording  (action: resume)
paused    → stopped    (action: stop)
stopped   → idle       (action: clear)
stopped   → recording  (action: start, 追加模式)
```

---

### 5. Settings（用户设置）

表示用户的插件配置。

```typescript
interface Settings {
  /** 是否捕获悬停事件 */
  captureHover: boolean;
  
  /** 是否自动保存 */
  autoSave: boolean;
  
  /** 自动保存间隔 (毫秒) */
  autoSaveInterval: number;
  
  /** 最大记录数量 */
  maxRecords: number;
  
  /** 默认导出格式 */
  defaultExportFormat: ExportFormat;
  
  /** 是否显示通知 */
  showNotifications: boolean;
  
  /** 界面语言（当前固定为中文） */
  language: 'zh-CN';
}
```

#### 默认设置值

```typescript
const DEFAULT_SETTINGS: Settings = {
  captureHover: false,
  autoSave: true,
  autoSaveInterval: 5000,
  maxRecords: 1000,
  defaultExportFormat: 'json',
  showNotifications: true,
  language: 'zh-CN'
};
```

---

## 存储架构

### Chrome Storage Schema

```typescript
interface StorageSchema {
  /** 当前活动会话 */
  currentSession: RecordingSession | null;
  
  /** 用户设置 */
  settings: Settings;
  
  /** 待保存的记录缓冲区（防止数据丢失） */
  pendingRecords: ActionRecord[];
  
  /** 上次自动保存时间 */
  lastAutoSave: number;
}
```

### 存储键

| 键名 | 类型 | 说明 |
|------|------|------|
| `session` | RecordingSession | 当前会话 |
| `settings` | Settings | 用户设置 |
| `pending` | ActionRecord[] | 待保存缓冲区 |
| `lastSave` | number | 上次保存时间 |

---

## 导出格式

### ExportFormat（导出格式枚举）

```typescript
type ExportFormat = 
  | 'json'       // 原始 JSON 数据
  | 'playwright' // Playwright 测试脚本
  | 'puppeteer'; // Puppeteer 测试脚本
```

### JSON 导出结构

```typescript
interface ExportedData {
  /** 导出版本 */
  version: '1.0';
  
  /** 导出时间 */
  exportedAt: string;
  
  /** 会话信息 */
  session: RecordingSession;
  
  /** 导出设置 */
  exportSettings: {
    includeMetadata: boolean;
    includeTimestamps: boolean;
  };
}
```

---

## 实体关系图

```
┌─────────────────────────────────────────────────────────────┐
│                    RecordingSession                          │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ id, name, startTime, endTime, state, recordCount    │    │
│  └─────────────────────────────────────────────────────┘    │
│                           │                                  │
│                           │ 1:N                              │
│                           ▼                                  │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   ActionRecord                       │    │
│  │  ┌───────────────────────────────────────────────┐  │    │
│  │  │ id, type, timestamp, pageUrl, data            │  │    │
│  │  └───────────────────────────────────────────────┘  │    │
│  │                       │                              │    │
│  │                       │ 1:1                          │    │
│  │                       ▼                              │    │
│  │  ┌───────────────────────────────────────────────┐  │    │
│  │  │                 ElementInfo                    │  │    │
│  │  │  ┌─────────────────────────────────────────┐  │  │    │
│  │  │  │ tagName, selectors[], classList, rect   │  │  │    │
│  │  │  └─────────────────────────────────────────┘  │  │    │
│  │  │                     │                          │  │    │
│  │  │                     │ 1:N                      │  │    │
│  │  │                     ▼                          │  │    │
│  │  │  ┌─────────────────────────────────────────┐  │  │    │
│  │  │  │           SelectorStrategy              │  │  │    │
│  │  │  │  type, value, confidence                │  │  │    │
│  │  │  └─────────────────────────────────────────┘  │  │    │
│  │  └───────────────────────────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                       Settings                               │
│  captureHover, autoSave, autoSaveInterval, maxRecords       │
│  defaultExportFormat, showNotifications, language            │
└─────────────────────────────────────────────────────────────┘
```

---

## 索引和查询优化

### 主要查询场景

1. **按时间范围查询记录** - 使用 timestamp 字段
2. **按操作类型过滤** - 使用 type 字段
3. **按页面 URL 过滤** - 使用 pageUrl 字段

### 内存中索引

```typescript
// 运行时索引结构
interface RecordIndex {
  byType: Map<ActionType, Set<string>>;  // 按类型索引
  byUrl: Map<string, Set<string>>;       // 按 URL 索引
}
```

---

## 版本兼容性

### 数据迁移策略

```typescript
interface DataMigration {
  fromVersion: string;
  toVersion: string;
  migrate: (data: unknown) => unknown;
}

const migrations: DataMigration[] = [
  // 未来版本升级时添加迁移逻辑
];
```

