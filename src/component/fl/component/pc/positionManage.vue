<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form" @submit.native.prevent @keyup.enter="getList">
        <el-form-item label="库位名称">
          <el-input v-model="inputData.positionName" placeholder="请输入库位名称" clearable  />
        </el-form-item>
        
        <!-- <br> -->
        <el-form-item class="action-buttons">
          
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <!-- <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button> -->
          <el-button type="success" plain :icon="Download" @click="addPosition()">新增</el-button>
          
          <!-- <el-button plain type="danger"  @click="deleteOrders()">删除</el-button> -->
          
            
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">库位明细表</span>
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
        <el-table-column  label="库位编码" width="220" prop="storageCode" />
        <el-table-column  label="库位类型" width="160" prop="storageType" />
        <el-table-column  label="归属类别" width="160" prop="belongType" />
        <el-table-column  label="所在区域" width="160" prop="position" />
        <el-table-column  label="创建人" width="250" prop="createOperator" />
        <el-table-column  label="创建时间" width="260" prop="createTime" />
        <el-table-column  label="状态" min-width="50" prop="complete" />
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="pageNum"
          :page-size="pageSize"
          :page-sizes="[200]"   
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="getList"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      title="新增库位"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="库位编码" prop="storageCode">
          <el-input v-model="formData.storageCode" placeholder="请输入库位编码" />
        </el-form-item>
        <el-form-item label="库位类型" prop="storageType">
          <el-input v-model="formData.storageType" placeholder="请输入库位类型" />
        </el-form-item>
        <el-form-item label="归属类别" prop="belongType">
          <el-input v-model="formData.belongType" placeholder="请输入归属类别" />
        </el-form-item>
        <el-form-item label="所在区域" prop="position">
          <el-input v-model="formData.position" placeholder="请输入所在区域" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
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
import getDate from '@/js/getDate';

const inputData = ref({
    pageNum: 1,
    pageSize: 200,
    positionName: '',
  })


const tableData = ref([]);
const pageNum = ref(1)
const pageSize = ref(200)
const total = ref(0)
const loading = ref(false); // 加载状态
const selectedRow = ref([]);

const dialogVisible = ref(false);
const formRef = ref();
const formData = ref({
  storageCode: '',
  storageType: '',
  belongType: '',
  position: '',
  createOperator: '',
  status: ''
});

// 校验规则
const rules = {
  storageCode: [{ required: true, message: '请输入库位编码', trigger: 'blur' }],
  storageType: [{ required: true, message: '请输入库位类型', trigger: 'blur' }],
  belongType: [{ required: true, message: '请输入归属类别', trigger: 'blur' }],
  position: [{ required: true, message: '请输入所在区域', trigger: 'blur' }],
};

const SelectRow = (selection) => {
    console.log(selection)
    selectedRow.value = selection;
}

const getList = () => {
    loading.value = true;
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;

    request.post('https://www.lspuda.top/api/fl/selectPositionList', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        tableData.value = res.data.data.data.map(item => ({
            ...item,
            complete: item.complete === 1 ? '启用' : '禁用',
        }))
        total.value = res.data.data.total;
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}

const addPosition = () => {
  dialogVisible.value = true;
}

// 重置表单
const resetForm = () => {
  formData.value = {
    positionCode: '',
    positionName: '',
    storageType: '',
    belongType: '',
    position: '',
    createOperator: '',
  };
  if (formRef.value) {
    // 重置表单验证状态
    formRef.value.resetFields();
  }
}

const handleCancel = () => {
  dialogVisible.value = false;
  resetForm();
}

const handleSave = async () => {
  if (!formRef.value) return;
  formData.value.createOperator = localStorage.getItem("nickname")
  formData.value.createTime = getDate()

  // 校验表单
  await formRef.value.validate((valid) => {
    if (valid) {
      request.post('/api/fl/addStorage', formData.value)
      .then(res => {
        ElMessage.success('新增成功');
        dialogVisible.value = false;
        resetForm();
        getList();
      })
      .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '新增失败');
      });
    }
  });
}



// const Export = () => {
//     if(tableData.value.length === 0) {
//         ElMessage.warning('暂无数据可导出');
//         return;
//     }
//     const exportData = tableData.value.map(item => ({
//         '订单号':item.orderNo,
//         '箱数': item.allNum,
//         '初核数量': item.firstCount,
//         '复核数量': item.finalCount,
//         '初核操作人': item.firstOperator,
//         '复核操作人': item.firstOperator,
//         '初核完成时间': item.statusTime,
//         '复核完成时间': item.finalTime,
//     }));
//     const ws = XLSX.utils.json_to_sheet(exportData);
//     const wb = XLSX.utils.book_new();
//     XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
//     XLSX.writeFile(wb, `发货审核登记记录表_${new Date().toLocaleDateString()}.xlsx`);
// }


const handlePageChange = (page) => {
    pageNum.value = page
    getList()
}




onMounted(() => {
  getList();
});
</script>

<style scoped>
.page-container {   
    padding: 15px;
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
