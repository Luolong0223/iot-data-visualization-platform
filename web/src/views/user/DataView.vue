<template>
  <div class="user-data-view">
    <el-card>
      <template #header>
        <span>数据列表</span>
      </template>
      <div class="filter-bar">
        <el-date-picker v-model="filter.timeRange" type="datetimerange" range-separator="至" start-placeholder="开始时间" end-placeholder="结束时间" />
        <el-select v-model="filter.collectorId" placeholder="采集器" clearable style="width:160px;">
          <el-option v-for="c in collectorOptions" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-input v-model="filter.channel" placeholder="通道" clearable style="width:120px;" />
        <el-input v-model="filter.dataPoint" placeholder="数据点" clearable style="width:120px;" />
        <el-button type="primary" @click="loadData">查询</el-button>
        <el-button @click="handleExport">导出</el-button>
      </div>
      <DataTable :data="records" :total="total" :loading="loading" @page-change="onPageChange">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="deviceName" label="设备" />
        <el-table-column prop="channel" label="通道" />
        <el-table-column prop="dataPoint" label="数据点" />
        <el-table-column prop="value" label="数值" />
        <el-table-column prop="timestamp" label="时间" />
      </DataTable>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import DataTable from '@/components/DataTable.vue'
import { getRecords, exportData, getCollectors } from '@/api/data'
import { useSocket } from '@/utils/socket'

const { connect, disconnect, realtimeData } = useSocket()

const records = ref([])
const total = ref(0)
const loading = ref(false)
const collectorOptions = ref([])
const filter = ref({
  timeRange: null,
  collectorId: '',
  channel: '',
  dataPoint: ''
})

const loadData = async (pageInfo = { page: 1, pageSize: 20 }) => {
  loading.value = true
  try {
    const params = {
      page: pageInfo.page,
      pageSize: pageInfo.pageSize,
      collectorId: filter.value.collectorId,
      channel: filter.value.channel,
      dataPoint: filter.value.dataPoint
    }
    if (filter.value.timeRange && filter.value.timeRange.length === 2) {
      params.startTime = filter.value.timeRange[0].toISOString()
      params.endTime = filter.value.timeRange[1].toISOString()
    }
    const res = await getRecords(params)
    records.value = res.list || []
    total.value = res.pagination?.total || 0
  } catch (e) {}
  loading.value = false
}

const onPageChange = (pageInfo) => {
  loadData(pageInfo)
}

const handleExport = async () => {
  try {
    const params = { ...filter.value }
    if (params.timeRange && params.timeRange.length === 2) {
      params.startTime = params.timeRange[0].toISOString()
      params.endTime = params.timeRange[1].toISOString()
    }
    delete params.timeRange
    const blob = await exportData(params)
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'data_export.csv'
    a.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}

const loadCollectors = async () => {
  try {
    const res = await getCollectors({ pageSize: 1000 })
    collectorOptions.value = res.list || []
  } catch (e) {}
}

watch(realtimeData, (val) => {
  if (val.length > 0 && !filter.value.timeRange) {
    records.value.unshift(val[0])
    if (records.value.length > 20) records.value.pop()
  }
}, { deep: true })

onMounted(() => {
  loadCollectors()
  loadData()
  connect()
})

onUnmounted(() => {
  disconnect()
})
</script>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
</style>
