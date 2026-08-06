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
          <el-select v-model="inputData.complete" placeholder="请选择状态" clearable style="width: 150px;">
            <el-option label="未开始" :value="1" />
            <el-option label="已派单" :value="2" />
            <el-option label="拣货中" :value="3" />
            <el-option label="已完成" :value="4" />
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
            <span class="header-title">拣货单报表</span>
            <div class="header-actions">
              <el-button type="success" plain @click="exportPickingDetail">导出明细</el-button>
              <el-button type="primary" plain @click="batchPrintFlDetail">批量打印辅料</el-button>
              <el-button type="warning" plain @click="showTempPrintDialog = true">临时打印</el-button>
            </div>
          </div>
        </template>

        <div class="table-content">
          <el-table
            ref="pickingTable"
            border
            stripe
            :data="tableData"
            v-loading="loading"
            header-cell-class-name="table-header-gray"
            style="width: 100%"
            height="540"
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="55" align="center" />
            <el-table-column label="拣货单号" width="150" prop="pickingNo" />
            <el-table-column label="生产单号" width="150" prop="sourceNo" />
            <el-table-column label="款号" width="180" prop="targetStyle" />
            <el-table-column label="件数" width="100" prop="count" />
            <el-table-column label="状态" width="100" prop="complete" align="center">
              <template #default="scope">
                <el-tag v-if="scope.row.complete === 1" type="info" size="small">未开始</el-tag>
                <el-tag v-else-if="scope.row.complete === 2" type="warning" size="small">已派单</el-tag>
                <el-tag v-else-if="scope.row.complete === 3" type="primary" size="small">拣货中</el-tag>
                <el-tag v-else-if="scope.row.complete === 4" type="success" size="small">已完成</el-tag>
                <el-tag v-else type="info" size="small">未知</el-tag>
              </template>
            </el-table-column>
            
            <el-table-column label="派单时间" width="180" prop="pickTime" />
            <el-table-column label="拣货开始时间" width="180" prop="startTime" />
            <el-table-column label="拣货结束时间" width="180" prop="endTime" />
            <el-table-column label="拣货人员" width="110" prop="pickingOperator" />
            <el-table-column label="创建人" width="120" prop="createOperator" />
            <el-table-column label="创建时间" width="180" prop="createTime" />
            <el-table-column label="操作" width="230" fixed="right">
              <template #default="scope">
                <el-button type="primary" link size="small" @click="viewDetail(scope.row)">查看详细</el-button>
                <el-button type="success" link size="small" @click="showAssignDialog(scope.row)" v-if="scope.row.complete === 1 || scope.row.complete === 2">派单</el-button>
                <el-button type="info" link size="small" @click="printBarcode(scope.row)" v-if="scope.row.complete > 1">打印条码</el-button>
                <el-button type="danger" link size="small" @click="voidPicking(scope.row)">作废</el-button>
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

    <el-dialog v-model="detailDialogVisible" title="拣货单详情" width="70%" :close-on-click-modal="false" class="detail-dialog">
      <div class="dialog-content-wrapper">
        <div class="detail-header">
          <div class="detail-info"><span class="info-label">拣货单号：</span><span class="info-value">{{ currentPicking?.pickingNo }}</span></div>
          <div class="detail-info"><span class="info-label">生产单号：</span><span class="info-value">{{ currentPicking?.sourceNo }}</span></div>
          <div class="detail-info"><span class="info-label">厂家：</span><span class="info-value">{{ currentPicking?.factory }}</span></div>
          <div class="detail-info"><span class="info-label">款号：</span><span class="info-value">{{ currentPicking?.targetStyle }}（{{ currentPicking?.count }}）</span></div>
          <div class="detail-actions">
            <el-button type="primary" size="small" @click="validateStock">验证库存</el-button>
            <el-button type="warning" size="small" @click="showReassignModal">重新分配库位</el-button>
          </div>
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
            <el-table-column prop="availableNumber" label="可用库存" width="100" align="center">
              <template #default="scope">
                <span v-if="scope.row.availableNumber !== undefined" :class="scope.row.availableNumber < scope.row.stockNumber ? 'stock-warning' : ''">
                  {{ scope.row.availableNumber }}
                </span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column prop="stockNumber" label="需求数量" width="100" />
            <el-table-column prop="realNumber" label="拣货数量" width="100" />
            <el-table-column label="图片" width="180" align="center">
              <template #default="scope">
                <template v-if="scope.row.imageUrl">
                  <el-button 
                    type="text" 
                    size="small" 
                    @click="previewImage(scope.row.imageUrl)"
                  >查看</el-button>
                  <el-button 
                    type="text" 
                    size="small" 
                    @click="downloadAllImagesFromRow(scope.row)"
                  >下载</el-button>
                </template>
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
      <div class="image-preview-container">
        <div class="preview-nav" v-if="previewImageUrls.length > 1">
          <el-button 
            type="primary" 
            icon="ArrowLeft" 
            @click="prevImage" 
            :disabled="currentImageIndex === 0"
            circle
          ></el-button>
          <span class="image-counter">{{ currentImageIndex + 1 }} / {{ previewImageUrls.length }}</span>
          <el-button 
            type="primary" 
            icon="ArrowRight" 
            @click="nextImage" 
            :disabled="currentImageIndex === previewImageUrls.length - 1"
            circle
          ></el-button>
        </div>
        <el-image :src="previewImageUrls[currentImageIndex]" fit="contain" style="width: 100%; height: 400px;" />
        <div class="image-indicators" v-if="previewImageUrls.length > 1">
          <span 
            v-for="(url, index) in previewImageUrls" 
            :key="index"
            :class="['indicator', { active: index === currentImageIndex }]"
            @click="goToImage(index)"
          ></span>
        </div>
        <div class="image-download">
          <el-button type="primary" size="small" @click="downloadCurrentImage">下载当前图片</el-button>
          <el-button type="success" size="small" @click="downloadAllImages" v-if="previewImageUrls.length > 1">下载全部图片</el-button>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="assignDialogVisible" title="派单" width="500px" :close-on-click-modal="false">
      <div class="assign-content">
        <div class="assign-info">
          <span class="assign-label">拣货单号：</span><span class="assign-value">{{ assignPicking?.pickingNo }}</span>
        </div>
        <el-form :model="assignFormData" label-width="100px">
          <el-form-item label="选择人员">
            <el-select
              v-model="assignFormData.selectedUserId"
              filterable
              remote
              reserve-keyword
              placeholder="请输入用户名搜索"
              :remote-method="searchUsers"
              :loading="userLoading"
              @change="handleUserChange"
              style="width: 100%"
            >
              <el-option
                v-for="item in userList"
                :key="item.id"
                :label="item.nickName"
                :value="item.id"
              >
                <span style="float: left">{{ item.nickName }}</span>
                <span style="float: right; color: #8492a6; font-size: 13px;">{{ item.userName }}</span>
              </el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="已选人员" v-if="selectedUser">
            <div class="selected-user">
              <span class="user-name">{{ selectedUser.nickName }}</span>
              <span class="user-account">(账号: {{ selectedUser.userName }})</span>
            </div>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="assignDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="assignLoading" @click="handleAssign" :disabled="!selectedUser">确认派单</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="voidDialogVisible" title="作废确认" width="400px" :close-on-click-modal="false">
      <div class="void-content">
        <div class="void-warning">
          <i class="el-icon-warning" style="font-size: 24px; color: #e6a23c;"></i>
        </div>
        <div class="void-message">
          <p>确定要作废拣货单 <span class="void-no">{{ voidPickingItem?.pickingNo }}</span> 吗？</p>
          <p class="void-tip">作废后将无法恢复，请谨慎操作。</p>
        </div>
      </div>
      <template #footer>
        <el-button @click="voidDialogVisible = false">取消</el-button>
        <el-button type="danger" :loading="voidLoading" @click="confirmVoid">确认作废</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="reassignDialogVisible" title="重新分配库位" width="600px" :close-on-click-modal="false">
      <div class="reassign-content">
        <div class="reassign-info">
          <span class="reassign-label">拣货单号：</span><span class="reassign-value">{{ currentPicking?.pickingNo }}</span>
        </div>
        <div class="reassign-tip">请选择需要重新分配库位的物料，系统将自动分配可用库位</div>
        <el-table 
          :data="currentPickingItems" 
          border 
          stripe 
          style="width: 100%; margin-top: 16px;"
          :row-key="(row) => row.id"
          @selection-change="handleReassignSelectionChange"
        >
          <el-table-column type="selection" width="50" align="center" />
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column prop="flCode" label="物料编码" width="100" />
          <el-table-column prop="flName" label="物料" min-width="200" />
          <el-table-column prop="flColor" label="颜色" width="120"/>
          <el-table-column prop="flType" label="规格型号" width="150" />
          <el-table-column prop="storageCode" label="当前库位" width="120" />
          <el-table-column prop="stockNumber" label="需求数量" width="100" />
          <el-table-column prop="availableNumber" label="可用库存" width="100" align="center">
            <template #default="scope">
              <span v-if="scope.row.availableNumber !== undefined" :class="scope.row.availableNumber < scope.row.stockNumber ? 'stock-warning' : ''">
                {{ scope.row.availableNumber }}
              </span>
              <span v-else>-</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <template #footer>
        <el-button @click="reassignDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="reassignLoading" @click="handleReassign">确认分配</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showTempPrintDialog" title="临时批量打印辅料" width="600px" :close-on-click-modal="false">
      <div class="import-content">
        <div class="import-upload" @click="triggerTempPrintUpload" @dragover.prevent @drop.prevent="handleTempPrintDrop">
          <div class="upload-icon">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="#409eff"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
          </div>
          <p class="upload-text">点击或拖拽Excel文件到此处</p>
          <p class="upload-hint">支持 .xlsx, .xls 格式</p>
        </div>
        <input ref="tempPrintFileInput" type="file" accept=".xlsx,.xls" class="file-input" @change="handleTempPrintFileChange" />

        <div class="order-no-info" v-if="tempPrintSourceNo" style="margin-top: 15px;">
          <span class="order-no-label">生产单号：</span><span class="order-no-value">{{ tempPrintSourceNo }}</span>
        </div>
        <div class="order-no-info" v-if="tempPrintTargetStyle">
          <span class="order-no-label">对标款号：</span><span class="order-no-value">{{ tempPrintTargetStyle }}</span>
        </div>
        <div class="order-no-info" v-if="tempPrintRemark">
          <span class="order-no-label">备注：</span><span class="order-no-value">{{ tempPrintRemark }}</span>
        </div>

        <div class="import-info" v-if="tempPrintPreviewData.length > 0" style="margin-top: 15px;">
          <div class="info-header" style="margin-bottom: 10px; display: flex; justify-content: space-between;">
            <span>预览数据</span><span class="info-count">共 {{ tempPrintPreviewData.length }} 条记录</span>
          </div>
          <el-table :data="tempPrintPreviewData" border size="small" height="250">
            <el-table-column prop="flName" label="物料" />
            <el-table-column prop="flColor" label="颜色" />
            <el-table-column prop="flType" label="规格型号" />
            <el-table-column prop="demand" label="需求" />
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="showTempPrintDialog = false">取消</el-button>
        <el-button type="primary" @click="handleTempPrint" :disabled="tempPrintPreviewData.length === 0">确认打印</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref as vueRef, onMounted as vueOnMounted, watch as vueWatch } from 'vue';
