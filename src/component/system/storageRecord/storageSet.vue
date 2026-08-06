<template>
  <div class="mobile-container">
    <div v-if="!isLoggedIn" class="login-page">
      <div class="login-card">
        <div class="login-header">
          <h1 class="login-title">库位登记</h1>
          <p class="login-subtitle">请输入您的姓名开始登记</p>
        </div>

        <div class="login-form">
          <div class="login-input-group">
            <i class="el-icon-user-solid"></i>
            <input
              type="text"
              v-model="loginName"
              placeholder="请输入您的姓名"
              @keyup.enter="handleLogin"
              class="login-input"
            />
          </div>

          <button
            type="button"
            class="login-btn"
            @click="handleLogin"
            :disabled="!loginName.trim()"
          >
            登 录
          </button>
        </div>
      </div>
    </div>

    <div v-else>
      <div class="header">
        <h1 class="title">库位登记</h1>
        <div class="header-right">
          <el-button type="text" class="jump-btn" @click="goToStorageQuery">去查询</el-button>
          <el-button type="text" class="jump-btn" @click="goToStorageMove">去移库</el-button>
          <span class="user-name">{{ storageRecordName }}</span>
          <el-button type="text" class="logout-btn" @click="handleLogout">退出</el-button>
        </div>
      </div>

      <div class="form-card">
        <div class="input-group">
          <label>拣货单</label>
          <div class="scan-input-row">
            <el-input
              v-model="pickingNo"
              placeholder="请扫描或输入拣货单号（选填）"
              clearable
              @keyup.enter="fetchSourceOrder"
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
          <p class="input-tip">扫描拣货单可自动填充来源单，也可手动输入</p>
        </div>

        <div class="input-row-group">
          <div class="input-group flex-source">
            <label>来源单</label>
            <el-input
              v-model="sourceNo"
              placeholder="请输入来源单号"
              clearable
            ></el-input>
            <div v-if="sourceLoading" class="loading-tip">正在查询来源单...</div>
          </div>
          <div class="input-group flex-work">
            <label>工作号</label>
            <el-input
              v-model="formData.workNo"
              placeholder="请输入工作号"
              clearable
            ></el-input>
          </div>
        </div>

        <div class="input-group">
          <label>登记环节</label>
          <el-select
            v-model="formData.link"
            placeholder="请选择环节"
            clearable
          >
            <el-option label="拣货" value="拣货" />
            <el-option label="质检" value="质检" />
            <el-option label="压包" value="压包" />
            <el-option label="打包" value="打包" />
          </el-select>
        </div>

        <div class="input-row-group">
          <div class="input-group flex-1">
            <label>板数</label>
            <el-input-number
              v-model="formData.palletCount"
              :min="0"
              :precision="0"
              placeholder="板数"
              controls-position="right"
              class="w-full"
            ></el-input-number>
          </div>
          <div class="input-group flex-1">
            <label>箱数</label>
            <el-input-number
              v-model="formData.boxCount"
              :min="0"
              :precision="0"
              placeholder="箱数"
              controls-position="right"
              class="w-full"
            ></el-input-number>
          </div>
        </div>

        <div class="input-group">
          <label>库位</label>
          <el-input
            v-model="formData.storageCode"
            placeholder="请输入库位编码"
            clearable
          ></el-input>
        </div>

        <div class="input-group">
          <label>是否尾箱</label>
          <el-radio-group v-model="formData.isComplete" class="radio-group">
            <el-radio value="1">是</el-radio>
            <el-radio value="0">否</el-radio>
          </el-radio-group>
        </div>

        <div class="upload-section">
          <label>照片</label>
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
          <video
            ref="videoEl"
            class="scanner-reader"
            playsinline
            muted
          ></video>
          <p class="scanner-tip">请将条形码对准取景框，保持清晰</p>

          <div class="scanner-tools">
            <button
              type="button"
              class="tool-btn"
              :class="{ active: torchOn }"
              @click="toggleTorch"
            >
              <i class="el-icon-light"></i>
              <span>{{ torchOn ? '关灯' : '开灯' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { DecodeHintType, BarcodeFormat } from '@zxing/library'
import { uploadFileToCOS } from '@/utils/cos'
import axios from 'axios'
import getDate from '@/js/getDate.js'

const router = useRouter()

const isLoggedIn = ref(false)
const loginName = ref('')
const storageRecordName = ref('')

const cameraInput = ref(null)
const loading = ref(false)
const pickingNo = ref('')
const sourceNo = ref('')
const sourceLoading = ref(false)
const checkedPickingNo = ref('')
const scannerVisible = ref(false)
const isScanning = ref(false)
const torchOn = ref(false)
// 优先使用浏览器原生 BarcodeDetector（iOS 17.4+ / 安卓 Chrome 均支持，
// 与微信同款原生解码引擎，对短条码、老手机识别率远高于 JS 解码器）
const useNative = typeof window !== 'undefined' && 'BarcodeDetector' in window
const videoEl = ref(null)
let mediaStream = null
let barcodeDetector = null
let nativeRaf = null
let nativeScanning = false
// 兜底解码器：用于不支持原生 BarcodeDetector 的老设备，开启 TryHarder 强化短条码识别
let zxingReader = null
let zxingControls = null

// 更新初始化响应式对象，加入 palletCount 和 boxCount
const formData = ref({
  link: localStorage.getItem('storageSet_link') || '',
  storageCode: '',
  isComplete: "0",
  workNo: '',
  palletCount: 1,
  boxCount: undefined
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

onMounted(() => {
  const name = localStorage.getItem('storageRecord_name')
  if (name) {
    storageRecordName.value = name
    isLoggedIn.value = true
  }
})

const handleLogin = () => {
  const name = loginName.value.trim()
  if (!name) {
    return ElMessage.warning('请输入姓名')
  }
  localStorage.setItem('storageRecord_name', name)
  storageRecordName.value = name
  isLoggedIn.value = true
  ElMessage.success('登录成功')
}

const handleLogout = () => {
  localStorage.removeItem('storageRecord_name')
  storageRecordName.value = ''
  loginName.value = ''
  isLoggedIn.value = false
  resetForm()
}

const goToStorageQuery = () => {
  router.replace('/storagePhoneQuery')
}

const goToStorageMove = () => {
  router.replace('/storageMove')
}

const triggerCamera = () => {
  cameraInput.value.click()
}

const stopScanner = async () => {
  nativeScanning = false
  if (nativeRaf) {
    clearTimeout(nativeRaf)
    nativeRaf = null
  }

  if (useNative && mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop())
    mediaStream = null
    barcodeDetector = null
    if (videoEl.value) videoEl.value.srcObject = null
  } else if (zxingControls) {
    try {
      zxingControls.stop()
    } catch (error) {
      console.warn('停止扫码失败:', error)
    }
    zxingControls = null
    zxingReader = null
    if (videoEl.value) videoEl.value.srcObject = null
  }

  isScanning.value = false
  torchOn.value = false
}

const closeScanner = async () => {
  await stopScanner()
  torchOn.value = false
  scannerVisible.value = false
}

const toggleTorch = async () => {
  if (!isScanning.value) return

  // 两条路径的摄像头轨道都挂在 MediaStream 上，统一用 applyConstraints 操作闪光灯
  let track = null
  if (useNative && mediaStream) {
    track = mediaStream.getVideoTracks()[0]
  } else if (zxingControls && videoEl.value && videoEl.value.srcObject) {
    track = videoEl.value.srcObject.getVideoTracks()[0]
  }

  if (!track) {
    ElMessage.warning('当前设备不支持闪光灯')
    return
  }
  const caps = track.getCapabilities ? track.getCapabilities() : {}
  if (!('torch' in caps)) {
    ElMessage.warning('当前设备不支持闪光灯')
    return
  }
  try {
    await track.applyConstraints({ torch: !torchOn.value })
    torchOn.value = !torchOn.value
  } catch (e) {
    console.warn('切换闪光灯失败:', e)
    ElMessage.warning('闪光灯切换失败')
  }
}

const openScanner = async () => {
  scannerVisible.value = true
  await nextTick()

  try {
    await stopScanner()

    if (useNative) {
      await startNativeScanner()
    } else {
      await startZxingScanner()
    }

    isScanning.value = true
  } catch (error) {
    scannerVisible.value = false
    isScanning.value = false
    ElMessage.error(error?.message || '无法打开摄像头，请检查浏览器权限')
  }
}

// 原生 BarcodeDetector 路径（主）：与微信同款引擎，短条码识别强
const NATIVE_FORMATS = [
  'ean_13', 'ean_8', 'code_128', 'code_39', 'code_93',
  'upc_a', 'upc_e', 'itf', 'qr_code'
]

const startNativeScanner = async () => {
  mediaStream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    }
  })
  const video = videoEl.value
  video.srcObject = mediaStream
  await video.play()
  barcodeDetector = new window.BarcodeDetector({ formats: NATIVE_FORMATS })
  nativeScanning = true
  nativeDetectLoop()
}

