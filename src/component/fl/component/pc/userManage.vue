<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">

        <el-form-item label="用户名称">
          <el-input v-model="inputData.nickName" placeholder="请输入用户名称" clearable  />
        </el-form-item>
        
        <!-- <br> -->
        <el-form-item class="action-buttons">
          
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <!-- <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button> -->
          <el-button v-if="canCreateUsers" type="success" plain :icon="Download" @click="addAccessoriesBase()">新增</el-button>
          
          <!-- <el-button plain type="danger"  @click="deleteOrders()">删除</el-button> -->
          
            
        </el-form-item>
      </el-form>
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">用户管理表</span>
          </div>
        </template>
        
        <div class="table-content">
          <el-table 
            border 
            stripe
            :data="tableData" 
            @selection-change="SelectRow" 
            v-loading="loading"
            header-cell-class-name="table-header-gray"
            style="width: 100%"
            height="540"
          >
            <el-table-column type="index" label="#" width="60" align="center" fixed />
            <el-table-column type="selection" width="50" align="center" fixed />
            <el-table-column  label="用户账号" width="200" prop="userName" />
            <el-table-column  label="用户名称" width="200" prop="nickName"/>
            <el-table-column  label="创建时间" win-width="200" prop="createTime"/>
            <el-table-column  label="用户状态" width="120" align="center">
              <template #default="scope">
                <el-switch 
                  v-model="scope.row.userStatus" 
                  :active-value=1 
                  :inactive-value=0
                  @change="handleStatusChange(scope.row)"
                />
              </template>
            </el-table-column>
            <el-table-column  label="操作" width="280" prop="operation" >
              <template #default="scope">
                <el-button type="primary" size="mini" @click="handleEdit(scope.row)">编辑</el-button>
                <el-button v-if="canDisableUsers" type="danger" size="mini" @click="handleDelete(scope.row)">删除</el-button>
                <el-button
                  v-if="canAssignRoles"
                  type="success"
                  size="mini"
                  @click="openRoleDialog(scope.row)"
                >
                  分配角色
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div class="pagination-container">
          <div class="pagination-content">
            <el-pagination
              :current-page="pageNum"
              :page-size="pageSize"
              :page-sizes="[100]"   
              :total="total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="getList"
              @current-change="handlePageChange"
            />
          </div>
        </div>
      </el-card>
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="新增辅料"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="用户账号" prop="userName">
          <el-input v-model="formData.userName" placeholder="请输入用户账号" />
        </el-form-item>
        <el-form-item label="用户名称" prop="nickName">
          <el-input v-model="formData.nickName" placeholder="请输入用户名称" />
        </el-form-item>
        <el-form-item label="用户密码" prop="userPwd">
          <el-input v-model="formData.userPwd" placeholder="请输入用户密码" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- 权限控制：只有拥有 system:auth:manage 的管理员可以给用户分配角色。 -->
    <el-dialog
      v-model="roleDialogVisible"
      title="分配角色"
      width="520px"
      :close-on-click-modal="false"
    >
      <div class="role-user-info">
        当前用户：{{ roleUser.nickName || roleUser.userName }}
      </div>

      <el-checkbox-group v-model="selectedRoleIds" class="role-list">
        <el-checkbox
          v-for="role in roles"
          :key="role.id"
          :label="role.id"
        >
          {{ role.role_name }}（{{ role.role_code }} / {{ role.system_code }}）
        </el-checkbox>
      </el-checkbox-group>

      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="roleSaving" @click="saveUserRoles">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref,onMounted,watch } from 'vue';
import axios from 'axios';
import { ElMessage,ElMessageBox } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Refresh, Download } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate.js';
import { hasPermission } from '@/utils/permission.js';

// 权限控制：用户管理页面只展示当前用户拥有的操作。
const canListUsers = hasPermission('fl:user:list') || hasPermission('system:user:list');
const canCreateUsers = hasPermission('fl:user:create') || hasPermission('system:user:create');
const canDisableUsers = hasPermission('fl:user:disable') || hasPermission('system:user:disable');
const canAssignRoles = hasPermission('system:auth:manage');

const inputData = ref({
    pageNum: 1,
    pageSize: 100,
    nickName: '',
  })


const tableData = ref([]);
const pageNum = ref(1)
const pageSize = ref(100)
const total = ref(0)
const loading = ref(false); // 加载状态
const selectedRow = ref([]);

const dialogVisible = ref(false);
const formRef = ref();
const formData = ref({
  userName: '',
  nickName: '',
  userPwd: '',
  createTime: ''
});

// 校验规则
const rules = {
  userName: [{ required: true, message: '请输入用户账号', trigger: 'blur' }],
  nickName: [{ required: true, message: '请输入用户名称', trigger: 'blur' }],
  userPwd: [{ required: true, message: '请输入用户密码', trigger: 'blur' }],
};

const roleDialogVisible = ref(false);
const roleSaving = ref(false);
const roles = ref([]);
const selectedRoleIds = ref([]);
const roleUser = ref({});

const SelectRow = (selection) => {
    console.log(selection)
    selectedRow.value = selection;
}

