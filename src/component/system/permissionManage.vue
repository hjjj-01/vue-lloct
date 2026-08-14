<template>
  <div class="permission-page">
    <el-card>
      <template #header>
        <span>权限管理</span>
        <el-button class="create-role" type="primary" @click="roleDialogVisible = true">
          新建角色
        </el-button>
      </template>

      <el-tabs v-model="tab">
        <el-tab-pane label="角色权限" name="role">
          <el-form inline>
            <el-form-item label="角色">
              <el-select
                v-model="roleId"
                placeholder="选择角色"
                @change="loadRolePermissions"
                style="width: 320px"
                :popper-style="{ minWidth: '320px' }"
              >
                <el-option
                  v-for="role in roles"
                  :key="role.id"
                  :label="`${role.role_name} (${role.system_code})`"
                  :value="role.id"
                />
              </el-select>
            </el-form-item>
          </el-form>

          <el-checkbox-group v-model="selectedPermissionIds">
            <el-checkbox
              v-for="permission in permissions"
              :key="permission.id"
              :label="permission.id"
            >
              {{ permission.permission_name }}（{{ permission.permission_code }}）
            </el-checkbox>
          </el-checkbox-group>

          <div class="actions">
            <el-button type="primary" @click="saveRolePermissions">
              保存角色权限
            </el-button>
          </div>
        </el-tab-pane>

        <el-tab-pane label="用户角色" name="user">
          <el-checkbox-group v-model="selectedRoleIds">
            <el-checkbox
              v-for="role in roles"
              :key="role.id"
              :label="role.id"
            >
              {{ role.role_name }}（{{ role.system_code }}）
            </el-checkbox>
          </el-checkbox-group>

          <div class="actions">
            <el-button type="primary" @click="saveUserRoles">
              保存用户角色
            </el-button>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="roleDialogVisible" title="新建角色" width="420px">
      <el-form label-width="90px">
        <el-form-item label="角色编码">
          <el-input v-model="roleForm.roleCode" placeholder="例如 system_operator" />
        </el-form-item>
        <el-form-item label="角色名称">
          <el-input v-model="roleForm.roleName" placeholder="例如 System操作员" />
        </el-form-item>
        <el-form-item label="所属系统">
          <el-select v-model="roleForm.systemCode" style="width: 100%">
            <el-option label="system" value="system" />
            <el-option label="fl" value="fl" />
            <el-option label="all" value="all" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="createRole">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'

// 权限控制：页面接口由后端 system:auth:manage 权限保护。
const tab = ref('role')
const roles = ref([])
const permissions = ref([])
const roleId = ref(null)
const selectedPermissionIds = ref([])
const selectedRoleIds = ref([])
const roleDialogVisible = ref(false)
const roleForm = ref({
  roleCode: '',
  roleName: '',
  systemCode: 'system'
})

async function loadRoles() {
  const response = await request.get('/api/auth/admin/roles')
  roles.value = response.data || []
}

async function loadPermissions() {
  const response = await request.get('/api/auth/admin/permissions')
  permissions.value = response.data || []
}

async function loadRolePermissions() {
  if (!roleId.value) {
    return
  }

  const response = await request.get(`/api/auth/admin/role-permissions?roleId=${roleId.value}`)
  selectedPermissionIds.value = response.data || []
}

async function createRole() {
  await request.post('/api/auth/admin/roles', roleForm.value)
  roleDialogVisible.value = false
  roleForm.value = { roleCode: '', roleName: '', systemCode: 'system' }
  await loadRoles()
  ElMessage.success('角色已创建')
}

async function loadUserRoles() {
  const userId = localStorage.getItem('userId')
  if (!userId) {
    return
  }

  const response = await request.get(
    `/api/auth/admin/user-roles?userId=${userId}`
  )
  selectedRoleIds.value = response.data || []
}

async function saveRolePermissions() {
  await request.post('/api/auth/admin/role-permissions', {
    roleId: roleId.value,
    permissionIds: selectedPermissionIds.value
  })
  ElMessage.success('角色权限已保存')
}

async function saveUserRoles() {
  const userId = localStorage.getItem('userId')
  if (!userId) {
    ElMessage.warning('未获取到用户ID')
    return
  }
  await request.post('/api/auth/admin/user-roles', {
    userId: userId,
    roleIds: selectedRoleIds.value
  })
  ElMessage.success('用户角色已保存')
}

onMounted(async () => {
  try {
    await Promise.all([loadRoles(), loadPermissions(), loadUserRoles()])
  } catch {
    ElMessage.error('权限数据加载失败')
  }
})
</script>

<style scoped>
.permission-page {
  padding: 16px;
}

.el-checkbox {
  display: block;
  margin: 10px 0;
}

.actions {
  margin-top: 20px;
}

.create-role {
  float: right;
}
</style>
