<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="盘点状态">
          <el-select v-model="inputData.complete" placeholder="请选择盘点状态" clearable @change="getList" style="width: 150px;">
            <el-option label="全部" value="" />
            <el-option label="待盘点" :value="0" />
            <el-option label="盘点中" :value="1" />
            <el-option label="已完成" :value="2" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="物料名称">
          <el-input v-model="inputData.flAllName" placeholder="请输入物料名称" clearable @keyup.enter="getList" />
        </el-form-item>
        
      </el-form>
      <div class="action-buttons">
        <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
        <el-button type="success" plain :icon="Download" @click="exportExcel">导出</el-button>
        <el-button type="warning" plain :icon="Edit" @click="openAssignDialog">派单</el-button>
      </div>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">盘点任务管理</span>
          <!-- <div class="summary-info">
            <span>待盘点：</span><span class="summary-value warning">{{ pendingCount }}</span>
            <span style="margin-left: 20px;">盘点中：</span><span class="summary-value primary">{{ inProgressCount }}</span>
            <span style="margin-left: 20px;">已完成：</span><span class="summary-value success">{{ completedCount }}</span>
          </div> -->
        </div>
      </template>

      <el-table
        ref="tableRef"
        border
        stripe
        :data="tableData"
        v-loading="loading"
        header-cell-class-name="table-header-gray"
        height="500"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="index" label="#" width="50" align="center" fixed />
        <el-table-column type="selection" width="50" align="center" fixed />
        <el-table-column label="物料名称" min-width="200" prop="flAllName" />
        <el-table-column label="盘点详情" min-width="150" prop="remark" />
        <el-table-column label="实盘数量" width="110"  prop="realNumber" />
        <el-table-column label="盘点状态" width="100" align="center" prop="status">
          <template #default="scope">
            <el-tag v-if="scope.row.complete === 0" type="warning" size="small">待盘点</el-tag>
            <el-tag v-else-if="scope.row.complete === 1" type="primary" size="small">盘点中</el-tag>
            <el-tag v-else-if="scope.row.complete === 2" type="success" size="small">已完成</el-tag>
            <span v-else>未知</span>
          </template>
        </el-table-column>
        <el-table-column label="盘点人" width="120" prop="pickingOperator" />
        <el-table-column label="创建人" width="120" prop="createOperator" />
        <el-table-column label="创建时间" width="200" prop="createTime" />
        <el-table-column label="完成时间" width="200" prop="endTime" />
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="pageNum"
          :page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <el-dialog
      v-model="assignDialogVisible"
      :title="`派单（已选${selectedRows.length}条）`"
      width="500px"
      :before-close="handleCloseAssign"
    >
      <el-form :model="assignForm" :rules="assignRules" ref="assignFormRef" label-width="100px">
        <el-form-item label="负责人" prop="operator">
          <el-select 
            v-model="assignForm.operator" 
            placeholder="请输入或选择负责人" 
            filterable 
            clearable
            style="width: 100%;"
          >
            <el-option v-for="user in userList" :key="user.id" :label="user.nickName" :value="user.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="assignForm.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCloseAssign">取消</el-button>
        <el-button type="primary" @click="confirmAssign">确认派单</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Download, Edit } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate.js';

const inputData = ref({
  complete: '',
  flAllName: '',
});

const tableData = ref([]);
const pageNum = ref(1);
const pageSize = ref(20);
const total = ref(0);
const loading = ref(false);
const tableRef = ref();
const selectedRows = ref([]);
const pendingCount = ref(0);
const inProgressCount = ref(0);
const completedCount = ref(0);

const assignDialogVisible = ref(false);
const assignFormRef = ref();
const assignForm = ref({
  operator: '',
  remark: ''
});
const assignRules = ref({
  operator: [{ required: true, message: '请选择负责人', trigger: 'blur' }]
});

const userList = ref([]);

const handleSelectionChange = (selection) => {
  selectedRows.value = selection;
};

const getList = () => {
  loading.value = true;
  const params = {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    complete: inputData.value.complete,
    flAllName: inputData.value.flAllName,
  };
  request.post('/api/fl/getStockTakeList', params)
    .then(res => {
      tableData.value = res.data.data.data || [];
      total.value = res.data.data.total || 0;
      // pendingCount.value = res.data.data.pendingCount || 0;
      // inProgressCount.value = res.data.data.inProgressCount || 0;
      // completedCount.value = res.data.data.completedCount || 0;
      loading.value = false;
    })
    .catch(err => {
      ElMessage.error(err.message || '获取列表失败');
      loading.value = false;
    });
};

