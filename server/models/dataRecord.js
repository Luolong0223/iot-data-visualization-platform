const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DataRecord = sequelize.define('DataRecord', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'user_id'
  },
  collectorId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'collector_id'
  },
  slaveId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'slave_id'
  },
  dataPointId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'data_point_id'
  },
  value: {
    type: DataTypes.DECIMAL(18, 4),
    allowNull: false
  },
  rawJson: {
    type: DataTypes.TEXT,
    field: 'raw_json'
  },
  recordTime: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'record_time'
  },
  source: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'tcp'
  }
}, {
  tableName: 'data_records',
  timestamps: true,
  underscored: true,
  updatedAt: false
});

module.exports = DataRecord;
