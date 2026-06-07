<template>
  <div class="dashboard-view">
    <el-row :gutter="16">
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#e6f7ff;color:#1890ff;">
            <el-icon><UserFilled /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">总用户数</div>
            <div class="stat-value">{{ stats.totalUsers }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#f6ffed;color:#52c41a;">
            <el-icon><Cpu /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">在线设备数</div>
            <div class="stat-value">{{ stats.onlineDevices }}</div>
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
            <div class="stat-value">{{ stats.todayData }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-icon" style="background:#f6ffed;color:#52c41a;">
            <el-icon><CircleCheck /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-title">系统运行状态</div>
            <div class="stat-value" style="color:#52c41a;font-size:18px;">正常</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top:16px;">
      <el-col :xs="24" :lg="16">
        <el-card>
          <template #header>
            <span>数据趋势</span>
          </template>
          <v-chart class="chart" :option="chartOption" autoresize />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card>
          <template #header>
            <span>最近活动</span>
          </template>
          <el-timeline>
            <el-timeline-item
              v-for="(act, idx) in activities"
              :key="idx"
              :type="act.type"
              :timestamp="act.time"
            >
              {{ act.content }}
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { getDashboard } from '@/api/data'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent])

const stats = ref({ totalUsers: 0, onlineDevices: 0, todayData: 0 })
const activities = ref([])

const chartOption = ref({
  tooltip: { trigger: 'axis' },
  legend: { data: ['数据量'] },
  grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
  xAxis: { type: 'category', boundaryGap: false, data: [] },
  yAxis: { type: 'value' },
  series: [{
    name: '数据量',
    type: 'line',
    smooth: true,
    areaStyle: { color: 'rgba(24,144,255,0.2)' },
    itemStyle: { color: '#1890ff' },
    data: []
  }]
})

const loadData = async () => {
  try {
    const res = await getDashboard()
    stats.value = res.stats || stats.value
    activities.value = res.activities || []
    if (res.trend) {
      chartOption.value.xAxis.data = res.trend.map(i => i.time)
      chartOption.value.series[0].data = res.trend.map(i => i.value)
    }
  } catch (e) {
    // 静默失败，使用默认值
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
.chart {
  height: 320px;
}
</style>