import { ElMessage, ElLoading } from 'element-plus';
import { Search, User } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate';
import JsBarcode from 'jsbarcode'
import * as XLSX from 'xlsx';

const inputData = vueRef({ pickingNo: '', sourceNo: '', outStorageCode: '', createOperator: '', targetStyle: '', count: '', startTime: '', endTime: '' });
const tableData = vueRef([]);
const pageNum = vueRef(1);
const pageSize = vueRef(20);
const total = vueRef(0);
const loading = vueRef(false);
const detailDialogVisible = vueRef(false);
const currentPicking = vueRef(null);
const currentPickingItems = vueRef([]);
const previewImageUrls = vueRef([]);
const currentImageIndex = vueRef(0);
const imagePreviewVisible = vueRef(false);
const dateRange = vueRef([]);

const assignDialogVisible = vueRef(false);
const assignPicking = vueRef(null);
const assignFormData = vueRef({ selectedUserId: '' });

const voidDialogVisible = vueRef(false);
const voidPickingItem = vueRef(null);
const voidLoading = vueRef(false);
const userList = vueRef([]);
const userLoading = vueRef(false);
const selectedUser = vueRef(null);
const assignLoading = vueRef(false);

const reassignDialogVisible = vueRef(false);
const reassignSelectedItems = vueRef([]);
const reassignLoading = vueRef(false);

