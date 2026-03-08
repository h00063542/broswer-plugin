# 技术研究：浏览器行为记录器 Chrome 插件

**分支**: `001-browser-behavior-recorder` | **日期**: 2024-11-27

## 研究概要

本文档记录了实现浏览器行为记录器 Chrome 插件所需的技术研究结果。

---

## 1. Chrome 扩展架构选择

### 决策
采用 **Manifest V3** 架构

### 理由
- Chrome 已宣布逐步淘汰 Manifest V2，2024年后新扩展必须使用 V3
- Manifest V3 提供更好的安全性和性能
- Service Worker 替代持久后台页面，降低内存占用
- 目标用户使用 Chrome 88+ 版本，完全支持 V3

### 考虑的替代方案
| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| Manifest V2 | 更成熟、文档更多 | 即将被淘汰 | 不推荐 |
| Manifest V3 | 未来标准、更安全 | 部分 API 有变化 | ✅ 选择 |

---

## 2. 事件捕获策略

### 决策
使用 **Content Script + 事件委托** 模式

### 理由
- Content Script 可以访问页面 DOM 和事件
- 事件委托在 document 级别监听，避免为每个元素单独绑定
- 使用 capture 阶段确保在元素处理前捕获事件
- 支持动态加载的内容

### 实现细节

```typescript
// 事件监听配置
const TRACKED_EVENTS = {
  click: { capture: true, passive: true },
  input: { capture: true, passive: true },
  change: { capture: true, passive: true },
  scroll: { capture: true, passive: true },
  submit: { capture: true, passive: false },
  dragstart: { capture: true, passive: true },
  drop: { capture: true, passive: true }
};
```

### 考虑的替代方案
| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| MutationObserver | 可监控 DOM 变化 | 无法捕获用户交互 | 仅用于辅助 |
| 直接元素绑定 | 精确控制 | 性能差、无法处理动态内容 | 不推荐 |
| 事件委托 | 高效、支持动态内容 | 需要正确处理事件冒泡 | ✅ 选择 |

---

## 3. 元素选择器生成策略

### 决策
采用 **多策略优先级选择器生成**

### 理由
- 不同网站的 DOM 结构差异大
- 单一选择器策略无法适应所有场景
- 需要平衡唯一性、稳定性和可读性

### 选择器优先级
1. **data-testid / data-test** - 最稳定，专为测试设计
2. **id** - 唯一但可能动态生成
3. **aria-label / role** - 语义化，较稳定
4. **唯一 class 组合** - 常见但可能变化
5. **XPath** - 最后备选，基于 DOM 结构

### 实现算法
```typescript
function generateSelectors(element: Element): SelectorStrategy[] {
  const selectors: SelectorStrategy[] = [];
  
  // 1. 检查 data-testid
  if (element.dataset.testid) {
    selectors.push({
      type: 'data-testid',
      value: `[data-testid="${element.dataset.testid}"]`,
      confidence: 1.0
    });
  }
  
  // 2. 检查 id
  if (element.id && !isGeneratedId(element.id)) {
    selectors.push({
      type: 'id',
      value: `#${element.id}`,
      confidence: 0.9
    });
  }
  
  // 3-5. 继续其他策略...
  return selectors;
}
```

---

## 4. 状态管理方案

### 决策
采用 **有限状态机 (FSM)** 管理录制状态

### 理由
- 录制状态转换有明确规则
- 避免非法状态转换
- 便于调试和测试

### 状态图
```
       ┌─────────────────────────────────────────┐
       │                                         │
       ▼                                         │
   ┌───────┐    开始    ┌──────────┐    停止    │
   │ 空闲  │──────────►│  记录中  │────────────►│
   └───────┘           └──────────┘             │
       ▲                    │ ▲                 │
       │                暂停 │ │ 继续            │
       │                    ▼ │                 │
       │               ┌──────────┐    停止    │
       └───────────────│  已暂停  │────────────┘
           清空        └──────────┘
```

### 状态定义
```typescript
type RecordingState = 'idle' | 'recording' | 'paused' | 'stopped';

type StateTransition = {
  from: RecordingState;
  to: RecordingState;
  action: string;
};

const VALID_TRANSITIONS: StateTransition[] = [
  { from: 'idle', to: 'recording', action: 'start' },
  { from: 'recording', to: 'paused', action: 'pause' },
  { from: 'recording', to: 'stopped', action: 'stop' },
  { from: 'paused', to: 'recording', action: 'resume' },
  { from: 'paused', to: 'stopped', action: 'stop' },
  { from: 'stopped', to: 'idle', action: 'clear' },
  { from: 'stopped', to: 'recording', action: 'start' }
];
```

---

## 5. 数据存储方案

### 决策
使用 **chrome.storage.local** API

### 理由
- Chrome 扩展原生 API，无需额外依赖
- 支持最大 10MB 存储（UNLIMITED 权限下无限制）
- 自动序列化/反序列化 JSON
- 支持异步操作，不阻塞 UI

### 存储结构
```typescript
interface StorageSchema {
  // 当前会话
  currentSession: RecordingSession | null;
  
  // 设置
  settings: {
    captureHover: boolean;
    autoSave: boolean;
    autoSaveInterval: number;
    maxRecords: number;
  };
  
