<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <!-- <el-form-item label="出库单号">
          <el-input v-model="inputData.outboundNo" placeholder="请输入出库单号" clearable @keyup.enter="getList" />
        </el-form-item> -->
        <el-form-item label="生产单号">
          <el-input v-model="inputData.sourceNo" placeholder="请输入生产单号" clearable @keyup.enter="getList" />
        </el-form-item>
        <!-- <el-form-item label="创建人">
          <el-input v-model="inputData.createOperator" placeholder="请输入创建人" clearable @keyup.enter="getList" />
        </el-form-item> -->
        <el-form-item label="款号">
          <el-input v-model="inputData.targetStyle" placeholder="请输入款号" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="件数">
          <el-input v-model="inputData.count" placeholder="请输入件数" clearable @keyup.enter="getList" type="number" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="inputData.complete" placeholder="请选择状态" clearable style="width: 150px;">
            <el-option label="已禁用" :value="0" />
            <el-option label="待配货" :value="1" />
            <el-option label="配货中" :value="2" />
            <el-option label="部分配货完成" :value="3" />
            <el-option label="部分发货完成" :value="4" />
            <el-option label="已完成" :value="5" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间">
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            @change="handleDateRangeChange"
            style="width: 350px;"
          />
        </el-form-item>
      </el-form>
      <div class="action-buttons">
        <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
      </div>
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">出库单报表</span>
          </div>
        </template>

        <div class="table-content">
          <el-table
            border
            stripe
            :data="tableData"
            v-loading="loading"
            header-cell-class-name="table-header-gray"
            style="width: 100%"
            height="540"
          >
            <el-table-column label="出库单号" win-width="180" prop="outStorageCode" />
            <el-table-column label="生产单号" win-width="180" prop="sourceNo" />
            <el-table-column label="款号"  width="300" prop="targetStyle" />
            <el-table-column label="件数" width="120" prop="count" />
            <el-table-column label="状态" width="120" prop="complete" align="center">
              <template #default="scope">
                <el-tag v-if="scope.row.complete === 0" type="info" size="small">已禁用</el-tag>
                <el-tag v-else-if="scope.row.complete === 1" type="warning" size="small">待配货</el-tag>
                <el-tag v-else-if="scope.row.complete === 2" type="primary" size="small">配货中</el-tag>
                <el-tag v-else-if="scope.row.complete === 3" type="primary" size="small">部分配货完成</el-tag>
                <el-tag v-else-if="scope.row.complete === 4" type="primary" size="small">部分发货完成</el-tag>
                <el-tag v-else-if="scope.row.complete === 5" type="success" size="small">已完成</el-tag>
                <el-tag v-else type="info" size="small">未知</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="创建人" width="120" prop="createOperator" />
            <el-table-column label="创建时间" width="200" prop="createTime" />
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="scope">
                <el-button type="primary" link size="small" @click="viewDetail(scope.row)">查看详细</el-button>
                <el-button type="danger" link size="small" @click="deleteOutbound(scope.row)" v-if="scope.row.complete === 1">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div class="pagination-container">
          <div class="pagination-content">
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
        </div>
      </el-card>
    </div>

    <el-dialog v-model="detailDialogVisible" title="出库单详情" width="70%" :close-on-click-modal="false" class="detail-dialog">
      <div class="dialog-content-wrapper">
        <div class="detail-header">
          <div class="detail-info"><span class="info-label">出库单号：</span><span class="info-value">{{ currentOutbound?.outStorageCode }}</span></div>
          <div class="detail-info"><span class="info-label">生产单号：</span><span class="info-value">{{ currentOutbound?.sourceNo }}</span></div>
          <div class="detail-info"><span class="info-label">创建时间：</span><span class="info-value">{{ currentOutbound?.createTime }}</span></div>
        </div>
        <div class="table-wrapper">
          <el-table 
            :data="currentOutboundItems" 
            border 
            stripe 
            style="width: 100%; height: 100%;"
            @selection-change="handleDetailSelectionChange"
            row-key="id"
          >
            <el-table-column type="selection" width="55" :selectable="(row, index) => { return row.isAssign !== 1; }" />
            <el-table-column type="index" label="序号" width="60" align="center" />
            <el-table-column prop="isAssign" label="是否分配" width="100" align="center">
              <template #default="scope">
                <el-tag v-if="scope.row.isAssign === 0" type="info" size="small">未分配</el-tag>
                <el-tag v-else type="success" size="small">已分配</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="complete" label="拣货状态" width="120" align="center">
              <template #default="scope">
                <el-tag v-if="scope.row.complete === 0" type="info" size="small">未拣货</el-tag>
                <el-tag v-else-if="scope.row.complete === 1" type="success" size="small">已拣货</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="出库状态" width="120" align="center">
              <template #default="scope">
                <el-tag v-if="scope.row.shipComplete === 1" type="warning" size="small">待配货</el-tag>
                <el-tag v-else-if="scope.row.shipComplete === 2" type="primary" size="small">配货完成</el-tag>
                <el-tag v-else-if="scope.row.shipComplete === 3" type="success" size="small">已发货</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column prop="flCode" label="物料编码" width="100" />
            <el-table-column prop="flName" label="物料" min-width="200" />
            <el-table-column prop="flColor" label="颜色" width="120"/>
            <el-table-column prop="flType" label="规格型号" width="150" />
            <el-table-column prop="stockNumber" label="仓库发" width="100" />
            <el-table-column prop="availableNumber" label="可用库存数量" width="110" />
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button type="primary" @click="validateStock">验证库存</el-button>
        <el-button type="success" @click="createPickingOrder">创建拣货单</el-button>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref as vueRef, onMounted as vueOnMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import request from '@/js/request.js';

