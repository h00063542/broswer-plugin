# 自动化测试用例

基于浏览器行为录制器导出的 JSON 数据生成的自动化测试用例。

## 测试文件

| 文件 | 说明 |
|------|------|
| `scrip_001.json` | 录制数据源 |
| `scrip_001.spec.ts` | Playwright 测试脚本（旧版） |
| `scrip_001_content_based.spec.ts` | 基于页面内容的发散式测试 |
| `scrip_002.spec.ts` | SOHO Trade Manager 订单管理系统测试（最新） |

## 测试场景

### scrip_001: 订单管理流程

**录制时间**: 2026-03-08 19:04:50 - 19:05:09

**测试步骤**:
1. 从订单编辑页 `/orders/1/edit` 返回
2. 在订单列表页筛选状态为"已下单"
3. 点击"查看"按钮进入订单详情
4. 验证订单详情页数据
5. 返回订单列表

**涉及页面**:
- `/orders/1/edit` - 订单编辑页
- `/orders` - 订单列表页
- `/orders/1` - 订单详情页

## 测试用例清单

| 用例编号 | 用例名称 | 优先级 | 状态 |
|----------|----------|--------|------|
| TC001 | 完整订单查看流程 | P0 | ✅ |
| TC002 | 订单状态筛选功能 | P1 | ✅ |
| TC003 | 订单详情页数据验证 | P1 | ✅ |
| TC004 | 页面导航一致性 | P2 | ✅ |

## 运行测试

### 安装依赖

```bash
npm install -D @playwright/test
npx playwright install
```

### 运行测试

```bash
# 运行所有测试
npx playwright test tests/generate_testcase/

# 运行单个测试文件
npx playwright test tests/generate_testcase/scrip_001.spec.ts

# 带 UI 运行
npx playwright test --ui

# 生成报告
npx playwright test --reporter=html
```

### 配置文件

在项目根目录创建 `playwright.config.ts`:

```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
```

## 页面内容快照

录制过程中捕获的页面内容（Markdown 格式）用于验证页面状态：

| 页面 | 内容ID | 字符数 |
|------|--------|--------|
| 订单编辑页 | xdj8lq | 5507 |
| 订单列表页 | jbdwz2 | 1009 |
| 订单列表页(筛选后) | dduz6c | 1010 |
| 订单详情页 | 7ez1ez | 2154 |

## 数据验证点

### 订单基本信息
- 订单号: `ORD202603050001`
- 合同号码: `BTL260120`
- 订单日期: `2026-01-20`
- 状态: `已完成`
- 币种: `USD`
- 总金额: `4622.5`

### 客户信息
- 客户名称: `MONTY`
- 收货人: `Gianluca`
- VAT税号: `03756760132`

### 订单明细 (12项)
- Signal Detector (HERO 009) - 7件 - $420
- GPS Tracker (G03S) - 30件 - $297
- Anti-Barking Device (N30) - 50件 - $600
- 等...

### 物流费用
- DDD-UPS: $10
- DHL: $15

### 平台费用
- 阿里巴巴: $300
- 阿里巴巴: $200