const pickingTable = vueRef(null);
const selectedRows = vueRef([]);

const showTempPrintDialog = vueRef(false);
const tempPrintFileInput = vueRef(null);
const tempPrintPreviewData = vueRef([]);
const tempPrintSourceNo = vueRef('');
const tempPrintTargetStyle = vueRef('');
const tempPrintRemark = vueRef('');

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
  request.post('/api/fl/getPickingOrderList', {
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
  if (url.includes(';')) {
    previewImageUrls.value = url.split(';');
  } else {
    previewImageUrls.value = [url];
  }
  currentImageIndex.value = 0;
  imagePreviewVisible.value = true;
};

const prevImage = () => {
  if (currentImageIndex.value > 0) {
    currentImageIndex.value--;
  }
};

const nextImage = () => {
  if (currentImageIndex.value < previewImageUrls.value.length - 1) {
    currentImageIndex.value++;
  }
};

const goToImage = (index) => {
  currentImageIndex.value = index;
};

const downloadImage = async (url, filename) => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(objectUrl);
    ElMessage.success('图片下载成功');
  } catch (error) {
    try {
      window.open(url, '_blank');
      ElMessage.info('已在新标签页打开图片，请手动保存');
    } catch (e) {
      ElMessage.error('图片下载失败');
    }
  }
};

