# Technical Plan: 界面风格重构为明亮色调

**Feature Branch**: `003-light-theme-ui`  
**Created**: 2025-11-28  
**Spec Reference**: [spec.md](./spec.md)

## Summary

将浏览器行为记录器的 UI 从深色主题重构为明亮色调。涉及 Popup 弹窗和悬浮控制面板两个组件的 CSS 颜色变量更新，不涉及功能逻辑变更。

## Technical Context

**Language/Version**: TypeScript 5.x  
**Primary Dependencies**: Vite + CRXJS (Chrome Extension)  
**Storage**: N/A (纯样式变更)  
**Testing**: 视觉验证 + 功能回归测试  
**Target Platform**: Chrome Extension (Manifest V3)  
**Project Type**: Chrome Extension (popup + content script)  
**Performance Goals**: 样式加载不增加延迟  
**Constraints**: 保持 WCAG AA 对比度标准 (4.5:1)  
**Scale/Scope**: 2 个样式文件 (popup.css, styles.ts)

## Constitution Check

*GATE: 项目 constitution.md 为模板状态，无特定约束需要检查。*

✅ 无违规项

## Project Structure

### Documentation (this feature)

```text
specs/003-light-theme-ui/
├── spec.md              # 功能规格
├── plan.md              # 本文件
├── research.md          # 颜色方案研究
├── quickstart.md        # 实施指南
├── tasks.md             # 任务分解 (由 /speckit.tasks 生成)
└── checklists/
    └── requirements.md  # 规格质量检查
```

### Source Code (affected files)

```text
src/
├── popup/
│   └── popup.css           # Popup 样式 - 需更新
└── content/
    └── floating-panel/
        └── styles.ts       # 悬浮面板样式 - 需更新
```

## Color Palette Definition

### 确认的颜色方案

| 类别 | 深色主题 (当前) | 明亮主题 (目标) |
|------|-----------------|-----------------|
| 主色调 | #6366f1 (Indigo) | #3b82f6 (Blue) |
| 主色悬停 | #4f46e5 | #2563eb |
| 主背景 | #0f172a | #f8fafc |
| 次级背景 | #1e293b | #f1f5f9 |
| 卡片背景 | #1e293b | #ffffff |
| 主文字 | #f8fafc | #0f172a |
| 次级文字 | #94a3b8 | #64748b |
| 弱化文字 | #64748b | #94a3b8 |
| 边框色 | #334155 | #e2e8f0 |
| 危险色 | #ef4444 | #ef4444 (保持) |
| 成功色 | #10b981 | #10b981 (保持) |
| 警告色 | #f59e0b | #f59e0b (保持) |

### 阴影调整

| 类别 | 深色主题 | 明亮主题 |
|------|----------|----------|
| 小阴影 | rgba(0,0,0,0.3) | rgba(0,0,0,0.1) |
| 中阴影 | rgba(0,0,0,0.3) | rgba(0,0,0,0.1) |
| 大阴影 | rgba(0,0,0,0.4) | rgba(0,0,0,0.15) |

## Implementation Phases

### Phase 1: Popup 样式更新 (Priority: P1)

**目标**: 更新 `src/popup/popup.css` 的颜色变量

**Tasks**:
1. 更新 `:root` 中的 CSS 变量定义
2. 更新背景色变量 (--bg-primary, --bg-secondary, --bg-tertiary, --bg-card)
3. 更新文字色变量 (--text-primary, --text-secondary, --text-muted)
4. 更新边框和阴影变量
5. 验证按钮各状态的可见性

**验证**: 打开 Popup，检查所有元素颜色正确显示

---

### Phase 2: 悬浮面板样式更新 (Priority: P1)

**目标**: 更新 `src/content/floating-panel/styles.ts` 的颜色定义

**Tasks**:
1. 更新 .panel 背景色（从深色渐变改为浅色）
2. 添加边框样式 (#e2e8f0)
3. 更新文字和图标颜色
4. 更新状态徽章颜色
5. 调整阴影透明度
6. 保持录制状态的红色脉冲边框效果

**验证**: 在各种网页背景下测试悬浮面板可见性

---

### Phase 3: 功能验证 (Priority: P1)

**目标**: 确保样式变更不影响功能

**Tasks**:
1. 完整录制流程测试（开始→暂停→继续→停止）
2. 导出功能测试
3. 悬浮面板拖拽/最小化/隐藏测试
4. 快捷键测试 (Ctrl+Shift+R)

**验证**: 所有功能正常工作

## Risk Mitigation

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| 对比度不足 | 中 | 使用对比度检查工具验证 WCAG AA |
| 状态不可辨识 | 高 | 保持警告色/成功色不变 |
| 边框在浅色页面不可见 | 中 | 使用 #e2e8f0 边框确保可见 |

## Success Validation

| 标准 | 验证方法 |
|------|----------|
| SC-001: 背景亮度 > 80% | HSL 颜色值检查 |
| SC-002: 对比度 ≥ 4.5:1 | Chrome DevTools 对比度检查 |
| SC-003: 5秒内识别状态 | 用户测试 |
| SC-004: 面板可见性 95% | 多网站测试 |
| SC-005: 交互状态区分 | 视觉检查 |
| SC-006: 无功能 bug | 功能回归测试 |
