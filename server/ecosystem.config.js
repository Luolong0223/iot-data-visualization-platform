module.exports = {
  apps: [
    {
      name: 'iot-api',
      script: './app.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production'
      },
      log_file: './logs/api.log',
      error_file: './logs/api-error.log',
      out_file: './logs/api-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      max_memory_restart: '500M',
      restart_delay: 3000,
      max_restarts: 5,
      watch: false
    },
    {
      name: 'iot-tcp',
      script: './tcp-server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production'
      },
      log_file: './logs/tcp.log',
      error_file: './logs/tcp-error.log',
      out_file: './logs/tcp-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      max_memory_restart: '300M',
      restart_delay: 5000,
      max_restarts: 10,
      watch: false
    }
  ]
};