const downloadCurrentImage = () => {
  const url = previewImageUrls.value[currentImageIndex.value];
  if (!url) {
    ElMessage.warning('没有可下载的图片');
    return;
  }
  const filename = `图片_${currentImageIndex.value + 1}_${Date.now()}.png`;
  downloadImage(url, filename);
};

const downloadAllImages = () => {
  if (previewImageUrls.value.length === 0) {
    ElMessage.warning('没有可下载的图片');
    return;
  }
  previewImageUrls.value.forEach((url, index) => {
    setTimeout(() => {
      const filename = `图片_${index + 1}_${Date.now()}.png`;
      downloadImage(url, filename);
    }, index * 300);
  });
};

const downloadAllImagesFromRow = (row) => {
  if (!row.imageUrl) {
    ElMessage.warning('没有可下载的图片');
    return;
  }
  const urls = row.imageUrl.includes(';') ? row.imageUrl.split(';') : [row.imageUrl];
  const baseName = row.flCode || row.flName || '物料';
  urls.forEach((url, index) => {
    setTimeout(() => {
      const filename = `${baseName}_图片_${index + 1}_${Date.now()}.png`;
      downloadImage(url, filename);
    }, index * 300);
  });
};

const voidPicking = (row) => {
  voidPickingItem.value = row;
  voidDialogVisible.value = true;
};

const confirmVoid = () => {
  if (!voidPickingItem.value) {
    return;
  }
  
  voidLoading.value = true;
  request.post('/api/fl/voidPickingOrder', {
    id: voidPickingItem.value.id,
    mainId: voidPickingItem.value.mainId
  })
  .then(res => {
    ElMessage.success(res.data.message || '作废成功');
    voidDialogVisible.value = false;
    getList();
    voidLoading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '作废失败');
    voidLoading.value = false;
  });
};

