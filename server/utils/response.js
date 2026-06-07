// 统一响应格式封装

const success = (data = null, message = 'success') => {
  return {
    code: 200,
    message,
    data
  };
};

const error = (code, message, data = null) => {
  return {
    code,
    message,
    data
  };
};

const paginated = (list, pagination) => {
  return {
    code: 200,
    message: 'success',
    data: {
      list,
      pagination
    }
  };
};

module.exports = {
  success,
  error,
  paginated
};
