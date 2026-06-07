const { Op } = require('sequelize');
const { Collector, Slave, DataPoint, DataRecord, User } = require('../models');
const { success, error, paginated } = require('../utils/response');
const logger = require('../utils/logger');

// 构建用户数据查询条件
const buildUserFilter = (req, alias = '') => {
  const where = {};
  if (req.user.role !== 'admin') {
    const key = alias ? `${alias}.user_id` : 'user_id';
    where[alias ? `$${alias}.user_id$` : 'user_id'] = req.user.id;
  }
  return where;
};

// 获取采集器列表
const getCollectors = async (req, res, next) => {
  try {
    const { page = 1, pageSize = 10, keyword, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    const where = {};
    if (req.user.role !== 'admin') {
      where.user_id = req.user.id;
    }
    if (keyword) {
      where.name = { [Op.like]: `%${keyword}%` };
    }
    if (status !== undefined) {
      where.status = status === '1' || status === 'true';
    }

    const { count, rows } = await Collector.findAndCountAll({
      where,
      offset,
      limit,
      order: [['created_at', 'DESC']],
      include: req.user.role === 'admin' ? [{ model: User, attributes: ['id', 'username'] }] : []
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

// 获取采集器详情
const getCollectorById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const where = { id };
    if (req.user.role !== 'admin') {
      where.user_id = req.user.id;
    }

    const collector = await Collector.findOne({
      where,
      include: [
        { model: Slave, include: [{ model: DataPoint }] }
      ]
    });

    if (!collector) {
      return res.status(404).json(error(404, '采集器不存在'));
    }
    res.json(success(collector));
  } catch (err) {
    next(err);
  }
};

// 更新采集器位置
const updateCollectorLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { locationName, latitude, longitude } = req.body;

    const where = { id };
    if (req.user.role !== 'admin') {
      where.user_id = req.user.id;
    }

    const collector = await Collector.findOne({ where });
    if (!collector) {
      return res.status(404).json(error(404, '采集器不存在'));
    }

    const updates = {};
    if (locationName !== undefined) updates.locationName = locationName;
    if (latitude !== undefined) updates.latitude = latitude;
    if (longitude !== undefined) updates.longitude = longitude;

    await collector.update(updates);
    res.json(success(collector, '位置更新成功'));
  } catch (err) {
    next(err);
  }
};

// 获取从机列表
const getSlaves = async (req, res, next) => {
  try {
    const { page = 1, pageSize = 10, collectorId, keyword } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    const where = {};
    if (collectorId) {
      where.collector_id = collectorId;
    }

    // 非管理员只能查看自己采集器下的从机
    const include = [];
    if (req.user.role !== 'admin') {
      include.push({
        model: Collector,
        where: { user_id: req.user.id },
        attributes: []
      });
    } else {
      include.push({
        model: Collector,
        attributes: ['id', 'name', 'user_id'],
        include: [{ model: User, attributes: ['id', 'username'] }]
      });
    }

    if (keyword) {
      where.name = { [Op.like]: `%${keyword}%` };
    }

    const { count, rows } = await Slave.findAndCountAll({
      where,
      offset,
      limit,
      order: [['created_at', 'DESC']],
      include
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

// 获取数据记录
const getRecords = async (req, res, next) => {
  try {
    const {
      page = 1, pageSize = 20,
      collectorId, slaveId, dataPointId,
      startTime, endTime,
      minValue, maxValue
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    const where = {};
    if (req.user.role !== 'admin') {
      where.user_id = req.user.id;
    }
    if (collectorId) where.collector_id = collectorId;
    if (slaveId) where.slave_id = slaveId;
    if (dataPointId) where.data_point_id = dataPointId;
    if (startTime || endTime) {
      where.record_time = {};
      if (startTime) where.record_time[Op.gte] = new Date(startTime);
      if (endTime) where.record_time[Op.lte] = new Date(endTime);
    }
    if (minValue !== undefined || maxValue !== undefined) {
      where.value = {};
      if (minValue !== undefined) where.value[Op.gte] = minValue;
      if (maxValue !== undefined) where.value[Op.lte] = maxValue;
    }

    const { count, rows } = await DataRecord.findAndCountAll({
      where,
      offset,
      limit,
      order: [['record_time', 'DESC']],
      include: [
        { model: Collector, attributes: ['id', 'name'] },
        { model: Slave, attributes: ['id', 'name', 'slave_key'] },
        { model: DataPoint, attributes: ['id', 'point_key', 'point_name', 'unit'] }
      ]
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

// 上传数据（CSV/Excel/JSON）
const uploadData = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json(error(400, '请上传文件'));
    }

    // 这里简化处理，实际应根据文件类型解析
    // 由于multer配置在路由中，这里接收已解析的数据
    logger.info(`文件上传: ${req.file.originalname}, 大小: ${req.file.size}`);

    res.json(success({ filename: req.file.filename, size: req.file.size }, '文件上传成功'));
  } catch (err) {
    next(err);
  }
};

// 导出数据为CSV
const exportData = async (req, res, next) => {
  try {
    const { collectorId, slaveId, dataPointId, startTime, endTime, format = 'csv' } = req.query;

    const where = {};
    if (req.user.role !== 'admin') {
      where.user_id = req.user.id;
    }
    if (collectorId) where.collector_id = collectorId;
    if (slaveId) where.slave_id = slaveId;
    if (dataPointId) where.data_point_id = dataPointId;
    if (startTime || endTime) {
      where.record_time = {};
      if (startTime) where.record_time[Op.gte] = new Date(startTime);
      if (endTime) where.record_time[Op.lte] = new Date(endTime);
    }

    // 限制导出数量
    const records = await DataRecord.findAll({
      where,
      limit: 10000,
      order: [['record_time', 'DESC']],
      include: [
        { model: Collector, attributes: ['name'] },
        { model: Slave, attributes: ['name', 'slave_key'] },
        { model: DataPoint, attributes: ['point_key', 'point_name', 'unit'] }
      ]
    });

    if (format === 'csv') {
      const headers = ['record_time', 'collector_name', 'slave_name', 'slave_key', 'point_name', 'point_key', 'value', 'unit', 'source'];
      const rows = records.map(r => [
        r.recordTime,
        r.Collector?.name || '',
        r.Slave?.name || '',
        r.Slave?.slaveKey || '',
        r.DataPoint?.pointName || '',
        r.DataPoint?.pointKey || '',
        r.value,
        r.DataPoint?.unit || '',
        r.source
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));

      const csv = [headers.join(','), ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename=data_export_${Date.now()}.csv`);
      res.send('\uFEFF' + csv); // BOM for Excel
    } else {
      res.json(success(records));
    }
  } catch (err) {
    next(err);
  }
};

// 仪表盘统计数据
const getDashboard = async (req, res, next) => {
  try {
    const userWhere = req.user.role !== 'admin' ? { user_id: req.user.id } : {};

    const [collectorCount, slaveCount, dataPointCount, recordCount, latestRecords] = await Promise.all([
      Collector.count({ where: userWhere }),
      Slave.count({
        include: req.user.role !== 'admin' ? [{ model: Collector, where: { user_id: req.user.id }, attributes: [] }] : []
      }),
      DataPoint.count({
        include: [
          {
            model: Slave,
            include: req.user.role !== 'admin' ? [{ model: Collector, where: { user_id: req.user.id }, attributes: [] }] : [{ model: Collector, attributes: [] }],
            attributes: []
          }
        ]
      }),
      DataRecord.count({ where: userWhere }),
      DataRecord.findAll({
        where: userWhere,
        order: [['record_time', 'DESC']],
        limit: 10,
        include: [
          { model: Collector, attributes: ['name'] },
          { model: Slave, attributes: ['name'] },
          { model: DataPoint, attributes: ['point_name', 'unit'] }
        ]
      })
    ]);

    // 在线设备数
    const onlineCollectors = await Collector.count({
      where: { ...userWhere, status: true }
    });

    // 今日数据量
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRecords = await DataRecord.count({
      where: {
        ...userWhere,
        record_time: { [Op.gte]: today }
      }
    });

    res.json(success({
      overview: {
        collectorCount,
        onlineCollectors,
        slaveCount,
        dataPointCount,
        recordCount,
        todayRecords
      },
      latestRecords
    }));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCollectors,
  getCollectorById,
  updateCollectorLocation,
  getSlaves,
  getRecords,
  uploadData,
  exportData,
  getDashboard
};
