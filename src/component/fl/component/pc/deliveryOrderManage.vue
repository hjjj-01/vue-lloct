<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <!-- <el-form-item label="发货单号">
          <el-input v-model="inputData.deliveryNo" placeholder="请输入发货单号" clearable @keyup.enter="getList" />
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
            <el-option label="待集货" :value="1" />
            <el-option label="已集货" :value="2" />
            <el-option label="已发货" :value="3" />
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
        <!-- <el-button type="success" plain @click="exportDelivery">导出发货单</el-button> -->
      </div>
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">发货单报表</span>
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
            <el-table-column type="index" label="#" width="60" align="center" />
            <el-table-column label="发货单号" width="150" prop="shipCode" />
            <el-table-column label="生产单号" width="150" prop="sourceNo" />
            <el-table-column label="物流单号" width="150" prop="logisticsCode" />
            <el-table-column label="款号" width="200" prop="targetStyle" />
            <el-table-column label="件数" width="120" prop="count" />
            <el-table-column label="工厂" width="150" prop="factory" />
            <el-table-column label="状态" width="120" prop="status" align="center">
              <template #default="scope">
                <el-tag v-if="scope.row.complete === 1" type="warning" size="small">待集货</el-tag>
                <el-tag v-else-if="scope.row.complete === 2" type="primary" size="small">已集货</el-tag>
                <el-tag v-else-if="scope.row.complete === 3" type="success" size="small">已发货</el-tag>
                <el-tag v-else type="info" size="small">未知</el-tag>
              </template>
            </el-table-column>
           
            
            <el-table-column label="发货时间" width="180" prop="endTime" />
            <el-table-column label="备注" width="200" prop="remark" />
            <el-table-column label="集货位置" width="150" prop="storageCode" />
            <el-table-column label="创建人" width="120" prop="createOperator" />
            <el-table-column label="创建时间" width="180" prop="createTime" />
            <el-table-column label="操作" width="240" fixed="right">
              <template #default="scope">
                <el-button type="primary" link size="small" @click="viewDetail(scope.row)">查看明细</el-button>
                <el-button type="info" link size="small" @click="viewImage(scope.row)">查看图片</el-button>
                <el-button v-if="scope.row.complete === 3" type="success" link size="small" @click="confirmDelivery(scope.row)">提交物流单</el-button>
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

    <el-dialog v-model="imageDialogVisible" title="图片预览" width="600px" :close-on-click-modal="false">
      <el-image :src="previewImageUrl" fit="contain" style="width: 100%; height: 400px;" />
      <template #footer>
        <el-button @click="imageDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="deliveryDialogVisible" title="确认发货" width="400px" :close-on-click-modal="false">
      <div class="delivery-form-content">
        <div class="delivery-info">
          <span class="delivery-label">发货单号：</span>
          <span class="delivery-value">{{ currentDelivery?.deliveryNo }}</span>
        </div>
        <el-form :model="deliveryForm" label-width="100px" class="delivery-form">
          <el-form-item label="物流单号">
            <el-input v-model="deliveryForm.trackingNo" placeholder="请输入物流单号" />
          </el-form-item>
          
        </el-form>
      </div>
      <template #footer>
        <el-button @click="deliveryDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="deliveryLoading" @click="doDelivery">确认发货</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailDialogVisible" title="发货单明细" width="60%" :close-on-click-modal="false" class="detail-dialog">
      <div class="dialog-content-wrapper">
        <div class="detail-header">
          <div class="detail-info"><span class="info-label">发货单号：</span><span class="info-value">{{ currentDelivery?.shipCode }}</span></div>
          <div class="detail-info"><span class="info-label">生产单号：</span><span class="info-value">{{ currentDelivery?.sourceNo }}</span></div>
          <div class="detail-info"><span class="info-label">物流单号：</span><span class="info-value">{{ currentDelivery?.logisticsCode || '-' }}</span></div>
        </div>
        <div class="detail-info"><span class="info-label">款号：</span><span class="info-value">{{ currentDelivery?.targetStyle }}</span></div>
        <div class="detail-info"><span class="info-label">工厂：</span><span class="info-value">{{ currentDelivery?.factory || '-' }}</span></div>
        <div class="detail-info"><span class="info-label">备注：</span><span class="info-value">{{ currentDelivery?.remark || '-' }}</span></div>

        <div class="table-wrapper">
          <el-table :data="currentDeliveryItems" border stripe style="width: 100%; height: 100%;">
            <el-table-column type="index" label="序号" width="60" align="center" />
            <el-table-column prop="flCode" label="物料编码" width="120" />
            <el-table-column prop="flName" label="物料名称" min-width="250" />
            <el-table-column prop="flColor" label="颜色" width="120"/>
            <el-table-column prop="flType" label="规格型号" width="180" />
            <el-table-column prop="stockNumber" label="需求数量" width="100" />
            <el-table-column prop="realNumber" label="实发数量" width="100" />
            <el-table-column prop="storageCode" label="库位" width="180">
              <template #default="scope">
                <span class="storage-cell" style="white-space: pre-line;">{{ scope.row.storageCode }}</span>
              </template>
            </el-table-column>
            <el-table-column label="图片" width="120" align="center">
              <template #default="scope">
                <el-button 
                  v-if="scope.row.imageUrl" 
                  type="text" 
                  size="small" 
                  @click="viewImage(scope.row)"
                >查看图片</el-button>
                <span v-else>-</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
        <el-button type="warning" @click="printDelivery">打印</el-button>
      </template>
    </el-dialog>

    <el-image-viewer
      v-if="imageViewerVisible"
      :url-list="previewImages"
      :initial-index="imageViewerIndex"
      @close="imageViewerVisible = false"
    />
  </div>
