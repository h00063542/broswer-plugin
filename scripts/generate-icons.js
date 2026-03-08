/**
 * 图标生成脚本
 * 
 * 由于无法直接创建 PNG 文件，请使用以下方法之一：
 * 
 * 方法 1: 使用在线工具
 * - 访问 https://favicon.io/favicon-generator/
 * - 输入文字 "录" 或 "REC"
 * - 下载生成的图标并放入 src/icons/ 目录
 * 
 * 方法 2: 使用 Canvas 生成（在浏览器控制台运行）
 * 复制下面的代码到浏览器控制台运行，然后右键保存图片
 */

const generateIconCode = `
// 在浏览器控制台运行此代码生成图标
function generateIcon(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  
  // 背景渐变
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#667eea');
  gradient.addColorStop(1, '#764ba2');
  
  // 圆角矩形背景
  const radius = size * 0.2;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, radius);
  ctx.fillStyle = gradient;
  ctx.fill();
  
  // 录制图标（红色圆点）
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#ff4757';
  ctx.fill();
  
  // 下载
  const link = document.createElement('a');
  link.download = 'icon' + size + '.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

// 生成三种尺寸
generateIcon(16);
generateIcon(48);
generateIcon(128);
`;

console.log('请在浏览器控制台运行以下代码生成图标：');
console.log(generateIconCode);

