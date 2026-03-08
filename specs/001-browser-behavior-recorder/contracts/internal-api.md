# 内部 API 契约：浏览器行为记录器 Chrome 插件

**分支**: `001-browser-behavior-recorder` | **日期**: 2024-11-27

## 概述

本文档定义了 Chrome 扩展各组件之间的消息传递 API 契约。Chrome 扩展使用消息传递机制在 Service Worker、Content Script 和 Popup 之间通信。

---

## 消息格式

### 基础消息结构

```typescript
interface Message<T = unknown> {
  /** 消息类型 */
  type: MessageType;
  /** 消息负载 */
  payload?: T;
  /** 消息来源 */
  source: 'popup' | 'content' | 'background';
  /** 消息 ID（用于请求-响应配对） */
  messageId?: string;
}

interface Response<T = unknown> {
  /** 是否成功 */
  success: boolean;
  /** 响应数据 */
  data?: T;
  /** 错误信息 */
  error?: string;
}
```

---

## 消息类型枚举

```typescript
type MessageType = 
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
```

---

## API 契约详情

### 1. 录制控制 API

#### RECORDING_START - 开始录制

**方向**: Popup → Background → Content

```typescript
// 请求
interface RecordingStartRequest {
  type: 'RECORDING_START';
  payload: {
    /** 是否追加到现有记录 */
    append?: boolean;
  };
  source: 'popup';
}

// 响应
interface RecordingStartResponse {
  success: boolean;
  data?: {
    sessionId: string;
    startTime: number;
  };
  error?: string;
}
```

**流程**:
1. Popup 发送 START 消息到 Background
2. Background 创建新会话或恢复会话
3. Background 通知所有 Content Script 开始监听
4. 返回会话信息给 Popup

---

#### RECORDING_PAUSE - 暂停录制

**方向**: Popup → Background → Content

```typescript
// 请求
interface RecordingPauseRequest {
  type: 'RECORDING_PAUSE';
  source: 'popup';
}

// 响应
interface RecordingPauseResponse {
  success: boolean;
  data?: {
    pausedAt: number;
    recordCount: number;
  };
  error?: string;
}
```

---

#### RECORDING_RESUME - 继续录制

**方向**: Popup → Background → Content

```typescript
// 请求
interface RecordingResumeRequest {
  type: 'RECORDING_RESUME';
  source: 'popup';
}

// 响应
interface RecordingResumeResponse {
  success: boolean;
  data?: {
    resumedAt: number;
  };
  error?: string;
}
```

---

#### RECORDING_STOP - 停止录制

**方向**: Popup → Background → Content

```typescript
// 请求
interface RecordingStopRequest {
  type: 'RECORDING_STOP';
  source: 'popup';
}

// 响应
interface RecordingStopResponse {
  success: boolean;
  data?: {
    session: RecordingSession;
  };
  error?: string;
}
```

---

#### RECORDING_CLEAR - 清空记录

**方向**: Popup → Background

```typescript
// 请求
interface RecordingClearRequest {
  type: 'RECORDING_CLEAR';
  source: 'popup';
}

// 响应
interface RecordingClearResponse {
  success: boolean;
  error?: string;
}
```

---

### 2. 状态查询 API

#### GET_STATE - 获取当前状态

**方向**: Popup → Background

```typescript
// 请求
interface GetStateRequest {
  type: 'GET_STATE';
  source: 'popup';
}

// 响应
interface GetStateResponse {
  success: boolean;
  data?: {
    state: RecordingState;
    session: RecordingSession | null;
    recordCount: number;
  };
  error?: string;
}
```

---

#### GET_RECORDS - 获取记录列表

**方向**: Popup → Background

```typescript
// 请求
interface GetRecordsRequest {
  type: 'GET_RECORDS';
  payload?: {
    /** 分页起始位置 */
    offset?: number;
    /** 每页数量 */
    limit?: number;
    /** 过滤条件 */
    filter?: {
      type?: ActionType[];
      pageUrl?: string;
    };
  };
  source: 'popup';
}

// 响应
interface GetRecordsResponse {
  success: boolean;
  data?: {
    records: ActionRecord[];
    total: number;
    hasMore: boolean;
  };
  error?: string;
}
```

