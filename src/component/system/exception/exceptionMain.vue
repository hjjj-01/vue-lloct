<template>
  <div class="page">
    <div class="topbar">
      
      <h1>异常登记后台</h1>
      <el-button type="primary" :loading="loading" @click="loadRecords">
        查询
      </el-button>
      <el-button type="success" :loading="exportLoading" @click="exportAll">
        导出全部
      </el-button>
    </div>

    <section class="filters">
      <el-form :model="query" :inline="true" @submit.prevent>
        <el-form-item label="SKU">
          <el-input v-model="query.checkNo" placeholder="扫描SKU" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="提交人">
          <el-input v-model="query.submitter" placeholder="提交人" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="厂家编码">
          <el-input v-model="query.factoryCode" placeholder="厂家编码" clearable @keyup.enter="search" />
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
        </el-form-item>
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
        height="600px"
        border
        stripe
        empty-text="暂无登记记录"
      >
        <el-table-column type="index" label="#" width="56" align="center" />
        <el-table-column prop="checkNo" label="SKU" width="150" show-overflow-tooltip />
        <el-table-column prop="shopName" label="商品名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="factoryCode" label="厂家编码" min-width="100" show-overflow-tooltip />
        <el-table-column prop="submitter" label="提交人" width="120" show-overflow-tooltip />
        <el-table-column prop="remark" label="备注" min-width="180" show-overflow-tooltip />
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
          :total="total"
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
import { useRouter } from 'vue-router'
import { ArrowLeft, Picture } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const router = useRouter()

const loading = ref(false)
const exportLoading = ref(false)
const total = ref(0)
const records = ref([])
const dateRange = ref([])
const previewVisible = ref(false)
const previewUrls = ref([])
const previewIndex = ref(0)

const query = ref({
  checkNo: '',
  submitter: '',
  factoryCode: '',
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
    checkNo: query.value.checkNo,
    submitter: query.value.submitter,
    factoryCode: query.value.factoryCode,
    pageNum: query.value.pageNum,
    pageSize: query.value.pageSize,
    startTime: startTime || '',
    endTime: endTime || ''
  }
}

const loadRecords = async () => {
  loading.value = true
  try {
    const res = await axios.post('/api/register/searchRegisterSetRecordList', buildParams())
    const result = res.data?.data || {}
    records.value = result.data || []
    total.value = result.count || 0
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
    checkNo: '',
    submitter: '',
    factoryCode: '',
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
      checkNo: query.value.checkNo,
      submitter: query.value.submitter,
      factoryCode: query.value.factoryCode,
      pageNum: 1,
      pageSize: 99999,
      startTime: startTime || '',
      endTime: endTime || ''
    }
    const res = await axios.post('/api/register/searchRegisterSetRecordList', params)
    const result = res.data?.data || {}
    const exportData = (result.data || []).map((item, index) => ({
      '序号': index + 1,
      'SKU': item.checkNo || '',
      '商品名称': item.shopName || '',
      '厂家编码': item.factoryCode || '',
      '提交人': item.submitter || '',
      '备注': item.remark || '',
      '登记时间': item.createTime || ''
    }))
    if (exportData.length === 0) {
      ElMessage.warning('暂无数据可导出')
      return
    }
    const XLSX = await import('xlsx')
    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '异常登记记录')
    const now = new Date()
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    XLSX.writeFile(wb, `异常登记记录_${dateStr}.xlsx`)
    ElMessage.success(`已导出 ${exportData.length} 条记录`)
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '导出失败')
  } finally {
    exportLoading.value = false
  }
}

const goBack = () => {
  router.back()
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

.back-button {
  height: 36px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: #409eff;
  cursor: pointer;
  font-size: 15px;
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
