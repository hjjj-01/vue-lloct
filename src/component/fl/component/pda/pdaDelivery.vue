<template>
  <div class="pda-container">
    <div class="fixed-header">
      <div class="title-bar">
        <el-button class="back-btn" @click="goBack">返回</el-button>
        <h2>PDA发货</h2>
      </div>

      <div class="input-group">
        <el-input
          ref="deliveryInput"
          v-model="formData.deliveryNo"
          placeholder="扫描/输入发货单号"
          clearable
          class="large-input"
          @keyup.enter="checkDeliveryNo"
        ></el-input>
        <el-button 
          type="primary" 
          class="verify-btn" 
          @click="checkDeliveryNo"
          :loading="checkingNo"
        >
          验证
        </el-button>
      </div>

      <div class="upload-area" :class="{ disabled: !checkedDelivery }">
        <div class="upload-header">
          <label>发货照片</label>
          <span class="count">{{ previewList.length }}/9</span>
        </div>
        <div class="photo-grid">
          <div 
            v-for="(preview, index) in previewList" 
            :key="index" 
            class="photo-item"
          >
            <img :src="preview" class="photo-img" />
            <button class="del-btn" @click="removeImage(index)">×</button>
          </div>
          <div 
            v-if="previewList.length < 9" 
            class="upload-btn" 
            @click="handleUploadClick"
          >
            <i class="el-icon-camera"></i>
          </div>
        </div>
        <div v-if="!checkedDelivery" class="disabled-tip">请先验证发货单号</div>
      </div>


      <div v-if="resMessage" class="result-box" :class="resultStatus">
        <i :class="resultIcon"></i>
        <span>{{ resMessage }}</span>
      </div>

      <div class="button-group">
        <el-button 
          type="primary" 
          size="large" 
          @click="submitForm" 
          :loading="loading" 
          class="large-btn"
        >
          确认发货
        </el-button>
      </div>
    </div>

    <input 
      type="file" 
      accept="image/*" 
      multiple
      @change="onCameraReturn" 
      ref="cameraInput"
      style="display: none"
    />
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/js/request.js'
import { ElMessage } from 'element-plus'
import { uploadFileToCOS } from '@/utils/cos'
import getDate from '@/js/getDate.js'

const router = useRouter()

const cameraInput = ref(null)
const deliveryInput = ref(null)
const loading = ref(false)
const checkingNo = ref(false)

const formData = ref({
  deliveryNo: '',
})

const checkedDelivery = ref('')
const deliveryInfo = ref(null)

const fileList = ref([])
const previewList = ref([])

const resMessage = ref('')
const resultStatus = ref('success')

const resultIcon = computed(() => {
  return resultStatus.value === 'success' ? 'el-icon-success' : 'el-icon-error'
})

const goBack = () => {
  router.push('/pda')
}


const handleUploadClick = () => {
  if (!checkedDelivery.value) {
    ElMessage.warning('请先验证发货单号')
    return
  }
  cameraInput.value.click()
}

const onCameraReturn = async (event) => {
  const files = Array.from(event.target.files)
  if (!files || files.length === 0) return
  
  for (const file of files) {
    if (previewList.value.length >= 9) {
      ElMessage.warning('最多只能上传9张图片')
      break
    }
    
    fileList.value.push(file)
    previewList.value.push(URL.createObjectURL(file))
  }
  
  event.target.value = ''
}

const removeImage = (index) => {
  if (previewList.value[index]) {
    URL.revokeObjectURL(previewList.value[index])
    previewList.value.splice(index, 1)
    fileList.value.splice(index, 1)
  }
}

const checkDeliveryNo = async () => {
  const deliveryNo = (formData.value.deliveryNo || '').trim()
  if (!deliveryNo) {
    ElMessage.warning('请输入发货单号')
    checkedDelivery.value = ''
    deliveryInfo.value = null
    return false
  }

  if (deliveryNo === checkedDelivery.value) {
    ElMessage.success('发货单已验证')
    return true
  }

  checkingNo.value = true

  try {
      const res = await request.post('/api/fl/pda/verifyShipOrder', {
        shipCode: deliveryNo
      })
      checkedDelivery.value = deliveryNo
      deliveryInfo.value = res.data.data
      ElMessage.success('发货单校验成功')
  } catch (error) {
    checkedDelivery.value = ''
    deliveryInfo.value = null
    ElMessage.error(error.response?.data?.message || '发货单校验失败')
  } finally {
    checkingNo.value = false
  }
}

