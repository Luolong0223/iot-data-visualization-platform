# IoT数据可视化平台

## 项目简介

IoT数据可视化平台是一个支持TCP透传JSON数据接收和传统文件上传的数据管理与展示系统。

## 功能特性

- **双模式数据接入**: TCP透传实时接收 + 传统文件上传
- **JSON报文解析**: 自动解析设备→通道→数据点层级结构
- **用户权限管理**: 管理员/普通用户双角色
- **独立TCP端口**: 每个用户分配独立接入端口
- **数据隔离**: 不同用户数据完全隔离
- **地图展示**: Leaflet地图显示设备位置分布
- **实时推送**: Socket.IO实时数据推送
- **数据导出**: 支持CSV格式导出

## 技术栈

### 后端
- Node.js 18 + Express
- MySQL 8 + Sequelize ORM
- Redis (缓存/会话)
- Socket.IO (实时通信)
- JWT (认证)

### 前端
- Vue 3 + Vite
- Element Plus (UI组件)
- ECharts (图表)
- Leaflet (地图)
- Socket.IO Client

## 项目结构

```
iot-platform/
├── server/          # 后端服务
│   ├── app.js       # Express主入口
│   ├── tcp-server.js # TCP服务器
│   ├── models/      # 数据库模型
│   ├── routes/      # API路由
│   ├── controllers/ # 控制器
│   ├── services/    # 业务逻辑
│   └── ...
├── web/             # 前端应用
│   ├── src/
│   │   ├── views/   # 页面组件
│   │   ├── api/     # API封装
│   │   ├── store/   # 状态管理
│   │   └── ...
│   └── dist/        # 构建产物
└── database/
    └── init.sql     # 数据库初始化脚本
```

## 快速开始

### 1. 环境要求
- Node.js >= 18
- MySQL 8.0+
- Redis 7.0+

### 2. 数据库初始化
```bash
mysql -u root -p < database/init.sql
```

### 3. 后端部署
```bash
cd server
cp .env.example .env
# 编辑 .env 配置数据库连接信息
npm install
npm start        # 启动API服务
npm run tcp      # 启动TCP服务（另一个终端）
```

### 4. 前端部署
```bash
cd web
npm install
npm run build
# 将 dist/ 目录部署到Nginx
```

### 5. PM2部署（生产环境）
```bash
cd server
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 默认账号

- **管理员**: admin / admin123

## TCP数据接入

每个用户分配独立的TCP端口（默认范围9001-9999）。

### 报文格式
```json
{"device":{"name":"Collector-1","voltage_mv":3037},"s1":{"name":"Slave-1","online":1,"data":{"Data-1":0.0000}}}
```

### 连接示例
```bash
telnet your-domain.com 9001
# 然后发送JSON报文（以换行符结尾）
```

## 宝塔面板部署

1. 安装Node.js、MySQL、Redis、Nginx
2. 上传代码到 `/www/wwwroot/iot-platform/`
3. 导入数据库 `database/init.sql`
4. 配置Nginx（参考 `deploy/nginx.conf`）
5. 放行TCP端口范围 9001-9999
6. 使用PM2管理Node.js进程

## 许可证

MIT