</template>

<script setup>
import { ref as vueRef, onMounted as vueOnMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate';
import * as XLSX from 'xlsx';
import JsBarcode from 'jsbarcode';

const inputData = vueRef({ deliveryNo: '', sourceNo: '', createOperator: '', targetStyle: '', count: '', startTime: '', endTime: '' });
const tableData = vueRef([]);
const pageNum = vueRef(1);
const pageSize = vueRef(200);
const total = vueRef(0);
const loading = vueRef(false);
const deliveryLoading = vueRef(false);
const detailDialogVisible = vueRef(false);
const imageDialogVisible = vueRef(false);
const deliveryDialogVisible = vueRef(false);
const currentDelivery = vueRef(null);
const currentDeliveryItems = vueRef([]);
const deliveryForm = vueRef({ trackingNo: '', remark: '' });
const previewImageUrl = vueRef('');
const previewImages = vueRef([]);
const imageViewerVisible = vueRef(false);
const imageViewerIndex = vueRef(0);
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
  request.post('/api/fl/getDeliveryOrderList', {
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

const viewImage = (row) => {
  // 去掉空格、反引号等无效字符
  let urlStr = (row.imageUrl || '').trim();
  // 移除开头和结尾的反引号
  if (urlStr.startsWith('`')) urlStr = urlStr.substring(1);
  if (urlStr.endsWith('`')) urlStr = urlStr.substring(0, urlStr.length - 1);
  urlStr = urlStr.trim();

  if (urlStr.includes(';')) {
    previewImages.value = urlStr.split(';').map(url => url.trim()).filter(url => url);
    imageViewerIndex.value = 0;
    imageViewerVisible.value = true;
  } else {
    previewImageUrl.value = urlStr;
    imageDialogVisible.value = true;
  }
};

const viewDetail = (row) => {
  currentDelivery.value = row;
  request.post('/api/fl/getDeliveryOrderDetail', { id: row.id })
  .then(res => {
    const data = res.data.data || {};
    currentDelivery.value = { ...currentDelivery.value, ...data };
    console.log(data)
    const rawItems = data.pickingDetailList || [];
    
    // --- 核心合并逻辑 ---
    const mergedMap = new Map();
    
    rawItems.forEach(item => {
      // 提取作为合并依据的唯一 Key：编码 + 规格 + 颜色
      const flCode = item.flCode || '';
      const flType = item.flType || '';
      const flColor = item.flColor || ''; 
      const key = `${flCode}_${flType}_${flColor}`;
      
      if (mergedMap.has(key)) {
        // 如果存在，数量累加
        const existing = mergedMap.get(key);
        existing.stockNumber = (Number(existing.stockNumber) || 0) + (Number(item.stockNumber) || 0);
        existing.realNumber = (Number(existing.realNumber) || 0) + (Number(item.realNumber) || 0);
      } else {
        // 如果不存在，深拷贝一份存入 Map
        mergedMap.set(key, { ...item });
      }
    });
    
    // 将 Map 转换为数组给表格和打印使用
    currentDeliveryItems.value = Array.from(mergedMap.values());
    detailDialogVisible.value = true;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取详情失败');
  });
};

const printDelivery = () => {
  const printWindow = window.open('', '', 'width=850,height=700');
  if (!printWindow) {
    ElMessage.error('无法打开打印窗口，请检查浏览器设置');
    return;
  }

  const shipCode = currentDelivery.value?.shipCode || '';
  const sourceNo = currentDelivery.value?.sourceNo || '';
  const logisticsCode = currentDelivery.value?.logisticsCode || '';
  const targetStyle = currentDelivery.value?.targetStyle || '';
  const count = currentDelivery.value?.count || '';
  const factory = currentDelivery.value?.factory || '';
  const createOperator = currentDelivery.value?.createOperator || '';
  const createTime = currentDelivery.value?.createTime || '';
  const printDate = new Date().toLocaleDateString();
  const items = currentDeliveryItems.value || [];
  const remark = currentDeliveryItems.value[0].remark || '';
  
  // 生成条形码 SVG
  const barcodeSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  JsBarcode(barcodeSvg, shipCode, {
    format: "CODE128",
    width: 4,
    height: 80,
    displayValue: true,
    fontSize: 12,
    margin: 5
  });
  const barcodeDataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(barcodeSvg.outerHTML)));
  
  const itemsPerPage = 18;
  const totalPages = Math.ceil(items.length / itemsPerPage) || 1;

  let pagesHtml = '';
  for (let page = 0; page < totalPages; page++) {
    const start = page * itemsPerPage;
    const end = Math.min(start + itemsPerPage, items.length);
    const pageItems = items.slice(start, end);
    
    let tbodyHtml = '';
    pageItems.forEach((item, index) => {
      tbodyHtml += `<tr>
        <td style="text-align: center;">${start + index + 1}</td>

        <td>${item.flName || ''}</td>
        <td>${item.flColor || ''}</td>
        <td>${item.flType || ''}</td>
        <td style="text-align: center;">${item.stockNumber || ''}</td>
        <td style="text-align: center;">${item.realNumber || ''}</td>
      </tr>`;
    });

    pagesHtml += `
      <div class="page-content">
        <div class="print-header-info">
          <div class="header-left">
            <div>发货单号：<strong>${shipCode}</strong></div>
          </div>
          <div class="header-center">辅 料 发 货 单</div>
          <div class="header-right">创建时间：${createTime}<br/>打印人：${createOperator}</div>
        </div>
        
        <div class="info-barcode-container">
          <div class="info-left-box">
            <div class="print-section">生产单号：<strong>${sourceNo}</strong></div>
            <div class="print-section">物流单号：<strong>${logisticsCode}</strong></div>
            <div class="print-section">款号：<strong>${targetStyle}(${count})</strong></div>
            <div class="print-section">工厂：<strong>${remark}</strong></div>
            <div class="print-section">备注：<strong>${factory}</strong></div>
          </div>
          <div class="barcode-right-box">
            <img class="print-barcode" src="${barcodeDataUrl}" alt="条形码" />
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 50px; text-align: center;">序号</th>
              <th style="width: 220px;">物料名称</th>
              <th style="width: 100px;">颜色</th>
              <th style="width: 120px;">规格型号</th>
              <th style="width: 80px; text-align: center;">需求数量</th>
              <th style="width: 80px; text-align: center;">实发数量</th>
            </tr>
          </thead>
          <tbody>
            ${tbodyHtml}
          </tbody>
        </table>
        <div class="page-info">第 ${page + 1} 页 / 共 ${totalPages} 页</div>
        <div class="print-signature">
          <div>发货确认：________________</div>
          <div>打印日期：${printDate}</div>
        </div>
      </div>`;
  }

  const printHtml = `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <title>打印发货单</title>
    <style>
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      @page { size: A4; margin: 1.2cm !important; }
      html, body { margin: 0 !important; padding: 0 !important; width: 100%; height: auto !important; background: #fff; font-family: "Microsoft YaHei", Arial, sans-serif; font-size: 14px; color: #000; }
      .page-content { page-break-inside: avoid; page-break-after: always; width: 100%; }
      .page-content:last-child { page-break-after: avoid !important; }
      .print-header-info { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 8px; border-bottom: 2px solid #000; margin-bottom: 10px; }
      .header-left { width: 35%; font-size: 14px; }
      .header-center { width: 30%; font-size: 22px; font-weight: bold; text-align: center; letter-spacing: 4px; }
      .header-right { width: 35%; font-size: 12px; text-align: right; line-height: 1.4; }
      
      /* 新增的左右布局容器 */
      .info-barcode-container { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 10px; }
      .info-left-box { flex: 1; }
      .barcode-right-box { display: flex; justify-content: flex-end; align-items: flex-end; padding-bottom: 5px; }
      .print-barcode { height: 50px; }
      
      .print-section { margin: 6px 0; font-size: 14px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; table-layout: fixed; }
      table th, table td { border: 1px solid #000; padding: 6px 4px; text-align: left; font-size: 13px; word-break: break-all; }
      table th { background: #f5f5f5 !important; font-weight: bold; }
      .page-info { text-align: right; margin-top: 8px; font-size: 12px; color: #666; }
      .print-signature { display: flex; justify-content: space-between; margin-top: 30px; padding-top: 10px; }
    </style>
  </head>
  <body>
    ${pagesHtml}
    <script>
      window.onload = function() {
        setTimeout(function() { window.print(); window.close(); }, 300);
      }
    <\/script>
  </body>
  </html>`;

  printWindow.document.write(printHtml);
  printWindow.document.close();
};

const confirmDelivery = (row) => {
  currentDelivery.value = row;
  deliveryForm.value = { trackingNo: '', remark: '' };
  deliveryDialogVisible.value = true;
};

const doDelivery = () => {
  deliveryLoading.value = true;
  const postData = {
    id: currentDelivery.value.id,
    logisticsCode: deliveryForm.value.trackingNo,
  };
  request.post('/api/fl/confirmLogisticsCode', postData)
  .then(res => {
    ElMessage.success(res.data.message || '发货成功');
    deliveryDialogVisible.value = false;
    getList();
    deliveryLoading.value = false;
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '发货失败');
    deliveryLoading.value = false;
  });
};

const exportDelivery = () => {
  if (tableData.value.length === 0) {
    ElMessage.warning('暂无数据可导出');
    return;
  }
  const exportData = tableData.value.map((item, index) => ({
    '序号': index + 1,
    '发货单号': item.deliveryNo,
    '生产单号': item.sourceNo,
    '工厂': item.factory,
    '状态': item.status === 1 ? '待发货' : item.status === 2 ? '发货中' : item.status === 3 ? '已发货' : '未知',
    '创建人': item.createOperator,
    '创建时间': item.createTime,
    '发货时间': item.deliveryTime || '-',
    '备注': item.remark || '-'
  }));
  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '发货单列表');
  XLSX.writeFile(wb, `发货单列表_${getDate()}.xlsx`);
  ElMessage.success('导出成功');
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
  margin-top: 16px;
}
.delivery-form-content {
  padding: 10px 0;
}
.delivery-info {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.delivery-label {
  font-size: 14px;
  color: #666;
}
.delivery-value {
  font-size: 14px;
  font-weight: 600;
  color: #409eff;
}
.delivery-form {
  padding-top: 16px;
}
</style>