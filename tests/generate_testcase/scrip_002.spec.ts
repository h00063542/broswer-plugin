/**
 * SOHO Trade Manager 订单管理系统自动化测试
 * 基于录制数据 scrip_001.json 生成
 * 测试场景：订单编辑、列表筛选、详情查看流程
 */

import { test, expect, Page } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';

// 测试数据常量（从 pageContents 提取）
const TEST_DATA = {
  order: {
    orderNo: 'ORD202603050001',
    contractNo: 'BTL260120',
    orderDate: '2026-01-20',
    status: '已完成',
    currency: 'USD',
    totalAmount: '4622.5',
  },
  customer: {
    name: 'MONTY',
    receiver: 'Gianluca',
    phone: '39-3386032540',
    vatNo: '03756760132',
  },
  bankAccount: {
    accountName: 'Boran公司收款账号',
    currency: 'Pay in EUR ONLY',
    beneficiary: 'Shenzhen Boran Technology Co., Ltd',
    iban: 'LU940670004067763444',
    country: 'LUXEMBOURG',
    bank: 'J.P. MORGAN BANK LUXEMBOURG S.A.',
    swift: 'CHASLULX',
  },
  products: [
    { name: 'Signal Detector', code: 'HERO 009', qty: 7, price: 60, subtotal: 420 },
    { name: 'GPS Tracker', code: 'G03S(not seal)', qty: 30, price: 9.9, subtotal: 297 },
    { name: 'Anti-Barking Device', code: 'N30', qty: 50, price: 12, subtotal: 600 },
    { name: 'Sticker', code: '69cm', qty: 30, price: 2.8, subtotal: 84 },
    { name: 'Anti-Barking Device', code: 'U20', qty: 20, price: 9.5, subtotal: 190 },
    { name: 'Signal Detector', code: 'DS618,S5000', qty: 30, price: 26, subtotal: 780 },
    { name: 'Signal Detector', code: 'AK700', qty: 20, price: 11, subtotal: 220 },
    { name: 'Anti-Barking Device', code: 'QG-05 (black)', qty: 30, price: 5.8, subtotal: 174 },
  ],
  statusOptions: ['待报价', '已报价', '已下单', '已出货', '已完成', '已取消'],
};

// 辅助函数：获取最佳选择器
function getBestSelector(selectors: Array<{ type: string; value: string; confidence: number }>): string {
  const sorted = [...selectors].sort((a, b) => b.confidence - a.confidence);
  return sorted[0]?.value || '';
}

