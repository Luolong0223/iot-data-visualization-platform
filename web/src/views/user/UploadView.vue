<template>
  <div class="upload-view">
    <el-row :gutter="16">
      <el-col :span="16">
        <el-card>
          <template #header>
            <span>文件上传</span>
          </template>
          <el-upload
            drag
            action="/api/v1/upload"
            :headers="headers"
            :on-success="handleSuccess"
            :on-error="handleError"
            :on-progress="handleProgress"
            accept=".csv,.xlsx,.xls,.json"
            multiple
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">
              将文件拖到此处，或 <em>点击上传</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                支持 CSV / Excel / JSON 格式文件
              </div>
            </template>
          </el-upload>

          <div v-if="progressList.length > 0" class="progress-list">
            <div v-for="(p, idx) in progressList" :key="idx" class="progress-item">
              <span>{{ p.name }}</span>
              <el-progress :percentage="p.percentage" :status="p.status" />
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>
            <span>上传历史</span>
          </template>
          <el-timeline>
            <el-timeline-item
              v-for="(h, idx) in history"
              :key="idx"
              :type="h.status === 'success' ? 'success' : 'danger'"
              :timestamp="h.time"
            >
              {{ h.name }} - {{ h.status === 'success' ? '成功' : '失败' }}
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const headers = ref({
  Authorization: `Bearer ${localStorage.getItem('token')}`
})

const progressList = ref([])
const history = ref([])

const handleProgress = (event, file) => {
  const item = progressList.value.find(p => p.name === file.name)
  if (item) {
    item.percentage = Math.round(event.percent)
  } else {
    progressList.value.push({ name: file.name, percentage: Math.round(event.percent), status: '' })
  }
}

const handleSuccess = (res, file) => {
  const item = progressList.value.find(p => p.name === file.name)
  if (item) {
    item.percentage = 100
    item.status = 'success'
  }
  history.value.unshift({ name: file.name, status: 'success', time: new Date().toLocaleString() })
  ElMessage.success(`${file.name} 上传成功`)
  setTimeout(() => {
    progressList.value = progressList.value.filter(p => p.name !== file.name)
  }, 2000)
}

const handleError = (err, file) => {
  const item = progressList.value.find(p => p.name === file.name)
  if (item) {
    item.status = 'exception'
  }
  history.value.unshift({ name: file.name, status: 'fail', time: new Date().toLocaleString() })
  ElMessage.error(`${file.name} 上传失败`)
}
</script>

<style scoped>
.progress-list {
  margin-top: 16px;
}
.progress-item {
  margin-bottom: 12px;
}
.progress-item span {
  font-size: 14px;
  color: #333;
  margin-bottom: 4px;
  display: block;
}
</style>
