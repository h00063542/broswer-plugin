# 任务列表：界面风格重构为明亮色调

**Feature Branch**: `003-light-theme-ui`  
**Created**: 2025-11-28  
**Plan Reference**: [plan.md](./plan.md)  
**Spec Reference**: [spec.md](./spec.md)

## 任务概览

| Phase | 描述 | 任务数 | 预计时间 |
|-------|------|--------|----------|
| 1 | Popup 样式更新 | 3 | 15 分钟 |
| 2 | 悬浮面板样式更新 | 3 | 20 分钟 |
| 3 | 构建与验证 | 2 | 10 分钟 |

**总计**: 8 个任务，约 45 分钟

---

## Phase 1: Popup 样式更新

### User Story: 在明亮环境中使用录制器 (FR-001, FR-002, FR-003)

#### T101: 更新 Popup CSS 变量 - 背景色

**文件**: `src/popup/popup.css`  
**依赖**: 无  
**优先级**: P1

- [x] 将 `--bg-primary` 从 `#0f172a` 改为 `#f8fafc`
- [x] 将 `--bg-secondary` 从 `#1e293b` 改为 `#f1f5f9`
- [x] 将 `--bg-tertiary` 从 `#334155` 改为 `#e2e8f0`
- [x] 将 `--bg-card` 从 `#1e293b` 改为 `#ffffff`

---

#### T102: 更新 Popup CSS 变量 - 文字色和主色调

**文件**: `src/popup/popup.css`  
**依赖**: T101  
**优先级**: P1

- [x] 将 `--primary` 从 `#6366f1` 改为 `#3b82f6`
- [x] 将 `--primary-hover` 从 `#4f46e5` 改为 `#2563eb`
- [x] 将 `--primary-light` 从 `#eef2ff` 改为 `#dbeafe`
- [x] 将 `--text-primary` 从 `#f8fafc` 改为 `#0f172a`
- [x] 将 `--text-secondary` 从 `#94a3b8` 改为 `#64748b`
- [x] 将 `--text-muted` 从 `#64748b` 改为 `#94a3b8`

---

#### T103: 更新 Popup CSS 变量 - 边框和阴影

**文件**: `src/popup/popup.css`  
**依赖**: T102  
**优先级**: P1

- [x] 将 `--border-color` 从 `#334155` 改为 `#e2e8f0`
- [x] 将 `--shadow-sm` 从 `rgba(0, 0, 0, 0.3)` 改为 `rgba(0, 0, 0, 0.05)`
- [x] 将 `--shadow-md` 从 `rgba(0, 0, 0, 0.3)` 改为 `rgba(0, 0, 0, 0.07)`
- [x] 将 `--shadow-lg` 从 `rgba(0, 0, 0, 0.4)` 改为 `rgba(0, 0, 0, 0.1)`

---

## Phase 2: 悬浮面板样式更新

### User Story: 在明亮环境中使用录制器 (FR-004, FR-005, FR-006)

#### T201: 更新悬浮面板背景和边框

**文件**: `src/content/floating-panel/styles.ts`  
**依赖**: 无  
**优先级**: P1

- [x] 将 `.panel` 背景从深色渐变改为白色 `#ffffff`
- [x] 添加边框 `border: 1px solid #e2e8f0`
- [x] 更新阴影为 `0 4px 12px rgba(0, 0, 0, 0.1)`
- [x] 将文字颜色从 `#f8fafc` 改为 `#0f172a`

---

#### T202: 更新悬浮面板头部和状态徽章

**文件**: `src/content/floating-panel/styles.ts`  
**依赖**: T201  
**优先级**: P1

- [x] 将 `.panel-header` 背景从 `rgba(255, 255, 255, 0.05)` 改为 `#f8fafc`
- [x] 更新头部边框颜色为 `#e2e8f0`
- [x] 将 `.status-badge` 背景改为 `#f1f5f9`
- [x] 将 `.panel-title` 颜色从 `#e2e8f0` 改为 `#0f172a`

---

#### T203: 更新悬浮面板按钮和统计区域

**文件**: `src/content/floating-panel/styles.ts`  
**依赖**: T202  
**优先级**: P1

- [x] 将 `.btn-record` 渐变从 `#6366f1, #8b5cf6` 改为 `#3b82f6, #2563eb`
- [x] 将 `.btn-secondary` 背景改为 `#f1f5f9`，文字改为 `#0f172a`
- [x] 将 `.stats` 背景从 `rgba(0, 0, 0, 0.2)` 改为 `#f1f5f9`
- [x] 将 `.stat-value` 颜色从 `#a5b4fc` 改为 `#3b82f6`
- [x] 将 `.hint` 背景从 `rgba(99, 102, 241, 0.1)` 改为 `#f1f5f9`

---

## Phase 3: 构建与验证

### User Story: 保持功能可用性 (SC-006)

#### T301: 构建验证

**命令**: `npm run build`  
**依赖**: T103, T203  
**优先级**: P1

- [x] 运行构建命令
- [x] 确认无编译错误
- [x] 确认无 TypeScript 类型错误

---

#### T302: 功能回归测试

**操作**: 手动测试  
**依赖**: T301  
**优先级**: P1

- [ ] 打开 Popup，确认明亮主题显示正确
- [ ] 检查悬浮面板在页面上显示正确
- [ ] 测试录制流程（开始→暂停→继续→停止）
- [ ] 测试导出功能
- [ ] 测试悬浮面板拖拽/最小化/隐藏
- [ ] 测试快捷键 (Ctrl+Shift+R)

---

## 执行顺序

```
Phase 1 (Popup)
  T101 → T102 → T103
                  ↓
Phase 2 (悬浮面板)       (可与 Phase 1 并行)
  T201 → T202 → T203
                  ↓
Phase 3 (验证)
  T301 → T302
```

## 完成标准

- [x] 所有 8 个任务完成
- [x] 构建成功无错误
- [ ] 所有功能测试通过（待用户验证）
- [ ] 视觉检查：背景为浅色，文字清晰可读（待用户验证）

