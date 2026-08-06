<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="物料编码">
          <el-input v-model="inputData.flCode" placeholder="请输入物料编码" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="物料名称">
          <el-input v-model="inputData.flAllName" placeholder="请输入物料名称" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="库位编码">
          <el-input v-model="inputData.storageCode" placeholder="请输入库位编码" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item class="action-buttons">
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">冻结库存明细表</span>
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
        <el-table-column label="所在库位" width="120" prop="storageCode" />
        <el-table-column label="物料编码" width="120" prop="flCode" />
        <el-table-column label="物料全称" win-width="220" prop="flAllName" />
        <el-table-column label="库存数量" width="120" prop="storageNumber" />
        <el-table-column label="单位" width="80" prop="flUnit" />
        <el-table-column label="物料名称" width="220" prop="flName" />
        <el-table-column label="物料颜色" width="150" prop="flColor" />
        <el-table-column label="物料型号" width="250" prop="flType" />
        <el-table-column label="操作" width="120" align="center">
          <template #default="scope">
            <el-button type="primary" size="mini" @click="unfreezeItem(scope.row)">解冻</el-button>
          </template>
        </el-table-column>
        
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="pageNum"
          :page-size="pageSize"
          :page-sizes="[500]"   
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="getList"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <el-dialog 
      v-model="dialogVisible" 
      title="解冻确认" 
      width="400px"
      :before-close="handleClose"
    >
      <el-form :model="unfreezeForm" :rules="unfreezeRules" ref="unfreezeFormRef" label-width="100px">
        <el-form-item label="库位编码">
          <el-input v-model="unfreezeForm.storageCode" disabled />
        </el-form-item>
        <el-form-item label="物料编码">
          <el-input v-model="unfreezeForm.flCode" disabled />
        </el-form-item>
        <el-form-item label="物料全称">
          <el-input v-model="unfreezeForm.flAllName" disabled />
        </el-form-item>
        <el-form-item label="冻结数量">
          <el-input v-model="unfreezeForm.currentStock" disabled />
        </el-form-item>
        <el-form-item label="实际数量" prop="storageNumber">
          <el-input 
            v-model.number="unfreezeForm.storageNumber" 
            type="number" 
            placeholder="请输入当前实际数量"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="confirmUnfreeze">确认解冻</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Download } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate.js';

const inputData = ref({
    flCode: '',
    flAllName: '',
    storageCode: '',
    isFrozen: 1
  })


const tableData = ref([]);
const pageNum = ref(1)
const pageSize = ref(500)
const total = ref(0)
const loading = ref(false);
const selectedRow = ref([]);

const dialogVisible = ref(false)
const unfreezeFormRef = ref()
const unfreezeForm = ref({
  storageCode: '',
  flCode: '',
  flAllName: '',
  currentStock: '',
  unfreezeNumber: '',
  unfreezeReason: ''
})
const unfreezeRules = ref({
  storageNumber: [
    { required: true, message: '请输入当前实际数量', trigger: 'blur' },
    { type: 'number', min: 1, message: '当前实际数量必须大于0', trigger: 'blur' }
  ]
})
const currentRow = ref(null)


const SelectRow = (selection) => {
    selectedRow.value = selection;
}

const getList = () => {
    loading.value = true;
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;
    inputData.value.materialType = 1;
    inputData.value.isFrozen = 1;
    
    request.post('/api/fl/searchInventoryData', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        tableData.value = res.data.data.data;
        total.value = res.data.data.total;
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}



const Export = () => {
    loading.value = true;
    const exportParams = {
        ...inputData.value,
        materialType: 1,
        isFrozen: 1,
        pageNum: 1,
        pageSize: 99999
    };
    request.post('/api/fl/searchInventoryData', exportParams)
    .then(res => {
        const exportData = res.data.data.data.map(item => ({
            '所在库位': item.storageCode,
            '物料编码': item.flCode,
            '物料全称': item.flAllName,
            '库存数量': item.storageNumber,
            '单位': item.flUnit,
            '物料名称': item.flName,
            '物料颜色': item.flColor,
            '物料型号': item.flType,
        }));
        if(exportData.length === 0) {
            ElMessage.warning('暂无数据可导出');
            loading.value = false;
            return;
        }
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '冻结库存明细表');
        XLSX.writeFile(wb, `冻结库存明细表_${new Date().toLocaleDateString()}.xlsx`);
        ElMessage.success('导出成功');
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '导出失败');
        loading.value = false;
    })
}


const handlePageChange = (page) => {
    pageNum.value = page
    getList()
}

const unfreezeItem = (row) => {
  currentRow.value = row
  unfreezeForm.value = {
    storageCode: row.storageCode,
    flCode: row.flCode,
    flAllName: row.flAllName,
    currentStock: row.storageNumber,
    unfreezeNumber: '',
    unfreezeReason: ''
  }
  dialogVisible.value = true
}

const handleClose = () => {
  dialogVisible.value = false
  unfreezeFormRef.value?.resetFields()
}

const confirmUnfreeze = async () => {
  if (!unfreezeFormRef.value) return
  
  await unfreezeFormRef.value.validate(async (valid) => {
    if (valid) {
      const currentStock = currentRow.value.storageNumber
      if (unfreezeForm.value.unfreezeNumber > currentStock) {
        ElMessage.error('解冻数量不能大于当前冻结数量')
        return
      }
      
      ElMessageBox.confirm(
        `确认解冻该物料吗？`,
        '二次确认',
        {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          type: 'warning'
        }
      ).then(async () => {
        try {
          const response = await request.post('/api/fl/unfreezeInventory', {
            storageCode: unfreezeForm.value.storageCode,
            flCode: unfreezeForm.value.flCode,
            storageNumber: unfreezeForm.value.storageNumber,
            extraNumber: unfreezeForm.value.storageNumber - currentStock,
            createTime: getDate(),
            createOperator: localStorage.getItem("nickname"),
          })
          ElMessage.success('解冻成功')
          dialogVisible.value = false
          unfreezeFormRef.value.resetFields()
          getList()
        } catch (error) {
          ElMessage.error(error.response?.data?.message || '解冻失败')
        }
      }).catch(() => {
        ElMessage.info('已取消解冻')
      })
    }
  })
}

onMounted(() => {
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

.search-form .el-form-item  {
    margin-bottom: 12px;
    margin-right: 16px;
}

.action-buttons {
    width: 1240px;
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

.form-textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    font-size: 14px;
    resize: none;
    box-sizing: border-box;
}

.form-textarea:focus {
    outline: none;
    border-color: #409eff;
}

@media screen and (max-width: 1400px) {
    .search-form .el-input {
        width: 160px;
    }
}
</style>