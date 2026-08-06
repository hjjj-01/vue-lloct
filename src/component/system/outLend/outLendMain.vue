<template>
  <div class="lend-main-container">
    <!-- 搜索区域 -->
    <el-card class="search-card" shadow="never">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="用户名称">
          <el-input v-model="searchForm.userName" placeholder="请输入用户名称" clearable />
        </el-form-item>
        <el-form-item label="物品名称">
          <el-input v-model="searchForm.itemName" placeholder="请输入物品名称" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.complete" placeholder="请选择状态" clearable style="width: 140px">
            <el-option label="全部" :value="''" />
            <el-option label="领用中" :value="0" />
            <el-option label="已归还" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item class="action-buttons">
          <el-button type="primary" :loading="loading" @click="getList">查询</el-button>
          <el-button type="success" @click="handleExport">导出Excel</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 数据表格 -->
    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">领用记录列表</span>
          <span class="total-count">共 {{ total }} 条记录</span>
        </div>
      </template>
      
      <el-table 
        border 
        stripe
        :data="tableData" 
        v-loading="loading"
        header-cell-class-name="table-header-gray"
        style="width: 100%"
        height="450"
      >
        <el-table-column type="index" label="#" width="60" align="center" />
        <el-table-column label="用户名称" width="150" prop="userName" />
        <el-table-column label="物品名称" win-width="200" prop="itemName" />
        <el-table-column label="数量" width="100" prop="quantity" />
        <el-table-column label="楼层" width="100" prop="floor" />
        <el-table-column label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.complete === 1 ? 'warning' : 'success'">
              {{ scope.row.complete === 1 ? '领用中' : '已归还' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="领用时间" width="180" prop="createTime" />
        <!-- <el-table-column label="归还时间" width="180" prop="returnTime" /> -->
        <!-- <el-table-column label="操作" width="120" align="center">
          <template #default="scope">
            <el-button 
              v-if="scope.row.complete === 0" 
              type="success" 
              size="mini" 
              @click="handleReturn(scope.row)"
            >
              确认归还
            </el-button>
            <span v-else class="no-action">-</span>
          </template>
        </el-table-column> -->
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="pageNum"
          :page-size="pageSize"
          :page-sizes="[20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as XLSX from 'xlsx';
import axios from 'axios'

const searchForm = ref({
  userName: '',
  itemName: '',
  complete: ''
});

const tableData = ref([]);
const pageNum = ref(1);
const pageSize = ref(20);
const total = ref(0);
const loading = ref(false);

const getList = () => {
  loading.value = true;
  axios.post('/api/lend/admin/getOutRecordList', {
    ...searchForm.value,
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }).then(res => {
    tableData.value = res.data.data.list;
    total.value = res.data.data.total || 0;
    loading.value = false;
  }).catch(error => {
    ElMessage.error(error.response?.data?.message || '查询失败');
    loading.value = false;
  });
};

const handleReturn = (row) => {
  ElMessageBox.confirm(`确认归还「${row.itemName}」吗？`, '归还确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'success'
  }).then(() => {
    request.post('/api/lend/admin/confirmReturn', { id: row.id }).then(res => {
      ElMessage.success('归还成功');
      getList();
    }).catch(error => {
      ElMessage.error(error.response?.data?.message || '归还失败');
    });
  }).catch(() => {});
};

const handleExport = () => {
  request.post('/api/lend/admin/getRecordList', {
    ...searchForm.value,
    pageNum: 1,
    pageSize: 99999
  }).then(res => {
    const exportData = res.data.data.data.map(item => ({
      '用户名称': item.userName,
      '物品名称': item.itemName,
      '数量': item.quantity,
      '状态': item.status === 0 ? '领用中' : '已归还',
      '领用时间': item.createTime,
      '归还时间': item.returnTime || '-'
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '领用记录');
    XLSX.writeFile(wb, `领用记录_${new Date().toLocaleDateString()}.xlsx`);
    ElMessage.success('导出成功');
  }).catch(error => {
    ElMessage.error(error.response?.data?.message || '导出失败');
  });
};

const handleSizeChange = (size) => {
  pageSize.value = size;
  getList();
};

const handlePageChange = (page) => {
  pageNum.value = page;
  getList();
};

onMounted(() => {
  getList();
});
</script>

<style scoped>
.lend-main-container {
  padding: 15px;
  background-color: #f5f7fa;
  min-height: calc(98vh - 60px);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.search-card {
  margin-bottom: 16px;
  border-radius: 8px;
  border: none;
  width: 100%;
  max-width: 1100px;
}

.search-form .el-form-item {
  margin-bottom: 12px;
  margin-right: 16px;
}

.action-buttons {
  margin-left: 20px;
}

.table-card {
  border-radius: 8px;
  border: none;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1100px;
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

.total-count {
  font-size: 14px;
  color: #999;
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

.no-action {
  color: #ccc;
}

@media screen and (max-width: 1200px) {
  .stats-card {
    flex-direction: column;
  }
  
  .stat-item {
    max-width: 100%;
  }
}
</style>
