#!/usr/bin/env node
// 生成一个更简洁的 logo.png
// 设计：圆形紫色背景 + 白色酒杯简笔画（用一个简单多边形模拟）

const fs = require('fs');
const zlib = require('zlib');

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

const width = 200;
const height = 200;

// 准备像素数据
const rawData = [];
const purple = [99, 102, 241]; // #6366f1
const white = [255, 255, 255];

// 圆形填充函数
function inCircle(x, y, cx, cy, r) {
  const dx = x - cx;
  const dy = y - cy;
  return dx*dx + dy*dy <= r*r;
}

// 画线函数（Bresenham 简化版，只用于填充区域判断）
function inPolygon(x, y, poly) {
  // 简化：不实现复杂多边形，用矩形代替酒杯
  return false;
}

// 生成
for (let y = 0; y < height; y++) {
  rawData.push(0); // filter byte
  for (let x = 0; x < width; x++) {
    // 背景：透明（0）或白色？
    // 使用透明背景：全透明 alpha=0, RGB任意
    // 但小程序中透明 PNG 可能显示异常，使用白色背景更稳妥
    // 决定：白色背景，紫色圆形，中间白色酒杯形状（用简单矩形模拟）
    
    const inCircleBg = inCircle(x, y, 100, 100, 90);
    
    if (!inCircleBg) {
      // 背景白色
      rawData.push(255, 255, 255);
    } else {
      // 在圆内：紫色背景
      // 尝试画一个简单的酒杯形状（白色）
      // 酒杯：底部宽，中间窄
      const cupX = x - 100;
      const cupY = y - 100;
      
      // 简化：用一个梯形区域表示酒杯
      // 杯子左边界: x >= -20 + y*0.2 (近似)
      // 杯子右边界: x <= 20 - y*0.2
      // 杯子高度：从 y=20 到 y=150
      let inCup = false;
      if (y >= 20 && y <= 150) {
        const left = -25 + (y - 20) * 0.15;
        const right = 25 - (y - 20) * 0.15;
        if (x >= 100 + left && x <= 100 + right && y < 140) {
          inCup = true;
        }
        // 底座：底部宽矩形
        if (y >= 140 && y <= 160 && x >= 85 && x <= 115) {
          inCup = true;
        }
      }
      
      if (inCup) {
        // 酒杯：白色
        rawData.push(255, 255, 255);
      } else {
        // 圆内背景：紫色
        rawData.push(...purple);
      }
    }
  }
}

const rawBuffer = Buffer.from(rawData);
zlib.deflate(rawBuffer, (err, compressed) => {
  if (err) throw err;
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));
  const png = Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
  fs.writeFileSync('logo.png', png);
  console.log('✅ Logo generated (white background, purple circle with simple cup)');
});

// 必须先创建 IHDR chunk
const signature = Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]);
const ihdrData = Buffer.alloc(13);
ihdrData.writeUInt32BE(width, 0);
ihdrData.writeUInt32BE(height, 4);
ihdrData[8] = 8; // bit depth
ihdrData[9] = 2; // color type (RGB)
ihdrData[10] = 0; // compression
ihdrData[11] = 0; // filter
ihdrData[12] = 0; // interlace
const ihdrChunk = createChunk('IHDR', ihdrData);
