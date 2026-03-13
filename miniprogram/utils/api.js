// utils/api.js
const app = getApp();

const request = (options) => {
  const { url, method = 'GET', data = {}, needAuth = true } = options;

  const header = {
    'Content-Type': 'application/json',
    ...options.header
  };

  if (needAuth && app.globalData.token) {
    header['Authorization'] = `Bearer ${app.globalData.token}`;
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${app.globalData.apiBase}${url}`,
      method,
      data,
      header,
      success: (res) => {
        if (res.statusCode === 200) {
          if (res.data.success) {
            resolve(res.data.data);
          } else {
            // 业务错误
            wx.showToast({
              title: res.data.error || '请求失败',
              icon: 'none',
              duration: 2000
            });
            reject(res.data);
          }
        } else if (res.statusCode === 401) {
          // 未认证，跳转登录
          wx.showToast({
            title: '请先登录',
            icon: 'none'
          });
          setTimeout(() => {
            wx.navigateTo({ url: '/pages/login/login' });
          }, 1500);
          reject(res.data);
        } else {
          wx.showToast({
            title: `请求失败 (${res.statusCode})`,
            icon: 'none'
          });
          reject(res.data);
        }
      },
      fail: (err) => {
        wx.showToast({
          title: '网络错误，请检查连接',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
};

// 导出 API 方法
module.exports = {
  // 认证
  login: (code, userInfo) => request({
    url: '/auth/login',
    method: 'POST',
    data: { code, userInfo },
    needAuth: false
  }),

  // 用户
  getUserMe: () => request({ url: '/users/me' }),
  updateUserProfile: (data) => request({
    url: '/users/profile',
    method: 'PUT',
    data
  }),
  getUserById: (userId) => request({ url: `/users/${userId}` }),
  getFollowers: (userId, page = 1, limit = 50) => request({
    url: `/users/${userId}/followers`,
    data: { page, limit }
  }),
  getFollowing: (userId, page = 1, limit = 50) => request({
    url: `/users/${userId}/following`,
    data: { page, limit }
  }),

  // 搜索用户（按昵称）
  searchUsers: (keyword) => request({
    url: '/users/search',
    method: 'POST',
    data: { keyword },
    needAuth: false
  }),

  // 动态
  getPosts: (params) => request({
    url: '/posts',
    data: params,
    needAuth: false // 首页可匿名访问（允许部分公开内容）
  }),
  getPostDetail: (postId) => request({ url: `/posts/${postId}` }),
  createPost: (data) => request({
    url: '/posts',
    method: 'POST',
    data
  }),
  deletePost: (postId) => request({
    url: `/posts/${postId}`,
    method: 'DELETE'
  }),

  // 互动
  likePost: (postId) => request({
    url: `/posts/${postId}/like`,
    method: 'POST'
  }),
  getComments: (postId, page = 1, limit = 20) => request({
    url: `/posts/${postId}/comments`,
    data: { page, limit }
  }),
  createComment: (postId, content, parentId = null) => request({
    url: `/posts/${postId}/comments`,
    method: 'POST',
    data: { content, parent_id: parentId }
  }),
  deleteComment: (commentId) => request({
    url: `/comments/${commentId}`,
    method: 'DELETE'
  }),

  // 关注
  followUser: (userId) => request({
    url: `/users/${userId}/follow`,
    method: 'POST'
  }),
  unfollowUser: (userId) => request({
    url: `/users/${userId}/follow`,
    method: 'DELETE'
  }),

  // 上传
  uploadImage: (filePath) => {
    return new Promise((resolve, reject) => {
      const token = app.globalData.token;
      wx.uploadFile({
        url: `${app.globalData.apiBase}/uploads`,
        filePath,
        name: 'file',
        header: {
          'Authorization': `Bearer ${token}`
        },
        success: (res) => {
          const data = JSON.parse(res.data);
          if (data.success) {
            resolve(data.data);
          } else {
            wx.showToast({
              title: data.error || '上传失败',
              icon: 'none'
            });
            reject(data);
          }
        },
        fail: (err) => {
          wx.showToast({
            title: '上传失败',
            icon: 'none'
          });
          reject(err);
        }
      });
    });
  }
};
