<!-- <template>
  <div id="box">
    <div class="main-box">
      <div class="operate-box card">
        <div class="card-header">
          <div class="title">查询条件</div>
        </div>
        <div class="card-body">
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
            <el-form-item label="订单号">
              <el-input v-model="inputData.orderNo" placeholder="请输入订单号" clearable @keyup.enter="getOrderList" />
            </el-form-item>
            <el-form-item label="订单状态">
              <el-select v-model="inputData.orderStatus" placeholder="全部状态" clearable style="width: 140px">
                <el-option label="可修复" value="可修" />
                <el-option label="不可修复" value="不可修" />
              </el-select>
            </el-form-item>
            <el-form-item label="不良原因">
              <el-select v-model="inputData.badReason" placeholder="全部原因" clearable style="width: 140px">
                <el-option label="辅料不良" value="辅料不良" />
                <el-option label="工艺不良" value="工艺不良" />
              </el-select>
            </el-form-item>
            <el-form-item label="不良码">
              <el-input v-model="inputData.badorderNo" placeholder="请输入不良码" clearable @keyup.enter="getOrderList" />
            </el-form-item>
            <el-form-item class="action-buttons">
              <el-button type="primary" :loading="loading" :icon="Search" @click="getOrderList">查询</el-button>
              <el-button :loading="loading" :icon="Refresh" @click="refresh()">重置</el-button>
              <el-button type="success" plain :icon="Download" @click="Export()">导出Excel</el-button>
            </el-form-item>
          </el-form>
        </div>
      </div>

      <div class="table-box card">
        <div class="card-header">
          <div class="title">异常记录列表</div>
        </div>
        <div class="card-body">
          <el-table 
            border 
            stripe
            :data="tableData" 
            @selection-change="SelectRow" 
            v-loading="loading"
            header-cell-class-name="table-header"
            style="width: 100%"
            max-height="600"
            highlight-current-row
          >
            <el-table-column type="index" label="#" width="60" align="center" fixed />
            <el-table-column type="selection" width="50" align="center" fixed />
            <el-table-column show-overflow-tooltip label="订单号" min-width="110" prop="orderNo" fixed sortable />
            <el-table-column show-overflow-tooltip label="SKU" min-width="120" prop="sku"/>
            <el-table-column show-overflow-tooltip label="商品款号" min-width="220" prop="shopName" />
            <el-table-column show-overflow-tooltip label="登记时间" width="190" prop="createTime" sortable />
            <el-table-column show-overflow-tooltip label="完成时间" width="190" prop="statusTime" sortable />
            <el-table-column show-overflow-tooltip label="异常数量" width="100" prop="commitNum" align="center" />
            
            <el-table-column label="是否可修" width="100" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.orderStatus === '可修' ? 'success' : 'danger'" effect="plain">
                  {{ scope.row.orderStatus }}
                </el-tag>
              </template>
            </el-table-column>
            
            <el-table-column show-overflow-tooltip label="不良类型" width="130" prop="badReason" />
            <el-table-column show-overflow-tooltip label="不良原因" min-width="150" prop="remark" />
            <el-table-column label="异常来源" prop="companyShort"></el-table-column>
          </el-table>

          <div class="pagination-container">
            <el-pagination
              :current-page="pageNum"
              :page-size="pageSize"
              :page-sizes="[100, 200, 500]"
              :total="total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handlePageChange"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import * as XLSX from 'xlsx';
import { Search, Refresh, Download } from '@element-plus/icons-vue';

const inputData = ref({
    sku: '',
    createTime: '',
    statusTime: '',
    orderStatus: '',
    badReason: '',
    badorderNo: '',
})

const tableData = ref([]);
const rangeDate = ref([]);
const pageNum = ref(1)
const pageSize = ref(500)
const total = ref(0)
const loading = ref(false);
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

    const params = {
        ...inputData.value,
        pageNum: pageNum.value,
        pageSize: pageSize.value
    };

    axios.post('/api/repair/checkBadOrdersView', params, {
        headers: { 'Content-Type': 'application/json' }
    })
    .then(res => {
        if(res.data.data && res.data.data.list) {
             tableData.value = res.data.data.list;
             total.value = res.data.data.total;
        } else {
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

const refresh = () => {
    rangeDate.value = [];
    inputData.value.sku = '';
    inputData.value.createTime = '';
    inputData.value.statusTime = '';
    inputData.value.orderStatus = '';
    inputData.value.badReason = '';
    inputData.value.badorderNo = '';
    pageNum.value = 1;
    getOrderList();
}

const Export = () => {
    if(tableData.value.length === 0) {
        ElMessage.warning('暂无数据可导出');
        return;
    }
    const exportData = tableData.value.map(item => ({
        '订单号':item.orderNo,
        '不良号': item.badorderNo,
        'sku': item.sku,
        '商品款号': item.shopName,
        '登记时间': item.createTime,
        '完成时间': item.statusTime,
        '异常数量': item.productNum,
        '是否可修': item.orderStatus,
        '不良原因': item.badReason,
        '备注': item.remark,
        '异常来源': item.companyShort
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `异常登记记录_${new Date().toLocaleDateString()}.xlsx`);
}

const handleSizeChange = (size) => {
    pageSize.value = size;
    pageNum.value = 1;
    getOrderList();
}

const handlePageChange = (page) => {
    pageNum.value = page;
    getOrderList();
}
</script>

<style scoped>
#box {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  height: 94vh;
  background-color: #f0f2f5;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.main-box {
  width: 100%;
  max-width: 1400px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.card {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid #ebeef5;
  overflow: hidden;
  transition: all 0.3s;
}

.card:hover {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1);
}

.card-header {
  padding: 15px 20px;
  border-bottom: 1px solid #ebeef5;
  background-color: #fafafa;
  display: flex;
  align-items: center;
}

.card-header .title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  border-left: 4px solid #409eff;
  padding-left: 10px;
  line-height: 1;
}

.card-body {
  padding: 20px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  align-items: center;
}

.search-form .el-form-item {
  margin-bottom: 0;
}

.search-form .el-input,
.search-form .el-select,
.search-form .el-date-editor {
  width: 200px;
}

.action-buttons {
  display: flex;
  gap: 10px;
}

:deep(.el-table) {
  border-radius: 4px;
}

:deep(.table-header th) {
  background-color: #f5f7fa !important;
  color: #606266;
  font-weight: 600;
  height: 50px;
}

:deep(.el-table__row) {
  height: 50px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-right: 10px;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

@media screen and (max-width: 1400px) {
  .search-form .el-input,
  .search-form .el-select {
    width: 160px;
  }
}
</style> -->