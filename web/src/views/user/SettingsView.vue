<template>
  <div class="user-settings">
    <el-row :gutter="16">
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>个人信息</span>
          </template>
          <el-form :model="profile" label-width="100px">
            <el-form-item label="用户名">
              <el-input v-model="profile.username" disabled />
            </el-form-item>
            <el-form-item label="角色">
              <el-input v-model="profile.role" disabled />
            </el-form-item>
            <el-form-item label="TCP端口">
              <el-input v-model="profile.tcpPort" disabled />
            </el-form-item>
            <el-form-item label="邮箱">
              <el-input v-model="profile.email" />
            </el-form-item>
            <el-form-item label="手机">
              <el-input v-model="profile.phone" />
            </el-form-item>
            <el-form-item label="数据存储">
              <el-switch v-model="profile.storeEnabled" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveProfile">保存</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>修改密码</span>
          </template>
          <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-width="100px">
            <el-form-item label="原密码" prop="oldPassword">
              <el-input v-model="pwdForm.oldPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input v-model="pwdForm.newPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input v-model="pwdForm.confirmPassword" type="password" show-password />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="changePassword">修改密码</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'
import { updateProfile, changePassword as changePasswordApi } from '@/api/auth'

const userStore = useUserStore()

const profile = ref({
  username: '',
  role: '',
  tcpPort: '',
  email: '',
  phone: '',
  storeEnabled: true
})

const pwdRef = ref(null)
const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const pwdRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }, { min: 6, message: '至少6位', trigger: 'blur' }],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== pwdForm.newPassword) {
          callback(new Error('两次输入不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

const loadProfile = () => {
  const info = userStore.userInfo || {}
  profile.value = {
    username: info.username || '',
    role: info.role === 'admin' ? '管理员' : '普通用户',
    tcpPort: info.tcpPort || '',
    email: info.email || '',
    phone: info.phone || '',
    storeEnabled: info.storeEnabled !== false
  }
}

const saveProfile = async () => {
  try {
    await updateProfile({
      storeEnabled: profile.value.storeEnabled,
      email: profile.value.email,
      phone: profile.value.phone
    })
    await userStore.fetchProfile()
    ElMessage.success('保存成功')
  } catch (e) {
    ElMessage.error('保存失败')
  }
}

const changePassword = async () => {
  try {
    await pwdRef.value.validate()
    await changePasswordApi({
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword
    })
    ElMessage.success('密码修改成功，请重新登录')
    setTimeout(() => userStore.logout(), 1500)
  } catch (e) {}
}

onMounted(loadProfile)
</script>

<style scoped>
.user-settings {
  background: #fff;
  padding: 16px;
  border-radius: 4px;
}
</style>
