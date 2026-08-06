<template>
  <div class="page-container">
    <!-- 库位库存管理 -->
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="物料编码">
          <el-input v-model="inputData.flCode" placeholder="请输入物料编码" clearable  @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="物料名称">
          <el-input v-model="inputData.flAllName" placeholder="请输入物料名称" clearable  @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="库位编码">
          <el-input v-model="inputData.storageCode" placeholder="请输入库位编码" clearable  @keyup.enter="getList" />
        </el-form-item>
        <el-form-item >
          <!-- <el-switch v-model="materialType" active-text="辅料" inactive-text="面料" @change="getList"></el-switch> -->
        </el-form-item>
        <!-- <br> -->
        <el-form-item class="action-buttons">
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">库位库存明细表</span>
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
        <el-table-column  label="所在库位" width="120" prop="storageCode" />
        <el-table-column  label="物料编码" width="120" prop="flCode" />
        <el-table-column  label="物料全称" win-width="220" prop="flAllName" />
        <el-table-column  label="实物数量" width="120" prop="storageNumber" v-if="materialType" />
        <el-table-column  label="占用数量" width="120" prop="occupyNumber" v-if="materialType" />
        <el-table-column  label="重量" width="120" prop="fabricWeight" v-if="materialType === false" />
        <el-table-column  label="单位" width="80" prop="flUnit" v-if="materialType" />
        <el-table-column  label="物料名称" width="220" prop="flName" v-if="materialType" />
        <el-table-column  label="物料颜色" width="150" prop="flColor" />
        <el-table-column  label="物料色号" width="180" prop="fabricSpec" v-if="materialType === false" />
        <el-table-column  label="物料型号" width="250" prop="flType" v-if="materialType" />
        <el-table-column  label="缸号" width="180" prop="vatNo" v-if="materialType === false" />
        <el-table-column  label="幅宽" width="180" prop="flType" v-if="materialType === false" />
        <el-table-column label="操作" width="80" align="center">
          <template #default="scope">
            <el-button type="primary" size="mini" @click="DownInventory(scope.row)">下架</el-button>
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

    <!-- 下架弹窗 -->
    <el-dialog 
      v-model="dialogVisible" 
      title="下架确认" 
      width="400px"
      :before-close="handleClose"
    >
      <el-form :model="downForm" :rules="downRules" ref="downFormRef" label-width="100px">
        <el-form-item label="库位编码">
          <el-input v-model="downForm.storageCode" disabled />
        </el-form-item>
        <el-form-item label="物料编码">
          <el-input v-model="downForm.flCode" disabled />
        </el-form-item>
        <el-form-item label="物料全称">
          <el-input v-model="downForm.flAllName" disabled />
        </el-form-item>
        <el-form-item label="实物库存">
          <el-input v-model="downForm.currentStock" disabled />
        </el-form-item>
        <el-form-item label="下架数量" prop="downNumber">
          <el-input 
            v-model.number="downForm.downNumber" 
            type="number" 
            placeholder="请输入下架数量"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="confirmDown">确认下架</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref,onMounted,watch } from 'vue';
import axios from 'axios';
import { ElMessage,ElMessageBox } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Refresh, Download } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate.js';

const inputData = ref({
    // pageNum: 1,
    // pageSize: 500,
    flCode: '',
    flAllName: '',
    storageCode: '',
  })


const tableData = ref([]);
const pageNum = ref(1)
const pageSize = ref(500)
const total = ref(0)
const loading = ref(false); // 加载状态
const selectedRow = ref([]);
const materialType = ref(true)

const dialogVisible = ref(false)
const downFormRef = ref()
const downForm = ref({
  storageCode: '',
  flCode: '',
  flAllName: '',
  currentStock: '',
  downNumber: ''
})
const downRules = ref({
  downNumber: [
    { required: true, message: '请输入下架数量', trigger: 'blur' },
    { type: 'number', min: 1, message: '下架数量必须大于0', trigger: 'blur' }
  ]
})
const currentRow = ref(null)


const SelectRow = (selection) => {
    console.log(selection)
    selectedRow.value = selection;
}

