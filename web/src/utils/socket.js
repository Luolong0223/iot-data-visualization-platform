import { ref } from 'vue'

// 模块级单例状态
const socket = ref(null)
const isConnected = ref(false)
const realtimeData = ref([])
const deviceStatus = ref({})
let refCount = 0

export function useSocket() {
  const connect = () => {
    refCount++
    if (socket.value) return

    const token = localStorage.getItem('token')
    if (!token) return

    import('socket.io-client').then(({ io }) => {
      socket.value = io('/', {
        path: '/socket.io',
        auth: { token }
      })

      socket.value.on('connect', () => {
        isConnected.value = true
        console.log('Socket connected')
      })

      socket.value.on('disconnect', () => {
        isConnected.value = false
        console.log('Socket disconnected')
      })

      socket.value.on('data:new', (data) => {
        realtimeData.value.unshift(data)
        if (realtimeData.value.length > 100) {
          realtimeData.value.pop()
        }
      })

      socket.value.on('device:status', (data) => {
        // 支持 userId 和 deviceId 两种格式
        const key = data.userId || data.deviceId
        if (key) {
          deviceStatus.value[key] = data.status || data.online
        }
      })

      socket.value.on('collector:update', (data) => {
        // 采集器更新事件
        console.log('Collector updated:', data)
      })
    })
  }

  const disconnect = () => {
    refCount--
    if (refCount <= 0 && socket.value) {
      socket.value.disconnect()
      socket.value = null
      isConnected.value = false
      refCount = 0
    }
  }

  return {
    socket,
    isConnected,
    realtimeData,
    deviceStatus,
    connect,
    disconnect
  }
}
