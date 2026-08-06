<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">

        <!-- <el-form-item label="用户名称">
          <el-input v-model="inputData.nickName" placeholder="请输入用户名称" clearable  />
        </el-form-item> -->
        <el-form-item class="action-buttons">
          
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button>
          <el-button type="success" plain :icon="Download" @click="addAccessoriesBase()">入库</el-button>
          <el-button type="warning" plain @click="addAccessoriesType()">新增种类</el-button>
          <el-button plain type="danger"  :icon="Delete" @click="deleteAccessoriesBase()">删除</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">压包耗材表</span>
          </div>
        </template>
        
        <div class="table-content">
          <el-table 
            border 
            stripe
            :data="tableData" 
            @selection-change="SelectRow" 
            v-loading="loading"
            header-cell-class-name="table-header-gray"
            style="width: 100%"
            height="580"
          >
            <el-table-column type="index" label="#" width="60" align="center" fixed />
            <el-table-column type="selection" width="50" align="center" fixed />
            <el-table-column  label="配件名称" width="250" prop="accessoriesName" />
            <el-table-column  label="库存数量" width="100" prop="storageNumber"/>
            <el-table-column  label="警戒阈值" width="100" prop="threshold"/>
            <el-table-column  label="采购需求" width="100" prop="purchaseDemand"/>
            <el-table-column  label="备注" win-width="200" prop="remark"/>
            <el-table-column  label="创建时间" win-width="200" prop="createTime"/>
            <el-table-column  label="创建人" win-width="200" prop="createOperator"/>
            <el-table-column  label="操作" width="80">
              <template #default="scope">
                <el-button type="primary"  @click="handleEdit(scope.row)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        
      </el-card>
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="配件入库"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item  label="配件名称" prop="accessoriesName">
          <el-select v-model="formData.accessoriesName" placeholder="请选择配件名称" style="width: 100%" :loading="loadingParts">
            <el-option v-for="part in partsList" :key="part.accessoriesId" :label="part.accessoriesName" :value="part.accessoriesName" />
          </el-select>
        </el-form-item>
        <el-form-item label="入库数量" prop="useNum" >
            <el-input v-model="formData.useNum" placeholder="请输入入库数量" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
    <el-dialog
      v-model="dialogVisibleType"
      title="新增种类"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="新配件名称" prop="newAccessoriesName">
          <el-input v-model="formData.newAccessoriesName" placeholder="请输入新配件名称" />
        </el-form-item>
         <el-form-item label="库存数量" prop="storageNumber">
          <el-input v-model="formData.storageNumber" placeholder="请输入库存数量" type="number" />
        </el-form-item>
         <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancelType">取消</el-button>
        <el-button type="primary" @click="handleSaveType">保存</el-button>
      </template>
    </el-dialog>
    <el-dialog
      v-model="dialogVisibleEdit"
      title="编辑耗材"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="配件名称" prop="accessoriesName">
          <el-input v-model="formData.accessoriesName" placeholder="请输入配件名称" />
        </el-form-item>
         <el-form-item label="库存数量" prop="storageNumber">
          <el-input v-model="formData.storageNumber" placeholder="请输入库存数量" type="number" />
        </el-form-item>
        <el-form-item label="警戒阈值" prop="threshold">
          <el-input v-model="formData.threshold" placeholder="请输入警戒阈值" type="number" />
        </el-form-item>
         <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancelEdit">取消</el-button>
        <el-button type="primary" @click="handleSaveEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref,onMounted,watch } from 'vue';
import axios from 'axios';
import { ElMessage,ElMessageBox } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Refresh, Download,Delete } from '@element-plus/icons-vue';
import request from '@/js/request.js';
import getDate from '@/js/getDate.js';


const inputData = ref({
  })

const partsList = ref([]);
const loadingParts = ref(false); // 加载状态

const tableData = ref([]);
const loading = ref(false); // 加载状态
const selectedRow = ref([]);

const dialogVisible = ref(false);
const dialogVisibleType = ref(false);
const dialogVisibleEdit = ref(false);
const formRef = ref();
const formData = ref({
  accessoriesId: '',
  accessoriesName: '',
  newAccessoriesName: '',
  useNum: '',
  storageNumber: '',
  threshold: '',
  remark: '',
});

// 校验规则
const rules = {
  accessoriesName: [{ required: true, message: '请输入配件名称', trigger: 'blur' }],
  newAccessoriesName: [{ required: true, message: '请输入新配件名称', trigger: 'blur' }],
  storageNumber: [{ required: true, message: '请输入库存数量', trigger: 'blur' }],
  threshold: [{ required: true, message: '请输入警戒阈值', trigger: 'blur' }],
};

const SelectRow = (selection) => {
    console.log(selection)
    selectedRow.value = selection;
}

