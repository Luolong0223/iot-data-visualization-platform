import { ref, computed, watch } from 'vue'

export function useSocket() {
  const socket = ref(null)
  const isConnected = ref(false)
  const realtimeData = ref([])
  const deviceStatus = ref({})

  const connect = () => {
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
        deviceStatus.value[data.deviceId] = data.status
      })
    })
  }

  const disconnect = () => {
    if (socket.value) {
      socket.value.disconnect()
      socket.value = null
      isConnected.value = false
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
