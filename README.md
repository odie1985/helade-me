# 喝了么 - 微信小程序项目

**项目定位**: 喝酒人的社交圈  
**技术栈**: 微信小程序原生 + Node.js + Express + MongoDB  
**开发周期**: 4周 MVP  
**工作区**: `/Users/cooper/.openclaw/workspace/vibe-agent/helade-me/`

---

## 📁 项目结构

```
helade-me/
├── miniprogram/              # 微信小程序前端
│   ├── app.js               # 入口文件
│   ├── app.json             # 全局配置
│   ├── app.wxss             # 全局样式
│   ├── project.config.json  # 项目配置
│   ├── pages/               # 页面目录
│   │   ├── index/           # 首页（时间线）
│   │   ├── publish/         # 发布动态
│   │   ├── profile/         # 个人中心
│   │   ├── login/           # 登录页
│   │   ├── post-detail/     # 动态详情
│   │   └── search/          # 搜索用户
│   ├── components/          # 组件
│   │   ├── post-card/       # 动态卡片
│   │   ├── comment-list/    # 评论列表
│   │   └── avatar/          # 头像组件
│   ├── utils/               # 工具函数
│   │   ├── api.js           # API封装
│   │   ├── auth.js          # 登录逻辑
│   │   └── upload.js        # 图片上传
│   └── assets/              # 静态资源
│       └── icons/
├── backend/                 # Node.js 后端
│   ├── src/
│   │   ├── index.js         # 入口
│   │   ├── routes/          # 路由
│   │   │   ├── auth.js      # 认证
│   │   │   ├── posts.js     # 动态
│   │   │   ├── users.js     # 用户
│   │   │   └── interactions.js  # 互动
│   │   ├── middleware/      # 中间件
│   │   │   ├── auth.js      # JWT验证
│   │   │   └── upload.js    # 上传处理
│   │   ├── models/          # 数据模型
│   │   │   ├── User.js
│   │   │   ├── Post.js
│   │   │   ├── Comment.js
│   │   │   └── Like.js
│   │   ├── services/        # 业务逻辑
│   │   │   └── wechat.js    # 微信API
│   │   └── config/          # 配置
│   │       └── database.js
│   ├── uploads/             # 临时上传目录
│   ├── .env                 # 环境变量
│   ├── package.json
│   └── Dockerfile
├── docs/                   # 文档
│   ├── api.md             # API文档
│   ├── database-schema.md # 数据库设计
│   └── deployment.md      # 部署指南
├── README.md               # 项目总览
├── MVP计划.md              # 4周详细计划
└── .gitignore

```

---

## 🚀 快速开始

### 后端启动
```bash
cd backend
npm install
cp .env.example .env
# 编辑 .env，配置 MongoDB URL、JWT Secret
npm start
# 服务运行在 http://localhost:3000
```

### 小程序开发
1. 打开**微信开发者工具**
2. 导入项目，选择 `miniprogram/` 目录
3. AppID 选择 **"测试号"**
4. 开始开发！

---

## 📋 开发阶段

| 周次 | 前端重点 | 后端重点 | 状态 |
|------|----------|----------|------|
| Week 1 | 页面骨架、登录页 | 用户认证API | 📝 规划中 |
| Week 2 | 发布动态、图片上传 | 动态CRUD、图片存储 | 📝 规划中 |
| Week 3 | 时间线、点赞评论 | 互动API、关注系统 | 📝 规划中 |
| Week 4 | 测试修复、提审准备 | 部署上线 | 📝 规划中 |

---

## 🔑 核心API

```
POST   /api/auth/login         # 微信登录
GET    /api/users/me          # 我的信息
PUT    /api/users/profile     # 更新资料
GET    /api/posts             # 获取动态列表
POST   /api/posts             # 发布动态
POST   /api/posts/:id/like    # 点赞
POST   /api/posts/:id/comments # 评论
POST   /api/users/:id/follow  # 关注
```

---

## 📝 MVP功能清单

- [x] 项目骨架创建
- [ ] 用户微信登录
- [ ] 发布喝酒动态（图片+文字）
- [ ] 时间线浏览（关注+附近）
- [ ] 点赞评论互动
- [ ] 用户关注系统
- [ ] 搜索附近的人
- [ ] 内容安全审核
- [ ] 小程序提审上线

---

## 🎯 下一步

1. **设计数据库 Schema**（backend/src/models/）
2. **实现后端基础框架**（Express + MongoDB连接）
3. **创建小程序页面骨架**（pages/ 下各页面 .wxml/.wxss/.js）
4. **接入 mock 登录**（开发阶段跳过真实微信登录）

---

**状态**: 项目初始化完成，等待开发启动 🏗️
