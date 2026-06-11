<template>
  <div class="user-dashboard">
    <el-row :gutter="16">
      <el-col :span="24">
        <el-card class="access-card">
          <template #header>
            <span>TCP接入信息</span>
          </template>
          <div class="access-info">
            <div class="info-item">
              <label>服务器地址：</label>
              <el-input v-model="access.server" readonly style="width:280px;">
                <template #append>
                  <el-button @click="copy(access.server)">复制</el-button>
                </template>
              </el-input>
            </div>
            <div class="info-item">
              <label>TCP端口：</label>
              <el-input v-model="access.port" readonly style="width:280px;">
                <template #append>
                  <el-button @click="copy(access.port)">复制</el-button>
                </template>
              </el-input>
            </div>
            <div class="info-item">
              <label>连接示例：</label>
              <el-input v-model="access.example" readonly type="textarea" :rows="2" style="width:480px;">
                <template #append>
                  <el-button @click="copy(access.example)">复制</el-button>
                </template>
              </el-input>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top:16px;">
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#e6f7ff;color:#1890ff;">
            <el-icon><Cpu /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">采集器数</div>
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
            <div class="stat-title">在线设备</div>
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
            <div class="stat-title">数据点数量</div>
            <div class="stat-value">{{ stats.dataPointCount }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#e6f7ff;color:#1890ff;">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">今日数据量</div>
            <div class="stat-value">{{ stats.todayRecords }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top:16px;">
      <el-col :xs="24" :lg="16">
        <el-card>
          <template #header>
            <span>最新数据</span>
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
              <span class="label">从机总数</span>
              <span class="value">{{ stats.slaveCount }}</span>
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
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useUserStore } from '@/store/user'
import { useSocket } from '@/utils/socket'
import { getDashboard } from '@/api/data'
import { ElMessage } from 'element-plus'

const userStore = useUserStore()
const { connect, disconnect, realtimeData } = useSocket()

const access = ref({
  server: window.location.hostname,
  port: userStore.userInfo?.tcpPort || '-',
  example: `nc ${window.location.hostname} ${userStore.userInfo?.tcpPort || 'PORT'}\n# 或 Python:\nimport socket\nsock = socket.create_connection(('${window.location.hostname}', ${userStore.userInfo?.tcpPort || 'PORT'}))`
})

const stats = ref({
  collectorCount: 0,
  onlineCollectors: 0,
  slaveCount: 0,
  dataPointCount: 0,
  recordCount: 0,
  todayRecords: 0
})
const latestRecords = ref([])

const copy = (text) => {
  navigator.clipboard.writeText(text).then(() => ElMessage.success('已复制'))
}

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

watch(realtimeData, (val) => {
  if (val.length > 0) {
    // 实时数据更新最新记录列表
    latestRecords.value.unshift(val[0])
    if (latestRecords.value.length > 10) latestRecords.value.pop()
  }
}, { deep: true })

onMounted(() => {
  loadData()
  connect()
})

onUnmounted(() => {
  disconnect()
})
</script>

<style scoped>
.access-card .access-info {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.info-item label {
  color: #666;
  font-size: 14px;
  white-space: nowrap;
}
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
