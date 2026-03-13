const mongoose = require('mongoose');

const followSchema = new mongoose.Schema({
  follower_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  followee_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// 复合唯一索引：不能重复关注
followSchema.index({ follower_id: 1, followee_id: 1 }, { unique: true });
followSchema.index({ followee_id: 1, created_at: -1 });

module.exports = mongoose.model('Follow', followSchema);
