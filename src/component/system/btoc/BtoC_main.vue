<template>
  <div id="box">
    <div class="main-box">
      <div class="operate-box card">
        <div class="card-header">
          <div class="title">操作</div>
        </div>
        <div class="card-body">
          <el-button type="primary" :loading="loading" @click="getOrderList">查询记录</el-button>
          <el-button :loading="loading" @click="deleteLog()">删除</el-button>
          <el-button @click="Export()">导出</el-button>
        </div>
      </div>

      <div class="table-box card">
        <div class="card-header">
          <div class="title">数据列表</div>
        </div>
        <div class="card-body">
          <el-table 
            border 
            :data="tableData" 
            @selection-change="SelectRow" 
            max-height="520"
            stripe
            highlight-current-row
            header-cell-class-name="table-header"
          >
            <el-table-column type="index" label="#" width="60" align="center" fixed />
            <el-table-column type="selection" width="50" align="center" fixed />
            <el-table-column show-overflow-tooltip label="SKU" width="180" prop="sku" fixed />
            <el-table-column show-overflow-tooltip label="库位" width="190" prop="storage" fixed />
            <el-table-column show-overflow-tooltip label="拣货人员" width="130" prop="personJH" fixed />
            <el-table-column show-overflow-tooltip label="登记时间" min-width="180" prop="statusTime" />
            <el-table-column show-overflow-tooltip label="拣货数量" width="120" prop="productNum" />
            <el-table-column show-overflow-tooltip label="异常类型" width="120" prop="cstyle" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.cstyle ? 'warning' : 'info'" size="small">{{ scope.row.cstyle || '无' }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
          <div class="pagination-container">
            <el-pagination
              :current-page="pageNum"
              :page-size="pageSize"
              :page-sizes="[100,200,500]"
              :total="total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handlePageChange"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import * as XLSX from 'xlsx';

const inputData = ref({})
const tableData = ref([]);
const loading = ref(false);
const selectedRow = ref([]);
const pageNum = ref(1);
const pageSize = ref(100);
const total = ref(0);

const SelectRow = (selection) => {
  selectedRow.value = selection;
  console.log(selectedRow.value)
}

const getOrderList = () => {
  loading.value = true;
  const params = {
    ...inputData.value,
    pageNum: pageNum.value,
    pageSize: pageSize.value
  };
  axios.post('/api/Corders/getJhLog', params, {
    headers: {
      'Content-Type': 'application/json'
    }
  })
  .then(res => {
    tableData.value = res.data.data.ordersList;
    total.value = res.data.data.total;
    console.log(res.data);
    loading.value = false;
  })
  .catch(error => {
    console.log('错误状态码:', error.response?.status);
    console.log('错误信息:', error.response?.data.message);
    ElMessage.error(error.response?.data.message);
    loading.value = false;
  })
}

const handleSizeChange = (size) => {
  pageSize.value = size;
  pageNum.value = 1;
  getOrderList();
}

const handlePageChange = (page) => {
  pageNum.value = page;
  getOrderList();
}

const deleteLog = () => {
  if (selectedRow.value.length === 0) {
    ElMessage.warning('请选择要删除的记录');
    return;
  }
  
  loading.value = true;
  axios.post('/api/Corders/deleteLog', selectedRow.value, {
    headers: {
      'Content-Type': 'application/json'
    }
  })
  .then(res => {
    ElMessage.success('删除成功');
    getOrderList();
    loading.value = false;
  })
  .catch(error => {
    console.log('错误状态码:', error.response?.status);
    console.log('错误信息:', error.response?.data.message);
    ElMessage.error(error.response?.data.message);
    loading.value = false;
  })
}

const Export = () => {
  const exportData = tableData.value.map(item => ({
    'sku': item.sku,
    '库位号': item.storage,
    '拣货人员': item.personJH,
    '登记时间': item.statusTime,
    '拣货数量': item.productNum,
    '异常类型': item.cstyle || '无',
  }));
  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, '拣货记录.xlsx');
}
</script>

<style scoped>
#box {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  height: 84vh;
  background-color: #f0f2f5;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.main-box {
  width: 100%;
  max-width: 1320px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.card {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid #ebeef5;
  overflow: hidden;
  transition: all 0.3s;
}

.card:hover {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1);
}

.card-header {
  padding: 15px 20px;
  border-bottom: 1px solid #ebeef5;
  background-color: #fafafa;
  display: flex;
  align-items: center;
}

.card-header .title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  border-left: 4px solid #409eff;
  padding-left: 10px;
  line-height: 1;
}

.card-body {
  padding: 20px;
}

.operate-box .card-body {
  display: flex;
  gap: 15px;
}

:deep(.el-table) {
  border-radius: 4px;
}

:deep(.table-header th) {
  background-color: #f5f7fa !important;
  color: #606266;
  font-weight: 600;
  height: 50px;
}

:deep(.el-table__row) {
  height: 50px;
}

.el-button {
  margin: 0;
  padding: 10px 20px;
  font-weight: 500;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-right: 10px;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>