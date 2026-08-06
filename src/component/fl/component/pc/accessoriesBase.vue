<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form" @submit.native.prevent @keyup.enter="getList">

        <el-form-item label="辅料名称">
          <el-input v-model="inputData.flName" placeholder="请输入辅料名称" clearable  />
        </el-form-item>
        
        <!-- <br> -->
        <el-form-item class="action-buttons">
          
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <!-- <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button> -->
          <el-button type="success" plain :icon="Download" @click="addAccessoriesBase()">新增</el-button>
          
          <!-- <el-button plain type="danger"  @click="deleteOrders()">删除</el-button> -->
          
            
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">辅料明细表</span>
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
        height="575"
      >
        <el-table-column type="index" label="#" width="60" align="center" fixed />
        <el-table-column type="selection" width="50" align="center" fixed />
        <el-table-column  label="辅料编码" width="150" prop="flCode" />
        <el-table-column  label="辅料全名" width="400" prop="flAllName"/>
        <el-table-column  label="辅料名称" width="280" prop="flName" />
        <el-table-column  label="辅料颜色" width="150" prop="flColor" />
        <el-table-column  label="辅料规格" width="250" prop="flType" />
        <el-table-column  label="辅料单位" width="100" prop="flUnit" />
        <el-table-column  label="操作" width="140" align="center">
          <template #default="scope">
            <el-button type="primary" size="mini" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button type="danger" size="mini" @click="handleDelete(scope.row)">删除</el-button>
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
      :title="isEdit ? '编辑辅料' : '新增辅料'"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="辅料编码" v-if="isEdit">
          <el-input v-model="formData.flCode" disabled />
        </el-form-item>
        <el-form-item label="辅料名称" prop="flName">
          <el-input v-model="formData.flName" placeholder="请输入辅料名称" />
        </el-form-item>
        <el-form-item label="辅料颜色" prop="flColor">
          <el-input v-model="formData.flColor" placeholder="请输入辅料颜色" />
        </el-form-item>
        <el-form-item label="辅料规格" prop="flType">
          <el-input v-model="formData.flType" placeholder="请输入辅料规格" />
        </el-form-item>
        <el-form-item label="辅料单位" prop="flUnit">
          <el-input v-model="formData.flUnit" placeholder="请输入辅料单位" />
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

const inputData = ref({
    pageNum: 1,
    pageSize: 500,
    flName: '',
  })


const tableData = ref([]);
const pageNum = ref(1)
const pageSize = ref(500)
const total = ref(0)
const loading = ref(false); // 加载状态
const selectedRow = ref([]);

const dialogVisible = ref(false);
const isEdit = ref(false);
const formRef = ref();
const formData = ref({
  id: '',
  flCode: '',
  flName: '',
  flColor: '',
  flType: '',
  flUnit: ''
});

// 校验规则
const rules = {
  flName: [{ required: true, message: '请输入辅料名称', trigger: 'blur' }]
};

const SelectRow = (selection) => {
    console.log(selection)
    selectedRow.value = selection;
}

const getList = () => {
    loading.value = true;
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;

    request.post('/api/fl/selectFlDetailList', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        if(res.data.data && res.data.data.data) {
             tableData.value = res.data.data.data
             total.value = res.data.data.total;
        } 
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}

const addAccessoriesBase = () => {
  isEdit.value = false;
  resetForm();
  dialogVisible.value = true;
}

const handleEdit = (row) => {
  isEdit.value = true;
  formData.value = {
    id: row.id,
    flCode: row.flCode,
    flName: row.flName,
    flColor: row.flColor,
    flType: row.flType,
    flUnit: row.flUnit
  };
  dialogVisible.value = true;
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确认删除辅料 [${row.flCode}] ${row.flAllName} 吗？`,
    '删除确认',
    {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    request.post('/api/fl/deleteFlBase', { 
      flCode: row.flCode,
     })
    .then(res => {
      ElMessage.success('删除成功');
      getList();
    })
    .catch(error => {
      ElMessage.error(error.response?.data?.message || '删除失败');
    });
  }).catch(() => {
    ElMessage.info('已取消删除');
  });
}

// 重置表单
const resetForm = () => {
  formData.value = {
    id: '',
    flCode: '',
    flName: '',
    flColor: '',
    flType: '',
    flUnit: ''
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
  await formRef.value.validate((valid) => {
    if (valid) {
      formData.value.flName = formData.value.flName.trim();
      formData.value.flColor = formData.value.flColor.trim();
      formData.value.flType = formData.value.flType.trim();
      const url = isEdit.value 
        ? '/api/fl/updateFlBase' 
        : '/api/fl/addFlDetail';
      request.post(url, formData.value)
      .then(res => {
        ElMessage.success(isEdit.value ? '编辑成功' : '新增成功');
        dialogVisible.value = false;
        resetForm();
        getList();
      })
      .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || (isEdit.value ? '编辑失败' : '新增失败'));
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



// //禁用订单
// const hideOrders = () => {
//     if(selectedRow.value.length === 0) {
//         ElMessage.warning('请先选择要隐藏的订单')
//         return;
//     }
//     const hideData = new Set(selectedRow.value.map(item => (item.orderNo)))
//     console.log('隐藏的数据:', hideData)
//     axios.post('http://10.2.20.118:8080/api/sow/hideOrders', { 'orderNos': [...hideData] })
//     .then(() => {
//       ElMessage.success('隐藏成功')
//       getOrderList()
//     })
//     .catch(() => {
//       ElMessage.error('隐藏失败')
//     })
//     .finally(() => {
//       selectedRow.value = []
//     })
//   }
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
.el-button{
   margin: 0;
   padding: 0 10px;
}
</style>