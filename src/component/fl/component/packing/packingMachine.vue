<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">

        <!-- <el-form-item label="用户名称">
          <el-input v-model="inputData.nickName" placeholder="请输入用户名称" clearable  />
        </el-form-item> -->
        <el-form-item class="action-buttons">
          
          <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
          <el-button type="success" plain :icon="Download" @click="addAccessoriesBase()">新增</el-button>
          <el-button type="warning" plain :icon="Download" @click="downloadTemplate()">下载导入模板</el-button>
          <el-button type="primary" plain :icon="Download" @click="dialogVisibleImport = true">批量导入</el-button>
          <el-button plain type="danger"  :icon="Delete" @click="deleteAccessoriesBase()">删除</el-button>
          <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button>

        </el-form-item>
      </el-form>
    </el-card>

    <div class="table-wrapper">
      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="header-title">压包机汇总表</span>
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
            <el-table-column  label="压包机编号" width="140" prop="deviceNo" align="center"/>
            <el-table-column  label="气缸型号" width="150" prop="cylinderSpec" align="center"/>
            <el-table-column  label="操作人" width="140" prop="operator" align="center"/>
            <el-table-column  label="品牌" width="140" prop="brand" align="center"/>
            <el-table-column  label="是否安装防夹" width="120" prop="isSafety" align="center"/>  
            <el-table-column  label="备注" win-width="400" prop="remark"/>
            <el-table-column  label="创建人" width="140" prop="createOperator" align="center"/>
            <el-table-column  label="创建时间" width="210" prop="createTime" align="center"/>
            <el-table-column label="操作" width="90" align="center">
              <template #default="scope">
                <el-button type="primary" size="mini" @click="handleEdit(scope.row)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        
      </el-card>
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="新增辅料"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="用户账号" prop="userName">
          <el-input v-model="formData.userName" placeholder="请输入用户账号" />
        </el-form-item>
        <el-form-item label="用户名称" prop="nickName">
          <el-input v-model="formData.nickName" placeholder="请输入用户名称" />
        </el-form-item>
        <el-form-item label="用户密码" prop="userPwd">
          <el-input v-model="formData.userPwd" placeholder="请输入用户密码" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
    <el-dialog
      v-model="dialogVisible2"
      title="编辑信息"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData2" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="压包机编号" prop="deviceNo">
          <el-input v-model="formData2.deviceNo" placeholder="请输入压包机编号" />
        </el-form-item>
        <el-form-item label="气缸型号" prop="cylinderSpec">
          <el-input v-model="formData2.cylinderSpec" placeholder="请输入气缸型号" />
        </el-form-item>
        <el-form-item label="操作人" prop="operator">
          <el-input v-model="formData2.operator" placeholder="请输入用户密码" />
        </el-form-item>
         <el-form-item label="备注" prop="remark">
          <el-input v-model="formData2.remark" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancel2">取消</el-button>
        <el-button type="primary" @click="handleSave2">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="dialogVisibleImport"
      title="批量导入压包机"
      width="600px"
      :close-on-click-modal="false"
    >
      <div style="margin-bottom: 15px;">
        <el-alert title="导入说明" type="info" :closable="false" style="margin-bottom: 10px;">
          <template #default>
            <ul style="text-align: left; padding-left: 15px; margin-top: 5px;">
              <li>请按照导入模板格式填写数据</li>
              <li>必填字段：压包机编号、气缸型号、操作人、品牌、是否安装防夹</li>
              <li>选填字段：备注</li>
            </ul>
          </template>
        </el-alert>
        
        <el-upload
          ref="fileRef"
          :auto-upload="false"
          :show-file-list="true"
          :on-change="handleFileChange"
          :on-remove="handleFileRemove"
          :file-list="fileList"
          accept=".xlsx,.xls"
          :limit="1"
        >
          <el-button type="primary">选择文件</el-button>
          <template #tip>只能上传 xlsx/xls 文件</template>
        </el-upload>
      </div>

      <div style="margin-top: 20px; border: 1px solid #ebeef5; border-radius: 4px; max-height: 300px; overflow: auto;">
        <el-table :data="previewData" style="width: 100%" size="small" border>
          <el-table-column prop="deviceNo" label="压包机编号" width="120" show-overflow-tooltip />
          <el-table-column prop="cylinderSpec" label="气缸型号" width="120" show-overflow-tooltip />
          <el-table-column prop="operator" label="操作人" width="120" show-overflow-tooltip />
          <el-table-column prop="brand" label="品牌" width="120" show-overflow-tooltip />
          <el-table-column prop="isSafety" label="是否安装防夹" width="120" show-overflow-tooltip />
          <el-table-column prop="remark" label="备注" show-overflow-tooltip />
        </el-table>
      </div>

      <template #footer>
        <el-button @click="handleCancelImport">取消</el-button>
        <el-button type="primary" :loading="importing" @click="handleImport" :disabled="previewData.length === 0">
          确认导入
        </el-button>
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


const tableData = ref([]);
const loading = ref(false); // 加载状态
const selectedRow = ref([]);

const dialogVisible = ref(false);
const dialogVisible2 = ref(false);
const dialogVisibleImport = ref(false);
const formRef = ref();
const formData = ref({
  userName: '',
  nickName: '',
  userPwd: '',
  createTime: ''
});
const formData2 = ref({
  deviceNo: '',
  cylinderSpec: '',
  operator: '',
  remark: ''
});

