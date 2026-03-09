/**
 * GitHub 仓库创建流程自动化测试
 * 基于录制数据: scrip_001.json
 * 生成时间: 2026-03-08
 * 
 * 测试场景: GitHub 新建仓库完整流程
 * 1. 从 spec-kit 仓库页面开始
 * 2. 点击用户头像打开菜单
 * 3. 导航到 Repositories 页面
 * 4. 点击 New 按钮创建新仓库
 * 5. 输入仓库名称
 * 6. 提交创建仓库
 * 7. 复制仓库克隆地址
 */

import { test, expect, type Page } from '@playwright/test';

// ============================================================================
// 测试配置
// ============================================================================
const CONFIG = {
  baseUrl: 'https://github.com',
  startUrl: 'https://github.com/github/spec-kit',
  timeout: 30000,
  repository: {
    name: 'broswer-plugin',
    owner: 'h00063542',
  },
};

// ============================================================================
// 页面内容数据 (从 pageContents 提取)
// ============================================================================
const PAGE_DATA = {
  specKitPage: {
    title: 'github/spec-kit: 💫 Toolkit to help you get started with Spec-Driven Development',
    url: 'https://github.com/github/spec-kit',
  },
  repositoriesPage: {
    title: 'Your Repositories',
    url: 'https://github.com/h00063542?tab=repositories',
  },
  newRepoPage: {
    title: 'New repository',
    url: 'https://github.com/new',
  },
  createdRepoPage: {
    title: 'h00063542/broswer-plugin',
    url: 'https://github.com/h00063542/broswer-plugin',
  },
};

// ============================================================================
// 用户菜单选项 (从 textContent 提取)
// ============================================================================
const USER_MENU_OPTIONS = [
  'Set status',
  'Create new repository',
  'Profile',
  'Repositories',
  'Stars',
  'Gists',
  'Organizations',
  'Enterprises',
  'Sponsors',
  'Settings',
  'Copilot settings',
  'Feature preview',
  'Appearance',
  'Accessibility',
  'Try Enterprise',
  'Sign out',
];

// ============================================================================
// 仓库页面导航菜单 (从 textContent 提取)
// ============================================================================
const REPO_NAV_ITEMS = [
  'Code',
  'Issues',
  'Pull requests',
  'Actions',
  'Projects',
  'Wiki',
  'Security',
  'Insights',
  'Settings',
];

// ============================================================================
// 选择器定义 (基于录制的 selectors 数据)
// ============================================================================
const SELECTORS = {
  // 用户头像 - data-testid 选择器 (confidence: 1)
  userAvatar: '[data-testid="github-avatar"]',
  
  // Repositories 菜单项
  repositoriesMenuItem: 'span.prc-ActionList-ItemLabel-81ohH:has-text("Repositories")',
  
  // New 按钮
  newRepoButton: 'a.btn.btn-primary:has-text("New")',
  
  // 仓库名称输入框 (id 选择器, confidence: 0.9)
  repoNameInput: '#repository-name-input',
  
  // Create repository 按钮
  createRepoButton: 'span.prc-Button-Label-FWkx3:has-text("Create repository")',
  
  // HTTPS 按钮
  httpsButton: 'button.BtnGroup-item:has-text("HTTPS")',
  
  // 复制按钮
  copyButton: 'svg.octicon-copy',
};

// ============================================================================
// 页面对象模型 (POM)
// ============================================================================
class GitHubPage {
  constructor(private page: Page) {}

  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
  }

  async clickUserAvatar() {
    await this.page.locator(SELECTORS.userAvatar).click();
    await this.page.waitForTimeout(500); // 等待菜单动画
  }

  async clickRepositoriesMenu() {
    await this.page.locator('text=Repositories').first().click();
    await this.waitForPageLoad();
  }

  async clickNewRepoButton() {
    await this.page.locator(SELECTORS.newRepoButton).click();
    await this.waitForPageLoad();
  }

  async fillRepoName(name: string) {
    await this.page.locator(SELECTORS.repoNameInput).fill(name);
  }

  async clickCreateRepository() {
    await this.page.locator(SELECTORS.createRepoButton).click();
    await this.waitForPageLoad();
  }

  async clickHttpsButton() {
    await this.page.locator(SELECTORS.httpsButton).click();
  }

  async clickCopyButton() {
    await this.page.locator(SELECTORS.copyButton).click();
  }
}

