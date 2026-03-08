# 任务列表：浏览器行为记录器 Chrome 插件

**输入**: 设计文档来自 `/specs/001-browser-behavior-recorder/`  
**前置条件**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

## 格式说明: `[ID] [P?] [Story] 描述`

- **[P]**: 可并行执行（不同文件，无依赖）
- **[Story]**: 所属用户故事（US1-US5）
- 描述中包含具体文件路径

## 用户故事优先级

| 故事 | 名称 | 优先级 | 说明 |
|------|------|--------|------|
| US1 | 记录浏览器操作 | P1 | 核心功能，MVP必需 |
| US4 | 停止记录 | P1 | 完成录制流程必需 |
| US5 | 导出记录 | P1 | 输出价值的关键功能 |
| US2 | 暂停/继续记录 | P2 | 增强用户体验 |
| US3 | 断言标记 | P2 | 测试脚本增值功能 |

---

## Phase 1: 项目初始化

**目的**: 创建项目结构和配置开发环境

- [ ] T001 创建项目目录结构
  ```
  src/{background,content,popup,models,services,utils,types,context-menu,icons}
  tests/{unit,integration}
  ```
- [ ] T002 初始化 package.json 并安装依赖
  - devDependencies: typescript, vite, @crxjs/vite-plugin, vitest, @types/chrome, eslint, prettier
- [ ] T003 [P] 配置 TypeScript (`tsconfig.json`)
- [ ] T004 [P] 配置 Vite 构建 (`vite.config.ts`)
- [ ] T005 [P] 配置 ESLint 和 Prettier
- [ ] T006 创建 Chrome 扩展清单文件 `src/manifest.json` (Manifest V3)

**检查点**: 项目可以使用 `pnpm dev` 启动，扩展可加载到 Chrome

---

## Phase 2: 基础设施 (阻塞性前置任务)

**目的**: 实现所有用户故事共享的核心基础设施

**⚠️ 关键**: 此阶段必须完成才能开始任何用户故事

### 数据模型

- [ ] T007 [P] 实现 TypeScript 类型定义 `src/types/index.ts`
  - ActionType, ActionData, RecordingState 等枚举和类型
- [ ] T008 [P] 实现 ActionRecord 模型 `src/models/action-record.ts`
- [ ] T009 [P] 实现 ElementInfo 模型 `src/models/element-info.ts`
- [ ] T010 [P] 实现 Assertion 模型 `src/models/assertion.ts`
- [ ] T011 [P] 实现 RecordingSession 模型 `src/models/session.ts`

### 核心服务

- [ ] T012 实现存储服务 `src/services/storage.ts`
  - 封装 chrome.storage.local API
  - 实现会话和设置的读写
  - 实现自动保存功能
- [ ] T013 实现状态机服务 `src/services/state-machine.ts`
  - 定义状态转换规则 (idle → recording → paused → stopped)
  - 实现状态验证和转换方法

### 消息通信

- [ ] T014 实现消息类型定义 `src/types/messages.ts`
  - 定义所有消息类型 (参考 contracts/internal-api.md)
- [ ] T015 实现 Service Worker 基础框架 `src/background/service-worker.ts`
  - 消息监听和路由
  - 初始化逻辑

### 工具函数

- [ ] T016 [P] 实现国际化工具 `src/utils/i18n.ts`
  - 中文字符串常量
- [ ] T017 [P] 实现通用工具函数 `src/utils/helpers.ts`
  - UUID 生成
  - 时间戳格式化
  - 数据验证辅助函数

**检查点**: 基础设施就绪 - 用户故事实现可以开始

---

## Phase 3: 用户故事 1 - 记录浏览器操作 (优先级: P1) 🎯 MVP

**目标**: 用户可以开始录制，插件捕获点击、输入、滚动、导航、拖拽、文件上传等操作

**独立测试**: 点击"开始记录"，执行操作，在弹窗中查看记录列表

### 元素选择器

- [ ] T018 [US1] 实现选择器生成器 `src/content/selector.ts`
  - 多策略选择器生成 (data-testid > id > aria > class > xpath)
  - 置信度评分
  - 动态 ID 检测

### 事件捕获

- [ ] T019 [US1] 实现事件记录核心逻辑 `src/content/recorder.ts`
  - 事件委托监听器注册
  - 点击事件捕获 (click, dblclick)
  - 输入事件捕获 (input, change)
  - 滚动事件捕获 (scroll) - 带防抖
  - 导航事件捕获
- [ ] T020 [US1] 扩展事件捕获 - 拖拽操作
  - dragstart, drop 事件处理
  - 拖拽起点和终点记录
- [ ] T021 [US1] 扩展事件捕获 - 文件上传
  - file input change 事件
  - 提取文件名（不含路径）
