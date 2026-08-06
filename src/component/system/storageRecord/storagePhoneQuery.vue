<template>
  <div class="mobile-container">
    <div class="header">
      <h1 class="title">库位登记查询</h1>
      <div class="header-right">
        <el-button type="text" class="jump-btn" @click="goToStorageSet">去登记</el-button>
        <el-button type="text" class="jump-btn" @click="goToStorageMove">去移库</el-button>
      </div>
    </div>

    <div class="form-card">
      <div class="input-group">
        <label>来源单</label>
        <el-input
          v-model="inputData.orderNo"
          placeholder="请输入来源单号"
          clearable
          @keyup.enter="getList"
        ></el-input>
      </div>

      <div class="input-group">
        <label>拣货单</label>
        <div class="scan-input-row">
          <el-input
            v-model="inputData.pickingNo"
            placeholder="请输入拣货单号"
            clearable
            @keyup.enter="getList"
          ></el-input>
          <el-button
            type="success"
            class="scan-btn"
            @click="openScanner"
            :loading="isScanning"
          >
            扫码
          </el-button>
        </div>
      </div>

      <div class="footer-actions">
        <div class="btn-group">
          <el-button
            type="primary"
            @click="getList"
            :loading="loading"
            class="query-btn"
          >
            查询
          </el-button>
          <el-button
            @click="resetForm"
            class="reset-btn"
          >
            重置
          </el-button>
        </div>
      </div>
    </div>

    <div v-if="tableData.length > 0" class="table-card">
      <div class="table-header">
        <span class="table-title">查询结果（红色为尾板）</span>
      </div>
      <div class="table-wrapper">
        <el-table
          :data="tableData"
          border
          :max-height="tableMaxHeight"
          :row-class-name="getRowClassName"
        >
          <el-table-column
            type="index"
            label="#"
            width="50"
          />
          <el-table-column
            show-overflow-tooltip
            label="工作"
            prop="workNo"
            width="60"
          />
         <el-table-column
            show-overflow-tooltip
            label="库位"
            prop="storage"
            width="100"
          />
          <el-table-column
            show-overflow-tooltip
            label="环节"
            prop="link"
            width="60"
          />
          <el-table-column
            show-overflow-tooltip
            label="板数"
            prop="palletCount"
            width="55"
          />
          <el-table-column
            show-overflow-tooltip
            label="箱数"
            prop="boxCount"
            width="55"
          />
          <el-table-column
            label="图片"
            width="90"
            align="center"
          >
            <template #default="{ row }">
              <button
                v-if="getImages(row).length"
                class="image-btn"
                type="button"
                @click="openPreview(row, 0)"
              >
                <span>{{ getImages(row).length }}张</span>
              </button>
              <span v-else class="no-image">无</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
      
    </div>

    <div v-if="tableData.length === 0 && !loading" class="empty-state">
      <i class="el-icon-document"></i>
      <p>暂无查询数据</p>
      <p class="empty-tip">请输入查询条件后点击查询</p>
    </div>

    <div v-if="scannerVisible" class="scanner-modal">
      <div class="scanner-header">
        <span>扫描条形码</span>
        <button type="button" class="scanner-close" @click="closeScanner">×</button>
      </div>
      <div class="scanner-body">
        <div id="storage-query-barcode-reader" class="scanner-reader"></div>
        <p class="scanner-tip">请将条形码放入扫描框内</p>
      </div>
    </div>

    <el-image-viewer
      v-if="previewVisible"
      :url-list="previewUrls"
      :initial-index="previewIndex"
      @close="previewVisible = false"
      class="mobile-image-viewer"
    />
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import request from '@/js/request.js'
import axios from 'axios'

const router = useRouter()

const inputData = ref({
  orderNo: '',
  pickingNo: ''
})

const tableData = ref([])
const pageNum = ref(1)
const pageSize = ref(50)
const total = ref(0)
const loading = ref(false)

const scannerVisible = ref(false)
const isScanning = ref(false)
let scanner = null

const previewVisible = ref(false)
const previewUrls = ref([])
const previewIndex = ref(0)

