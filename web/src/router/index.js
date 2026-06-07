import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/store/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { public: true }
  },
  {
    path: '/admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true, role: 'admin' },
    children: [
      {
        path: '',
        redirect: '/admin/dashboard'
      },
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/DashboardView.vue')
      },
      {
        path: 'users',
        name: 'UserManagement',
        component: () => import('@/views/admin/UserManagement.vue')
      },
      {
        path: 'devices',
        name: 'AdminDevices',
        component: () => import('@/views/admin/DeviceManagement.vue')
      },
      {
        path: 'data',
        name: 'AdminData',
        component: () => import('@/views/admin/DataView.vue')
      },
      {
        path: 'map',
        name: 'AdminMap',
        component: () => import('@/views/admin/MapView.vue')
      },
      {
        path: 'settings',
        name: 'AdminSettings',
        component: () => import('@/views/admin/SettingsView.vue')
      }
    ]
  },
  {
    path: '/user',
    component: () => import('@/views/user/UserLayout.vue'),
    meta: { requiresAuth: true, role: 'user' },
    children: [
      {
        path: '',
        redirect: '/user/dashboard'
      },
      {
        path: 'dashboard',
        name: 'UserDashboard',
        component: () => import('@/views/user/DashboardView.vue')
      },
      {
        path: 'data',
        name: 'UserData',
        component: () => import('@/views/user/DataView.vue')
      },
      {
        path: 'map',
        name: 'UserMap',
        component: () => import('@/views/user/MapView.vue')
      },
      {
        path: 'upload',
        name: 'UserUpload',
        component: () => import('@/views/user/UploadView.vue')
      },
      {
        path: 'settings',
        name: 'UserSettings',
        component: () => import('@/views/user/SettingsView.vue')
      }
    ]
  },
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  if (to.meta.public) {
    next()
    return
  }
  
  if (!userStore.token) {
    next('/login')
    return
  }
  
  if (to.meta.role && userStore.userInfo?.role !== to.meta.role) {
    if (userStore.userInfo?.role === 'admin') {
      next('/admin/dashboard')
    } else {
      next('/user/dashboard')
    }
    return
  }
  
  next()
})

export default router
