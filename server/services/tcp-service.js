const net = require('net');
const logger = require('../utils/logger');

/**
 * TCP服务器管理类
 * 维护端口到服务器的映射，处理客户端连接、粘包、并发控制等
 */
class TcpService {
  /**
   * @param {ParserService} parserService - JSON解析服务实例
   * @param {Object} options - 配置选项
   */
  constructor(parserService, options = {}) {
    this.parserService = parserService;
    this.servers = new Map();      // port -> net.Server
    this.connections = new Map();  // port -> Set<net.Socket>
    this.userPorts = new Map();    // port -> { userId, remoteInfo }
    this.maxConnectionsPerPort = options.maxConnectionsPerPort || 50;
    this.restartDelay = options.restartDelay || 5000;
    this.maxRestartAttempts = options.maxRestartAttempts || 10;
    this.restartAttempts = new Map(); // port -> number
  }

  /**
   * 启动指定端口的TCP监听
   * @param {number} port - 监听端口
   * @param {number} userId - 关联用户ID
   */
  async startPort(port, userId) {
    if (this.servers.has(port)) {
      logger.warn(`[TCP] Port ${port} already listening, skipping start`);
      return;
    }

    const server = net.createServer((socket) => {
      this.handleConnection(socket, port, userId);
    });

    server.on('error', (err) => {
      logger.error(`[TCP] Server error on port ${port}: ${err.message}`);
      this.scheduleRestart(port, userId);
    });

    server.on('close', () => {
      logger.info(`[TCP] Server on port ${port} closed`);
    });

    return new Promise((resolve, reject) => {
      server.listen(port, () => {
        logger.info(`[TCP] Server listening on port ${port} for user ${userId}`);
        this.servers.set(port, server);
        this.connections.set(port, new Set());
        this.userPorts.set(port, { userId, startTime: new Date() });
        this.restartAttempts.set(port, 0);
        resolve();
      });

      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          logger.error(`[TCP] Port ${port} already in use`);
        }
        reject(err);
      });
    });
  }

  /**
   * 处理新客户端连接
   * @param {net.Socket} socket - TCP套接字
   * @param {number} port - 监听端口
   * @param {number} userId - 关联用户ID
   */
  handleConnection(socket, port, userId) {
    const connections = this.connections.get(port);
    if (!connections) {
      socket.destroy();
      return;
    }

    // 并发连接控制
    if (connections.size >= this.maxConnectionsPerPort) {
      logger.warn(`[TCP] Max connections (${this.maxConnectionsPerPort}) reached for port ${port}, rejecting ${socket.remoteAddress}:${socket.remotePort}`);
      socket.end('ERROR: Max connections reached\n');
      return;
    }

    connections.add(socket);
    const clientKey = `${socket.remoteAddress}:${socket.remotePort}`;
    logger.info(`[TCP] New connection on port ${port} from ${clientKey} (total: ${connections.size})`);

    // 推送设备在线状态
    this.parserService.emitDeviceStatus(userId, 'online', { port, clientKey });

    // 维护接收缓冲区处理粘包
    let buffer = '';

    socket.on('data', (data) => {
      try {
        buffer += data.toString('utf-8');
        const packets = this.extractPackets(buffer);
        buffer = packets.remainder;

        for (const packet of packets.messages) {
          this.parserService.parse(packet, userId, port, socket.remoteAddress).catch((err) => {
            logger.error(`[TCP] Parser error for user ${userId}: ${err.message}`);
          });
        }
      } catch (err) {
        logger.error(`[TCP] Data handling error on port ${port}: ${err.message}`);
      }
    });

    socket.on('close', (hadError) => {
      connections.delete(socket);
      logger.info(`[TCP] Connection closed on port ${port} from ${clientKey} (hadError: ${hadError}, remaining: ${connections.size})`);
      this.parserService.emitDeviceStatus(userId, 'offline', { port, clientKey });
    });

    socket.on('error', (err) => {
      logger.error(`[TCP] Socket error on port ${port} from ${clientKey}: ${err.message}`);
      connections.delete(socket);
    });

    // 设置超时（30分钟无数据则断开）
    socket.setTimeout(30 * 60 * 1000);
    socket.on('timeout', () => {
      logger.warn(`[TCP] Socket timeout on port ${port} from ${clientKey}, closing`);
      socket.end();
    });
  }

  /**
   * 从缓冲区提取完整报文
   * 方案1：按换行符分割（推荐）
   * 方案2：找不到换行符时，尝试JSON对象边界匹配（fallback）
   * @param {string} buffer - 当前缓冲区内容
   * @returns {{ messages: string[], remainder: string }}
   */
  extractPackets(buffer) {
    const messages = [];
    let remainder = buffer;

    // 方案1：按换行符分割
    while (true) {
      const idx = remainder.indexOf('\n');
      if (idx === -1) break;

      const msg = remainder.substring(0, idx).trim();
      if (msg) {
        messages.push(msg);
      }
      remainder = remainder.substring(idx + 1);
    }

    // 方案2：fallback - 如果剩余数据较长且无换行符，尝试JSON边界匹配
    if (remainder.length > 0 && messages.length === 0) {
      const jsonMatch = this.extractJsonObject(remainder);
      if (jsonMatch) {
        messages.push(jsonMatch.json);
        remainder = jsonMatch.remainder;
      } else if (remainder.length > 65536) {
        // 防止缓冲区无限增长，超过64KB且无有效JSON时清空
        logger.warn(`[TCP] Buffer overflow (${remainder.length} bytes), clearing buffer`);
        remainder = '';
      }
    }

    return { messages, remainder };
  }

  /**
   * 尝试从字符串中提取一个完整的JSON对象
   * @param {string} str - 输入字符串
   * @returns {{ json: string, remainder: string } | null}
   */
  extractJsonObject(str) {
    let depth = 0;
    let start = -1;
    let inString = false;
    let escape = false;

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];

      if (inString) {
        if (escape) {
          escape = false;
          continue;
        }
        if (ch === '\\') {
          escape = true;
          continue;
        }
        if (ch === '"') {
          inString = false;
        }
        continue;
      }

      if (ch === '"') {
        inString = true;
        continue;
      }

      if (ch === '{') {
        if (depth === 0) start = i;
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0 && start !== -1) {
          return {
            json: str.substring(start, i + 1),
            remainder: str.substring(i + 1)
          };
        }
      }
    }

    return null;
  }

  /**
   * 停止指定端口的TCP监听
   * @param {number} port - 监听端口
   */
  stopPort(port) {
    const server = this.servers.get(port);
    if (!server) {
      logger.warn(`[TCP] Port ${port} is not listening, skipping stop`);
      return;
    }

    // 断开所有连接
    const connections = this.connections.get(port);
    if (connections) {
      for (const socket of connections) {
        socket.destroy();
      }
      connections.clear();
    }

    server.close((err) => {
      if (err) {
        logger.error(`[TCP] Error stopping port ${port}: ${err.message}`);
      } else {
        logger.info(`[TCP] Server on port ${port} stopped`);
      }
    });

    this.servers.delete(port);
    this.connections.delete(port);
    this.userPorts.delete(port);
    this.restartAttempts.delete(port);
  }

  /**
   * 安排自动重启
   * @param {number} port - 监听端口
   * @param {number} userId - 关联用户ID
   */
  scheduleRestart(port, userId) {
    this.stopPort(port);

    const attempts = this.restartAttempts.get(port) || 0;
    if (attempts >= this.maxRestartAttempts) {
      logger.error(`[TCP] Max restart attempts reached for port ${port}, giving up`);
      return;
    }

    this.restartAttempts.set(port, attempts + 1);
    const delay = Math.min(this.restartDelay * (attempts + 1), 60000);

    logger.info(`[TCP] Scheduling restart for port ${port} in ${delay}ms (attempt ${attempts + 1})`);

    setTimeout(() => {
      this.startPort(port, userId).catch((err) => {
        logger.error(`[TCP] Failed to restart port ${port}: ${err.message}`);
      });
    }, delay);
  }

  /**
   * 获取当前所有监听端口的状态
   * @returns {Object[]}
   */
  getStatus() {
    const status = [];
    for (const [port, server] of this.servers.entries()) {
      const info = this.userPorts.get(port);
      const connections = this.connections.get(port);
      status.push({
        port,
        userId: info ? info.userId : null,
        listening: server.listening,
        connectionCount: connections ? connections.size : 0,
        startTime: info ? info.startTime : null
      });
    }
    return status;
  }

  /**
   * 停止所有TCP监听
   */
  async stopAll() {
    const ports = Array.from(this.servers.keys());
    logger.info(`[TCP] Stopping all ${ports.length} TCP servers`);
    for (const port of ports) {
      this.stopPort(port);
    }
  }
}

module.exports = TcpService;