const getImages = (row) => {
  return (row.imagePath || '')
    .split(';')
    .map((url) => url.trim())
    .filter(Boolean)
}

const getRowClassName = ({ row }) => {
  return row.isComplete == 1 ? 'is-tail-box' : ''
}

const openPreview = (row, index) => {
  previewUrls.value = getImages(row)
  previewIndex.value = index
  previewVisible.value = true
}

const tableMaxHeight = computed(() => {
  return window.innerHeight - 420 + 'px'
})

const stopScanner = async () => {
  if (!scanner) return

  try {
    if (isScanning.value) {
      await scanner.stop()
    }
    scanner.clear()
  } catch (error) {
    console.warn('停止扫码失败:', error)
  } finally {
    scanner = null
    isScanning.value = false
  }
}

const closeScanner = async () => {
  await stopScanner()
  scannerVisible.value = false
}

const openScanner = async () => {
  scannerVisible.value = true
  await nextTick()

  try {
    await stopScanner()
    scanner = new Html5Qrcode('storage-query-barcode-reader', {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.CODE_93,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.ITF,
        Html5QrcodeSupportedFormats.QR_CODE
      ]
    })

    const scanConfig = {
      fps: 12,
      qrbox: (viewfinderWidth, viewfinderHeight) => {
        const width = Math.floor(viewfinderWidth * 0.86)
        const height = Math.min(Math.floor(viewfinderHeight * 0.28), 180)
        return { width, height }
      },
      aspectRatio: 1.777778
    }

    try {
      await scanner.start({ facingMode: { exact: 'environment' } }, scanConfig, onScanSuccess)
    } catch (error) {
      await scanner.start({ facingMode: 'environment' }, scanConfig, onScanSuccess)
    }

    isScanning.value = true
  } catch (error) {
    scannerVisible.value = false
    isScanning.value = false
    ElMessage.error(error?.message || '无法打开摄像头，请检查浏览器权限')
  }
}

const onScanSuccess = async (decodedText) => {
  if (!decodedText) return

  inputData.value.pickingNo = decodedText
  await closeScanner()
}

const getList = () => {
  loading.value = true
  pageNum.value = 1

  const params = {
    ...inputData.value,
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }

  axios.post('/api/storageRecord/storageRecordList', params)
    .then(res => {
      tableData.value = res.data?.data || res.data?.list || []
      loading.value = false
    })
    .catch(error => {
      console.error('查询失败:', error)
      ElMessage.error(error.response?.data?.message || '查询失败')
      loading.value = false
    })
}

const resetForm = () => {
  inputData.value.sourceNo = ''
  inputData.value.pickingNo = ''
  pageNum.value = 1
  tableData.value = []
  total.value = 0
}

const handlePageChange = (page) => {
  pageNum.value = page
  getList()
}

const goToStorageSet = () => {
  router.replace('/storageSet')
}

const goToStorageMove = () => {
  router.replace('/storageMove')
}

onBeforeUnmount(() => {
  stopScanner()
})
</script>

<style scoped>
.mobile-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #e8f4ff 0%, #d6e9ff 100%);
  padding: 15px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  box-sizing: border-box;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 0;
}

