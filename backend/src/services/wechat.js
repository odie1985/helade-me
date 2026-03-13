const axios = require('axios');

class WechatService {
  constructor() {
    this.appId = process.env.WECHAT_APPID;
    this.secret = process.env.WECHAT_SECRET;
    this.baseUrl = 'https://api.weixin.qq.com';
  }

  // 通过 code 换取 openid 和 session_key
  async code2Session(code) {
    if (!this.appId || !this.secret) {
      // 开发模式：返回 mock 数据
      console.warn('⚠️ 微信配置缺失，使用 mock openid');
      return {
        openid: 'mock_openid_' + code,
        unionid: null,
        session_key: 'mock_session_key'
      };
    }

    try {
      const url = `${this.baseUrl}/sns/jscode2session`;
      const params = {
        appid: this.appId,
        secret: this.secret,
        js_code: code,
        grant_type: 'authorization_code'
      };

      const response = await axios.get(url, { params });
      if (response.data.errcode) {
        throw new Error(`微信登录失败: ${response.data.errmsg}`);
      }
      return response.data;
    } catch (err) {
      console.error('code2Session error:', err.message);
      throw err;
    }
  }

  // 内容安全检测 - 文字
  async msgSecCheck(text) {
    if (!process.env.WECHAT_APPID || !process.env.WECHAT_SECRET) {
      return true; // 开发模式跳过
    }

    try {
      const accessToken = await this.getAccessToken();
      const url = `https://api.weixin.qq.com/wxa/msg_sec_check?access_token=${accessToken}`;
      const response = await axios.post(url, { content: text });
      return response.data.errcode === 0;
    } catch (err) {
      console.error('msgSecCheck error:', err.message);
      return false; // 审核失败
    }
  }

  // 内容安全检测 - 图片
  async imgSecCheck(imageBuffer) {
    if (!process.env.WECHAT_APPID || !process.env.WECHAT_SECRET) {
      return true; // 开发模式跳过
    }

    try {
      const accessToken = await this.getAccessToken();
      const url = `https://api.weixin.qq.com/wxa/img_sec_check?access_token=${accessToken}`;
      const response = await axios.post(url, imageBuffer, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data.errcode === 0;
    } catch (err) {
      console.error('imgSecCheck error:', err.message);
      return false;
    }
  }

  // 获取 access_token（用于内容安全）
  async getAccessToken() {
    // MVP 阶段暂不实现，production 需要缓存 access_token
    return 'mock_access_token';
  }
}

module.exports = new WechatService();
