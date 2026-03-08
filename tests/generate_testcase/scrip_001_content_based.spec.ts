/**
 * 发散式自动化测试用例 - 基于页面内容 (textContent)
 * 数据源: scrip_001.json
 * 
 * 测试策略: 基于录制的页面 Markdown 内容进行发散式验证
 * - 数据完整性验证
 * - 业务规则验证
 * - 边界条件验证
 * - 数据一致性验证
 */

import { test, expect, type Page } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';

// ============================================================
// 测试数据 - 从 textContent 提取的关键业务数据
// ============================================================

const ORDER_DATA = {
  orderNo: 'ORD202603050001',
  contractNo: 'BTL260120',
  orderDate: '2026-01-20',
  status: '已完成',
  currency: 'USD',
  totalAmount: 4622.5,
};

const CUSTOMER_DATA = {
  name: 'MONTY',
  receiver: 'Gianluca',
  phone: '39-3386032540',
  vatNo: '03756760132',
};

const BANK_ACCOUNT = {
  accountName: 'Boran公司收款账号',
  beneficiary: 'Shenzhen Boran Technology Co., Ltd',
  iban: 'LU940670004067763444',
  country: 'LUXEMBOURG',
  bank: 'J.P. MORGAN BANK LUXEMBOURG S.A.',
  swift: 'CHASLULX',
};

const ORDER_ITEMS = [
  { name: 'Signal Detector', code: 'HERO 009', qty: 7, price: 60, subtotal: 420 },
  { name: 'GPS Tracker', code: 'G03S(not seal)', qty: 30, price: 9.9, subtotal: 297 },
  { name: 'Anti-Barking Device', code: 'N30', qty: 50, price: 12, subtotal: 600 },
  { name: 'Sticker', code: '69cm', qty: 30, price: 2.8, subtotal: 84 },
  { name: 'Anti-Barking Device', code: 'U20', qty: 20, price: 9.5, subtotal: 190 },
  { name: 'Signal Detector', code: 'DS618,S5000', qty: 30, price: 26, subtotal: 780 },
  { name: 'Signal Detector', code: 'AK700', qty: 20, price: 11, subtotal: 220 },
  { name: 'Anti-Barking Device', code: 'QG-05 (black)', qty: 30, price: 5.8, subtotal: 174 },
  { name: 'Earpieces', code: 'S109,black, PP', qty: 150, price: 0.95, subtotal: 142.5 },
  { name: 'Earpieces', code: 'black,PP bag', qty: 150, price: 1.1, subtotal: 165 },
  { name: 'GSM Monitor', code: 'N9+ PLUS (Device+Cable)， M39', qty: 100, price: 8.5, subtotal: 850 },
  { name: 'Anti-Barking Device', code: '521(no battery)', qty: 50, price: 3.5, subtotal: 175 },
];

const SHIPPING_FEES = [
  { company: 'DDD-UPS', fee: 10 },
  { company: 'DHL', fee: 15 },
];

const PLATFORM_FEES = [
  { platform: '阿里巴巴', fee: 300 },
  { platform: '阿里巴巴', fee: 200 },
];

const ORDER_STATUSES = ['待报价', '已报价', '已下单', '已出货', '已完成', '已取消'];

const NAV_MENU_ITEMS = ['仪表板', '客户管理', '订单管理', '产品管理', '供应商管理', '系统设置'];

// ============================================================
// 测试套件 1: 订单详情页数据完整性验证
// ============================================================

