require('dotenv').config();

const sequelize = require('./config/database');
const logger = require('./utils/logger');
const TcpService = require('./services/tcp-service');
const ParserService = require('./services/parser-service');

// 配置
const SOCKET_IO_URL = process.env.SOCKET_IO_URL || `http://localhost:${process.env.PORT || 3000}`;
const USER_POLL_INTERVAL_MS = parseInt(process.env.USER_POLL_INTERVAL_MS || '30000', 10);
const MAX_TCP_CONNECTIONS_PER_PORT = parseInt(process.env.MAX_TCP_CONNECTIONS_PER_PORT || '50', 10);
const TCP_RESTART_DELAY = parseInt(process.env.TCP_RESTART_DELAY || '5000', 10);

// 全局服务实例
let parserService = null;
let tcpService = null;
let pollTimer = null;
let isShuttingDown = false;

/**
 * 从数据库加载所有已分配TCP端口且状态正常的用户
 * @returns {Promise<Array<{id: number, tcp_port: number}>>}
 */
async function loadUserPorts() {
  try {
    const users = await sequelize.query(
      `SELECT id, tcp_port, store_enabled FROM users 
       WHERE tcp_port IS NOT NULL AND status = 1`,
      { type: sequelize.QueryTypes.SELECT }
    );
    return users;
  } catch (err) {
    logger.error(`[Main] Failed to load user ports: ${err.message}`);
    return [];
  }
}

/**
 * 对比当前运行端口与数据库配置，动态增删监听
 * @param {Array<{id: number, tcp_port: number}>} users
 */
async function syncPorts(users) {
  const desiredPorts = new Map(); // port -> userId
  for (const user of users) {
    const port = parseInt(user.tcp_port, 10);
    if (port > 0 && port < 65536) {
      desiredPorts.set(port, user.id);
    }
  }

  const currentPorts = Array.from(tcpService.servers.keys());

  // 停止不再需要的端口
  for (const port of currentPorts) {
    if (!desiredPorts.has(port)) {
      logger.info(`[Main] Port ${port} no longer assigned, stopping`);
      tcpService.stopPort(port);
    }
  }

  // 启动新分配的端口，或处理用户变更（同一端口换用户则重启）
  for (const [port, userId] of desiredPorts.entries()) {
    const currentInfo = tcpService.userPorts.get(port);
    if (!currentInfo) {
      // 新端口
      try {
        await tcpService.startPort(port, userId);
      } catch (err) {
        logger.error(`[Main] Failed to start port ${port} for user ${userId}: ${err.message}`);
      }
    } else if (currentInfo.userId !== userId) {
      // 端口所属用户变更，重启
      logger.info(`[Main] Port ${port} reassigned from user ${currentInfo.userId} to ${userId}, restarting`);
      tcpService.stopPort(port);
      try {
        await tcpService.startPort(port, userId);
      } catch (err) {
        logger.error(`[Main] Failed to restart port ${port} for user ${userId}: ${err.message}`);
      }
      // 清除旧用户缓存
      parserService.invalidateUserCache(currentInfo.userId);
    }
  }

  // 更新用户缓存（store_enabled可能变更）
  for (const user of users) {
    parserService.invalidateUserCache(user.id);
  }
}

/**
 * 主启动流程
 */
async function main() {
  logger.info('[Main] TCP Server starting...');
  logger.info(`[Main] Socket.IO target: ${SOCKET_IO_URL}`);

  // 测试数据库连接
  try {
    await sequelize.authenticate();
    logger.info('[Main] Database connected');
  } catch (err) {
    logger.error(`[Main] Database connection failed: ${err.message}`);
    process.exit(1);
  }

  // 初始化服务
  parserService = new ParserService(SOCKET_IO_URL, {
    bufferMaxSize: 100,
    bufferMaxWaitMs: 5000
  });

  tcpService = new TcpService(parserService, {
    maxConnectionsPerPort: MAX_TCP_CONNECTIONS_PER_PORT,
    restartDelay: TCP_RESTART_DELAY
  });

  // 首次加载并启动端口
  const users = await loadUserPorts();
  logger.info(`[Main] Loaded ${users.length} users with TCP ports`);
  await syncPorts(users);

  // 定时轮询用户配置变更
  pollTimer = setInterval(async () => {
    if (isShuttingDown) return;
    try {
      const latestUsers = await loadUserPorts();
      await syncPorts(latestUsers);
    } catch (err) {
      logger.error(`[Main] Poll error: ${err.message}`);
    }
  }, USER_POLL_INTERVAL_MS);

  logger.info('[Main] TCP Server is running');
}

/**
 * 优雅关闭
 */
async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info(`[Main] Received ${signal}, shutting down gracefully...`);

  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }

  if (tcpService) {
    await tcpService.stopAll();
  }

  if (parserService) {
    await parserService.shutdown();
  }

  try {
    await sequelize.close();
    logger.info('[Main] Database connection closed');
  } catch (err) {
    logger.error(`[Main] Error closing database: ${err.message}`);
  }

  logger.info('[Main] Shutdown complete');
  process.exit(0);
}

// 信号处理
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// 未捕获异常处理
process.on('uncaughtException', (err) => {
  logger.error(`[Main] Uncaught exception: ${err.message}`, err);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error(`[Main] Unhandled rejection at: ${promise}, reason: ${reason}`);
});

// 启动
main().catch((err) => {
  logger.error(`[Main] Startup error: ${err.message}`);
  process.exit(1);
});
