const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { error } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'your_random_secret_key_change_this_in_production';

// JWT认证中间件
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json(error(401, '未提供认证令牌'));
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json(error(401, '用户不存在'));
    }
    if (!user.status) {
      return res.status(403).json(error(403, '用户已被禁用'));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json(error(401, '令牌已过期'));
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json(error(401, '无效的令牌'));
    }
    return res.status(401).json(error(401, '认证失败'));
  }
};

// 角色权限校验
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(error(401, '未认证'));
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json(error(403, '权限不足'));
    }
    next();
  };
};

module.exports = {
  authenticate,
  requireRole,
  JWT_SECRET
};
