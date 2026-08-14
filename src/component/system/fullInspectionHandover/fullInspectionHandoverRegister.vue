<template>
  <div class="register-page">
    <!-- 头部 -->
    <div class="page-header">
      <h2 class="page-title">全检交接登记</h2>
      <div class="nav-to-btn" @click="goToStaff">作业页面</div>
    </div>

    <!-- 环节选择 -->
    <div class="stage-section">
      <div class="stage-label">选择环节</div>
      <div class="stage-tabs">
        <div
          v-for="stage in stages"
          :key="stage.value"
          :class="['stage-tab', {
            active: currentStage === stage.value,
            disabled: stage.disabled
          }]"
          @click="!stage.disabled && selectStage(stage.value)"
        >
          <div class="stage-icon">{{ stage.icon }}</div>
          <div class="stage-name">{{ stage.label }}</div>
          <div class="stage-hint" v-if="stage.disabled">{{ stage.hint }}</div>
        </div>
      </div>
    </div>

    <!-- 交接单号输入 -->
    <div class="input-section">
      <div class="input-label">交接单号</div>
      <div class="scan-input-with-button">
      <el-input
        v-model="handoverNo"
        placeholder="请输入或扫描交接单号"
        size="large"
        clearable
        @change="onHandoverNoChange"
      />
      <el-button type="success" size="large" @click="scannerVisible = true">扫一扫</el-button>
      </div>
      <div class="handover-check" v-if="handoverChecked && handoverValid">
        <span class="check-ok">✓ 交接单有效</span>
      </div>
      <div class="handover-check" v-if="handoverChecked && !handoverValid">
        <span class="check-fail">✗ 未找到该交接单</span>
      </div>
    </div>

    <!-- 全检前 / 全检后 表单 -->
    <div class="form-section" v-if="currentStage !== 'taken_away'">
      <div class="form-item">
        <div class="form-label">位置</div>
        <el-input
          v-model="location"
          placeholder="请输入位置信息"
          size="large"
          clearable
        />
      </div>

      <div class="form-item">
        <div class="form-label">照片</div>
        <div class="upload-area" @click="takePhoto">
          <div class="upload-placeholder" v-if="previewImages.length === 0">
            <span class="upload-text">点击拍照/上传照片</span>
          </div>
          <div class="preview-grid" v-else>
            <div class="preview-item" v-for="(img, idx) in previewImages" :key="idx">
              <img :src="img" alt="照片" />
              <div class="remove-btn" @click.stop="removeImage(idx)">✕</div>
              <span class="img-index">{{ idx + 1 }}</span>
            </div>
            <div class="preview-item add-more" @click.stop="takePhoto">
              <span class="add-icon">+</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 已取走 - 提示 -->
    <div class="taken-away-notice" v-else>
      <div class="notice-text">确认已取走，点击下方按钮直接完成</div>
    </div>

    <!-- 登记记录 -->
    <div class="history-section" v-if="registerHistory.length > 0">
      <div class="history-title">历史登记记录</div>
      <div class="history-list">
        <div class="history-item" v-for="(record, idx) in registerHistory" :key="idx">
          <div class="history-stage">
            <el-tag v-if="record.stage === 'before_repair'" type="warning" size="small">全检前</el-tag>
            <el-tag v-else-if="record.stage === 'after_repair'" type="primary" size="small">全检后</el-tag>
            <el-tag v-else type="success" size="small">已取走</el-tag>
          </div>
          <div class="history-info">
            <span v-if="record.location">位置: {{ record.location }}</span>
            <span>{{ record.register_time }}</span>
            <span v-if="record.operator">操作人: {{ record.operator }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 提交按钮 -->
    <div class="submit-section">
      <el-button
        type="primary"
        size="large"
        class="submit-btn"
        :loading="submitting"
        :disabled="!canSubmit"
        @click="submitRegister"
      >
        {{ submitBtnText }}
      </el-button>
    </div>
    <BarcodeScanner v-model="scannerVisible" @scan="onBarcodeScan" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'
import BarcodeScanner from '@/component/common/BarcodeScanner.vue'
import { uploadFileToCOS } from '@/utils/cos'
import getDate from '@/js/getDate'

const router = useRouter()
const route = useRoute()

const stages = ref([
  { value: 'before_repair', label: '全检前',  disabled: false, hint: '' },
  { value: 'after_repair', label: '全检后',  disabled: false, hint: '' },
  { value: 'taken_away', label: '已取走',  disabled: false, hint: '' }
])

const currentStage = ref('before_repair')
const handoverNo = ref('')
const scannerVisible = ref(false)
const onBarcodeScan = value => { handoverNo.value = value; onHandoverNoChange() }
const location = ref('')
const previewImages = ref([])
const imageFiles = ref([])
const submitting = ref(false)

const handoverChecked = ref(false)
const handoverValid = ref(false)
const registerHistory = ref([])

// 环节状态
const stageStatus = ref({
  beforeRepair: false,
  repairCompleted: false,
  afterRepair: false,
  takenAway: false
})

// 根据后端返回的阶段状态更新可用性
const updateStageAvailability = () => {
  const ss = stageStatus.value
  // 全检前：已被登记则禁用
  stages.value[0].disabled = ss.beforeRepair
  stages.value[0].hint = ss.beforeRepair ? '已登记' : ''

  // 全检后：需要全检完成，或已被登记则禁用
  stages.value[1].disabled = !ss.repairCompleted || ss.afterRepair
  if (ss.afterRepair) {
    stages.value[1].hint = '已登记'
  } else if (!ss.repairCompleted) {
    stages.value[1].hint = '需全检完成'
  } else {
    stages.value[1].hint = ''
  }

  // 已取走：需要全检后已登记，或已被取走则禁用
  stages.value[2].disabled = !ss.afterRepair || ss.takenAway
  if (ss.takenAway) {
    stages.value[2].hint = '已完成'
  } else if (!ss.afterRepair) {
    stages.value[2].hint = '需全检后登记'
  } else {
    stages.value[2].hint = ''
  }

  // 如果当前选中的环节被禁用了，自动切到第一个可用环节
  const currentStageObj = stages.value.find(s => s.value === currentStage.value)
  if (currentStageObj && currentStageObj.disabled) {
    const firstAvailable = stages.value.find(s => !s.disabled)
    if (firstAvailable) {
      currentStage.value = firstAvailable.value
    }
  }
}

const submitBtnText = computed(() => {
  if (currentStage.value === 'taken_away') return '确认已取走'
  return '提交登记'
})

const canSubmit = computed(() => {
  if (!handoverNo.value.trim()) return false
  if (!handoverValid.value) return false
  if (currentStage.value === 'taken_away') return true
  // 全检前/全检后 需要位置和照片
  return location.value.trim() && previewImages.value.length > 0
})

const selectStage = (stage) => {
  currentStage.value = stage
  if (stage === 'taken_away') {
    location.value = ''
    previewImages.value = []
    imageFiles.value = []
  }
}

const goToStaff = () => {
  const no = handoverNo.value.trim()
  if (no && handoverValid.value) {
    router.push({ path: '/fullInspectionHandover/staff', query: { handoverNo: no } })
  } else {
    router.push('/fullInspectionHandover/staff')
  }
}

const onHandoverNoChange = () => {
  handoverChecked.value = false
  handoverValid.value = false
  registerHistory.value = []

  const no = handoverNo.value.trim()
  if (!no) return

  // 校验交接单是否存在
  axios.post('/api/fullInspectionHandover/staff/scanHandover', {
    handoverNo: no
  }).then(res => {
    handoverChecked.value = true
    if (res.data.code === 200) {
      handoverValid.value = true
      // 注入环节状态
      const ss = res.data.data.stageStatus
      if (ss) {
        stageStatus.value = {
          beforeRepair: ss.beforeRepair || false,
          repairCompleted: ss.repairCompleted || false,
          afterRepair: ss.afterRepair || false,
          takenAway: ss.takenAway || false
        }
      }
      updateStageAvailability()
      // 查询历史登记记录
      loadRegisterHistory(no)
    }
  }).catch(() => {
    handoverChecked.value = true
    handoverValid.value = false
  })
}

const loadRegisterHistory = (no) => {
  axios.post('/api/fullInspectionHandover/register/list', {
    handoverNo: no
  }).then(res => {
    if (res.data.code === 200) {
      registerHistory.value = res.data.data || []
    }
  }).catch(() => {})
}

// ==================== 照片上传（同 pdaPickingDetail.vue） ====================

const selectImages = (options) => {
  const { useCamera, multiple, onFilesSelected } = options
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  if (useCamera) {
    input.capture = 'environment'
  }
  if (multiple) {
    input.multiple = true
  }
  input.onchange = (e) => {
    const files = Array.from(e.target.files || [])
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (event) => {
        onFilesSelected(file, event.target.result)
      }
      reader.readAsDataURL(file)
    });
    // 清理 input 以便可以重复选择同一文件
    input.value = ''
  }
  input.click()
}

