<template>
  <div class="page">
    <div class="topbar">
      <h1>QA不良爬取</h1>
      <div class="topbar-right">
        <el-button type="primary" :loading="loginLoading" @click="login">
          <el-icon><Key /></el-icon>
          登录获取Token
        </el-button>
        <el-button type="success" :loading="exportLoading" @click="exportExcel">
          <el-icon><Download /></el-icon>
          导出Excel
        </el-button>
      </div>
    </div>

    <section class="card">
      <div class="card-header">
        <span class="title">导入批次号</span>
      </div>
      <div class="card-body">
        <div class="upload-area">
          <input
            ref="fileInput"
            type="file"
            accept=".xlsx,.xls"
            class="file-input"
            @change="handleFileChange"
          />
          <div class="upload-content" @click="triggerFileInput">
            <el-icon class="upload-icon" :size="48"><Upload /></el-icon>
            <p>点击或拖拽上传Excel文件</p>
            <p class="hint">仅支持.xlsx或.xls格式，Excel只有一列批次号</p>
          </div>
        </div>
        <div v-if="batchNumbers.length > 0" class="batch-info">
          <span>已导入 <strong>{{ batchNumbers.length }}</strong> 个批次号</span>
          <el-button type="text" @click="clearBatchNumbers">清空</el-button>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <span class="title">爬取数据</span>
        <span class="progress-text" v-if="crawlProgress.total > 0">
          进度: {{ crawlProgress.current }}/{{ crawlProgress.total }}
        </span>
      </div>
      <div class="card-body">
        <div class="action-row">
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="date-picker"
          />
          <el-button type="primary" :loading="crawlLoading" :disabled="!token || batchNumbers.length === 0" @click="startCrawl">
            <el-icon><Search /></el-icon>
            开始爬取
          </el-button>
          <el-button :disabled="crawlLoading || crawlData.length === 0" @click="clearCrawlData">
            <el-icon><Delete /></el-icon>
            清空数据
          </el-button>
        </div>

        <el-table
          v-loading="crawlLoading"
          :data="crawlData"
          height="450px"
          border
          stripe
          empty-text="暂无爬取数据"
        >
          <el-table-column type="index" label="#" width="56" align="center" />
          <el-table-column prop="enterNo" label="批次号" min-width="160" show-overflow-tooltip />
          <el-table-column prop="skuCode" label="SKU" min-width="160" show-overflow-tooltip />
          <el-table-column prop="spuName" label="款式" min-width="200" show-overflow-tooltip />
          <el-table-column prop="color" label="颜色" width="100" align="center" />
          <el-table-column prop="size" label="尺码" width="80" align="center" />
          <el-table-column prop="quantity" label="数量" width="80" align="center" />
          <el-table-column prop="listingQuantity" label="已上架数量" width="100" align="center" />
        </el-table>
      </div>
    </section>

    <el-dialog v-model="dialogVisible" title="爬取日志" width="800px">
      <div class="log-content">
        <pre>{{ crawlLog }}</pre>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Key, Download, Upload, Search, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import * as XLSX from 'xlsx'

const loginLoading = ref(false)
const crawlLoading = ref(false)
const exportLoading = ref(false)
const token = ref('')
const batchNumbers = ref([])
const crawlData = ref([])
const crawlLog = ref('')
const dialogVisible = ref(false)
const fileInput = ref(null)

const crawlProgress = ref({
  current: 0,
  total: 0
})

const dateRange = ref(['2026-06-01 00:00:00', '2026-06-30 23:59:59'])

const triggerFileInput = () => {
  fileInput.value?.click()
}

const handleFileChange = (event) => {
  const file = event.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result)
      const workbook = XLSX.read(data, { type: 'array' })
      const worksheet = workbook.Sheets[workbook.SheetNames[0]]
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })

      const numbers = []
      jsonData.forEach((row, index) => {
        if (index === 0) return
        if (row.length > 0 && row[0]) {
          const val = String(row[0]).trim()
          if (val) {
            numbers.push(val)
          }
        }
      })

      if (numbers.length === 0) {
        ElMessage.warning('Excel中没有找到批次号数据')
        return
      }

      batchNumbers.value = numbers
      ElMessage.success(`成功导入 ${numbers.length} 个批次号`)
    } catch (error) {
      ElMessage.error('解析Excel文件失败')
    }
  }
  reader.readAsArrayBuffer(file)
}