  // 历史会话（可选）
  sessionHistory: RecordingSession[];
}
```

### 考虑的替代方案
| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| localStorage | 简单 | 仅 5MB，同步阻塞 | 不推荐 |
| IndexedDB | 容量大、支持复杂查询 | API 复杂 | 未来可扩展 |
| chrome.storage.local | 原生、简单、够用 | 单值 10MB 限制 | ✅ 选择 |

---

## 6. 导出脚本生成策略

### 决策
采用 **模板引擎 + AST 生成** 混合方案

### 理由
- 简单操作使用字符串模板，开发效率高
- 复杂逻辑使用代码生成，确保正确性
- 生成的代码需要可读、可维护

### Playwright 导出示例
```typescript
// 生成器输入
const record: ActionRecord = {
  type: 'click',
  element: { selector: '[data-testid="submit"]' },
  timestamp: 1234567890
};

// 生成器输出
`await page.click('[data-testid="submit"]'); // 点击提交按钮`
```

### Puppeteer 导出示例
```typescript
// 生成器输出
`await page.click('[data-testid="submit"]'); // 点击提交按钮`
```

### 操作类型映射表
| 操作类型 | Playwright | Puppeteer |
|----------|------------|-----------|
| click | `page.click(selector)` | `page.click(selector)` |
| type | `page.fill(selector, text)` | `page.type(selector, text)` |
| scroll | `page.evaluate(fn)` | `page.evaluate(fn)` |
| navigate | `page.goto(url)` | `page.goto(url)` |
| drag | `page.dragAndDrop(src, dst)` | 自定义实现 |
| upload | `page.setInputFiles(selector, file)` | `uploadFile()` |

---

## 7. iframe 处理策略

### 决策
**同源 iframe 注入内容脚本，跨域标记不可用**

### 理由
- 浏览器安全策略限制跨域 iframe 访问
- 同源 iframe 可以通过 `all_frames: true` 注入
- 为用户提供清晰的限制说明

### 实现方案
```json
// manifest.json
{
  "content_scripts": [{
    "matches": ["<all_urls>"],
    "js": ["content/recorder.js"],
    "all_frames": true  // 注入所有同源 iframe
  }]
}
```

### 跨域 iframe 处理
```typescript
// 检测跨域 iframe
function isAccessibleFrame(frame: HTMLIFrameElement): boolean {
  try {
    // 尝试访问 frame 内容
    return frame.contentDocument !== null;
  } catch (e) {
    // 跨域抛出安全异常
    return false;
  }
}

// 记录跨域 iframe 信息
if (!isAccessibleFrame(iframe)) {
  record.note = '跨域 iframe，无法记录内部操作';
}
```

---

## 8. 性能优化策略

### 决策
采用 **防抖 + 批量处理 + 虚拟列表**

### 事件防抖
- scroll 事件：100ms 防抖
- mousemove（若启用）：200ms 防抖
- 连续输入：合并为单条记录

### 批量存储
```typescript
// 每 5 秒或每 10 条记录批量保存
const BATCH_SIZE = 10;
const BATCH_INTERVAL = 5000;

let pendingRecords: ActionRecord[] = [];

function scheduleFlush() {
  if (pendingRecords.length >= BATCH_SIZE) {
    flushToStorage();
  } else {
    setTimeout(flushToStorage, BATCH_INTERVAL);
  }
}
```

### 弹窗列表虚拟化
- 仅渲染可见区域的记录项
- 大数据量时保持流畅滚动

---

## 9. 断言实现方案

### 决策
使用 **右键上下文菜单 + 弹窗模态框**

### 理由
- 右键菜单符合用户操作习惯
- 弹窗提供完整的断言配置界面
- 支持快速添加常用断言

### 右键菜单结构
```
添加断言
├── 元素存在
├── 元素可见
├── 文本内容...
├── 属性值...
└── 更多选项...
```

### 实现
```typescript
// 创建上下文菜单
chrome.contextMenus.create({
  id: 'add-assertion',
  title: '添加断言',
  contexts: ['all']
});

chrome.contextMenus.create({
  id: 'assert-exists',
  parentId: 'add-assertion',
  title: '元素存在',
  contexts: ['all']
});
```

---

## 10. 开发工具链选择

### 决策
- **构建工具**: Vite + CRXJS
- **类型检查**: TypeScript 5.x
- **测试框架**: Vitest
- **代码规范**: ESLint + Prettier

### 理由
- Vite 开发体验好，热更新快
- CRXJS 是 Vite 的 Chrome 扩展插件，简化配置
- Vitest 与 Vite 生态一致，配置简单
- TypeScript 提供类型安全

### package.json 依赖
```json
{
  "devDependencies": {
    "@crxjs/vite-plugin": "^2.0.0-beta",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0",
    "eslint": "^8.55.0",
    "prettier": "^3.1.0"
  }
}
```

---

## 研究结论

所有技术问题已解决，可以进入 Phase 1 设计阶段。关键技术决策：

| 领域 | 决策 |
|------|------|
| 扩展架构 | Manifest V3 |
| 事件捕获 | Content Script + 事件委托 |
| 选择器策略 | 多策略优先级生成 |
| 状态管理 | 有限状态机 |
| 数据存储 | chrome.storage.local |
| 导出生成 | 模板 + 代码生成 |
| iframe | 同源注入，跨域标记 |
| 性能 | 防抖 + 批量 + 虚拟列表 |
| 开发工具 | Vite + CRXJS + TypeScript |

