import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: 0,
  workers: 1,
  reporter: 'list',
  timeout: 60000,
  use: {
    baseURL: 'https://github.com',
    trace: 'on-first-retry',
    headless: true,
    launchOptions: {
      executablePath: '.playwright/chrome-win64/chrome.exe',
    },
  },
  projects: [
    // 登录认证项目 - 手动运行
    {
      name: 'auth',
      testMatch: /github-login\.ts/,
      timeout: 300000, // 5分钟超时
      use: { headless: false },
    },
    // GitHub 测试项目 - 使用保存的登录状态
    {
      name: 'github',
      testMatch: /scrip_001_github\.spec\.ts/,
      use: {
        storageState: 'tests/.auth/github-state.json',
      },
    },
  ],
});