const fileList = ref([]);
const selectedFile = ref(null);
const previewData = ref([]);
const importing = ref(false);



// 校验规则
const rules = {
  userName: [{ required: true, message: '请输入用户账号', trigger: 'blur' }],
  nickName: [{ required: true, message: '请输入用户名称', trigger: 'blur' }],
  userPwd: [{ required: true, message: '请输入用户密码', trigger: 'blur' }],
};
const rules2 = {
  deviceNo: [{ required: true, message: '请输入压包机编号', trigger: 'blur' }],
  cylinderSpec: [{ required: true, message: '请输入气缸型号', trigger: 'blur' }],
  operator: [{ required: true, message: '请输入操作人', trigger: 'blur' }],
};

const SelectRow = (selection) => {
    console.log(selection)
    selectedRow.value = selection;
}

// 查询
const getList = () => {
    loading.value = true;

    request.post('https://www.lspuda.top/api/baling/selectDeviceList', inputData.value)
    .then(res => {
        ElMessage.success('查询成功');
        tableData.value = res.data.data
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}

const addAccessoriesBase = () => {
  ElMessage.warning('暂未开发');
  // dialogVisible.value = true;
}

// 重置表单
const resetForm = () => {
  formData.value = {
    userName: '',
    nickName: '',
    userPwd: ''
  };
  if (formRef.value) {
    // 重置表单验证状态
    formRef.value.resetFields();
  }
}
const resetForm2 = () => {
  formData2.value = {
    ybDeviceId: '',
    deviceNo: '',
    cylinderSpec: '',
    operator: '',
    remark: ''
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
const handleCancel2 = () => {
  dialogVisible2.value = false;
  resetForm2();
}
const handleSave = async () => {
  if (!formRef.value) return;
  // 校验表单
  await formRef.value.validate((valid) => {
    if (valid) {
      formData.value.createTime = getDate();
      request.post('https://www.lspuda.top/api/fl/Register', formData.value)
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
//编辑设备
const handleSave2 = async () => {
  if (!formRef.value) return;
  // 校验表单
  await formRef.value.validate((valid) => {
    if (valid) {
      request.post('https://www.lspuda.top/api/baling/editDevice', formData2.value)
      .then(res => {
        ElMessage.success('编辑成功');
        dialogVisible2.value = false;
        resetForm2();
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
  ElMessage.warning('暂未开发');
}


// 处理编辑
const handleEdit = (row) => {
    console.log('编辑:', row);
    dialogVisible2.value = true;
    formData2.value = {
      deviceNo: row.deviceNo,
      cylinderSpec: row.cylinderSpec,
      operator: row.operator,
      remark: row.remark,
      ybDeviceId: row.ybDeviceId,
    };
}

// 读取Excel文件
const readExcelFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[worksheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

// 处理文件选择变化
const handleFileChange = async (file) => {
  try {
    selectedFile.value = file.raw;
    const data = await readExcelFile(file.raw);
    previewData.value = data.map(item => ({
      deviceNo: item['压包机编号'] || '',
      cylinderSpec: item['气缸型号'] || '',
      operator: item['操作人'] || '',
      remark: item['备注'] || '',
      brand: item['品牌'] || '',
      isSafety: item['是否安装防夹'] || ''
    }));
    ElMessage.success(`文件读取成功，共 ${previewData.value.length} 条数据`);
  } catch (error) {
    ElMessage.error('文件读取失败，请检查文件格式');
    console.error(error);
  }
};

// 处理文件移除
const handleFileRemove = () => {
  selectedFile.value = null;
  previewData.value = [];
};

// 下载导入模板
const downloadTemplate = () => {
  const templateData = [
    { '压包机编号': 777, '气缸型号': '示例: 125-250', '操作人': '示例: 张三','品牌': '示例: 超飞','是否安装防夹': '示例: 是', '备注': '选填' },
  ];
  const ws = XLSX.utils.json_to_sheet(templateData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '导入模板');
  XLSX.writeFile(wb, '压包机导入模板.xlsx');
  ElMessage.success('模板下载成功');
};

// 取消导入
const handleCancelImport = () => {
  dialogVisibleImport.value = false;
  selectedFile.value = null;
  fileList.value = [];
  previewData.value = [];
};

// 确认导入
const handleImport = async () => {
  if (previewData.value.length === 0) {
    ElMessage.warning('请先选择文件');
    return;
  }
  
  const invalidData = previewData.value.filter(item => !item.deviceNo || !item.cylinderSpec || !item.operator);
  if (invalidData.length > 0) {
    ElMessage.error(`有 ${invalidData.length} 条数据缺少必填字段，请检查`);
    return;
  }

  importing.value = true;
  try {
      const importData = previewData.value.map(item => ({
        ...item,
        createTime: getDate(),
        createOperator: localStorage.getItem('nickname') || ''
      }));

      await request.post('https://www.lspuda.top/api/baling/batchAddMachine', importData);
      ElMessage.success(`导入成功，共 ${importData.length} 条数据`);
      dialogVisibleImport.value = false;
      selectedFile.value = null;
      fileList.value = [];
      previewData.value = [];
      getList();
  } catch (error) {
      ElMessage.error(error.response?.data?.message || '导入失败');
      console.error(error);
  } finally {
      importing.value = false;
  }
};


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
    max-width: 1600px;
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
