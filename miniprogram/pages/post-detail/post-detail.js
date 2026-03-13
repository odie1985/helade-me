// pages/post-detail/post-detail.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    postId: '',
    post: null,
    comments: [],
    page: 1,
    limit: 20,
    hasMore: true,
    loading: false,
    commentInput: '',
    showCommentInput: false,
    replyingTo: null // { commentId, nickname }
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ postId: options.id });
      this.loadPostDetail();
      this.loadComments();
    }
  },

  // 加载动态详情
  async loadPostDetail() {
    try {
      const post = await api.getPostDetail(this.data.postId);
      this.setData({ post });
    } catch (err) {
      console.error('Load post detail failed:', err);
    }
  },

  // 加载评论
  async loadComments(refresh = false) {
    if (this.data.loading) return;

    if (refresh) {
      this.setData({ page: 1, comments: [], hasMore: true });
    }

    this.setData({ loading: true });

    try {
      const result = await api.getComments(this.data.postId, this.data.page, this.data.limit);
      const newComments = refresh ? result : [...this.data.comments, ...result];

      this.setData({
        comments: newComments,
        hasMore: result.length >= this.data.limit,
        page: this.data.page + 1,
        loading: false
      });
    } catch (err) {
      console.error('Load comments failed:', err);
      this.setData({ loading: false });
    }
  },

  // 点赞
  async toggleLike() {
    try {
      const result = await api.likePost(this.data.postId);
      this.setData({
        'post.is_liked': result.liked,
        'post.likes_count': result.likes_count
      });
    } catch (err) {
      // 失败不处理
    }
  },

  // 显示评论输入框
  showCommentInput(e) {
    const { commentId = null, nickname = '' } = e.currentTarget.dataset;
    this.setData({
      showCommentInput: true,
      replyingTo: commentId ? { commentId, nickname } : null
    });
  },

  // 隐藏评论输入框
  hideCommentInput() {
    this.setData({
      showCommentInput: false,
      replyingTo: null,
      commentInput: ''
    });
  },

  // 输入评论
  onCommentInput(e) {
    this.setData({ commentInput: e.detail.value });
  },

  // 提交评论
  async submitComment() {
    const { commentInput, postId, replyingTo } = this.data;

    if (!commentInput.trim()) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      });
      return;
    }

    try {
      const comment = await api.createComment(postId, commentInput.trim(), replyingTo?.commentId);

      // 添加到评论列表
      this.setData({
        comments: [comment, ...this.data.comments],
        'post.comments_count': this.data.post.comments_count + 1,
        showCommentInput: false,
        commentInput: '',
        replyingTo: null
      });

      wx.showToast({
        title: '评论成功',
        icon: 'success'
      });
    } catch (err) {
      console.error('Comment failed:', err);
    }
  },

  // 删除评论
  async deleteComment(e) {
    const { commentId } = e.currentTarget.dataset;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条评论吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.deleteComment(commentId);
            const comments = this.data.comments.filter(c => c.id !== commentId);
            this.setData({
              comments,
              'post.comments_count': this.data.post.comments_count - 1
            });
            wx.showToast({
              title: '删除成功',
              icon: 'success'
            });
          } catch (err) {
            console.error('Delete comment failed:', err);
          }
        }
      }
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
  },

  // 加载更多评论
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadComments();
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    Promise.all([
      this.loadPostDetail(),
      this.loadComments(true)
    ]).finally(() => {
      wx.stopPullDownRefresh();
    });
  }
});
