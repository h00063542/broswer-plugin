# 实现计划：浏览器行为记录器 Chrome 插件

**分支**: `001-browser-behavior-recorder` | **日期**: 2024-11-27 | **规格**: [spec.md](./spec.md)
**输入**: 功能规格说明 `/specs/001-browser-behavior-recorder/spec.md`

## 摘要

开发一个 Chrome 浏览器扩展，用于记录用户在网页上的交互行为（点击、输入、滚动、拖拽、文件上传等），支持暂停/继续控制、断言标记添加，以及导出为 JSON、Playwright 和 Puppeteer 测试脚本格式。所有界面和导出内容使用中文。

## 技术上下文

**语言/版本**: TypeScript 5.x（编译为 JavaScript ES2020+）  
**主要依赖**: Chrome Extension APIs (Manifest V3)，无外部运行时依赖  
**存储**: Chrome Storage API (`chrome.storage.local`) 用于本地持久化  
**测试**: Vitest 用于单元测试，手动测试用于扩展集成测试  
**目标平台**: Chrome 浏览器 (版本 88+，支持 Manifest V3)  
**项目类型**: 浏览器扩展（单项目结构）  
**性能目标**: 事件捕获延迟 < 100ms，支持 1000+ 条操作记录  
**约束**: 内存占用 < 50MB，不影响页面加载性能超过 10%  
**规模/范围**: 单用户本地使用，无服务器端组件

## 架构检查

*门禁: 必须在 Phase 0 研究前通过。Phase 1 设计后重新检查。*

| 检查项 | 状态 | 说明 |
|--------|------|------|
| 单一职责 | ✅ 通过 | 插件专注于行为记录、断言和导出功能 |
| 最小依赖 | ✅ 通过 | 仅使用 Chrome 原生 API，无外部运行时依赖 |
| 可测试性 | ✅ 通过 | 核心逻辑可独立单元测试 |
| 用户数据安全 | ✅ 通过 | 数据仅存储在用户本地 |

## 项目结构

### 文档（本功能）

```text
specs/001-browser-behavior-recorder/
├── plan.md              # 本文件（/speckit.plan 命令输出）
├── spec.md              # 功能规格说明
├── research.md          # Phase 0 输出
├── data-model.md        # Phase 1 输出
├── quickstart.md        # Phase 1 输出
├── contracts/           # Phase 1 输出
│   └── internal-api.md  # 内部 API 契约
└── checklists/
    └── requirements.md  # 需求检查清单
```

### 源代码（仓库根目录）

```text
src/
├── manifest.json           # Chrome 扩展清单文件 (Manifest V3)
├── background/
│   └── service-worker.ts   # 后台服务工作线程
├── content/
│   ├── recorder.ts         # 事件记录核心逻辑
│   ├── selector.ts         # 元素选择器生成
│   └── injector.ts         # 内容脚本注入器
├── popup/
│   ├── popup.html          # 弹窗界面
│   ├── popup.ts            # 弹窗逻辑
│   └── popup.css           # 弹窗样式
├── context-menu/
│   └── assertion-menu.ts   # 右键菜单断言功能
├── models/
│   ├── action-record.ts    # 操作记录数据模型
│   ├── element-info.ts     # 元素信息数据模型
│   ├── assertion.ts        # 断言数据模型
│   └── session.ts          # 记录会话数据模型
├── services/
│   ├── storage.ts          # 存储服务
│   ├── exporter.ts         # 导出服务（JSON/Playwright/Puppeteer）
│   └── state-machine.ts    # 录制状态机
├── utils/
│   ├── i18n.ts             # 国际化（中文）
│   └── helpers.ts          # 通用工具函数
└── types/
    └── index.ts            # TypeScript 类型定义

tests/
├── unit/
│   ├── models/             # 数据模型单元测试
│   ├── services/           # 服务层单元测试
│   └── utils/              # 工具函数单元测试
└── integration/
    └── recording.test.ts   # 录制流程集成测试
```

**结构决策**: 采用 Chrome 扩展标准结构，分离 background（后台服务）、content（内容脚本）、popup（弹窗界面）三个主要模块，使用 TypeScript 确保类型安全。

## 复杂度追踪

> 当前设计无架构违规，无需记录。

## 阶段产出物

- [research.md](./research.md) - 技术研究结果
- [data-model.md](./data-model.md) - 数据模型设计
- [contracts/internal-api.md](./contracts/internal-api.md) - 内部 API 契约
- [quickstart.md](./quickstart.md) - 快速开始指南
