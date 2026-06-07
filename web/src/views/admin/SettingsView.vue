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
          <el-button type="primary" @click="save">保存设置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const settings = ref({
  systemName: 'IoT数据可视化平台',
  portRange: '10000-20000',
  dataRetentionDays: 30,
  allowRegister: false,
  enableRealtime: true
})

const save = () => {
  // 实际应调用API保存
  ElMessage.success('设置已保存')
}
</script>

<style scoped>
.settings-view {
  background: #fff;
  padding: 16px;
  border-radius: 4px;
}
</style>
