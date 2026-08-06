<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="拣货单号">
          <el-input v-model="inputData.pickingNo" placeholder="请输入拣货单号" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="创建人">
          <el-input v-model="inputData.createOperator" placeholder="请输入创建人" clearable @keyup.enter="getList" />
        </el-form-item>
      </el-form>
      <div class="action-buttons">
        <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
        <el-button type="success" plain :icon="Download" @click="Export">导出Excel</el-button>
        <el-button type="warning" plain @click="showImportDialog = true">创建拣货单</el-button>
        <el-button type="info" plain @click="downloadTemplate">下载模板</el-button>
      </div>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">拣货单报表</span>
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
        <el-table-column label="拣货单号" width="150" prop="pickingNo" />
        <el-table-column label="生产单号" width="200" prop="productionNo" />
        <el-table-column label="创建时间" width="180" prop="createTime" />
        <el-table-column label="拣货开始时间" width="180" prop="startTime" />
        <el-table-column label="拣货结束时间" width="180" prop="endTime" />
        <el-table-column label="拣货人员" width="120" prop="pickingOperator" />
        <el-table-column label="创建人员" width="120" prop="createOperator" />
        <el-table-column label="状态" width="100" prop="complete">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.complete)">
              {{ getStatusText(scope.row.complete) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="viewDetail(scope.row)">查看</el-button>
            <el-button type="success" link size="small" @click="exportPicking(scope.row)">导出</el-button>
            <el-button type="warning" link size="small" @click="printPicking(scope.row)">打印</el-button>
            <el-button type="info" link size="small" @click="printLabel(scope.row)">打印标签</el-button>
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

    <el-dialog v-model="detailDialogVisible" title="拣货单详情" width="60%" :close-on-click-modal="false">
      <div class="detail-header">
        <div class="detail-info"><span class="info-label">拣货单号：</span><span class="info-value">{{ currentPicking?.pickingNo }}</span></div>
        <div class="detail-info"><span class="info-label">创建时间：</span><span class="info-value">{{ currentPicking?.createTime }}</span></div>
        <div class="detail-info"><span class="info-label">创建人：</span><span class="info-value">{{ currentPicking?.createOperator }}</span></div>
      </div>
      <div class="detail-info"><span class="info-label">生产单号：</span><span class="info-value">{{ currentPicking?.productionNo }}</span></div>
      <br>
      <div class="detail-info"><span class="info-label">备注：</span><span class="info-value">{{ currentPicking?.remark }}</span></div>

      <el-table :data="currentPickingItems" border stripe style="width: 100%; margin-top: 16px;">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="pickingNo" label="拣货单号" width="160" />
        <el-table-column prop="flName" label="物料" min-width="250" />
        <el-table-column prop="flColor" label="颜色" width="120"/>
        <el-table-column prop="flType" label="规格型号" width="180" />
        <el-table-column prop="flNumber" label="需求" width="100" />
        <el-table-column label="库位" width="180">
          <template #default="scope">
            <span class="storage-cell" style="white-space: pre-line;">{{ scope.row.storageCode }}</span>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showImportDialog" title="导入拣货数据" width="600px" :close-on-click-modal="false">
      <div class="import-content">
        <div class="import-upload" @click="triggerUpload" @dragover.prevent @drop.prevent="handleDrop">
          <div class="upload-icon">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="#409eff"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
          </div>
          <p class="upload-text">点击或拖拽Excel文件到此处</p>
          <p class="upload-hint">支持 .xlsx, .xls 格式</p>
        </div>
        <input ref="fileInput" type="file" accept=".xlsx,.xls" class="file-input" @change="handleFileChange" />
        
        <div class="order-no-info" v-if="importOrderNo" style="margin-top: 15px;">
          <span class="order-no-label">单号：</span><span class="order-no-value">{{ importOrderNo }}</span>
        </div>
        <div class="order-no-info" v-if="importOrderNo">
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
            <el-table-column prop="flNumber" label="需求" />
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
import { ElMessage } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Download } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate';

const inputData = vueRef({ pickingNo: '', createOperator: '' });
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
const importOrderNo = vueRef('');

const getStatusType = (complete) => {
  if(complete === 1) {
    return 'info';
  }else if(complete === 2) {
    return 'warning';
  }else {
    return 'success';
  }
};

const getStatusText = (complete) => {
  if(complete === 1) {
    return '未开始';
  }else if(complete === 2) {
    return '拣货中';
  }else {
    return '已完成';
  }
  
};

const SelectRow = (selection) => {
  selectedRow.value = selection;
};

const getList = () => {
  loading.value = true;
  request.post('/api/fl/getPickingList', {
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
  if (tableData.value.length === 0) {
    ElMessage.warning('暂无数据可导出');
    return;
  }
  const exportData = tableData.value.map(item => ({
    '拣货单号': item.pickingNo,
    '生产订单号': item.productionNo,
    '创建时间': item.createTime,
    '创建人': item.createOperator,
    '状态': getStatusText(item.complete),
    '拣货开始时间': item.startTime,
    '拣货完成时间': item.endTime,
    '拣货人': item.pickingOperator
  }));
  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '拣货单报表');
  XLSX.writeFile(wb, `拣货单报表_${new Date().toLocaleDateString()}.xlsx`);
  ElMessage.success('导出成功');
};

const viewDetail = (row) => {
  currentPicking.value = row;
  getPickingDetail(row, () => {
    detailDialogVisible.value = true;
  });
};

const exportPicking = (row) => {
  getPickingDetail(row, () => {
    if (!currentPickingItems.value || currentPickingItems.value.length === 0) {
      ElMessage.warning('该拣货单无商品数据');
      return;
    }
    const exportData = currentPickingItems.value.map((item, index) => ({
      '序号': index + 1,
      '物料': item.flName,
      '颜色': item.flColor,
      '规格型号': item.flType,
      '需求': item.flNumber,
      '库位': item.storageCode,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '拣货单详情');
    XLSX.writeFile(wb, `拣货单_${row.pickingNo}.xlsx`);
    ElMessage.success('导出成功');
  });
};

const getPickingDetail = (row, callback) => {
  request.post('/api/fl/getPickingDetail', { pickingNo: row.pickingNo })
  .then(res => {
    const data = res.data.data || [];
    const mergedData = {};
    
    data.forEach(item => {
      const key = `${item.flName}-${item.flColor}-${item.flType}-${item.flNumber}`;
      if (!mergedData[key]) {
        mergedData[key] = { ...item, storageCodes: [item.storageCode] };
      } else {
        if (!mergedData[key].storageCodes.includes(item.storageCode)) {
          mergedData[key].storageCodes.push(item.storageCode);
        }
      }
    });
    
    currentPickingItems.value = Object.values(mergedData).map(item => ({
      ...item,
      storageCode: item.storageCodes.filter(Boolean).join('\n')
    }));
    if (callback) callback();
  })
  .catch(err => {
    ElMessage.error(err.message || '获取详情失败');
  });
};

/**
 * 🌟 核心修复：单据打印（移除了对原页面 DOM 的依赖，完全走内存动态渲染）
 */
const printPicking = (row) => {
  currentPicking.value = row;
  getPickingDetail(row, () => {
    const printWindow = window.open('', '', 'width=850,height=700');
    if (!printWindow) {
      ElMessage.error('无法打开打印窗口，请检查浏览器设置');
      return;
    }

    const pickingNo = currentPicking.value?.pickingNo || '';
    const createTime = currentPicking.value?.createTime || '';
    const createOperator = currentPicking.value?.createOperator || '';
    const productionNo = currentPicking.value?.productionNo || '';
    const remark = currentPicking.value?.remark || '';
    const printDate = new Date().toLocaleDateString();
    const items = currentPickingItems.value || [];
    
    // A4 纸分页计算逻辑（每页大约18条）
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
          <td style="text-align: center;">${item.flNumber || ''}</td>
          <td style="white-space: pre-line;">${item.storageCode || ''}</td>
        </tr>`;
      });

      pagesHtml += `
        <div class="page-content">
          <div class="print-header-info">
            <div class="header-left">拣货单号：<strong>${pickingNo}</strong></div>
            <div class="header-center">辅 料 拣 货 单</div>
            <div class="header-right">创建时间：${createTime}<br/>打印人：${createOperator}</div>
          </div>
          <div class="print-section">生产单号：<strong>${productionNo}</strong></div>
          <div class="print-section">备注：<strong>${remark}</strong></div>
          <table>
            <thead>
              <tr>
                <th style="width: 50px; text-align: center;">序号</th>
                <th style="width: 220px;">物料</th>
                <th style="width: 100px;">颜色</th>
                <th style="width: 120px;">规格型号</th>
                <th style="width: 70px; text-align: center;">需求</th>
                <th style="width: 120px;">库位</th>
              </tr>
            </thead>
            <tbody>
              ${tbodyHtml}
            </tbody>
          </table>
          <div class="page-info">第 ${page + 1} 页 / 共 ${totalPages} 页</div>
          <div class="print-signature">
            <div>拣货确认：________________</div>
            <div>打印日期：${printDate}</div>
          </div>
        </div>`;
    }

    const printHtml = `<!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>打印拣货单</title>
      <style>
        * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        @page { size: A4; margin: 1.2cm !important; }
        html, body { margin: 0 !important; padding: 0 !important; width: 100%; height: auto !important; background: #fff; font-family: "Microsoft YaHei", Arial, sans-serif; font-size: 14px; color: #000; }
        .page-content { page-break-inside: avoid; page-break-after: always; width: 100%; }
        .page-content:last-child { page-break-after: avoid !important; }
        .print-header-info { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 8px; border-bottom: 2px solid #000; margin-bottom: 10px; }
        .header-left { width: 35%; font-size: 13px; }
        .header-center { width: 30%; font-size: 22px; font-weight: bold; text-align: center; letter-spacing: 4px; }
        .header-right { width: 35%; font-size: 12px; text-align: right; line-height: 1.4; }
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
  });
};

/**
 * 🌟 核心修复：6x3 标签打印（移除 height:100% 临界溢出及不必要的分页）
 */
const printLabel = (row) => {
  currentPicking.value = row;
  getPickingDetail(row, () => {
    const items = currentPickingItems.value || [];
    if (items.length === 0) {
      ElMessage.warning('该拣货单无物料数据');
      return;
    }

    const printWindow = window.open('', '', 'width=600,height=400');
    if (!printWindow) {
      ElMessage.error('无法打开打印窗口，请检查浏览器设置');
      return;
    }

    let labelsHtml = '';
    items.forEach((item, index) => {
      const labelContent = `${item.flName || ''}-${item.flColor || ''}-${item.flType || ''}-${item.flNumber || ''}`;
      labelsHtml += `
        <div class="label-print-item">
          <div class="label-print-content">${labelContent}</div>
        </div>`;
    });

    const printHtml = `<!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>打印标签</title>
      <style>
        * { margin: 0 !important; padding: 0 !important; box-sizing: border-box !important; }
        @page { size: 6cm 3cm; margin: 0mm !important; }
        html, body { width: 6cm !important; height: auto !important; background: #fff; }
        body { font-family: "Microsoft YaHei", Arial, sans-serif; }
        .label-print-item { width: 6cm !important; height: 3cm !important; padding: 6px !important; display: flex !important; align-items: center !important; justify-content: center !important; page-break-inside: avoid; page-break-after: always; }
        .label-print-item:last-child { page-break-after: avoid !important; }
        .label-print-content { font-size: 14px; line-height: 1.5; word-break: break-all; text-align: center; width: 100%; }
      </style>
    </head>
    <body>
      ${labelsHtml}
      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); window.close(); }, 300);
        }
      <\/script>
    </body>
    </html>`;

    printWindow.document.write(printHtml);
    printWindow.document.close();
  });
};

const downloadTemplate = () => {
  const fileUrl = 'https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/excel/%E6%8B%A3%E8%B4%A7%E5%8D%95%E5%AF%BC%E5%85%A5%E6%A8%A1%E6%9D%BF.xls';
  const link = document.createElement('a');
  link.href = fileUrl;
  link.download = '拣货导入模板.xlsx';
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

      if (rawData.length < 2) {
        ElMessage.warning('文件内容为空或格式不正确');
        return;
      }

      importOrderNo.value = rawData[0][0] || '';
      importRemark.value = rawData[1][0] || '';

      const flAllNames = rawData.slice(3)
        .filter(row => row.length > 0 && row[0])
        .map(row => ({
          flName: row[0],
          flColor: row[1],
          flType: row[2],
          flNumber: Number(row[3]) || 0
        }));

      importPreviewData.value = flAllNames;
      if (flAllNames.length === 0) ElMessage.warning('未找到有效物料数据');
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
  importLoading.value = true;
  const postData = {
    productionNo: importOrderNo.value,
    remark: importRemark.value,
    createTime: getDate(),
    createOperator: localStorage.getItem('nickname') || '管理员',
    accessoriesList: importPreviewData.value
  };

  request.post('/api/fl/addPickingList', postData)
  .then(() => {
    ElMessage.success('导入成功');
    importPreviewData.value = [];
    showImportDialog.value = false;
    getList();
  })
  .catch(err => {
    ElMessage.error(err.message || '导入失败');
  })
  .finally(() => {
    importLoading.value = false;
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
</style>