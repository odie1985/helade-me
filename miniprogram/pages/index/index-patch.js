// pages/index/index.js - 补充 previewImage 方法
// 在 existing file 的 methods 中添加:

// 预览图片
previewImage(e) {
  const { images, current } = e.currentTarget.dataset;
  const urls = images.map(img => img.url || img);
  wx.previewImage({
    current: current || urls[0],
    urls
  });
},

// 查看动态详情
viewPostDetail(e) {
  const { postId } = e.currentTarget.dataset;
  wx.navigateTo({
    url: `/pages/post-detail/post-detail?id=${postId}`
  });
},

// 查看用户
viewUser(e) {
  const { userId } = e.currentTarget.dataset;
  wx.navigateTo({
    url: `/pages/profile/profile?userId=${userId}`
  });
}