- [ ] T022 [US1] 实现表单提交捕获
  - submit 事件监听
  - 表单数据提取

### 消息处理

- [ ] T023 [US1] 实现 Background 录制控制消息处理
  - RECORDING_START 处理
  - ADD_RECORD 处理
  - 状态广播到 Content Script
- [ ] T024 [US1] 实现 Content Script 状态监听
  - STATE_CHANGED 消息处理
  - 启用/禁用事件监听

### 弹窗界面 - 开始录制

- [ ] T025 [US1] 创建弹窗 HTML 结构 `src/popup/popup.html`
  - 状态显示区
  - 控制按钮区
  - 记录列表区
- [ ] T026 [US1] 实现弹窗样式 `src/popup/popup.css`
  - 中文界面适配
  - 状态指示器样式
- [ ] T027 [US1] 实现弹窗逻辑 `src/popup/popup.ts`
  - 开始录制功能
  - 状态查询和显示
  - 记录列表渲染

**检查点**: 用户故事 1 完成 - 可以开始录制并查看记录

---

## Phase 4: 用户故事 4 - 停止记录 (优先级: P1)

**目标**: 用户可以停止录制会话，保存所有记录数据

**独立测试**: 录制一些操作后点击"停止"，验证状态变化和数据保存

### 停止逻辑

- [ ] T028 [US4] 实现停止录制功能
  - RECORDING_STOP 消息处理 `src/background/service-worker.ts`
  - 停止 Content Script 事件监听
  - 会话数据持久化

### 弹窗界面 - 停止功能

- [ ] T029 [US4] 实现停止按钮功能 `src/popup/popup.ts`
  - 停止按钮点击处理
  - 状态更新为"已停止"
  - 显示完整记录列表

### 清空功能

- [ ] T030 [US4] 实现清空记录功能
  - RECORDING_CLEAR 消息处理
  - 重置会话状态
  - 清空弹窗记录列表
- [ ] T031 [US4] 实现删除单条记录功能
  - DELETE_RECORD 消息处理
  - 更新弹窗显示

**检查点**: 用户故事 4 完成 - 录制可以正常开始和停止

---

## Phase 5: 用户故事 5 - 导出记录 (优先级: P1)

**目标**: 用户可以将记录导出为 JSON、Playwright、Puppeteer 格式

**独立测试**: 完成录制后选择导出格式，验证下载的文件内容正确

### 导出服务

- [ ] T032 [US5] 实现导出服务基础框架 `src/services/exporter.ts`
  - 导出接口定义
  - 文件下载工具函数
- [ ] T033 [US5] 实现 JSON 导出
  - 完整会话数据序列化
  - 中文元数据
- [ ] T034 [US5] 实现 Playwright 脚本生成
  - 操作类型映射表
  - 脚本模板
  - 中文注释生成
- [ ] T035 [US5] 实现 Puppeteer 脚本生成
  - 操作类型映射表
  - 脚本模板
  - 中文注释生成

### 导出消息处理

- [ ] T036 [US5] 实现导出消息处理 `src/background/service-worker.ts`
  - EXPORT_JSON 处理
  - EXPORT_PLAYWRIGHT 处理
  - EXPORT_PUPPETEER 处理

### 导出界面

- [ ] T037 [US5] 实现导出对话框 `src/popup/popup.ts`
  - 导出格式选择
  - 导出按钮
  - 文件下载触发

**检查点**: 用户故事 5 完成 - 可以导出三种格式的文件

---

## Phase 6: 用户故事 2 - 暂停/继续记录 (优先级: P2)

**目标**: 用户可以暂停录制跳过不相关操作，然后继续录制

**独立测试**: 开始录制后暂停，执行操作（不应记录），继续后再执行操作（应记录）

### 暂停/继续逻辑

- [ ] T038 [US2] 实现暂停录制功能
  - RECORDING_PAUSE 消息处理
  - 暂停 Content Script 事件监听（保留已记录数据）
- [ ] T039 [US2] 实现继续录制功能
  - RECORDING_RESUME 消息处理
  - 恢复 Content Script 事件监听

### 弹窗界面 - 暂停/继续

- [ ] T040 [US2] 实现暂停/继续按钮 `src/popup/popup.ts`
  - 暂停按钮（录制中显示）
  - 继续按钮（暂停时显示）
  - 状态切换逻辑

**检查点**: 用户故事 2 完成 - 暂停/继续功能正常工作

---

## Phase 7: 用户故事 3 - 断言标记 (优先级: P2)

**目标**: 用户可以通过右键菜单添加各类断言到记录中

**独立测试**: 录制过程中右键点击元素，添加断言，在导出的脚本中验证断言代码