const takePhoto = () => {
  ElMessageBox.confirm('请选择图片来源', '提示', {
    confirmButtonText: '拍照',
    cancelButtonText: '从相册选择',
    type: 'info',
    distinguishCancelAndClose: true
  })
  .then(() => {
    selectImages({
      useCamera: true,
      multiple: false,
      onFilesSelected: (file, base64) => {
        if (file) imageFiles.value.push(file)
        if (base64) previewImages.value.push(base64)
      }
    })
  })
  .catch(action => {
    if (action === 'cancel') {
      selectImages({
        useCamera: false,
        multiple: true,
        onFilesSelected: (file, base64) => {
          if (file) imageFiles.value.push(file)
          if (base64) previewImages.value.push(base64)
        }
      })
    }
  })
}

const removeImage = (index) => {
  previewImages.value.splice(index, 1)
  imageFiles.value.splice(index, 1)
}

// ==================== 提交 ====================

const submitRegister = async () => {
  if (submitting.value) return
  submitting.value = true

  const no = handoverNo.value.trim()
  const time = getDate()
  const operator = localStorage.getItem('nickname') || '未知操作员'

  try {
    let photoUrls = ''

    if (currentStage.value !== 'taken_away' && imageFiles.value.length > 0) {
      ElMessage.info('正在上传照片...')
      const bucket = 'photo-1331824112'
      const region = 'ap-guangzhou'
      const options = {
        folder: 'fullInspectionHandover',
        useDateFolder: true,
        projectCode: no
      }
      const urls = await Promise.all(
        imageFiles.value.map(file => uploadFileToCOS(file, bucket, region, options))
      )
      photoUrls = urls.join(';')
    }

    const res = await axios.post('/api/fullInspectionHandover/register/add', {
      handoverNo: no,
      stage: currentStage.value,
      location: currentStage.value !== 'taken_away' ? location.value.trim() : '',
      photos: photoUrls,
      registerTime: time,
      operator: operator,
      createTime: time
    })

    if (res.data.code === 200) {
      ElMessage.success('登记成功')

      // 重置表单
      previewImages.value = []
      imageFiles.value = []
      location.value = ''

      // 刷新环节状态和可用性
      onHandoverNoChange()
    } else {
      ElMessage.error(res.data.message || '登记失败')
    }
  } catch (err) {
    if (err.response) {
      ElMessage.error(err.response.data.message || '服务器错误')
    } else {
      ElMessage.error(err.message || '网络错误')
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  const queryNo = route.query.handoverNo
  if (queryNo) {
    handoverNo.value = queryNo
    onHandoverNoChange()
  }
})
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  background-color: #f0f2f5;
  padding: 0 4px 100px;
  width: 95vw;
  min-width: 95vw;
  margin: 0 auto;
  box-sizing: border-box;
}

