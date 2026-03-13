// pages/search/search.js
const api = require('../../utils/api');

Page({
  data: {
    keyword: '',
    type: 'users', // users, followers, following
    userId: null,
    results: [],
    page: 1,
    limit: 50,
    hasMore: false,
    loading: false,
    searching: false
  },

  onLoad(options) {
    if (options.type) {
      this.setData({ type: options.type });
      wx.setNavigationBarTitle({
        title: options.type === 'followers' ? '粉丝' : '关注'
      });
    }
    if (options.userId) {
      this.setData({ userId: options.userId });
      this.loadList();
    }
  },

  // 输入搜索
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  // 搜索（点击搜索按钮）
  async handleSearch() {
    const { keyword } = this.data;
    if (!keyword.trim()) {
      wx.showToast({
        title: '请输入搜索内容',
        icon: 'none'
      });
      return;
    }

    this.setData({ searching: true, page: 1, results: [] });

    try {
      // 搜索用户（昵称模糊匹配）
      const results = await api.searchUsers(keyword);
      this.setData({
        results,
        hasMore: false,
        searching: false
      });
    } catch (err) {
      console.error('Search error:', err);
      this.setData({ searching: false });
      wx.showToast({
        title: '搜索失败',
        icon: 'none'
      });
    }
  },

  // 加载列表（粉丝/关注）
  async loadList() {
    const { userId, type, page, limit } = this.data;

    try {
      let results;
      if (type === 'followers') {
        results = await api.getFollowers(userId, page, limit);
      } else {
        results = await api.getFollowing(userId, page, limit);
      }

      this.setData({
        results,
        hasMore: results.length >= limit,
        page: page + 1,
        loading: false
      });
    } catch (err) {
      console.error('Load list error:', err);
      this.setData({ loading: false });
    }
  },

  // 查看用户详情
  viewUser(e) {
    const { userId } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/profile/profile?userId=${userId}`
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ page: 1, results: [] });
    if (this.data.userId) {
      this.loadList();
    } else if (this.data.keyword) {
      this.handleSearch();
    }
    wx.stopPullDownRefresh();
  },

  // 上拉加载
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading && this.data.userId) {
      this.setData({ loading: true });
      this.loadList();
    }
  }
});
