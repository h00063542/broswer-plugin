# 浏览器行为记录器 Chrome 插件

一个功能强大的 Chrome 扩展，用于记录用户在浏览器中的操作行为，并导出为可执行的自动化测试脚本。

## ✨ 功能特性

### 🎬 行为录制
- **点击操作** - 捕获单击、双击事件
- **键盘输入** - 记录文本输入和特殊按键
- **滚动操作** - 追踪页面和元素滚动
- **表单操作** - 下拉选择、复选框、单选按钮
- **拖拽操作** - 记录拖拽起点和终点
- **文件上传** - 捕获文件选择（仅文件名）
- **页面导航** - 记录 URL 变化

### ⏯️ 录制控制
- **开始/停止** - 控制录制会话
- **暂停/继续** - 跳过不需要的操作
- **悬浮面板** - 页面内直接控制录制

### ✅ 断言标记
- **元素存在** - 验证元素在 DOM 中
- **元素可见** - 验证元素可见性
- **文本内容** - 验证元素文本
- **属性值** - 验证元素属性
- **URL 匹配** - 验证页面 URL

### 📤 多格式导出
- **JSON** - 完整的结构化数据
- **Playwright** - TypeScript 测试脚本
- **Puppeteer** - JavaScript 自动化脚本

## 🚀 快速开始

### 安装

1. 克隆项目
```bash
git clone <repository-url>
cd broswer-plugin
```

2. 安装依赖
```bash
npm install
```

3. 构建扩展
```bash
npm run build
```

4. 加载到 Chrome
   - 打开 `chrome://extensions/`
   - 启用"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择 `dist` 文件夹

### 使用方法

1. **开始录制**
   - 点击扩展图标打开弹窗
   - 点击"开始录制"按钮
   - 或使用页面上的悬浮面板

2. **执行操作**
   - 在页面上正常操作
   - 操作会自动被记录

3. **添加断言**（可选）
   - 右键点击要验证的元素
   - 选择"添加断言" → 选择断言类型

4. **停止并导出**
   - 点击"停止"结束录制
   - 选择导出格式下载脚本

## 🛠️ 开发

### 技术栈
- **TypeScript** - 类型安全
- **Vite** - 快速构建
- **CRXJS** - Chrome 扩展开发
- **Chrome Extension Manifest V3**

### 项目结构
```
src/
├── background/       # Service Worker
├── content/          # 内容脚本
├── popup/            # 弹窗界面
├── models/           # 数据模型
├── services/         # 核心服务
├── utils/            # 工具函数
├── types/            # TypeScript 类型
└── context-menu/     # 右键菜单
```

### 开发命令
```bash
# 开发模式（热重载）
npm run dev

# 构建生产版本
npm run build

# 类型检查
npm run typecheck

# 代码检查
npm run lint
```

## 📋 支持的浏览器

- Chrome 88+
- Edge 88+ (Chromium)

## 🔒 隐私说明

- 所有数据存储在本地 (`chrome.storage.local`)
- 不会上传任何用户数据
- 敏感信息（如密码）会被记录，请妥善保管导出的脚本

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

Made with ❤️ for Test Automation

