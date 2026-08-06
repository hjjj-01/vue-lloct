<template>
  <div id="box">
    <div class="main-box">
      <div class="operate-box card">
        <div class="card-header">
          <div class="title">操作</div>
        </div>
        <div class="card-body">
          <el-form :model="inputData" :inline="true" class="search-form">
            <el-form-item label="拣货人员">
              <el-input v-model="inputData.personJH" placeholder="请输入拣货人员" clearable @keyup.enter="getOrderList" />
            </el-form-item>
            <el-form-item label="时间范围">
              <el-date-picker
                v-model="inputData.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                format="YYYY-MM-DD"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="loading" @click="getOrderList">查询记录</el-button>
            </el-form-item>
          </el-form>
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
            show-summary
            :summary-method="getSummaries"
          >
            <el-table-column type="index" label="#" width="60" align="center" fixed />
            <el-table-column type="selection" width="50" align="center" fixed />
            <el-table-column show-overflow-tooltip label="SKU" width="180" prop="sku" fixed />
            <el-table-column show-overflow-tooltip label="件数" width="100" prop="productNum" fixed />
            <el-table-column show-overflow-tooltip label="拣货人员" width="130" prop="personJH" fixed />
            <el-table-column show-overflow-tooltip label="创建时间" min-width="180" prop="createTime" />
            <el-table-column show-overflow-tooltip label="取单时间" min-width="180" prop="statusTime" />
            <el-table-column show-overflow-tooltip label="完成时间" min-width="180" prop="completeTime" />
            <el-table-column show-overflow-tooltip label="异常来源" width="120" prop="cstyle" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.cstyle ? 'warning' : 'info'" size="small">{{ scope.row.cstyle || '无' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column show-overflow-tooltip label="订单状态" min-width="180" prop="complete" />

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
import { ElUpload } from 'element-plus';
import * as XLSX from 'xlsx';

// 查询条件数据对象
const inputData = ref({
  personJH: '',       // 拣货人员
  dateRange: [],     // 时间范围  
});


const tableData = ref([]); // 初始化为空数组更合理，原代码是 [{}] 会导致空行显示
const loading = ref(false); // 加载状态
const pageNum = ref(1); // 当前页码
const pageSize = ref(100); // 每页显示数量
const total = ref(0); // 总记录数

const selectedRow = ref([]);
const SelectRow = (selection) => {
  selectedRow.value = selection;
  console.log(selectedRow.value)
}

const getOrderList = () => {
  loading.value = true;
  
  const params = {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    personJH: inputData.value.personJH,
  };
  
  if (inputData.value.dateRange && inputData.value.dateRange.length === 2) {
    params.createTime = inputData.value.dateRange[0];
    params.statusTime = inputData.value.dateRange[1];
  }
  
  axios.post('/api/Corders/getJhMainView', params, {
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

const getSummaries = ({ columns, data }) => {
  const sums = []

  columns.forEach((column, index) => {
    if (index === 0) {
      sums[index] = '合计'
      return
    }

    if (column.property === 'productNum') {
      const total = data.reduce((sum, row) => {
        return sum + (Number(row.productNum) || 0)
      }, 0)

      sums[index] = `${total} 件`
    } else {
      sums[index] = ''
    }
  })

  return sums
}
</script>

<style scoped>
/* 全局容器样式 */
#box {
  display: flex;
  justify-content: center; /* 居中显示主要内容 */
  align-items: flex-start;
  height: 84vh;
  background-color: #f0f2f5; /* 浅灰色背景，更护眼 */
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

/* 主内容区域 */
.main-box {
  width: 100%;
  max-width: 1320px; /* 限制最大宽度，防止在大屏上过宽 */
  display: flex;
  flex-direction: column;
  gap: 20px; /* 使用 gap 代替 margin-top，布局更清晰 */
}

/* 通用卡片样式 */
.card {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid #ebeef5;
  overflow: hidden; /* 防止圆角被子元素遮挡 */
  transition: all 0.3s;
}

.card:hover {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1);
}

/* 卡片头部 */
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
  padding: 0; /* 重置原有的 padding */
  border-left: 4px solid #409eff; /* 左侧装饰条 */
  padding-left: 10px;
  line-height: 1;
}

/* 卡片主体内容 */
.card-body {
  padding: 20px;
}

/* 操作区域特定样式 */
.operate-box {
  /* 移除原有固定宽度设置 */
}

.operate-box .card-body {
  display: flex;
  align-items: center;
  gap: 15px; /* 按钮和输入框之间的间距 */
}

/* 表格区域特定样式 */
.table-box {
  /* 移除原有 margin-top */
}

/* 表格样式优化 */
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

/* 按钮样式微调 */
.el-button {
  margin: 0; /* 重置原有的 margin */
  padding: 10px 20px;
  font-weight: 500;
}

/* 搜索表单样式 */
.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.search-form .el-form-item {
  margin-bottom: 0;
}

.search-form .el-input,
.search-form .el-date-editor {
  width: 200px;
}

/* 分页容器样式 */
.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-right: 10px;
}

/* 滚动条美化 (Chrome/Safari) */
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