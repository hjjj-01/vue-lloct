<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <!-- <el-form-item label="拣货单号">
          <el-input v-model="inputData.pickingNo" placeholder="请输入拣货单号" clearable @keyup.enter="getList" />
        </el-form-item> -->
        <el-form-item label="生产单号">
          <el-input v-model="inputData.sourceNo" placeholder="请输入生产单号" clearable @keyup.enter="getList" />
        </el-form-item>
        <!-- <el-form-item label="出库单号">
          <el-input v-model="inputData.outStorageCode" placeholder="请输入出库单号" clearable @keyup.enter="getList" />
        </el-form-item> -->
        <el-form-item label="款号">
          <el-input v-model="inputData.targetStyle" placeholder="请输入款号" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="件数">
          <el-input v-model="inputData.count" placeholder="请输入件数" clearable @keyup.enter="getList" type="number" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="inputData.isCollect" placeholder="请选择状态" clearable style="width: 150px;">
            <el-option label="未安排" :value="1" />
            <el-option label="已安排" :value="2" />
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
        <el-button 
          type="success" 
          :loading="createLoading" 
          @click="createDeliveryOrder"
          :disabled="selectedOrders.length === 0"
        >
          生成发货单(已选{{ selectedOrders.length }}条)
        </el-button>
      </div>
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">集货单报表</span>
            <span class="header-tip">（仅显示拣货已完成的单据）</span>
          </div>
        </template>

        <div class="table-content">
          <el-table
            ref="tableRef"
            border
            stripe
            :data="tableData"
            v-loading="loading"
            header-cell-class-name="table-header-gray"
            style="width: 100%"
            height="540"
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="55" :selectable="checkSelectable" />
            <el-table-column label="生产单号" win-width="180" prop="sourceNo" />
            <el-table-column label="款号" win-width="180" prop="targetStyle" />
            <el-table-column label="件数" width="100" prop="count" />
            <el-table-column label="厂家" win-width="180" prop="factory" />
            <el-table-column label="是否安排集货" width="110" prop="complete" align="center">
              <template #default="scope">
                <el-tag v-if="scope.row.isCollect === 1" type="warning" size="small">未安排</el-tag>
                <el-tag v-else-if="scope.row.isCollect === 2" type="success" size="small">已安排</el-tag>
                <el-tag v-else-if="scope.row.isCollect === 3" type="success" size="small">已集货</el-tag>
                <el-tag v-else type="info" size="small">未知</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="创建人" width="120" prop="createOperator" />
            <el-table-column label="创建时间" width="180" prop="createTime" />
            <el-table-column label="拣货人员" width="100" prop="pickingOperator" />
            <el-table-column label="拣货结束时间" width="180" prop="endTime" />
            <el-table-column label="暂存库位" width="120" prop="storageCode" />
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="scope">
                <el-button type="primary" link size="small" @click="viewDetail(scope.row)">查看详细</el-button>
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
              @current-page-change="handlePageChange"
            />
          </div>
        </div>
      </el-card>
    </div>

    <el-dialog v-model="detailDialogVisible" title="拣货单详情" width="70%" :close-on-click-modal="false" class="detail-dialog">
      <div class="dialog-content-wrapper">
        <div class="detail-header">
          <div class="detail-info"><span class="info-label">拣货单号：</span><span class="info-value">{{ currentPicking?.pickingNo }}</span></div>
          <div class="detail-info"><span class="info-label">生产单号：</span><span class="info-value">{{ currentPicking?.sourceNo }}</span></div>
          <div class="detail-info"><span class="info-label">创建时间：</span><span class="info-value">{{ currentPicking?.createTime }}</span></div>
        </div>
        <div class="table-wrapper">
          <el-table 
            :data="currentPickingItems" 
            border 
            stripe 
            style="width: 100%; height: 100%;"
          >
            <el-table-column type="index" label="序号" width="60" align="center" />
            <el-table-column prop="flCode" label="物料编码" width="100" />
            <el-table-column prop="flName" label="物料" min-width="200" />
            <el-table-column prop="flColor" label="颜色" width="120"/>
            <el-table-column prop="flType" label="规格型号" width="150" />
            <el-table-column prop="storageCode" label="占用库位" width="120" />
            <el-table-column prop="stockNumber" label="需求数量" width="100" />
            <el-table-column prop="realNumber" label="拣货数量" width="100" />
            <el-table-column label="图片" width="120" align="center">
              <template #default="scope">
                <el-button 
                  v-if="scope.row.imageUrl" 
                  type="text" 
                  size="small" 
                  @click="previewImage(scope.row.imageUrl)"
                >查看图片</el-button>
                <span v-else>-</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="imagePreviewVisible" title="图片预览" width="600px" :close-on-click-modal="false">
      <el-image :src="previewImageUrl" fit="contain" style="width: 100%; height: 400px;" />
    </el-dialog>

    <el-dialog v-model="createDialogVisible" title="生成发货单" width="500px" :close-on-click-modal="false">
      <div class="create-content">
        <div class="create-info">
          <span class="create-label">已选择拣货单数量：</span>
          <span class="create-value highlight">{{ selectedOrders.length }} 条</span>
        </div>
        <div class="selected-orders">
          <div class="selected-title">选中的拣货单号：</div>
          <div class="selected-list">
            <el-tag 
              v-for="order in selectedOrders" 
              :key="order.id" 
              closable 
              @close="removeSelected(order)"
            >
              {{ order.pickingNo }}
            </el-tag>
          </div>
        </div>
        <el-form :model="deliveryFormData" label-width="100px" class="delivery-form">
          <el-form-item label="备注">
            <el-input v-model="deliveryFormData.remark" placeholder="请输入备注" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="createLoading" @click="confirmCreate">确认生成</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref as vueRef, onMounted as vueOnMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate';

