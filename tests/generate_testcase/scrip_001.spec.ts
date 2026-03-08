/**
 * 自动化测试用例 - 订单管理流程
 * 基于录制数据: scrip_001.json
 * 生成时间: 2026-03-08
 * 
 * 测试场景: 订单查看与筛选流程
 * 1. 从订单编辑页返回
 * 2. 筛选订单状态为"已下单"
 * 3. 查看订单详情
 * 4. 返回订单列表
 */

import { test, expect, type Page } from '@playwright/test';

// 测试配置
const BASE_URL = 'http://localhost:5173';
const TIMEOUT = 30000;

// 页面对象模型 (POM)
class OrderPage {
  constructor(private page: Page) {}

  // 导航元素
  get backButton() {
    return this.page.locator('div.el-page-header__back');
  }

  // 订单状态筛选
  get statusFilter() {
    return this.page.locator('div.el-select__wrapper').first();
  }

  // 订单列表操作按钮
  getViewButton(row: number = 1) {
    return this.page.locator(`tr:nth-of-type(${row}) button:has-text("查看")`);
  }

  // 等待页面加载
  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
  }

  // 点击返回按钮
  async clickBack() {
    await this.backButton.click();
    await this.waitForPageLoad();
  }

  // 选择订单状态
  async selectStatus(status: string) {
    await this.statusFilter.click();
    await this.page.locator(`span:has-text("${status}")`).click();
    await this.waitForPageLoad();
  }

  // 查看订单
  async viewOrder(row: number = 1) {
    await this.getViewButton(row).click();
    await this.waitForPageLoad();
  }
}

test.describe('订单管理流程测试', () => {
  let orderPage: OrderPage;

  test.beforeEach(async ({ page }) => {
    orderPage = new OrderPage(page);
    // 设置超时
    test.setTimeout(TIMEOUT);
  });

  test('TC001: 完整订单查看流程', async ({ page }) => {
    // Step 1: 导航到订单编辑页
    await test.step('导航到订单编辑页', async () => {
      await page.goto(`${BASE_URL}/orders/1/edit`);
      await orderPage.waitForPageLoad();
      await expect(page).toHaveTitle('SOHO Trade Manager');
    });

    // Step 2: 点击返回按钮
    await test.step('点击返回按钮', async () => {
      await orderPage.clickBack();
      await expect(page).toHaveURL(/\/orders$/);
    });

    // Step 3: 筛选订单状态为"已下单"
    await test.step('筛选订单状态', async () => {
      await orderPage.selectStatus('已下单');
      // 验证筛选结果
      await expect(page.locator('table tbody tr')).toHaveCount(1);
    });

    // Step 4: 点击查看按钮
    await test.step('查看订单详情', async () => {
      await orderPage.viewOrder(1);
      await expect(page).toHaveURL(/\/orders\/\d+$/);
    });

    // Step 5: 验证订单详情页内容
    await test.step('验证订单详情', async () => {
      // 验证订单号
      await expect(page.locator('text=ORD202603050001')).toBeVisible();
      // 验证状态
      await expect(page.locator('text=已完成')).toBeVisible();
      // 验证金额
      await expect(page.locator('text=4622.5')).toBeVisible();
    });

    // Step 6: 返回订单列表
    await test.step('返回订单列表', async () => {
      await orderPage.clickBack();
      await expect(page).toHaveURL(/\/orders$/);
    });
  });

  test('TC002: 订单状态筛选功能', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await orderPage.waitForPageLoad();

    // 测试各种状态筛选
    const statuses = ['全部', '待报价', '已报价', '已下单', '已出货', '已完成', '已取消'];
    
    for (const status of statuses) {
      await test.step(`筛选状态: ${status}`, async () => {
        await orderPage.selectStatus(status);
        // 验证筛选器显示正确的状态
        await expect(orderPage.statusFilter).toContainText(status);
      });
    }
  });

  test('TC003: 订单详情页数据验证', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await orderPage.waitForPageLoad();

    // 验证基本信息
    await test.step('验证基本信息', async () => {
      await expect(page.locator('text=ORD202603050001')).toBeVisible();
      await expect(page.locator('text=BTL260120')).toBeVisible();
      await expect(page.locator('text=2026-01-20')).toBeVisible();
    });

    // 验证收款账号信息
    await test.step('验证收款账号信息', async () => {
      await expect(page.locator('text=Boran公司收款账号')).toBeVisible();
      await expect(page.locator('text=Shenzhen Boran Technology Co., Ltd')).toBeVisible();
      await expect(page.locator('text=LU940670004067763444')).toBeVisible();
    });

    // 验证客户信息
    await test.step('验证客户信息', async () => {
      await expect(page.locator('text=MONTY')).toBeVisible();
      await expect(page.locator('text=Gianluca')).toBeVisible();
    });

    // 验证订单明细
    await test.step('验证订单明细', async () => {
      const products = [
        'Signal Detector',
        'GPS Tracker',
        'Anti-Barking Device',
        'Sticker',
        'Earpieces',
        'GSM Monitor'
      ];
      
      for (const product of products) {
        await expect(page.locator(`text=${product}`).first()).toBeVisible();
      }
    });

    // 验证物流费用
    await test.step('验证物流费用', async () => {
      await expect(page.locator('text=DDD-UPS')).toBeVisible();
      await expect(page.locator('text=DHL')).toBeVisible();
    });

    // 验证平台费用
    await test.step('验证平台费用', async () => {
      await expect(page.locator('text=阿里巴巴')).toBeVisible();
    });
  });

  test('TC004: 页面导航一致性', async ({ page }) => {
    // 测试从不同入口进入订单详情
    await test.step('从订单列表进入详情', async () => {
      await page.goto(`${BASE_URL}/orders`);
      await orderPage.waitForPageLoad();
      await orderPage.viewOrder(1);
      await expect(page).toHaveURL(/\/orders\/1$/);
    });

    await test.step('直接访问订单详情', async () => {
      await page.goto(`${BASE_URL}/orders/1`);
      await orderPage.waitForPageLoad();
      await expect(page.locator('text=ORD202603050001')).toBeVisible();
    });

    await test.step('直接访问订单编辑', async () => {
      await page.goto(`${BASE_URL}/orders/1/edit`);
      await orderPage.waitForPageLoad();
      await expect(page.locator('text=编辑订单')).toBeVisible();
    });
  });
});

// 辅助函数：根据录制数据生成选择器
function getSelector(element: {
  selectors?: Array<{ type: string; value: string; confidence: number }>;
  className?: string;
  tagName?: string;
}): string {
  if (element.selectors && element.selectors.length > 0) {
    // 优先使用 class 选择器
    const classSelector = element.selectors.find(s => s.type === 'class');
    if (classSelector) return classSelector.value;
    
    // 其次使用 css 选择器
    const cssSelector = element.selectors.find(s => s.type === 'css');
    if (cssSelector) return cssSelector.value;
  }
  
  // 降级到 className
  if (element.className) {
    return `${element.tagName || 'div'}.${element.className.split(' ')[0]}`;
  }
  
  return element.tagName || 'div';
}
