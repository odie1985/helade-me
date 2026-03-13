// pages/login/login.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    userInfo: null,
    hasUserInfo: false,
    loading: false,
    agreed: false  // 是否同意协议
  },

  onLoad() {
    // 如果已经登录，跳转到首页
    if (app.globalData.token) {
      wx.switchTab({
        url: '/pages/index/index'
      });
    }
  },

  // 协议勾选状态变化
  onAgreeChange(e) {
    this.setData({
      agreed: e.detail.value.length > 0
    });
  },

  // 显示用户协议
  showUserAgreement() {
    wx.showModal({
      title: '用户协议',
      content: '这里是用户协议内容...\n\n本协议规定了用户使用"喝了么"小程序的权利和义务。\n\n1. 用户需年满18岁\n2. 禁止发布违法内容\n3. 理性饮酒，禁止酒驾\n4. 数据隐私保护\n5. 用户可随时注销账户\n\n详细内容请查看完整版用户协议。',
      showCancel: false,
      confirmText: '我知道了'
    });
  },

  // 显示隐私政策
  showPrivacyPolicy() {
    wx.showModal({
      title: '隐私政策',
      content: '这里是隐私政策内容...\n\n我们非常重视您的隐私保护：\n\n1. 我们仅收集必要的用户信息（昵称、头像）用于社交功能\n2. 您的喝酒记录存储在本地，仅自己可见\n3. 不会将您的个人信息分享给第三方\n4. 您可以随时删除账户和所有数据\n5. 我们采用加密传输保护您的数据安全\n\n详细内容请查看完整版隐私政策。',
      showCancel: false,
      confirmText: '我知道了'
    });
  },

  // 获取用户信息（使用 wx.getUserProfile - 推荐方式）
  async handleGetUserProfile() {
    // 检查是否已同意协议
    if (!this.data.agreed) {
      wx.showToast({
        title: '请先勾选用户协议',
        icon: 'none'
      });
      return;
    }

    if (this.data.loading) return;
    this.setData({ loading: true });

    try {
      let userInfo;

      // 尝试获取用户信息
      try {
        const profileRes = await wx.getUserProfile({
          desc: '用于完善用户资料'
        });
        userInfo = profileRes.userInfo;
      } catch (profileErr) {
        console.log('getUserProfile failed:', profileErr);
        
        // 如果是因为没有配置 AppID 或基础库不支持，使用 mock 用户
        if (profileErr.errMsg && (
          profileErr.errMsg.includes('getUserProfile:fail') ||
          profileErr.errMsg.includes('auth deny') ||
          profileErr.errMsg.includes('not supported')
        )) {
          wx.showModal({
            title: '开发模式提示',
            content: '检测到未配置真实 AppID 或真机环境受限，将使用 Mock 用户登录',
            showCancel: false
          });
          userInfo = {
            nickName: '开发测试用户',
            avatarUrl: 'https://via.placeholder.com/100',
            gender: 0
          };
        } else {
          throw profileErr; // 重新抛出其他错误
        }
      }

      // 保存用户信息
      this.setData({
        userInfo,
        hasUserInfo: true
      });

      // 获取微信登录 code
      const loginRes = await wx.login();
      const code = loginRes.code;

      // 调用后端登录接口
      const result = await api.login(code, userInfo);

      // 保存 token 和 userInfo
      app.setAuth(result.token, result.user);

      wx.showToast({
        title: '登录成功',
        icon: 'success'
      });

      // 跳转到首页
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }, 1000);

    } catch (err) {
      console.error('Login failed:', err);
      this.setData({ loading: false });

      // 显示详细错误信息（调试用）
      let errorMsg = '网络错误，请检查连接';
      if (err.errMsg) {
        errorMsg = `请求失败: ${err.errMsg}`;
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      wx.showModal({
        title: '登录失败',
        content: errorMsg,
        showCancel: false
      });
    }
  },

  // 开发模式 Mock 登录（跳过微信验证）
  mockLogin() {
    const mockUser = {
      id: 'mock_user_001',
      nickname: '测试用户',
      avatar: 'https://via.placeholder.com/100',
      drink_level: 'casual',
      followers_count: 0,
      following_count: 0,
      posts_count: 0
    };
    const mockToken = 'mock_token_' + Date.now();

    app.setAuth(mockToken, mockUser);
    wx.showToast({
      title: '开发模式登录成功',
      icon: 'success'
    });

    setTimeout(() => {
      wx.switchTab({
        url: '/pages/index/index'
      });
    }, 1000);
  }
});