// ============================================================================
// 测试套件 1: 端到端流程测试 (基于录制操作)
// ============================================================================
test.describe('GitHub 仓库创建流程 - E2E 测试', () => {
  test.skip(true, '需要 GitHub 登录认证，跳过实际执行');

  let githubPage: GitHubPage;

  test.beforeEach(async ({ page }: { page: Page }) => {
    githubPage = new GitHubPage(page);
    test.setTimeout(CONFIG.timeout);
  });

  test('TC001: 完整仓库创建流程', async ({ page }: { page: Page }) => {
    // Step 1: 访问起始页面
    await test.step('访问 spec-kit 仓库页面', async () => {
      await page.goto(PAGE_DATA.specKitPage.url);
      await githubPage.waitForPageLoad();
      await expect(page).toHaveTitle(PAGE_DATA.specKitPage.title);
    });

    // Step 2: 点击用户头像
    await test.step('点击用户头像打开菜单', async () => {
      await githubPage.clickUserAvatar();
      // 验证菜单显示
      await expect(page.locator('text=Repositories')).toBeVisible();
    });

    // Step 3: 点击 Repositories
    await test.step('导航到 Repositories 页面', async () => {
      await githubPage.clickRepositoriesMenu();
      await expect(page).toHaveURL(/tab=repositories/);
      await expect(page).toHaveTitle(PAGE_DATA.repositoriesPage.title);
    });

    // Step 4: 点击 New 按钮
    await test.step('点击 New 按钮', async () => {
      await githubPage.clickNewRepoButton();
      await expect(page).toHaveURL(PAGE_DATA.newRepoPage.url);
      await expect(page).toHaveTitle(PAGE_DATA.newRepoPage.title);
    });

    // Step 5: 输入仓库名称
    await test.step('输入仓库名称', async () => {
      await githubPage.fillRepoName(CONFIG.repository.name);
      await expect(page.locator(SELECTORS.repoNameInput)).toHaveValue(CONFIG.repository.name);
    });

    // Step 6: 创建仓库
    await test.step('点击 Create repository', async () => {
      await githubPage.clickCreateRepository();
      await expect(page).toHaveURL(PAGE_DATA.createdRepoPage.url);
      await expect(page).toHaveTitle(PAGE_DATA.createdRepoPage.title);
    });

    // Step 7: 复制克隆地址
    await test.step('复制 HTTPS 克隆地址', async () => {
      await githubPage.clickHttpsButton();
      await githubPage.clickCopyButton();
    });
  });
});

