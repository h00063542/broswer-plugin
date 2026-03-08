# 任务列表：重构常驻悬浮控制面板

**输入**: 设计文档来自 `/specs/002-refactor-floating-panel/`  
**前置条件**: spec.md ✅, plan.md ✅

## 格式说明: `[ID] [P?] [Story] 描述`

- **[P]**: 可并行执行（不同文件，无依赖）
- **[Story]**: 所属用户故事（US1-US5）
- 描述中包含具体文件路径

## 用户故事优先级

| 故事 | 名称 | 优先级 | 说明 |
|------|------|--------|------|
| US1 | 快速控制录制 | P1 | 核心功能，重构后必须保持 |
| US2 | 自定义面板位置 | P1 | 拖拽功能，重构后必须保持 |
| US3 | 最小化面板 | P2 | 已有功能，重构后保持 |
| US4 | 显示/隐藏面板 | P2 | 新增功能 |
| US5 | 实时状态反馈 | P2 | 已有功能，重构后保持 |

---

## Phase 1: 代码拆分与重构 (阻塞性)

**目的**: 将单文件拆分为模块化结构，保持现有功能不变

**⚠️ 关键**: 此阶段必须完成才能开始后续功能开发

### 目录结构创建

- [ ] T001 创建 `src/content/floating-panel/` 目录结构
  ```
  floating-panel/
  ├── index.ts
  ├── panel.ts
  ├── state.ts
  ├── position.ts
  ├── keyboard.ts
  ├── styles.ts
  └── template.ts
  ```

### 样式模块

- [ ] T002 [P] 创建 `styles.ts` - 提取所有 CSS 样式
  - 从原文件提取 `getStyles()` 函数内容
  - 导出 `getPanelStyles(): string` 函数
  - 约 100 行

### 模板模块

- [ ] T003 [P] 创建 `template.ts` - 提取 HTML 模板
  - 从原文件提取 `getTemplate()` 函数内容
  - 导出 `getPanelTemplate(): string` 函数
  - 约 50 行

### 状态管理模块

- [ ] T004 创建 `state.ts` - 状态管理
  - 定义 `PanelState` 接口
  - 实现状态初始化和更新方法
  - 导出 `getState()`, `setState()`, `updateRecordCount()`
  - 约 40 行

### 位置管理模块

- [ ] T005 创建 `position.ts` - 位置管理
  - 实现拖拽逻辑 (`onDragStart`, `onDragMove`, `onDragEnd`)
  - 实现位置持久化 (`savePosition`, `loadPosition`)
  - 实现边界检测 (`clampToViewport`)
  - 约 80 行

### 面板核心模块

- [ ] T006 创建 `panel.ts` - 面板核心类
  - 实现 `FloatingPanel` 类
  - 方法: `init()`, `destroy()`, `updateUI()`, `toggleMinimize()`
  - 集成其他模块
  - 约 150 行

### 入口文件

- [ ] T007 创建 `index.ts` - 入口文件
  - 导出公共 API: `initFloatingPanel`, `updateRecordCount`, `destroyFloatingPanel`
  - 保持与原有 API 完全兼容
  - 约 20 行

### 集成与清理

- [ ] T008 更新 `src/content/recorder.ts` 导入路径
  - 修改 `import { initFloatingPanel, updateRecordCount } from './floating-panel'`
  - 验证导入正常工作

- [ ] T009 删除原 `src/content/floating-panel.ts` 文件
  - 确保所有功能已迁移
  - 运行构建验证无错误

**检查点**: 构建成功，录制功能正常工作，代码行数符合要求

---

## Phase 2: 默认位置修复 (Priority: P1)

**目的**: 将默认位置从左上角改为右下角

