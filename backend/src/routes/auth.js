const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const wechatService = require('../services/wechat');

const router = express.Router();

// 生成 JWT Token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: `${process.env.JWT_EXPIRE_DAYS || 7}d` }
  );
};

// 微信登录
router.post('/login', [
  body('code').notEmpty().withMessage('code 必填'),
  body('userInfo.nickName').optional().isString(),
  body('userInfo.avatarUrl').optional().isURL()
], async (req, res) => {
  try {
    // 验证输入
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { code, userInfo } = req.body;

    // 1. 使用 code 换取 openid
    let openid;
    try {
      const session = await wechatService.code2Session(code);
      openid = session.openid;
    } catch (err) {
      return res.status(400).json({ success: false, error: '微信登录失败' });
    }

    // 2. 查找或创建用户
    let user = await User.findOne({ openid });
    const isNewUser = !user;

    if (isNewUser) {
      user = new User({
        openid,
        unionid: userInfo?.unionid || null,
        nickname: userInfo?.nickName || '微信用户',
        avatar: userInfo?.avatarUrl || '',
        gender: userInfo?.gender || 0
      });
      await user.save();
    } else {
      // 更新最后登录时间
      user.last_login_at = Date.now();
      // 可选：更新昵称和头像（如果用户修改了）
      if (userInfo) {
        user.nickname = userInfo.nickName || user.nickname;
        user.avatar = userInfo.avatarUrl || user.avatar;
      }
      await user.save();
    }

    // 3. 生成 JWT token
    const token = generateToken(user._id);

    // 4. 返回用户信息和 token
    res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user._id,
          openid: user.openid,
          nickname: user.nickname,
          avatar: user.avatar,
          gender: user.gender,
          age: user.age,
          drink_level: user.drink_level,
          bio: user.bio,
          followers_count: user.followers_count,
          following_count: user.following_count,
          posts_count: user.posts_count,
          created_at: user.created_at
        }
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

module.exports = router;