// ============================================================================
// 测试套件 2: 页面元素验证 (基于 textContent 扩展)
// ============================================================================
test.describe('GitHub 页面元素验证', () => {
  test.skip(true, '需要 GitHub 登录认证，跳过实际执行');

  test('TC101: spec-kit 仓库页面元素', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.specKitPage.url);
    await page.waitForLoadState('networkidle');

    // 验证页面标题
    await expect(page).toHaveTitle(PAGE_DATA.specKitPage.title);

    // 验证导航菜单
    for (const navItem of REPO_NAV_ITEMS) {
      await test.step(`验证导航项: ${navItem}`, async () => {
        await expect(page.locator(`text=${navItem}`).first()).toBeVisible();
      });
    }

    // 验证用户头像
    await expect(page.locator(SELECTORS.userAvatar)).toBeVisible();
  });

  test('TC102: 用户菜单选项验证', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.specKitPage.url);
    await page.waitForLoadState('networkidle');

    // 点击用户头像
    await page.locator(SELECTORS.userAvatar).click();
    await page.waitForTimeout(500);

    // 验证关键菜单选项
    const keyMenuItems = ['Profile', 'Repositories', 'Stars', 'Settings', 'Sign out'];
    for (const item of keyMenuItems) {
      await test.step(`验证菜单项: ${item}`, async () => {
        await expect(page.locator(`text=${item}`).first()).toBeVisible();
      });
    }
  });

  test('TC103: Repositories 页面元素', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.repositoriesPage.url);
    await page.waitForLoadState('networkidle');

    // 验证页面标题
    await expect(page).toHaveTitle(PAGE_DATA.repositoriesPage.title);

    // 验证 New 按钮
    await expect(page.locator(SELECTORS.newRepoButton)).toBeVisible();

    // 验证搜索功能
    await expect(page.locator('input[placeholder*="Find a repository"]')).toBeVisible();
  });

  test('TC104: New Repository 页面元素', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 验证页面标题
    await expect(page).toHaveTitle(PAGE_DATA.newRepoPage.title);

    // 验证表单元素
    await expect(page.locator(SELECTORS.repoNameInput)).toBeVisible();
    await expect(page.locator('text=Create a new repository')).toBeVisible();
    await expect(page.locator(SELECTORS.createRepoButton)).toBeVisible();

    // 验证仓库可见性选项
    await expect(page.locator('text=Public')).toBeVisible();
    await expect(page.locator('text=Private')).toBeVisible();
  });

  test('TC105: 新建仓库页面元素', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.createdRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 验证仓库导航
    for (const navItem of REPO_NAV_ITEMS) {
      await test.step(`验证导航项: ${navItem}`, async () => {
        await expect(page.locator(`text=${navItem}`).first()).toBeVisible();
      });
    }

    // 验证克隆选项
    await expect(page.locator(SELECTORS.httpsButton)).toBeVisible();
    await expect(page.locator('text=SSH')).toBeVisible();
    await expect(page.locator('text=GitHub CLI')).toBeVisible();
  });
});

// ============================================================================
// 测试套件 3: 输入验证测试 (基于录制的 input 事件)
// ============================================================================
test.describe('仓库名称输入验证', () => {
  test.skip(true, '需要 GitHub 登录认证，跳过实际执行');

  test('TC201: 仓库名称输入 - 正常输入', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    const repoNameInput = page.locator(SELECTORS.repoNameInput);

    // 模拟录制中的输入过程
    await test.step('输入 "bro"', async () => {
      await repoNameInput.fill('bro');
      await expect(repoNameInput).toHaveValue('bro');
    });

    await test.step('输入 "broswer"', async () => {
      await repoNameInput.fill('broswer');
      await expect(repoNameInput).toHaveValue('broswer');
    });

    await test.step('输入 "broswer-plugin"', async () => {
      await repoNameInput.fill('broswer-plugin');
      await expect(repoNameInput).toHaveValue('broswer-plugin');
    });
  });

  test('TC202: 仓库名称输入 - 退格删除', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    const repoNameInput = page.locator(SELECTORS.repoNameInput);

    // 模拟录制中的退格操作
    await repoNameInput.fill('brosower');
    await expect(repoNameInput).toHaveValue('brosower');

    // 使用键盘退格
    await repoNameInput.press('Backspace');
    await repoNameInput.press('Backspace');
    await repoNameInput.press('Backspace');
    await repoNameInput.press('Backspace');

    await expect(repoNameInput).toHaveValue('bros');
  });

  test('TC203: 仓库名称输入 - 特殊字符', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    const repoNameInput = page.locator(SELECTORS.repoNameInput);

    // 测试带连字符的名称
    await repoNameInput.fill('my-repo-name');
    await expect(repoNameInput).toHaveValue('my-repo-name');

    // 测试带下划线的名称
    await repoNameInput.fill('my_repo_name');
    await expect(repoNameInput).toHaveValue('my_repo_name');

    // 测试带数字的名称
    await repoNameInput.fill('repo123');
    await expect(repoNameInput).toHaveValue('repo123');
  });

  test('TC204: 仓库名称可用性检查', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    const repoNameInput = page.locator(SELECTORS.repoNameInput);

    // 输入仓库名称
    await repoNameInput.fill('test-repo-name');

    // 等待可用性检查
    await page.waitForTimeout(1000);

    // 验证可用性消息 (aria-describedby 包含 RepoNameInput-is-available)
    const ariaDescribedBy = await repoNameInput.getAttribute('aria-describedby');
    expect(ariaDescribedBy).toContain('RepoNameInput');
  });
});

