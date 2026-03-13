const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// 获取当前用户信息
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, error: '用户不存在' });
    }

    res.json({
      success: true,
      data: {
        id: user._id,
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
    });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 更新用户资料
router.put('/profile', authMiddleware, [
  body('nickname').optional().isString().trim().isLength({ max: 50 }),
  body('bio').optional().isString().isLength({ max: 200 }),
  body('age').optional().isInt({ min: 0, max: 120 }),
  body('drink_level').optional().isIn(['beginner', 'casual', 'regular', 'expert', 'master'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { nickname, bio, age, drink_level } = req.body;
    const updateFields = { updated_at: Date.now() };

    if (nickname !== undefined) updateFields.nickname = nickname;
    if (bio !== undefined) updateFields.bio = bio;
    if (age !== undefined) updateFields.age = age;
    if (drink_level !== undefined) updateFields.drink_level = drink_level;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateFields,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: {
        id: user._id,
        nickname: user.nickname,
        avatar: user.avatar,
        age: user.age,
        drink_level: user.drink_level,
        bio: user.bio,
        followers_count: user.followers_count,
        following_count: user.following_count,
        posts_count: user.posts_count
      }
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 获取其他用户详情
router.get('/:userId', authMiddleware, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) {
      return res.status(404).json({ success: false, error: '用户不存在' });
    }

    // 检查是否已关注
    const Follow = require('../models/Follow');
    const isFollowing = await Follow.findOne({
      follower_id: req.user._id,
      followee_id: targetUser._id
    }) !== null;

    res.json({
      success: true,
      data: {
        id: targetUser._id,
        nickname: targetUser.nickname,
        avatar: targetUser.avatar,
        drink_level: targetUser.drink_level,
        bio: targetUser.bio,
        followers_count: targetUser.followers_count,
        following_count: targetUser.following_count,
        posts_count: targetUser.posts_count,
        is_following: isFollowing,
        created_at: targetUser.created_at
      }
    });
  } catch (err) {
    console.error('Get user by id error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 获取粉丝列表
router.get('/:userId/followers', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const Follow = require('../models/Follow');

    // 获取关注了该用户的所有 follower
    const follows = await Follow.find({ followee_id: req.params.userId })
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ created_at: -1 })
      .populate('follower_id', 'nickname avatar drink_level');

    const followers = follows.map(f => ({
      id: f.follower_id._id,
      nickname: f.follower_id.nickname,
      avatar: f.follower_id.avatar,
      drink_level: f.follower_id.drink_level
    }));

    res.json({
      success: true,
      data: followers,
      pagination: { page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (err) {
    console.error('Get followers error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 获取关注列表
router.get('/:userId/following', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const Follow = require('../models/Follow');

    // 获取该用户关注的所有 followee
    const follows = await Follow.find({ follower_id: req.params.userId })
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ created_at: -1 })
      .populate('followee_id', 'nickname avatar drink_level');

    const following = follows.map(f => ({
      id: f.followee_id._id,
      nickname: f.followee_id.nickname,
      avatar: f.followee_id.avatar,
      drink_level: f.followee_id.drink_level
    }));

    res.json({
      success: true,
      data: following,
      pagination: { page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (err) {
    console.error('Get following error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 搜索用户（昵称模糊匹配）
router.post('/search', async (req, res) => {
  try {
    const { keyword } = req.body;
    if (!keyword || keyword.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'keyword 必填' });
    }

    const users = await User.find({
      nickname: { $regex: keyword.trim(), $options: 'i' } // 忽略大小写
    })
    .select('_id nickname avatar drink_level followers_count created_at')
    .limit(50)
    .exec();

    res.json({
      success: true,
      data: users.map(u => ({
        id: u._id,
        nickname: u.nickname,
        avatar: u.avatar,
        drink_level: u.drink_level,
        followers_count: u.followers_count
      }))
    });
  } catch (err) {
    console.error('Search users error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

module.exports = router;
