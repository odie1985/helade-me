const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  openid: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  unionid: {
    type: String,
    index: true
  },
  nickname: {
    type: String,
    required: true,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  gender: {
    type: Number,
    default: 0 // 0: unknown, 1: male, 2: female
  },
  age: {
    type: Number,
    min: 0,
    max: 120
  },
  drink_level: {
    type: String,
    enum: ['beginner', 'casual', 'regular', 'expert', 'master'],
    default: 'casual'
  },
  bio: {
    type: String,
    maxlength: 200
  },
  followers_count: {
    type: Number,
    default: 0
  },
  following_count: {
    type: Number,
    default: 0
  },
  posts_count: {
    type: Number,
    default: 0
  },
  is_active: {
    type: Boolean,
    default: true
  },
  last_login_at: {
    type: Date
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// 索引
userSchema.index({ nickname: 1 });
userSchema.index({ created_at: -1 });

module.exports = mongoose.model('User', userSchema);
