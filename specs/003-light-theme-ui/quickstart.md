# Quickstart: 界面风格重构为明亮色调

**Feature Branch**: `003-light-theme-ui`  
**Created**: 2025-11-28

## 概述

本指南提供将 UI 从深色主题重构为明亮色调的实施步骤。

## 前置条件

- [x] 规格文档已完成 (spec.md)
- [x] 颜色方案已确认 (research.md)
- [x] 技术计划已制定 (plan.md)

## 实施步骤

### Step 1: 更新 Popup CSS 变量

编辑 `src/popup/popup.css`，替换 `:root` 中的颜色变量：

```css
:root {
  /* 主色调 */
  --primary: #3b82f6;
  --primary-hover: #2563eb;
  --primary-light: #dbeafe;
  
  /* 辅助色 */
  --secondary: #64748b;
  --secondary-hover: #475569;
  
  /* 状态色（保持不变） */
  --danger: #ef4444;
  --danger-hover: #dc2626;
  --success: #10b981;
  --warning: #f59e0b;
  
  /* 背景色 */
  --bg-primary: #f8fafc;
  --bg-secondary: #f1f5f9;
  --bg-tertiary: #e2e8f0;
  --bg-card: #ffffff;
  
  /* 文字色 */
  --text-primary: #0f172a;
  --text-secondary: #64748b;
  --text-muted: #94a3b8;
  
  /* 边框 */
  --border-color: #e2e8f0;
  
  /* 阴影 */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.07);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);
}
```

### Step 2: 更新悬浮面板样式

编辑 `src/content/floating-panel/styles.ts`，更新以下样式：

1. **面板背景**: 
   ```css
   .panel {
     background: #ffffff;
     border: 1px solid #e2e8f0;
     box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
     color: #0f172a;
   }
   ```

2. **面板头部**:
   ```css
   .panel-header {
     background: #f8fafc;
     border-bottom: 1px solid #e2e8f0;
   }
   ```

3. **状态徽章**:
   ```css
   .status-badge {
     background: #f1f5f9;
     color: #64748b;
   }
   ```

4. **按钮样式**:
   ```css
   .btn-record {
     background: linear-gradient(135deg, #3b82f6, #2563eb);
   }
   
   .btn-secondary {
     background: #f1f5f9;
     color: #0f172a;
   }
   ```

### Step 3: 构建验证

```bash
npm run build
```

确保无编译错误。

### Step 4: 功能测试

1. 在 Chrome 中加载扩展 (`chrome://extensions/` → 加载已解压的扩展)
2. 点击扩展图标，检查 Popup 显示
3. 打开任意网页，检查悬浮面板显示
4. 执行完整录制流程测试

## 验证清单

- [ ] Popup 背景为浅灰白色
- [ ] 所有文字清晰可读
- [ ] 按钮悬停状态明显
- [ ] 录制状态（红色边框）醒目
- [ ] 暂停状态（黄色）可辨识
- [ ] 悬浮面板在白色网页上可见
- [ ] 所有功能正常工作

## 回滚方案

如需回滚，恢复 Git 中的原始文件：

```bash
git checkout HEAD~1 -- src/popup/popup.css
git checkout HEAD~1 -- src/content/floating-panel/styles.ts
npm run build
```