const getUsers = () => {
  request.post('/api/fl/selectUserlList',{pageNum:1,pageSize:99999})
    .then(res => {
      userList.value = res.data.data.data || [];
    })
    .catch(err => {
      console.error('获取用户列表失败', err);
    });
};

const exportExcel = () => {
  ElMessage.info('正在导出，请稍候...');
  const params = {
    pageNum: 1,
    pageSize: 99999,
    complete: inputData.value.complete,
    flAllName: inputData.value.flAllName,
  };
  request.post('/api/fl/getStockTakeList', params)
    .then(res => {
      const allData = res.data.data.data || [];
      if (allData.length === 0) {
        ElMessage.warning('暂无数据可导出');
        return;
      }
      const exportData = allData.map((row, index) => ({
        '序号': index + 1,
        '物料名称': row.flAllName || '',
        '实盘数量': row.actualQuantity || 0,
        '盘点状态': row.complete === 0 ? '待盘点' : row.complete === 1 ? '盘点中' : row.complete === 2 ? '已完成' : '未知',
        '负责人': row.pickingOperator || '',
        '创建人': row.createOperator || '',
        '创建时间': row.createTime || '',
        '完成时间': row.endTime || '',
      }));
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, '盘点任务');
      XLSX.writeFile(wb, `盘点任务_${new Date().toLocaleDateString()}.xlsx`);
      ElMessage.success(`导出成功，共 ${exportData.length} 条数据`);
    })
    .catch(err => {
      ElMessage.error(err.message || '导出失败');
    });
};

const openAssignDialog = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请选择要派单的盘点任务');
    return;
  }
  const invalidRows = selectedRows.value.filter(row => row.complete !== 0 && row.complete !== 1);
  if (invalidRows.length > 0) {
    ElMessage.warning('只能对"待盘点"或"盘点中"的任务进行派单');
    return;
  }
  assignForm.value = {
    operator: '',
    remark: ''
  };
  assignDialogVisible.value = true;
};

const handleCloseAssign = () => {
  assignDialogVisible.value = false;
  assignFormRef.value?.resetFields();
};

const confirmAssign = async () => {
  if (!assignFormRef.value) return;
  await assignFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const userId = assignForm.value.operator;
        const data = selectedRows.value.map(row => ({
          id: row.id,
          userId
        }));
        await request.post('/api/fl/assignStockTake', data);
        ElMessage.success('派单成功');
        assignDialogVisible.value = false;
        assignFormRef.value.resetFields();
        selectedRows.value = [];
        tableRef.value?.clearSelection();
        getList();
      } catch (error) {
        ElMessage.error(error.response?.data?.message || '派单失败');
      }
    }
  });
};

const handleSizeChange = (size) => {
  pageSize.value = size;
  pageNum.value = 1;
  getList();
};

const handlePageChange = (page) => {
  pageNum.value = page;
  getList();
};

onMounted(() => {
  getList();
  getUsers();
});
</script>

<style scoped>
.page-container {
  background-color: #f0f2f5;
  height: 89vh;
  box-sizing: border-box;
  overflow-x: auto;
}
.search-card {
  margin-bottom: 16px;
  border-radius: 8px;
  border: none;
}
.search-form .el-form-item {
  margin-bottom: 12px;
  margin-right: 16px;
}
.action-buttons {
  display: flex;
  justify-content: flex-start;
  gap: 10px;
  padding-top: 16px;
  margin-top: 8px;
  border-top: 1px solid #f0f0f0;
}
.table-card {
  border-radius: 8px;
  border: none;
  display: flex;
  flex-direction: column;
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
.summary-info {
  font-size: 14px;
  color: #606266;
}
.summary-value {
  font-weight: 600;
  font-size: 16px;
}
.summary-value.success {
  color: #67c23a;
}
.summary-value.warning {
  color: #e6a23c;
}
.summary-value.primary {
  color: #409eff;
}
:deep(.table-header-gray th) {
  background-color: #f5f7fa !important;
  color: #606266;
  font-weight: 600;
}
.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-right: 10px;
}
</style>