---

#### GET_SETTINGS - 获取设置

**方向**: Popup → Background

```typescript
// 请求
interface GetSettingsRequest {
  type: 'GET_SETTINGS';
  source: 'popup';
}

// 响应
interface GetSettingsResponse {
  success: boolean;
  data?: Settings;
  error?: string;
}
```

---

### 3. 数据操作 API

#### ADD_RECORD - 添加记录

**方向**: Content → Background

```typescript
// 请求
interface AddRecordRequest {
  type: 'ADD_RECORD';
  payload: {
    record: Omit<ActionRecord, 'id'>;
  };
  source: 'content';
}

// 响应
interface AddRecordResponse {
  success: boolean;
  data?: {
    recordId: string;
    recordCount: number;
  };
  error?: string;
}
```

---

#### DELETE_RECORD - 删除记录

**方向**: Popup → Background

```typescript
// 请求
interface DeleteRecordRequest {
  type: 'DELETE_RECORD';
  payload: {
    recordId: string;
  };
  source: 'popup';
}

// 响应
interface DeleteRecordResponse {
  success: boolean;
  data?: {
    recordCount: number;
  };
  error?: string;
}
```

---

#### ADD_ASSERTION - 添加断言

**方向**: Content → Background (通过右键菜单)

```typescript
// 请求
interface AddAssertionRequest {
  type: 'ADD_ASSERTION';
  payload: {
    assertion: Omit<Assertion, 'id' | 'timestamp'>;
  };
  source: 'content';
}

// 响应
interface AddAssertionResponse {
  success: boolean;
  data?: {
    assertionId: string;
  };
  error?: string;
}
```

---

#### UPDATE_SETTINGS - 更新设置

**方向**: Popup → Background

```typescript
// 请求
interface UpdateSettingsRequest {
  type: 'UPDATE_SETTINGS';
  payload: {
    settings: Partial<Settings>;
  };
  source: 'popup';
}

// 响应
interface UpdateSettingsResponse {
  success: boolean;
  error?: string;
}
```

---

### 4. 导出 API

#### EXPORT_JSON - 导出 JSON

**方向**: Popup → Background

```typescript
// 请求
interface ExportJsonRequest {
  type: 'EXPORT_JSON';
  payload?: {
    includeMetadata?: boolean;
    includeTimestamps?: boolean;
  };
  source: 'popup';
}

// 响应
interface ExportJsonResponse {
  success: boolean;
  data?: {
    content: string;  // JSON 字符串
    filename: string;
  };
  error?: string;
}
```

---

#### EXPORT_PLAYWRIGHT - 导出 Playwright 脚本

**方向**: Popup → Background

```typescript
// 请求
interface ExportPlaywrightRequest {
  type: 'EXPORT_PLAYWRIGHT';
  payload?: {
    /** 是否包含注释 */
    includeComments?: boolean;
    /** 是否使用 TypeScript */
    useTypeScript?: boolean;
  };
  source: 'popup';
}

// 响应
interface ExportPlaywrightResponse {
  success: boolean;
  data?: {
    content: string;  // 脚本内容
    filename: string;
  };
  error?: string;
}
```

---

#### EXPORT_PUPPETEER - 导出 Puppeteer 脚本

**方向**: Popup → Background

```typescript
// 请求
interface ExportPuppeteerRequest {
  type: 'EXPORT_PUPPETEER';
  payload?: {
    includeComments?: boolean;
    useTypeScript?: boolean;
  };
  source: 'popup';
}

// 响应
interface ExportPuppeteerResponse {
  success: boolean;
  data?: {
    content: string;
    filename: string;
  };
  error?: string;
}
```

---

### 5. 同步通知 API

这些消息由 Background 主动推送到 Popup 和 Content Script。

#### STATE_CHANGED - 状态变更通知

**方向**: Background → Popup, Content

```typescript
interface StateChangedNotification {
  type: 'STATE_CHANGED';
  payload: {
    previousState: RecordingState;
    currentState: RecordingState;
    timestamp: number;
  };
  source: 'background';
}
```

