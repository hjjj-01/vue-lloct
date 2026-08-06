<template>
  <div class="pda-container">
    <div class="fixed-header">
      <div class="title-bar">
        <el-button class="back-btn" @click="goBack">返回</el-button>
        <h2>入库完成</h2>
      </div>

      <div class="input-group">
        <el-input
          v-model="formData.inStorageCode"
          placeholder="扫描/输入入库单号"
          clearable
          class="large-input"
        ></el-input>
        <el-button 
          type="primary" 
          class="verify-btn" 
          @click="checkInStorageCode"
          :loading="checkingCode"
        >
          验证
        </el-button>
      </div>



      <div class="upload-area" :class="{ disabled: !checkedCode }">
        <div class="upload-header">
          <label>完成照片</label>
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
        <div v-if="!checkedCode" class="disabled-tip">请先验证入库单号</div>
      </div>

      <div class="form-item">
        <el-input 
          v-model="formData.remark" 
          type="textarea" 
          :rows="2"
          placeholder="请输入备注信息"
          class="remark-input"
        ></el-input>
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
          提交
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
import { ref, computed, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/js/request.js'
import { ElMessage } from 'element-plus'
import { uploadFileToCOS } from '@/utils/cos'

const router = useRouter()

const cameraInput = ref(null)
const loading = ref(false)
const checkingCode = ref(false)

const formData = ref({
  inStorageCode: '',
  remark: ''
})

const checkedCode = ref('')

const fileList = ref([])
const previewList = ref([])

const resMessage = ref('')
const resultStatus = ref('success')

const resultIcon = computed(() => {
  return resultStatus.value === 'success' ? 'el-icon-success' : 'el-icon-error'
})

const goBack = () => {
  router.back()
}

const handleUploadClick = () => {
  if (!checkedCode.value) {
    ElMessage.warning('请先验证入库单号')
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

const checkInStorageCode = async () => {
  const code = (formData.value.inStorageCode || '').trim()
  if (!code) {
    ElMessage.warning('请输入入库单号')
    checkedCode.value = ''
    return false
  }

  if (code === checkedCode.value) {
    ElMessage.success('入库单已验证')
    return true
  }

  checkingCode.value = true

  try {
    const res = await request.post('/api/fl/getStorageOrderList', { inStorageCode: code })
    const total = res.data?.data?.total || 0
    if (total <= 0) {
      checkedCode.value = ''
      ElMessage.warning('未查询到入库单信息，请确认入库单号')
      return false
    }

    checkedCode.value = code
    ElMessage.success('入库单校验成功')
    return true
  } catch (error) {
    checkedCode.value = ''
    ElMessage.error(error.response?.data?.message || '入库单校验失败')
    return false
  } finally {
    checkingCode.value = false
  }
}

const submitForm = async () => {
  if (!formData.value.inStorageCode) {
    return ElMessage.warning('请输入入库单号')
  }

  if (!checkedCode.value || checkedCode.value !== formData.value.inStorageCode) {
    const valid = await checkInStorageCode()
    if (!valid) {
      return ElMessage.warning('请先校验入库单号')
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
      folder: 'storageComplete',
      useDateFolder: true,
      projectCode: formData.value.inStorageCode
    }
    
    const imageUrls = []
    for (const file of fileList.value) {
      const url = await uploadFileToCOS(file, bucket, region, options)
      imageUrls.push(url)
    }
    
    const imagePath = imageUrls.join(';')

    const res = await request.post('/api/fl/inStorageCodeComplete', {
      inStorageCode: formData.value.inStorageCode,
      remark: formData.value.remark,
      imageUrl: imagePath
    })
    
    resMessage.value = res.data.message || '提交成功'
    resultStatus.value = 'success'
    ElMessage.success('提交成功')
    
  } catch (err) {
    console.error('提交失败:', err)
    if (err.code === 'ECONNABORTED') {
      resMessage.value = '上传超时，请检查网络'
    } else if (err.response) {
      resMessage.value = err.response?.data?.message || '服务器错误'
    } else {
      resMessage.value = err.message || '提交失败，请检查网络连接'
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

.form-item {
  margin-bottom: 15px;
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
  border-radius: 6px;
}
</style>