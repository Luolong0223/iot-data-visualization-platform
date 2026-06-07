const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Collector = sequelize.define('Collector', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'user_id'
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  locationName: {
    type: DataTypes.STRING(200),
    field: 'location_name'
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8)
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8)
  },
  voltageMv: {
    type: DataTypes.INTEGER,
    field: 'voltage_mv'
  },
  lastOnline: {
    type: DataTypes.DATE,
    field: 'last_online'
  },
  status: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  }
}, {
  tableName: 'collectors',
  timestamps: true,
  underscored: true
});

module.exports = Collector;
