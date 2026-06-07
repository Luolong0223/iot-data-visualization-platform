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
            <div class="stat-value">{{ stats.collectors }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#f6ffed;color:#52c41a;">
            <el-icon><Connection /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">通道数</div>
            <div class="stat-value">{{ stats.channels }}</div>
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
            <div class="stat-value">{{ stats.dataPoints }}</div>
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
            <div class="stat-value">{{ stats.todayData }}</div>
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
          <el-table :data="latestData" stripe size="small">
            <el-table-column prop="deviceName" label="设备" />
            <el-table-column prop="channel" label="通道" />
            <el-table-column prop="dataPoint" label="数据点" />
            <el-table-column prop="value" label="数值" />
            <el-table-column prop="timestamp" label="时间" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card>
          <template #header>
            <span>在线状态</span>
          </template>
          <v-chart class="chart" :option="statusOption" autoresize />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { useUserStore } from '@/store/user'
import { useSocket } from '@/utils/socket'
import { getDashboard } from '@/api/data'
import { ElMessage } from 'element-plus'

use([CanvasRenderer, PieChart, TooltipComponent, LegendComponent])

const userStore = useUserStore()
const { connect, disconnect, realtimeData } = useSocket()

const access = ref({
  server: window.location.hostname,
  port: userStore.userInfo?.tcpPort || '-',
  example: `nc ${window.location.hostname} ${userStore.userInfo?.tcpPort || 'PORT'}\n# 或 Python:\nimport socket\nsock = socket.create_connection(('${window.location.hostname}', ${userStore.userInfo?.tcpPort || 'PORT'}))`
})

const stats = ref({ collectors: 0, channels: 0, dataPoints: 0, todayData: 0 })
const latestData = ref([])

const statusOption = ref({
  tooltip: { trigger: 'item' },
  legend: { bottom: '0%' },
  series: [{
    type: 'pie',
    radius: ['40%', '70%'],
    avoidLabelOverlap: false,
    itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
    label: { show: false },
    data: [
      { value: 0, name: '在线', itemStyle: { color: '#52c41a' } },
      { value: 0, name: '离线', itemStyle: { color: '#f5222d' } },
      { value: 0, name: '警告', itemStyle: { color: '#faad14' } }
    ]
  }]
})

const copy = (text) => {
  navigator.clipboard.writeText(text).then(() => ElMessage.success('已复制'))
}

const loadData = async () => {
  try {
    const res = await getDashboard()
    stats.value = res.stats || stats.value
    latestData.value = res.latestData || []
    if (res.status) {
      statusOption.value.series[0].data = [
        { value: res.status.online || 0, name: '在线', itemStyle: { color: '#52c41a' } },
        { value: res.status.offline || 0, name: '离线', itemStyle: { color: '#f5222d' } },
        { value: res.status.warning || 0, name: '警告', itemStyle: { color: '#faad14' } }
      ]
    }
  } catch (e) {}
}

watch(realtimeData, (val) => {
  if (val.length > 0) {
    latestData.value = val.slice(0, 10)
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
.chart {
  height: 260px;
}
</style>