const clearBatchNumbers = () => {
  batchNumbers.value = []
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const login = async () => {
  loginLoading.value = true
  try {
    const res = await axios.post('/api/storageRecord/getValidToken')
    if (res.data && res.data.data) {
      token.value = res.data.data
      localStorage.setItem('wmsToken', token.value)
      ElMessage.success('获取Token成功')
    } else {
      ElMessage.error('获取Token失败')
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '获取Token失败')
  } finally {
    loginLoading.value = false
  }
}

const addLog = (msg) => {
  const time = new Date().toLocaleTimeString()
  crawlLog.value += `[${time}] ${msg}\n`
}

const startCrawl = async () => {
  if (!token.value) {
    ElMessage.warning('请先登录获取Token')
    return
  }
  if (batchNumbers.value.length === 0) {
    ElMessage.warning('请先导入批次号')
    return
  }
  if (!dateRange.value[0] || !dateRange.value[1]) {
    ElMessage.warning('请选择爬取时间范围')
    return
  }

  crawlLoading.value = true
  crawlData.value = []
  crawlLog.value = ''
  crawlProgress.value = { current: 0, total: batchNumbers.value.length }
  dialogVisible.value = true

  addLog('开始爬取数据...')

  for (let i = 0; i < batchNumbers.value.length; i++) {
    const enterNo = batchNumbers.value[i]
    crawlProgress.value.current = i + 1
    addLog(`正在处理批次号: ${enterNo}`)

    try {
      await fetchBoxData(enterNo)
      await delay(500)
    } catch (error) {
      addLog(`批次号 ${enterNo} 处理失败: ${error.message}`)
    }
  }

  crawlLoading.value = false
  addLog(`爬取完成，共获取 ${crawlData.value.length} 条明细数据`)
  ElMessage.success(`爬取完成，共获取 ${crawlData.value.length} 条明细数据`)
}

const fetchBoxData = async (enterNo) => {
  const wmsAxios = axios.create({
    baseURL: 'https://wms.lasenyun.com',
    timeout: 10000,
    headers: {
      'Authorization': 'Bearer ' + token.value
    }
  })

  const startDate = dateRange.value[0] || '2026-06-01 00:00:00'
  const endDate = dateRange.value[1] || '2026-06-30 23:59:59'

  const boxRes = await wmsAxios.get('/admin-api/warehouse/wms-box/page', {
    params: {
      pageNo: 1,
      pageSize: 100,
      boxCode: 'B',
      enterNo: enterNo,
      followNo: '',
      flBoxCode: '',
      'createTime[0]': startDate,
      'createTime[1]': endDate,
      sortField: '',
      sortOrder: ''
    }
  })

  const boxList = boxRes.data?.data?.list || []
  addLog(`批次号 ${enterNo} 找到 ${boxList.length} 个箱子`)

  for (const box of boxList) {
    const boxId = box.boxId
    if (!boxId) continue

    try {
      const detailRes = await wmsAxios.get('/admin-api/warehouse/wms-box-detail/getWmsBoxDetail', {
        params: { boxId: boxId }
      })

      const detailList = detailRes.data?.data || []
      for (const detail of detailList) {
        crawlData.value.push({
          enterNo: enterNo,
          skuCode: detail.skuCode || '',
          spuName: detail.spuName || '',
          color: detail.color || '',
          size: detail.size || '',
          quantity: detail.quantity || 0,
          listingQuantity: detail.listingQuantity || 0
        })
      }
    } catch (error) {
      addLog(`获取箱明细失败，boxId: ${boxId}`)
    }
  }
}

const delay = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms))
}

const clearCrawlData = () => {
  crawlData.value = []
  crawlLog.value = ''
  crawlProgress.value = { current: 0, total: 0 }
  dateRange.value = ['2026-06-01 00:00:00', '2026-06-30 23:59:59']
}

const exportExcel = () => {
  if (crawlData.value.length === 0) {
    ElMessage.warning('暂无数据可导出')
    return
  }

  exportLoading.value = true
  try {
    const exportData = crawlData.value.map(item => ({
      '批次号': item.enterNo || '',
      'sku': item.skuCode || '',
      '款式': item.spuName || '',
      '颜色': item.color || '',
      '尺码': item.size || '',
      '数量': item.quantity || 0,
      '已上架数量': item.listingQuantity || 0
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_append_sheet(wb, ws, 'QA不良爬取数据')
    XLSX.writeFile(wb, 'QA不良爬取数据.xlsx')
    ElMessage.success(`已导出 ${exportData.length} 条记录`)
  } catch (error) {
    ElMessage.error('导出失败')
  } finally {
    exportLoading.value = false
  }
}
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

.topbar-right {
  display: flex;
  gap: 10px;
}

.card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  margin-bottom: 14px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
  background-color: #fafafa;
}

.card-header .title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  border-left: 4px solid #409eff;
  padding-left: 10px;
}

.progress-text {
  font-size: 14px;
  color: #409eff;
  font-weight: 500;
}

.card-body {
  padding: 16px;
}

.upload-area {
  position: relative;
  border: 2px dashed #d9d9d9;
  border-radius: 8px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
}

.upload-area:hover {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.file-input {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.upload-icon {
  color: #409eff;
}

.upload-content p {
  margin: 0;
  font-size: 16px;
  color: #606266;
}

.upload-content .hint {
  font-size: 12px;
  color: #909399;
}

.batch-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding: 12px;
  background-color: #f5f7fa;
  border-radius: 6px;
  font-size: 14px;
  color: #606266;
}

.action-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.date-picker {
  width: 420px;
}

.log-content {
  max-height: 400px;
  overflow-y: auto;
  background-color: #f5f5f5;
  padding: 12px;
  border-radius: 4px;
}

.log-content pre {
  margin: 0;
  font-size: 13px;
  color: #333;
  white-space: pre-wrap;
}
</style>