### 右键菜单

- [ ] T041 [US3] 实现右键菜单注册 `src/context-menu/assertion-menu.ts`
  - 创建"添加断言"父菜单
  - 创建子菜单项（元素存在、可见、文本内容、属性值、URL匹配）
- [ ] T042 [US3] 实现菜单点击处理
  - 获取右键点击的元素信息
  - 发送断言添加消息

### 断言处理

- [ ] T043 [US3] 实现断言消息处理 `src/background/service-worker.ts`
  - ADD_ASSERTION 消息处理
  - 将断言作为 ActionRecord 添加到会话
- [ ] T044 [US3] 实现断言输入对话框
  - 文本内容断言：输入期望文本
  - 属性值断言：输入属性名和期望值
  - URL断言：输入期望 URL 或正则

### 导出断言

- [ ] T045 [US3] 扩展 Playwright 导出 - 断言代码生成
  - expect(locator).toBeVisible()
  - expect(locator).toHaveText()
  - expect(locator).toHaveAttribute()
  - expect(page).toHaveURL()
- [ ] T046 [US3] 扩展 Puppeteer 导出 - 断言代码生成
  - page.waitForSelector()
  - 自定义断言函数

**检查点**: 用户故事 3 完成 - 断言功能可用，导出脚本包含断言代码

---

## Phase 8: 完善与优化

**目的**: 跨故事的优化和边缘情况处理

### iframe 处理

- [ ] T047 [P] 实现 iframe 操作检测 `src/content/recorder.ts`
  - 同源 iframe 内事件捕获 (all_frames: true)
  - 跨域 iframe 标记（"跨域iframe，无法记录内部操作"）

### 性能优化

- [ ] T048 [P] 实现事件防抖和批量保存
  - scroll 事件 100ms 防抖
  - 批量存储（每5秒或每10条）
- [ ] T049 [P] 实现弹窗记录列表虚拟化
  - 大数据量时仅渲染可见项

### 数据恢复

- [ ] T050 [P] 实现自动保存和恢复提示
  - 定期保存到 pendingRecords
  - 下次打开时检测并提示恢复

### 图标资源

- [ ] T051 [P] 创建扩展图标 `src/icons/`
  - icon16.png, icon48.png, icon128.png

### 文档

- [ ] T052 [P] 验证 quickstart.md 步骤可执行
- [ ] T053 [P] 更新 README.md（如果存在）

---

## 依赖关系与执行顺序

### 阶段依赖

```
Phase 1 (项目初始化)
    ↓
Phase 2 (基础设施) ← 阻塞所有用户故事
    ↓
┌───────────────────────────────────────┐
│  用户故事可并行或按优先级顺序执行    │
├───────────────────────────────────────┤
│  Phase 3: US1 (录制) P1 🎯 MVP        │
│      ↓                                │
│  Phase 4: US4 (停止) P1               │
│      ↓                                │
│  Phase 5: US5 (导出) P1               │
│      ↓                                │
│  Phase 6: US2 (暂停/继续) P2          │
│      ↓                                │
│  Phase 7: US3 (断言) P2               │
└───────────────────────────────────────┘
    ↓
Phase 8 (完善与优化)
```

### 并行机会

1. **Phase 1**: T003, T004, T005 可并行
2. **Phase 2**: T007-T011 (模型) 可并行, T016-T017 (工具) 可并行
3. **Phase 8**: 所有任务可并行

### MVP 交付路径

1. 完成 Phase 1 + Phase 2 → 基础设施就绪
2. 完成 Phase 3 (US1) → 可以录制操作
3. 完成 Phase 4 (US4) → 可以停止录制
4. 完成 Phase 5 (US5) → **MVP 完成！** 可以导出脚本
5. 继续 Phase 6-8 → 增强功能

---

## 任务统计

| 阶段 | 任务数 | 说明 |
|------|--------|------|
| Phase 1 | 6 | 项目初始化 |
| Phase 2 | 11 | 基础设施 |
| Phase 3 | 10 | US1 录制 (P1) |
| Phase 4 | 4 | US4 停止 (P1) |
| Phase 5 | 6 | US5 导出 (P1) |
| Phase 6 | 3 | US2 暂停/继续 (P2) |
| Phase 7 | 6 | US3 断言 (P2) |
| Phase 8 | 7 | 完善优化 |
| **总计** | **53** | |

---

## 备注

- [P] 任务可与同阶段其他 [P] 任务并行执行
- [USx] 标签表明任务属于哪个用户故事
- MVP 包含 Phase 1-5（US1, US4, US5）
- 每个检查点后可独立测试和演示
- 提交频率：每完成一个任务或逻辑组提交一次

