<template>
  <div class="user-management">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>用户管理</span>
          <el-button type="primary" @click="openAdd">添加用户</el-button>
        </div>
      </template>
      <div class="filter-bar">
        <el-input v-model="search" placeholder="搜索用户名" clearable style="width:240px;" @keyup.enter="loadUsers" />
        <el-button type="primary" @click="loadUsers">搜索</el-button>
      </div>
      <el-table :data="users" v-loading="loading" stripe border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="role" label="角色">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : 'primary'">{{ row.role === 'admin' ? '管理员' : '普通用户' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="tcpPort" label="TCP端口" width="100" />
        <el-table-column prop="storageEnabled" label="数据存储" width="100">
          <template #default="{ row }">
            <el-tag :type="row.storageEnabled ? 'success' : 'info'">{{ row.storageEnabled ? '开启' : '关闭' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'">{{ row.status === 'active' ? '正常' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220">
          <template #default="{ row }">
            <el-button size="small" @click="openEdit(row)">编辑</el-button>
            <el-button size="small" :type="row.status === 'active' ? 'warning' : 'success'" @click="toggleStatus(row)">
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
            <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        class="pagination"
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        @current-change="loadUsers"
      />
    </el-card>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑用户' : '添加用户'" width="500px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="密码" prop="password" v-if="!isEdit">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" style="width:100%;">
            <el-option label="普通用户" value="user" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item label="TCP端口" prop="tcpPort">
          <el-input v-model="form.tcpPort" disabled placeholder="自动分配" />
        </el-form-item>
        <el-form-item label="数据存储">
          <el-switch v-model="form.storageEnabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUsers, createUser, updateUser, deleteUser, getAvailablePorts } from '@/api/admin'

const users = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const search = ref('')
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref(null)
const currentId = ref(null)

const form = reactive({
  username: '',
  password: '',
  role: 'user',
  tcpPort: '',
  storageEnabled: true
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

const loadUsers = async () => {
  loading.value = true
  try {
    const res = await getUsers({ page: page.value, pageSize: pageSize.value, search: search.value })
    users.value = res.list || []
    total.value = res.total || 0
  } catch (e) {}
  loading.value = false
}

const openAdd = async () => {
  isEdit.value = false
  currentId.value = null
  form.username = ''
  form.password = ''
  form.role = 'user'
  form.storageEnabled = true
  try {
    const ports = await getAvailablePorts()
    form.tcpPort = ports[0] || ''
  } catch (e) {}
  dialogVisible.value = true
}

const openEdit = (row) => {
  isEdit.value = true
  currentId.value = row.id
  form.username = row.username
  form.role = row.role
  form.tcpPort = row.tcpPort
  form.storageEnabled = row.storageEnabled
  dialogVisible.value = true
}

const submit = async () => {
  try {
    await formRef.value.validate()
    if (isEdit.value) {
      await updateUser(currentId.value, { role: form.role, storageEnabled: form.storageEnabled })
      ElMessage.success('更新成功')
    } else {
      await createUser(form)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadUsers()
  } catch (e) {}
}

const toggleStatus = async (row) => {
  const newStatus = row.status === 'active' ? 'disabled' : 'active'
  try {
    await updateUser(row.id, { status: newStatus })
    ElMessage.success('操作成功')
    loadUsers()
  } catch (e) {}
}

const remove = (row) => {
  ElMessageBox.confirm('确定删除该用户吗？', '警告', { type: 'warning' }).then(async () => {
    await deleteUser(row.id)
    ElMessage.success('删除成功')
    loadUsers()
  })
}

onMounted(loadUsers)
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.filter-bar {
  margin-bottom: 16px;
  display: flex;
  gap: 12px;
}
.pagination {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
