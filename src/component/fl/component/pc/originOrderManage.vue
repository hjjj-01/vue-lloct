<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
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
          <el-select v-model="inputData.complete" placeholder="请选择状态" clearable @change="getList" style="width: 150px;">
            <el-option label="全部" value="" />
            <el-option label="已禁用" :value="0" />
            <el-option label="待配货" :value="1" />
            <el-option label="配货中" :value="2" />
            <el-option label="部分配货完成" :value="3" />
            <el-option label="部分发货完成" :value="4" />
            <el-option label="配货完成" :value="5" />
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
        <el-button type="warning" plain @click="showImportDialog = true">创建生产单</el-button>
        <el-button type="info" plain @click="downloadTemplate">下载模板</el-button>
        <el-button type="success" plain @click="openQueryTool">查询工具</el-button>
        <el-button type="primary" plain :loading="exportLoading" @click="handleExport">导出</el-button>
      </div>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">生产单报表</span>
        </div>
      </template>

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
        <el-table-column label="生产单号" width="150" prop="sourceNo" />
        <el-table-column label="对标款号" win-width="200" prop="targetStyle" />
        <el-table-column label="数量" width="90" prop="count" />
        <el-table-column label="工厂" width="150" prop="remark" />
        <el-table-column label="状态" width="120" prop="complete" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.complete === 0" type="info" size="small">已禁用</el-tag>
            <el-tag v-else-if="scope.row.complete === 1" type="info" size="small">待配货</el-tag>
            <el-tag v-else-if="scope.row.complete === 2" type="warning" size="small">配货中</el-tag>
            <el-tag v-else-if="scope.row.complete === 3" type="primary" size="small">部分配货完成</el-tag>
            <el-tag v-else-if="scope.row.complete === 4" type="primary" size="small">部分发货完成</el-tag>
            <el-tag v-else-if="scope.row.complete === 5" type="success" size="small">配货完成</el-tag>
            <el-tag v-else type="info" size="small">未知</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="是否出库单" width="120" prop="isOutNo" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.isOutNo === 1" type="success" size="small">已生成</el-tag>
            <el-tag v-else type="danger" size="small">未生成</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="备注" win-width="220" prop="remark" />
        <el-table-column label="创建时间" width="180" prop="createTime" />
        <el-table-column label="创建人员" width="120" prop="createOperator" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="viewDetail(scope.row)">查看明细</el-button>
            <el-button type="warning" link size="small" @click="generateOutbound(scope.row)">生成出库单</el-button>
            <el-button v-if="scope.row.complete !== 0" type="danger" link size="small" @click="deleteItem(scope.row)">作废</el-button>
          </template>
        </el-table-column>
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

    <el-dialog v-model="detailDialogVisible" title="生产单详情" width="70%" :close-on-click-modal="false" class="detail-dialog">
      <div class="dialog-content-wrapper">
        <div class="detail-header">
          <div class="detail-info"><span class="info-label">生产单号：</span><span class="info-value">{{ currentPicking?.sourceNo }}</span></div>
          <div class="detail-info"><span class="info-label">对标款号：</span><span class="info-value">{{ currentPicking?.targetStyle }}</span></div>
          <div class="detail-info"><span class="info-label">数量：</span><span class="info-value">{{ currentPicking?.count }}</span></div>
        </div>
        <div class="detail-header">
          <div class="detail-info"><span class="info-label">工厂：</span><span class="info-value">{{ currentPicking?.factory }}</span></div>
          <div class="detail-info"><span class="info-label">创建时间：</span><span class="info-value">{{ currentPicking?.createTime }}</span></div>
          <div class="detail-info"><span class="info-label">创建人：</span><span class="info-value">{{ currentPicking?.createOperator }}</span></div>
        </div>
        <div class="detail-info remark-info"><span class="info-label">备注：</span><span class="info-value">{{ currentPicking?.remark }}</span></div>

        <div class="table-wrapper">
          <el-table :data="currentPickingItems" border stripe style="width: 100%; height: 100%;">
            <el-table-column type="index" label="序号" width="60" align="center" />
            <el-table-column prop="flCode" label="物料编码" width="100" />
            <el-table-column prop="flName" label="物料" min-width="200" />
            <el-table-column prop="flColor" label="颜色" width="120"/>
            <el-table-column prop="flType" label="规格型号" width="150" />
            <el-table-column prop="demand" label="需求" width="100" />
            <el-table-column prop="stockNumber" label="仓库发" width="100" />
            <el-table-column prop="directNumber" label="直寄" width="100" />
            <el-table-column prop="mineNumber" label="自购" width="100" />
            <el-table-column label="操作" width="170" fixed="right">
              <template #default="scope">
                <el-button type="primary" link size="small" @click="editItem(scope.row)">改单</el-button>
                <!-- <el-button type="success" link size="small" @click="viewDelivery(scope.row)">查看发货记录</el-button> -->
                <el-button type="warning" link size="small" @click="validateItem(scope.row)">验证</el-button>
                <el-button type="success" link size="small" @click="addEditRecord(scope.row)">编辑记录</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editRecordsDialogVisible" title="编辑记录" width="800px" :close-on-click-modal="false">
      <el-table :data="editRecords" border stripe style="width: 100%;">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="createTime" label="编辑时间" width="180" />
        <el-table-column prop="createOperator" label="编辑人" width="120" />
        <el-table-column prop="flName" label="物料" min-width="150" />
        <el-table-column prop="flColor" label="颜色" width="100" />
        <el-table-column prop="flType" label="规格型号" width="120" />
        <el-table-column prop="beforeStockNumber" label="修改前仓库发" width="120" />
        <el-table-column prop="afterStockNumber" label="修改后仓库发" width="120" />
        <el-table-column prop="beforeDirectNumber" label="修改前直寄" width="120" />
        <el-table-column prop="afterDirectNumber" label="修改后直寄" width="120" />
        <el-table-column prop="beforeMineNumber" label="修改前自购" width="120" />
        <el-table-column prop="afterMineNumber" label="修改后自购" width="120" />
        <el-table-column prop="remark" label="备注" min-width="150" />
      </el-table>
      <template #footer>
        <el-button @click="editRecordsDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editRecordDialogVisible" title="编辑记录" width="500px" :close-on-click-modal="false">
      <div class="edit-form">
        <el-form :model="editRecordForm" label-width="100px">
          <el-form-item label="物料名称">
            <el-input v-model="editRecordForm.flName" placeholder="请输入物料名称" />
          </el-form-item>
          <el-form-item label="颜色">
            <el-input v-model="editRecordForm.flColor" placeholder="请输入颜色" />
          </el-form-item>
          <el-form-item label="规格型号">
            <el-input v-model="editRecordForm.flType" placeholder="请输入规格型号" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="editRecordDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEditRecord">确认修改</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editDialogVisible" title="改单" width="500px" :close-on-click-modal="false">
      <div class="edit-form">
        <el-form :model="editForm" label-width="100px">
          <el-form-item label="物料名称" :disabled="true">
            <el-input v-model="editForm.flName" disabled />
          </el-form-item>
          <el-form-item label="颜色" :disabled="true">
            <el-input v-model="editForm.flColor" disabled />
          </el-form-item>
          <el-form-item label="规格型号" :disabled="true">
            <el-input v-model="editForm.flType" disabled />
          </el-form-item>
          <el-form-item label="需求数量" :disabled="true">
            <el-input v-model="editForm.demand" disabled />
          </el-form-item>
          <el-form-item label="仓库发">
            <el-input-number v-model="editForm.stockNumber" :min="0" :max="editForm.demand" @change="onEditQuantityChange" />
          </el-form-item>
          <el-form-item label="直寄">
            <el-input-number v-model="editForm.directNumber" :min="0" :max="editForm.demand" @change="onEditQuantityChange" />
          </el-form-item>
          <el-form-item label="自购">
            <el-input-number v-model="editForm.mineNumber" :min="0" :max="editForm.demand" @change="onEditQuantityChange" />
          </el-form-item>
          <el-form-item>
            <div class="quantity-summary">
              <span>已分配：</span>
              <span :class="{ 'text-warning': editQuantityTotal > editForm.demand, 'text-success': editQuantityTotal <= editForm.demand }">
                {{ editQuantityTotal }}
              </span>
              <span> / {{ editForm.demand }}</span>
              <span v-if="editQuantityTotal > editForm.demand" class="error-tip">（总量超过需求数，请调整）</span>
            </div>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="editQuantityTotal > editForm.demand" @click="submitEdit">确认改单</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showImportDialog" title="导入生产单数据" width="600px" :close-on-click-modal="false">
      <div class="import-content">
        <div class="import-upload" @click="triggerUpload" @dragover.prevent @drop.prevent="handleDrop">
          <div class="upload-icon">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="#409eff"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
          </div>
          <p class="upload-text">点击或拖拽Excel文件到此处</p>
          <p class="upload-hint">支持 .xlsx, .xls 格式</p>
        </div>
        <input ref="fileInput" type="file" accept=".xlsx,.xls" class="file-input" @change="handleFileChange" />
        
        <div class="order-no-info" v-if="importSourceNo" style="margin-top: 15px;">
          <span class="order-no-label">生产单号：</span><span class="order-no-value">{{ importSourceNo }}</span>
        </div>
        <div class="order-no-info" v-if="importTargetStyle">
          <span class="order-no-label">对标款号：</span><span class="order-no-value">{{ importTargetStyle }}</span>
        </div>
        <div class="order-no-info" v-if="importRemark">
          <span class="order-no-label">备注：</span><span class="order-no-value">{{ importRemark }}</span>
        </div>
        
        <div class="import-info" v-if="importPreviewData.length > 0" style="margin-top: 15px;">
          <div class="info-header" style="margin-bottom: 10px; display: flex; justify-content: space-between;">
            <span>预览数据</span><span class="info-count">共 {{ importPreviewData.length }} 条记录</span>
          </div>
          <el-table :data="importPreviewData" border size="small" height="250">
            <el-table-column prop="flName" label="物料" />
            <el-table-column prop="flColor" label="颜色" />
            <el-table-column prop="flType" label="规格型号" />
            <el-table-column prop="demand" label="需求" />
            <el-table-column prop="stockNumber" label="仓库发" />
            <el-table-column prop="directNumber" label="直寄" />
            <el-table-column prop="mineNumber" label="自购" />
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="showImportDialog = false">取消</el-button>
        <el-button type="primary" :loading="importLoading" @click="handleImport">确认导入</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref as vueRef, onMounted as vueOnMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate';