const printBarcode = (row) => {

  // 创建隐藏iframe
  const iframe = document.createElement('iframe');

  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';

  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;

  doc.open();

  doc.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>打印条码</title>

      <style>
        @page{
          size:100mm 100mm;
          margin:0;
        }

        *{
          margin:0;
          padding:0;
          box-sizing:border-box;
        }

        body{
          width:100mm;
          height:100mm;
          font-family:Microsoft YaHei,sans-serif;
          overflow:hidden;
        }

        .label{
          width:100mm;
          height:100mm;
          padding:5mm;
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
          position:relative;
        }

        .label-tag{
          position:absolute;
          top:2mm;
          left:3mm;
          font-size:14px;
          font-weight:bold;
          color:#333;
        }

        .title{
          font-size:28px;
          font-weight:bold;
          margin-bottom:4px;
        }

        .barcode{
          margin:0px 0;
        }

        .info{
          margin-bottom:4px;
          font-size:20px;
          line-height:40px;
        }
        
        .source-no{
          font-size:23px;
          font-weight:bold;
          line-height:36px;
          margin-bottom:6px;
         
        }
        .style-no{
          font-size:25px;
          line-height:40px;
          text-align:center;
          font-weight:bold;
        }
        .person{
          font-size:40px;
          line-height:60px;
          font-weight:bold;
        }
        
        .date{
          font-size:22px;
          line-height:22px;
        }

        svg{
          width:70mm;
          height:25mm;
        }
      </style>
    </head>

    <body>
      <div class="label">
        <div class="label-tag">拣货单</div>
        <div class="source-no">
          生产单号：${row.sourceNo || '-'}
        </div>

        <div class="style-no">
          款号：${row.targetStyle || '-'}(${row.count || '-'}）
        </div>

        
        <svg id="barcode"></svg>

        <div class="title">
          ${row.pickingNo}
        </div>

       

        <div class="person">
          操作人：${row.pickingOperator || '-'}
        </div>

        <div class="date">
          日期：${row.endTime || row.createTime || ''}
        </div>

      </div>
    </body>
    </html>
  `);

  doc.close();

  // iframe加载完成
  iframe.onload = () => {

    const svg = iframe.contentDocument.getElementById('barcode');

    // 生成条码
    JsBarcode(svg, row.pickingNo, {
      format: "CODE128",
      width: 1.2,
      height: 30,
      displayValue: false,
      margin: 0
    });

    // 等待svg渲染完成
    setTimeout(() => {

      iframe.contentWindow.focus();

      iframe.contentWindow.print();

      // 打印完成删除iframe
      const removeFrame = () => {
        setTimeout(() => {
          document.body.contains(iframe) &&
          document.body.removeChild(iframe);
        }, 500);
      };

      iframe.contentWindow.onafterprint = removeFrame;

      // 部分浏览器不触发onafterprint
      setTimeout(removeFrame, 3000);

    }, 300);
  };
};

const showAssignDialog = (row) => {
  assignPicking.value = row;
  selectedUser.value = null;
  assignFormData.value = { selectedUserId: '' };
  userList.value = [];
  assignDialogVisible.value = true;
  // 初始加载用户列表
  searchUsers('');
};

const searchUsers = (query) => {
  userLoading.value = true;
  request.post('/api/fl/selectUserlList', {
    pageNum: 1,
    pageSize: 50,
    nickName: query || ''
  })
  .then(res => {
    userList.value = res.data.data.data || [];
    userLoading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取用户列表失败');
    userLoading.value = false;
  });
};

const handleUserChange = (userId) => {
  if (userId) {
    selectedUser.value = userList.value.find(item => String(item.id) === String(userId)) || null;
  } else {
    selectedUser.value = null;
  }
};

const handleAssign = () => {
  if (!selectedUser.value || !assignPicking.value) {
    ElMessage.warning('请选择用户');
    return;
  }
  assignLoading.value = true;
  request.post('/api/fl/assignPickingOrder', {
    id: assignPicking.value.id,
    mainId: assignPicking.value.mainId,
    fatherId: assignPicking.value.fatherId,
    pickTime: getDate(),
    userId: selectedUser.value.id,
  })
  .then(res => {
    ElMessage.success(res.data.message || '派单成功');
    assignDialogVisible.value = false;
    getList();
    assignLoading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '派单失败');
    assignLoading.value = false;
  });
};

const validateStock = () => {
  const filterItems = currentPickingItems.value.filter(item => item.complete !== 1);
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
      const targetItem = currentPickingItems.value.find(item => item.id === stockItem.id);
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

const showReassignModal = () => {
  reassignSelectedItems.value = currentPickingItems.value.filter(item => !item.storageCode || (item.availableNumber !== undefined && item.availableNumber === 0));
  reassignDialogVisible.value = true;
};

const handleReassignSelectionChange = (selection) => {
  reassignSelectedItems.value = selection;
};

const handleReassign = () => {
  if (reassignSelectedItems.value.length === 0) {
    ElMessage.warning('请选择需要重新分配库位的物料');
    return;
  }
  reassignLoading.value = true;
  const updateData = reassignSelectedItems.value.map(item => ({
    id: item.id,
    flCode: item.flCode,
    stockNumber: item.stockNumber
  }));
  request.post('/api/fl/reassignPickingItemStorage', updateData)
  .then(res => {
    ElMessage.success(res.data.message || '重新分配库位成功');
    reassignDialogVisible.value = false;
    viewDetail(currentPicking.value);
    reassignLoading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '重新分配库位失败');
    reassignLoading.value = false;
  });
};

const handleSelectionChange = (val) => {
  selectedRows.value = val;
};

const exportPickingDetail = async () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先勾选需要导出的拣货单');
    return;
  }
  const loadingInstance = ElLoading.service({
    message: '正在导出...'
  });
  try {
    const wb = XLSX.utils.book_new();
    const sheetNameCount = {};
    for (const row of selectedRows.value) {
      const res = await request.post('/api/fl/getPickingOrderDetail', { id: row.id });
      const items = res.data.data || [];
      let baseSheetName = row.sourceNo || `拣货单${row.id}`;
      if (sheetNameCount[baseSheetName] !== undefined) {
        sheetNameCount[baseSheetName]++;
        baseSheetName = `${baseSheetName}_${sheetNameCount[baseSheetName]}`;
      } else {
        sheetNameCount[baseSheetName] = 0;
      }
      const sheetName = baseSheetName;
      const aoaData = [];
      aoaData.push(['生产单号：' + (row.sourceNo || ''), '款号：' + (row.targetStyle || '')+"("+(row.count || '')+")"]);
      aoaData.push([ '厂家：' + (row.factory || '')]);
      aoaData.push([]);
      aoaData.push(['序号',  '物料名称', '颜色', '规格型号', '需求数量', '拣货数量']);
      items.forEach((item, index) => {
        aoaData.push([
          index + 1,
          item.flName || '',
          item.flColor || '',
          item.flType || '',
          item.stockNumber || '',
          item.realNumber || ''
        ]);
      });
      const ws = XLSX.utils.aoa_to_sheet(aoaData);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
    XLSX.writeFile(wb, `拣货单明细_${getDate()}.xlsx`);
    ElMessage.success('导出成功');
  } catch (err) {
    ElMessage.error(err.response?.data?.message || err.message || '导出失败');
  } finally {
    loadingInstance.close();
  }
};

const batchPrintFlDetail = async () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先勾选需要打印的拣货单');
    return;
  }
  const loadingInstance = ElLoading.service({
    message: '正在准备打印...'
  });
  try {
    let printHtml = '';
    for (const row of selectedRows.value) {
      const res = await request.post('/api/fl/getPickingOrderDetail', { id: row.id });
      const items = res.data.data || [];
      const flDetailHtml = items.map(item => {
        const flFullName = `${item.flName || ''}${item.flColor ? '-' + item.flColor : ''}${item.flType ? '-' + item.flType : ''}`;
        return `
          <div class="fl-item">
            <div class="fl-header">
              <div class="fl-source-no">生产单号：${row.sourceNo || '-'}</div>
              <div class="fl-date">日期：${getDate()}</div>
            </div>
            <div class="fl-main">
              <div class="fl-style">款号：<span>${row.targetStyle || '-'}</span></div>
              <div class="fl-count">件数：<span>${row.count || '-'}</span></div>
            </div>
            <div class="fl-fullname">辅料全称：<span>${flFullName || '-'}</span></div>
            <div class="fl-footer">
              <div class="fl-stock">需求数量：<span>${item.stockNumber || '-'}</span></div>
              <div class="fl-operator">拣货员：${row.pickingOperator || '-'}</div>
            </div>
          </div>
        `;
      }).join('');
      printHtml += flDetailHtml;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(` 
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>批量打印辅料</title>
        <style>
          @page {
            size: 80mm 40mm;
            margin: 0;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            width: 80mm;
            font-family: Microsoft YaHei, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .fl-item {
            width: 80mm;
            height: 40mm;
            padding: 2mm 3mm;
            page-break-after: always;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          .fl-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1mm;
          }
          .fl-source-no {
            font-size: 9px;
            color: #333;
            font-weight: 500;
            flex: 1;
            white-space: normal;
            word-break: break-all;
            line-height: 10px;
          }
          .fl-date {
            font-size: 8px;
            color: #666;
          }
          .fl-main {
            display: flex;
            gap: 4mm;
            margin-bottom: 1mm;
          }
          .fl-style {
            font-size: 10px;
            color: #333;
          }
          .fl-style span {
            font-size: 12px;
            font-weight: bold;
            color: #000;
            white-space: normal;
            word-break: break-all;
          }
          .fl-count {
            font-size: 10px;
            color: #333;
          }
          .fl-count span {
            font-size: 12px;
            font-weight: bold;
            color: #000;
          }
          .fl-fullname {
            font-size: 10px;
            color: #333;
            margin-bottom: 1mm;
          }
          .fl-fullname span {
            font-size: 15px;
            font-weight: bold;
            color: #000;
            display: block;
            margin-top: 0.5mm;
            white-space: normal;
            overflow-wrap: break-word;
            line-height: 18px;
          }
          .fl-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .fl-stock {
            font-size: 10px;
            color: #333;
          }
          .fl-stock span {
            font-size: 14px;
            font-weight: bold;
            color: #e63946;
          }
          .fl-operator {
            font-size: 9px;
            color: #666;
            white-space: normal;
            word-break: break-all;
          }
        </style>
      </head>
      <body>
        ${printHtml}
      </body>
      </html>
    `);
    doc.close();

    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        const removeFrame = () => {
          setTimeout(() => {
            document.body.contains(iframe) && document.body.removeChild(iframe);
          }, 500);
        };
        iframe.contentWindow.onafterprint = removeFrame;
        setTimeout(removeFrame, 3000);
      }, 300);
    };

    ElMessage.success('打印任务已提交');
  } catch (err) {
    ElMessage.error(err.response?.data?.message || err.message || '打印失败');
  } finally {
    loadingInstance.close();
  }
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

const triggerTempPrintUpload = () => {
  tempPrintFileInput.value?.click();
};

const handleTempPrintDrop = (e) => {
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) handleTempPrintFile(files[0]);
};

const handleTempPrintFileChange = (e) => {
  const files = e.target.files;
  if (files && files.length > 0) handleTempPrintFile(files[0]);
  e.target.value = '';
};

const handleTempPrintFile = (file) => {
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

      if (rawData.length < 4) {
        ElMessage.warning('文件内容为空或格式不正确');
        return;
      }

      const firstRow = rawData[0] || [];
      const secondRow = rawData[1] || [];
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

      if (factory && !remarkText) {
        remarkText = factory;
      }

      tempPrintSourceNo.value = sourceNo;
      tempPrintTargetStyle.value = targetStyle;
      tempPrintRemark.value = remarkText;

      let startIndex = 3;
      while (startIndex < rawData.length && (!rawData[startIndex] || !rawData[startIndex][0] || rawData[startIndex][0] === '物料')) {
        startIndex++;
      }

      const items = rawData.slice(startIndex)
        .filter(row => row.length > 0 && row[0] && row[0] !== '物料')
        .map(row => ({
          flName: (row[0] || '').toString().trim(),
          flColor: (row[1] || '').toString().trim(),
          flType: (row[2] || '').toString().trim(),
          demand: Number(row[3]) || 0,
          sourceNo: sourceNo,
          targetStyle: targetStyle,
          count: count
        }));

      tempPrintPreviewData.value = items;
      if (items.length === 0) ElMessage.warning('未找到有效物料数据');
    } catch (error) {
      ElMessage.error('文件解析失败，请检查文件格式');
    }
  };
  reader.readAsArrayBuffer(file);
};

const handleTempPrint = () => {
  if (tempPrintPreviewData.value.length === 0) {
    ElMessage.warning('请先上传文件');
    return;
  }
  const loadingInstance = ElLoading.service({
    message: '正在准备打印...'
  });
  try {
    let printHtml = '';
    for (const row of tempPrintPreviewData.value) {
      const flFullName = `${row.flName || ''}${row.flColor ? '-' + row.flColor : ''}${row.flType ? '-' + row.flType : ''}`;
      printHtml += `
        <div class="fl-item">
          <div class="fl-header">
            <div class="fl-source-no">生产单号：${row.sourceNo || '-'}</div>
            <div class="fl-date">日期：${getDate()}</div>
          </div>
          <div class="fl-main">
            <div class="fl-style">款号：<span>${row.targetStyle || '-'}</span></div>
            <div class="fl-count">件数：<span>${row.count || '-'}</span></div>
          </div>
          <div class="fl-fullname">辅料全称：<span>${flFullName || '-'}</span></div>
          <div class="fl-footer">
            <div class="fl-stock">需求数量：<span>${row.demand || '-'}</span></div>
            <div class="fl-operator">拣货员：-</div>
          </div>
        </div>
      `;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(` 
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>临时批量打印辅料</title>
        <style>
          @page {
            size: 80mm 40mm;
            margin: 0;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            width: 80mm;
            font-family: Microsoft YaHei, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .fl-item {
            width: 80mm;
            height: 40mm;
            padding: 2mm 3mm;
            page-break-after: always;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          .fl-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1mm;
          }
          .fl-source-no {
            font-size: 9px;
            color: #333;
            font-weight: 500;
            flex: 1;
            white-space: normal;
            word-break: break-all;
            line-height: 10px;
          }
          .fl-date {
            font-size: 8px;
            color: #666;
          }
          .fl-main {
            display: flex;
            gap: 4mm;
            margin-bottom: 1mm;
          }
          .fl-style {
            font-size: 10px;
            color: #333;
          }
          .fl-style span {
            font-size: 12px;
            font-weight: bold;
            color: #000;
            white-space: normal;
            word-break: break-all;
          }
          .fl-count {
            font-size: 10px;
            color: #333;
          }
          .fl-count span {
            font-size: 12px;
            font-weight: bold;
            color: #000;
          }
          .fl-fullname {
            font-size: 10px;
            color: #333;
            margin-bottom: 1mm;
          }
          .fl-fullname span {
            font-size: 15px;
            font-weight: bold;
            color: #000;
            display: block;
            margin-top: 0.5mm;
            white-space: normal;
            overflow-wrap: break-word;
            line-height: 18px;
          }
          .fl-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .fl-stock {
            font-size: 10px;
            color: #333;
          }
          .fl-stock span {
            font-size: 14px;
            font-weight: bold;
            color: #e63946;
          }
          .fl-operator {
            font-size: 9px;
            color: #666;
            white-space: normal;
            word-break: break-all;
          }
        </style>
      </head>
      <body>
        ${printHtml}
      </body>
      </html>
    `);
    doc.close();

    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        const removeFrame = () => {
          setTimeout(() => {
            document.body.contains(iframe) && document.body.removeChild(iframe);
          }, 500);
        };
        iframe.contentWindow.onafterprint = removeFrame;
        setTimeout(removeFrame, 3000);
      }, 300);
    };

    ElMessage.success('打印任务已提交');
  } catch (err) {
    ElMessage.error(err.response?.data?.message || err.message || '打印失败');
  } finally {
    loadingInstance.close();
  }
};



vueWatch(showTempPrintDialog, (val) => {
  if (!val) {
    tempPrintPreviewData.value = [];
    tempPrintSourceNo.value = '';
    tempPrintTargetStyle.value = '';
    tempPrintRemark.value = '';
  }
});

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
.header-actions {
  display: flex;
  gap: 10px;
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
.assign-content {
  padding: 10px 0;
}
.assign-info {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.assign-label {
  font-size: 14px;
  color: #666;
}
.assign-value {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}
.selected-user {
  padding: 8px 12px;
  background-color: #f0f7ff;
  border: 1px solid #d9ecff;
  border-radius: 4px;
  display: flex;
  align-items: center;
}
.user-name {
  font-size: 14px;
  font-weight: 600;
  color: #409eff;
}
.user-account {
  font-size: 13px;
  color: #8492a6;
  margin-left: 8px;
}
.image-preview-container {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.preview-nav {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
}
.image-counter {
  font-size: 14px;
  color: #606266;
  min-width: 80px;
  text-align: center;
}
.image-indicators {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
.indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #d9d9d9;
  cursor: pointer;
  transition: background-color 0.3s;
}
.indicator.active {
  background-color: #409eff;
}
.image-download {
  display: flex;
  gap: 12px;
  margin-top: 16px;
  justify-content: center;
}
.void-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;
}
.void-warning {
  margin-bottom: 16px;
}
.void-message {
  text-align: center;
}
.void-no {
  font-weight: 600;
  color: #e6a23c;
}
.void-tip {
  font-size: 13px;
  color: #909399;
  margin-top: 8px;
}
.stock-warning {
  color: #f56c6c;
  font-weight: 600;
}
.detail-actions {
  display: flex;
  gap: 10px;
  margin-left: auto;
}
.reassign-content {
  padding: 10px 0;
}
.reassign-info {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}
.reassign-tip {
  font-size: 13px;
  color: #e6a23c;
  background: #fdf6ec;
  padding: 8px 12px;
  border-radius: 4px;
  margin-bottom: 12px;
}
.reassign-label {
  font-size: 14px;
  color: #666;
}
.reassign-value {
  font-size: 14px;
  font-weight: 600;
  color: #333;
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
.order-no-info {
  display: flex;
  align-items: center;
}
.order-no-label {
  font-size: 14px;
  color: #666;
}
.order-no-value {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}
.info-header {
  font-size: 14px;
  color: #333;
  font-weight: 600;
}
.info-count {
  font-size: 13px;
  color: #909399;
}
</style>