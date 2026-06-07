# IoT数据可视化平台 - 协调规范

## 项目概述
构建一个完整的IoT数据可视化平台，支持TCP透传JSON数据接收和传统文件上传，包含用户/管理员权限管理、地图展示、数据管理等功能。

## 技术栈
- **后端**: Node.js 18 + Express + MySQL 8 + Redis + Socket.IO
- **前端**: Vue 3 + Vite + Element Plus + ECharts + Leaflet
- **部署**: 宝塔面板 + Nginx + PM2

## 项目目录
```
F:/WEB/web1/iot-platform/
├── server/          # 后端服务
│   ├── app.js       # Express主入口 (端口3000)
│   ├── tcp-server.js # TCP服务器 (端口9001-9999)
│   ├── config/      # 配置文件
│   ├── models/      # Sequelize模型
│   ├── routes/      # Express路由
│   ├── controllers/ # 控制器
│   ├── middleware/  # 中间件
│   ├── services/    # 业务逻辑
│   └── utils/       # 工具函数
├── web/             # 前端Vue3
│   ├── src/
│   │   ├── main.js
│   │   ├── App.vue
│   │   ├── router/    # 路由配置
│   │   ├── store/     # Pinia状态管理
│   │   ├── api/       # API封装
│   │   ├── views/     # 页面
│   │   │   ├── login/
│   │   │   ├── admin/   # 管理员页面
│   │   │   └── user/    # 用户页面
│   │   └── components/  # 公共组件
│   ├── index.html
│   └── vite.config.js
└── database/
    └── init.sql       # 数据库初始化脚本
```

## 共享契约

### 数据库模型 (Sequelize)
所有模型使用统一的数据库配置，表名和字段名见 database/init.sql

### API路由规范
- 基础路径: `/api/v1`
- 认证: Bearer Token (JWT)
- 响应格式: `{ code, message, data }`

### 关键路由
| 路由 | 方法 | 说明 | 权限 |
|------|------|------|------|
| /api/v1/auth/login | POST | 登录 | 公开 |
| /api/v1/auth/profile | GET | 获取用户信息 | 需登录 |
| /api/v1/admin/users | GET/POST | 用户管理 | admin |
| /api/v1/admin/users/:id | PUT/DELETE | 用户操作 | admin |
| /api/v1/data/collectors | GET | 采集器列表 | admin/user |
| /api/v1/data/records | GET | 数据记录 | admin/user |
| /api/v1/data/upload | POST | 文件上传 | admin/user |
| /api/v1/data/export | GET | 数据导出 | admin/user |
| /api/v1/data/dashboard | GET | 仪表盘数据 | admin/user |

### TCP报文格式
```json
{"device":{"name":"Collector-1","voltage_mv":3037},"s1":{"name":"Slave-1","online":1,"data":{"Data-1":0.0000}}}
```
- device.name: 设备名称
- device.voltage_mv: 设备电压
- s1/s2/...: 通道，name为通道名，online为在线状态，data为数据点

### Socket.IO事件
- `connection`: 连接认证
- `data:new`: 新数据推送
- `device:status`: 设备状态变更

### 前端路由
| 路由 | 页面 | 权限 |
|------|------|------|
| /login | 登录页 | 公开 |
| /admin/dashboard | 管理员仪表盘 | admin |
| /admin/users | 用户管理 | admin |
| /admin/devices | 设备管理 | admin |
| /user/dashboard | 用户仪表盘 | user |
| /user/data | 数据列表 | user |
| /user/map | 地图展示 | user |
| /user/upload | 数据上传 | user |
| /user/settings | 个人设置 | user |

## 任务分配

### Worker 1: 后端API服务
负责: Express应用、认证、用户管理、数据管理API、数据库模型
文件范围: server/app.js, server/models/*, server/routes/*, server/controllers/*, server/middleware/*, server/config/*, server/utils/*

### Worker 2: TCP服务器 + 数据解析
负责: TCP多端口监听、JSON报文解析、数据存储、Socket.IO实时推送
文件范围: server/tcp-server.js, server/services/tcp-service.js, server/services/parser-service.js

### Worker 3: 前端Vue3应用
负责: 所有前端页面、路由、状态管理、API调用、地图、图表
文件范围: web/src/*, web/index.html

## 环境变量 (.env)
```
NODE_ENV=production
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=iot_platform
DB_USER=iot_user
DB_PASSWORD=your_password
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your_random_secret_key
JWT_EXPIRES_IN=24h
TCP_PORT_START=9001
TCP_PORT_END=9999
```
