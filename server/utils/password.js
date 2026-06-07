const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

// 密码加密
const hashPassword = async (password) => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

// 密码验证
const comparePassword = async (password, hash) => {
  return bcrypt.compare(password, hash);
};

module.exports = {
  hashPassword,
  comparePassword,
  SALT_ROUNDS
};
