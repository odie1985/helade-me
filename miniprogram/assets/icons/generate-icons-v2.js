#!/usr/bin/env node
// 生成 TabBar 图标 (81x81 PNG)
// 设计风格：简约线性图标，紫色 #6366f1 选中，灰色 #999999 未选中

const fs = require('fs');
const path = require('path');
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

function createPNG(width, height, draw) {
  const rawData = [];
  for (let y = 0; y < height; y++) {
    rawData.push(0); // filter byte
    for (let x = 0; x < width; x++) {
      draw(x, y, rawData);
    }
  }
  const rawBuffer = Buffer.from(rawData);
  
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
  
  zlib.deflate(rawBuffer, (err, compressed) => {
    if (err) throw err;
    const idatChunk = createChunk('IDAT', compressed);
    const iendChunk = createChunk('IEND', Buffer.alloc(0));
    const png = Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
    return png;
  });
}

// 由于 zlib.deflate 是异步，我们同步实现一个简单版本
function createPNGSync(width, height, draw) {
  const rawData = [];
  for (let y = 0; y < height; y++) {
    rawData.push(0);
    for (let x = 0; x < width; x++) {
      draw(x, y, rawData);
    }
  }
  const rawBuffer = Buffer.from(rawData);
  
  const signature = Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 2;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;
  const ihdrChunk = createChunk('IHDR', ihdrData);
  
  // 使用 zlib 的同步 deflate
  const compressed = zlib.deflateSync(rawBuffer, { level: 9 });
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));
  
  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// 颜色
const white = [255, 255, 255];
const gray = [153, 153, 153]; // #999999
const purple = [99, 102, 241]; // #6366f1

// 尺寸
const size = 81;

const iconsDir = '/Users/cooper/.openclaw/workspace/vibe-agent/helade-me/miniprogram/assets/icons';

// 确保目录存在
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// 绘制函数工厂
function createDrawer(color, drawShape) {
  return (x, y, rawData) => {
    // 背景全透明（或者白色）
    // 我们使用白色背景 + 彩色图标
    const inShape = drawShape(x, y);
    if (inShape) {
      rawData.push(...color);
    } else {
      // 透明背景 (0,0,0,0) 但 PNG RGB 没有 alpha，我们可以用白色背景
      rawData.push(255, 255, 255);
    }
  };
}

// 首页图标：房子
function drawHome(x, y) {
  const cx = 40.5, cy = 40.5;
  // 屋顶三角形
  const roof = (x >= 20 && x <= 61 && y >= 18 && y <= 35 && Math.abs(x - cx) <= (y - 18) * 1.2);
  // 房体矩形
  const body = (x >= 18 && x <= 63 && y >= 35 && y <= 55);
  // 门
  const door = (x >= 35 && x <= 46 && y >= 45 && y <= 55);
  // 窗户
  const window = ((x >= 22 && x <= 30 && y >= 40 && y <= 46) || (x >= 52 && x <= 60 && y >= 40 && y <= 46));
  
  return roof || (body && !door && !window);
}

// 发布图标：加号 inside circle
function drawPublish(x, y) {
  const cx = 40.5, cy = 40.5;
  const r = 28;
  const inCircle = (x - cx)**2 + (y - cy)**2 <= r*r;
  
  // 加号线条
  const plus = (Math.abs(x - cx) <= 10 && y >= cy - 3 && y <= cy + 3) ||
               (Math.abs(y - cy) <= 10 && x >= cx - 3 && x <= cx + 3);
  
  return inCircle && plus;
}

// 我的图标：人形
function drawProfile(x, y) {
  const cx = 40.5, cy = 40.5;
  // 头
  const head = (x - cx)**2 + (y - 28)**2 <= 8*8;
  // 身体
  const body = (x >= cx - 10 && x <= cx + 10 && y >= 38 && y <= 58);
  // 肩膀（梯形上部）
  const shoulders = (y >= 32 && y <= 38 && Math.abs(x - cx) <= 15 - (y - 32) * 2);
  
  return head || body || shoulders;
}

// 日历图标：日历格子 + 标记
function drawCalendar(x, y) {
  const cx = 40.5, cy = 40.5;
  
  // 外框矩形
  const outer = (x >= 12 && x <= 69 && y >= 15 && y <= 66);
  
  // 顶部标题栏（左半）
  const header = (x >= 14 && x <= 40 && y >= 17 && y <= 28);
  
  // 网格线（简化）
  // 左垂直线
  const leftLine = (x >= 26 && x <= 28 && y >= 30 && y <= 64);
  // 右垂直线
  const rightLine = (x >= 53 && x <= 55 && y >= 30 && y <= 64);
  // 上水平线
  const topLine = (y >= 30 && y <= 32 && x >= 28 && x <= 53);
  // 下水平线
  const bottomLine = (y >= 62 && y <= 64 && x >= 28 && x <= 53);
  // 中横线（分隔第二行）
  const midLine = (y >= 46 && y <= 48 && x >= 28 && x <= 53);
  
  // 几个日期点（标记 dots）
  // 第1格（左上）
  const dot1 = (x >= 20 && x <= 24 && y >= 36 && y <= 40);
  // 第2格（中上）
  const dot2 = (x >= 33 && x <= 37 && y >= 38 && y <= 42);
  // 第3格（右上）
  const dot3 = (x >= 46 && x <= 50 && y >= 36 && y <= 40);
  // 第4格（左下）
  const dot4 = (x >= 20 && x <= 24 && y >= 52 && y <= 56);
  // 第5格（右下）
  const dot5 = (x >= 46 && x <= 50 && y >= 52 && y <= 56);
  
  return outer || header || leftLine || rightLine || topLine || bottomLine || midLine || dot1 || dot2 || dot3 || dot4 || dot5;
}

// 生成图标
const iconTypes = [
  { name: 'home.png', color: gray, draw: drawHome },
  { name: 'home-active.png', color: purple, draw: drawHome },
  { name: 'calendar.png', color: gray, draw: drawCalendar },
  { name: 'calendar-active.png', color: purple, draw: drawCalendar },
  { name: 'profile.png', color: gray, draw: drawProfile },
  { name: 'profile-active.png', color: purple, draw: drawProfile }
];

iconTypes.forEach(({ name, color, draw }) => {
  const png = createPNGSync(size, size, createDrawer(color, draw));
  const filePath = path.join(iconsDir, name);
  fs.writeFileSync(filePath, png);
  console.log(`✅ Created: ${name} (${png.length} bytes)`);
});

console.log('\n🎉 All TabBar icons generated!');