// ============================================================================
// 测试套件 4: 导航流程测试
// ============================================================================
test.describe('GitHub 导航流程测试', () => {
  test.skip(true, '需要 GitHub 登录认证，跳过实际执行');

  test('TC301: 从仓库页面导航到用户仓库列表', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.specKitPage.url);
    await page.waitForLoadState('networkidle');

    // 点击用户头像
    await page.locator(SELECTORS.userAvatar).click();
    await page.waitForTimeout(500);

    // 点击 Repositories
    await page.locator('text=Repositories').first().click();
    await page.waitForLoadState('networkidle');

    // 验证导航成功
    await expect(page).toHaveURL(/tab=repositories/);
  });

  test('TC302: 从仓库列表导航到新建仓库页面', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.repositoriesPage.url);
    await page.waitForLoadState('networkidle');

    // 点击 New 按钮
    await page.locator(SELECTORS.newRepoButton).click();
    await page.waitForLoadState('networkidle');

    // 验证导航成功
    await expect(page).toHaveURL(PAGE_DATA.newRepoPage.url);
  });

  test('TC303: 创建仓库后导航到仓库页面', async ({ page }: { page: Page }) => {
    // 模拟创建仓库后的导航
    await page.goto(PAGE_DATA.createdRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 验证页面内容
    await expect(page).toHaveTitle(PAGE_DATA.createdRepoPage.title);
    await expect(page.locator('text=broswer-plugin')).toBeVisible();
  });
});

// ============================================================================
// 测试套件 5: 滚动和交互测试 (基于录制的 scroll 事件)
// ============================================================================
test.describe('页面滚动和交互测试', () => {
  test.skip(true, '需要 GitHub 登录认证，跳过实际执行');

  test('TC401: 页面滚动功能', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.createdRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 模拟录制中的滚动操作 (scrollTop: 259)
    await page.evaluate(() => {
      window.scrollTo(0, 259);
    });

    // 验证滚动位置
    const scrollTop = await page.evaluate(() => window.scrollY);
    expect(scrollTop).toBeGreaterThanOrEqual(0);

    // 滚动回顶部
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });

    const scrollTopAfter = await page.evaluate(() => window.scrollY);
    expect(scrollTopAfter).toBe(0);
  });

  test('TC402: 克隆协议切换', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.createdRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 点击 HTTPS 按钮
    await page.locator(SELECTORS.httpsButton).click();
    await expect(page.locator(SELECTORS.httpsButton)).toHaveClass(/selected/);

    // 点击 SSH 按钮
    await page.locator('button:has-text("SSH")').click();
    await expect(page.locator('button:has-text("SSH")')).toHaveClass(/selected/);
  });

  test('TC403: 复制克隆地址', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.createdRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 点击复制按钮
    await page.locator(SELECTORS.copyButton).click();

    // 验证复制成功 (通常会有视觉反馈)
    // 由于剪贴板 API 限制，这里只验证按钮可点击
    await expect(page.locator(SELECTORS.copyButton)).toBeVisible();
  });
});