// 查询列表
const getList = () => {
    loading.value = true;

    request.post('https://www.lspuda.top/api/baling/selectAccessorieslList', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        tableData.value = res.data.data.map(item => ({
          ...item,
          purchaseDemand: (item.threshold - item.storageNumber) > 0 ? (item.threshold * 2) : 0
        }));
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}
//入库耗材
const addAccessoriesBase = () => {
  dialogVisible.value = true;
  getPartsList();
}
//新增耗材种类
const addAccessoriesType = () => {
  dialogVisibleType.value = true;
}
//打开编辑耗材窗口
const handleEdit = (row) => {
  formData.value.accessoriesId = row.accessoriesId;
  formData.value.accessoriesName = row.accessoriesName;
  formData.value.storageNumber = row.storageNumber;
  formData.value.threshold = row.threshold;
  formData.value.remark = row.remark;
  dialogVisibleEdit.value = true;
}

// 重置表单
const resetForm = () => {
  formData.value = {
    accessoriesName: '',
    newAccessoriesName: '',
    useNum: '',
    storageNumber: '',
    threshold: '',
    remark: ''
  };
  if (formRef.value) {
    // 重置表单验证状态
    formRef.value.resetFields();
  }
}

// 获取配件列表
const getPartsList = () => {
  loadingParts.value = true;
  request.post('https://www.lspuda.top/api/baling/selectAccessorieslList', {})
  .then(res => {
    if (res.data.data) {
      partsList.value = res.data.data;
    }
    loadingParts.value = false;
  })
  .catch(error => {
    console.error('获取配件列表失败:', error);
    loadingParts.value = false;
  });
};
//取消入库耗材
const handleCancel = () => {
  dialogVisible.value = false;
  resetForm();
}
//取消新增耗材种类
const handleCancelType = () => {
  dialogVisibleType.value = false;
  resetForm();
}
//取消编辑耗材
const handleCancelEdit = () => {
  dialogVisibleEdit.value = false;
  resetForm();
}
//入库耗材
const handleSave = async () => {
  if (!formRef.value) return;
  // 校验表单
  await formRef.value.validate((valid) => {
    if (valid) {
      formData.value.createTime = getDate();
      request.post('https://www.lspuda.top/api/baling/addAccessoriesStorage', formData.value)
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
//新增耗材种类
const handleSaveType = async () => {
  if (!formRef.value) return;
  // 校验表单
  await formRef.value.validate((valid) => {
    if (valid) {
      formData.value.createTime = getDate();
      formData.value.createOperator = localStorage.getItem('nickname');
      request.post('https://www.lspuda.top/api/baling/addAccessoriesType', {
        accessoriesName: formData.value.newAccessoriesName,
        storageNumber: formData.value.storageNumber,
        remark: formData.value.remark,
        createTime: formData.value.createTime,
        createOperator: formData.value.createOperator,
      })
      .then(res => {
        ElMessage.success('新增成功');
        dialogVisibleType.value = false;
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
//编辑耗材
const handleSaveEdit = async () => {
  if (!formRef.value) return;
  // 校验表单
  await formRef.value.validate((valid) => {
    if (valid) {
      request.post('https://www.lspuda.top/api/baling/updateAccessoriesStorage', {
        accessoriesId: formData.value.accessoriesId,
        accessoriesName: formData.value.accessoriesName,
        storageNumber: formData.value.storageNumber,
        threshold: formData.value.threshold,
        remark: formData.value.remark,
      })
      .then(res => {
        ElMessage.success('编辑成功');
        dialogVisibleEdit.value = false;
        resetForm();
        getList();
      })
      .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '编辑失败');
      });
    }
  });
}


const deleteAccessoriesBase = () => {
  ElMessage.warning('暂未开发');
  // dialogVisible.value = true;
}
const Export = () => {
  if(tableData.value.length === 0) {
    ElMessage.warning('暂无数据可导出');
    return;
  }
  const exportData = tableData.value.map(item => ({
    配件名称: item.accessoriesName,
    库存数量: item.storageNumber,
    备注: item.remark,
    // 创建时间: item.createTime,
    // 创建人: item.createOperator,
    建议采购数量: '',
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, '压包耗材表');
  const date = getDate();
  XLSX.writeFile(wb, `压包耗材表_${date}.xlsx`);
  ElMessage.success('导出成功');
}



// 处理编辑
// const handleEdit = (row) => {
//   console.log('编辑:', row);
//   ElMessage.warning('编辑暂未开发');
//   // 这里可以添加编辑逻辑
// }

// // 处理删除/禁用
// const handleDelete = (row) => {
//   console.log('禁用:', row);
//   ElMessage.warning('删除暂未开发');
//   // 这里可以添加禁用逻辑
// }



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
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.search-card {
    margin-bottom: 0;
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

.table-content {
    display: flex;
    justify-content: center;
    width: 100%;
    overflow-x: auto;
}

.table-content > .el-table {
    max-width: 1400px;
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

/* 响应式调整：小屏幕下表单元素宽度 */
@media screen and (max-width: 1400px) {
    .search-form .el-input {
        width: 160px;
    }
}
.el-button{
  margin: 0;
  padding: 5px 8px;
}

.upload-btn {
    margin-left: 10px;
}

/* 响应式调整：小屏幕下表格宽度 */
@media screen and (max-width: 1200px) {
    .table-card {
        width: 100%;
        max-width: none;
    }
}
</style>
