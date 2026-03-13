const mongoose = require('mongoose');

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
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// 复合唯一索引：一个用户只能点赞一次
likeSchema.index({ post_id: 1, user_id: 1 }, { unique: true });
likeSchema.index({ user_id: 1, created_at: -1 });

module.exports = mongoose.model('Like', likeSchema);
