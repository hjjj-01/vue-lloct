<template>
  <div class="page-container">
    <el-card class="search-card" shadow="never">
      <el-form :model="inputData" :inline="true" class="search-form">
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="rangeDate"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 360px"
          />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="inputData.personName" placeholder="面试人员姓名" clearable @keyup.enter="getOrderList" />
        </el-form-item>
        <el-form-item label="岗位">
          <el-select v-model="inputData.position" placeholder="面试岗位" clearable style="width: 140px">
            <el-option v-for="item in positions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="面试渠道">
          <el-select v-model="inputData.channel" placeholder="面试渠道" clearable style="width: 140px">
            <el-option v-for="item in channels" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否录用">
          <el-select v-model="inputData.isPass" placeholder="是否录用" clearable style="width: 140px">
            <el-option label="录用" value="是"></el-option>
            <el-option label="未录用" value="否"></el-option>
            <el-option v-for="item in channels" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
            

        
        <el-form-item class="action-buttons">
          <el-button type="primary" :loading="loading" :icon="Search" @click="getOrderList">查询</el-button>
          <el-button :loading="loading" :icon="Refresh" @click="refresh()">重置</el-button>
          <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">面试记录列表</span>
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
        max-height="485"
      >
        <el-table-column type="index" label="#" width="60" align="center" fixed />
        <el-table-column type="selection" width="50" align="center" fixed />
        <el-table-column show-overflow-tooltip label="面试人员" min-width="110" prop="personName" fixed  />
        <el-table-column label="电话号码" min-width="160" prop="phone"></el-table-column>
        <el-table-column show-overflow-tooltip label="性别" min-width="70" prop="gender"/>
        <el-table-column show-overflow-tooltip label="年龄" width="90" prop="ages" sortable />
        <el-table-column show-overflow-tooltip label="学历" min-width="100" prop="education" />
        <el-table-column show-overflow-tooltip label="面试岗位" width="130" prop="position"  />
        <el-table-column show-overflow-tooltip label="面试渠道" width="140" prop="channel"  />
        <el-table-column show-overflow-tooltip label="推荐人" width="120" prop="recommendName"  />
        <el-table-column show-overflow-tooltip label="面试阶段" width="120" prop="interviewStatus"  />
        <el-table-column show-overflow-tooltip label="面试官" width="100" prop="interviewer"  />
        <el-table-column show-overflow-tooltip label="面试官建议" width="120" prop="suggest"  />
        <el-table-column show-overflow-tooltip label="面试官评语" width="190" prop="remark"  />
        <!-- <el-table-column show-overflow-tooltip label="是否试岗" width="110" prop="isTry" sortable /> -->
        
        <el-table-column label="是否通过" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getTagType(scope.row.isPass)" effect="plain">
              {{ scope.row.isPass }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column show-overflow-tooltip label="面试时间" width="170" prop="interviewDate" sortable />
        
        
      </el-table>

      <div class="pagination-container">
        <el-pagination
          current-page="pageNum"
          page-size="pageSize"
          :page-sizes="[20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="getOrderList"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Refresh, Download } from '@element-plus/icons-vue';

const inputData = ref({
    personName: '',
    position: '',
    channel: '',
    isPass: '',
    
    pageNum: 1,
    pageSize: 500,
    createTime: '',
    statusTime: '',
})

const positions = [
    { value: '打包员', label: '打包员' },
    { value: '压包员', label: '压包员' },
    { value: '质检员', label: '质检员' },
    { value: '拣货员', label: '拣货员' },
    { value: '发货异常员', label: '发货异常员' },
    { value: '发货员', label: '发货员' },
    { value: '返修车工', label: '返修车工' },
    { value: '质检组长', label: '质检组长' },
    { value: '质检稽查员', label: '质检稽查员' },
    { value: '库存异常', label: '库存异常' },
    { value: '库维员', label: '库维员' },
    { value: '盘点员', label: '盘点员' },
    { value: '退货员', label: '退货员' },
    { value: '海外仓文员', label: '海外仓文员' },
    { value: 'QA员', label: 'QA员' },
    { value: '保安', label: '保安' },
    { value: '保洁', label: '保洁' },
]

const channels = [
    { value: 'BOSS', label: 'BOSS' },
    { value: '内部推荐', label: '内部推荐' },
    { value: '招工牌', label: '招工牌' },
    { value: '二次入职', label: '二次入职' },
    { value: '微信', label: '微信' },
    { value: '传单', label: '传单' },
    { value: '抖音', label: '抖音' },
    { value: '其他', label: '其他' },
]




const tableData = ref([]);
const rangeDate = ref([]);
const pageNum = ref(1)
const pageSize = ref(50)
const total = ref(0)
const loading = ref(false); // 加载状态
const selectedRow = ref([]);

const SelectRow = (selection) => {
    selectedRow.value = selection;
}

const getOrderList = () => {
    loading.value = true;
    if (rangeDate.value && rangeDate.value.length !== 0) {
        inputData.value.statusTime = rangeDate.value[1];
        inputData.value.createTime = rangeDate.value[0];
    } else {
        inputData.value.statusTime = '';
        inputData.value.createTime = '';
    }
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;

    axios.post('/api/hr/checkAllRecord', inputData.value, {
        headers: { 'Content-Type': 'application/json' }
    })
    .then(res => {
        ElMessage.success('查询成功');
        if(res.data.data && res.data.data.list) {
             tableData.value = res.data.data.list.map(item => {
                 item.gender = item.gender === 'false' ? '男' : '女';
                 if(item.interviewStatus === 0){
                     item.interviewStatus = '待分配';
                 }else if(item.interviewStatus === 1){
                     item.interviewStatus = '待面试';
                 }else if(item.interviewStatus === 2){
                     item.interviewStatus = '待试岗';
                 }else if(item.interviewStatus === 3){
                     item.interviewStatus = '面试结束';
                 }
                 if(item.isPass === '是'){
                    item.isPass = '通过';
                 }else if(item.isPass === '否'){
                    item.isPass = '未通过';
                 }else{
                    item.isPass = '待定';
                 }
                 return item;
             });
             total.value = res.data.data.total;
        } else {
             // 兼容另一种常见的返回结构
             tableData.value = res.data.data || [];
             total.value = res.data.total || 0;
        }
        loading.value = false;
    })
    .catch(error => {
        console.error(error);
        ElMessage.error(error.response?.data?.message || '查询失败');
        loading.value = false;
    })
}

const getTagType = (isPass) => {
    if(isPass === '通过'){
        return 'success';
    }else if(isPass === '未通过'){
        return 'danger';
    }else{
        return 'warning';
    }
}

const refresh = () => {
    inputData.value.personName = '';
    inputData.value.position = '';
    inputData.value.channel = '';
    inputData.value.isPass = '';

    // getOrderList(); // 重置后自动查询
}

const Export = () => {
    if(tableData.value.length === 0) {
        ElMessage.warning('暂无数据可导出');
        return;
    }
    const exportData = tableData.value.map(item => ({
        '面试人员': item.personName,
        '电话号码': item.phone,
        '性别': item.gender,
        '学历': item.education,
        '面试岗位': item.position,
        '面试渠道': item.channel,
        '推荐人': item.recommendName,
        '年龄': item.ages,
        '面试阶段': item.interviewStatus,
        '面试官': item.interviewer,
        '面试官建议': item.suggest,
        '面试官评语': item.remark,
        '是否试岗': item.isTry,
        '是否通过': item.isPass,
        '面试时间': item.interviewDate,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `面试记录_${new Date().toLocaleDateString()}.xlsx`);
}

const handlePageChange = (page) => {
    pageNum.value = page
    getOrderList()
}
</script>

<style scoped>
.page-container {
    padding: 20px;
    background-color: #f0f2f5;
    min-height: 84vh;
    box-sizing: border-box;
}

.search-card {
    margin-bottom: 16px;
    border-radius: 8px;
    border: none;
}

.search-form .el-form-item {
    margin-bottom: 12px; /* 调整表单项间距 */
    margin-right: 16px;
}

/* 让操作按钮组靠右或者紧凑排列 */
.action-buttons {
    margin-right: 0;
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
</style>