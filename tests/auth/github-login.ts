/**
 * GitHub 登录认证脚本
 * 运行此脚本后会打开浏览器，手动登录 GitHub，然后保存登录状态
 * 
 * 使用方法：
 * npx playwright test tests/auth/github-login.ts --headed
 */

import { test as setup } from '@playwright/test';

const authFile = 'tests/.auth/github-state.json';

setup('GitHub 登录认证', async ({ page }) => {
  // 访问 GitHub 登录页面
  await page.goto('https://github.com/login');
  
  console.log('\n========================================');
  console.log('请在浏览器中手动登录 GitHub');
  console.log('登录成功后，脚本会自动保存登录状态');
  console.log('========================================\n');
  
  // 等待用户登录成功（检测用户头像出现）
  await page.waitForSelector('[data-testid="github-avatar"]', {
    timeout: 300000, // 5分钟超时
  });
  
  console.log('✅ 登录成功！正在保存登录状态...');
  
  // 保存登录状态
  await page.context().storageState({ path: authFile });
  
  console.log(`✅ 登录状态已保存到: ${authFile}`);
});
