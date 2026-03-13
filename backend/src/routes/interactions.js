const express = require('express');
const { body, validationResult } = require('express-validator');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const Follow = require('../models/Follow');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// ============ 点赞相关 ============

// 点赞 / 取消点赞
router.post('/posts/:postId/like', authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId);
    if (!post || post.is_deleted) {
      return res.status(404).json({ success: false, error: '动态不存在' });
    }

    // 检查是否已点赞
    const existingLike = await Like.findOne({ post_id: postId, user_id: req.user._id });

    if (existingLike) {
      // 取消点赞
      await Like.findByIdAndDelete(existingLike._id);
      post.likes_count = Math.max(0, post.likes_count - 1);
      await post.save();

      res.json({ success: true, data: { liked: false, likes_count: post.likes_count } });
    } else {
      // 点赞
      const like = new Like({
        post_id: postId,
        user_id: req.user._id
      });
      await like.save();

      post.likes_count += 1;
      await post.save();

      res.json({ success: true, data: { liked: true, likes_count: post.likes_count } });
    }
  } catch (err) {
    console.error('Like error:', err);
    res.status(500).json({ success: false, error: '操作失败' });
  }
});

// ============ 评论相关 ============

// 获取评论列表
router.get('/posts/:postId/comments', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const comments = await Comment.find({
      post_id: req.params.postId,
      is_deleted: false,
      parent_id: null // 只获取顶级评论
    })
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ created_at: 1 })
    .populate('user_id', 'nickname avatar');

    const commentsData = comments.map(c => ({
      id: c._id,
      user: {
        id: c.user_id._id,
        nickname: c.user_id.nickname,
        avatar: c.user_id.avatar
      },
      content: c.content,
      replies_count: c.replies_count,
      created_at: c.created_at,
      time_ago: getTimeAgo(c.created_at)
    }));

    res.json({
      success: true,
      data: commentsData,
      pagination: { page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (err) {
    console.error('Get comments error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 发表评论
router.post('/posts/:postId/comments', authMiddleware, [
  body('content').isString().isLength({ min: 1, max: 200 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { content, parent_id } = req.body;
    const post = await Post.findById(req.params.postId);

    if (!post || post.is_deleted) {
      return res.status(404).json({ success: false, error: '动态不存在' });
    }

    const comment = new Comment({
      post_id: req.params.postId,
      user_id: req.user._id,
      content,
      parent_id: parent_id || null
    });

    await comment.save();

    // 如果是回复，更新父评论的 replies_count
    if (parent_id) {
      await Comment.findByIdAndUpdate(parent_id, { $inc: { replies_count: 1 } });
    }

    // 更新动态的 comments_count
    post.comments_count += 1;
    await post.save();

    res.status(201).json({
      success: true,
      data: {
        id: comment._id,
        content: comment.content,
        user: {
          id: req.user._id,
          nickname: req.user.nickname,
          avatar: req.user.avatar
        },
        created_at: comment.created_at,
        time_ago: '刚刚'
      }
    });
  } catch (err) {
    console.error('Create comment error:', err);
    res.status(500).json({ success: false, error: '评论失败' });
  }
});

// 删除评论
router.delete('/comments/:commentId', authMiddleware, async (req, res) => {
  try {
    const comment = await Comment.findOne({
      _id: req.params.commentId,
      user_id: req.user._id
    });

    if (!comment) {
      return res.status(404).json({ success: false, error: '评论不存在或无权限' });
    }

    // 软删除
    comment.is_deleted = true;
    await comment.save();

    // 更新动态的 comments_count
    await Post.findByIdAndUpdate(comment.post_id, { $inc: { comments_count: -1 } });

    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ success: false, error: '删除失败' });
  }
});

// ============ 关注相关 ============

// 关注 / 取消关注
router.post('/users/:userId/follow', authMiddleware, async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    if (targetUserId === req.user._id.toString()) {
      return res.status(400).json({ success: false, error: '不能关注自己' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ success: false, error: '用户不存在' });
    }

    const existingFollow = await Follow.findOne({
      follower_id: req.user._id,
      followee_id: targetUserId
    });

    if (existingFollow) {
      // 取消关注
      await Follow.findByIdAndDelete(existingFollow._id);
      await User.findByIdAndUpdate(req.user._id, { $inc: { following_count: -1 } });
      await User.findByIdAndUpdate(targetUserId, { $inc: { followers_count: -1 } });

      res.json({ success: true, data: { following: false } });
    } else {
      // 关注
      const follow = new Follow({
        follower_id: req.user._id,
        followee_id: targetUserId
      });
      await follow.save();

      await User.findByIdAndUpdate(req.user._id, { $inc: { following_count: 1 } });
      await User.findByIdAndUpdate(targetUserId, { $inc: { followers_count: 1 } });

      res.json({ success: true, data: { following: true } });
    }
  } catch (err) {
    console.error('Follow error:', err);
    res.status(500).json({ success: false, error: '操作失败' });
  }
});

// 取消关注
router.delete('/users/:userId/follow', authMiddleware, async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const follow = await Follow.findOne({
      follower_id: req.user._id,
      followee_id: targetUserId
    });

    if (!follow) {
      return res.status(404).json({ success: false, error: '未关注该用户' });
    }

    await Follow.findByIdAndDelete(follow._id);
    await User.findByIdAndUpdate(req.user._id, { $inc: { following_count: -1 } });
    await User.findByIdAndUpdate(targetUserId, { $inc: { followers_count: -1 } });

    res.json({ success: true, data: { following: false } });
  } catch (err) {
    console.error('Unfollow error:', err);
    res.status(500).json({ success: false, error: '操作失败' });
  }
});

// ============ 辅助函数 ============

function getTimeAgo(date) {
  const now = Date.now();
  const diff = Math.floor((now - new Date(date)) / 1000);

  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}天前`;

  return new Date(date).toLocaleDateString();
}

module.exports = router;
