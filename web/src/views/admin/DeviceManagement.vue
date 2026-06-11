<template>
  <div class="device-management">
    <el-card>
      <template #header>
        <span>设备管理</span>
      </template>
      <el-table :data="devices" v-loading="loading" stripe border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="设备名称" />
        <el-table-column prop="username" label="所属用户" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'online' ? 'success' : 'danger'">
              {{ row.status === 'online' ? '在线' : '离线' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="latitude" label="纬度" />
        <el-table-column prop="longitude" label="经度" />
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button size="small" @click="openEdit(row)">编辑位置</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="编辑设备位置" width="400px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="纬度">
          <el-input-number v-model="form.latitude" :precision="6" style="width:100%;" />
        </el-form-item>
        <el-form-item label="经度">
          <el-input-number v-model="form.longitude" :precision="6" style="width:100%;" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getCollectors, updateCollectorLocation } from '@/api/data'

const devices = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const currentId = ref(null)
const form = ref({ latitude: 0, longitude: 0 })

const loadDevices = async () => {
  loading.value = true
  try {
    const res = await getCollectors()
    devices.value = (res.list || []).map(d => ({
      ...d,
      status: d.status ? 'online' : 'offline',
      username: d.User?.username
    }))
  } catch (e) {}
  loading.value = false
}

const openEdit = (row) => {
  currentId.value = row.id
  form.value = { latitude: row.latitude || 0, longitude: row.longitude || 0 }
  dialogVisible.value = true
}

const save = async () => {
  try {
    await updateCollectorLocation(currentId.value, form.value)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    loadDevices()
  } catch (e) {}
}

onMounted(loadDevices)
</script>

<style scoped>
.device-management {
  background: #fff;
  padding: 16px;
  border-radius: 4px;
}
</style>
