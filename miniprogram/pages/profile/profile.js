// pages/profile/profile.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    userInfo: null,
    myProfile: true,
    posts: [],
    page: 1,
    limit: 20,
    hasMore: true,
    loading: false
  },

  onLoad(options) {
    if (options.userId) {
      this.setData({ myProfile: false });
      this.loadUserProfile(options.userId);
      this.loadUserPosts(options.userId);
    } else {
      this.setData({ myProfile: true });
      this.loadMyProfile();
      this.loadMyPosts();
    }
  },

  onShow() {
    // 如果是我的主页，刷新信息
    if (this.data.myProfile) {
      this.loadMyProfile();
    }
  },

  // 加载我的资料
  async loadMyProfile() {
    try {
      const user = await api.getUserMe();
      this.setData({ userInfo: user });
    } catch (err) {
      console.error('Load profile failed:', err);
    }
  },

  // 加载其他用户资料
  async loadUserProfile(userId) {
    try {
      const user = await api.getUserById(userId);
      this.setData({ userInfo: user });
    } catch (err) {
      console.error('Load user failed:', err);
    }
  },

  // 加载我的动态
  async loadMyPosts(refresh = false) {
    if (this.data.loading) return;

    if (refresh) {
      this.setData({ page: 1, posts: [], hasMore: true });
    }

    this.setData({ loading: true });

    try {
      // 我的动态需要自己构造查询（后端暂未提供获取自己 posts 的专用接口）
      // 暂时复用 getPosts，但需要后端支持 user_id 过滤
      const result = await api.getPosts({
        feed_type: 'all',
        page: this.data.page,
        limit: this.data.limit,
        user_id: this.data.userInfo ? this.data.userInfo.id : null
      });

      // 过滤出当前用户的动态
      const myPosts = result.filter(p => p.user.id === this.data.userInfo.id);

      const newPosts = refresh ? myPosts : [...this.data.posts, ...myPosts];
      this.setData({
        posts: newPosts,
        hasMore: myPosts.length >= this.data.limit,
        page: this.data.page + 1,
        loading: false
      });

    } catch (err) {
      console.error('Load posts error:', err);
      this.setData({ loading: false });
    }
  },

  // 编辑资料
  editProfile() {
    // TODO: 实现编辑页面
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 待办
  goToTodo() {
    wx.navigateTo({
      url: '/pages/todo/todo'
    });
  },

  // 关注/取消关注
  async toggleFollow() {
    const { userInfo, myProfile } = this.data;
    if (myProfile) return;

    try {
      if (userInfo.is_following) {
        await api.unfollowUser(userInfo.id);
        this.setData({
          'userInfo.is_following': false,
          'userInfo.followers_count': userInfo.followers_count - 1
        });
      } else {
        await api.followUser(userInfo.id);
        this.setData({
          'userInfo.is_following': true,
          'userInfo.followers_count': userInfo.followers_count + 1
        });
      }
    } catch (err) {
      console.error('Follow error:', err);
    }
  },

  // 查看粉丝列表
  viewFollowers() {
    const userId = this.data.userInfo.id;
    wx.navigateTo({
      url: `/pages/search/search?type=followers&userId=${userId}`
    });
  },

  // 查看关注列表
  viewFollowing() {
    const userId = this.data.userInfo.id;
    wx.navigateTo({
      url: `/pages/search/search?type=following&userId=${userId}`
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    if (this.data.myProfile) {
      this.loadMyProfile();
      this.loadMyPosts(true);
    } else {
      this.loadUserProfile(this.data.userInfo.id);
    }
    wx.stopPullDownRefresh();
  },

  // 退出登录
  handleLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      confirmColor: '#ef4444',
      success: (res) => {
        if (res.confirm) {
          // 清除全局状态和本地缓存
          app.clearAuth();
          
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });

          // 延迟跳转回登录页
          setTimeout(() => {
            wx.reLaunch({
              url: '/pages/login/login'
            });
          }, 1000);
        }
      }
    });
  }
});