const nativeDetectLoop = async () => {
  if (!nativeScanning || !barcodeDetector) return
  try {
    const video = videoEl.value
    if (video && video.readyState >= 2) {
      const codes = await barcodeDetector.detect(video)
      if (codes && codes.length > 0) {
        onScanSuccess(codes[0].rawValue)
        return
      }
    }
  } catch (e) {
    // 单帧检测失败不影响持续识别
  }
  nativeRaf = setTimeout(nativeDetectLoop, 120)
}

// @zxing/browser 路径（兜底）：老设备无原生 BarcodeDetector 时启用 ZXing，
// 开启 TRY_HARDER 大幅提升短条码 / 低分辨率画质的识别率
const ZXING_FORMATS = [
  BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39, BarcodeFormat.CODE_93, BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E, BarcodeFormat.ITF, BarcodeFormat.QR_CODE
]

const startZxingScanner = async () => {
  const hints = new Map()
  hints.set(DecodeHintType.TRY_HARDER, true)
  hints.set(DecodeHintType.POSSIBLE_FORMATS, ZXING_FORMATS)

  zxingReader = new BrowserMultiFormatReader(hints)
  zxingControls = await zxingReader.decodeFromConstraints(
    {
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    },
    videoEl.value,
    (result) => {
      if (result) {
        onScanSuccess(result.getText())
      }
    }
  )
}

