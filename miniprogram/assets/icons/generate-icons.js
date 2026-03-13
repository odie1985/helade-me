#!/usr/bin/env node
// 生成简单的 81x81 纯色 PNG 图标（base64 编码的最小 PNG）

const fs = require('fs');
const path = require('path');

// 1x1 透明 PNG base64
const transparentPNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');

// 蓝色（未选中）- #999999 转 RGB
// 我们使用这里的 base64 作为未选中状态
const bluePNG = transparentPNG; // 实际开发应该替换为真实图标

const iconsDir = '/Users/cooper/.openclaw/workspace/vibe-agent/helade-me/miniprogram/assets/icons';

// 确保目录存在
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// 创建占位图标文件
const iconFiles = [
  'home.png',
  'home-active.png',
  'publish.png',
  'publish-active.png',
  'profile.png',
  'profile-active.png'
];

iconFiles.forEach(file => {
  const filePath = path.join(iconsDir, file);
  fs.writeFileSync(filePath, transparentPNG);
  console.log(`Created: ${filePath}`);
});

console.log('✅ 所有图标文件已创建（占位符）');
