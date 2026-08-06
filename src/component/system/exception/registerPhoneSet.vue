<template>
  <div class="mobile-container">
    <div class="header">
      <h1 class="title">登记详情</h1>
      <div class="placeholder"></div>
    </div>

    <div class="form-card">

      <div class="input-group">
        <label>条形码</label>
        <div class="scan-input-row">
          <el-input
            v-model="scanCode"
            placeholder="请扫描或输入条形码"
            clearable
            @blur="checkSkuName"
            @keyup.enter="checkSkuName"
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
        <div v-if="skuName" class="sku-name">商品名称：{{ skuName }}</div>
      </div>

      <div class="upload-section">
        <label>{{ field2 }}</label>
        <div class="photo-container">
          <div 
            v-for="(preview, index) in previewList" 
            :key="index" 
            class="preview-item"
          >
            <img :src="preview" class="preview-img" />
            <div class="delete-btn" @click="removeImage(index)">×</div>
          </div>
          <div v-if="previewList.length < 9" class="camera-placeholder" @click="triggerCamera">
            <i class="el-icon-camera"></i>
            <span>拍照/上传</span>
          </div>
        </div>
        <p class="upload-tip">点击可调用相机拍照或从相册选择图片，最多上传9张</p>
      </div>

      <input 
        type="file" 
        accept="image/*" 
        multiple
        @change="onCameraReturn" 
        ref="cameraInput"
        style="display: none"
      />

      <div class="input-group">
        <label>提交人</label>
        <el-input
          v-model="formData.submitter"
          placeholder="请输入提交人"
          clearable
        ></el-input>
      </div>

      <div class="input-group">
        <label>厂家编码</label>
        <el-input
          v-model="formData.factoryCode"
          placeholder="请输入厂家编码"
          clearable
        ></el-input>
      </div>

      <div class="input-group">
        <label>{{ field3 }}</label>
        <el-input 
          v-model="formData.remark" 
          type="input" 
          :placeholder = message
        ></el-input>
      </div>

      <div v-if="resMessage" class="result-card" :class="resultStatus">
        <div class="result-header">
          <i :class="resultIcon"></i>
          <span>{{ resultTitle }}</span>
        </div>
        <div class="result-content">{{ resMessage }}</div>
      </div>

      <div class="footer-actions">
        <el-button 
          type="primary" 
          size="large" 
          block 
          @click="submitForm" 
          :loading="loading" 
          class="submit-btn"
        >
          提交登记
        </el-button>
      </div>
    </div>

    <div v-if="scannerVisible" class="scanner-modal">
      <div class="scanner-header">
        <span>扫描条形码</span>
        <button type="button" class="scanner-close" @click="closeScanner">×</button>
      </div>
      <div class="scanner-body">
        <div id="register-phone-barcode-reader" class="scanner-reader"></div>
        <p class="scanner-tip">请将条形码放入扫描框内</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onBeforeUnmount, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { uploadFileToCOS } from '@/utils/cos'

const router = useRouter()
const route = useRoute()
const field2 = ref('异常图片')
const field3 = ref('备注')
const message = ref('请输入备注信息.')
const registerName = ref(route.params.name || '')

const cameraInput = ref(null)
const loading = ref(false)
const scanCode = ref(route.params.checkNo || '')
const skuName = ref('')
const checkedSku = ref('')
const skuChecking = ref(false)
const scannerVisible = ref(false)
const isScanning = ref(false)
let scanner = null

const formData = ref({
  submitter: localStorage.getItem('registerSubmitter') || '',
  factoryCode: route.params.factoryCode || '',
  remark: ''
})

const fileList = ref([])
const previewList = ref([])

const resMessage = ref('')
const resultStatus = ref('success')

const resultIcon = computed(() => {
  return resultStatus.value === 'success' ? 'el-icon-success' : 'el-icon-error'
})

const resultTitle = computed(() => {
  return resultStatus.value === 'success' ? '提交成功' : '提交失败'
})

watch(scanCode, (value) => {
  if (value !== checkedSku.value) {
    skuName.value = ''
  }
})

const goBack = () => {
  router.back()
}

