// src/index.test.js - 开发测试入口（无需 MongoDB）
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

// 导入 mock DB
const mockDB = require('./mock-db');

// 导入路由（需要修改为支持 mock DB）
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const interactionRoutes = require('./routes/interactions');
const uploadRoutes = require('./routes/upload');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 注入 mock DB 到路由中（通过 app.locals）
app.locals.mockDB = mockDB;

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), mode: 'test' });
});

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api', interactionRoutes);
app.use('/api/uploads', uploadRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.statusCode || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 初始化测试数据
async function seedTestData() {
  console.log('🌱  seeding test data...');

  // 创建测试用户
  const user1 = await mockDB.createUser({
    openid: 'test_user_001',
    nickname: '张三',
    avatar: 'https://via.placeholder.com/100',
    drink_level: 'casual'
  });

  const user2 = await mockDB.createUser({
    openid: 'test_user_002',
    nickname: '李四',
    avatar: 'https://via.placeholder.com/100',
    drink_level: 'expert'
  });

  console.log(`✅ Created users: ${user1.nickname}, ${user2.nickname}`);

  // 创建测试动态
  const post1 = await mockDB.createPost({
    user_id: user1._id,
    content: '今天喝了一杯精酿，好喝！',
    images: [],
    drink_type: 'beer',
    likes_count: 0,
    comments_count: 0
  });

  const post2 = await mockDB.createPost({
    user_id: user2._id,
    content: '威士忌真的是慢慢品鉴的东西',
    images: [],
    drink_type: 'whisky',
    place_name: '某某酒吧',
    likes_count: 0,
    comments_count: 0
  });

  console.log(`✅ Created posts: ${post1.content.substring(0, 20)}..., ${post2.content.substring(0, 20)}...`);

  // 模拟关注关系
  await mockDB.toggleFollow(user2._id, user1._id); // 李四关注张三
  console.log(`✅ Created follow relationship`);

  console.log('🌱 Test data seeded successfully!');
}

// 启动
async function start() {
  // 先 seed 数据
  await seedTestData();

  app.listen(PORT, () => {
    console.log(`🚀 Test server running on http://localhost:${PORT}`);
    console.log(`📦 Mode: TEST (in-memory DB, no MongoDB required)`);
    console.log(`🔧 Use this for development and API testing`);
  });
}

start();