const inputData = vueRef({ sourceNo: '', createOperator: '', targetStyle: '', count: '', startTime: '', endTime: '' });
const tableData = vueRef([]);
const pageNum = vueRef(1);
const pageSize = vueRef(20);
const total = vueRef(0);
const loading = vueRef(false);
const selectedRow = vueRef([]);
const detailDialogVisible = vueRef(false);
const currentPicking = vueRef(null);
const currentPickingItems = vueRef([]);
const showImportDialog = vueRef(false);
const fileInput = vueRef(null);
const importPreviewData = vueRef([]);
const importRemark = vueRef('');
const importLoading = vueRef(false);
const importSourceNo = vueRef('');
const importTargetStyle = vueRef('');
const importCount = vueRef('');
const importFactory = vueRef('');
const dateRange = vueRef([]);
const exportLoading = vueRef(false);
const editDialogVisible = vueRef(false);
const editRecordsDialogVisible = vueRef(false);
const editRecords = vueRef([]);
const editRecordDialogVisible = vueRef(false);
const editRecordForm = vueRef({
  id: '',
  flName: '',
  flColor: '',
  flType: ''
});
const editForm = vueRef({
  id: '',
  sourceOrderId: '',
  flCode: '',
  flName: '',
  flColor: '',
  flType: '',
  demand: 0,
  originalStockNumber: 0,
  stockNumber: 0,
  directNumber: 0,
  mineNumber: 0
});
const editQuantityTotal = vueRef(0);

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