const submitForm = async () => {
  if (!formData.value.deliveryNo) {
    return ElMessage.warning('请输入发货单号')
  }

  if (!checkedDelivery.value || checkedDelivery.value !== formData.value.deliveryNo) {
    const valid = await checkDeliveryNo()
    if (!valid) {
      return
    }
  }

  if (fileList.value.length === 0) {
    return ElMessage.warning('请至少拍摄一张照片')
  }

  loading.value = true

  try {
    const bucket = 'photo-1331824112'
    const region = 'ap-guangzhou'

    ElMessage.info('正在上传图片到云端...')
    const options = {
      folder: 'delivery',
      useDateFolder: true,
      projectCode: formData.value.deliveryNo
    }
    
    const imageUrls = []
    for (const file of fileList.value) {
      const url = await uploadFileToCOS(file, bucket, region, options)
      imageUrls.push(url)
    }
    
    const imagePath = imageUrls.join(';')

    const res = await request.post('/api/fl/pda/delivery', {
      shipCode: formData.value.deliveryNo,
      imageUrl: imagePath,
      endTime: getDate()
    })
    
    resMessage.value = res.data.message || '发货成功'
    resultStatus.value = 'success'
    ElMessage.success('发货成功')
    
    formData.value = {
      deliveryNo: '',
    }
    checkedDelivery.value = ''
    deliveryInfo.value = null
    fileList.value = []
    previewList.value = []
    
    nextTick(() => {
      deliveryInput.value?.focus()
    })
    
  } catch (err) {
    console.error('发货失败:', err)
    if (err.code === 'ECONNABORTED') {
      resMessage.value = '上传超时，请检查网络'
    } else if (err.response) {
      resMessage.value = err.response?.data?.message || '服务器错误'
    } else {
      resMessage.value = err.message || '发货失败，请检查网络连接'
    }
    resultStatus.value = 'error'
    ElMessage.error(resMessage.value)
  } finally {
    loading.value = false
  }
}

onBeforeUnmount(() => {
  previewList.value.forEach(preview => {
    URL.revokeObjectURL(preview)
  })
})
</script>

<style scoped>
.pda-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #eaedf0;
  padding: 10px;
  box-sizing: border-box;
}

.fixed-header {
  background: #fff;
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.title-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 15px;
  position: relative;
}

.back-btn {
  position: absolute;
  left: 0;
  padding: 8px 16px;
  font-size: 14px;
}

.title-bar h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

:deep(.large-input) {
  width: 100%;
}

:deep(.large-input .el-input__wrapper) {
  height: 45px;
}

:deep(.large-input .el-input__inner) {
  height: 45px;
  font-size: 15px;
  line-height: 45px;
  padding: 0 15px;
}

.input-group {
  margin-bottom: 15px;
  display: flex;
  gap: 10px;
}

.input-group .large-input {
  flex: 1;
}

:deep(.verify-btn) {
  height: 45px;
  padding: 0 20px;
  font-size: 14px;
  font-weight: 600;
}

.info-card {
  background: #f8fafc;
  border-radius: 8px;
  padding: 12px 15px;
  margin-bottom: 15px;
}

.info-row {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 8px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-item {
  font-size: 14px;
  display: flex;
  align-items: center;
}

.info-item .label {
  color: #64748b;
  margin-right: 4px;
}

.info-item .value {
  color: #303133;
  font-weight: 500;
}

.info-item .value.status-pending {
  color: #e6a23c;
}

.info-item .value.status-processing {
  color: #409eff;
}

.info-item .value.status-completed {
  color: #67c23a;
}

.info-item .value.status-canceled {
  color: #909399;
}

.info-item .value.status-shipped {
  color: #1989fa;
}

.form-item {
  margin-bottom: 15px;
}

.form-label {
  display: block;
  font-size: 14px;
  color: #303133;
  font-weight: 500;
  margin-bottom: 8px;
}

.upload-area {
  margin-bottom: 15px;
}

.upload-area.disabled {
  opacity: 0.6;
  pointer-events: none;
}

.upload-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.upload-header label {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.upload-header .count {
  font-size: 12px;
  color: #007bff;
  font-weight: 500;
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.photo-item {
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  position: relative;
}

.photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.del-btn {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 22px;
  height: 22px;
  background-color: #dc3545;
  border: none;
  border-radius: 50%;
  color: #ffffff;
  font-size: 12px;
  line-height: 20px;
  padding: 0;
}

.upload-btn {
  aspect-ratio: 1;
  border: 2px dashed #dee2e6;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f8f9fa;
}

.upload-btn i {
  font-size: 24px;
  color: #adb5bd;
}

.disabled-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  text-align: center;
}

:deep(.remark-input .el-textarea__inner) {
  font-size: 14px;
  padding: 10px 15px;
}

.result-box {
  margin-bottom: 15px;
  padding: 12px 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.result-box.success {
  background-color: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.result-box.error {
  background-color: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.button-group {
  display: flex;
  gap: 10px;
}

:deep(.large-btn) {
  flex: 1;
  height: 45px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 8px;
}
</style>