const getList = () => {
    if (!canListUsers) { ElMessage.error('无用户列表权限'); return; }
    loading.value = true;
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;
    inputData.value.nickName = inputData.value.nickName || '';

    request.post('/api/fl/selectUserlList', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        if(res.data.data && res.data.data.data) {
             tableData.value = res.data.data.data
             total.value = res.data.data.total;
        } 
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}

const addAccessoriesBase = () => {
  dialogVisible.value = true;
}

// 权限控制：打开用户的角色分配弹窗，同时加载角色和已分配角色。
const openRoleDialog = async (row) => {
  roleUser.value = row;
  roleDialogVisible.value = true;

  try {
    const [rolesResponse, userRolesResponse] = await Promise.all([
      request.get('/api/auth/admin/roles'),
      request.get(`/api/auth/admin/user-roles?userId=${row.id}`)
    ]);

    roles.value = rolesResponse.data || [];
    selectedRoleIds.value = userRolesResponse.data || [];
  } catch (error) {
    roleDialogVisible.value = false;
    ElMessage.error(error.response?.data?.message || '角色加载失败');
  }
}

const saveUserRoles = async () => {
  if (!roleUser.value.id) {
    return;
  }

  roleSaving.value = true;
  try {
    await request.post('/api/auth/admin/user-roles', {
      userId: roleUser.value.id,
      roleIds: selectedRoleIds.value
    });
    ElMessage.success('角色分配成功');
    roleDialogVisible.value = false;
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '角色分配失败');
  } finally {
    roleSaving.value = false;
  }
}

// 重置表单
const resetForm = () => {
  formData.value = {
    userName: '',
    nickName: '',
    userPwd: ''
  };
  if (formRef.value) {
    // 重置表单验证状态
    formRef.value.resetFields();
  }
}

const handleCancel = () => {
  dialogVisible.value = false;
  resetForm();
}

const handleSave = async () => {
  if (!formRef.value) return;
  // 校验表单
  await formRef.value.validate((valid) => {
    if (valid) {
      formData.value.createTime = getDate();
      request.post('/api/fl/Register', formData.value)
      .then(res => {
        ElMessage.success('新增成功');
        dialogVisible.value = false;
        resetForm();
        getList();
      })
      .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '新增失败');
      });
    }
  });
}

const handlePageChange = (page) => {
    pageNum.value = page
    getList()
}

// 处理状态变更
const handleStatusChange = (row) => {
  ElMessage.warning('状态变更暂未开发');
  // 这里可以添加更新状态的API调用
  // request.post('https://www.lspuda.top/api/fl/updateUserStatus', {
  //   id: row.id,
  //   userStatus: row.userStatus
  // })
  // .then(res => {
  //   ElMessage.success('状态更新成功');
  // })
  // .catch(error => {
  //   console.error(error);
  //   ElMessage.error(error.response?.data?.message || '状态更新失败');
  //   // 恢复原状态
  //   row.userStatus = row.userStatus === '1' ? '0' : '1';
  // });
}

// 处理编辑
const handleEdit = (row) => {
  console.log('编辑:', row);
  ElMessage.warning('编辑暂未开发');
  // 这里可以添加编辑逻辑
}

// 处理删除/禁用
const handleDelete = (row) => {
  console.log('禁用:', row);
  ElMessageBox.confirm('确定禁用用户 ' + row.nickName + ' 吗？', '禁用确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    // 确认禁用
    request.post('/api/fl/updateUserStatus', {
      id: row.id,
    })
    .then(res => {
      ElMessage.success('禁用成功');
      getList();
    })
    .catch(error => {
      console.error(error);
      ElMessage.error(error.response?.data?.message || '禁用失败');
    });
  }).catch(() => {
    // 取消禁用
    ElMessage({
      type: 'info',
      message: '已取消禁用'
    });
  });
}

onMounted(() => {
  getList();
});
</script>

<style scoped>
.page-container {   
    padding: 15px;
    background-color: #f0f2f5;
    height: 89vh;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.search-card {
    margin-bottom: 0;
    border-radius: 8px;
    border: none;
}

.search-form .el-form-item  {
    margin-bottom: 12px; /* 调整表单项间距 */
    margin-right: 16px;
}

/* 让操作按钮组靠右或者紧凑排列 */
.action-buttons {
    width: 1240px;
}

.table-wrapper {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    width: 100%;
}

.table-card {
    border-radius: 8px;
    border: none;
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 100%;
}

.role-user-info {
    margin-bottom: 16px;
    color: #606266;
}

.role-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 0;
}

.header-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    position: relative;
    padding-left: 12px;
}

/* 标题左侧蓝色竖条装饰 */
.header-title::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 16px;
    background-color: #409eff;
    border-radius: 2px;
}

/* 深度选择器修改表格表头背景 */
:deep(.table-header-gray th) {
    background-color: #f5f7fa !important;
    color: #606266;
    font-weight: 600;
}

.table-content {
    display: flex;
    justify-content: center;
    width: 100%;
    overflow-x: auto;
}

.table-content > .el-table {
    max-width: 1200px;
    width: 100%;
}

.pagination-content {
    max-width: 1200px;
    margin: 0 auto;
    width: 100%;
    display: flex;
    justify-content: flex-end;
}

.pagination-container {
    display: flex;
    justify-content: center;
    margin-top: 20px;
    padding-right: 10px;
    width: 100%;
}

/* 响应式调整：小屏幕下表单元素宽度 */
@media screen and (max-width: 1400px) {
    .search-form .el-input {
        width: 160px;
    }
}
.el-button{
  margin: 0;
  padding: 5px 8px;
}

.upload-btn {
    margin-left: 10px;
}

/* 响应式调整：小屏幕下表格宽度 */
@media screen and (max-width: 1200px) {
    .table-card {
        width: 100%;
        max-width: none;
    }
}
</style>