.register-page * {
  box-sizing: border-box;
}

.page-header {
  background: #fff;
  padding: 14px 16px;
  border-bottom: 1px solid #e4e7ed;
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
}

.page-title {
  margin: 0;
  font-size: 17px;
  color: #303133;
  flex: 1;
  text-align: center;
}

.nav-to-btn {
  font-size: 13px;
  color: #409eff;
  cursor: pointer;
  white-space: nowrap;
  padding: 4px 12px;
  border: 1px solid #409eff;
  border-radius: 4px;
  position: absolute;
  right: 16px;
}

/* 环节选择 */
.stage-section {
  background: #fff;
  margin: 8px 0;
  padding: 14px 16px;
  border-radius: 8px;
  width: 100%;
}

.stage-label {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}

.stage-tabs {
  display: flex;
  gap: 10px;
}

.stage-tab {
  flex: 1;
  padding: 14px 8px;
  border-radius: 8px;
  background: #f5f7fa;
  text-align: center;
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.2s;
}

.stage-tab.active {
  background: #ecf5ff;
  border-color: #409eff;
}

.stage-icon {
  font-size: 28px;
  margin-bottom: 4px;
}

.stage-name {
  font-size: 13px;
  color: #606266;
  font-weight: 500;
}

.stage-tab.active .stage-name {
  color: #409eff;
  font-weight: 600;
}

