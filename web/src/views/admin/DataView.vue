<template>
  <div class="data-view">
    <el-card>
      <template #header>
        <span>数据查看</span>
      </template>
      <div class="filter-bar">
        <el-date-picker v-model="filter.timeRange" type="datetimerange" range-separator="至" start-placeholder="开始时间" end-placeholder="结束时间" />
        <el-select v-model="filter.userId" placeholder="选择用户" clearable style="width:160px;">
          <el-option v-for="u in userOptions" :key="u.id" :label="u.username" :value="u.id" />
        </el-select>
        <el-select v-model="filter.deviceId" placeholder="选择设备" clearable style="width:160px;">
          <el-option v-for="d in deviceOptions" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-input v-model="filter.channel" placeholder="通道" clearable style="width:120px;" />
        <el-input v-model="filter.dataPoint" placeholder="数据点" clearable style="width:120px;" />
        <el-button type="primary" @click="loadData">查询</el-button>
        <el-button @click="handleExport">导出</el-button>
      </div>
      <DataTable :data="records" :total="total" :loading="loading" @page-change="onPageChange">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户" />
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
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import DataTable from '@/components/DataTable.vue'
import { getRecords, exportData, getCollectors } from '@/api/data'
import { getUsers } from '@/api/admin'

const records = ref([])
const total = ref(0)
const loading = ref(false)
const userOptions = ref([])
const deviceOptions = ref([])
const filter = ref({
  timeRange: null,
  userId: '',
  deviceId: '',
  channel: '',
  dataPoint: ''
})

const loadData = async (pageInfo = { page: 1, pageSize: 20 }) => {
  loading.value = true
  try {
    const params = {
      page: pageInfo.page,
      pageSize: pageInfo.pageSize,
      userId: filter.value.userId,
      deviceId: filter.value.deviceId,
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

const loadOptions = async () => {
  try {
    const [uRes, dRes] = await Promise.all([getUsers({ pageSize: 1000 }), getCollectors({ pageSize: 1000 })])
    userOptions.value = uRes.list || []
    deviceOptions.value = dRes.list || []
  } catch (e) {}
}

onMounted(() => {
  loadOptions()
  loadData()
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
