const redis = require('redis');
require('dotenv').config();

let client = null;

async function getRedisClient() {
  if (!client) {
    client = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379
      },
      password: process.env.REDIS_PASSWORD || undefined
    });
    client.on('error', (err) => console.error('Redis Client Error:', err));
    await client.connect();
  }
  return client;
}

module.exports = { getRedisClient };
