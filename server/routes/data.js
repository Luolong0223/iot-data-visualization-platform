const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validator');
const dataController = require('../controllers/dataController');
const dashboardController = require('../controllers/dashboardController');

// 文件上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.UPLOAD_MAX_SIZE || 10485760) },
  fileFilter: (req, file, cb) => {
    const allowed = ['.csv', '.xlsx', '.xls', '.json'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 CSV, Excel, JSON 文件'));
    }
  }
});

router.use(authenticate);

// 采集器
router.get('/collectors', dataController.getCollectors);
router.get('/collectors/:id', dataController.getCollectorById);
router.put('/collectors/:id/location', validate({
  latitude: [{ type: 'number' }],
  longitude: [{ type: 'number' }]
}), dataController.updateCollectorLocation);

// 从机
router.get('/slaves', dataController.getSlaves);

// 数据记录
router.get('/records', dataController.getRecords);

// 文件上传
router.post('/upload', upload.single('file'), dataController.uploadData);

// 数据导出
router.get('/export', dataController.exportData);

// 仪表盘（兼容data路由）
router.get('/dashboard', dataController.getDashboard);

// 仪表盘专用路由
router.get('/dashboard/stats', dashboardController.getDashboardStats);

module.exports = router;
