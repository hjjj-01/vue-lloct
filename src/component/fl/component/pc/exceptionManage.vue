<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="入库单号">
          <el-input v-model="inputData.storageOrderNo" placeholder="请输入入库单号" clearable />
        </el-form-item>
        <el-form-item class="action-buttons">
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <el-button type="success" plain :icon="Plus" @click="addException()">新增</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">异常管理表</span>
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
            <el-table-column label="入库单号" width="180" prop="inStorageCode" />
            <el-table-column label="异常原因" win-width="250" prop="reason" />
            <el-table-column label="处理方案" win-width="250" prop="remark" />
            <el-table-column label="提报人" width="120" prop="createOperator" />
            <el-table-column label="提报时间" width="200" prop="createTime" />
            <el-table-column label="状态" width="120" align="center">
              <template #default="scope">
                <el-tag :type="getStatusTagType(scope.row.complete)">
                  {{ getStatusLabel(scope.row.complete) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150">
              <template #default="scope">
                <el-button type="primary" size="mini" @click="handleEdit(scope.row)" v-if="scope.row.complete === 1">处理</el-button>
                <el-button type="danger" size="mini" @click="handleDelete(scope.row)">取消</el-button>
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
      :title="isAdd ? '新增异常' : '处理异常'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <template v-if="isAdd">
          <el-form-item label="入库单号" prop="inStorageCode">
            <el-input v-model="formData.inStorageCode" placeholder="请输入入库单号" @input="resetCheckStatus" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="checkInStorageCode" :loading="checkingCode" class="check-btn">验证入库单号</el-button>
          </el-form-item>
          <div v-if="checkedCode" class="verified-tag">
            <i class="el-icon-check"></i>
            <span>入库单已验证</span>
          </div>
          <el-form-item label="异常原因" prop="reason">
            <textarea 
              v-model="formData.reason" 
              placeholder="请输入异常原因" 
              :rows="4" 
              :disabled="!checkedCode"
              class="form-textarea"
            ></textarea>
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="解决方案" prop="remark">
            <textarea 
              v-model="formData.remark" 
              placeholder="请输入解决方案" 
              :rows="4"
              class="form-textarea"
            ></textarea>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSave" :disabled="isAdd && !checkedCode">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Plus } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate.js';

const inputData = ref({
    pageNum: 1,
    pageSize: 100,
    storageOrderNo: ''
})

const tableData = ref([]);
const pageNum = ref(1)
const pageSize = ref(100)
const total = ref(0)
const loading = ref(false);
const selectedRow = ref([]);

const dialogVisible = ref(false);
const formRef = ref();
const isAdd = ref(false);
const checkingCode = ref(false);
const checkedCode = ref('');

const formData = ref({
  id: '',
  inStorageCode: '',
  reason: '',
  remark: ''
});

const rules = {
  inStorageCode: [{ required: true, message: '请输入入库单号', trigger: 'blur' }],
  reason: [{ required: true, message: '请输入异常原因', trigger: 'blur' }],
  remark: [{ required: true, message: '请输入解决方案', trigger: 'blur' }],
};

const statusMap = {
  '0': '取消',
  '1': '未处理',
  '2': '已处理'
};

const getStatusLabel = (status) => {
  return statusMap[status] || '未知';
};

const getStatusTagType = (status) => {
  switch (status) {
    case 0: return 'warning';
    case 1: return 'danger';
    case 2: return 'success';
    default: return 'info';
  }
};

const SelectRow = (selection) => {
    selectedRow.value = selection;
}

const resetCheckStatus = () => {
  checkedCode.value = ''
  formData.value.reason = ''
}

const checkInStorageCode = async () => {
  const code = (formData.value.inStorageCode || '').trim()
  if (!code) {
    ElMessage.warning('请输入入库单号')
    checkedCode.value = ''
    return false
  }

  if (code === checkedCode.value) {
    ElMessage.success('入库单已验证')
    return true
  }

  checkingCode.value = true

  try {
    const res = await request.post('/api/fl/getStorageOrderList', { inStorageCode: code })
    const total = res.data?.data?.total || 0
    if (total <= 0) {
      checkedCode.value = ''
      ElMessage.warning('未查询到入库单信息，请确认入库单号')
      return false
    }

    checkedCode.value = code
    ElMessage.success('入库单校验成功')
    return true
  } catch (error) {
    checkedCode.value = ''
    ElMessage.error(error.response?.data?.message || '入库单校验失败')
    return false
  } finally {
    checkingCode.value = false
  }
}

const getList = () => {
    loading.value = true;
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;

    request.post('/api/fl/selectExceptionList', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        tableData.value = res.data.data.data
        total.value = res.data.data.total;
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}

const resetForm = () => {
  formData.value = {
    id: '',
    inStorageCode: '',
    reason: '',
    remark: ''
  };
  checkedCode.value = '';
  if (formRef.value) {
    formRef.value.resetFields();
  }
}

const addException = () => {
  isAdd.value = true;
  dialogVisible.value = true;
  resetForm();
}

const handleCancel = () => {
  dialogVisible.value = false;
  resetForm();
}

const handleSave = async () => {
  if (!formRef.value) return;
  
  if (isAdd.value) {
    if (!formData.value.inStorageCode) {
      return ElMessage.warning('请输入入库单号');
    }
    if (!checkedCode.value) {
      return ElMessage.warning('请先校验入库单号');
    }
    if (!formData.value.reason.trim()) {
      return ElMessage.warning('请输入异常原因');
    }

    loading.value = true;
    try {
      const res = await request.post('/api/fl/reportException', {
        inStorageCode: formData.value.inStorageCode,
        reason: formData.value.reason,
        createOperator: localStorage.getItem("nickname") || '',
        createTime: getDate()
      });
      
      ElMessage.success(res.data.message || '提交成功');
      dialogVisible.value = false;
      resetForm();
      getList();
    } catch (error) {
      console.error(error);
      ElMessage.error(error.response?.data?.message || '提交失败');
    } finally {
      loading.value = false;
    }
  } else {
    await formRef.value.validate((valid) => {
      if (valid) {
        request.post('/api/fl/updateException', formData.value)
        .then(res => {
          ElMessage.success('处理成功');
          dialogVisible.value = false;
          resetForm();
          getList();
        })
        .catch(error => {
          console.error(error);
          ElMessage.error(error.response?.data?.message || '处理失败');
        });
      }
    });
  }
}

const handlePageChange = (page) => {
    pageNum.value = page
    getList()
}

const handleEdit = (row) => {
  isAdd.value = false;
  formData.value = {
    id: row.id,
    inStorageCode: '',
    reason: '',
    remark: row.remark || ''
  };
  dialogVisible.value = true;
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    '确定要删除这条异常记录吗？',
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    request.post('/api/fl/deleteException', { id: row.id })
    .then(res => {
      ElMessage.success('删除成功');
      getList();
    })
    .catch(error => {
      console.error(error);
      ElMessage.error(error.response?.data?.message || '删除失败');
    });
  }).catch(() => {
    ElMessage.info('已取消删除');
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
    padding: 15px;
}

.search-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
}

.search-form .el-form-item  {
    margin-bottom: 0;
    margin-right: 0;
}

.action-buttons {
    display: flex;
    gap: 8px;
}

.check-btn {
    margin-left: 0;
}

.verified-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 12px;
    padding: 4px 12px;
    background-color: #f0f9eb;
    color: #67c23a;
    font-size: 12px;
    border-radius: 4px;
}

.form-textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    font-size: 14px;
    resize: none;
    box-sizing: border-box;
}

.form-textarea:focus {
    outline: none;
    border-color: #409eff;
}

.form-textarea:disabled {
    background-color: #f5f7fa;
    cursor: not-allowed;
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
    max-width: 1300px;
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

@media screen and (max-width: 1400px) {
    .search-form .el-input {
        width: 160px;
    }
}
.el-button{
  margin: 0;
  padding: 5px 8px;
}

@media screen and (max-width: 1200px) {
    .table-card {
        width: 100%;
        max-width: none;
    }
}
</style>