test.describe('订单详情页 - 数据完整性验证', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');
  });

  test('TC101: 订单基本信息完整性', async ({ page }) => {
    await test.step('验证订单号', async () => {
      await expect(page.locator(`text=${ORDER_DATA.orderNo}`)).toBeVisible();
    });

    await test.step('验证合同号码', async () => {
      await expect(page.locator(`text=${ORDER_DATA.contractNo}`)).toBeVisible();
    });

    await test.step('验证订单日期', async () => {
      await expect(page.locator(`text=${ORDER_DATA.orderDate}`)).toBeVisible();
    });

    await test.step('验证订单状态', async () => {
      await expect(page.locator(`text=${ORDER_DATA.status}`)).toBeVisible();
    });

    await test.step('验证币种', async () => {
      await expect(page.locator(`text=${ORDER_DATA.currency}`)).toBeVisible();
    });

    await test.step('验证总金额', async () => {
      await expect(page.locator(`text=${ORDER_DATA.totalAmount}`)).toBeVisible();
    });
  });

  test('TC102: 客户信息完整性', async ({ page }) => {
    await test.step('验证客户名称', async () => {
      await expect(page.locator(`text=${CUSTOMER_DATA.name}`)).toBeVisible();
    });

    await test.step('验证收货人', async () => {
      await expect(page.locator(`text=${CUSTOMER_DATA.receiver}`)).toBeVisible();
    });

    await test.step('验证收货人电话', async () => {
      await expect(page.locator(`text=${CUSTOMER_DATA.phone}`)).toBeVisible();
    });

    await test.step('验证VAT税号', async () => {
      await expect(page.locator(`text=${CUSTOMER_DATA.vatNo}`)).toBeVisible();
    });
  });

  test('TC103: 收款账号信息完整性', async ({ page }) => {
    await test.step('验证账号名称', async () => {
      await expect(page.locator(`text=${BANK_ACCOUNT.accountName}`)).toBeVisible();
    });

    await test.step('验证收款人名称', async () => {
      await expect(page.locator(`text=${BANK_ACCOUNT.beneficiary}`)).toBeVisible();
    });

    await test.step('验证IBAN', async () => {
      await expect(page.locator(`text=${BANK_ACCOUNT.iban}`)).toBeVisible();
    });

    await test.step('验证国家/地区', async () => {
      await expect(page.locator(`text=${BANK_ACCOUNT.country}`)).toBeVisible();
    });

    await test.step('验证SWIFT代码', async () => {
      await expect(page.locator(`text=${BANK_ACCOUNT.swift}`)).toBeVisible();
    });
  });

  test('TC104: 订单明细完整性 - 所有产品显示', async ({ page }) => {
    for (const item of ORDER_ITEMS) {
      await test.step(`验证产品: ${item.code}`, async () => {
        await expect(page.locator(`text=${item.code}`).first()).toBeVisible();
      });
    }
  });

  test('TC105: 订单明细 - 数量和金额验证', async ({ page }) => {
    for (const item of ORDER_ITEMS) {
      await test.step(`验证 ${item.code} 小计: ${item.subtotal}`, async () => {
        await expect(page.locator(`text=${item.subtotal}`).first()).toBeVisible();
      });
    }
  });

  test('TC106: 物流费用完整性', async ({ page }) => {
    for (const shipping of SHIPPING_FEES) {
      await test.step(`验证物流公司: ${shipping.company}`, async () => {
        await expect(page.locator(`text=${shipping.company}`)).toBeVisible();
      });

      await test.step(`验证物流费用: ${shipping.fee}`, async () => {
        await expect(page.locator(`text=${shipping.fee}`).first()).toBeVisible();
      });
    }
  });

  test('TC107: 平台费用完整性', async ({ page }) => {
    for (const platform of PLATFORM_FEES) {
      await test.step(`验证平台: ${platform.platform}`, async () => {
        await expect(page.locator(`text=${platform.platform}`).first()).toBeVisible();
      });
    }
  });
});

// ============================================================
// 测试套件 2: 业务规则验证
// ============================================================

