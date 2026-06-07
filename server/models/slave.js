const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Slave = sequelize.define('Slave', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  collectorId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'collector_id'
  },
  slaveKey: {
    type: DataTypes.STRING(20),
    allowNull: false,
    field: 'slave_key'
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  online: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  lastDataTime: {
    type: DataTypes.DATE,
    field: 'last_data_time'
  }
}, {
  tableName: 'slaves',
  timestamps: true,
  underscored: true
});

module.exports = Slave;
