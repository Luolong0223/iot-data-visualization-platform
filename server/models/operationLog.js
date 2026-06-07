const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const OperationLog = sequelize.define('OperationLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    field: 'user_id'
  },
  action: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  targetType: {
    type: DataTypes.STRING(50),
    field: 'target_type'
  },
  targetId: {
    type: DataTypes.INTEGER,
    field: 'target_id'
  },
  detail: {
    type: DataTypes.TEXT
  },
  ipAddress: {
    type: DataTypes.STRING(45),
    field: 'ip_address'
  }
}, {
  tableName: 'operation_logs',
  timestamps: true,
  underscored: true,
  updatedAt: false
});

module.exports = OperationLog;