const getList = () => {
    loading.value = true;
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;
    inputData.value.materialType = materialType.value ? 1 : 0
    request.post('/api/fl/searchInventoryData', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        
        if(materialType.value) {
            tableData.value = res.data.data.data
        } else {
            //面料上架数据
            tableData.value = res.data.data.data.map(item => ({
                flCode:item.fabricCode,
                flAllName:item.fabricName,
                flColor:item.fabricColor,
                flType:item.fabricWidth,
                flNumber:item.fabricNumber,
                storageCode:item.storageCode,
                fabricWeight:item.fabricWeight,
                fabricSpec:item.fabricSpec,
                vatNo:item.vatNo,
            }))
        }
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
        materialType: materialType.value ? 1 : 0,
        pageNum: 1,
        pageSize: 99999
    };
    request.post('/api/fl/searchInventoryData', exportParams)
    .then(res => {
        let exportData = [];
        if(materialType.value) {
            exportData = res.data.data.data.map(item => ({
                '所在库位': item.storageCode,
                '物料编码': item.flCode,
                '物料全称': item.flAllName,
                '库存数量': item.storageNumber,
                '单位': item.flUnit,
                '物料名称': item.flName,
                '物料颜色': item.flColor,
                '物料型号': item.flType,
            }));
        } else {
            exportData = res.data.data.data.map(item => ({
                '所在库位': item.storageCode,
                '物料编码': item.fabricCode,
                '物料全称': item.fabricName,
                '重量': item.fabricWeight,
                '物料颜色': item.fabricColor,
                '物料色号': item.fabricSpec,
                '幅宽': item.fabricWidth,
                '缸号': item.vatNo,
            }));
        }
        if(exportData.length === 0) {
            ElMessage.warning('暂无数据可导出');
            loading.value = false;
            return;
        }
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '库位库存明细表');
        XLSX.writeFile(wb, `库位库存明细表_${new Date().toLocaleDateString()}.xlsx`);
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

const DownInventory = (row) => {
  currentRow.value = row
  downForm.value = {
    storageCode: row.storageCode,
    flCode: row.flCode,
    flAllName: row.flAllName,
    currentStock: materialType.value ? row.storageNumber : row.fabricWeight,
    downNumber: ''
  }
  dialogVisible.value = true
}

const handleClose = () => {
  dialogVisible.value = false
  downFormRef.value?.resetFields()
}

const confirmDown = async () => {
  if (!downFormRef.value) return
  
  await downFormRef.value.validate(async (valid) => {
    if (valid) {
      const currentStock = materialType.value ? currentRow.value.storageNumber : currentRow.value.fabricWeight
      if (downForm.value.downNumber > currentStock) {
        ElMessage.error('下架数量不能大于当前库存')
        return
      }
      
      ElMessageBox.confirm(
        `确认下架该物料吗？\n下架数量：${downForm.value.downNumber}`,
        '二次确认',
        {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          type: 'warning'
        }
      ).then(async () => {
        try {
          const response = await request.post('/api/fl/pda/accessoriesDelist', {
            storageCode: downForm.value.storageCode,
            flCode: downForm.value.flCode,
            storageNumber: downForm.value.downNumber,
            createTime: getDate(),
            createOperator: localStorage.getItem("nickname"),
            materialType: materialType.value ? 1 : 0,
          })
          ElMessage.success('下架成功')
          dialogVisible.value = false
          downFormRef.value.resetFields()
          getList()
        } catch (error) {
          ElMessage.error(error.response?.data?.message || '下架失败')
        }
      }).catch(() => {
        ElMessage.info('已取消下架')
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
    /* padding: 15px; */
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
    margin-bottom: 12px; /* 调整表单项间距 */
    margin-right: 16px;
}

/* 让操作按钮组靠右或者紧凑排列 */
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

/* 标题左侧蓝色竖条装饰 */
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

/* 深度选择器修改表格表头背景 */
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

/* 响应式调整：小屏幕下表单元素宽度 */
@media screen and (max-width: 1400px) {
    .search-form .el-input {
        width: 160px;
    }
}
.upload-btn {
    margin-left: 10px;
}
</style>
