const logger = require('../utils/logger');
const { error: errorResponse } = require('../utils/response');

// 全局错误处理中间件
const errorHandler = (err, req, res, next) => {
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip
  });

  // Sequelize 验证错误
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    const messages = err.errors.map(e => e.message).join(', ');
    return res.status(400).json(errorResponse(400, messages));
  }

  // Sequelize 外键约束错误
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json(errorResponse(400, '关联数据不存在'));
  }

  // 文件上传错误
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json(errorResponse(400, '文件大小超过限制'));
  }

  // JWT 错误已在 auth 中间件处理，这里兜底
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json(errorResponse(401, '未授权'));
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = statusCode === 500 && process.env.NODE_ENV === 'production'
    ? '服务器内部错误'
    : err.message || '服务器内部错误';

  res.status(statusCode).json(errorResponse(statusCode, message));
};

// 404 处理
const notFoundHandler = (req, res) => {
  res.status(404).json(errorResponse(404, '接口不存在'));
};

module.exports = {
  errorHandler,
  notFoundHandler
};
