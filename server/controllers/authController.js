const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { comparePassword, hashPassword } = require('../utils/password');
const { success, error } = require('../utils/response');
const { getRedisClient } = require('../config/redis');
const { JWT_SECRET } = require('../middleware/auth');

// 登录
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json(error(400, '用户名和密码不能为空'));
    }

    const user = await User.findOne({ where: { username } });
    if (!user) {
      return res.status(401).json(error(401, '用户名或密码错误'));
    }

    if (!user.status) {
      return res.status(403).json(error(403, '用户已被禁用'));
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return res.status(401).json(error(401, '用户名或密码错误'));
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // 将token存入redis用于登出黑名单
    try {
      const redis = await getRedisClient();
      await redis.setEx(`token:${user.id}:${token}`, 86400, 'valid');
    } catch (redisErr) {
      // Redis不可用时不影响登录
      console.error('Redis not available:', redisErr.message);
    }

    res.json(success({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        email: user.email,
        phone: user.phone
      }
    }, '登录成功'));
  } catch (err) {
    next(err);
  }
};

// 登出
const logout = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const redis = await getRedisClient();
        await redis.setEx(`blacklist:${token}`, 86400, 'revoked');
      } catch (redisErr) {
        console.error('Redis not available:', redisErr.message);
      }
    }
    res.json(success(null, '登出成功'));
  } catch (err) {
    next(err);
  }
};

// 获取个人信息
const getProfile = async (req, res, next) => {
  try {
    const user = req.user;
    res.json(success({
      id: user.id,
      username: user.username,
      role: user.role,
      tcpPort: user.tcpPort,
      storeEnabled: user.storeEnabled,
      email: user.email,
      phone: user.phone,
      status: user.status,
      createdAt: user.createdAt
    }));
  } catch (err) {
    next(err);
  }
};

// 更新个人信息
const updateProfile = async (req, res, next) => {
  try {
    const { storeEnabled, email, phone } = req.body;
    const user = req.user;

    const updates = {};
    if (storeEnabled !== undefined) updates.storeEnabled = storeEnabled;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;

    await user.update(updates);

    res.json(success({
      id: user.id,
      username: user.username,
      role: user.role,
      tcpPort: user.tcpPort,
      storeEnabled: user.storeEnabled,
      email: user.email,
      phone: user.phone,
      status: user.status
    }, '更新成功'));
  } catch (err) {
    next(err);
  }
};

// 修改密码
const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json(error(400, '原密码和新密码不能为空'));
    }

    if (newPassword.length < 6) {
      return res.status(400).json(error(400, '新密码至少6位'));
    }

    const user = await User.findByPk(req.user.id);
    const isValid = await comparePassword(oldPassword, user.password);
    if (!isValid) {
      return res.status(400).json(error(400, '原密码错误'));
    }

    const hashedPassword = await hashPassword(newPassword);
    await user.update({ password: hashedPassword });

    res.json(success(null, '密码修改成功'));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword
};
