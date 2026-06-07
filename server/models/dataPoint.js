const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DataPoint = sequelize.define('DataPoint', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  slaveId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'slave_id'
  },
  pointKey: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'point_key'
  },
  pointName: {
    type: DataTypes.STRING(100),
    field: 'point_name'
  },
  unit: {
    type: DataTypes.STRING(20)
  },
  dataType: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'float',
    field: 'data_type'
  }
}, {
  tableName: 'data_points',
  timestamps: true,
  underscored: true
});

module.exports = DataPoint;