const triggerCamera = () => {
  cameraInput.value.click()
}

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
    scanner = new Html5Qrcode('register-phone-barcode-reader', {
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

  scanCode.value = decodedText
  await checkSkuName()
  await closeScanner()
}

const checkSkuName = async () => {
  const sku = (scanCode.value || '').trim()
  if (!sku) {
    skuName.value = ''
    checkedSku.value = ''
    return false
  }

  skuChecking.value = true
  try {
    const res = await axios.post('/api/Orders/getSkuName', { sku })
    const shopName = res.data?.data?.shopName || ''
    if (!shopName) {
      skuName.value = ''
      checkedSku.value = ''
      ElMessage.warning('未查询到商品名称，请确认SKU')
      return false
    }

    skuName.value = shopName
    checkedSku.value = sku
    ElMessage.success('SKU校验成功')
    return true
  } catch (error) {
    skuName.value = ''
    checkedSku.value = ''
    ElMessage.error(error.response?.data?.message || 'SKU校验失败')
    return false
  } finally {
    skuChecking.value = false
  }
}

const loadLogo = () => {
  return new Promise((resolve) => {
    const logo = new Image()
    logo.crossOrigin = 'anonymous'
    logo.onload = () => resolve(logo)
    logo.onerror = () => resolve(null)
    logo.src = '/static/lasen.png'
  })
}

const compressImage = (file, quality = 0.8) => {
  return new Promise(async (resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      const img = new Image()
      img.onload = async () => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)
        
        const logo = await loadLogo()
        addWatermark(ctx, img.width, img.height, logo)
        
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('压缩失败'))
          }
        }, 'image/jpeg', quality)
      }
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = e.target.result
    }
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}

const addWatermark = (ctx, width, height, logo) => {
  const now = new Date()
  const timeStr = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  
  ctx.save()
  
  const padding = 15
  const maxLogoWidth = Math.floor(width * 0.25)
  const maxLogoHeight = Math.floor(height * 0.25)
  
  if (logo) {
    ctx.globalAlpha = 0.7
    
    const logoAspectRatio = logo.width / logo.height
    let logoWidth, logoHeight
    
    if (logoAspectRatio > 1) {
      logoWidth = Math.min(maxLogoWidth, logo.width)
      logoHeight = logoWidth / logoAspectRatio
    } else {
      logoHeight = Math.min(maxLogoHeight, logo.height)
      logoWidth = logoHeight * logoAspectRatio
    }
    
    logoWidth = Math.max(logoWidth, 32)
    logoHeight = Math.max(logoHeight, 32)
    
    const logoX = padding
    const logoY = padding
    
    ctx.drawImage(logo, logoX, logoY, logoWidth, logoHeight)
  }
  
  const fontSize = Math.max(14, Math.floor(width / 22))
  ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  
  const textWidth = ctx.measureText(timeStr).width
  const textHeight = fontSize * 1.2
  const bgPadding = 8
  
  const textX = width - textWidth - bgPadding - padding
  const textY = height - padding
  
  ctx.save()
  ctx.globalAlpha = 0.8
  
  const gradient = ctx.createLinearGradient(textX, textY - textHeight, textX + textWidth, textY)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.6)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)')
  
  ctx.fillStyle = gradient
  ctx.roundRect(textX - bgPadding, textY - textHeight, textWidth + bgPadding * 2, textHeight + 4, 6)
  ctx.fill()
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 4
  ctx.shadowOffsetX = 2
  ctx.shadowOffsetY = 2
  
  ctx.fillStyle = '#ffffff'
  ctx.fillText(timeStr, textX, textY)
  
  ctx.restore()
  
  ctx.restore()
}