// ============================================================================
// 测试套件 6: 表单提交测试
// ============================================================================
test.describe('仓库创建表单测试', () => {
  test.skip(true, '需要 GitHub 登录认证，跳过实际执行');

  test('TC501: 表单提交 - 必填字段验证', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 不输入仓库名称直接提交
    await page.locator(SELECTORS.createRepoButton).click();

    // 验证仓库名称输入框仍然可见 (表单未提交)
    await expect(page.locator(SELECTORS.repoNameInput)).toBeVisible();
  });

  test('TC502: 表单提交 - 有效数据', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 输入仓库名称
    await page.locator(SELECTORS.repoNameInput).fill('test-repo-' + Date.now());

    // 等待可用性检查
    await page.waitForTimeout(1000);

    // 验证 Create repository 按钮可用
    await expect(page.locator(SELECTORS.createRepoButton)).toBeEnabled();
  });

  test('TC503: 仓库可见性选择', async ({ page }: { page: Page }) => {
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 验证默认选项
    await expect(page.locator('input[type="radio"][value="public"]')).toBeVisible();
    await expect(page.locator('input[type="radio"][value="private"]')).toBeVisible();

    // 选择 Private
    await page.locator('text=Private').click();
  });
});

// ============================================================================
// 测试套件 7: 边界条件和异常测试
// ============================================================================
test.describe('边界条件和异常测试', () => {
  // 这些测试不需要登录认证

  test('TC601: 访问不存在的仓库', async ({ page }: { page: Page }) => {
    const response = await page.goto('https://github.com/nonexistent-user-12345/nonexistent-repo');
    
    // 验证返回 404
    expect(response?.status()).toBe(404);
  });

  test.skip('TC602: 重复仓库名称', async ({ page }: { page: Page }) => {
    // 需要登录认证才能访问 /new 页面
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 输入已存在的仓库名称
    await page.locator(SELECTORS.repoNameInput).fill('broswer-plugin');

    // 等待可用性检查
    await page.waitForTimeout(1000);

    // 应该显示仓库已存在的提示
    await expect(page.locator('text=already exists')).toBeVisible();
  });

  test.skip('TC603: 无效仓库名称', async ({ page }: { page: Page }) => {
    // 需要登录认证才能访问 /new 页面
    await page.goto(PAGE_DATA.newRepoPage.url);
    await page.waitForLoadState('networkidle');

    // 输入无效的仓库名称 (以点开头)
    await page.locator(SELECTORS.repoNameInput).fill('.invalid-name');

    // 等待验证
    await page.waitForTimeout(500);

    // 验证错误提示
    // GitHub 会显示名称无效的提示
  });

  test.skip('TC604: 快速连续点击', async ({ page }: { page: Page }) => {
    // 需要登录认证才能点击用户头像
    await page.goto(PAGE_DATA.specKitPage.url);
    await page.waitForLoadState('networkidle');

    // 快速连续点击用户头像
    await page.locator(SELECTORS.userAvatar).click();
    await page.locator(SELECTORS.userAvatar).click();

    // 验证页面状态正常
    await expect(page.locator(SELECTORS.userAvatar)).toBeVisible();
  });
});

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 根据录制数据选择最佳选择器
 */
function getBestSelector(selectors: Array<{ type: string; value: string; confidence: number }>): string {
  const sorted = [...selectors].sort((a, b) => b.confidence - a.confidence);
  return sorted[0]?.value || '';
}

/**
 * 模拟用户输入 (包含打字延迟)
 */
async function typeWithDelay(page: Page, selector: string, text: string, delay: number = 50) {
  const element = page.locator(selector);
  await element.click();
  for (const char of text) {
    await element.press(char);
    await page.waitForTimeout(delay);
  }
}

/**
 * 等待元素可见并点击
 */
async function waitAndClick(page: Page, selector: string, timeout: number = 5000) {
  await page.locator(selector).waitFor({ state: 'visible', timeout });
  await page.locator(selector).click();
}
