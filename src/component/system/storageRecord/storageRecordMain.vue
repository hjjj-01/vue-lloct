<template>
  <div class="page">
    <div class="topbar">
      <h1>库位登记后台</h1>
      <el-button type="success" :loading="exportLoading" @click="exportAll">
        导出全部
      </el-button>
    </div>

    <section class="filters">
      <el-form :model="query" :inline="true" @submit.prevent>
        <el-form-item label="来源单">
          <el-input v-model="query.orderNo" placeholder="请输入来源单号" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="拣货单">
          <el-input v-model="query.pickingNo" placeholder="请输入拣货单号" clearable @keyup.enter="search" />
        </el-form-item>
        <!-- <el-form-item label="环节">
          <el-select v-model="query.link" placeholder="请选择环节" clearable>
            <el-option label="拣货" value="拣货" />
            <el-option label="质检" value="质检" />
            <el-option label="压包" value="压包" />
            <el-option label="打包" value="打包" />
          </el-select>
        </el-form-item> -->
        <!-- <el-form-item label="库位">
          <el-input v-model="query.storage" placeholder="请输入库位编码" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="登记人">
          <el-input v-model="query.person" placeholder="请输入登记人" clearable @keyup.enter="search" />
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
        </el-form-item>
      </el-form>
    </section>

    <section class="table-wrap">
      <el-table
        v-loading="loading"
        :data="records"
        height="550px"
        border
        stripe
        empty-text="暂无登记记录"
      >
        <el-table-column type="index" label="#" width="56" align="center" />
        <el-table-column prop="orderNo" label="来源单" min-width="160" show-overflow-tooltip />
        <el-table-column prop="workNo" label="工作" width="80" show-overflow-tooltip />
        <el-table-column prop="pickingNo" label="拣货单" min-width="160" show-overflow-tooltip />
        <el-table-column prop="link" label="环节" width="100" align="center" />
        <el-table-column prop="storage" label="库位" min-width="140" show-overflow-tooltip />
        <el-table-column prop="palletCount" label="板数" width="80" show-overflow-tooltip />
        <el-table-column prop="boxCount" label="箱数" width="80" show-overflow-tooltip />
        <el-table-column prop="person" label="登记人" width="120" show-overflow-tooltip />
        <el-table-column prop="isComplete" label="是否尾板" width="100" align="center" >
          <template #default="{ row }">
            <el-tag :type="row.isComplete == 1 ? 'success' : 'danger'" size="small">
              {{ row.isComplete == 1 ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="登记时间" width="180" sortable />
        <el-table-column label="图片" min-width="150">
          <template #default="{ row }">
            <button
              v-if="getImages(row).length"
              class="image-count-button"
              type="button"
              @click="openPreview(row, 0)"
            >
              <el-icon class="image-icon"><Picture /></el-icon>
              <span>{{ getImages(row).length }}张图片</span>
            </button>
            <span v-else class="muted">无图片</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="query.pageNum"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="loadRecords"
          @current-change="loadRecords"
        />
      </div>
    </section>

    <el-image-viewer
      v-if="previewVisible"
      :url-list="previewUrls"
      :initial-index="previewIndex"
      @close="previewVisible = false"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { Picture } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const loading = ref(false)
const exportLoading = ref(false)
const records = ref([])
const dateRange = ref([])
const previewVisible = ref(false)
const previewUrls = ref([])
const previewIndex = ref(0)

const query = ref({
  orderNo: '',
  pickingNo: '',
  link: '',
  storage: '',
  person: '',
  pageNum: 1,
  pageSize: 20
})

const getImages = (row) => {
  return (row.imagePath || '')
    .split(';')
    .map((url) => url.trim())
    .filter(Boolean)
}

const buildParams = () => {
  const [startTime, endTime] = dateRange.value || []
  return {
    orderNo: query.value.orderNo,
    pickingNo: query.value.pickingNo,
    link: query.value.link,
    storage: query.value.storage,
    person: query.value.person,
    pageNum: query.value.pageNum,
    pageSize: query.value.pageSize,
    startTime: startTime || '',
    endTime: endTime || ''
  }
}

const loadRecords = async () => {
  loading.value = true
  try {
    const res = await axios.post('/api/storageRecord/storageRecordList', buildParams())
    const result = res.data.data
    records.value = result 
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
    orderNo: '',
    pickingNo: '',
    link: '',
    storage: '',
    person: '',
    pageNum: 1,
    pageSize: query.value.pageSize
  }
  dateRange.value = []
  loadRecords()
}

const openPreview = (row, index) => {
  previewUrls.value = getImages(row)
  previewIndex.value = index
  previewVisible.value = true
}

const exportAll = async () => {
  exportLoading.value = true
  try {
    const [startTime, endTime] = dateRange.value || []
    const params = {
      orderNo: query.value.orderNo,
      pickingNo: query.value.pickingNo,
      link: query.value.link,
      storage: query.value.storage,
      person: query.value.person,
      pageNum: 1,
      pageSize: 300,
      startTime: startTime || '',
      endTime: endTime || ''
    }
    const res = await axios.post('/api/storageRecord/storageRecordList', params)
    const result = res.data?.data || {}
    const exportData = (result.data || result.list || []).map((item, index) => ({
      '序号': index + 1,
      '来源单': item.orderNo || '',
      '拣货单': item.pickingNo || '',
      '环节': item.link || '',
      '库位': item.storage || '',
      '登记人': item.person || '',
      '登记时间': item.createTime || ''
    }))
    if (exportData.length === 0) {
      ElMessage.warning('暂无数据可导出')
      return
    }
    const XLSX = await import('xlsx')
    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '库位登记记录')
    const now = new Date()
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    XLSX.writeFile(wb, `库位登记记录_${dateStr}.xlsx`)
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

.image-count-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid #409eff;
  border-radius: 6px;
  background: #ecf5ff;
  color: #409eff;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.image-count-button:hover {
  background: #409eff;
  color: #fff;
}

.image-icon {
  font-size: 14px;
}

.muted {
  color: #909399;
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