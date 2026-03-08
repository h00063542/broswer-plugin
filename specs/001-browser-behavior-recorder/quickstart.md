# 快速开始：浏览器行为记录器 Chrome 插件

**分支**: `001-browser-behavior-recorder` | **日期**: 2024-11-27

## 环境要求

- **Node.js**: 18.x 或更高版本
- **包管理器**: pnpm (推荐) 或 npm
- **浏览器**: Chrome 88+ (支持 Manifest V3)
- **编辑器**: VS Code (推荐，带有 TypeScript 支持)

---

## 项目初始化

### 1. 创建项目结构

```bash
# 创建项目目录
mkdir browser-behavior-recorder
cd browser-behavior-recorder

# 初始化 package.json
pnpm init
```

### 2. 安装依赖

```bash
# 安装开发依赖
pnpm add -D typescript vite @crxjs/vite-plugin vitest
pnpm add -D @types/chrome eslint prettier

# 初始化 TypeScript
pnpm tsc --init
```

### 3. 配置文件

#### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "dist",
    "rootDir": "src",
    "types": ["chrome", "vitest/globals"]
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

#### `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './src/manifest.json';

export default defineConfig({
  plugins: [crx({ manifest })],
  build: {
    outDir: 'dist',
    sourcemap: true
  }
});
```

#### `package.json` 脚本

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest",
    "test:run": "vitest run",
    "lint": "eslint src --ext .ts",
    "format": "prettier --write src/**/*.ts"
  }
}
```

---

## 创建基础文件

### 4. 扩展清单文件

`src/manifest.json`:

```json
{
  "manifest_version": 3,
  "name": "浏览器行为记录器",
  "version": "1.0.0",
  "description": "记录浏览器操作行为，支持导出为 Playwright/Puppeteer 测试脚本",
  "default_locale": "zh_CN",
  
  "permissions": [
    "activeTab",
    "storage",
    "contextMenus",
    "scripting"
  ],
  
  "background": {
    "service_worker": "background/service-worker.ts",
    "type": "module"
  },
  
  "content_scripts": [{
    "matches": ["<all_urls>"],
    "js": ["content/recorder.ts"],
    "all_frames": true,
    "run_at": "document_start"
  }],
  
  "action": {
    "default_popup": "popup/popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    },
    "default_title": "浏览器行为记录器"
  },
  
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

### 5. 目录结构创建

```bash
# 创建源码目录
mkdir -p src/{background,content,popup,models,services,utils,types}
mkdir -p src/icons
mkdir -p tests/{unit,integration}
```

---

## 核心文件实现

### 6. 类型定义入口

`src/types/index.ts`:

```typescript
// 导出所有类型定义
export * from './action-types';
export * from './messages';
export * from './state';
```

### 7. Service Worker 入口

`src/background/service-worker.ts`:

```typescript
import { MessageType } from '../types';

// 初始化上下文菜单
chrome.runtime.onInstalled.addListener(() => {
  console.log('浏览器行为记录器已安装');
  
  // 创建断言菜单
  chrome.contextMenus.create({
    id: 'add-assertion',
    title: '添加断言',
    contexts: ['all']
  });
});

// 消息处理
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('收到消息:', message.type);
  
  // 异步处理
  handleMessage(message, sender).then(sendResponse);
  
  // 返回 true 表示异步响应
  return true;
});

async function handleMessage(message: any, sender: chrome.runtime.MessageSender) {
  // TODO: 实现消息处理逻辑
  return { success: true };
}
```

### 8. Content Script 入口

`src/content/recorder.ts`:

```typescript
// 录制状态
let isRecording = false;

// 监听状态变化
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'STATE_CHANGED') {
    isRecording = message.payload.currentState === 'recording';
    console.log('录制状态:', isRecording ? '记录中' : '已停止');
  }
  sendResponse({ success: true });
  return true;
});

// 事件监听器
document.addEventListener('click', handleClick, { capture: true, passive: true });
document.addEventListener('input', handleInput, { capture: true, passive: true });

function handleClick(event: MouseEvent) {
  if (!isRecording) return;
  
  const target = event.target as HTMLElement;
  console.log('捕获点击:', target.tagName);
  
  // TODO: 生成记录并发送到 background
}

function handleInput(event: Event) {
  if (!isRecording) return;
  
  const target = event.target as HTMLInputElement;
  console.log('捕获输入:', target.value);
  
  // TODO: 生成记录并发送到 background
}
```

### 9. Popup 界面

`src/popup/popup.html`:

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>浏览器行为记录器</title>
  <link rel="stylesheet" href="popup.css">
</head>
<body>
  <div class="container">
    <header>
      <h1>行为记录器</h1>
      <span id="status" class="status idle">空闲</span>
    </header>
    
    <div class="controls">
      <button id="btn-start" class="btn primary">开始记录</button>
      <button id="btn-pause" class="btn" disabled>暂停</button>
      <button id="btn-stop" class="btn" disabled>停止</button>
    </div>
    
    <div class="records">
      <div class="records-header">
        <span>操作记录</span>
        <span id="record-count">0 条</span>
      </div>
      <ul id="record-list" class="record-list">
        <!-- 记录列表动态渲染 -->
      </ul>
    </div>
    
    <div class="actions">
      <button id="btn-export" class="btn">导出</button>
      <button id="btn-clear" class="btn danger">清空</button>
    </div>
  </div>
  
  <script type="module" src="popup.ts"></script>
</body>
</html>
```

`src/popup/popup.css`:

```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  width: 360px;
  min-height: 400px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  color: #333;
  background: #f5f5f5;
}

.container {
  padding: 16px;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

h1 {
  font-size: 18px;
  font-weight: 600;
}

.status {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status.idle { background: #e0e0e0; color: #666; }
.status.recording { background: #ff5252; color: white; }
.status.paused { background: #ffc107; color: #333; }
.status.stopped { background: #4caf50; color: white; }

.controls {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.btn {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn.primary {
  background: #2196f3;
  color: white;
}

.btn.primary:hover:not(:disabled) {
  background: #1976d2;
}

.btn.danger {
  background: #f44336;
  color: white;
}

.records {
  background: white;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
  max-height: 200px;
  overflow-y: auto;
}

.records-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-weight: 500;
}

.record-list {
  list-style: none;
}

.record-item {
  padding: 8px;
  border-bottom: 1px solid #eee;
  font-size: 13px;
}

.record-item:last-child {
  border-bottom: none;
}

.actions {
  display: flex;
  gap: 8px;
}
```

`src/popup/popup.ts`:

```typescript
// DOM 元素
const statusEl = document.getElementById('status')!;
const recordCountEl = document.getElementById('record-count')!;
const recordListEl = document.getElementById('record-list')!;

const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnStop = document.getElementById('btn-stop') as HTMLButtonElement;
const btnExport = document.getElementById('btn-export') as HTMLButtonElement;
const btnClear = document.getElementById('btn-clear') as HTMLButtonElement;

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  await refreshState();
  setupEventListeners();
});

async function refreshState() {
  const response = await chrome.runtime.sendMessage({
    type: 'GET_STATE',
    source: 'popup'
  });
  
  if (response.success) {
    updateUI(response.data);
  }
}

function setupEventListeners() {
  btnStart.addEventListener('click', () => sendCommand('RECORDING_START'));
  btnPause.addEventListener('click', () => sendCommand('RECORDING_PAUSE'));
  btnStop.addEventListener('click', () => sendCommand('RECORDING_STOP'));
  btnClear.addEventListener('click', () => sendCommand('RECORDING_CLEAR'));
  btnExport.addEventListener('click', showExportDialog);
}

async function sendCommand(type: string) {
  const response = await chrome.runtime.sendMessage({
    type,
    source: 'popup'
  });
  
  if (response.success) {
    await refreshState();
  } else {
    alert(response.error || '操作失败');
  }
}

function updateUI(state: any) {
  // 更新状态显示
  const statusMap: Record<string, string> = {
    idle: '空闲',
    recording: '记录中',
    paused: '已暂停',
    stopped: '已停止'
  };
  
  statusEl.textContent = statusMap[state.state] || state.state;
  statusEl.className = `status ${state.state}`;
  
  // 更新按钮状态
  btnStart.disabled = state.state === 'recording';
  btnPause.disabled = state.state !== 'recording';
  btnStop.disabled = state.state === 'idle';
  
  // 更新记录数
  recordCountEl.textContent = `${state.recordCount} 条`;
}

async function showExportDialog() {
  // TODO: 实现导出对话框
  const format = prompt('选择导出格式:\n1. JSON\n2. Playwright\n3. Puppeteer', '1');
  
  const formatMap: Record<string, string> = {
    '1': 'EXPORT_JSON',
    '2': 'EXPORT_PLAYWRIGHT',
    '3': 'EXPORT_PUPPETEER'
  };
  
  if (format && formatMap[format]) {
    const response = await chrome.runtime.sendMessage({
      type: formatMap[format],
      source: 'popup'
    });
    
    if (response.success) {
      downloadFile(response.data.content, response.data.filename);
    }
  }
}

function downloadFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
```

---

## 开发运行

### 10. 启动开发服务器

```bash
# 启动开发模式
pnpm dev
```

### 11. 加载扩展到 Chrome

1. 打开 Chrome，访问 `chrome://extensions/`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择项目的 `dist` 目录

### 12. 测试扩展

1. 点击浏览器工具栏的扩展图标
2. 点击「开始记录」按钮
3. 在任意网页上进行点击、输入等操作
4. 返回扩展弹窗查看记录
5. 点击「导出」保存记录

---

## 构建发布

```bash
# 生产构建
pnpm build

# 构建产物在 dist 目录
# 可以将 dist 目录打包为 .zip 上传到 Chrome Web Store
```

---

## 测试

### 单元测试

```bash
# 运行所有测试
pnpm test

# 运行单次测试
pnpm test:run
```

### 测试示例

`tests/unit/selector.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';

describe('选择器生成', () => {
  it('应该优先使用 data-testid', () => {
    // TODO: 实现测试
  });
  
  it('应该为无 id 元素生成 XPath', () => {
    // TODO: 实现测试
  });
});
```

---

## 下一步

1. **实现核心服务** - 完成 `services/` 目录下的服务层
2. **实现数据模型** - 完成 `models/` 目录下的数据模型
3. **完善事件捕获** - 扩展 Content Script 的事件处理
4. **实现导出功能** - 完成各格式的脚本生成
5. **添加单元测试** - 确保核心逻辑的测试覆盖

---

## 常见问题

### Q: 扩展无法注入到某些页面？

A: Chrome 扩展无法注入到 `chrome://`、`chrome-extension://` 等受限页面，这是浏览器安全策略限制。

### Q: 开发模式下修改代码后扩展没有更新？

A: 尝试在 `chrome://extensions/` 页面点击扩展卡片上的刷新按钮，或重新加载扩展。

### Q: 如何调试 Service Worker？

A: 在 `chrome://extensions/` 页面，点击扩展卡片上的「Service Worker」链接，会打开 DevTools。