const openQueryTool = () => {
  window.open('http://134.175.18.3:5001', '_blank');
};

// 获取来源单列表
const getList = () => {
  loading.value = true;
  request.post('/api/fl/getSourceOrderList', {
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

const viewDetail = (row) => {
  currentPicking.value = row;
  getPickingDetail(row, () => {
    detailDialogVisible.value = true;
  });
};

// 获取来源单详情
const getPickingDetail = (row, callback) => {
  request.post('/api/fl/getSourceOrderDetail', { mainId: row.mainId })
  .then(res => {
    currentPickingItems.value = res.data.data || [];
    if (callback) callback();
  })
  .catch(err => {
    ElMessage.error(err.message || '获取详情失败');
  });
};

const editItem = (row) => {
  editForm.value = {
    fatherId: row.mainId,
    id: row.id,
    flCode: row.flCode || '',
    flName: row.flName,
    flColor: row.flColor,
    flType: row.flType,
    demand: row.demand || 0,
    originalStockNumber: row.stockNumber || 0,
    stockNumber: row.stockNumber || 0,
    directNumber: row.directNumber || 0,
    mineNumber: row.mineNumber || 0
  };
  updateEditQuantityTotal();
  editDialogVisible.value = true;
};

const updateEditQuantityTotal = () => {
  const form = editForm.value;
  editQuantityTotal.value = (form.stockNumber || 0) + (form.directNumber || 0) + (form.mineNumber || 0);
};

const onEditQuantityChange = () => {
  updateEditQuantityTotal();
};

const submitEdit = () => {
  if (editQuantityTotal.value > editForm.value.demand) {
    ElMessage.warning('总量不能超过需求数');
    return;
  }
  const stockDiff = editForm.value.stockNumber - editForm.value.originalStockNumber;
  request.post('/api/fl/editSourceOrderItem', {
    id: editForm.value.id,
    fatherId: editForm.value.fatherId,
    flCode: editForm.value.flCode,
    stockNumber: editForm.value.stockNumber,
    stockDiff: stockDiff,
    directNumber: editForm.value.directNumber,
    mineNumber: editForm.value.mineNumber
  })
  .then(() => {
    ElMessage.success('改单成功');
    editDialogVisible.value = false;
    getPickingDetail(currentPicking.value, () => {});
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || '改单失败');
  });
};

const addEditRecord = (row) => {
  editRecordForm.value = {
    id: row.id,
    flName: row.flName || '',
    flColor: row.flColor || '',
    flType: row.flType || ''
  };
  editRecordDialogVisible.value = true;
};

// 提交编辑详细记录
const submitEditRecord = () => {
  if (!editRecordForm.value.flName) {
    ElMessage.warning('物料名称不能为空');
    return;
  }
  request.post('/api/fl/editSourceOrderDetail', {
    id: editRecordForm.value.id,
    flName: editRecordForm.value.flName,
    flColor: editRecordForm.value.flColor,
    flType: editRecordForm.value.flType
  })
  .then(() => {
    ElMessage.success('编辑记录修改成功');
    editRecordDialogVisible.value = false;
    getPickingDetail(currentPicking.value, () => {});
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || '修改编辑记录失败');
  });
};


const viewDelivery = (row) => {
  ElMessage.success('功能暂未开发')
  // request.post('/api/fl/getDeliveryRecords', { itemId: row.id })
  // .then(res => {
  //   const records = res.data.data || [];
  //   if (records.length === 0) {
  //     ElMessage.info('暂无发货记录');
  //     return;
  //   }
  //   const deliveryRecords = records.map((record, index) => ({
  //     '序号': index + 1,
  //     '发货时间': record.deliveryTime,
  //     '发货数量': record.deliveryNumber,
  //     '发货方式': record.deliveryType,
  //     '物流单号': record.trackingNumber,
  //     '备注': record.remark
  //   }));
  //   const ws = XLSX.utils.json_to_sheet(deliveryRecords);
  //   const wb = XLSX.utils.book_new();
  //   XLSX.utils.book_append_sheet(wb, ws, '发货记录');
  //   XLSX.writeFile(wb, `发货记录_${row.flName}.xlsx`);
  //   ElMessage.success('发货记录导出成功');
  // })
  // .catch(err => {
  //   ElMessage.error(err.message || '获取发货记录失败');
  // });
};

// 获取来源单详情
const getSourceDetail = (row, callback) => {
  request.post('/api/fl/getSourceOrderDetail', { mainId: row.mainId })
  .then(res => {
    currentPickingItems.value = res.data.data || [];
    if (callback) callback();
  })
  .catch(err => {
    ElMessage.error(err.message || '获取详情失败');
  });
};

// 生成出库单
const generateOutbound = (row) => {
    request.post('/api/fl/getSourceOrderDetail', { mainId: row.mainId })
    .then((res) => {
      const items = res.data.data || [];
      if (items.length === 0) {
        ElMessage.warning('该生产单无物料明细');
        return;
      }
      const postData = {
        mainId: row.mainId,
        createTime: getDate(),
        createOperator: row.createOperator,
        accessoriesList: items
      };
      return request.post('/api/fl/generateOutOrder', postData);
    })
    .then(() => {
      ElMessage.success('出库单生成成功');
      getList();
    })
    .catch(err => {
      ElMessage.error(err.response.data.message || '生成出库单失败');
    });
  
};

// 作废来源单
const deleteItem = (row) => {
  ElMessageBox.confirm(
    '确定要作废该生产单吗？作废后将无法恢复。',
    '确认作废',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  .then(() => {
    request.post('/api/fl/deleteSourceOrder', { id: row.mainId })
    .then(() => {
      ElMessage.success('作废成功');
      getList();
    })
    .catch(err => {
      ElMessage.error(err.response.data.message || '作废失败');
    });
  })
  .catch(() => {
    ElMessage.info('已取消作废');
  });
};

// 导出生产单报表
const handleExport = () => {
  exportLoading.value = true;
  request.post('/api/fl/getSourceOrderList', {
    pageNum: 1,
    pageSize: 99999,
    ...inputData.value
  })
  .then(res => {
    const data = res.data.data.data || [];
    const exportData = data.map((row, index) => ({
      '序号': index + 1,
      '生产单号': row.sourceNo || '',
      '对标款号': row.targetStyle || '',
      '数量': row.count || '',
      '工厂': row.factory || '',
      '状态': row.complete === 0 ? '已禁用' : 
             row.complete === 1 ? '待配货' : 
             row.complete === 2 ? '配货中' : 
             row.complete === 3 ? '部分配货完成' : 
             row.complete === 4 ? '部分发货完成' : 
             row.complete === 5 ? '配货完成' : '未知',
      '是否出库单': row.isOutNo === 1 ? '已生成' : '未生成',
      '备注': row.remark || '',
      '创建时间': row.createTime || '',
      '创建人员': row.createOperator || ''
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '生产单报表');
    XLSX.writeFile(wb, `生产单报表_${getDate()}.xlsx`);
    ElMessage.success('导出成功');
  })
  .catch(err => {
    ElMessage.error(err.message || '导出失败');
  })
  .finally(() => {
    exportLoading.value = false;
  });
};

const downloadTemplate = () => {
  const fileUrl = 'https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/excel/%E6%9D%A5%E6%BA%90%E5%8D%95%E5%AF%BC%E5%85%A5%E6%A8%A1%E6%9D%BF.xls';
  const link = document.createElement('a');
  link.href = fileUrl;
  link.download = '生产单导入模板.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  ElMessage.success('模板下载中...');
};

const triggerUpload = () => {
  fileInput.value?.click();
};

const handleDrop = (e) => {
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) handleFile(files[0]);
};

const handleFileChange = (e) => {
  const files = e.target.files;
  if (files && files.length > 0) handleFile(files[0]);
};

const handleFile = (file) => {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext !== 'xlsx' && ext !== 'xls') {
    ElMessage.error('请选择Excel文件（.xlsx或.xls格式）');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      console.log('Excel原始数据:', rawData);

      if (rawData.length < 2) {
        ElMessage.warning('文件内容为空或格式不正确');
        return;
      }

      const firstRow = rawData[0] || [];
      const secondRow = rawData[1] || [];

      console.log('第一行:', firstRow);
      console.log('第二行:', secondRow);

      let sourceNo = '';
      let targetStyle = '';
      let count = '';
      let factory = '';
      let remarkText = '';

      if (firstRow.length >= 2) {
        sourceNo = (firstRow[0] || '').toString().trim();
        targetStyle = (firstRow[1] || '').toString().trim();
        count = (firstRow[2] || '').toString().trim();
        factory = firstRow.slice(3).map(c => (c || '').toString().trim()).filter(p => p).join(' ');
      } else {
        const firstCell = (firstRow[0] || '').toString();
        const parts = firstCell.split(/\s+/).filter(p => p && p.trim());

        if (parts.length >= 1) sourceNo = parts[0];
        if (parts.length >= 2) targetStyle = parts[1];
        if (parts.length >= 3) count = parts[2];
        if (parts.length >= 4) factory = parts.slice(3).join(' ');
      }

      if (secondRow[0]) {
        const secondCell = secondRow[0].toString();
        if (secondCell.includes('remark:')) {
          remarkText = secondCell.replace(/remark:/, '').trim();
        } else {
          remarkText = secondCell.trim();
        }
      }

      console.log('解析结果:', { sourceNo, targetStyle, count, factory, remarkText });

      importSourceNo.value = sourceNo;
      importTargetStyle.value = targetStyle;
      importCount.value = count;
      importFactory.value = factory;
      importRemark.value = remarkText;

      let startIndex = 3;
      while (startIndex < rawData.length && (!rawData[startIndex] || !rawData[startIndex][0] || rawData[startIndex][0] === '物料')) {
        startIndex++;
      }

      const items = rawData.slice(startIndex)
        .filter(row => row.length > 0 && row[0] && row[0] !== '物料')
        .map(row => ({
          flName: row[0] || '',
          flColor: row[1] || '',
          flType: row[2] || '',
          demand: Number(row[3]) || 0,
          stockNumber: Number(row[4]) || 0,
          directNumber: Number(row[5]) || 0,
          mineNumber: Number(row[6]) || 0
        }));

      importPreviewData.value = items;
      if (items.length === 0) ElMessage.warning('未找到有效物料数据');
    } catch (error) {
      ElMessage.error('文件解析失败，请检查文件格式');
    }
  };
  reader.readAsArrayBuffer(file);
};

const handleImport = () => {
  if (importPreviewData.value.length === 0) {
    ElMessage.warning('请先上传文件');
    return;
  }
  if (!importSourceNo.value) {
    ElMessage.warning('生产单号不能为空');
    return;
  }
  importLoading.value = true;
  const postData = {
    sourceNo: importSourceNo.value,
    targetStyle: importTargetStyle.value,
    count: importCount.value,
    factory: importFactory.value,
    remark: importRemark.value,
    createTime: getDate(),
    createOperator: localStorage.getItem('nickname') || '管理员',
    accessoriesList: importPreviewData.value
  };

  request.post('/api/fl/addSourceOrder', postData)
  .then(() => {
    ElMessage.success('导入成功');
    importPreviewData.value = [];
    importSourceNo.value = '';
    importTargetStyle.value = '';
    showImportDialog.value = false;
    getList();
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || '导入失败');
  })
  .finally(() => {
    importLoading.value = false;
  });
};

//重新验证辅料编码
const validateItem = (item) => {
  request.post('/api/fl/validateSourceOrder', item)
  .then(() => {
    ElMessage.success('验证成功');
    getSourceDetail(item);
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || '验证失败');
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
.remark-info {
  padding-top: 16px;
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
.table-wrapper {
  flex: 1;
  overflow: hidden;
  margin-top: 16px;
}
.import-content {
  padding: 20px 0;
}
.import-upload {
  border: 2px dashed #ddd;
  border-radius: 8px;
  padding: 30px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s, background 0.3s;
}
.import-upload:hover {
  border-color: #409eff;
  background: #f8fafc;
}
.upload-icon {
  margin-bottom: 12px;
}
.upload-text {
  font-size: 14px;
  color: #333;
  margin: 0 0 8px;
}
.upload-hint {
  font-size: 12px;
  color: #999;
  margin: 0;
}
.file-input {
  display: none;
}
.edit-form {
  padding: 20px;
}
.quantity-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #666;
}
.text-warning {
  color: #e6a23c;
  font-weight: 600;
}
.text-success {
  color: #67c23a;
  font-weight: 600;
}
.error-tip {
  color: #f56c6c;
  font-size: 12px;
}
</style>