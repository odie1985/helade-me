// app.js
App({
  globalData: {
    userInfo: null,
    token: null,
    // ⚠️ 注意：
    // - 开发者工具预览模式：http://localhost:3000/api ✅
    // - 真机调试：需改为电脑的局域网 IP，例如 http://192.168.1.xxx:3000/api
    apiBase: 'http://localhost:3000/api',
    //apiBase: 'http://192.168.0.13:3000/api',
  },

  onLaunch() {
    // 从本地缓存读取 token 和 userInfo
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');

    if (token && userInfo) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
    } else if (token) {
      // 有 token 但无 userInfo，尝试获取用户信息
      this.fetchUserInfo();
    }
  },

  // 设置 token 和 userInfo
  setAuth(token, userInfo) {
    this.globalData.token = token;
    this.globalData.userInfo = userInfo;
    wx.setStorageSync('token', token);
    wx.setStorageSync('userInfo', userInfo);
  },

  // 清除认证信息（登出）
  clearAuth() {
    this.globalData.token = null;
    this.globalData.userInfo = null;
    wx.removeStorageSync('token');
    wx.removeStorageSync('userInfo');
  },

  // 获取用户信息（如 token 有效但 userInfo 缺失）
  async fetchUserInfo() {
    try {
      const res = await wx.request({
        url: `${this.globalData.apiBase}/users/me`,
        method: 'GET',
        header: {
          'Authorization': `Bearer ${this.globalData.token}`
        }
      });
      if (res.data.success) {
        this.globalData.userInfo = res.data.data;
        wx.setStorageSync('userInfo', res.data.data);
      }
    } catch (err) {
      console.error('Fetch user info failed:', err);
      // token 可能过期，清除登录状态
      this.clearAuth();
    }
  }
});
