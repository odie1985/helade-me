// pages/publish/publish.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    images: [],
    maxImages: 9,
    content: '',
    drinkScenes: [
      { value: 'family', label: '家庭聚餐' },
      { value: 'friends', label: '朋友聚会' },
      { value: 'business', label: '商务应酬' },
      { value: 'alone', label: '独自小酌' },
      { value: 'bar', label: '酒吧嗨皮' },
      { value: 'outdoor', label: '户外野餐' },
      { value: 'birthday', label: '生日派对' },
      { value: 'festival', label: '节日庆祝' }
    ],
    selectedDrinkScene: null, // 存储索引 (0-7)，null 表示未选
    drinkStates: [
      { value: 'slightly', label: '微醺' },
      { value: 'half_drunk', label: '半醉' },
      { value: 'very_drunk', label: '大醉' },
      { value: 'dead_drunk', label: '酩酊大醉' },
      { value: 'just_right', label: '刚刚好' },
      { value: 'blackout', label: '断片中' },
      { value: ' tipsy', label: '上头了' },
      { value: 'sober', label: '清醒' }
    ],
    selectedDrinkState: null, // 存储索引 (0-7)，null 表示未选
    location: null, // { name, address, latitude, longitude }
    submitting: false
  },

  onLoad() {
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
    }
  },

  // 选择图片
  chooseImage() {
    const { images, maxImages } = this.data;
    const remainCount = maxImages - images.length;

    wx.chooseImage({
      count: remainCount,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          images: [...images, ...res.tempFilePaths]
        });
      }
    });
  },

  // 删除图片
  removeImage(e) {
    const { index } = e.currentTarget.dataset;
    const images = this.data.images.filter((_, i) => i !== index);
    this.setData({ images });
  },

  // 输入内容
  onContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  // 选择喝酒场景
  onDrinkSceneChange(e) {
    const index = e.detail.value;
    this.setData({
      selectedDrinkScene: index  // 存储索引，用于 picker 显示
    });
  },

  // 选择喝酒状态
  onDrinkStateChange(e) {
    const index = e.detail.value;
    this.setData({
      selectedDrinkState: index
    });
  },

  // 获取位置
  async getLocation() {
    try {
      const res = await wx.getLocation({
        type: 'gcj02',
        altitude: false
      });

      // 逆地址解析（需要用到腾讯位置服务，暂时mock）
      this.setData({
        location: {
          name: '当前位置',
          address: '详细地址待添加',
          latitude: res.latitude,
          longitude: res.longitude
        }
      });

      wx.showToast({
        title: '定位成功',
        icon: 'success'
      });
    } catch (err) {
      console.error('Get location failed:', err);
      wx.showToast({
        title: '定位失败，请手动输入',
        icon: 'none'
      });
    }
  },

  // 提交发布
  async submit() {
    const { content, images, selectedDrinkScene, selectedDrinkState, location } = this.data;

    if (!content.trim()) {
      wx.showToast({
        title: '请输入内容',
        icon: 'none'
      });
      return;
    }

    if (selectedDrinkScene === null) {
      wx.showToast({
        title: '请选择喝酒场景',
        icon: 'none'
      });
      return;
    }

    if (selectedDrinkState === null) {
      wx.showToast({
        title: '请选择喝酒状态',
        icon: 'none'
      });
      return;
    }

    const drinkSceneValue = this.data.drinkScenes[selectedDrinkScene].value;
    const drinkStateValue = this.data.drinkStates[selectedDrinkState].value;

    if (this.data.submitting) return;
    this.setData({ submitting: true });

    try {
      // 1. 上传图片（如果有）
      const uploadedImages = [];
      for (const filePath of images) {
        wx.showLoading({ title: '上传中...', mask: true });
        const result = await api.uploadImage(filePath);
        uploadedImages.push(result.url);
        wx.hideLoading();
      }

      // 2. 发布动态
      const postData = {
        content: content.trim(),
        images: uploadedImages,
        drink_type: drinkSceneValue,
        drink_name: drinkStateValue
      };

      if (location) {
        postData.latitude = location.latitude;
        postData.longitude = location.longitude;
        postData.place_name = location.name;
        postData.place_address = location.address;
      }

      await api.createPost(postData);

      wx.showToast({
        title: '发布成功',
        icon: 'success'
      });

      // 3. 清空表单并返回
      setTimeout(() => {
        this.setData({
          images: [],
          content: '',
          selectedDrinkScene: null,
          selectedDrinkState: null,
          location: null,
          submitting: false
        });

        wx.switchTab({
          url: '/pages/index/index'
        });
      }, 1000);

    } catch (err) {
      console.error('Submit error:', err);
      this.setData({ submitting: false });
    }
  }
});
