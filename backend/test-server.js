// test-server.js - 独立的测试服务器（绕过 Mongoose）
// 快速启动用于演示

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const jwt = require('jsonwebtoken');

// 内存数据库
const db = {
  users: new Map(),
  posts: new Map(),
  comments: new Map(),
  likes: new Map(),
  follows: new Map()
};

// 生成 ID
const genId = () => Math.random().toString(36).substr(2, 9);

// JWT 生成
function generateToken(userId) {
  return jwt.sign({ userId }, 'test-secret', { expiresIn: '7d' });
}

// ============ 路由定义 ============

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), mode: 'test' });
});

// 登录（Mock）
app.post('/api/auth/login', (req, res) => {
  const { code, userInfo } = req.body;
  
  let user;
  // 根据 openid 查找或创建
  const existing = Array.from(db.users.values()).find(u => u.openid === `mock_${code}`);
  if (existing) {
    user = existing;
  } else {
    const id = genId();
    user = {
      _id: id,
      openid: `mock_${code}`,
      nickname: userInfo?.nickName || `用户_${code.substr(0,4)}`,
      avatar: userInfo?.avatarUrl || '',
      gender: userInfo?.gender || 0,
      age: 25,
      drink_level: 'casual',
      followers_count: 0,
      following_count: 0,
      posts_count: 0,
      created_at: new Date()
    };
    db.users.set(id, user);
  }

  const token = generateToken(user._id);
  res.json({
    success: true,
    data: {
      token,
      user: { ...user, id: user._id }
    }
  });
});

// 获取当前用户
app.get('/api/users/me', (req, res) => {
  const auth = req.header('Authorization');
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'No token' });
  
  try {
    const decoded = jwt.verify(auth.replace('Bearer ', ''), 'test-secret');
    const user = db.users.get(decoded.userId);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    
    res.json({ success: true, data: { ...user, id: user._id } });
  } catch (e) {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// 获取用户详情
app.get('/api/users/:userId', (req, res) => {
  const user = db.users.get(req.params.userId);
  if (!user) return res.status(404).json({ success: false, error: 'User not found' });
  
  res.json({
    success: true,
    data: {
      ...user,
      id: user._id,
      followers_count: db.follows.size ? Array.from(db.follows.values()).filter(f => f.followee_id === user._id).length : 0,
      following_count: db.follows.size ? Array.from(db.follows.values()).filter(f => f.follower_id === user._id).length : 0
    }
  });
});

// 获取动态列表
app.get('/api/posts', (req, res) => {
  const { feed_type = 'all', user_id } = req.query;
  let posts = Array.from(db.posts.values()).filter(p => !p.is_deleted);
  
  // 如果指定了 user_id，只返回该用户的动态
  if (user_id) {
    posts = posts.filter(p => p.user_id === user_id);
  } else if (feed_type === 'following') {
    // 简单实现：返回所有（测试用）
  }
  
  posts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  
  const postsData = posts.map(p => {
    const author = db.users.get(p.user_id);
    return {
      id: p._id,
      user: author ? { id: author._id, nickname: author.nickname, avatar: author.avatar } : null,
      images: p.images || [],
      content: p.content,
      drink_type: p.drink_type,
      drink_name: p.drink_name,
      location: p.place_name ? { name: p.place_name, address: p.place_address } : null,
      likes_count: p.likes_count || 0,
      comments_count: p.comments_count || 0,
      is_liked: false,
      created_at: p.created_at,
      time_ago: getTimeAgo(p.created_at)
    };
  });
  
  res.json({ success: true, data: postsData });
});

// 发布动态
app.post('/api/posts', (req, res) => {
  const auth = req.header('Authorization');
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'No token' });
  
  try {
    const decoded = jwt.verify(auth.replace('Bearer ', ''), 'test-secret');
    const { content, images = [], drink_type = 'other', drink_name, place_name, place_address, latitude, longitude } = req.body;
    
    const post = {
      _id: genId(),
      user_id: decoded.userId,
      content,
      images: images.map(url => ({ url, thumb_url: url })),
      drink_type,
      drink_name,
      place_name,
      place_address,
      location: latitude && longitude ? { type: 'Point', coordinates: [longitude, latitude] } : null,
      likes_count: 0,
      comments_count: 0,
      is_deleted: false,
      created_at: new Date()
    };
    
    db.posts.set(post._id, post);
    
    // 更新用户动态数
    const user = db.users.get(decoded.userId);
    if (user) {
      user.posts_count = (user.posts_count || 0) + 1;
      db.users.set(user._id, user);
    }
    
    res.status(201).json({ success: true, data: { id: post._id, content: post.content, images: post.images, created_at: post.created_at } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, error: '发布失败' });
  }
});

// 动态详情
app.get('/api/posts/:postId', (req, res) => {
  const post = db.posts.get(req.params.postId);
  if (!post || post.is_deleted) return res.status(404).json({ success: false, error: '动态不存在' });
  
  const author = db.users.get(post.user_id);
  
  res.json({
    success: true,
    data: {
      id: post._id,
      user: author ? { id: author._id, nickname: author.nickname, avatar: author.avatar } : null,
      images: post.images || [],
      content: post.content,
      drink_type: post.drink_type,
      drink_name: post.drink_name,
      location: post.place_name ? { name: post.place_name, address: post.place_address } : null,
      likes_count: post.likes_count || 0,
      comments_count: post.comments_count || 0,
      created_at: post.created_at,
      time_ago: getTimeAgo(post.created_at)
    }
  });
});

