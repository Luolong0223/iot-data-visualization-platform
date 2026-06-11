-- IoT数据可视化平台 - 数据库初始化脚本
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS iot_platform DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE iot_platform;

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
    tcp_port INT UNIQUE,
    store_enabled TINYINT(1) NOT NULL DEFAULT 1,
    email VARCHAR(100),
    phone VARCHAR(20),
    status TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_role (role),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. 设备表 (Collectors)
CREATE TABLE IF NOT EXISTS collectors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    location_name VARCHAR(200),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    voltage_mv INT,
    last_online DATETIME,
    status TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_user_collector (user_id, name),
    INDEX idx_user_id (user_id),
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. 通道表 (Slaves)
CREATE TABLE IF NOT EXISTS slaves (
    id INT AUTO_INCREMENT PRIMARY KEY,
    collector_id INT NOT NULL,
    slave_key VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    online TINYINT(1) NOT NULL DEFAULT 0,
    last_data_time DATETIME,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (collector_id) REFERENCES collectors(id) ON DELETE CASCADE,
    UNIQUE KEY uk_collector_slave (collector_id, slave_key),
    INDEX idx_collector_id (collector_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. 数据点表
CREATE TABLE IF NOT EXISTS data_points (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slave_id INT NOT NULL,
    point_key VARCHAR(50) NOT NULL,
    point_name VARCHAR(100),
    unit VARCHAR(20),
    data_type VARCHAR(20) NOT NULL DEFAULT 'float',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (slave_id) REFERENCES slaves(id) ON DELETE CASCADE,
    UNIQUE KEY uk_slave_point (slave_id, point_key),
    INDEX idx_slave_id (slave_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. 数据记录表 (按月分区)
CREATE TABLE IF NOT EXISTS data_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    collector_id INT NOT NULL,
    slave_id INT NOT NULL,
    data_point_id INT NOT NULL,
    value DECIMAL(18, 4) NOT NULL,
    raw_json TEXT,
    record_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    source VARCHAR(20) NOT NULL DEFAULT 'tcp',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (collector_id) REFERENCES collectors(id) ON DELETE CASCADE,
    FOREIGN KEY (slave_id) REFERENCES slaves(id) ON DELETE CASCADE,
    FOREIGN KEY (data_point_id) REFERENCES data_points(id) ON DELETE CASCADE,
    INDEX idx_user_time (user_id, record_time),
    INDEX idx_collector_time (collector_id, record_time),
    INDEX idx_slave_time (slave_id, record_time),
    INDEX idx_record_time (record_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. 系统配置表
CREATE TABLE IF NOT EXISTS system_configs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    config_key VARCHAR(50) NOT NULL UNIQUE,
    config_value TEXT,
    description VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50),
    target_id INT,
    detail TEXT,
    ip_address VARCHAR(45),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入默认管理员账号 (密码: admin123, bcrypt加密)
-- 实际部署时请修改默认密码
INSERT INTO users (username, password, role, status, store_enabled) VALUES 
('admin', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYA.qGZvKG6G', 'admin', 1, 1)
ON DUPLICATE KEY UPDATE id=id;

-- 插入系统默认配置
INSERT INTO system_configs (config_key, config_value, description) VALUES
('tcp_port_start', '9001', 'TCP端口起始范围'),
('tcp_port_end', '9999', 'TCP端口结束范围'),
('max_tcp_connections_per_port', '50', '每个端口最大并发连接数'),
('data_retention_days', '365', '数据保留天数'),
('jwt_expires_in', '24', 'JWT过期时间(小时)')
ON DUPLICATE KEY UPDATE id=id;
