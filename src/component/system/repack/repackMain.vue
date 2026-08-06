<template>
  <div class="page">
    <div class="topbar">
      <h1>预压核验后台</h1>
      
    </div>

    <section class="filters">
      <el-form :model="query" :inline="true" @submit.prevent>
        <el-form-item label="来源单号">
          <el-input v-model="query.sourceOrderNo" placeholder="扫描来源单号" clearable @keyup.enter="search" />
        </el-form-item>
        <!-- <el-form-item label="登记人">
          <el-input v-model="query.operatorName" placeholder="登记人" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="登记时间">
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item> -->
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
          <el-button @click="exportAll" type="success">导出全部</el-button>
        </el-form-item>
      </el-form>
    </section>

    <section class="table-wrap">
      <el-table
        v-loading="loading"
        :data="records"
        height="600px"
        border
        stripe
        empty-text="暂无登记记录"
      >
        <el-table-column type="index" label="#" width="56" align="center" />
        <el-table-column prop="deliveryOrderCode" label="来源单号" width="180" show-overflow-tooltip />
        <el-table-column prop="boxCode" label="箱码" min-width="160" show-overflow-tooltip />
        <el-table-column prop="verifyTime" label="验证时间" width="180" />
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="query.pageNum"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="loadRecords"
          @current-change="loadRecords"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const loading = ref(false)
const exportLoading = ref(false)
const total = ref(0)
const records = ref([])
const dateRange = ref([])

const query = ref({
  sourceOrderNo: '',
  operatorName: '',
  pageNum: 1,
  pageSize: 20
})

const buildParams = () => {
  const [startTime, endTime] = dateRange.value || []
  return {
    sourceOrderNo: query.value.sourceOrderNo,
    operatorName: query.value.operatorName,
    pageNum: query.value.pageNum,
    pageSize: query.value.pageSize,
    startTime: startTime || '',
    endTime: endTime || ''
  }
}

const loadRecords = async () => {
  loading.value = true
  try {
    const res = await axios.post('/api/repack/selectRecord', buildParams())
    records.value = res.data?.data?.data || res.data?.data || []
    total.value = res.data?.data?.total || res.data?.total || 0
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '查询失败')
  } finally {
    loading.value = false
  }
}

const search = () => {
  query.value.pageNum = 1
  loadRecords()
}

const resetSearch = () => {
  query.value = {
    sourceOrderNo: '',
    operatorName: '',
    pageNum: 1,
    pageSize: query.value.pageSize
  }
  dateRange.value = []
  loadRecords()
}

const exportAll = async () => {
  exportLoading.value = true
  try {
    const [startTime, endTime] = dateRange.value || []
    const params = {
      sourceOrderNo: query.value.sourceOrderNo,
      operatorName: query.value.operatorName,
      pageNum: 1,
      pageSize: 99999,
      startTime: startTime || '',
      endTime: endTime || ''
    }
    const res = await axios.post('/api/repack/selectRecord', params)
    const exportData = (res.data?.data?.data || res.data?.data || []).map((item, index) => ({
      '序号': index + 1,
      '来源单号': item.deliveryOrderCode || '',
      '箱码': item.boxCode || '',
      '验证时间': item.verifyTime || ''
    }))
    if (exportData.length === 0) {
      ElMessage.warning('暂无数据可导出')
      return
    }
    const XLSX = await import('xlsx')
    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '预压核验记录')
    const now = new Date()
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    XLSX.writeFile(wb, `预压核验记录_${dateStr}.xlsx`)
    ElMessage.success(`已导出 ${exportData.length} 条记录`)
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '导出失败')
  } finally {
    exportLoading.value = false
  }
}

onMounted(loadRecords)
</script>

<style scoped>
.page {
  height: 89vh;
  padding: 18px;
  background: #f4f6f8;
  box-sizing: border-box;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.topbar h1 {
  flex: 1;
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #1f2937;
}

.filters,
.table-wrap {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.filters {
  padding: 14px 14px 0;
  margin-bottom: 14px;
}

.table-wrap {
  padding: 12px;
}

.pager {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
}

@media (max-width: 760px) {
  .page {
    padding: 10px;
  }

  .topbar {
    gap: 8px;
  }

  .topbar h1 {
    font-size: 17px;
  }

  .pager {
    justify-content: flex-start;
    overflow-x: auto;
  }
}
</style>
