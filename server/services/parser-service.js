const sequelize = require('../config/database');
const logger = require('../utils/logger');
const { io } = require('socket.io-client');

/**
 * JSON报文解析服务
 * 解析设备上报的JSON数据，自动维护 collectors/slaves/data_points，
 * 批量写入 data_records，并通过 Socket.IO 推送实时数据。
 */
class ParserService {
  /**
   * @param {string} socketUrl - Socket.IO 服务器地址
   * @param {Object} options - 配置选项
   */
  constructor(socketUrl, options = {}) {
    this.socketUrl = socketUrl;
    this.socket = null;
    this.connectSocketIO();

    // 批量写入缓冲区
    this.recordBuffer = [];
    this.bufferTimer = null;
    this.bufferMaxSize = options.bufferMaxSize || 100;
    this.bufferMaxWaitMs = options.bufferMaxWaitMs || 5000;

    // 缓存用户 store_enabled 配置，减少数据库查询
    this.userStoreCache = new Map(); // userId -> { storeEnabled, expireAt }
    this.userCacheTtlMs = 30000;
  }

  /**
   * 初始化 Socket.IO 客户端连接
   */
  connectSocketIO() {
    try {
      this.socket = io(this.socketUrl, {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10000,
        reconnectionAttempts: Infinity,
        transports: ['websocket', 'polling']
      });

      this.socket.on('connect', () => {
        logger.info(`[Parser] Socket.IO connected to ${this.socketUrl}, id=${this.socket.id}`);
      });

      this.socket.on('disconnect', (reason) => {
        logger.warn(`[Parser] Socket.IO disconnected from ${this.socketUrl}, reason=${reason}`);
      });

      this.socket.on('connect_error', (err) => {
        logger.error(`[Parser] Socket.IO connect error: ${err.message}`);
      });
    } catch (err) {
      logger.error(`[Parser] Failed to initialize Socket.IO client: ${err.message}`);
    }
  }

  /**
   * 解析单条JSON报文
   * @param {string} rawData - 原始JSON字符串
   * @param {number} userId - 关联用户ID
   * @param {number} port - 接收端口
   * @param {string} remoteAddress - 客户端IP
   */
  async parse(rawData, userId, port, remoteAddress) {
    let json;
    try {
      json = JSON.parse(rawData);
    } catch (err) {
      logger.warn(`[Parser] Invalid JSON from user ${userId} @ ${remoteAddress}: ${rawData.substring(0, 200)}`);
      return;
    }

    if (!json.device || typeof json.device !== 'object' || !json.device.name) {
      logger.warn(`[Parser] Missing device.name in JSON from user ${userId}`);
      return;
    }

    const now = new Date();

    try {
      // 查询用户是否开启数据存储
      const storeEnabled = await this.getUserStoreEnabled(userId);

      // 处理采集器（device层级）
      const collectorId = await this.processDevice(json.device, userId, now);

      // 提取并处理所有通道（s1, s2, ...）
      const slaves = this.extractSlaves(json);
      if (slaves.length === 0) {
        logger.debug(`[Parser] No slave data found in JSON from user ${userId}`);
      }

      for (const slaveData of slaves) {
        await this.processSlave(slaveData, collectorId, userId, storeEnabled, now, rawData, port);
      }
    } catch (err) {
      logger.error(`[Parser] Error parsing data for user ${userId}: ${err.message}`);
    }
  }

  /**
   * 提取所有以 s 开头的slave字段
   * @param {Object} json - 解析后的JSON对象
   * @returns {Array<{key: string, name: string, online: number, data: Object}>}
   */
  extractSlaves(json) {
    const slaves = [];
    for (const key of Object.keys(json)) {
      if (/^s\d+$/.test(key) && json[key] && typeof json[key] === 'object') {
        const s = json[key];
        slaves.push({
          key,
          name: s.name || key,
          online: s.online === 1 || s.online === true ? 1 : 0,
          data: s.data && typeof s.data === 'object' ? s.data : {}
        });
      }
    }
    return slaves;
  }

  /**
   * 获取用户 store_enabled 配置（带缓存）
   * @param {number} userId
   * @returns {boolean}
   */
  async getUserStoreEnabled(userId) {
    const cached = this.userStoreCache.get(userId);
    if (cached && cached.expireAt > Date.now()) {
      return cached.storeEnabled;
    }

    try {
      const [user] = await sequelize.query(
        `SELECT store_enabled FROM users WHERE id = ? AND status = 1 LIMIT 1`,
        { replacements: [userId], type: sequelize.QueryTypes.SELECT }
      );
      const storeEnabled = user ? user.store_enabled === 1 : false;
      this.userStoreCache.set(userId, {
        storeEnabled,
        expireAt: Date.now() + this.userCacheTtlMs
      });
      return storeEnabled;
    } catch (err) {
      logger.error(`[Parser] Failed to query user ${userId} store_enabled: ${err.message}`);
      return false;
    }
  }

