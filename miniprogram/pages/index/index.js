// pages/index/index.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    posts: [],
    page: 1,
    limit: 20,
    hasMore: true,
    loading: false,
    refreshing: false,
    feedType: 'following' // following, nearby, all
  },

  onLoad() {
    this.checkLogin();
  },

  onShow() {
    if (app.globalData.token) {
      this.loadPosts(true);
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ refreshing: true });
    this.loadPosts(true).finally(() => {
      wx.stopPullDownRefresh();
      this.setData({ refreshing: false });
    });
  },

  // 上拉加载
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadPosts(false);
    }
  },

  // 检查登录状态
  checkLogin() {
    if (!app.globalData.token) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            });
          }
        }
      });
      return false;
    }
    return true;
  },

  // 加载动态列表
  async loadPosts(refresh = false) {
    if (!this.checkLogin()) return;

    if (refresh) {
      this.setData({ page: 1, posts: [], hasMore: true });
    }

    this.setData({ loading: true });

    try {
      const params = {
        feed_type: this.data.feedType,
        page: this.data.page,
        limit: this.data.limit
      };

      // 如果开启附近模式，添加位置信息
      if (this.data.feedType === 'nearby') {
        // TODO: 获取当前位置
      }

      const result = await api.getPosts(params);

      // 为每个帖子添加场景和状态的中文显示
      result = result.map(post => {
        const sceneLabel = DRINK_SCENE_LABELS[post.drink_type] || post.drink_type;
        const stateLabel = DRINK_STATE_LABELS[post.drink_name] || post.drink_name || '';
        return {
          ...post,
          scene_label: sceneLabel,
          state_label: stateLabel
        };
      });

      const newPosts = refresh ? result : [...this.data.posts, ...result];
      this.setData({
        posts: newPosts,
        hasMore: result.length >= this.data.limit,
        page: this.data.page + 1,
        loading: false
      });

    } catch (err) {
      console.error('Load posts error:', err);
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  // 切换 feed 类型
  switchFeedType(e) {
    const { type } = e.currentTarget.dataset;
    if (type === this.data.feedType) return;

    this.setData({ feedType: type });
    this.loadPosts(true);
  },

  // 点赞
  async toggleLike(e) {
    const { postId, index } = e.currentTarget.dataset;
    const post = this.data.posts[index];

    try {
      const result = await api.likePost(postId);
      post.is_liked = result.liked;
      post.likes_count = result.likes_count;

      this.setData({
        [`posts[${index}]`]: post
      });
    } catch (err) {
      // 失败不处理
    }
  },

  // 查看评论
  viewComments(e) {
    const { postId } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/post-detail/post-detail?id=${postId}`
    });
  },

  // 查看用户详情
  viewUser(e) {
    const { userId } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/profile/profile?userId=${userId}`
    });
  },

  // 发布动态
  goToPublish() {
    wx.navigateTo({
      url: '/pages/publish/publish'
    });
  },

  // 预览图片
  previewImage(e) {
    const { images, current } = e.currentTarget.dataset;
    const urls = images.map(img => img.url || img);
    wx.previewImage({
      current: current || urls[0],
      urls
    });
  }
});