const inputData = vueRef({ outboundNo: '', sourceNo: '', createOperator: '', targetStyle: '', count: '', startTime: '', endTime: '' });
const tableData = vueRef([]);
const pageNum = vueRef(1);
const pageSize = vueRef(20);
const total = vueRef(0);
const loading = vueRef(false);
const selectedRow = vueRef([]);
const detailDialogVisible = vueRef(false);
const currentOutbound = vueRef(null);
const currentOutboundItems = vueRef([]);
const selectedDetailItems = vueRef([]);
const dateRange = vueRef([]);

const SelectRow = (selection) => {
  selectedRow.value = selection;
};

const handleDateRangeChange = (val) => {
  if (val && val.length === 2) {
    inputData.value.startTime = val[0];
    inputData.value.endTime = val[1];
  } else {
    inputData.value.startTime = '';
    inputData.value.endTime = '';
  }
};

const getList = () => {
  loading.value = true;
  request.post('/api/fl/getOutStorageOrderList', {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    ...inputData.value
  })
  .then(res => {
    tableData.value = res.data.data.data || [];
    total.value = res.data.data.total || 0;
    loading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取列表失败');
    loading.value = false;
  });
};

const viewDetail = (row) => {
  currentOutbound.value = row;
  selectedDetailItems.value = [];
  request.post('/api/fl/getOutStorageOrderDetail', { id: row.id })
  .then(res => {
    currentOutboundItems.value = res.data.data || [];
    detailDialogVisible.value = true;
    fetchPickingStatus(row.id);
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取详情失败');
  });
};

//作废
const deleteOutbound = (row) => {
  request.post('/api/fl/deleteOutbound', { id: row.id,fatherId:row.fatherId })
  .then(res => {
    ElMessage.success(res.data.message || '删除成功');
    getList();
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '删除失败');
  });
};

