const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SystemConfig = sequelize.define('SystemConfig', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  configKey: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    field: 'config_key'
  },
  configValue: {
    type: DataTypes.TEXT,
    field: 'config_value'
  },
  description: {
    type: DataTypes.STRING(255)
  }
}, {
  tableName: 'system_configs',
  timestamps: true,
  underscored: true
});

module.exports = SystemConfig;
