const { error } = require('../utils/response');

// 请求参数验证中间件工厂
const validate = (schema) => {
  return (req, res, next) => {
    const data = { ...req.body, ...req.query, ...req.params };
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field];

      for (const rule of rules) {
        if (rule.required && (value === undefined || value === null || value === '')) {
          errors.push(rule.message || `${field} 不能为空`);
          break;
        }

        if (value !== undefined && value !== null && value !== '') {
          if (rule.type) {
            if (rule.type === 'number' && isNaN(Number(value))) {
              errors.push(rule.message || `${field} 必须是数字`);
            }
            if (rule.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
              errors.push(rule.message || `${field} 格式不正确`);
            }
            if (rule.type === 'phone' && !/^1[3-9]\d{9}$/.test(value)) {
              errors.push(rule.message || `${field} 格式不正确`);
            }
          }

          if (rule.minLength && String(value).length < rule.minLength) {
            errors.push(rule.message || `${field} 最少 ${rule.minLength} 个字符`);
          }

          if (rule.maxLength && String(value).length > rule.maxLength) {
            errors.push(rule.message || `${field} 最多 ${rule.maxLength} 个字符`);
          }

          if (rule.enum && !rule.enum.includes(value)) {
            errors.push(rule.message || `${field} 取值必须在 [${rule.enum.join(', ')}] 中`);
          }

          if (rule.pattern && !rule.pattern.test(value)) {
            errors.push(rule.message || `${field} 格式不正确`);
          }
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json(error(400, errors.join('; ')));
    }

    next();
  };
};

// 常用验证规则
const rules = {
  required: (message) => ({ required: true, message }),
  number: (message) => ({ type: 'number', message }),
  email: (message) => ({ type: 'email', message }),
  phone: (message) => ({ type: 'phone', message }),
  minLength: (len, message) => ({ minLength: len, message }),
  maxLength: (len, message) => ({ maxLength: len, message }),
  enum: (values, message) => ({ enum: values, message }),
  pattern: (regex, message) => ({ pattern: regex, message })
};

module.exports = {
  validate,
  rules
};