const onScanSuccess = async (decodedText) => {
  if (!decodedText || !isScanning.value) return

  await closeScanner()
  pickingNo.value = decodedText
  await fetchSourceOrder()
}

const fetchSourceOrder = async () => {
  const pickingCode = (pickingNo.value || '').trim()
  if (!pickingCode) {
    sourceNo.value = ''
    checkedPickingNo.value = ''
    return false
  }

  sourceLoading.value = true
  try {
    const res = await axios.post('/api/storageRecord/getOriginOrder', {
      pickingNo: pickingCode,
      pageNum: 1,
      pageSize: 1
    })
    const list = res.data.data
    if (list.length === 0) {
      sourceNo.value = ''
      checkedPickingNo.value = ''
      ElMessage.warning('未查询到拣货单，请确认拣货单号')
      return false
    }

    sourceNo.value = list
    checkedPickingNo.value = pickingCode
    if (sourceNo.value) {
      ElMessage.success('来源单获取成功')
    }
    return true
  } catch (error) {
    sourceNo.value = ''
    checkedPickingNo.value = ''
    ElMessage.error(error.response?.data?.message || '查询来源单失败')
    return false
  } finally {
    sourceLoading.value = false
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
      // ElMessage.info('图片过大，正在压缩...')
      
      while (processedFile.size > maxSize && quality > 0.1) {
        processedFile = await compressImage(processedFile, quality)
        quality *= 0.8
      }
      
      if (processedFile.size > maxSize) {
        ElMessage.warning('图片压缩后仍大于2MB')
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
  if (!sourceNo.value) {
    return ElMessage.warning('请输入来源单号')
  }

  if (!formData.value.link) {
    return ElMessage.warning('请选择环节')
  }

  if (!formData.value.storageCode) {
    return ElMessage.warning('请输入库位编码')
  }

  loading.value = true

  try {
    let imagePath = ''

    if (fileList.value.length > 0) {
      const bucket = 'photo-1331824112'
      const region = 'ap-guangzhou'

      ElMessage.info('正在上传图片到云端...')
      const options = {
        folder: 'storageRecord',
        useDateFolder: true,
        projectCode: 'storageSet'
      }

      const imageUrls = []
      for (const file of fileList.value) {
        const url = await uploadFileToCOS(file, bucket, region, options)
        imageUrls.push(url)
      }

      imagePath = imageUrls.join(';')
    }

    // 后端参数中添加了 palletCount 和 boxCount 字段
    const res = await axios.post('/api/storageRecord/storageRecordSave', {
      pickingNo: pickingNo.value,
      orderNo: sourceNo.value,
      link: formData.value.link,
      storage: formData.value.storageCode,
      isComplete: formData.value.isComplete,
      workNo: formData.value.workNo,
      palletCount: formData.value.palletCount || 0,
      boxCount: formData.value.boxCount || 0,
      imagePath,
      person: localStorage.getItem('storageRecord_name') || '',
      createTime: getDate()
    })

    if (res.data?.code === 200) {
      resMessage.value = res.data?.message || '登记成功'
      resultStatus.value = 'success'
      ElMessage.success(resMessage.value)
      loading.value = false

      localStorage.setItem('storageSet_link', formData.value.link)

      setTimeout(() => {
          resetForm()
      }, 1500)
    } else {
      resMessage.value = res.data?.message || '登记失败'
      resultStatus.value = 'error'
      ElMessage.error(resMessage.value)
      loading.value = false
    }
  } catch (err) {
    console.error('登记失败:', err)
    resMessage.value = err.response?.data?.msg || err.response?.data?.message || err.message || '登记异常'
    resultStatus.value = 'error'
    ElMessage.error(resMessage.value)
  }
}

const resetForm = () => {
  pickingNo.value = ''
  sourceNo.value = ''
  checkedPickingNo.value = ''
  formData.value.storageCode = ''
  formData.value.isComplete = ''
  formData.value.workNo = ''
  formData.value.boxCount = undefined
  previewList.value.forEach(url => URL.revokeObjectURL(url))
  previewList.value = []
  fileList.value = []
  resMessage.value = ''
}

onBeforeUnmount(() => {
  stopScanner()
  previewList.value.forEach(url => URL.revokeObjectURL(url))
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

.login-page {
  min-height: calc(100vh - 30px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-card {
  width: 100%;
  max-width: 360px;
  background: linear-gradient(135deg, #ffffff 0%, #fafcff 100%);
  border-radius: 20px;
  padding: 40px 30px;
  box-shadow: 0 8px 32px rgba(64, 158, 255, 0.2);
  border: 1px solid rgba(64, 158, 255, 0.15);
}

.login-header {
  text-align: center;
  margin-bottom: 35px;
}

.login-title {
  font-size: 24px;
  font-weight: 700;
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0 0 8px 0;
}

.login-subtitle {
  font-size: 14px;
  color: #8ba8c8;
  margin: 0;
}

.login-form {
  margin-top: 30px;
}

.login-input-group {
  position: relative;
  display: flex;
  align-items: center;
  background: #f5f9ff;
  border: 1px solid #d6e9ff;
  border-radius: 12px;
  padding: 0 16px;
  height: 52px;
  margin-bottom: 24px;
  transition: all 0.3s ease;
}

.login-input-group:focus-within {
  border-color: #409eff;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(64, 158, 255, 0.15);
}

.login-input-group i {
  font-size: 18px;
  color: #5a8ab5;
  margin-right: 12px;
}

.login-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  font-size: 16px;
  color: #2d5a8a;
}

.login-input::placeholder {
  color: #a8c0dc;
}

.login-btn {
  width: 100%;
  height: 52px;
  border: none;
  border-radius: 26px;
  font-size: 16px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.35);
}

.login-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(64, 158, 255, 0.45);
}

.login-btn:active:not(:disabled) {
  transform: translateY(0);
}

.login-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-name {
  font-size: 14px;
  color: #5a8ab5;
}

.logout-btn {
  padding: 0 !important;
  font-size: 13px;
  color: #ff6b6b;
}

.jump-btn {
  padding: 0 !important;
  font-size: 14px;
  color: #409eff;
  font-weight: 500;
}

.jump-btn:hover {
  color: #2d7bff;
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

.form-card {
  background: linear-gradient(135deg, #ffffff 0%, #fafcff 100%);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.15);
  border: 1px solid rgba(64, 158, 255, 0.1);
}

.input-group {
  margin-bottom: 20px;
}

/* 新增：多列行组件样式 */
.input-row-group {
  display: flex;
  gap: 15px;
  width: 100%;
}

.flex-1 {
  flex: 1;
}

.flex-source {
  flex: 2;
}

.flex-work {
  flex: 1;
}

.w-full {
  width: 100% !important;
}

.radio-group {
  display: flex;
  gap: 20px;
}

/* 确保 el-input-number 内部样式撑满 */
.w-full :deep(.el-input__wrapper) {
  width: 100%;
  box-sizing: border-box;
}

.input-group label {
  display: block;
  font-size: 14px;
  color: #5a8ab5;
  margin-bottom: 8px;
  font-weight: 500;
}

.input-tip {
  font-size: 12px;
  color: #8ba8c8;
  margin: 6px 0 0 0;
}

.loading-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #409eff;
}

.scan-input-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.scan-input-row .el-input {
  flex: 1;
  min-width: 0;
}

.scan-btn {
  flex: 0 0 78px;
  height: 40px;
  border: none;
  border-radius: 10px;
}

.upload-section {
  margin-bottom: 20px;
}

.upload-section label {
  display: block;
  font-size: 14px;
  color: #5a8ab5;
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
  border: 2px dashed rgba(64, 158, 255, 0.4);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #409eff;
  background: linear-gradient(135deg, #ffffff 0%, #f5faff 100%);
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
  color: #409eff;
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
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
  border: none;
  color: #fff;
}

.submit-btn:hover, .submit-btn:focus {
  background: linear-gradient(135deg, #2d7bff 0%, #409eff 100%);
}

.result-card {
  margin-top: 20px;
  padding: 15px;
  border-radius: 12px;
  animation: fadeIn 0.3s ease-in-out;
}

.result-card.success {
  background: linear-gradient(135deg, #e8f4ff, #d6e9ff);
  border: 1px solid rgba(64, 158, 255, 0.3);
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
  color: #2d7bff;
}

.result-card.error .result-header {
  color: #ff6b6b;
}

.result-content {
  font-size: 14px;
  line-height: 1.6;
  color: #5a8ab5;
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
}

video.scanner-reader {
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #000;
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
  bottom: 130px;
  z-index: 1;
  margin: 0;
  color: #fff;
  text-align: center;
  font-size: 14px;
}

/* 底部工具按钮 */
.scanner-tools {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  display: flex;
  gap: 16px;
}

.tool-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 20px;
  border: none;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 12px;
  backdrop-filter: blur(8px);
  transition: all 0.2s ease;
}

.tool-btn i {
  font-size: 22px;
}

.tool-btn.active {
  background: rgba(255, 204, 0, 0.85);
  color: #333;
}

.tool-btn:active {
  transform: scale(0.95);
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