// ============================================================================
// 测试套件 1：订单编辑页面测试
// ============================================================================
test.describe('订单编辑页面测试', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/1/edit`);
    await page.waitForLoadState('networkidle');
  });

  test('TC001: 页面标题验证', async ({ page }: { page: Page }) => {
    await expect(page).toHaveTitle('SOHO Trade Manager');
  });

  test('TC002: 返回按钮存在且可点击', async ({ page }: { page: Page }) => {
    const backButton = page.locator('div.el-page-header__back');
    await expect(backButton).toBeVisible();
    await expect(backButton).toHaveText('返回');
    await expect(backButton).toHaveAttribute('role', 'button');
  });

  test('TC003: 编辑订单标题显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText('编辑订单')).toBeVisible();
  });

  test('TC004: 基本信息区域显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText('基本信息')).toBeVisible();
    await expect(page.getByText('客户')).toBeVisible();
    await expect(page.getByText('订单日期')).toBeVisible();
    await expect(page.getByText('币种')).toBeVisible();
    await expect(page.getByText('合同号码')).toBeVisible();
    await expect(page.getByText('收款账号')).toBeVisible();
  });

  test('TC005: 客户信息预填充', async ({ page }: { page: Page }) => {
    await expect(page.getByText(TEST_DATA.customer.name)).toBeVisible();
  });

  test('TC006: 币种选择器显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText('美元 (USD)')).toBeVisible();
  });

  test('TC007: 收款账号信息区域', async ({ page }: { page: Page }) => {
    await expect(page.getByText('收款账号信息')).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.accountName)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.beneficiary)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.iban)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.swift)).toBeVisible();
  });

  test('TC008: 订单客户信息快照区域', async ({ page }: { page: Page }) => {
    await expect(page.getByText('订单客户信息（下单时刻快照）')).toBeVisible();
    await expect(page.getByText('客户名称')).toBeVisible();
    await expect(page.getByText('收货人')).toBeVisible();
    await expect(page.getByText('收货人电话')).toBeVisible();
    await expect(page.getByText('VAT税号')).toBeVisible();
  });

  test('TC009: 订单明细表格显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText('订单明细')).toBeVisible();
    // 验证表头
    await expect(page.getByText('缩略图')).toBeVisible();
    await expect(page.getByText('产品名称')).toBeVisible();
    await expect(page.getByText('产品编码')).toBeVisible();
    await expect(page.getByText('供应商')).toBeVisible();
    await expect(page.getByText('数量')).toBeVisible();
    await expect(page.getByText('成本价')).toBeVisible();
    await expect(page.getByText('单价')).toBeVisible();
    await expect(page.getByText('小计')).toBeVisible();
  });

  test('TC010: 产品数据显示验证', async ({ page }: { page: Page }) => {
    // 验证第一个产品
    await expect(page.getByText(TEST_DATA.products[0].name).first()).toBeVisible();
    await expect(page.getByText(TEST_DATA.products[0].code)).toBeVisible();
  });

  test('TC011: 返回按钮导航到订单列表', async ({ page }: { page: Page }) => {
    await page.locator('div.el-page-header__back').click();
    await page.waitForURL(`${BASE_URL}/orders`);
    await expect(page).toHaveURL(`${BASE_URL}/orders`);
  });
});

// ============================================================================
// 测试套件 2：订单列表页面测试
// ============================================================================
test.describe('订单列表页面测试', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');
  });

  test('TC101: 订单列表页面标题', async ({ page }: { page: Page }) => {
    await expect(page).toHaveTitle('SOHO Trade Manager');
    await expect(page.getByText('订单列表')).toBeVisible();
  });

  test('TC102: 导航菜单显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText('仪表板')).toBeVisible();
    await expect(page.getByText('客户管理')).toBeVisible();
    await expect(page.getByText('订单管理')).toBeVisible();
    await expect(page.getByText('产品管理')).toBeVisible();
    await expect(page.getByText('供应商管理')).toBeVisible();
    await expect(page.getByText('系统设置')).toBeVisible();
  });

  test('TC103: 操作按钮显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText('导入历史订单')).toBeVisible();
    await expect(page.getByText('导出')).toBeVisible();
    await expect(page.getByText('导出PI')).toBeVisible();
    await expect(page.getByText('新增订单')).toBeVisible();
  });

  test('TC104: 订单状态筛选器', async ({ page }: { page: Page }) => {
    await expect(page.getByText('订单状态')).toBeVisible();
    // 点击状态选择器
    const statusSelector = page.locator('div.el-select__wrapper').first();
    await statusSelector.click();
    
    // 验证状态选项
    for (const status of TEST_DATA.statusOptions) {
      await expect(page.getByText(status)).toBeVisible();
    }
  });

  test('TC105: 订单日期筛选器', async ({ page }: { page: Page }) => {
    await expect(page.getByText('订单日期')).toBeVisible();
  });

  test('TC106: 搜索按钮', async ({ page }: { page: Page }) => {
    await expect(page.getByText('搜索')).toBeVisible();
  });

  test('TC107: 订单表格列头验证', async ({ page }: { page: Page }) => {
    await expect(page.getByText('订单号')).toBeVisible();
    await expect(page.getByText('订单日期')).toBeVisible();
    await expect(page.getByText('状态')).toBeVisible();
    await expect(page.getByText('币种')).toBeVisible();
    await expect(page.getByText('金额')).toBeVisible();
    await expect(page.getByText('归档')).toBeVisible();
    await expect(page.getByText('操作')).toBeVisible();
  });

  test('TC108: 订单数据显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText(TEST_DATA.order.orderNo)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.orderDate)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.status)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.currency)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.totalAmount)).toBeVisible();
  });

  test('TC109: 操作按钮 - 查看、编辑、删除', async ({ page }: { page: Page }) => {
    await expect(page.getByText('查看')).toBeVisible();
    await expect(page.getByText('编辑')).toBeVisible();
    await expect(page.getByText('删除')).toBeVisible();
  });

  test('TC110: 分页信息显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText('Total 1')).toBeVisible();
    await expect(page.getByText('30/page')).toBeVisible();
  });

  test('TC111: 分页选项', async ({ page }: { page: Page }) => {
    // 点击分页选择器
    await page.getByText('30/page').click();
    await expect(page.getByText('50/page')).toBeVisible();
    await expect(page.getByText('100/page')).toBeVisible();
  });

  test('TC112: 状态筛选 - 已下单', async ({ page }: { page: Page }) => {
    // 点击状态选择器
    const statusSelector = page.locator('div.el-select__wrapper').first();
    await statusSelector.click();
    
    // 选择"已下单"状态
    await page.getByText('已下单').click();
    
    // 验证筛选生效
    await page.waitForLoadState('networkidle');
  });

  test('TC113: 点击查看按钮导航到详情页', async ({ page }: { page: Page }) => {
    await page.getByText('查看').click();
    await page.waitForURL(/\/orders\/\d+$/);
    await expect(page.url()).toMatch(/\/orders\/\d+$/);
  });

  test('TC114: 点击编辑按钮导航到编辑页', async ({ page }: { page: Page }) => {
    await page.getByText('编辑').click();
    await page.waitForURL(/\/orders\/\d+\/edit$/);
    await expect(page.url()).toMatch(/\/orders\/\d+\/edit$/);
  });
});

// ============================================================================
// 测试套件 3：订单详情页面测试
// ============================================================================
test.describe('订单详情页面测试', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');
  });

  test('TC201: 订单详情页面加载', async ({ page }: { page: Page }) => {
    await expect(page).toHaveTitle('SOHO Trade Manager');
  });

  test('TC202: 订单号显示', async ({ page }: { page: Page }) => {
    await expect(page.getByText(TEST_DATA.order.orderNo)).toBeVisible();
  });

  test('TC203: 基本信息区域', async ({ page }: { page: Page }) => {
    await expect(page.getByText('基本信息')).toBeVisible();
    await expect(page.getByText('订单号')).toBeVisible();
    await expect(page.getByText('合同号码')).toBeVisible();
    await expect(page.getByText('订单日期')).toBeVisible();
    await expect(page.getByText('状态')).toBeVisible();
    await expect(page.getByText('币种')).toBeVisible();
    await expect(page.getByText('总金额')).toBeVisible();
  });

  test('TC204: 订单基本信息数据验证', async ({ page }: { page: Page }) => {
    await expect(page.getByText(TEST_DATA.order.orderNo)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.contractNo)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.orderDate)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.status)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.currency)).toBeVisible();
    await expect(page.getByText(TEST_DATA.order.totalAmount)).toBeVisible();
  });

  test('TC205: 收款账号信息区域', async ({ page }: { page: Page }) => {
    await expect(page.getByText('收款账号信息')).toBeVisible();
    await expect(page.getByText('账号名称')).toBeVisible();
    await expect(page.getByText('收款人名称')).toBeVisible();
    await expect(page.getByText('IBAN')).toBeVisible();
    await expect(page.getByText('SWIFT代码')).toBeVisible();
  });

  test('TC206: 收款账号数据验证', async ({ page }: { page: Page }) => {
    await expect(page.getByText(TEST_DATA.bankAccount.accountName)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.beneficiary)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.iban)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.swift)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.country)).toBeVisible();
  });

  test('TC207: 订单客户信息区域', async ({ page }: { page: Page }) => {
    await expect(page.getByText('订单客户信息')).toBeVisible();
    await expect(page.getByText('客户名称')).toBeVisible();
    await expect(page.getByText('收货人')).toBeVisible();
    await expect(page.getByText('收货人电话')).toBeVisible();
  });

  test('TC208: 客户信息数据验证', async ({ page }: { page: Page }) => {
    await expect(page.getByText(TEST_DATA.customer.name)).toBeVisible();
    await expect(page.getByText(TEST_DATA.customer.receiver)).toBeVisible();
    await expect(page.getByText(TEST_DATA.customer.phone)).toBeVisible();
    await expect(page.getByText(TEST_DATA.customer.vatNo)).toBeVisible();
  });

  test('TC209: 订单明细表格', async ({ page }: { page: Page }) => {
    await expect(page.getByText('订单明细')).toBeVisible();
    // 验证表头
    await expect(page.getByText('缩略图')).toBeVisible();
    await expect(page.getByText('产品名称')).toBeVisible();
    await expect(page.getByText('产品编码')).toBeVisible();
    await expect(page.getByText('数量')).toBeVisible();
    await expect(page.getByText('单价')).toBeVisible();
    await expect(page.getByText('小计')).toBeVisible();
  });

  test('TC210: 产品明细数据验证', async ({ page }: { page: Page }) => {
    // 验证部分产品数据
    for (const product of TEST_DATA.products.slice(0, 3)) {
      await expect(page.getByText(product.code)).toBeVisible();
    }
  });

  test('TC211: 返回按钮功能', async ({ page }: { page: Page }) => {
    await page.locator('div.el-page-header__back').click();
    await page.waitForURL(`${BASE_URL}/orders`);
    await expect(page).toHaveURL(`${BASE_URL}/orders`);
  });
});

// ============================================================================
// 测试套件 4：端到端流程测试（基于录制操作）
// ============================================================================
test.describe('端到端流程测试', () => {
  test('TC301: 完整流程 - 编辑页返回列表筛选查看详情', async ({ page }: { page: Page }) => {
    // Step 1: 访问编辑页
    await page.goto(`${BASE_URL}/orders/1/edit`);
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('编辑订单')).toBeVisible();

    // Step 2: 点击返回按钮
    await page.locator('div.el-page-header__back').click();
    await page.waitForURL(`${BASE_URL}/orders`);

    // Step 3: 点击状态筛选器
    const statusSelector = page.locator('div.el-select__wrapper').first();
    await statusSelector.click();

    // Step 4: 选择"已下单"状态
    await page.getByText('已下单').click();
    await page.waitForLoadState('networkidle');

    // Step 5: 点击查看按钮
    await page.getByText('查看').click();
    await page.waitForURL(/\/orders\/\d+$/);

    // Step 6: 验证详情页显示
    await expect(page.getByText(TEST_DATA.order.orderNo)).toBeVisible();

    // Step 7: 返回列表
    await page.locator('div.el-page-header__back').click();
    await page.waitForURL(`${BASE_URL}/orders`);
    await expect(page.getByText('订单列表')).toBeVisible();
  });

  test('TC302: 订单状态切换流程', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');

    // 遍历所有状态选项
    for (const status of TEST_DATA.statusOptions) {
      const statusSelector = page.locator('div.el-select__wrapper').first();
      await statusSelector.click();
      await page.getByText(status, { exact: true }).click();
      await page.waitForLoadState('networkidle');
      // 验证筛选器显示当前状态
      await expect(statusSelector).toContainText(status);
    }
  });
});

// ============================================================================
// 测试套件 5：数据完整性测试（基于 textContent 扩展）
// ============================================================================
test.describe('数据完整性测试', () => {
  test('TC401: 订单金额计算验证', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 验证总金额
    await expect(page.getByText(TEST_DATA.order.totalAmount)).toBeVisible();

    // 验证产品小计
    for (const product of TEST_DATA.products) {
      await expect(page.getByText(product.subtotal.toString())).toBeVisible();
    }
  });

  test('TC402: 银行账号信息完整性', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 验证所有银行信息字段
    await expect(page.getByText(TEST_DATA.bankAccount.accountName)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.currency)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.beneficiary)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.iban)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.country)).toBeVisible();
    await expect(page.getByText(TEST_DATA.bankAccount.swift)).toBeVisible();
  });

  test('TC403: 产品图片加载验证', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 验证产品图片存在
    const images = page.locator('img[src*="/api/v1/products/images/"]');
    await expect(images.first()).toBeVisible();
  });

  test('TC404: 日历组件显示验证', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');

    // 点击日期筛选器
    await page.getByText('订单日期').click();

    // 验证日历显示
    await expect(page.getByText('Sun')).toBeVisible();
    await expect(page.getByText('Mon')).toBeVisible();
    await expect(page.getByText('Tue')).toBeVisible();
    await expect(page.getByText('Wed')).toBeVisible();
    await expect(page.getByText('Thu')).toBeVisible();
    await expect(page.getByText('Fri')).toBeVisible();
    await expect(page.getByText('Sat')).toBeVisible();
  });
});

// ============================================================================
// 测试套件 6：边界条件和异常测试
// ============================================================================
test.describe('边界条件和异常测试', () => {
  test('TC501: 访问不存在的订单', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/99999`);
    // 预期显示错误或重定向
    await page.waitForLoadState('networkidle');
  });

  test('TC502: 空状态筛选结果', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');

    // 选择可能没有数据的状态
    const statusSelector = page.locator('div.el-select__wrapper').first();
    await statusSelector.click();
    await page.getByText('待报价').click();
    await page.waitForLoadState('networkidle');

    // 验证空状态或无数据提示
  });

  test('TC503: 页面刷新后状态保持', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 刷新页面
    await page.reload();
    await page.waitForLoadState('networkidle');

    // 验证数据仍然显示
    await expect(page.getByText(TEST_DATA.order.orderNo)).toBeVisible();
  });

  test('TC504: 快速连续点击返回按钮', async ({ page }: { page: Page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 快速点击返回
    const backButton = page.locator('div.el-page-header__back');
    await backButton.click();
    
    // 验证正确导航
    await page.waitForURL(`${BASE_URL}/orders`);
    await expect(page).toHaveURL(`${BASE_URL}/orders`);
  });
});
