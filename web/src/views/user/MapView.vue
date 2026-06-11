<template>
  <div class="user-map-view">
    <el-row :gutter="16" style="height: calc(100vh - 140px);">
      <el-col :span="6">
        <el-card style="height:100%;overflow:auto;">
          <template #header>
            <span>设备列表</span>
          </template>
          <el-input v-model="search" placeholder="搜索设备" clearable size="small" style="margin-bottom:12px;" />
          <div class="device-list">
            <div
              v-for="d in filteredDevices"
              :key="d.id"
              class="device-item"
              :class="{ active: selectedId === d.id }"
              @click="selectDevice(d)"
            >
              <div class="device-name">{{ d.name }}</div>
              <el-tag size="small" :type="d.status === 'online' ? 'success' : d.status === 'warning' ? 'warning' : 'danger'">
                {{ d.status === 'online' ? '在线' : d.status === 'warning' ? '警告' : '离线' }}
              </el-tag>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="18">
        <el-card style="height:100%;">
          <MapView ref="mapRef" :devices="devices" :show-legend="true" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import MapView from '@/components/MapView.vue'
import { getCollectors } from '@/api/data'

const devices = ref([])
const search = ref('')
const selectedId = ref(null)
const mapRef = ref(null)

const filteredDevices = computed(() => {
  if (!search.value) return devices.value
  return devices.value.filter(d => d.name && d.name.includes(search.value))
})

const loadDevices = async () => {
  try {
    const res = await getCollectors({ pageSize: 1000 })
    devices.value = (res.list || []).map(d => ({
      id: d.id,
      name: d.name,
      lat: d.latitude,
      lng: d.longitude,
      status: d.status ? 'online' : 'offline',
      username: d.User?.username,
      lastData: d.lastOnline
    }))
  } catch (e) {}
}

const selectDevice = (device) => {
  selectedId.value = device.id
  mapRef.value?.flyToDevice(device)
}

onMounted(loadDevices)
</script>

<style scoped>
.device-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.device-item {
  padding: 10px 12px;
  border-radius: 4px;
  border: 1px solid #e8e8e8;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.2s;
}
.device-item:hover, .device-item.active {
  border-color: #1890ff;
  background: #e6f7ff;
}
.device-name {
  font-size: 14px;
  color: #333;
}
</style>
