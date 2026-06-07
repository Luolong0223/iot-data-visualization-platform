const sequelize = require('../config/database');
const User = require('./user');
const Collector = require('./collector');
const Slave = require('./slave');
const DataPoint = require('./dataPoint');
const DataRecord = require('./dataRecord');
const SystemConfig = require('./systemConfig');
const OperationLog = require('./operationLog');

// User -> Collectors
User.hasMany(Collector, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Collector.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });

// Collector -> Slaves
Collector.hasMany(Slave, { foreignKey: 'collector_id', onDelete: 'CASCADE' });
Slave.belongsTo(Collector, { foreignKey: 'collector_id', onDelete: 'CASCADE' });

// Slave -> DataPoints
Slave.hasMany(DataPoint, { foreignKey: 'slave_id', onDelete: 'CASCADE' });
DataPoint.belongsTo(Slave, { foreignKey: 'slave_id', onDelete: 'CASCADE' });

// User -> DataRecords
User.hasMany(DataRecord, { foreignKey: 'user_id', onDelete: 'CASCADE' });
DataRecord.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });

// Collector -> DataRecords
Collector.hasMany(DataRecord, { foreignKey: 'collector_id', onDelete: 'CASCADE' });
DataRecord.belongsTo(Collector, { foreignKey: 'collector_id', onDelete: 'CASCADE' });

// Slave -> DataRecords
Slave.hasMany(DataRecord, { foreignKey: 'slave_id', onDelete: 'CASCADE' });
DataRecord.belongsTo(Slave, { foreignKey: 'slave_id', onDelete: 'CASCADE' });

// DataPoint -> DataRecords
DataPoint.hasMany(DataRecord, { foreignKey: 'data_point_id', onDelete: 'CASCADE' });
DataRecord.belongsTo(DataPoint, { foreignKey: 'data_point_id', onDelete: 'CASCADE' });

// User -> OperationLogs
User.hasMany(OperationLog, { foreignKey: 'user_id', onDelete: 'SET NULL' });
OperationLog.belongsTo(User, { foreignKey: 'user_id', onDelete: 'SET NULL' });

module.exports = {
  sequelize,
  User,
  Collector,
  Slave,
  DataPoint,
  DataRecord,
  SystemConfig,
  OperationLog
};