- [ ] T010 [US2] 修改 `state.ts` 默认位置
  - 添加常量 `PANEL_WIDTH = 280`, `PANEL_HEIGHT = 200`, `DEFAULT_MARGIN = 20`
  - 实现 `getDefaultPosition()` 函数
  ```typescript
  export function getDefaultPosition() {
    return {
      x: window.innerWidth - PANEL_WIDTH - DEFAULT_MARGIN,
      y: window.innerHeight - PANEL_HEIGHT - DEFAULT_MARGIN
    };
  }
  ```

- [ ] T011 [US2] 更新 `position.ts` 边界检测
  - 修改 `clampToViewport()` 使用新的常量
  - 确保面板不会超出视口

- [ ] T012 [US2] 更新 `loadPosition()` 逻辑
  - 如果没有保存的位置，使用 `getDefaultPosition()`
  - 如果保存的位置超出当前视口，重新计算

**检查点**: 面板默认显示在右下角，拖拽后刷新位置正确恢复

---

## Phase 3: 关闭按钮与可见性 (Priority: P2)

**目的**: 添加关闭按钮，实现面板隐藏/显示功能

### 模板更新

- [ ] T013 [US4] 更新 `template.ts` 添加关闭按钮
  - 在标题栏添加关闭按钮 `<button class="btn-close" id="btnClose" title="隐藏">✕</button>`
  - 放置在最小化按钮旁边

### 样式更新

- [ ] T014 [US4] 更新 `styles.ts` 添加关闭按钮样式
  ```css
  .btn-close {
    width: 24px;
    height: 24px;
    border: none;
    background: rgba(239, 68, 68, 0.2);
    color: #fca5a5;
    border-radius: 6px;
    cursor: pointer;
    /* ... */
  }
  ```

### 状态扩展

- [ ] T015 [US4] 更新 `state.ts` 添加可见性状态
  - 扩展 `PanelState` 接口添加 `isVisible: boolean`
  - 实现 `setVisible()`, `isVisible()` 方法
  - 持久化到 localStorage (`browser-recorder-visible`)

### 面板逻辑

- [ ] T016 [US4] 更新 `panel.ts` 实现隐藏/显示
  - 实现 `hidePanel()` 方法 - 设置 `display: none`
  - 实现 `showPanel()` 方法 - 设置 `display: block`
  - 实现 `toggleVisibility()` 方法
  - 绑定关闭按钮点击事件

### 导出更新

- [ ] T017 [US4] 更新 `index.ts` 导出新 API
  - 导出 `showPanel`, `hidePanel`, `toggleVisibility`, `isPanelVisible`

**检查点**: 点击关闭按钮面板隐藏，刷新后保持隐藏状态

---

## Phase 4: 快捷键支持 (Priority: P2)

**目的**: 实现 Ctrl+Shift+R 快捷键切换面板显示

- [ ] T018 [US4] 创建 `keyboard.ts` 模块
  ```typescript
  const SHORTCUT = { ctrl: true, shift: true, key: 'R' };
  
  export function initKeyboardShortcuts(onToggle: () => void) {
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'R') {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }
    });
  }
  ```

- [ ] T019 [US4] 在 `panel.ts` 集成快捷键
  - 在 `init()` 中调用 `initKeyboardShortcuts(toggleVisibility)`
  - 确保快捷键在面板隐藏时也能工作

- [ ] T020 [US4] 添加快捷键提示到模板
  - 在提示区域添加 "按 Ctrl+Shift+R 显示/隐藏面板"

**检查点**: Ctrl+Shift+R 可以切换面板显示状态

---

## Phase 5: Popup 集成 (Priority: P2)

**目的**: 在 Popup 中添加"显示悬浮面板"选项

### 消息类型

- [ ] T021 [US4] 更新 `src/types/messages.ts`
  - 添加 `TOGGLE_FLOATING_PANEL` 消息类型
  - 添加 `GET_PANEL_VISIBILITY` 消息类型

### Service Worker

- [ ] T022 [US4] 更新 `src/background/service-worker.ts`
  - 添加 `TOGGLE_FLOATING_PANEL` 消息处理
  - 转发消息到当前活动标签页的内容脚本