const onCameraReturn = async (event) => {
  const files = Array.from(event.target.files)
  if (!files || files.length === 0) return
  
  const maxSize = 2 * 1024 * 1024
  
  for (const file of files) {
    if (previewList.value.length >= 9) {
      ElMessage.warning('最多只能上传9张图片')
      break
    }
    
    let processedFile = file
    let quality = 0.8
    
    if (file.size > maxSize) {
      ElMessage.info('图片过大，正在压缩...')
      
      while (processedFile.size > maxSize && quality > 0.1) {
        processedFile = await compressImage(processedFile, quality)
        quality *= 0.8
      }
      
      if (processedFile.size > maxSize) {
        ElMessage.warning('图片压缩后仍大于1MB')
      }
    } else {
      processedFile = await compressImage(file, quality)
    }
    
    fileList.value.push(processedFile)
    previewList.value.push(URL.createObjectURL(processedFile))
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

const submitForm = async () => {
  if (!scanCode.value) {
    return ElMessage.warning('请先扫描或输入SKU')
  }

  if (!skuName.value || checkedSku.value !== scanCode.value) {
    const validSku = await checkSkuName()
    if (!validSku) {
      return ElMessage.warning('只有查询到商品名称的SKU才能提交')
    }
  }

  if (fileList.value.length === 0) {
    return ElMessage.warning('请至少拍摄一张照片')
  }

  if (formData.value.submitter) {
    localStorage.setItem('registerSubmitter', formData.value.submitter)
  }

  loading.value = true

  try {
    const bucket = 'photo-1331824112'
    const region = 'ap-guangzhou'

    ElMessage.info('正在上传图片到云端...')
    const options = {
      folder: 'register',
      useDateFolder: true,
      projectCode: route.params.id || 'default'
    }
    
    const imageUrls = []
    for (const file of fileList.value) {
      const url = await uploadFileToCOS(file, bucket, region, options)
      imageUrls.push(url)
    }
    
    const imagePath = imageUrls.join(';')

    const res = await axios.post('/api/register/registerSetRecord', {
      submitter: formData.value.submitter,
      factoryCode: formData.value.factoryCode,
      remark: formData.value.remark,
      imagePath,
      checkNo: scanCode.value || route.params.checkNo || ''
    })
    
    resMessage.value = res.data.message || '登记成功'
    resultStatus.value = 'success'
    ElMessage.success('登记成功')
    
    setTimeout(() => {
      router.back()
    }, 1500)
  } catch (err) {
    console.error('上传失败:', err)
    if (err.code === 'ECONNABORTED') {
      resMessage.value = '上传超时，请检查网络'
    } else if (err.response) {
      resMessage.value = err.response?.data?.message || '服务器错误'
    } else {
      resMessage.value = err.message || '上传失败，请检查网络连接'
    }
    resultStatus.value = 'error'
    ElMessage.error(resMessage.value)
  } finally {
    loading.value = false
  }
}

onBeforeUnmount(() => {
  stopScanner()
})
</script>

<style scoped>
.mobile-container {
  height: 95vh;
  background: linear-gradient(180deg, #fff8f0 0%, #fff0e6 100%);
  padding: 15px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 0;
}

.back-btn {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #ffffff 0%, #fffaf5 100%);
  border: 1px solid rgba(255, 169, 77, 0.3);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 2px 8px rgba(255, 169, 77, 0.15);
}

.back-btn i {
  font-size: 20px;
  color: #ffa94d;
}

.header .title {
  font-size: 18px;
  font-weight: 600;
  background: linear-gradient(135deg, #ffa94d 0%, #ff6b35 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}

.header .placeholder {
  width: 40px;
}

.form-card {
  background: linear-gradient(135deg, #ffffff 0%, #fffcfa 100%);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 16px rgba(255, 169, 77, 0.15);
  border: 1px solid rgba(255, 169, 77, 0.1);
}

.input-group {
  margin-bottom: 20px;
}

.input-group label {
  display: block;
  font-size: 14px;
  color: #cc7a52;
  margin-bottom: 8px;
  font-weight: 500;
}

.readonly-input {
  display: flex;
  align-items: center;
  gap: 10px;
  background: linear-gradient(135deg, #fff8f0 0%, #fff0e6 100%);
  padding: 12px 15px;
  border-radius: 10px;
  font-size: 16px;
  color: #8b5a3c;
  border: 1px solid rgba(255, 169, 77, 0.2);
}

.readonly-input i {
  font-size: 18px;
  color: #ffa94d;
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

.sku-name {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #f0f9eb;
  color: #3f8f3f;
  font-size: 13px;
  line-height: 1.4;
}

.upload-section {
  margin-bottom: 20px;
}

.upload-section label {
  display: block;
  font-size: 14px;
  color: #cc7a52;
  margin-bottom: 10px;
  font-weight: 500;
}

.photo-container {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.preview-item, .camera-placeholder {
  aspect-ratio: 1;
  border-radius: 12px;
  overflow: hidden;
  position: relative;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.delete-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  background: rgba(255, 107, 53, 0.85);
  color: white;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  text-align: center;
  line-height: 22px;
  font-size: 16px;
  font-weight: bold;
}

.camera-placeholder {
  border: 2px dashed rgba(255, 169, 77, 0.4);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #ffa94d;
  background: linear-gradient(135deg, #ffffff 0%, #fffaf5 100%);
}

.camera-placeholder i {
  font-size: 32px;
}

.camera-placeholder span {
  font-size: 12px;
  margin-top: 6px;
}

.upload-tip {
  font-size: 12px;
  color: #ffa94d;
  margin-top: 8px;
  margin-bottom: 0;
}

.footer-actions {
  margin-top: 30px;
}

.submit-btn {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 25px;
  background: linear-gradient(135deg, #ffa94d 0%, #ff6b35 100%);
  border: none;
  color: #fff;
}

.submit-btn:hover, .submit-btn:focus {
  background: linear-gradient(135deg, #ff6b35 0%, #ffa94d 100%);
}

.result-card {
  margin-top: 20px;
  padding: 15px;
  border-radius: 12px;
  animation: fadeIn 0.3s ease-in-out;
}

.result-card.success {
  background: linear-gradient(135deg, #fff8f0, #fff0e6);
  border: 1px solid rgba(255, 169, 77, 0.3);
}

.result-card.error {
  background: linear-gradient(135deg, #fff5f5, #ffe6e6);
  border: 1px solid rgba(255, 116, 116, 0.3);
}

.result-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  margin-bottom: 10px;
}

.result-card.success .result-header {
  color: #ff6b35;
}

.result-card.error .result-header {
  color: #ff6b6b;
}

.result-content {
  font-size: 14px;
  line-height: 1.6;
  color: #cc7a52;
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

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
