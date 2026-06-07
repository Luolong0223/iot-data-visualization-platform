const { Op } = require('sequelize');
const { Collector, Slave, DataRecord } = require('../models');
const { success } = require('../utils/response');

// 仪表盘统计数据
const getDashboardStats = async (req, res, next) => {
  try {
    const userWhere = req.user.role !== 'admin' ? { user_id: req.user.id } : {};

    // 基础统计
    const [totalCollectors, totalSlaves, onlineCollectors, onlineSlaves, totalRecords] = await Promise.all([
      Collector.count({ where: userWhere }),
      Slave.count({
        include: req.user.role !== 'admin'
          ? [{ model: Collector, where: { user_id: req.user.id }, attributes: [] }]
          : []
      }),
      Collector.count({ where: { ...userWhere, status: true } }),
      Slave.count({
        where: { online: true },
        include: req.user.role !== 'admin'
          ? [{ model: Collector, where: { user_id: req.user.id }, attributes: [] }]
          : []
      }),
      DataRecord.count({ where: userWhere })
    ]);

    // 最近7天数据趋势
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const count = await DataRecord.count({
        where: {
          ...userWhere,
          record_time: {
            [Op.gte]: date,
            [Op.lt]: nextDate
          }
        }
      });

      last7Days.push({
        date: date.toISOString().split('T')[0],
        count
      });
    }

    // 采集器电压分布（最近一条记录）
    const collectors = await Collector.findAll({
      where: userWhere,
      attributes: ['id', 'name', 'voltage_mv', 'status'],
      order: [['last_online', 'DESC']],
      limit: 10
    });

    res.json(success({
      overview: {
        totalCollectors,
        totalSlaves,
        onlineCollectors,
        onlineSlaves,
        totalRecords,
        offlineCollectors: totalCollectors - onlineCollectors,
        offlineSlaves: totalSlaves - onlineSlaves
      },
      trend: last7Days,
      collectorStatus: collectors.map(c => ({
        id: c.id,
        name: c.name,
        voltage: c.voltageMv,
        status: c.status
      }))
    }));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardStats
};
