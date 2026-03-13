// src/mock-db.js - 开发模式内存数据库
const { v4: uuidv4 } = require('uuid');

// 简单的内存存储
class MockDB {
  constructor() {
    this.users = new Map();
    this.posts = new Map();
    this.comments = new Map();
    this.likes = new Map();
    this.follows = new Map();
  }

  // User
  async createUser(user) {
    const id = uuidv4();
    const userDoc = { ...user, _id: id, created_at: new Date(), updated_at: new Date() };
    this.users.set(id, userDoc);
    return userDoc;
  }

  async findUserByOpenid(openid) {
    for (const user of this.users.values()) {
      if (user.openid === openid) return user;
    }
    return null;
  }

  async findUserById(id) {
    return this.users.get(id) || null;
  }

  async updateUser(id, updates) {
    const user = this.users.get(id);
    if (!user) return null;
    const updated = { ...user, ...updates, updated_at: new Date() };
    this.users.set(id, updated);
    return updated;
  }

  // Post
  async createPost(post) {
    const id = uuidv4();
    const postDoc = { ...post, _id: id, created_at: new Date(), updated_at: new Date() };
    this.posts.set(id, postDoc);
    return postDoc;
  }

  async findPostById(id) {
    return this.posts.get(id) || null;
  }

  async findPosts(query = {}) {
    let results = Array.from(this.posts.values()).filter(p => !p.is_deleted);
    
    if (query.user_id) {
      results = results.filter(p => p.user_id.equals ? p.user_id.equals(query.user_id) : p.user_id === query.user_id);
    }
    if (query.feed_type === 'following' && query.followingIds) {
      results = results.filter(p => query.followingIds.includes(p.user_id));
    }
    // 支持地理查询略（MVP可选）

    return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  async updatePost(id, updates) {
    const post = this.posts.get(id);
    if (!post) return null;
    const updated = { ...post, ...updates, updated_at: new Date() };
    this.posts.set(id, updated);
    return updated;
  }

  // Comment
  async createComment(comment) {
    const id = uuidv4();
    const commentDoc = { ...comment, _id: id, created_at: new Date() };
    this.comments.set(id, commentDoc);
    return commentDoc;
  }

  async findComments(query = {}) {
    let results = Array.from(this.comments.values()).filter(c => !c.is_deleted);
    if (query.post_id) {
      results = results.filter(c => c.post_id.equals ? c.post_id.equals(query.post_id) : c.post_id === query.post_id);
    }
    return results.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  }

  async updateComment(id, updates) {
    const comment = this.comments.get(id);
    if (!comment) return null;
    const updated = { ...comment, ...updates };
    this.comments.set(id, updated);
    return updated;
  }

  // Like
  async toggleLike(postId, userId) {
    const key = `${postId}:${userId}`;
    const existing = this.likes.get(key);
    if (existing) {
      this.likes.delete(key);
      return false;
    } else {
      this.likes.set(key, { post_id: postId, user_id: userId, created_at: new Date() });
      return true;
    }
  }

  async hasLiked(postId, userId) {
    return this.likes.has(`${postId}:${userId}`);
  }

  async countLikes(postId) {
    let count = 0;
    for (const like of this.likes.values()) {
      if (like.post_id === postId) count++;
    }
    return count;
  }

  // Follow
  async toggleFollow(followerId, followeeId) {
    const key = `${followerId}:${followeeId}`;
    const existing = this.follows.get(key);
    if (existing) {
      this.follows.delete(key);
      return false;
    } else {
      this.follows.set(key, { follower_id: followerId, followee_id: followeeId, created_at: new Date() });
      return true;
    }
  }

  async isFollowing(followerId, followeeId) {
    return this.follows.has(`${followerId}:${followeeId}`);
  }

  async countFollowers(userId) {
    let count = 0;
    for (const follow of this.follows.values()) {
      if (follow.followee_id === userId) count++;
    }
    return count;
  }

  async countFollowing(userId) {
    let count = 0;
    for (const follow of this.follows.values()) {
      if (follow.follower_id === userId) count++;
    }
    return count;
  }

  async getFollowers(userId, page = 1, limit = 50) {
    const results = [];
    for (const follow of this.follows.values()) {
      if (follow.followee_id === userId) {
        const user = this.users.get(follow.follower_id);
        if (user) results.push(user);
      }
    }
    return results;
  }

  async getFollowing(userId, page = 1, limit = 50) {
    const results = [];
    for (const follow of this.follows.values()) {
      if (follow.follower_id === userId) {
        const user = this.users.get(follow.followee_id);
        if (user) results.push(user);
      }
    }
    return results;
  }

  // Search users (mock: simple substring)
  async searchUsers(keyword) {
    const results = [];
    for (const user of this.users.values()) {
      if (user.nickname.toLowerCase().includes(keyword.toLowerCase())) {
        results.push(user);
      }
    }
    return results.slice(0, 50);
  }
}

// 导出单例
const mockDB = new MockDB();
module.exports = mockDB;