.header .title {
  font-size: 18px;
  font-weight: 600;
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.jump-btn {
  font-size: 14px;
  color: #409eff;
  padding: 0;
  font-weight: 500;
}

.jump-btn:hover {
  color: #2d7bff;
}

.form-card {
  background: linear-gradient(135deg, #ffffff 0%, #fafcff 100%);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.15);
  border: 1px solid rgba(64, 158, 255, 0.1);
  margin-bottom: 15px;
}

.input-group {
  margin-bottom: 20px;
}

.input-group label {
  display: block;
  font-size: 14px;
  color: #5a8ab5;
  margin-bottom: 8px;
  font-weight: 500;
}

.scan-input-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.scan-input-row .el-input {
  flex: 1;
}

.scan-btn {
  flex: 0 0 78px;
  height: 40px;
  border: none;
  border-radius: 10px;
}

.footer-actions {
  margin-top: 20px;
}

.btn-group {
  display: flex;
  gap: 12px;
}

.query-btn {
  flex: 1;
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 24px;
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
  border: none;
  color: #fff;
}

.query-btn:hover, .query-btn:focus {
  background: linear-gradient(135deg, #2d7bff 0%, #409eff 100%);
}

.reset-btn {
  flex: 0 0 100px;
  height: 48px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 24px;
  background: #f5f7fa;
  border: 1px solid #d9d9d9;
  color: #606266;
}

.reset-btn:hover, .reset-btn:focus {
  background: #e4e7ed;
}

.table-card {
  width: 80vw;
  background: linear-gradient(135deg, #ffffff 0%, #fafcff 100%);
  border-radius: 16px;
  padding: 15px;
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.15);
  border: 1px solid rgba(64, 158, 255, 0.1);
}

.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
}

.table-title {
  font-size: 16px;
  font-weight: 600;
  color: #3a6ea5;
}

.table-count {
  font-size: 13px;
  color: #909399;
}

.table-wrapper {
  overflow-x: auto;
}

.table-wrapper .el-table {
  min-width: 100%;
  font-size: 13px;
}

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 15px;
}

.pagination {
  margin-top: 0;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background: linear-gradient(135deg, #ffffff 0%, #fafcff 100%);
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.15);
  border: 1px solid rgba(64, 158, 255, 0.1);
}

.empty-state i {
  font-size: 64px;
  color: #c0c4cc;
  margin-bottom: 15px;
}

.empty-state p {
  font-size: 16px;
  color: #909399;
  margin: 0 0 8px 0;
}

.empty-state .empty-tip {
  font-size: 13px;
  color: #c0c4cc;
  margin: 0;
}

.scanner-modal {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  flex-direction: column;
  background: #050505;
}

.scanner-header {
  height: 56px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #fff;
  font-size: 17px;
  font-weight: 600;
  background: rgba(0, 0, 0, 0.82);
}

.scanner-close {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  color: #fff;
  font-size: 26px;
  line-height: 32px;
  background: rgba(255, 255, 255, 0.18);
}

.scanner-body {
  flex: 1;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.scanner-reader {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.scanner-reader :deep(video) {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover;
}

.scanner-reader :deep(button),
.scanner-reader :deep(img) {
  display: none !important;
}

.scanner-tip {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 56px;
  z-index: 1;
  margin: 0;
  color: #fff;
  text-align: center;
  font-size: 14px;
}

:deep(.el-table th.el-table__cell) {
  background-color: #f8fafc !important;
  color: #475569;
  font-weight: 600;
  font-size: 13px;
}

:deep(.el-table__body-wrapper::-webkit-scrollbar) {
  width: 6px;
  height: 6px;
}

:deep(.el-table__body-wrapper::-webkit-scrollbar-thumb) {
  background-color: #e2e8f0;
  border-radius: 10px;
}

:deep(.el-table .is-tail-box td) {
  background-color: #fef0f0 !important;
  color: #f56c6c !important;
}

.image-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 12px;
  min-width: 56px;
  height: 32px;
  border: 1px solid #409eff;
  border-radius: 8px;
  background: #ecf5ff;
  color: #409eff;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
}

.image-btn:active {
  background: #409eff;
  color: #fff;
}

.no-image {
  font-size: 12px;
  color: #c0c4cc;
}

.mobile-image-viewer {
  z-index: 4000;
}

:deep(.mobile-image-viewer .el-image-viewer__wrapper) {
  position: fixed;
  inset: 0;
  z-index: 4001;
  background: rgba(0, 0, 0, 0.92);
}

:deep(.mobile-image-viewer .el-image-viewer__canvas) {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
  width: 100vw;
}

:deep(.mobile-image-viewer .el-image-viewer__canvas img) {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

:deep(.mobile-image-viewer .el-image-viewer__close) {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 4002;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.mobile-image-viewer .el-image-viewer__close:hover) {
  background: rgba(255, 255, 255, 0.3);
}

:deep(.mobile-image-viewer .el-image-viewer__switch) {
  font-size: 14px;
  background: rgba(255, 255, 255, 0.15);
  padding: 6px 12px;
  border-radius: 20px;
}
</style>