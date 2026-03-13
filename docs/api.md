# API 文档 - 喝了么小程序

## 基础信息

- **Base URL**: `http://localhost:3000/api` (开发环境)
- **认证方式**: JWT Bearer Token
- **数据格式**: JSON

---

## 认证模块

### 1. 微信登录

**请求**:
```
POST /auth/login
Content-Type: application/json
```

**请求体**:
```json
{
  "code": "wx_login_code",  // wx.login() 获取的code
  "userInfo": {
    "nickName": "用户昵称",
    "avatarUrl": "头像URL",
    "gender": 1,
    "city": "上海",
    "province": "上海",
    "country": "中国"
  }
}
```

**响应**:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "64d8f2a1b2c3d4e5f6a7b8c9",
      "openid": "oAbc123Def456Ghi789Jkl",
      "nickname": "用户昵称",
      "avatar": "https://...",
      "drink_level": "casual"
    }
  }
}
```

**错误响应**:
```json
{
  "success": false,
  "error": "Invalid code",
  "code": 400
}
```

**说明**:
- 后端调用微信 `jscode2session` 接口换取 openid
- 如果用户不存在，自动创建
- 返回 JWT token，后续请求需在 Header 携带: `Authorization: Bearer <token>`

---

## 用户模块

### 2. 获取当前用户信息

**请求**:
```
GET /users/me
Authorization: Bearer <token>
```

**响应**:
```json
{
  "success": true,
  "data": {
    "id": "64d8f2a1b2c3d4e5f6a7b8c9",
    "nickname": "用户昵称",
    "avatar": "https://...",
    "age": 25,
    "drink_level": "casual",
    "bio": "喜欢精酿",
    "followers_count": 10,
    "following_count": 5,
    "posts_count": 20,
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

---

### 3. 更新用户资料

**请求**:
```
PUT /users/profile
Authorization: Bearer <token>
Content-Type: application/json
```

**请求体**:
```json
{
  "nickname": "新昵称",     // 可选
  "avatar": "https://...",  // 可选
  "age": 26,               // 可选
  "drink_level": "expert", // 可选
  "bio": "签名..."         // 可选
}
```

**响应**: 同 GET /users/me

---

### 4. 获取用户详情（他人）

**请求**:
```
GET /users/:userId
Authorization: Bearer <token>
```

**响应**:
```json
{
  "success": true,
  "data": {
    "id": "64d8f2a1b2c3d4e5f6a7b8c9",
    "nickname": "其他用户",
    "avatar": "https://...",
    "drink_level": "master",
    "bio": "酒量测试",
    "followers_count": 100,
    "following_count": 50,
    "posts_count": 200,
    "is_following": false,  // 当前用户是否关注了该用户
    "created_at": "2024-01-10T08:00:00Z"
  }
}
```

---

## 动态模块

### 5. 获取动态列表（时间线）

**请求**:
```
GET /posts
Authorization: Bearer <token>
Query Params:
  - feed_type=following|nearby|all (默认 following)
  - page=1 (默认)
  - limit=20 (默认)
  - lat=31.2304 (可选，附近模式用)
  - lng=121.4737 (可选，附近模式用)
  - max_distance=5000 (米，可选)
```

**响应**:
```json
{
  "success": true,
  "data": [
    {
      "id": "post_id_1",
      "user": {
        "id": "user_id",
        "nickname": "张三",
        "avatar": "https://..."
      },
      "images": [
        "https://.../img1.jpg",
        "https://.../img2.jpg"
      ],
      "content": "今天喝了一杯精酿，好喝！",
      "drink_type": "beer",
      "drink_name": "IPA",
      "location": {
        "name": "某某酒吧",
        "address": "上海市静安区..."
      },
      "likes_count": 10,
      "comments_count": 5,
      "is_liked": false,  // 当前用户是否点赞
      "created_at": "2024-03-11T14:30:00Z",
      "time_ago": "2小时前"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "has_more": true
  }
}
```

---

### 6. 发布动态

**请求**:
```
POST /posts
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data**:
- `content` (string, 必填, 最多500字)
- `images[]` (file, 可选, 最多9张)
- `drink_type` (string, 可选: beer/baijiu/whisky/wine/cocktail/other)
- `drink_name` (string, 可选)
- `place_name` (string, 可选)
- `latitude` (number, 可选)
- `longitude` (number, 可选)
- `visibility` (string, 可选: public/friends/private, 默认 public)

**响应**:
```json
{
  "success": true,
  "data": {
    "post": {
      "id": "new_post_id",
      "content": "...",
      "images": [...],
      "created_at": "2024-03-11T15:00:00Z"
    }
  }
}
```

**错误**:
- 400: 图片超过9张
- 413: 内容过长
- 429: 发布频率限制

---

### 7. 获取动态详情

**请求**:
```
GET /posts/:postId
Authorization: Bearer <token>
```

**响应**: 同列表项，额外包含完整评论列表

---

### 8. 删除动态

**请求**:
```
DELETE /posts/:postId
Authorization: Bearer <token>
```

**响应**:
```json
{
  "success": true,
  "message": "Deleted"
}
```

**权限**: 仅作者本人或管理员

---

## 互动模块

### 9. 点赞 / 取消点赞

**请求**:
```
POST /posts/:postId/like
Authorization: Bearer <token>
```

**响应**:
```json
{
  "success": true,
  "data": {
    "liked": true,  // 当前点赞后状态
    "likes_count": 11
  }
}
```

**说明**:
- 如果已点赞，再次调用会取消点赞（toggle）
- 返回当前操作后的状态

---

### 10. 获取评论列表

**请求**:
```
GET /posts/:postId/comments
Authorization: Bearer <token>
Query:
  - page=1
  - limit=20
```

**响应**:
```json
{
  "success": true,
  "data": [
    {
      "id": "comment_id",
      "user": {
        "id": "user_id",
        "nickname": "评论者",
        "avatar": "https://..."
      },
      "content": "好喝！",
      "replies_count": 2,
      "created_at": "2024-03-11T15:05:00Z"
    }
  ],
  "pagination": { ... }
}
```

---

### 11. 发表评论

**请求**:
```
POST /posts/:postId/comments
Authorization: Bearer <token>
Content-Type: application/json
```

**请求体**:
```json
{
  "content": "评论内容",
  "parent_id": "parent_comment_id"  // 可选，用于回复评论
}
```

**响应**:
```json
{
  "success": true,
  "data": {
    "comment": {
      "id": "new_comment_id",
      "content": "评论内容",
      "user": { ... },
      "created_at": "2024-03-11T15:10:00Z"
    }
  }
}
```

---

### 12. 删除评论

**请求**:
```
DELETE /comments/:commentId
Authorization: Bearer <token>
```

**响应**:
```json
{
  "success": true,
  "message": "Comment deleted"
}
```

**权限**: 仅作者本人或动态作者

---

## 关注模块

### 13. 关注用户

**请求**:
```
POST /users/:userId/follow
Authorization: Bearer <token>
```

**响应**:
```json
{
  "success": true,
  "data": {
    "following": true,
    "followers_count": 11
  }
}
```

**说明**:
-  toggle 操作：已关注则取消
- 不能关注自己

---

### 14. 取消关注

**请求**:
```
DELETE /users/:userId/follow
Authorization: Bearer <token>
```

**响应**: 同关注

---

### 15. 获取粉丝列表

**请求**:
```
GET /users/:userId/followers
Authorization: Bearer <token>
Query:
  - page=1
  - limit=50
```

**响应**:
```json
{
  "success": true,
  "data": [
    {
      "id": "follower_user_id",
      "nickname": "粉丝昵称",
      "avatar": "https://...",
      "is_following": false  // 当前用户是否回关
    }
  ],
  "pagination": { ... }
}
```

---

### 16. 获取关注列表

**请求**:
```
GET /users/:userId/following
Authorization: Bearer <token>
```

**响应**: 结构同粉丝列表

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未认证（token无效或过期） |
| 403 | 无权限（如删除他人动态） |
| 404 | 资源不存在 |
| 409 | 重复操作（如重复关注） |
| 413 | 内容过长 |
| 429 | 请求过于频繁 |
| 500 | 服务器错误 |

---

## 速率限制

- 发布动态：每小时最多10条
- 点赞：无限制（但需防刷）
- 登录：每IP每分钟最多10次
- 评论：每分钟最多20条

---

## 内容安全

所有发布的内容（text + images）会经过微信 content security API 检测：
- 如果检测不合规，返回 400，错误信息："Content contains sensitive words"
- 后端需先调用微信 API，通过后再入库

---

## 文件上传

### 上传图片

**请求**:
```
POST /uploads
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form**:
- `file`: 图片文件（jpg/png/jpeg）
- 可选 `post_id`: 关联动态ID

**响应**:
```json
{
  "success": true,
  "data": {
    "url": "https://your-cdn.com/uploads/abc123.jpg",
    "thumb_url": "https://.../thumb_abc123.jpg"
  }
}
```

**注意**:
- 开发阶段：图片存到本地 `uploads/` 目录
- 生产环境：需替换为腾讯云 COS

---

## 时间格式

所有时间字段使用 ISO 8601:
```
"2024-03-11T15:00:00Z"
```

小程序端建议使用 Moment.js 或wx API转换为相对时间:
- "5分钟前"
- "今天 14:30"
- "3月10日"

---

## WebSocket（未来扩展）

MVP 暂不使用 WebSocket。互动通过轮询或刷新实现。

后续如需实时通知（点赞/评论提醒），可加:
```
ws://localhost:3000/ws?token=<token>
```

---

**开发中**: 以上 API 可能会根据实际需求微调。