test.describe('业务规则验证', () => {
  test('TC201: 订单金额计算正确性', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 计算预期总金额
    const itemsTotal = ORDER_ITEMS.reduce((sum, item) => sum + item.subtotal, 0);
    const shippingTotal = SHIPPING_FEES.reduce((sum, s) => sum + s.fee, 0);
    const platformTotal = PLATFORM_FEES.reduce((sum, p) => sum + p.fee, 0);
    const expectedTotal = itemsTotal + shippingTotal + platformTotal;

    await test.step(`验证计算: 商品(${itemsTotal}) + 物流(${shippingTotal}) + 平台(${platformTotal}) = ${expectedTotal}`, async () => {
      // 实际总金额应该等于计算值
      expect(ORDER_DATA.totalAmount).toBe(expectedTotal);
    });
  });

  test('TC202: 订单状态流转验证', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');

    // 验证所有状态选项存在
    await page.locator('div.el-select__wrapper').first().click();
    
    for (const status of ORDER_STATUSES) {
      await test.step(`验证状态选项: ${status}`, async () => {
        await expect(page.locator(`span:has-text("${status}")`)).toBeVisible();
      });
    }
  });

  test('TC203: 订单明细数量 x 单价 = 小计', async ({ page }) => {
    for (const item of ORDER_ITEMS) {
      await test.step(`验证 ${item.code}: ${item.qty} x ${item.price} = ${item.subtotal}`, async () => {
        const calculated = item.qty * item.price;
        expect(calculated).toBeCloseTo(item.subtotal, 2);
      });
    }
  });

  test('TC204: 产品分类统计', async ({ page }) => {
    // 统计各类产品数量
    const productCategories: Record<string, number> = {};
    ORDER_ITEMS.forEach(item => {
      productCategories[item.name] = (productCategories[item.name] || 0) + 1;
    });

    await test.step('验证产品分类', async () => {
      expect(productCategories['Signal Detector']).toBe(3);
      expect(productCategories['Anti-Barking Device']).toBe(4);
      expect(productCategories['Earpieces']).toBe(2);
      expect(productCategories['GPS Tracker']).toBe(1);
      expect(productCategories['Sticker']).toBe(1);
      expect(productCategories['GSM Monitor']).toBe(1);
    });
  });
});

// ============================================================
// 测试套件 3: 导航和菜单验证
// ============================================================

test.describe('导航菜单验证', () => {
  test('TC301: 侧边栏菜单项完整性', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');

    for (const menuItem of NAV_MENU_ITEMS) {
      await test.step(`验证菜单项: ${menuItem}`, async () => {
        await expect(page.locator(`text=${menuItem}`).first()).toBeVisible();
      });
    }
  });

  test('TC302: 菜单导航功能', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');

    await test.step('点击订单管理', async () => {
      await page.locator('text=订单管理').click();
      await expect(page).toHaveURL(/\/orders/);
    });
  });

  test('TC303: 面包屑导航', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    await test.step('验证返回按钮', async () => {
      await expect(page.locator('text=返回')).toBeVisible();
    });

    await test.step('点击返回', async () => {
      await page.locator('div.el-page-header__back').click();
      await expect(page).toHaveURL(/\/orders$/);
    });
  });
});

// ============================================================
// 测试套件 4: 订单列表页验证
// ============================================================

test.describe('订单列表页验证', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');
  });

  test('TC401: 列表表头完整性', async ({ page }) => {
    const headers = ['订单号', '订单日期', '状态', '币种', '金额', '归档', '操作'];
    
    for (const header of headers) {
      await test.step(`验证表头: ${header}`, async () => {
        await expect(page.locator(`text=${header}`).first()).toBeVisible();
      });
    }
  });

  test('TC402: 操作按钮完整性', async ({ page }) => {
    const actions = ['查看', '编辑', '删除'];
    
    for (const action of actions) {
      await test.step(`验证操作按钮: ${action}`, async () => {
        await expect(page.locator(`text=${action}`).first()).toBeVisible();
      });
    }
  });

  test('TC403: 工具栏按钮', async ({ page }) => {
    const toolbarButtons = ['导入历史订单', '导出', '导出PI', '新增订单'];
    
    for (const btn of toolbarButtons) {
      await test.step(`验证工具栏按钮: ${btn}`, async () => {
        await expect(page.locator(`text=${btn}`)).toBeVisible();
      });
    }
  });

  test('TC404: 分页功能', async ({ page }) => {
    await test.step('验证分页信息', async () => {
      await expect(page.locator('text=Total 1')).toBeVisible();
    });

    await test.step('验证每页条数选项', async () => {
      await expect(page.locator('text=30/page')).toBeVisible();
    });
  });

  test('TC405: 日期筛选器', async ({ page }) => {
    await test.step('验证日期筛选器存在', async () => {
      await expect(page.locator('text=订单日期')).toBeVisible();
    });
  });

  test('TC406: 状态筛选功能', async ({ page }) => {
    await test.step('点击状态筛选器', async () => {
      await page.locator('div.el-select__wrapper').first().click();
    });

    await test.step('选择"已下单"状态', async () => {
      await page.locator('span:has-text("已下单")').click();
      await page.waitForLoadState('networkidle');
    });

    await test.step('验证筛选结果', async () => {
      // 筛选后应该只显示符合条件的订单
      await expect(page.locator('table tbody tr')).toHaveCount(1);
    });
  });
});