// 点赞/取消点赞
app.post('/api/posts/:postId/like', (req, res) => {
  const auth = req.header('Authorization');
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'No token' });
  
  try {
    const decoded = jwt.verify(auth.replace('Bearer ', ''), 'test-secret');
    const postId = req.params.postId;
    const post = db.posts.get(postId);
    
    if (!post) return res.status(404).json({ success: false, error: '动态不存在' });
    
    const key = `${postId}:${decoded.userId}`;
    const liked = !db.likes.has(key);
    
    if (liked) {
      db.likes.set(key, { post_id: postId, user_id: decoded.userId, created_at: new Date() });
      post.likes_count = (post.likes_count || 0) + 1;
    } else {
      db.likes.delete(key);
      post.likes_count = Math.max(0, (post.likes_count || 0) - 1);
    }
    
    db.posts.set(postId, post);
    res.json({ success: true, data: { liked, likes_count: post.likes_count } });
  } catch (e) {
    res.status(401).json({ success: false, error: 'Token error' });
  }
});

// 评论列表
app.get('/api/posts/:postId/comments', (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const comments = Array.from(db.comments.values())
    .filter(c => c.post_id === req.params.postId && !c.is_deleted)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .slice((page - 1) * limit, page * limit)
    .map(c => {
      const user = db.users.get(c.user_id);
      return {
        id: c._id,
        user: user ? { id: user._id, nickname: user.nickname, avatar: user.avatar } : null,
        content: c.content,
        replies_count: c.replies_count || 0,
        created_at: c.created_at,
        time_ago: getTimeAgo(c.created_at)
      };
    });
  
  res.json({ success: true, data: comments });
});

// 发表评论
app.post('/api/posts/:postId/comments', (req, res) => {
  const auth = req.header('Authorization');
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'No token' });
  
  try {
    const decoded = jwt.verify(auth.replace('Bearer ', ''), 'test-secret');
    const { content, parent_id } = req.body;
    const post = db.posts.get(req.params.postId);
    
    if (!post) return res.status(404).json({ success: false, error: '动态不存在' });
    
    const comment = {
      _id: genId(),
      post_id: req.params.postId,
      user_id: decoded.userId,
      content,
      parent_id: parent_id || null,
      created_at: new Date()
    };
    
    db.comments.set(comment._id, comment);
    post.comments_count = (post.comments_count || 0) + 1;
    db.posts.set(post._id, post);
    
    const user = db.users.get(decoded.userId);
    res.status(201).json({
      success: true,
      data: {
        id: comment._id,
        content: comment.content,
        user: user ? { id: user._id, nickname: user.nickname, avatar: user.avatar } : null,
        created_at: comment.created_at,
        time_ago: '刚刚'
      }
    });
  } catch (e) {
    res.status(401).json({ success: false, error: 'Token error' });
  }
});

// 搜索用户
app.post('/api/users/search', (req, res) => {
  const { keyword } = req.body;
  if (!keyword) return res.status(400).json({ success: false, error: 'keyword 必填' });
  
  const users = Array.from(db.users.values())
    .filter(u => u.nickname.toLowerCase().includes(keyword.toLowerCase()))
    .slice(0, 50)
    .map(u => ({
      id: u._id,
      nickname: u.nickname,
      avatar: u.avatar,
      drink_level: u.drink_level,
      followers_count: db.follows.size ? Array.from(db.follows.values()).filter(f => f.followee_id === u._id).length : 0
    }));
  
  res.json({ success: true, data: users });
});

// 关注/取消关注
app.post('/api/users/:userId/follow', (req, res) => {
  const auth = req.header('Authorization');
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'No token' });
  
  try {
    const decoded = jwt.verify(auth.replace('Bearer ', ''), 'test-secret');
    const targetUserId = req.params.userId;
    
    if (targetUserId === decoded.userId) {
      return res.status(400).json({ success: false, error: '不能关注自己' });
    }
    
    const key = `${decoded.userId}:${targetUserId}`;
    const following = !db.follows.has(key);
    
    if (following) {
      db.follows.set(key, { follower_id: decoded.userId, followee_id: targetUserId, created_at: new Date() });
    } else {
      db.follows.delete(key);
    }
    
    res.json({ success: true, data: { following } });
  } catch (e) {
    res.status(401).json({ success: false, error: 'Token error' });
  }
});

// 图片上传（简化）
app.post('/api/uploads', (req, res) => {
  // 这里简化处理，实际需要 multipart
  res.json({
    success: true,
    data: {
      url: '/uploads/placeholder.jpg',
      thumb_url: '/uploads/placeholder.jpg'
    }
  });
});

// 辅助函数
function getTimeAgo(date) {
  const now = Date.now();
  const diff = Math.floor((now - new Date(date)) / 1000);
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}天前`;
  return new Date(date).toLocaleDateString();
}

// 启动
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Test server running on http://localhost:${PORT}`);
  console.log(`📦 Mode: TEST (in-memory DB)`);
  console.log(`🔧 Ready to accept requests!`);
});
