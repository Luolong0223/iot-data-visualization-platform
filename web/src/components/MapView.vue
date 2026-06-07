<template>
  <div ref="mapRef" class="map-container"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const props = defineProps({
  devices: { type: Array, default: () => [] },
  center: { type: Array, default: () => [39.9042, 116.4074] },
  zoom: { type: Number, default: 10 },
  showLegend: { type: Boolean, default: true }
})

const mapRef = ref(null)
let map = null
let markers = []

const getStatusColor = (status) => {
  switch (status) {
    case 'online': return '#52c41a'
    case 'warning': return '#faad14'
    case 'offline': return '#f5222d'
    default: return '#999'
  }
}

const createCustomIcon = (status) => {
  const color = getStatusColor(status)
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  })
}

const initMap = () => {
  if (!mapRef.value) return
  map = L.map(mapRef.value).setView(props.center, props.zoom)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map)
  updateMarkers()
}

const updateMarkers = () => {
  if (!map) return
  markers.forEach(m => map.removeLayer(m))
  markers = []
  props.devices.forEach(device => {
    if (device.lat == null || device.lng == null) return
    const marker = L.marker([device.lat, device.lng], {
      icon: createCustomIcon(device.status)
    }).addTo(map)
    const popupContent = `
      <div style="min-width:180px;">
        <h4 style="margin:0 0 8px 0;color:#1890ff;">${device.name || '未命名设备'}</h4>
        <p style="margin:4px 0;font-size:12px;"><b>ID:</b> ${device.id}</p>
        <p style="margin:4px 0;font-size:12px;"><b>状态:</b> ${device.status === 'online' ? '在线' : device.status === 'warning' ? '警告' : '离线'}</p>
        <p style="margin:4px 0;font-size:12px;"><b>用户:</b> ${device.username || '-'}</p>
        ${device.lastData ? `<p style="margin:4px 0;font-size:12px;"><b>最新数据:</b> ${device.lastData}</p>` : ''}
      </div>
    `
    marker.bindPopup(popupContent)
    markers.push(marker)
  })
}

const flyToDevice = (device) => {
  if (map && device.lat != null && device.lng != null) {
    map.flyTo([device.lat, device.lng], 15)
  }
}

watch(() => props.devices, updateMarkers, { deep: true })

onMounted(initMap)
onUnmounted(() => {
  if (map) {
    map.remove()
    map = null
  }
})

defineExpose({ flyToDevice })
</script>

<style scoped>
.map-container {
  width: 100%;
  height: 100%;
  min-height: 400px;
  border-radius: 4px;
}
</style>
