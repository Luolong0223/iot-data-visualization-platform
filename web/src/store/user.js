import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi, getProfile } from '@/api/auth'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(null)

  const isAdmin = computed(() => userInfo.value?.role === 'admin')
  const isLoggedIn = computed(() => !!token.value && !!userInfo.value)

  const setToken = (newToken) => {
    token.value = newToken
    if (newToken) {
      localStorage.setItem('token', newToken)
    } else {
      localStorage.removeItem('token')
    }
  }

  const setUserInfo = (info) => {
    userInfo.value = info
  }

  const login = async (credentials) => {
    const res = await loginApi(credentials)
    setToken(res.token)
    await fetchProfile()
    return userInfo.value
  }

  const fetchProfile = async () => {
    const res = await getProfile()
    setUserInfo(res)
    return res
  }

  const logout = () => {
    setToken('')
    userInfo.value = null
    window.location.href = '/login'
  }

  return {
    token,
    userInfo,
    isAdmin,
    isLoggedIn,
    login,
    logout,
    fetchProfile,
    setToken,
    setUserInfo
  }
})
