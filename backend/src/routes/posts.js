const express = require('express');
const { body, validationResult } = require('express-validator');
const Post = require('../models/Post');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// 获取动态列表（支持关注和附近）
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { feed_type = 'following', page = 1, limit = 20, lat, lng, max_distance = 5000 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let query = { is_deleted: false };
    let sortOptions = { created_at: -1 };

    // 根据 feed_type 构建查询
    if (feed_type === 'following' && req.user) {
      // 获取当前用户关注的人
      const Follow = require('../models/Follow');
      const follows = await Follow.find({ follower_id: req.user._id });
      const followingIds = follows.map(f => f.followee_id);
      if (followingIds.length > 0) {
        query.user_id = { $in: followingIds };
      } else {
        // 如果没关注任何人，返回空列表
        query.user_id = null; // 无结果
      }
    } else if (feed_type === 'nearby' && lat && lng) {
      // 附近的人（地理查询）
      const [longitude, latitude] = [parseFloat(lng), parseFloat(lat)];
      query.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: parseInt(max_distance)
        }
      };
    }
    // feed_type === 'all' 不做额外过滤

    const posts = await Post.find(query)
      .populate('user_id', 'nickname avatar drink_level')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    // 序列化响应
    const postsData = posts.map(post => ({
      id: post._id,
      user: {
        id: post.user_id._id,
        nickname: post.user_id.nickname,
        avatar: post.user_id.avatar,
        drink_level: post.user_id.drink_level
      },
      images: post.images.map(img => ({
        url: img.url,
        thumb_url: img.thumb_url || img.url
      })),
      content: post.content,
      // 返回场景和状态字段（小程序期望 drink_type 为场景，drink_name 为状态）
      drink_type: post.drink_scene,
      drink_name: post.drink_state,
      location: post.place_name ? {
        name: post.place_name,
        address: post.place_address
      } : null,
      likes_count: post.likes_count,
      comments_count: post.comments_count,
      is_liked: false, // TODO: 检查当前用户是否点赞
      created_at: post.created_at,
      time_ago: getTimeAgo(post.created_at)
    }));

    res.json({
      success: true,
      data: postsData,
      pagination: { page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (err) {
    console.error('Get posts error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 发布动态
router.post('/', authMiddleware, [
  body('content').isString().isLength({ min: 1, max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { content, drink_type = 'other', drink_name, place_name, place_address, latitude, longitude, visibility = 'public' } = req.body;

    // 处理图片（如果有）
    const images = [];
    if (req.body.images && Array.isArray(req.body.images)) {
      images.push(...req.body.images.map(img => ({
        url: img,
        thumb_url: img
      })));
    }

    // 构建地理位置（如果提供了坐标）
    let location = null;
    if (latitude && longitude) {
      location = {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      };
    }

    const post = new Post({
      user_id: req.user._id,
      content,
      images,
      location,
      place_name,
      place_address,
      // 小程序传过来的 drink_type 其实是场景，drink_name 是状态
      drink_scene: drink_type,
      drink_state: drink_name || 'slightly',
      // 保存原始的 drink_name 字段（可选，用于具体酒名）
      drink_name: req.body.drink_name || null,
      visibility,
      likes_count: 0,
      comments_count: 0
    });

    await post.save();

    // 更新用户的 posts_count
    await User.findByIdAndUpdate(req.user._id, { $inc: { posts_count: 1 } });

    res.status(201).json({
      success: true,
      data: {
        id: post._id,
        content: post.content,
        images: post.images,
        created_at: post.created_at
      }
    });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ success: false, error: '发布失败' });
  }
});

// 获取动态详情
router.get('/:postId', authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
      .populate('user_id', 'nickname avatar drink_level');

    if (!post || post.is_deleted) {
      return res.status(404).json({ success: false, error: '动态不存在' });
    }

    res.json({
      success: true,
      data: {
        id: post._id,
        user: {
          id: post.user_id._id,
          nickname: post.user_id.nickname,
          avatar: post.user_id.avatar
        },
        images: post.images,
        content: post.content,
        drink_type: post.drink_type,
        drink_name: post.drink_name,
        location: post.place_name ? { name: post.place_name, address: post.place_address } : null,
        likes_count: post.likes_count,
        comments_count: post.comments_count,
        created_at: post.created_at,
        time_ago: getTimeAgo(post.created_at)
      }
    });
  } catch (err) {
    console.error('Get post error:', err);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 删除动态
router.delete('/:postId', authMiddleware, async (req, res) => {
  try {
    const post = await Post.findOne({
      _id: req.params.postId,
      user_id: req.user._id,
      is_deleted: false
    });

    if (!post) {
      return res.status(404).json({ success: false, error: '动态不存在或无权限' });
    }

    // 软删除
    post.is_deleted = true;
    await post.save();

    // 更新用户的 posts_count
    await User.findByIdAndUpdate(req.user._id, { $inc: { posts_count: -1 } });

    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({ success: false, error: '删除失败' });
  }
});

// 辅助函数：相对时间
function getTimeAgo(date) {
  const now = Date.now();
  const diff = Math.floor((now - new Date(date)) / 1000); // 秒

  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}天前`;
  
  return new Date(date).toLocaleDateString();
}

module.exports = router;