const fetchPickingStatus = (outboundId) => {
  const items = currentOutboundItems.value.map(item => ({
    id: outboundId,
    flCode: item.flCode
  }));
  request.post('/api/fl/getPickingStatus', items)
  .then(res => {
    const statusData = res.data.data || [];
    // 按 flCode 分组，取每组中最小的 complete 值
    const statusMap = {};
    const shipCompleteMap = {};
    statusData.forEach(statusItem => {
      const flCode = statusItem.flCode;
      const complete = statusItem.complete;
      const shipComplete = statusItem.shipComplete;
      if (!statusMap[flCode] || complete < statusMap[flCode]) {
        statusMap[flCode] = complete;
      }
      if (!shipCompleteMap[flCode] || shipComplete < shipCompleteMap[flCode]) {
        shipCompleteMap[flCode] = shipComplete;
      }
    });
    // 更新对应物料的状态
    currentOutboundItems.value.forEach(item => {
      if (statusMap[item.flCode] !== undefined) {
        item.complete = statusMap[item.flCode];
      }
      if (shipCompleteMap[item.flCode] !== undefined) {
        item.shipComplete = shipCompleteMap[item.flCode];
      }
    });
  })
  .catch(err => {
    console.error('获取拣货状态失败:', err);
  });
};

const handleDetailSelectionChange = (selection) => {
  selectedDetailItems.value = selection;
};

const validateStock = () => {
  const filterItems = currentOutboundItems.value.filter(item => item.isAssign !== 1);
  if (filterItems.length === 0) {
    ElMessage.warning('没有可验证的物料');
    return;
  }
  const ids = filterItems.map(item => ({ flCode: item.flCode, id: item.id }));
  loading.value = true;
  request.post('/api/fl/validateStock', ids)
  .then(res => {
    const stockData = res.data.data || [];
    stockData.forEach(stockItem => {
      const targetItem = currentOutboundItems.value.find(item => item.id === stockItem.id);
      if (targetItem) {
        targetItem.availableNumber = stockItem.availableNumber;
      }
    });
    ElMessage.success(res.data.message || '验证成功');
    loading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '验证失败');
    loading.value = false;
  });
};

const createPickingOrder = () => {
  if (selectedDetailItems.value.length === 0) {
    ElMessage.warning('请至少选择一条记录');
    return;
  }
  const zeroStockItems = selectedDetailItems.value.filter(item => item.availableNumber === 0);
  if (zeroStockItems.length > 0) {
    ElMessage.warning('选中的物料中存在可用库存为0的记录，不可创建拣货单');
    return;
  }
  const ids = selectedDetailItems.value.map(item => ({ id: item.id, flCode: item.flCode, stockNumber: item.stockNumber, mainId: currentOutbound.value?.id, fatherId: currentOutbound.value?.fatherId, createOperator: currentOutbound.value?.createOperator, createTime: currentOutbound.value?.createTime }));
  loading.value = true;
  request.post('/api/fl/createPickingOrder', ids)
  .then(res => {
    ElMessage.success(res.data.message || '创建成功');
    detailDialogVisible.value = false;
    getList();
    loading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '创建失败');
    loading.value = false;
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

const initDateRange = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const startStr = `${year}-${month}-${day} 00:00:00`;
  const endStr = `${year}-${month}-${day} 23:59:59`;
  dateRange.value = [startStr, endStr];
  inputData.value.startTime = startStr;
  inputData.value.endTime = endStr;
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
  max-width: 1600px;
  width: 100%;
}
.pagination-content {
  max-width: 1100px;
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
}
.detail-dialog {
  max-height: 80vh;
}
.detail-dialog :deep(.el-dialog__body) {
  padding: 0;
  overflow: hidden;
}
.dialog-content-wrapper {
  display: flex;
  flex-direction: column;
  height: 500px;
  padding: 20px;
}
.detail-header {
  display: flex;
  gap: 30px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 16px;
  flex-shrink: 0;
}
.detail-info {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
.info-label {
  font-size: 14px;
  color: #666;
}
.info-value {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}
.dialog-content-wrapper .table-wrapper {
  flex: 1;
  overflow: hidden;
  margin-top: 0;
}
</style>