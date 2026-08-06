  <template>
    <div class="page-container">
      <el-card class="search-card" shadow="never">
        <el-form :model="inputData" :inline="true" class="search-form">

          <el-form-item label="设备编号">
            <el-input v-model="inputData.deviceNo" placeholder="请输入设备编号" clearable  />
          </el-form-item>
          
          <!-- <br> -->
          <el-form-item class="action-buttons">
            
            <el-button type="primary" plain :loading="loading" :icon="Search" @click="getList">查询</el-button>
            <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button>
            <el-button type="success" plain :icon="Download" @click="addAccessoriesBase()">新增</el-button>
            
            <!-- <el-button plain type="danger"  @click="deleteOrders()">删除</el-button> -->
            
              
          </el-form-item>
        </el-form>
      </el-card>

      <div class="table-wrapper">
        <el-card class="table-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span class="header-title">压包维护记录表</span>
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
              height="540"
            >
              <el-table-column type="index" label="#" width="60" align="center" fixed />
              <el-table-column type="selection" width="50" align="center" fixed />
              <el-table-column  label="维修日期" width="200" prop="createTime" />
              <el-table-column  label="设备编号" width="110" prop="deviceNo"/>
              <el-table-column  label="设备使用人" width="160" prop="operator"/>
              <el-table-column  label="故障描述" win-width="210" prop="badReason"/>
              <el-table-column  label="维修使用配件" win-width="210" prop="repairRecord"/>
              <el-table-column  label="使用数量" width="110" prop="useNum"/>
              <el-table-column  label="备注" win-width="180" prop="remark"/>
              <el-table-column  label="登记人" width="80" prop="createOperator"/>
              <el-table-column label="操作" width="80">
                <template #default="scope">
                  <el-button type="primary" size="mini" @click="handleEdit(scope.row)">编辑</el-button>
                </template>
              </el-table-column>
              
            </el-table>
          </div>

          <div class="pagination-container">
            <div class="pagination-content">
              <el-pagination
                :current-page="pageNum"
                :page-size="pageSize"
                :page-sizes="[100]"   
                :total="total"
                layout="total, sizes, prev, pager, next, jumper"
                @size-change="getList"
                @current-change="handlePageChange"
              />
            </div>
          </div>
        </el-card>
      </div>

      <el-dialog
      v-model="dialogVisible"
      title="新增维护记录"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="设备编号" prop="deviceNo">
          <el-select v-model="formData.deviceNo" placeholder="请选择设备编号" style="width: 100%" :loading="loadingDevices">
            <el-option v-for="device in deviceList" :key="device.deviceNo" :label="device.deviceNo" :value="device.deviceNo" />
          </el-select>
        </el-form-item>
        <el-form-item label="故障描述" prop="badReason">
          <el-input v-model="formData.badReason" placeholder="请输入故障描述" />
        </el-form-item>
        <el-form-item label="维护类型" prop="repairType">
          <el-select v-model="formData.repairType" placeholder="请选择维护类型" style="width: 100%">
            <el-option label="配件更换" value="parts" />
            <el-option label="整体保养" value="maintenance" />
            <el-option label="无法维修" value="unrepairable" />
          </el-select>
        </el-form-item>
        <div v-if="formData.repairType === 'parts'" class="accessories-section">
          <div class="section-title">配件更换记录</div>
          <div v-for="(item, index) in formData.accessoriesList" :key="index" class="accessories-item">
            <el-form-item label="更换配件" :prop="`accessoriesList.${index}.repairRecord`" :rules="{ required: true, message: '请选择更换的配件', trigger: 'change' }">
              <el-select v-model="item.repairRecord" placeholder="请选择更换的配件" style="width: 100%" :loading="loadingParts">
                <el-option v-for="part in partsList" :key="part.accessoriesId" :label="part.accessoriesName" :value="part.accessoriesName" />
              </el-select>
            </el-form-item>
            <el-form-item label="使用数量" :prop="`accessoriesList.${index}.useNum`" :rules="{ required: true, message: '请输入使用数量', trigger: 'blur' }">
              <el-input v-model="item.useNum" placeholder="请输入使用数量（库存没变请输入0）" />
            </el-form-item>
            <el-form-item label="备注">
              <el-input v-model="item.remark" placeholder="请输入备注" />
            </el-form-item>
            <div class="item-actions">
              <el-button type="danger" size="small" plain @click="removeAccessories(index)" :disabled="formData.accessoriesList.length <= 1">删除</el-button>
              <el-button type="success" size="small" plain @click="addAccessories" v-if="index === formData.accessoriesList.length - 1">添加</el-button>
            </div>
          </div>
        </div>
        <div v-if="formData.repairType === 'unrepairable'">
          <el-form-item label="配件" prop="repairRecord">
            <el-input v-model="formData.repairRecord" placeholder="请输入无法维修配件" />
          </el-form-item>
          <el-form-item label="数量" prop="useNum">
            <el-input v-model="formData.useNum" placeholder="请输入无法维修数量" />
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" placeholder="请输入备注" type="input" :rows="3" />
          </el-form-item>
        </div>
        <el-form-item v-if="formData.repairType === 'maintenance'" label="备注" prop="remark">
          <el-input v-model="formData.remark" placeholder="请输入备注" type="textarea" :rows="3" />
        </el-form-item>
        
      </el-form>
      <template #footer>
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
      <el-dialog
        v-model="editDialogVisible"
        title="编辑维护记录"
        width="500px"
        :close-on-click-modal="false"
      >
        <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
          <el-form-item label="维修日期" prop="createTime">
            <el-date-picker v-model="formData.createTime" type="date" value-format="YYYY-MM-DD" placeholder="请选择维修日期" /> 
          </el-form-item>
          <el-form-item label="设备编号" prop="deviceNo">
            <el-input v-model="formData.deviceNo" placeholder="请输入设备编号" />
          </el-form-item>
          <el-form-item label="故障描述" prop="badReason">
            <el-input v-model="formData.badReason" placeholder="请输入故障描述" />
          </el-form-item>

          <el-form-item label="更换配件" prop="newRecord">
            <el-select v-model="formData.newRecord" placeholder="请选择更换的配件" style="width: 100%" :loading="loadingParts">
              <el-option v-for="part in partsList" :key="part.accessoriesId" :label="part.accessoriesName" :value="part.accessoriesName" />
            </el-select>
          </el-form-item>
          <el-form-item label="更换数量" prop="newNum">
              <el-input v-model="formData.newNum" placeholder="请输入更换数量" />
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" placeholder="请输入备注" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="handleEditCancel">取消</el-button>
          <el-button type="primary" @click="handleEditSave">保存</el-button>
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
      pageNum: 1,
      pageSize: 100,
      deviceNo: '',
    })


  const tableData = ref([]);
  const pageNum = ref(1)
  const pageSize = ref(100)
  const total = ref(0)
  const loading = ref(false); // 加载状态
  const selectedRow = ref([]);

  const dialogVisible = ref(false);
  const editDialogVisible = ref(false);
  const formRef = ref();
  const formData = ref({
    deviceNo: '',
    badReason: '',
    repairType: '',
    repairRecord: '',
    newRecord: '',
    remark: '',
    useNum: '',
    newNum: '',
    createTime: '',
    accessoriesList: [{
      repairRecord: '',
      useNum: '',
      remark: ''
    }]
  });

  // 添加配件记录
  const addAccessories = () => {
    formData.value.accessoriesList.push({
      repairRecord: '',
      useNum: '',
      remark: ''
    });
  };

  // 删除配件记录
  const removeAccessories = (index) => {
    if (formData.value.accessoriesList.length > 1) {
      formData.value.accessoriesList.splice(index, 1);
    }
  };

  // 设备列表和配件列表
  const deviceList = ref([]);
  const partsList = ref([]);
  const loadingDevices = ref(false);
  const loadingParts = ref(false);

  // 校验规则
  const rules = {
    badReason: [{ required: true, message: '请输入故障描述', trigger: 'blur' }],
    repairType: [{ required: true, message: '请选择维护类型', trigger: 'change' }],
    repairRecord: [{ required: true, message: '请选择更换的配件', trigger: 'blur' }],
    useNum: [{ required: true, message: '请输入使用数量', trigger: 'blur' }],
  };

  const SelectRow = (selection) => {
      console.log(selection)
      selectedRow.value = selection;
  }

  //查询
  const getList = () => {
      loading.value = true;
      inputData.value.pageNum = pageNum.value;
      inputData.value.pageSize = pageSize.value;
      inputData.value.deviceNo = inputData.value.deviceNo || '';

      request.post('https://www.lspuda.top/api/baling/selectRepairRecordList', inputData.value)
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
    getDeviceList();
    getPartsList();
    dialogVisible.value = true;
    // 打开弹窗时获取设备列表和配件列表

  }

  // 获取设备列表
  const getDeviceList = () => {
    loadingDevices.value = true;
    request.post('https://www.lspuda.top/api/baling/selectDeviceList', {})
    .then(res => {
      if (res.data.data) {
        deviceList.value = res.data.data.sort((a, b) => a.deviceNo - b.deviceNo);
      }
      loadingDevices.value = false;
    })
    .catch(error => {
      console.error('获取设备列表失败:', error);
      loadingDevices.value = false;
    });
  };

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

  // 重置表单
  const resetForm = () => {
    formData.value = {
      deviceNo: '',
      badReason: '',
      repairType: '',
      repairRecord: '',
      newRecord: '',
      remark: '',
      useNum: '',
      newNum: '', 
      createTime: '',
      accessoriesList: [{
        repairRecord: '',
        useNum: '',
        remark: ''
      }]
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
  const handleEditCancel = () => {
    editDialogVisible.value = false;
    resetForm();
  }

  //新增保存
  const handleSave = async () => {
    if (!formRef.value) return;
      // 校验表单
    await formRef.value.validate((valid) => {
      if (valid) {
        if (formData.value.repairType === 'parts') {
          const savePromises = formData.value.accessoriesList.map(item => {
            const recordData = {
              deviceNo: formData.value.deviceNo,
              badReason: formData.value.badReason,
              repairType: formData.value.repairType,
              repairRecord: item.repairRecord,
              useNum: item.useNum,
              remark: item.remark,
              createTime: getDate(),
              createOperator: localStorage.getItem('nickname') || ''
            };
            return request.post('https://www.lspuda.top/api/baling/addRepairRecord', recordData);
          });
          Promise.all(savePromises)
            .then(() => {
              ElMessage.success('新增成功');
              dialogVisible.value = false;
              resetForm();
              getList();
            })
            .catch(error => {
              console.error(error);
              ElMessage.error(error.response?.data?.message || '新增失败');
            });
        } else if (formData.value.repairType === 'maintenance' || formData.value.repairType === 'unrepairable') {
          formData.value.createTime = getDate();
          formData.value.createOperator = localStorage.getItem('nickname') || '';
          request.post('https://www.lspuda.top/api/baling/addRepairRecord', formData.value)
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
      }else{
        ElMessage.error('请填写完整信息');
      }
  });
}
// 编辑保存
  const handleEditSave = async () => {
    if (!formRef.value) return;
    // 校验表单
    await formRef.value.validate((valid) => {
      if (valid) {
        formData.value.createOperator = localStorage.getItem('nickname') || '';
        request.post('https://www.lspuda.top/api/baling/updateRepairRecord', formData.value)
        .then(res => {
          ElMessage.success('编辑成功');
          editDialogVisible.value = false;
          resetForm();
          getList();
        })
        .catch(error => {
          console.error(error);
          ElMessage.error(error.response?.data?.message || '编辑失败');
        });
      }else{
        ElMessage.error('请填写完整信息');
      }
    });
  }

  const handlePageChange = (page) => {
      pageNum.value = page
      getList()
  }


  // 处理编辑
  const handleEdit = (row) => {
    editDialogVisible.value = true;
    console.log(row)
    resetForm();
    getPartsList();
    formData.value = { ...row };
  }

  // 处理删除/禁用
  const handleDelete = (row) => {
    console.log('禁用:', row);
    ElMessage.warning('删除暂未开发');
    // 这里可以添加禁用逻辑
  }

  //导出
  const Export = () => {
    if(tableData.value.length === 0) {
        ElMessage.warning('暂无数据可导出');
        return;
    }
    const exportData = tableData.value.map(item => ({
      设备编号: item.deviceNo,
      设备使用人: item.operator,
      故障描述: item.badReason,
      维修使用配件: item.repairRecord,
      使用数量: item.useNum,
      备注: item.remark,
      维修时间: item.createTime,
      登记人: item.createOperator
    }));
    // 导出Excel
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    const date = getDate();
    XLSX.utils.book_append_sheet(wb, ws, '维护记录' + date);
    XLSX.writeFile(wb, `维护记录${date}.xlsx`);
    ElMessage.success('导出成功');
    loading.value = false;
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

  .accessories-section {
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    padding: 15px;
    margin-bottom: 18px;
    background-color: #f5f7fa;
  }

  .section-title {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 15px;
    padding-bottom: 10px;
    border-bottom: 1px solid #dcdfe6;
  }

  .accessories-item {
    padding: 10px 0;
    border-bottom: 1px dashed #dcdfe6;
  }

  .accessories-item:last-child {
    border-bottom: none;
  }

  .item-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 10px;
  }

  /* 响应式调整：小屏幕下表格宽度 */
  @media screen and (max-width: 1200px) {
      .table-card {
          width: 100%;
          max-width: none;
      }
  }
  </style>