  /**
   * 处理采集器信息（查找或创建，更新在线状态）
   * @param {Object} device - device对象
   * @param {number} userId
   * @param {Date} now
   * @returns {number} collectorId
   */
  async processDevice(device, userId, now) {
    const [existing] = await sequelize.query(
      `SELECT id FROM collectors WHERE user_id = ? AND name = ? LIMIT 1`,
      { replacements: [userId, device.name], type: sequelize.QueryTypes.SELECT }
    );

    let collectorId;
    if (existing) {
      collectorId = existing.id;
      await sequelize.query(
        `UPDATE collectors 
         SET voltage_mv = ?, last_online = ?, status = 'online', updated_at = ? 
         WHERE id = ?`,
        { replacements: [device.voltage_mv || null, now, now, collectorId] }
      );
    } else {
      const [result] = await sequelize.query(
        `INSERT INTO collectors 
         (user_id, name, location_name, latitude, longitude, voltage_mv, last_online, status, created_at, updated_at) 
         VALUES (?, ?, NULL, NULL, NULL, ?, ?, 'online', ?, ?)`,
        { replacements: [userId, device.name, device.voltage_mv || null, now, now, now] }
      );
      collectorId = result && result.insertId ? result.insertId : null;
      logger.info(`[Parser] Created new collector "${device.name}" (id=${collectorId}) for user ${userId}`);
    }

    // 推送采集器更新事件
    this.emit('collector:update', {
      userId,
      collector: {
        id: collectorId,
        name: device.name,
        voltage_mv: device.voltage_mv,
        status: 'online',
        last_online: now
      }
    });

    return collectorId;
  }

