# IoT数据可视化平台 - Windows 部署指南

**文档版本**: V1.0  
**更新日期**: 2026年6月7日  

---

## 目录

1. [环境准备](#一环境准备)
2. [数据库安装与配置](#二数据库安装与配置)
3. [项目部署](#三项目部署)
4. [服务启动](#四服务启动)
5. [Nginx配置（可选）](#五nginx配置可选)
6. [防火墙配置](#六防火墙配置)
7. [开机自启配置](#七开机自启配置)
8. [验证测试](#八验证测试)
9. [常见问题](#九常见问题)

---

## 一、环境准备

### 1.1 所需软件清单

| 软件 | 版本要求 | 下载地址 | 用途 |
|------|---------|---------|------|
| Node.js | 18.x LTS | https://nodejs.org/ | 运行后端服务 |
| MySQL | 8.0+ | https://dev.mysql.com/downloads/installer/ | 数据存储 |
| Redis | 5.0+ (Windows版) | https://github.com/tporadowski/redis/releases | 缓存/会话 |
| Nginx | 1.24+ (Windows版) | https://nginx.org/en/download.html | Web服务器/反向代理 |
| Git | 最新版 | https://git-scm.com/download/win | 代码管理 |

### 1.2 Node.js 安装

1. 访问 https://nodejs.org/ 下载 **Node.js 18.x LTS** Windows安装包
2. 双击安装，全程点击 **Next**（建议勾选"Add to PATH"）
3. 安装完成后，打开 **CMD** 或 **PowerShell** 验证：

```cmd
node -v
npm -v
```

应显示类似：
```
v18.20.0
10.5.0
```

### 1.3 MySQL 安装

**方案A：使用 MySQL Installer（推荐）**

1. 下载 https://dev.mysql.com/downloads/installer/
2. 选择 **Server only** 安装类型
3. 设置 root 密码（记住这个密码，后面要用）
4. 配置服务名称为 `MySQL80`，设置为自动启动

**方案B：使用 XAMPP（更简单）**

1. 下载 https://www.apachefriends.org/
2. 安装时只勾选 **MySQL** 和 **phpMyAdmin**
3. 通过 XAMPP Control Panel 启动 MySQL

**验证安装：**

```cmd
mysql -u root -p
```

输入密码后进入 MySQL 命令行即表示成功。

### 1.4 Redis 安装（Windows版）

1. 访问 https://github.com/tporadowski/redis/releases
2. 下载 `Redis-x64-5.0.14.1.msi` 安装包
3. 双击安装，勾选"Add to PATH"
4. 安装完成后，Redis服务会自动运行

**验证安装：**

```cmd
redis-cli ping
```

返回 `PONG` 即表示成功。

### 1.5 Nginx 安装（Windows版）

1. 访问 https://nginx.org/en/download.html
2. 下载 Stable version 的 Windows 版本
3. 解压到 `C:\nginx\` 目录

**验证安装：**

```cmd
cd C:\nginx
start nginx
```

浏览器访问 http://localhost 看到 "Welcome to nginx!" 即成功。

---

## 二、数据库安装与配置

### 2.1 创建数据库

打开 CMD，执行以下命令：

```cmd
mysql -u root -p
```

输入 root 密码后，在 MySQL 命令行中执行：

```sql
CREATE DATABASE iot_platform DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

### 2.2 导入数据表

进入项目目录，执行初始化脚本：

```cmd
cd F:\WEB\web1\iot-platform
cd database
mysql -u root -p iot_platform < init.sql
```

输入 root 密码，等待导入完成。

### 2.3 验证数据导入

```cmd
mysql -u root -p
```

```sql
USE iot_platform;
SHOW TABLES;
SELECT * FROM users;
```

应看到 7 张表，以及一条 admin 用户记录。

---

## 三、项目部署

### 3.1 进入后端目录

```cmd
cd F:\WEB\web1\iot-platform\server
```

### 3.2 安装后端依赖

```cmd
npm install
```

等待安装完成（约 1-3 分钟，取决于网络）。

### 3.3 配置环境变量

复制示例配置文件：

```cmd
copy .env.example .env
```

用记事本或 VS Code 编辑 `.env` 文件：

```env
NODE_ENV=production
PORT=3000

# 数据库配置（修改为你的实际密码）
DB_HOST=localhost
DB_PORT=3306
DB_NAME=iot_platform
DB_USER=root
DB_PASSWORD=你的MySQL密码

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT配置（建议修改为一个随机字符串）
JWT_SECRET=your_random_secret_key_change_this_in_production
JWT_EXPIRES_IN=24h

# TCP配置
TCP_PORT_START=9001
TCP_PORT_END=9999
MAX_TCP_CONNECTIONS_PER_PORT=50
TCP_RESTART_DELAY=5000
USER_POLL_INTERVAL_MS=30000

# Socket.IO
SOCKET_IO_URL=http://localhost:3000

# 日志配置
LOG_LEVEL=info

# 上传配置
UPLOAD_MAX_SIZE=10485760
UPLOAD_DIR=./uploads

# CORS
CORS_ORIGIN=*
```

**重点修改项：**
- `DB_PASSWORD`：改为你的 MySQL root 密码
- `JWT_SECRET`：改为一个随机长字符串（用于Token签名）

### 3.4 创建必要目录

```cmd
mkdir logs
mkdir uploads
```

### 3.5 安装前端依赖并构建

```cmd
cd F:\WEB\web1\iot-platform\web
npm install
npm run build
```

构建完成后，`dist/` 目录即为生产环境前端文件。

---

## 四、服务启动

### 4.1 方式一：直接启动（开发/测试）

**启动 API 服务（第一个 CMD 窗口）：**

```cmd
cd F:\WEB\web1\iot-platform\server
node app.js
```

看到以下输出即表示成功：
```
Server is running on port 3000
API Base URL: http://localhost:3000/api/v1
```

**启动 TCP 服务（第二个 CMD 窗口）：**

```cmd
cd F:\WEB\web1\iot-platform\server
node tcp-server.js
```

看到以下输出即表示成功：
```
TCP Server is running
Loaded X users with TCP ports
```

**保持两个窗口都打开**，不要关闭。

### 4.2 方式二：PM2 进程管理（生产环境推荐）

#### 安装 PM2

```cmd
npm install -g pm2
```

#### 使用 PM2 启动服务

```cmd
cd F:\WEB\web1\iot-platform\server
pm2 start ecosystem.config.js
```

#### 查看运行状态

```cmd
pm2 status
pm2 logs
```

#### 常用 PM2 命令

```cmd
pm2 stop all              # 停止所有服务
pm2 restart all           # 重启所有服务
pm2 delete all            # 删除所有服务
pm2 logs iot-api          # 查看API日志
pm2 logs iot-tcp          # 查看TCP日志
pm2 monit                 # 实时监控
```

#### 设置开机自启

```cmd
pm2 startup windows
pm2 save
```

执行 `pm2 startup windows` 后，按提示复制并运行生成的命令，然后执行 `pm2 save`。

---

## 五、Nginx 配置（可选）

如果不使用 Nginx，可以直接通过 `http://localhost:3000` 访问 API，前端通过 `npm run dev` 或 `npm run preview` 运行。

### 5.1 配置 Nginx

编辑 `C:\nginx\conf\nginx.conf`，在 `http` 块内添加：

```nginx
server {
    listen 80;
    server_name localhost;

    # 前端静态文件
    location / {
        root F:/WEB/web1/iot-platform/web/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:3000/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket代理
    location /socket.io/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

**注意**：Windows 路径使用斜杠 `/` 或双反斜杠 `\\`。

### 5.2 重启 Nginx

```cmd
cd C:\nginx
nginx -s reload
```

### 5.3 访问系统

浏览器打开 http://localhost

---

## 六、防火墙配置

### 6.1 放行 TCP 端口范围

Windows 需要放行 9001-9999 端口供设备接入：

**方式一：通过 Windows 防火墙 GUI**

1. 打开 **Windows 安全中心** → **防火墙和网络保护**
2. 点击 **高级设置**
3. 左侧点击 **入站规则** → 右侧点击 **新建规则**
4. 选择 **端口** → 下一步
5. 选择 **TCP**，输入端口范围：`9001-9999`
6. 选择 **允许连接** → 下一步
7. 勾选所有配置文件（域/专用/公用）→ 下一步
8. 名称填写：`IoT TCP Ports` → 完成

**方式二：通过 PowerShell 命令（管理员）**

```powershell
# 放行 TCP 9001-9999
New-NetFirewallRule -DisplayName "IoT TCP Ports" -Direction Inbound -Protocol TCP -LocalPort 9001-9999 -Action Allow

# 放行 HTTP 80 和 API 3000（如需要）
New-NetFirewallRule -DisplayName "IoT API" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
```

### 6.2 验证端口是否开放

```cmd
netstat -an | findstr "9001"
```

如果看到 `LISTENING` 状态，表示端口已开放。

---

## 七、开机自启配置

### 方案一：PM2 开机自启（推荐）

```cmd
pm2 startup windows
pm2 save
```

### 方案二：Windows 任务计划程序

1. 打开 **任务计划程序**（搜索 `taskschd.msc`）
2. 右侧点击 **创建基本任务**
3. 名称：`IoT Platform API`
4. 触发器：**当计算机启动时**
5. 操作：**启动程序**
6. 程序：`C:\Program Files\nodejs\node.exe`
7. 参数：`F:\WEB\web1\iot-platform\server\app.js`
8. 勾选 **使用最高权限运行**
9. 完成

重复上述步骤创建 TCP 服务的任务：
- 名称：`IoT Platform TCP`
- 参数：`F:\WEB\web1\iot-platform\server\tcp-server.js`

### 方案三：NSSM 服务封装（最稳定）

1. 下载 NSSM：https://nssm.cc/download
2. 解压到 `C:\nssm\`

**注册 API 服务：**

```cmd
C:\nssm\win64\nssm.exe install IoT-API
```

在弹出的窗口中：
- Path：`C:\Program Files\nodejs\node.exe`
- Startup directory：`F:\WEB\web1\iot-platform\server`
- Arguments：`app.js`

点击 **Install service**

**注册 TCP 服务：**

```cmd
C:\nssm\win64\nssm.exe install IoT-TCP
```

- Path：`C:\Program Files\nodejs\node.exe`
- Startup directory：`F:\WEB\web1\iot-platform\server`
- Arguments：`tcp-server.js`

**启动服务：**

```cmd
net start IoT-API
net start IoT-TCP
```

**设置开机自启：**

```cmd
sc config IoT-API start= auto
sc config IoT-TCP start= auto
```

---

## 八、验证测试

### 8.1 登录测试

浏览器访问 http://localhost:3000（或配置了Nginx则访问 http://localhost）

使用默认账号登录：
- 用户名：`admin`
- 密码：`admin123`

### 8.2 TCP 数据接收测试

**方式一：使用 Telnet**

```cmd
telnet localhost 9001
```

然后输入（按回车）：
```json
{"device":{"name":"Collector-1","voltage_mv":3037},"s1":{"name":"Slave-1","online":1,"data":{"Data-1":25.5}}}
```

**方式二：使用 PowerShell**

```powershell
$client = New-Object System.Net.Sockets.TcpClient("localhost", 9001)
$stream = $client.GetStream()
$writer = New-Object System.IO.StreamWriter($stream)
$writer.WriteLine('{"device":{"name":"Collector-1","voltage_mv":3037},"s1":{"name":"Slave-1","online":1,"data":{"Data-1":25.5}}}')
$writer.Flush()
```

**方式三：使用 Node.js 测试脚本**

创建 `test-tcp.js`：

```javascript
const net = require('net');

const client = new net.Socket();
client.connect(9001, 'localhost', () => {
  console.log('Connected');
  client.write(JSON.stringify({
    device: { name: 'Collector-1', voltage_mv: 3037 },
    s1: { name: 'Slave-1', online: 1, data: { 'Data-1': 25.5 } }
  }) + '\n');
});

client.on('data', (data) => {
  console.log('Received:', data.toString());
});

client.on('close', () => {
  console.log('Connection closed');
});
```

运行：
```cmd
node test-tcp.js
```

### 8.3 验证数据入库

```cmd
mysql -u root -p
```

```sql
USE iot_platform;
SELECT * FROM data_records ORDER BY record_time DESC LIMIT 5;
```

如果能看到刚才发送的数据，说明 TCP 接收和解析都正常工作。

---

## 九、常见问题

### Q1: `node` 命令找不到

**原因**：Node.js 没有添加到系统 PATH。  
**解决**：重新安装 Node.js，勾选 "Add to PATH"，或手动添加 `C:\Program Files\nodejs\` 到环境变量 PATH。

### Q2: MySQL 连接失败 `ECONNREFUSED`

**原因**：MySQL 服务未启动或配置错误。  
**解决**：
```cmd
# 检查MySQL服务状态
sc query MySQL80

# 启动MySQL服务
net start MySQL80
```

### Q3: Redis 连接失败

**原因**：Redis 服务未启动。  
**解决**：
```cmd
# 启动Redis服务
redis-server --service-start

# 或检查服务状态
sc query Redis
```

### Q4: TCP 端口无法连接

**原因**：Windows 防火墙阻止了端口。  
**解决**：按照第六章配置防火墙入站规则。

### Q5: 前端页面空白或 404

**原因**：前端构建失败或路径配置错误。  
**解决**：
```cmd
cd F:\WEB\web1\iot-platform\web
npm run build
```

检查 `dist/` 目录是否存在 `index.html`。

### Q6: PM2 无法开机自启

**原因**：Windows 权限问题。  
**解决**：使用管理员权限运行 CMD，或改用 NSSM 方案（第七章方案三）。

### Q7: 上传文件失败

**原因**：`uploads` 目录不存在或没有写入权限。  
**解决**：
```cmd
cd F:\WEB\web1\iot-platform\server
mkdir uploads
```

确保运行服务的用户对该目录有读写权限。

### Q8: Socket.IO 实时数据不更新

**原因**：WebSocket 被防火墙或代理阻止。  
**解决**：
1. 确保防火墙放行 3000 端口
2. 如果使用 Nginx，确认配置中包含 WebSocket 代理配置
3. 浏览器 F12 → Network → WS 查看 WebSocket 连接状态

---

## 附录：一键启动脚本

创建 `start-all.bat` 放在桌面，方便一键启动：

```batch
@echo off
chcp 65001 >nul
echo ========================================
echo    IoT 数据可视化平台 - 启动脚本
echo ========================================
echo.

:: 启动 MySQL（如果未运行）
sc query MySQL80 | find "RUNNING" >nul
if errorlevel 1 (
    echo [1/5] 启动 MySQL...
    net start MySQL80
) else (
    echo [1/5] MySQL 已运行
)

:: 启动 Redis（如果未运行）
sc query Redis | find "RUNNING" >nul
if errorlevel 1 (
    echo [2/5] 启动 Redis...
    redis-server --service-start
) else (
    echo [2/5] Redis 已运行
)

:: 启动 API 服务
echo [3/5] 启动 API 服务...
start "IoT API" cmd /k "cd /d F:\WEB\web1\iot-platform\server && node app.js"

:: 等待2秒
timeout /t 2 /nobreak >nul

:: 启动 TCP 服务
echo [4/5] 启动 TCP 服务...
start "IoT TCP" cmd /k "cd /d F:\WEB\web1\iot-platform\server && node tcp-server.js"

:: 启动 Nginx（如果已安装）
if exist "C:\nginx\nginx.exe" (
    echo [5/5] 启动 Nginx...
    cd /d C:\nginx
    start nginx
) else (
    echo [5/5] Nginx 未安装，跳过
)

echo.
echo ========================================
echo    所有服务已启动！
echo    访问: http://localhost
echo    账号: admin / admin123
echo ========================================
pause
```

---

**文档结束**
