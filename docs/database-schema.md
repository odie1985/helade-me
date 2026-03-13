# 数据库设计 - 喝了么小程序

## 技术选型
- **数据库**: MongoDB
- **ORM**: Mongoose
- **连接**: Node.js + express

---

## 数据模型

### 1. User（用户）

```javascript
const userSchema = new mongoose.Schema({
  openid: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  unionid: {
    type: String,
    index: true
  },
  nickname: {
    type: String,
    required: true,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  gender: {
    type: Number, // 0: unknown, 1: male, 2: female
    default: 0
  },
  age: {
    type: Number,
    min: 0,
    max: 120
  },
  drink_level: {
    type: String,
    enum: ['beginner', 'casual', 'regular', 'expert', 'master'],
    default: 'casual'
  },
  bio: {
    type: String,
    maxlength: 200
  },
  followers_count: {
    type: Number,
    default: 0
  },
  following_count: {
    type: Number,
    default: 0
  },
  posts_count: {
    type: Number,
    default: 0
  },
  is_active: {
    type: Boolean,
    default: true
  },
  last_login_at: {
    type: Date
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// 索引
userSchema.index({ nickname: 1 });
userSchema.index({ created_at: -1 });
```

---

### 2. Post（动态）

```javascript
const postSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  images: [{
    url: String,
    thumb_url: String,  // 缩略图
    width: Number,
    height: Number,
    size: Number
  }],
  content: {
    type: String,
    required: true,
    maxlength: 500
  },
  location: {
    type: {
      type: String, // Point
      enum: ['Point']
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      index: '2dsphere'  // 地理位置索引
    }
  },
  place_name: String,  // 地点名称（酒吧/餐厅）
  place_address: String,
  drink_type: {
    type: String,
    enum: ['beer', 'baijiu', 'whisky', 'wine', 'cocktail', 'other'],
    default: 'other'
  },
  drink_name: String,  // 具体酒名（如"茅台"、"青岛纯生"）
  price: Number,  // 消费金额（可选）
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  visibility: {
    type: String,
    enum: ['public', 'friends', 'private'],
    default: 'public'
  },
  likes_count: {
    type: Number,
    default: 0
  },
  comments_count: {
    type: Number,
    default: 0
  },
  is_deleted: {
    type: Boolean,
    default: false
  },
  created_at: {
    type: Date,
    default: Date.now,
    index: true
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// 复合索引
postSchema.index({ user_id: 1, created_at: -1 });
postSchema.index({ is_deleted: 1, created_at: -1 });
```

---

### 3. Comment（评论）

```javascript
const commentSchema = new mongoose.Schema({
  post_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true,
    index: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 200
  },
  parent_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    index: true
  },
  replies_count: {
    type: Number,
    default: 0
  },
  is_deleted: {
    type: Boolean,
    default: false
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// 索引
commentSchema.index({ post_id: 1, created_at: 1 });
commentSchema.index({ user_id: 1, created_at: -1 });
```

---

### 4. Like（点赞）

```javascript
const likeSchema = new mongoose.Schema({
  post_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// 复合唯一索引：一个用户只能点赞一次
likeSchema.index({ post_id: 1, user_id: 1 }, { unique: true });
likeSchema.index({ user_id: 1, created_at: -1 });
```

---

### 5. Follow（关注关系）

```javascript
const followSchema = new mongoose.Schema({
  follower_id: {  // 关注者
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  followee_id: {  // 被关注者
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// 复合唯一索引：不能重复关注
followSchema.index({ follower_id: 1, followee_id: 1 }, { unique: true });
followSchema.index({ followee_id: 1, created_at: -1 });
```

---

## 聚合查询示例

### 1. 获取用户的粉丝数（更新 followers_count）
```javascript
// 在 User 模型中
userSchema.pre('save', function(next) {
  // 或者使用聚合定期更新
});

// 或通过 Mongoose 中间件自动更新计数器
```

### 2. 获取动态详情（包含作者信息）
```javascript
Post.aggregate([
  { $match: { _id: postId, is_deleted: false } },
  {
    $lookup: {
      from: 'users',
      localField: 'user_id',
      foreignField: '_id',
      as: 'author'
    }
  },
  { $unwind: '$author' },
  {
    $lookup: {
      from: 'likes',
      let: { post_id: '$_id' },
      pipeline: [
        { $match: { $expr: { $eq: ['$post_id', '$$post_id'] } } },
        { $limit: 10 }
      ],
      as: 'recent_likes'
    }
  }
]);
```

### 3. 获取关注的人的最新动态
```javascript
// API: GET /api/posts?feed=true
// 参数：userId, page, limit
const followingIds = await Follow.find({ follower_id: userId })
  .distinct('followee_id');

const posts = await Post.find({
  user_id: { $in: followingIds },
  is_deleted: false
})
.sort({ created_at: -1 })
.skip(page * limit)
.limit(limit)
.populate('user_id', 'nickname avatar');
```

### 4. 获取附近的人动态（按距离排序）
```javascript
// API: GET /api/posts?near=116.397128,39.916527&maxDistance=5000
const posts = await Post.find({
  'location.type': 'Point',
  'location': {
    $near: {
      $geometry: {
        type: 'Point',
        coordinates: [longitude, latitude]
      },
      $maxDistance: maxDistance || 10000 // 米
    }
  },
  is_deleted: false
})
.limit(limit);
```

---

## 数据迁移脚本

### 创建索引（一次性）
```javascript
// scripts/create-indexes.js
const mongoose = require('mongoose');
require('../backend/src/models/User');
require('../backend/src/models/Post');
require('../backend/src/models/Comment');
require('../backend/src/models/Like');
require('../backend/src/models/Follow');

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Creating indexes...');
    return mongoose.connection.db.command({
      createIndexes: 'users',
      indexes: [
        { key: { openid: 1 }, name: 'openid_index' },
        { key: { nickname: 1 }, name: 'nickname_index' }
      ]
    });
  })
  .then(() => {
    console.log('Indexes created successfully');
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
```

运行：
```bash
node scripts/create-indexes.js
```

---

## 环境变量 (.env)

```bash
# MongoDB
MONGODB_URI=mongodb://localhost:27017/helade_me
# 或云数据库: mongodb+srv://user:pass@cluster.mongodb.net/helade_me

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRE_DAYS=7

# 微信小程序
WECHAT_APPID=your-appid
WECHAT_SECRET=your-secret

# 服务器
PORT=3000
NODE_ENV=development

# 文件上传
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760  # 10MB

# 腾讯云 COS (生产环境)
COS_SECRET_ID=your-secret-id
COS_SECRET_KEY=your-secret-key
COS_BUCKET=your-bucket-1250000000
COS_REGION=ap-guangzhou
```

---

## 注意事项

1. **地理位置**: MongoDB 需开启地理查询支持（默认支持）
2. **索引策略**:
   - `is_deleted` 字段必须加索引，避免软删除数据干扰
   - `created_at` 降序索引用于时间线
   - 复合索引根据 API 查询模式设计
3. **数据增长**:
   - 预计 MVP 1000用户，10万条动态
   - 需定期归档旧数据（6个月前）
4. **备份策略**:
   - 每日自动备份到云存储
   - 保留30天快照

---

## 后续扩展（非MVP）

- [ ] 消息表（私信）
- [ ] 活动表（约酒活动）
- [ ] 酒类数据库（Drink 模型）
- [ ] 地点数据库（Place 模型）
- [ ] 用户行为日志（Analytics）
- [ ] 举报记录（Report）