const inputData = vueRef({ pickingNo: '', sourceNo: '', outStorageCode: '', targetStyle: '', count: '', startTime: '', endTime: '' });
const tableData = vueRef([]);
const pageNum = vueRef(1);
const pageSize = vueRef(20);
const total = vueRef(0);
const loading = vueRef(false);
const createLoading = vueRef(false);
const detailDialogVisible = vueRef(false);
const createDialogVisible = vueRef(false);
const currentPicking = vueRef(null);
const currentPickingItems = vueRef([]);
const previewImageUrl = vueRef('');
const imagePreviewVisible = vueRef(false);
const selectedOrders = vueRef([]);
const deliveryFormData = vueRef({ deliveryNo: '', remark: '' });
const tableRef = vueRef(null);
const dateRange = vueRef([]);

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
  request.post('/api/fl/getCollectOrderList', {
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
  currentPicking.value = row;
  request.post('/api/fl/getPickingOrderDetail', { id: row.id })
  .then(res => {
    currentPickingItems.value = res.data.data || [];
    detailDialogVisible.value = true;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取详情失败');
  });
};

const previewImage = (url) => {
  previewImageUrl.value = url;
  imagePreviewVisible.value = true;
};

const checkSelectable = (row) => {
  return row.isCollect === 1;
};

const handleSelectionChange = (val) => {
  if (val.length === 0) {
    selectedOrders.value = val;
    return;
  }
  const firstSourceNo = val[0].sourceNo;
  const allSameSource = val.every(item => item.sourceNo === firstSourceNo);
  if (!allSameSource) {
    ElMessage.warning('只能选择相同生产单号的拣货单');
    const sameSourceOrders = val.filter(item => item.sourceNo === firstSourceNo);
    const differentSourceOrders = val.filter(item => item.sourceNo !== firstSourceNo);
    if (tableRef.value) {
      differentSourceOrders.forEach(order => {
        tableRef.value.toggleRowSelection(order, false);
      });
    }
    selectedOrders.value = sameSourceOrders.length > 0 ? sameSourceOrders : [];
  } else {
    selectedOrders.value = val;
  }
};

const removeSelected = (order) => {
  const index = selectedOrders.value.findIndex(item => item.id === order.id);
  if (index > -1) {
    selectedOrders.value.splice(index, 1);
  }
};

const createDeliveryOrder = () => {
  if (selectedOrders.value.length === 0) {
    ElMessage.warning('请先选择拣货单');
    return;
  }
  deliveryFormData.value = { 
    remark: '' 
  };
  createDialogVisible.value = true;
};

const confirmCreate = () => {
  if (selectedOrders.value.length === 0) {
    ElMessage.warning('请先选择拣货单');
    return;
  }
  createLoading.value = true;
  const remark = deliveryFormData.value.remark;
  const orderList = selectedOrders.value.map(item => ({
    id: item.id,
    mainId: item.mainId,
    fatherId: item.fatherId,
    remark: remark,
    createOperator: localStorage.getItem("nickname"),
    createTime: getDate()
  }));
  request.post('/api/fl/createShipOrder', orderList)
  .then(res => {
    ElMessage.success(res.data.message || '生成发货单成功');
    createDialogVisible.value = false;
    selectedOrders.value = [];
    getList();
    createLoading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '生成发货单失败');
    createLoading.value = false;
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
.header-tip {
  font-size: 12px;
  color: #909399;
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
  max-width: 1600px;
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
.create-content {
  padding: 10px 0;
}
.create-info {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.create-label {
  font-size: 14px;
  color: #666;
}
.create-value {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}
.create-value.highlight {
  color: #409eff;
  font-size: 16px;
}
.selected-orders {
  margin-bottom: 16px;
}
.selected-title {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}
.selected-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 120px;
  overflow-y: auto;
  padding: 8px;
  background-color: #fafafa;
  border-radius: 4px;
}
.delivery-form {
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}
</style>