.stage-tab.disabled {
  opacity: 0.45;
  cursor: not-allowed;
  background: #f5f5f5;
}

.stage-hint {
  font-size: 10px;
  color: #f56c6c;
  margin-top: 2px;
  white-space: nowrap;
}

/* 输入区域 */
.input-section {
  background: #fff;
  margin: 0 0 8px;
  padding: 14px 16px;
  border-radius: 8px;
  width: 100%;
}

.input-label {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.scan-input-with-button {
  display: flex;
  align-items: center;
  gap: 10px;
}

.scan-input-with-button .el-input {
  flex: 1;
}

.handover-check {
  margin-top: 8px;
  font-size: 13px;
}

.check-ok {
  color: #67c23a;
}

.check-fail {
  color: #f56c6c;
}

/* 表单 */
.form-section {
  background: #fff;
  margin: 0 0 8px;
  padding: 14px 16px;
  border-radius: 8px;
  width: 100%;
}

.form-item {
  margin-bottom: 16px;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-label {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

/* 上传区域 */
.upload-area {
  cursor: pointer;
  width: 100%;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px;
  border: 2px dashed #c0c4cc;
  border-radius: 8px;
  background: #fafafa;
  width: 100%;
}

.upload-icon {
  font-size: 32px;
  margin-bottom: 6px;
}

.upload-text {
  font-size: 14px;
  color: #606266;
}

.preview-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  padding: 8px;
  border: 2px dashed #c0c4cc;
  border-radius: 8px;
  background: #fafafa;
}

.preview-item {
  position: relative;
  width: calc(33.33% - 6px);
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e4e7ed;
}

.preview-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-item.add-more {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 2px dashed #c0c4cc;
}

.add-icon {
  font-size: 28px;
  color: #909399;
}

.remove-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 22px;
  height: 22px;
  background: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

.img-index {
  position: absolute;
  bottom: 4px;
  left: 4px;
  padding: 1px 6px;
  background: rgba(0,0,0,0.5);
  color: #fff;
  font-size: 11px;
  border-radius: 3px;
}

/* 已取走提示 */
.taken-away-notice {
  background: #fff;
  margin: 0 0 8px;
  padding: 30px 16px;
  border-radius: 8px;
  text-align: center;
  width: 100%;
}

.notice-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.notice-text {
  font-size: 15px;
  color: #606266;
}

/* 历史记录 */
.history-section {
  background: #fff;
  margin: 0 0 8px;
  padding: 14px 16px;
  border-radius: 8px;
  width: 100%;
}

.history-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 10px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  background: #fafafa;
  border-radius: 6px;
}

.history-stage {
  flex-shrink: 0;
}

.history-info {
  display: flex;
  flex-direction: column;
  font-size: 12px;
  color: #909399;
  gap: 2px;
}

/* 提交按钮 */
.submit-section {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid #e4e7ed;
  z-index: 10;
  width: 95%;
  max-width: 95vw;
  margin: 0 auto;
}

.submit-btn {
  width: 100%;
  height: 46px;
  font-size: 16px;
}
</style>