---

#### RECORD_ADDED - 记录添加通知

**方向**: Background → Popup

```typescript
interface RecordAddedNotification {
  type: 'RECORD_ADDED';
  payload: {
    record: ActionRecord;
    totalCount: number;
  };
  source: 'background';
}
```

---

#### ERROR_OCCURRED - 错误通知

**方向**: Background → Popup

```typescript
interface ErrorNotification {
  type: 'ERROR_OCCURRED';
  payload: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
  source: 'background';
}

type ErrorCode = 
  | 'STORAGE_FULL'
  | 'MAX_RECORDS_REACHED'
  | 'INJECTION_FAILED'
  | 'INVALID_STATE_TRANSITION'
  | 'EXPORT_FAILED';
```

---

## 右键菜单 API

### 上下文菜单定义

```typescript
// 菜单结构
const CONTEXT_MENUS = {
  'add-assertion': {
    title: '添加断言',
    contexts: ['all'],
    children: {
      'assert-exists': { title: '元素存在' },
      'assert-visible': { title: '元素可见' },
      'assert-text': { title: '文本内容...' },
      'assert-attribute': { title: '属性值...' },
      'assert-url': { title: 'URL 匹配...' }
    }
  }
};
```

### 菜单点击处理

```typescript
// 菜单点击事件
interface ContextMenuClickInfo {
  menuItemId: string;
  pageUrl: string;
  frameId: number;
  targetElementId?: string;  // 通过 Content Script 获取
}

// 处理流程
// 1. Background 接收 chrome.contextMenus.onClicked
// 2. Background 向点击所在的 Content Script 请求元素信息
// 3. Content Script 返回被右键点击的元素的 ElementInfo
// 4. 对于需要用户输入的断言类型，Popup 显示输入对话框
// 5. 用户确认后，通过 ADD_ASSERTION API 添加断言
```

---

## 错误处理约定

### 错误响应格式

```typescript
interface ErrorResponse {
  success: false;
  error: string;  // 用户友好的中文错误消息
  errorCode?: ErrorCode;
  details?: {
    // 开发调试信息
    stack?: string;
    context?: unknown;
  };
}
```

### 标准错误消息（中文）

| 错误码 | 消息 |
|--------|------|
| STORAGE_FULL | 存储空间已满，请导出并清空记录 |
| MAX_RECORDS_REACHED | 已达到最大记录数量限制 |
| INJECTION_FAILED | 无法注入内容脚本，请刷新页面重试 |
| INVALID_STATE_TRANSITION | 当前状态不允许此操作 |
| EXPORT_FAILED | 导出失败，请重试 |

---

## 消息通信示例

### Popup 发送消息到 Background

```typescript
// popup.ts
async function startRecording() {
  const response = await chrome.runtime.sendMessage<
    RecordingStartRequest,
    RecordingStartResponse
  >({
    type: 'RECORDING_START',
    payload: { append: false },
    source: 'popup'
  });
  
  if (response.success) {
    console.log('录制已开始:', response.data.sessionId);
  } else {
    console.error('启动失败:', response.error);
  }
}
```

### Background 向 Content Script 广播

```typescript
// service-worker.ts
async function broadcastStateChange(
  previousState: RecordingState,
  currentState: RecordingState
) {
  const tabs = await chrome.tabs.query({ active: true });
  
  for (const tab of tabs) {
    if (tab.id) {
      chrome.tabs.sendMessage(tab.id, {
        type: 'STATE_CHANGED',
        payload: { previousState, currentState, timestamp: Date.now() },
        source: 'background'
      });
    }
  }
}
```

### Content Script 上报记录

```typescript
// recorder.ts
function reportAction(record: Omit<ActionRecord, 'id'>) {
  chrome.runtime.sendMessage<AddRecordRequest, AddRecordResponse>({
    type: 'ADD_RECORD',
    payload: { record },
    source: 'content'
  });
}
```

---

## 版本兼容性

### API 版本

当前版本: `1.0`

### 向后兼容承诺

- 新增字段使用可选属性
- 废弃字段保留至少一个主版本
- 破坏性变更需要主版本号升级

