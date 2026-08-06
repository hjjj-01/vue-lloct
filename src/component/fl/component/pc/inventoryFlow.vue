<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="物料编码">
          <el-input v-model="inputData.flCode" placeholder="请输入物料编码" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="物料名称">
          <el-input v-model="inputData.flName" placeholder="请输入物料名称" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="库位编码">
          <el-input v-model="inputData.storageCode" placeholder="请输入库位编码" clearable @keyup.enter="getList" />
        </el-form-item>
        <!-- <el-form-item label="变动类型">
          <el-select v-model="inputData.changeType" placeholder="请选择变动类型" clearable @change="getList" style="width: 150px;">
            <el-option label="全部" value="" />
            <el-option label="入库" :value="1" />
            <el-option label="出库" :value="2" />
            <el-option label="调整" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作时间">
          <el-date-picker
            v-model="inputData.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            @change="getList"
          />
        </el-form-item> -->
      </el-form>
      <div class="action-buttons">
        <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
        <el-button type="success" plain @click="exportExcel">导出</el-button>
      </div>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">库存流水记录</span>
          <div class="summary-info">
            <!-- <span>总计入库：</span><span class="summary-value success">{{ totalIn }}</span>
            <span style="margin-left: 20px;">总计出库：</span><span class="summary-value warning">{{ totalOut }}</span> -->
          </div>
        </div>
      </template>

      <el-table
        border
        stripe
        :data="tableData"
        v-loading="loading"
        header-cell-class-name="table-header-gray"
        style="width: 1600px;"
        height="500"
      >
        <el-table-column type="index" label="#" width="50" align="center" fixed />
        <el-table-column label="物料编码" width="120" prop="flCode" fixed />
        <el-table-column label="物料名称" min-width="250" prop="flAllName" />
        <el-table-column label="库位编码" width="140" prop="storageCode" />
        <!-- <el-table-column label="变动类型" width="100" align="center" prop="changeType">
          <template #default="scope">
            <el-tag v-if="scope.row.changeType === 1" type="success" size="small">入库</el-tag>
            <el-tag v-else-if="scope.row.changeType === 2" type="danger" size="small">出库</el-tag>
            <el-tag v-else-if="scope.row.changeType === 3" type="warning" size="small">调整</el-tag>
            <span v-else>未知</span>
          </template>
        </el-table-column> -->
        <el-table-column label="上/下架数量" width="150"  prop="storageNumber" />
        <!-- <el-table-column label="变动前数量" width="110" align="right" prop="beforeQuantity" /> -->
        <!-- <el-table-column label="变动后数量" width="110" align="right" prop="afterQuantity" /> -->
        <el-table-column label="关联入库单" width="170" prop="inStorageCode" />
        <el-table-column label="操作人" width="110" prop="createOperator" />
        <el-table-column label="操作时间" width="180" prop="createTime" />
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
  </div>
</template>

<script setup>
import { ref as vueRef, onMounted as vueOnMounted } from 'vue';
import { ElMessage } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search } from '@element-plus/icons-vue';
import request from '@/js/request.js';

const inputData = vueRef({ 
  flCode: '', 
  flName: '', 
  storageCode: '', 
  changeType: '',
  dateRange: [] 
});
const tableData = vueRef([]);
const pageNum = vueRef(1);
const pageSize = vueRef(20);
const total = vueRef(0);
const loading = vueRef(false);
const totalIn = vueRef(0);
const totalOut = vueRef(0);

const getList = () => {
  loading.value = true;
  const params = {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    flCode: inputData.value.flCode,
    flAllName: inputData.value.flName,
    storageCode: inputData.value.storageCode,
    // changeType: inputData.value.changeType,
    // startDate: inputData.value.dateRange[0] ? inputData.value.dateRange[0].format('yyyy-MM-dd') : '',
    // endDate: inputData.value.dateRange[1] ? inputData.value.dateRange[1].format('yyyy-MM-dd') : ''
  };
  request.post('/api/fl/getInventoryFlow', params)
  .then(res => {
    tableData.value = res.data.data.data || [];
    total.value = res.data.data.total || 0;
    // totalIn.value = res.data.data.totalIn || 0;
    // totalOut.value = res.data.data.totalOut || 0;
    loading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.message || '获取列表失败');
    loading.value = false;
  });
};

const exportExcel = () => {
  const exportLoading = ElMessage.info('正在导出，请稍候...')
  const params = {
    pageNum: 1,
    pageSize: 99999,
    flCode: inputData.value.flCode,
    flAllName: inputData.value.flName,
    storageCode: inputData.value.storageCode
  };
  request.post('/api/fl/getInventoryFlow', params)
  .then(res => {
    const allData = res.data.data.data || [];
    if (allData.length === 0) {
      ElMessage.warning('暂无数据可导出');
      return;
    }
    const exportData = allData.map((row, index) => ({
      '序号': index + 1,
      '物料编码': row.flCode || '',
      '物料名称': row.flAllName || '',
      '库位编码': row.storageCode || '',
      '上/下架数量': row.storageNumber || 0,
      '关联入库单': row.inStorageCode || '',
      '操作人': row.createOperator || '',
      '操作时间': row.createTime || ''
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '库存流水');
    XLSX.writeFile(wb, '库存流水.xlsx');
    ElMessage.success(`导出成功，共 ${exportData.length} 条数据`);
  })
  .catch(err => {
    ElMessage.error(err.message || '导出失败');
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

vueOnMounted(() => {
  getList();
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
.text-success {
  color: #67c23a;
  font-weight: 500;
}
.text-danger {
  color: #f56c6c;
  font-weight: 500;
}
</style>