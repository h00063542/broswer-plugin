/**
 * GitHub 登录认证脚本
 * 
 * 使用方法：
 * node tests/auth/save-auth.js
 * 
 * 浏览器打开后手动登录 GitHub，登录成功后按 Enter 键保存状态
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const authFile = path.join(__dirname, '.auth', 'github-state.json');

async function main() {
  // 确保目录存在
  const authDir = path.dirname(authFile);
  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
  }

  console.log('正在启动浏览器...');
  
  const browser = await chromium.launch({
    headless: false,
    executablePath: '.playwright/chrome-win64/chrome.exe',
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  await page.goto('https://github.com/login');
  
  console.log('\n========================================');
  console.log('请在浏览器中手动登录 GitHub');
  console.log('登录成功后，回到此窗口按 Enter 键保存状态');
  console.log('========================================\n');
  
  // 等待用户按 Enter
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  
  await new Promise((resolve) => {
    rl.question('登录完成后按 Enter 键继续...', () => {
      rl.close();
      resolve();
    });
  });
  
  // 保存登录状态
  await context.storageState({ path: authFile });
  
  console.log(`\n✅ 登录状态已保存到: ${authFile}`);
  
  await browser.close();
}

main().catch(console.error);
