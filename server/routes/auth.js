const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validator');
const authController = require('../controllers/authController');

// 登录
router.post('/login', validate({
  username: [{ required: true, minLength: 1, maxLength: 50 }],
  password: [{ required: true, minLength: 1, maxLength: 100 }]
}), authController.login);

// 登出
router.post('/logout', authenticate, authController.logout);

// 获取个人信息
router.get('/profile', authenticate, authController.getProfile);

// 更新个人信息
router.put('/profile', authenticate, authController.updateProfile);

// 修改密码
router.put('/password', authenticate, validate({
  oldPassword: [{ required: true }],
  newPassword: [{ required: true, minLength: 6, maxLength: 100 }]
}), authController.changePassword);

module.exports = router;
