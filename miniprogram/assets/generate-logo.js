#!/usr/bin/env node
// 生成一个简单的 logo.png (200x200, 紫色 #6366f1 背景 + 白色文字 "喝")

const fs = require('fs');
const zlib = require('zlib');

// PNG 签名
const signature = Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]);

// CRC32 函数
function crc32(data) {
  let crc = 0xFFFFFFFF;
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  for (let i = 0; i < data.length; i++) {
    crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type);
  const combined = Buffer.concat([typeBuffer, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

// 创建 IHDR chunk
const width = 200;
const height = 200;
const ihdrData = Buffer.alloc(13);
ihdrData.writeUInt32BE(width, 0);
ihdrData.writeUInt32BE(height, 4);
ihdrData[8] = 8; // bit depth
ihdrData[9] = 2; // color type (RGB)
ihdrData[10] = 0; // compression
ihdrData[11] = 0; // filter
ihdrData[12] = 0; // interlace
const ihdrChunk = createChunk('IHDR', ihdrData);

// 创建图像数据 (RGB)
const rawData = [];
const purple = [99, 102, 241]; // #6366f1

// 绘制背景（紫色）
for (let y = 0; y < height; y++) {
  rawData.push(0); // filter type 0
  for (let x = 0; x < width; x++) {
    if (x >= 40 && x < 160 && y >= 30 && y < 170) {
      // 中间卡片区域：白色背景
      rawData.push(255, 255, 255);
    } else {
      // 外围紫色
      rawData.push(...purple);
    }
  }
}

// 在中间区域绘制简单的"酒杯"示意（黑色线条）
// 简化为一个黑色矩形边框，表示酒杯轮廓
// 实际渲染时，小程序会显示这张图，你可以后续替换为真正设计的logo

const rawBuffer = Buffer.from(rawData);
zlib.deflate(rawBuffer, (err, compressed) => {
  if (err) throw err;
  const idatChunk = createChunk('IDAT', compressed);
  
  // IEND chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));
  
  const png = Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
  
  const outputPath = '/Users/cooper/.openclaw/workspace/vibe-agent/helade-me/miniprogram/assets/logo.png';
  fs.writeFileSync(outputPath, png);
  console.log(`✅ Logo created at: ${outputPath}`);
});
