<template>
  <div class="dashboard-view">
    <el-row :gutter="16">
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#e6f7ff;color:#1890ff;">
            <el-icon><Cpu /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">采集器总数</div>
            <div class="stat-value">{{ stats.collectorCount }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#f6ffed;color:#52c41a;">
            <el-icon><CircleCheck /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">在线设备数</div>
            <div class="stat-value">{{ stats.onlineCollectors }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#fff7e6;color:#faad14;">
            <el-icon><DataLine /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">今日数据量</div>
            <div class="stat-value">{{ stats.todayRecords }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#f6ffed;color:#52c41a;">
            <el-icon><Connection /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">从机总数</div>
            <div class="stat-value">{{ stats.slaveCount }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top:16px;">
      <el-col :xs="24" :lg="16">
        <el-card>
          <template #header>
            <span>最新数据记录</span>
          </template>
          <el-table :data="latestRecords" stripe size="small" empty-text="暂无数据">
            <el-table-column prop="Collector.name" label="采集器" />
            <el-table-column prop="Slave.name" label="从机" />
            <el-table-column prop="DataPoint.point_name" label="数据点" />
            <el-table-column prop="value" label="数值" />
            <el-table-column prop="record_time" label="时间" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card>
          <template #header>
            <span>数据统计</span>
          </template>
          <div class="summary-list">
            <div class="summary-item">
              <span class="label">数据点数量</span>
              <span class="value">{{ stats.dataPointCount }}</span>
            </div>
            <div class="summary-item">
              <span class="label">历史记录总数</span>
              <span class="value">{{ stats.recordCount }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getDashboard } from '@/api/data'

const stats = ref({
  collectorCount: 0,
  onlineCollectors: 0,
  slaveCount: 0,
  dataPointCount: 0,
  recordCount: 0,
  todayRecords: 0
})
const latestRecords = ref([])

const loadData = async () => {
  try {
    const res = await getDashboard()
    if (res.overview) {
      stats.value = res.overview
    }
    latestRecords.value = res.latestRecords || []
  } catch (e) {
    // 静默失败
  }
}

onMounted(loadData)
</script>

<style scoped>
.stat-card {
  display: flex;
  align-items: center;
  padding: 8px;
}
.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  margin-right: 16px;
}
.stat-info {
  flex: 1;
}
.stat-title {
  color: #666;
  font-size: 14px;
  margin-bottom: 4px;
}
.stat-value {
  color: #333;
  font-size: 24px;
  font-weight: bold;
}
.summary-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: #f5f5f5;
  border-radius: 4px;
}
.summary-item .label {
  color: #666;
  font-size: 14px;
}
.summary-item .value {
  color: #333;
  font-size: 20px;
  font-weight: bold;
}
</style>
