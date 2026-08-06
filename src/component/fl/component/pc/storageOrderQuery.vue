<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="入库单号">
          <el-input v-model="inputData.inStorageCode" placeholder="请输入入库单号" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="创建人">
          <el-input v-model="inputData.createOperator" placeholder="请输入创建人" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="inputData.complete" placeholder="请选择状态" clearable style="width: 150px">
            <el-option label="全部" value="" />
            <el-option label="待入库" :value="1" />
            <el-option label="待入中台" :value="2" />
            <el-option label="已完成" :value="3" />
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
            style="width: 350px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" :icon="Search" @click="getList">查询</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="warning" :loading="loading" :icon="Plus" @click="showAddDialog = true">新增入库单</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="success" :loading="loading" :icon="Download" @click="Export">导出Excel</el-button>
        </el-form-item>
      </el-form>
      
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">入库单查询</span>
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
        <el-table-column type="index" label="#" width="60" align="center" fixed />
        <el-table-column label="入库单号" width="180" prop="inStorageCode" />
        <el-table-column label="创建人" width="120" prop="createOperator" />
        <el-table-column label="创建时间" width="180" prop="createTime" />
        <el-table-column label="备注" show-overflow-tooltip min-width="200" prop="remark" />
        <el-table-column label="状态" width="100" prop="complete" align="center">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.complete)">
              {{ getStatusText(scope.row.complete) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" min-width="200" fixed="right">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="viewDetail(scope.row)">查看明细</el-button>
            <el-button type="info" link size="small" @click="viewImages(scope.row)">查看图片</el-button>
            <el-button type="success" link size="small" @click="completeToZT(scope.row)" v-if="scope.row.complete === 2 || scope.row.complete === 4">已入中台</el-button>
            <el-button type="danger" link size="small" @click="remind(scope.row)" v-if="scope.row.complete === 2">催办</el-button>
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

    <el-dialog v-model="detailDialogVisible" title="入库单明细" width="50%" :close-on-click-modal="false" @close="resetDetailSelection">
      <div class="detail-header">
        <div class="detail-info"><span class="info-label">入库单号：</span><span class="info-value">{{ currentOrder?.inStorageCode }}</span></div>
        <div class="detail-info"><span class="info-label">创建时间：</span><span class="info-value">{{ currentOrder?.createTime }}</span></div>
        <div class="detail-info"><span class="info-label">创建人：</span><span class="info-value">{{ currentOrder?.createOperator }}</span></div>
      </div>
      <div class="detail-info"><span class="info-label">状态：</span><span class="info-value"><el-tag :type="getStatusType(currentOrder?.complete)">{{ getStatusText(currentOrder?.complete) }}</el-tag></span></div>
      <div class="detail-info"><span class="info-label">备注：</span><span class="info-value">{{ currentOrder?.remark || '-' }}</span></div>

      <el-table ref="detailTableRef" :data="currentOrderItems" border stripe style="width: 100%; margin-top: 16px;" @selection-change="handleDetailSelectionChange">
        <el-table-column type="selection" width="60" align="center" :selectable="checkSelectable" />
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="flCode" label="物料编码" width="160" />
        <el-table-column prop="flAllName" label="物料名称" min-width="200" />
        <el-table-column prop="storageNumber" label="数量" width="100" align="center" />
        <el-table-column prop="storageCode" label="库位" width="150" />
        <el-table-column prop="complete" label="状态" width="150" >
          <template #default="scope">
            <el-tag :type="getStatusTypeDetail(scope.row.complete)">
              {{ getStatusTextDetail(scope.row.complete) }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button type="success" :disabled="selectedDetailIds.length === 0" :loading="partialCompleteLoading" @click="partialComplete" v-if="currentOrder?.complete === 1 || currentOrder?.complete === 2 || currentOrder?.complete === 4">部分完结</el-button>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="imageDialogVisible" title="图片查看" width="70%" :close-on-click-modal="false">
      <div class="image-container">
        <div class="image-grid">
          <div
            v-for="(img, index) in currentImages"
            :key="index"
            class="image-item"
            @click="previewImage(index)"
          >
            <img :src="img" :alt="'图片' + (index + 1)" class="thumbnail" />
            <span class="image-index">{{ index + 1 }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="imageDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-image-viewer
      v-if="showImageViewer"
      :url-list="currentImages"
      :initial-index="currentImageIndex"
      @close="showImageViewer = false"
    />

    <el-dialog v-model="showAddDialog" title="新增入库单" width="400px" :close-on-click-modal="false">
      <el-form :model="addForm" label-width="100px">
        <el-form-item label="入库单号" prop="inStorageCode">
          <el-input 
            v-model="addForm.inStorageCode" 
            placeholder="请输入入库单号"
            class="add-input"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" :loading="addLoading" @click="addStorageOrder">确认新增</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref as vueRef, onMounted as vueOnMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Download ,Plus} from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate.js';

const inputData = vueRef({ inStorageCode: '', createOperator: '', complete: '' });
const dateRange = vueRef([]);
const tableData = vueRef([]);
const pageNum = vueRef(1);
const pageSize = vueRef(20);
const total = vueRef(0);
const loading = vueRef(false);
const detailDialogVisible = vueRef(false);
const imageDialogVisible = vueRef(false);
const showImageViewer = vueRef(false);
const currentOrder = vueRef(null);
const currentOrderItems = vueRef([]);
const currentImages = vueRef([]);
const currentImageIndex = vueRef(0);
const showAddDialog = vueRef(false);
const addLoading = vueRef(false);
const addForm = vueRef({ inStorageCode: '' });
const selectedDetailIds = vueRef([]);
const detailTableRef = vueRef(null);
const partialCompleteLoading = vueRef(false);

const getStatusType = (complete) => {
  if(complete === 1) {
    return 'warning';
  }else if(complete === 2) {
    return 'danger';
  }else if(complete === 3) {
    return 'success';
  }else if(complete === 4) {
    return 'primary';
  }else {
    return 'info';
  }
};

const getStatusTypeDetail = (complete) => {
  if(complete === 1) {
    return 'success';
  }else {
    return 'warning';
  }
};

const getStatusText = (complete) => {
  if(complete === 1) {
    return '入库中';
  }else if(complete === 2) {
    return '待入中台';
  }else if(complete === 3) {
    return '已完成';
  }else if(complete === 4) {
    return '部分完结';
  }else {
    return '未知';
  }
};

const getStatusTextDetail = (complete) => {
  if(complete === 1) {
    return '已完成';
  }else {
    return '暂未完成';
  }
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
  request.post('/api/fl/getStorageOrderList', {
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
    ElMessage.error(err.message || '获取列表失败');
    loading.value = false;
  });
};

const Export = () => {
  loading.value = true;
  request.post('/api/fl/getStorageOrderList', {
    ...inputData.value
  })
  .then(res => {
    const allData = res.data.data.data || [];
    if (allData.length === 0) {
      ElMessage.warning('暂无数据可导出');
      return;
    }
    const exportData = allData.map(item => ({
      '入库单号': item.inStorageCode,
      '创建人': item.createOperator,
      '创建时间': item.createTime,
      '备注': item.remark || '-',
      '状态': getStatusText(item.complete)
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '入库单报表');
    XLSX.writeFile(wb, `入库单报表_${new Date().toLocaleDateString()}.xlsx`);
    ElMessage.success('导出成功');
  })
  .catch(err => {
    ElMessage.error(err.message || '导出失败');
  })
  .finally(() => {
    loading.value = false;
  });
};

const viewDetail = (row) => {
  currentOrder.value = row;
  selectedDetailIds.value = [];
  if (detailTableRef.value) {
    detailTableRef.value.clearSelection();
  }
  getOrderDetail(row.id);
  detailDialogVisible.value = true;
};

const getImages = (row) => {
  return (row.imageUrl || '') 
    .split(';')
    .map((url) => url.trim())
    .filter(Boolean);
};

const viewImages = (row) => {
  currentImages.value = getImages(row);
  if (currentImages.value.length === 0) {
    ElMessage.warning('该入库单暂无图片');
    return;
  }
  imageDialogVisible.value = true;
};

const getOrderDetail = (id) => {
  request.post('/api/fl/getStorageOrderDetail', { id })
  .then(res => {
    currentOrderItems.value = res.data.data;
    console.log(currentOrderItems.value);
  })
  .catch(err => {
    ElMessage.error(err.message || '获取明细失败');
  });
};

const completeToZT = (row) => {
  ElMessageBox.confirm(
    `确认将入库单 ${row.inStorageCode} 标记为已入中台？`,
    '确认操作',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    request.post('/api/fl/completeToZT', { inStorageCode: row.inStorageCode })
    .then(res => {
      ElMessage.success('操作成功');
      getList();
    })
    .catch(err => {
      ElMessage.error(err.message || '操作失败');
    });
  }).catch(() => {});
};

const remind = (row) => {
  if(row.complete !== 2) {
    ElMessage.warning('仅待入中台状态的入库单才能催办');
    return;
  }
  request.post('/api/fl/remind', { inStorageCode: row.inStorageCode })
  .then(res => {
    ElMessage.success('催办成功');
    getList();
  })
  .catch(err => {
    ElMessage.error(err.message || '催办失败');
  });
};

const checkSelectable = (row) => {
  return row.complete !== 1;
};

const handleDetailSelectionChange = (selectedItems) => {
  selectedDetailIds.value = selectedItems.map(item => ({ id: item.id,inStorageCode: currentOrder.value.inStorageCode }));
};

const resetDetailSelection = () => {
  selectedDetailIds.value = [];
  if (detailTableRef.value) {
    detailTableRef.value.clearSelection();
  }
};

const partialComplete = () => {
  if (selectedDetailIds.value.length === 0) {
    ElMessage.warning('请先选择要完结的明细');
    return;
  }
  
  ElMessageBox.confirm(
    `确认将选中的 ${selectedDetailIds.value.length} 条明细标记为已完结？`,
    '确认操作',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    partialCompleteLoading.value = true;
    request.post('/api/fl/partialComplete', selectedDetailIds.value)
    .then(res => {
      ElMessage.success('操作成功');
      getOrderDetail(currentOrder.value.id);
      getList();
    })
    .catch(err => {
      ElMessage.error(err.message || '操作失败');
    })
    .finally(() => {
      partialCompleteLoading.value = false;
    });
  }).catch(() => {});
};

const previewImage = (index) => {
  currentImageIndex.value = index;
  showImageViewer.value = true;
};

const addStorageOrder = () => {
  if (!addForm.value.inStorageCode.trim()) {
    ElMessage.warning('请输入入库单号');
    return;
  }
  
  addLoading.value = true;
  request.post('/api/fl/addInStorageCode', {
    inStorageCode: addForm.value.inStorageCode.trim(),
    createOperator: localStorage.getItem('nickname') || '',
    createTime: getDate(),
  })
  .then(res => {
    ElMessage.success('新增入库单成功');
    showAddDialog.value = false;
    addForm.value.inStorageCode = '';
    getList();
  })
  .catch(err => {
    ElMessage.error(err.message || '新增入库单失败');
  })
  .finally(() => {
    addLoading.value = false;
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
  initDateRange();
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
.detail-header {
  display: flex;
  gap: 30px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 16px;
}
.detail-info {
  display: flex;
  align-items: center;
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
.image-container {
  padding: 10px;
}
.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.image-item {
  width: 120px;
  height: 120px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  position: relative;
}
.thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.image-index {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 12px;
  text-align: center;
  padding: 4px;
}
</style>
