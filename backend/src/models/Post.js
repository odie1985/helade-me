const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  images: [{
    url: { type: String, required: true },
    thumb_url: String,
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
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      index: '2dsphere'
    }
  },
  place_name: String,
  place_address: String,
  // 喝酒场景（家庭聚餐、朋友聚会等）
  drink_scene: {
    type: String,
    enum: ['family', 'friends', 'business', 'alone', 'bar', 'outdoor', 'birthday', 'festival'],
    default: 'other'
  },
  // 喝酒状态（微醺、大醉等）
  drink_state: {
    type: String,
    enum: ['slightly', 'half_drunk', 'very_drunk', 'dead_drunk', 'just_right', 'blackout', 'tipsy', 'sober'],
    default: 'slightly'
  },
  // 保留 drink_name 作为可选的补充描述（如具体的酒名）
  drink_name: String,
  price: Number,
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
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// 复合索引
postSchema.index({ user_id: 1, created_at: -1 });
postSchema.index({ is_deleted: 1, created_at: -1 });

module.exports = mongoose.model('Post', postSchema);