### Content Script

- [ ] T023 [US4] 更新内容脚本消息处理
  - 在 `recorder.ts` 或 `panel.ts` 中处理 `TOGGLE_FLOATING_PANEL`
  - 调用 `toggleVisibility()`

### Popup UI

- [ ] T024 [US4] 更新 `src/popup/popup.html`
  - 添加面板可见性切换开关
  ```html
  <div class="setting-item">
    <span>显示悬浮面板</span>
    <label class="switch">
      <input type="checkbox" id="togglePanel">
      <span class="slider"></span>
    </label>
  </div>
  ```

- [ ] T025 [US4] 更新 `src/popup/popup.ts`
  - 绑定切换开关事件
  - 查询当前面板状态并同步显示
  - 发送 `TOGGLE_FLOATING_PANEL` 消息

- [ ] T026 [US4] 更新 `src/popup/popup.css`
  - 添加开关组件样式

**检查点**: 在 Popup 中可以切换悬浮面板显示状态

---

## Phase 6: 优化与测试 (Priority: P2)

**目的**: 性能优化和边缘情况处理

### 性能优化

- [ ] T027 [US2] 优化拖拽性能
  - 使用 `requestAnimationFrame` 包装位置更新
  - 避免在拖拽时触发重排

- [ ] T028 [US2] 添加窗口 resize 处理
  - 监听 `window.resize` 事件
  - 面板超出视口时自动调整位置

### 边缘情况

- [ ] T029 [US1] 添加离线状态检测
  - 检测 Service Worker 无响应情况
  - 显示离线状态指示器

- [ ] T030 [US1] 添加按钮防抖
  - 防止快速连续点击导致状态混乱
  - 使用 300ms 防抖

### 验证测试

- [ ] T031 验证成功标准
  - SC-001: 1秒内启动录制
  - SC-002: 拖拽 60fps
  - SC-003: 位置恢复 100%
  - SC-005: DOM < 50 节点
  - SC-007: 单文件 < 200 行

**检查点**: 所有成功标准达成，边缘情况处理完善

---

## 依赖关系与执行顺序

### 阶段依赖

```
Phase 1 (代码拆分) ← 阻塞所有后续阶段
    ↓
Phase 2 (位置修复) - P1
    ↓
┌───────────────────────────────────────┐
│  以下阶段可并行或按顺序执行            │
├───────────────────────────────────────┤
│  Phase 3 (关闭/可见性) - P2           │
│      ↓                                │
│  Phase 4 (快捷键) - P2                │
│      ↓                                │
│  Phase 5 (Popup集成) - P2             │
└───────────────────────────────────────┘
    ↓
Phase 6 (优化与测试)
```

### 并行机会

1. **Phase 1**: T002, T003 可并行（样式和模板独立）
2. **Phase 3-5**: 可在 Phase 2 完成后并行开始

### MVP 交付路径

1. 完成 Phase 1 → 代码重构完成，功能不变
2. 完成 Phase 2 → 位置修复完成
3. 完成 Phase 3-5 → 新功能完成
4. 完成 Phase 6 → **重构完成！**

---

## 任务统计

| 阶段 | 任务数 | 说明 |
|------|--------|------|
| Phase 1 | 9 | 代码拆分（阻塞性） |
| Phase 2 | 3 | 位置修复 (P1) |
| Phase 3 | 5 | 关闭/可见性 (P2) |
| Phase 4 | 3 | 快捷键 (P2) |
| Phase 5 | 6 | Popup 集成 (P2) |
| Phase 6 | 5 | 优化与测试 |
| **总计** | **31** | |

---

## 备注

- [P] 任务可与同阶段其他 [P] 任务并行执行
- [USx] 标签表明任务属于哪个用户故事
- 每个检查点后可独立测试和演示
- 提交频率：每完成一个任务或逻辑组提交一次

