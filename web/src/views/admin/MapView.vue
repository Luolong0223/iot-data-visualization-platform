<template>
  <div class="map-view-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>地图展示</span>
          <div class="legend">
            <span class="legend-item"><span class="dot" style="background:#52c41a;"></span>在线</span>
            <span class="legend-item"><span class="dot" style="background:#faad14;"></span>警告</span>
            <span class="legend-item"><span class="dot" style="background:#f5222d;"></span>离线</span>
          </div>
        </div>
      </template>
      <MapView ref="mapRef" :devices="devices" :show-legend="false" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import MapView from '@/components/MapView.vue'
import { getCollectors } from '@/api/data'

const devices = ref([])
const mapRef = ref(null)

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

onMounted(loadDevices)
</script>

<style scoped>
.map-view-page .el-card {
  height: calc(100vh - 140px);
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.legend {
  display: flex;
  gap: 16px;
  font-size: 14px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: inline-block;
}
</style>