  /**
   * 处理单个slave及其数据点
   * @param {Object} slaveData - 提取后的slave数据
   * @param {number} collectorId
   * @param {number} userId
   * @param {boolean} storeEnabled
   * @param {Date} now
   * @param {string} rawJson - 原始JSON字符串
   * @param {number} port
   */
  async processSlave(slaveData, collectorId, userId, storeEnabled, now, rawJson, port) {
    // 查找或创建slave
    const [existingSlave] = await sequelize.query(
      `SELECT id FROM slaves WHERE collector_id = ? AND slave_key = ? LIMIT 1`,
      { replacements: [collectorId, slaveData.key], type: sequelize.QueryTypes.SELECT }
    );

    let slaveId;
    if (existingSlave) {
      slaveId = existingSlave.id;
      await sequelize.query(
        `UPDATE slaves 
         SET name = ?, online = ?, last_data_time = ?, updated_at = ? 
         WHERE id = ?`,
        { replacements: [slaveData.name, slaveData.online, now, now, slaveId] }
      );
    } else {
      const [result] = await sequelize.query(
        `INSERT INTO slaves 
         (collector_id, slave_key, name, online, last_data_time, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        { replacements: [collectorId, slaveData.key, slaveData.name, slaveData.online, now, now, now] }
      );
      slaveId = result && result.insertId ? result.insertId : null;
    }

    // 推送slave在线状态变更
    this.emit('device:status', {
      userId,
      collectorId,
      slaveId,
      slaveKey: slaveData.key,
      online: slaveData.online,
      lastDataTime: now
    });

    // 处理数据点
    const dataKeys = Object.keys(slaveData.data);
    if (dataKeys.length === 0) {
      return;
    }

    for (const pointKey of dataKeys) {
      const pointValue = slaveData.data[pointKey];

      // 只处理数值类型和布尔类型
      if (!this.isValidValue(pointValue)) {
        continue;
      }

      const normalizedValue = this.normalizeValue(pointValue);

      // 查找或创建data_point
      const [existingPoint] = await sequelize.query(
        `SELECT id FROM data_points WHERE slave_id = ? AND point_key = ? LIMIT 1`,
        { replacements: [slaveId, pointKey], type: sequelize.QueryTypes.SELECT }
      );

      let dataPointId;
      if (existingPoint) {
        dataPointId = existingPoint.id;
      } else {
        const [result] = await sequelize.query(
          `INSERT INTO data_points 
           (slave_id, point_key, point_name, unit, data_type, created_at, updated_at) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          { replacements: [slaveId, pointKey, pointKey, null, typeof normalizedValue, now, now] }
        );
        dataPointId = result && result.insertId ? result.insertId : null;
      }

      // 如果开启存储，加入批量写入缓冲区
      if (storeEnabled) {
        this.recordBuffer.push({
          user_id: userId,
          collector_id: collectorId,
          slave_id: slaveId,
          data_point_id: dataPointId,
          value: normalizedValue,
          raw_json: rawJson,
          record_time: now,
          source: `tcp:${port}`,
          created_at: now,
          updated_at: now
        });

        this.scheduleFlush();
      }

      // 推送实时数据事件
      this.emit('data:new', {
        userId,
        collectorId,
        slaveId,
        dataPointId,
        pointKey,
        pointName: pointKey,
        value: normalizedValue,
        unit: null,
        recordTime: now,
        source: `tcp:${port}`
      });
    }
  }

  /**
   * 判断值是否有效（支持数字、布尔、字符串形式的数字）
   * @param {*} value
   * @returns {boolean}
   */
  isValidValue(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === 'number') return true;
    if (typeof value === 'boolean') return true;
    if (typeof value === 'string' && !isNaN(parseFloat(value)) && isFinite(value)) return true;
    return false;
  }

  /**
   * 将值归一化为数字或字符串
   * @param {*} value
   * @returns {number|string}
   */
  normalizeValue(value) {
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (typeof value === 'string') {
      const num = parseFloat(value);
      if (!isNaN(num) && isFinite(num)) return num;
    }
    return value;
  }

  /**
   * 安排批量写入刷新
   */
  scheduleFlush() {
    if (this.bufferTimer) return;

    if (this.recordBuffer.length >= this.bufferMaxSize) {
      this.flushRecords().catch((err) => {
        logger.error(`[Parser] Immediate flush error: ${err.message}`);
      });
      return;
    }

    this.bufferTimer = setTimeout(() => {
      this.bufferTimer = null;
      this.flushRecords().catch((err) => {
        logger.error(`[Parser] Scheduled flush error: ${err.message}`);
      });
    }, this.bufferMaxWaitMs);
  }

  /**
   * 立即刷新批量写入缓冲区
   */
  async flushRecords() {
    if (this.recordBuffer.length === 0) return;

    const batch = this.recordBuffer.splice(0, this.recordBuffer.length);
    if (this.bufferTimer) {
      clearTimeout(this.bufferTimer);
      this.bufferTimer = null;
    }

    try {
      const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      const values = batch.flatMap((r) => [
        r.user_id,
        r.collector_id,
        r.slave_id,
        r.data_point_id,
        r.value,
        r.raw_json,
        r.record_time,
        r.source,
        r.created_at,
        r.updated_at
      ]);

      await sequelize.query(
        `INSERT INTO data_records 
         (user_id, collector_id, slave_id, data_point_id, value, raw_json, record_time, source, created_at, updated_at) 
         VALUES ${placeholders}`,
        { replacements: values }
      );

      logger.info(`[Parser] Flushed ${batch.length} records to database`);
    } catch (err) {
      logger.error(`[Parser] Batch insert error: ${err.message}`);
      // 失败时重新放回缓冲区（保留最近500条防止内存溢出）
      this.recordBuffer.unshift(...batch);
      if (this.recordBuffer.length > 500) {
        this.recordBuffer = this.recordBuffer.slice(-500);
        logger.warn(`[Parser] Record buffer truncated to 500 items`);
      }
    }
  }

  /**
   * 通过 Socket.IO 推送事件
   * @param {string} event - 事件名
   * @param {Object} payload - 数据负载
   */
  emit(event, payload) {
    if (this.socket && this.socket.connected) {
      this.socket.emit(event, payload);
    }
  }

  /**
   * 推送设备在线状态变更（由TcpService调用）
   * @param {number} userId
   * @param {string} status - online | offline
   * @param {Object} meta - 附加信息
   */
  emitDeviceStatus(userId, status, meta = {}) {
    this.emit('device:status', {
      userId,
      status,
      ...meta,
      time: new Date()
    });
  }

  /**
   * 清空用户缓存（当用户配置变更时调用）
   * @param {number} userId
   */
  invalidateUserCache(userId) {
    this.userStoreCache.delete(userId);
    logger.info(`[Parser] Invalidated store cache for user ${userId}`);
  }

  /**
   * 优雅关闭：刷新剩余缓冲区，断开Socket.IO
   */
  async shutdown() {
    logger.info(`[Parser] Shutting down, flushing ${this.recordBuffer.length} remaining records`);
    await this.flushRecords();

    if (this.socket) {
      this.socket.disconnect();
    }
  }
}

module.exports = ParserService;
