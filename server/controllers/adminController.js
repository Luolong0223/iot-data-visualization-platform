const { Op } = require('sequelize');
const { User, SystemConfig, OperationLog } = require('../models');
const { hashPassword } = require('../utils/password');
const { success, error, paginated } = require('../utils/response');

// 记录操作日志
const logOperation = async (userId, action, targetType, targetId, detail, ip) => {
  try {
    await OperationLog.create({
      userId,
      action,
      targetType,
      targetId,
      detail,
      ipAddress: ip
    });
  } catch (e) {
    // 日志记录失败不应影响主流程
    console.error('记录操作日志失败:', e.message);
  }
};

// 获取可用TCP端口
const getAvailablePort = async () => {
  const start = parseInt(process.env.TCP_PORT_START || 9001);
  const end = parseInt(process.env.TCP_PORT_END || 9999);

  const usedPorts = await User.findAll({
    attributes: ['tcpPort'],
    where: { tcpPort: { [Op.not]: null } },
    raw: true
  });

  const usedSet = new Set(usedPorts.map(u => u.tcpPort));

  for (let port = start; port <= end; port++) {
    if (!usedSet.has(port)) {
      return port;
    }
  }
  return null;
};

// 获取用户列表
const getUsers = async (req, res, next) => {
  try {
    const { page = 1, pageSize = 10, keyword, role } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    const where = {};
    if (keyword) {
      where[Op.or] = [
        { username: { [Op.like]: `%${keyword}%` } },
        { email: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (role) {
      where.role = role;
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      offset,
      limit,
      order: [['created_at', 'DESC']],
      attributes: { exclude: ['password'] }
    });

    res.json(paginated(rows, {
      total: count,
      page: parseInt(page),
      pageSize: limit,
      totalPages: Math.ceil(count / limit)
    }));
  } catch (err) {
    next(err);
  }
};

// 添加用户
const createUser = async (req, res, next) => {
  try {
    const { username, password, role = 'user', email, phone, storeEnabled = true } = req.body;

    if (!username || !password) {
      return res.status(400).json(error(400, '用户名和密码不能为空'));
    }

    const existing = await User.findOne({ where: { username } });
    if (existing) {
      return res.status(400).json(error(400, '用户名已存在'));
    }

    const tcpPort = role === 'user' ? await getAvailablePort() : null;
    const hashedPassword = await hashPassword(password);

    const user = await User.create({
      username,
      password: hashedPassword,
      role,
      tcpPort,
      storeEnabled,
      email,
      phone,
      status: true
    });

    await logOperation(
      req.user.id,
      '创建用户',
      'user',
      user.id,
      `创建用户 ${username}, 角色 ${role}, 端口 ${tcpPort}`,
      req.ip
    );

    const userData = user.toJSON();
    delete userData.password;
    res.json(success(userData, '用户创建成功'));
  } catch (err) {
    next(err);
  }
};

// 获取用户详情
const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] }
    });
    if (!user) {
      return res.status(404).json(error(404, '用户不存在'));
    }
    res.json(success(user));
  } catch (err) {
    next(err);
  }
};

// 更新用户
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { email, phone, role, storeEnabled, status } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json(error(404, '用户不存在'));
    }

    // 不允许通过此接口修改admin角色
    if (user.role === 'admin' && user.id !== req.user.id) {
      return res.status(403).json(error(403, '无法修改管理员信息'));
    }

    const updates = {};
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    if (role !== undefined) updates.role = role;
    if (storeEnabled !== undefined) updates.storeEnabled = storeEnabled;
    if (status !== undefined) updates.status = !!status;

    await user.update(updates);

    await logOperation(
      req.user.id,
      '更新用户',
      'user',
      user.id,
      `更新用户 ${user.username}`,
      req.ip
    );

    const userData = user.toJSON();
    delete userData.password;
    res.json(success(userData, '用户更新成功'));
  } catch (err) {
    next(err);
  }
};

// 删除用户
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json(error(404, '用户不存在'));
    }

    if (user.role === 'admin') {
      return res.status(403).json(error(403, '不能删除管理员账号'));
    }

    const username = user.username;
    await user.destroy();

    await logOperation(
      req.user.id,
      '删除用户',
      'user',
      id,
      `删除用户 ${username}`,
      req.ip
    );

    res.json(success(null, '用户删除成功'));
  } catch (err) {
    next(err);
  }
};

// 修改用户状态
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (status === undefined) {
      return res.status(400).json(error(400, '状态参数不能为空'));
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json(error(404, '用户不存在'));
    }

    if (user.role === 'admin') {
      return res.status(403).json(error(403, '不能修改管理员状态'));
    }

    await user.update({ status: !!status });

    await logOperation(
      req.user.id,
      status ? '启用用户' : '禁用用户',
      'user',
      user.id,
      `${status ? '启用' : '禁用'}用户 ${user.username}`,
      req.ip
    );

    res.json(success({ id: user.id, status: user.status }, '状态更新成功'));
  } catch (err) {
    next(err);
  }
};

// 获取可用端口
const getAvailablePorts = async (req, res, next) => {
  try {
    const start = parseInt(process.env.TCP_PORT_START || 9001);
    const end = parseInt(process.env.TCP_PORT_END || 9999);

    const usedPorts = await User.findAll({
      attributes: ['tcpPort'],
      where: { tcpPort: { [Op.not]: null } },
      raw: true
    });

    const usedSet = new Set(usedPorts.map(u => u.tcpPort));
    const available = [];

    for (let port = start; port <= end; port++) {
      if (!usedSet.has(port)) {
        available.push(port);
        if (available.length >= 100) break; // 最多返回100个
      }
    }

    res.json(success({
      available,
      totalAvailable: available.length,
      range: `${start}-${end}`
    }));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUsers,
  createUser,
  getUserById,
  updateUser,
  deleteUser,
  updateUserStatus,
  getAvailablePorts
};