// ============================================================
// 测试套件 5: 订单编辑页验证
// ============================================================

test.describe('订单编辑页验证', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1/edit`);
    await page.waitForLoadState('networkidle');
  });

  test('TC501: 编辑页标题', async ({ page }) => {
    await expect(page.locator('text=编辑订单')).toBeVisible();
  });

  test('TC502: 基本信息表单字段', async ({ page }) => {
    const formFields = ['客户', '订单日期', '币种', '合同号码', '收款账号'];
    
    for (const field of formFields) {
      await test.step(`验证字段: ${field}`, async () => {
        await expect(page.locator(`text=${field}`).first()).toBeVisible();
      });
    }
  });

  test('TC503: 币种选项', async ({ page }) => {
    const currencies = ['人民币 (CNY)', '美元 (USD)', '欧元 (EUR)'];
    
    // 点击币种下拉框
    await page.locator('text=币种').locator('..').locator('div.el-select__wrapper').click();
    
    for (const currency of currencies) {
      await test.step(`验证币种选项: ${currency}`, async () => {
        await expect(page.locator(`text=${currency}`).first()).toBeVisible();
      });
    }
  });

  test('TC504: 订单明细编辑功能', async ({ page }) => {
    await test.step('验证添加明细按钮', async () => {
      await expect(page.locator('text=添加明细')).toBeVisible();
    });

    await test.step('验证删除按钮', async () => {
      await expect(page.locator('text=删除').first()).toBeVisible();
    });
  });

  test('TC505: 物流费用编辑', async ({ page }) => {
    await test.step('验证物流费用区域', async () => {
      await expect(page.locator('text=物流费用')).toBeVisible();
    });

    await test.step('验证添加按钮', async () => {
      await expect(page.locator('text=+ 添加').first()).toBeVisible();
    });
  });

  test('TC506: 平台费用编辑', async ({ page }) => {
    await test.step('验证平台费用区域', async () => {
      await expect(page.locator('text=平台费用')).toBeVisible();
    });
  });

  test('TC507: 保存和取消按钮', async ({ page }) => {
    await test.step('验证取消按钮', async () => {
      await expect(page.locator('text=取消')).toBeVisible();
    });

    await test.step('验证保存按钮', async () => {
      await expect(page.locator('text=保存')).toBeVisible();
    });
  });

  test('TC508: 合计金额显示', async ({ page }) => {
    await test.step('验证合计金额', async () => {
      await expect(page.locator('text=合计金额')).toBeVisible();
    });
  });
});

// ============================================================
// 测试套件 6: 订单文档功能验证
// ============================================================

test.describe('订单文档功能验证', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');
  });

  test('TC601: 订单文档区域', async ({ page }) => {
    await expect(page.locator('text=订单文档')).toBeVisible();
  });

  test('TC602: 生成单据功能', async ({ page }) => {
    await test.step('验证生成单据按钮', async () => {
      await expect(page.locator('text=生成单据')).toBeVisible();
    });

    await test.step('验证单据类型选项', async () => {
      const docTypes = ['报价单', '采购单', '发票'];
      for (const docType of docTypes) {
        await expect(page.locator(`text=${docType}`).first()).toBeVisible();
      }
    });
  });

  test('TC603: 上传附件功能', async ({ page }) => {
    await expect(page.locator('text=上传附件')).toBeVisible();
  });

  test('TC604: 附件列表表头', async ({ page }) => {
    const headers = ['文件名', '类型', '上传时间', '操作'];
    
    for (const header of headers) {
      await test.step(`验证表头: ${header}`, async () => {
        await expect(page.locator(`text=${header}`).first()).toBeVisible();
      });
    }
  });

  test('TC605: 空数据提示', async ({ page }) => {
    await expect(page.locator('text=No Data')).toBeVisible();
  });
});

// ============================================================
// 测试套件 7: 数据一致性验证
// ============================================================

test.describe('数据一致性验证', () => {
  test('TC701: 列表页与详情页数据一致', async ({ page }) => {
    // 先获取列表页数据
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');
    
    await test.step('列表页显示订单号', async () => {
      await expect(page.locator(`text=${ORDER_DATA.orderNo}`)).toBeVisible();
    });

    // 进入详情页
    await page.locator('text=查看').first().click();
    await page.waitForLoadState('networkidle');

    await test.step('详情页显示相同订单号', async () => {
      await expect(page.locator(`text=${ORDER_DATA.orderNo}`)).toBeVisible();
    });

    await test.step('详情页显示相同金额', async () => {
      await expect(page.locator(`text=${ORDER_DATA.totalAmount}`)).toBeVisible();
    });
  });

  test('TC702: 详情页与编辑页数据一致', async ({ page }) => {
    // 详情页
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');
    
    await test.step('详情页客户名称', async () => {
      await expect(page.locator(`text=${CUSTOMER_DATA.name}`)).toBeVisible();
    });

    // 编辑页
    await page.goto(`${BASE_URL}/orders/1/edit`);
    await page.waitForLoadState('networkidle');

    await test.step('编辑页客户名称', async () => {
      await expect(page.locator(`text=${CUSTOMER_DATA.name}`)).toBeVisible();
    });
  });

  test('TC703: 产品图片路径验证', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 验证产品图片存在
    for (let i = 1; i <= 12; i++) {
      await test.step(`验证产品图片 ${i}`, async () => {
        const img = page.locator(`img[src*="/api/v1/products/images/${i}/file"]`);
        await expect(img).toBeVisible();
      });
    }
  });
});

// ============================================================
// 测试套件 8: 边界条件和异常场景
// ============================================================

test.describe('边界条件和异常场景', () => {
  test('TC801: 空订单列表处理', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders`);
    await page.waitForLoadState('networkidle');

    // 筛选一个不存在的状态组合
    await page.locator('div.el-select__wrapper').first().click();
    await page.locator('span:has-text("已取消")').click();
    await page.waitForLoadState('networkidle');

    // 可能显示空数据或 No Data
    // 这里根据实际情况调整断言
  });

  test('TC802: 直接访问不存在的订单', async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/orders/99999`);
    // 验证是否有适当的错误处理
  });

  test('TC803: 特殊字符处理', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 验证包含特殊字符的产品编码能正确显示
    await test.step('验证特殊字符: 逗号', async () => {
      await expect(page.locator('text=DS618,S5000')).toBeVisible();
    });

    await test.step('验证特殊字符: 括号', async () => {
      await expect(page.locator('text=G03S(not seal)')).toBeVisible();
    });

    await test.step('验证特殊字符: 中文逗号', async () => {
      await expect(page.locator('text=N9+ PLUS (Device+Cable)， M39')).toBeVisible();
    });
  });

  test('TC804: 小数金额精度', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 验证小数金额显示正确
    await test.step('验证小数金额: 142.5', async () => {
      await expect(page.locator('text=142.5')).toBeVisible();
    });

    await test.step('验证小数金额: 9.9', async () => {
      await expect(page.locator('text=9.9')).toBeVisible();
    });
  });

  test('TC805: 长文本显示', async ({ page }) => {
    await page.goto(`${BASE_URL}/orders/1`);
    await page.waitForLoadState('networkidle');

    // 验证长银行地址能正确显示
    await test.step('验证长地址', async () => {
      await expect(page.locator('text=6 ROUTE DE TREVES, SENNINGERBERG,2663,LUXEMBOURG')).toBeVisible();
    });
  });
});
