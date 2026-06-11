const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validator');
const adminController = require('../controllers/adminController');
const { SystemConfig } = require('../models');
const { success } = require('../utils/response');

// 所有路由需要admin角色
router.use(authenticate, requireRole('admin'));

// 用户列表
router.get('/users', adminController.getUsers);

// 添加用户
router.post('/users', validate({
  username: [{ required: true, minLength: 3, maxLength: 50 }],
  password: [{ required: true, minLength: 6, maxLength: 100 }],
  role: [{ enum: ['admin', 'user'] }],
  email: [{ type: 'email' }],
  phone: [{ type: 'phone' }]
}), adminController.createUser);

// 用户详情
router.get('/users/:id', adminController.getUserById);

// 更新用户
router.put('/users/:id', adminController.updateUser);

// 删除用户
router.delete('/users/:id', adminController.deleteUser);

// 修改用户状态
router.put('/users/:id/status', validate({
  status: [{ required: true }]
}), adminController.updateUserStatus);

// 获取可用端口
router.get('/ports/available', adminController.getAvailablePorts);

// 系统设置 - 获取
router.get('/settings', async (req, res, next) => {
  try {
    const configs = await SystemConfig.findAll({ raw: true });
    const settings = {};
    configs.forEach(c => {
      settings[c.config_key] = c.config_value;
    });
    res.json(success(settings));
  } catch (err) {
    next(err);
  }
});

// 系统设置 - 更新
router.put('/settings', async (req, res, next) => {
  try {
    const updates = req.body;
    for (const [key, value] of Object.entries(updates)) {
      await SystemConfig.upsert({
        config_key: key,
        config_value: String(value),
        description: `系统配置: ${key}`
      });
    }
    res.json(success(null, '设置保存成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
