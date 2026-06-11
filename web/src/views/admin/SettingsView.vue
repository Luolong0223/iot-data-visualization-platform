<template>
  <div class="settings-view">
    <el-card>
      <template #header>
        <span>系统设置</span>
      </template>
      <el-form :model="settings" label-width="160px" style="max-width:600px;">
        <el-form-item label="系统名称">
          <el-input v-model="settings.systemName" />
        </el-form-item>
        <el-form-item label="TCP服务器端口范围">
          <el-input v-model="settings.portRange" placeholder="例如: 10000-20000" />
        </el-form-item>
        <el-form-item label="数据保留天数">
          <el-input-number v-model="settings.dataRetentionDays" :min="1" :max="365" />
        </el-form-item>
        <el-form-item label="允许用户注册">
          <el-switch v-model="settings.allowRegister" />
        </el-form-item>
        <el-form-item label="实时数据推送">
          <el-switch v-model="settings.enableRealtime" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="save">保存设置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/api/request'

const saving = ref(false)
const settings = ref({
  systemName: 'IoT数据可视化平台',
  portRange: '9001-9999',
  dataRetentionDays: 365,
  allowRegister: false,
  enableRealtime: true
})

const loadSettings = async () => {
  try {
    const res = await request.get('/admin/settings')
    if (res) {
      settings.value = { ...settings.value, ...res }
    }
  } catch (e) {
    // 使用默认值
  }
}

const save = async () => {
  saving.value = true
  try {
    await request.put('/admin/settings', settings.value)
    ElMessage.success('设置已保存')
  } catch (e) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(loadSettings)
</script>

<style scoped>
.settings-view {
  background: #fff;
  padding: 16px;
  border-radius: 4px;
}
</style>
