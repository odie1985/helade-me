# 喝了么 - 小程序快速启动指南

## 项目状态

✅ **后端**：完整的 Node.js + Express + MongoDB API
✅ **前端**：微信小程序完整骨架（6个页面）
✅ **数据库**：MongoDB Schema 已设计

---

## 立即启动（开发环境）

### 1. 启动后端

```bash
cd /Users/cooper/.openclaw/workspace/vibe-agent/helade-me/backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env，至少修改：
# - MONGODB_URI=mongodb://localhost:27017/helade_me
# - JWT_SECRET=your-random-secret
# - WECHAT_APPID=  # 开发阶段可留空，使用 mock 登录

# 启动服务
npm start
# 或使用 nodemon 自动重启
npm run dev
```

服务启动在 `http://localhost:3000`

---

### 2. 启动小程序（微信开发者工具）

1. 打开 **微信开发者工具**
2. 选择 **"导入项目"**
3. 项目目录：`/Users/cooper/.openclaw/workspace/vibe-agent/helade-me/miniprogram`
4. AppID：选择 **"测试号"**（无需注册）
5. 项目名称：喝了么
6. 点击"导入"

---

### 3. 测试登录（开发模式）

1. 在模拟器中打开小程序
2. 点击"微信一键登录"
3. 会弹出授权，点击允许
4. **注意**：开发阶段如果微信配置缺失，会自动进入 **Mock 登录模式**，无需真实微信 code

登录成功后自动跳转到首页，可以看到空列表（因为没有动态）

---

### 4. 发布第一条动态

1. 点击底部 **"发布"** Tab
2. 添加图片（点击 + 号，选择相册或拍照）
3. 输入文字内容（如"今天喝了一杯精酿，好喝！"）
4. 选择喝酒类型（如"啤酒"）
5. 点击 **"发布动态"**

发布成功后自动跳转回首页，可以看到刚发布的动态！

---

## API 测试（Postman/curl）

### 登录（Mock 模式）
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"code":"test123","userInfo":{"nickName":"测试用户","avatarUrl":"https://example.com/avatar.jpg"}}'
```

返回：
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": "...", "nickname": "测试用户", ... }
  }
}
```

### 获取当前用户
```bash
curl http://localhost:3000/api/users/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 发布动态
```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"今天喝了一杯精酿！","drink_type":"beer"}'
```

---

## 后续开发

### Week 2 目标
- [ ] 实现图片上传到腾讯云 COS
- [ ] 完善时间线附近功能（地理查询）
- [ ] 集成微信内容安全 API
- [ ] 关注/粉丝系统前端界面优化

### Week 3 目标
- [ ] 内部测试（邀请 10 位用户）
- [ ] Bug 修复
- [ ] 性能优化（图片懒加载、分页）

### Week 4 目标
- [ ] 小程序提审准备（注册企业主体）
- [ ] 后端生产环境部署
- [ ] 正式 AppID 替换

---

## 技术栈

| 组件 | 技术 |
|------|------|
| 小程序前端 | 原生小程序框架 |
| 后端 | Node.js + Express |
| 数据库 | MongoDB |
| 图片存储 | 本地（开发）→ 腾讯云 COS（生产） |
| 认证 | JWT + 微信登录 |

---

## 项目结构

```
helade-me/
├── miniprogram/          # 小程序前端
│   ├── app.js
│   ├── app.json
│   ├── pages/
│   │   ├── login/       # 登录页
│   │   ├── index/       # 首页（时间线）
│   │   ├── publish/     # 发布页
│   │   ├── profile/     # 个人中心
│   │   ├── post-detail/ # 动态详情
│   │   └── search/      # 搜索用户
│   └── utils/
│       └── api.js       # API 封装
├── backend/              # 后端
│   ├── src/
│   │   ├── routes/       # 路由
│   │   ├── models/       # 数据模型
│   │   ├── middleware/   # 中间件
│   │   └── services/     # 业务逻辑
│   ├── package.json
│   └── .env.example
└── docs/                 # 文档
    ├── api.md
    ├── database-schema.md
    └── deployment.md
```

---

## 常见问题

### Q: 微信登录报错 "code2session failed"
A: 开发阶段无需真实微信配置，会自动使用 mock 模式。如需真实登录，配置 `.env` 中的 `WECHAT_APPID` 和 `WECHAT_SECRET`。

### Q: 图片上传失败
A: 确保 `backend/uploads/` 目录存在且有写权限。开发阶段图片存储在本地，不依赖 COS。

### Q: 小程序 request 域名未配置
A: 在微信开发者工具中，打开 **"设置"** → 勾选 **"不校验合法域名"**。

### Q: 附近功能不显示
A: 需要在真机上测试（模拟器无法获取真实位置），且需用户授权定位。

---

## 下一步

1. **添加图标资源**：`miniprogram/assets/icons/` 下添加 tabBar 图标（PNG 格式，81x81px）
2. **完善 Mock 数据**：在数据库中预置一些测试动态
3. **注册小程序**：准备企业主体，提交审核

---

祝开发顺利！🍻

**项目文档**：
- API 文档：`docs/api.md`
- 数据库设计：`docs/database-schema.md`
- 4周开发计划：`MVP计划.md`
