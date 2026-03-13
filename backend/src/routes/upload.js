const express = require('express');
const multer = require('../middleware/upload');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// 上传图片
router.post('/', authMiddleware, multer.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '请选择图片文件' });
    }

    // 生成访问 URL（开发环境）
    const fileUrl = `/uploads/${req.file.filename}`;
    const thumbUrl = `/uploads/thumb_${req.file.filename}`;

    // TODO: 生产环境应上传到腾讯云 COS
    // 这里可添加生成缩略图逻辑

    res.json({
      success: true,
      data: {
        url: fileUrl,
        thumb_url: thumbUrl,
        filename: req.file.filename,
        size: req.file.size,
        mime_type: req.file.mimetype
      }
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ success: false, error: '上传失败' });
  }
});

module.exports = router;
