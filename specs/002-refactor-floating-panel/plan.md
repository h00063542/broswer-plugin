# Technical Plan: 重构常驻悬浮控制面板

**Feature Branch**: `002-refactor-floating-panel`  
**Created**: 2025-11-28  
**Spec Reference**: [spec.md](./spec.md)

## Technical Context

### Current State Analysis

当前实现 (`src/content/floating-panel.ts`) 存在以下技术债务：
- **693 行单文件**：样式、模板、逻辑混合
- **默认位置错误**：左上角 (x:20, y:20) 而非右下角
- **缺少功能**：无关闭按钮、无快捷键支持、无可见性状态

### Technology Stack

| Category | Choice | Rationale |
|----------|--------|-----------|
| Language | TypeScript 5.x | 现有项目标准 |
| Build | Vite + CRXJS | 现有构建配置 |
| DOM | Shadow DOM | 样式隔离需求 |
| Storage | localStorage | 位置持久化（现有方案） |
| Communication | chrome.runtime.sendMessage | 与 Service Worker 通信 |

### Constraints

- 单文件不超过 200 行 (SC-007)
- 总 DOM 节点不超过 50 个 (SC-005)
- 拖拽响应时间 < 16ms (SC-002)
- 不破坏现有录制功能

## Project Structure

重构后的文件结构：

```
src/content/floating-panel/
├── index.ts              # 入口文件，导出公共 API
├── panel.ts              # 面板核心类
├── state.ts              # 状态管理
├── position.ts           # 位置管理（拖拽、持久化）
├── keyboard.ts           # 快捷键处理
├── styles.ts             # 样式定义
└── template.ts           # HTML 模板
```

## Implementation Phases

### Phase 1: 代码拆分与重构 (Priority: P1)

**目标**：将单文件拆分为模块化结构，保持现有功能不变

**Tasks**:
1. 创建 `floating-panel/` 目录结构
2. 提取样式到 `styles.ts`（约 100 行）
3. 提取模板到 `template.ts`（约 50 行）
4. 提取状态管理到 `state.ts`（约 40 行）
5. 提取位置管理到 `position.ts`（约 80 行）
6. 创建面板核心类 `panel.ts`（约 150 行）
7. 创建入口文件 `index.ts`，保持 API 兼容

**验证**：现有录制功能正常工作

---

### Phase 2: 默认位置修复 (Priority: P1)

**目标**：将默认位置从左上角改为右下角

**Tasks**:
1. 修改 `state.ts` 中的默认位置计算
2. 实现 `getDefaultPosition()` 函数，动态计算右下角位置
3. 更新 `position.ts` 中的边界检测逻辑

**默认位置计算**：
```typescript
const DEFAULT_MARGIN = 20;
const defaultPosition = {
  x: window.innerWidth - PANEL_WIDTH - DEFAULT_MARGIN,
  y: window.innerHeight - PANEL_HEIGHT - DEFAULT_MARGIN
};
```

---

### Phase 3: 关闭按钮与可见性 (Priority: P2)

**目标**：添加关闭按钮，实现面板隐藏/显示功能

**Tasks**:
1. 在 `template.ts` 中添加关闭按钮 (✕)
2. 在 `state.ts` 中添加 `isVisible` 状态
3. 实现 `hidePanel()` 和 `showPanel()` 方法
4. 将可见性状态持久化到 localStorage
5. 在 `styles.ts` 中添加关闭按钮样式

**状态扩展**：
```typescript
interface PanelState {
  recordingState: RecordingState;
  recordCount: number;
  isMinimized: boolean;
  isVisible: boolean;  // 新增
  position: { x: number; y: number };
}
```

---

### Phase 4: 快捷键支持 (Priority: P2)

**目标**：实现 Ctrl+Shift+R 快捷键切换面板显示

**Tasks**:
1. 创建 `keyboard.ts` 模块
2. 实现全局键盘事件监听
3. 处理 Ctrl+Shift+R 组合键
4. 调用 `toggleVisibility()` 方法

**快捷键处理**：
```typescript
function handleKeyDown(e: KeyboardEvent) {
  if (e.ctrlKey && e.shiftKey && e.key === 'R') {
    e.preventDefault();
    toggleVisibility();
  }
}
```

---

### Phase 5: Popup 集成 (Priority: P2)

**目标**：在 Popup 中添加"显示悬浮面板"选项

**Tasks**:
1. 添加新消息类型 `TOGGLE_FLOATING_PANEL`
2. 在 `popup.html` 中添加切换开关
3. 在 `popup.ts` 中实现切换逻辑
4. 在 Service Worker 中转发消息到内容脚本

---

### Phase 6: 优化与测试 (Priority: P2)

**目标**：性能优化和边缘情况处理

**Tasks**:
1. 使用 `requestAnimationFrame` 优化拖拽性能
2. 添加窗口 resize 事件处理，防止面板超出视口
3. 实现离线状态检测和显示
4. 添加防抖处理，避免快速点击问题

## Data Flow

```
┌─────────────┐     ┌──────────────┐     ┌───────────────┐
│   Popup     │────▶│ Service      │────▶│ Content       │
│             │     │ Worker       │     │ Script        │
└─────────────┘     └──────────────┘     └───────────────┘
      │                    │                    │
      │   TOGGLE_PANEL     │   STATE_CHANGED    │
      └───────────────────▶└───────────────────▶│
                                                │
                           ┌────────────────────┘
                           ▼
                  ┌─────────────────┐
                  │ Floating Panel  │
                  │ ┌─────────────┐ │
                  │ │ state.ts    │ │◀── localStorage
                  │ ├─────────────┤ │
                  │ │ panel.ts    │ │
                  │ ├─────────────┤ │
                  │ │ position.ts │ │
                  │ └─────────────┘ │
                  └─────────────────┘
```

## API Changes

### New Exports from `floating-panel/index.ts`

```typescript
// 现有 API（保持兼容）
export { initFloatingPanel } from './panel';
export { updateRecordCount } from './state';
export { destroyFloatingPanel } from './panel';

// 新增 API
export { showPanel, hidePanel, toggleVisibility } from './panel';
export { isPanelVisible } from './state';
```

### New Message Types

```typescript
// src/types/messages.ts
type MessageType = 
  | ... existing types ...
  | 'TOGGLE_FLOATING_PANEL'  // 新增
  | 'SET_PANEL_VISIBILITY';  // 新增
```

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| 重构破坏现有功能 | High | 每个 Phase 后进行完整测试 |
| 快捷键与网站冲突 | Medium | 使用 `stopPropagation`，仅在面板可见时响应 |
| 性能下降 | Medium | 使用 rAF，避免同步布局读取 |
| localStorage 被禁用 | Low | 捕获异常，使用默认值 |

## Success Validation

| Criteria | Validation Method |
|----------|-------------------|
| SC-001: 1秒内启动录制 | 手动测试 + 控制台计时 |
| SC-002: 拖拽 60fps | Performance DevTools |
| SC-003: 位置恢复 100% | 自动化测试 |
| SC-005: DOM < 50 节点 | `document.querySelectorAll` 计数 |
| SC-007: 单文件 < 200 行 | `wc -l` 统计 |

