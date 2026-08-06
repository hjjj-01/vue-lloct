<template>
  <div class="pda-page">
    <div class="page-header">
      <div class="back-btn" @click="goBack">
        <span class="back-icon">←</span>
      </div>
      <h2 class="page-title">拣货作业</h2>
      <div class="placeholder"></div>
    </div>

  

    <div class="progress-section">
      <div class="progress-info">
        <span>进度：{{ completedCount }} / {{ pickingItems.length }}</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
    </div>

    <div class="items-header">
      <span>物料 {{ currentIndex + 1 }} / {{ pickingItems.length }}</span>
    </div>

    <div class="items-tabs-wrapper">
      <div class="items-tabs">
        <div 
          v-for="(item, index) in pickingItems" 
          :key="item.id || index"
          :class="['tab-item', { active: currentIndex === index, done: item.complete === 1 }]"
          @click="goToItem(index)"
        >
          <span class="tab-num">{{ index + 1 }}</span>
          <span class="tab-status">{{ item.complete === 1 ? '✓' : '' }}</span>
        </div>
      </div>
    </div>

    <div class="items-list" v-if="currentItem">
      <div :class="['item-card', { completed: currentItem.complete === 1 }]">
        <div class="item-header">
          <span class="item-number">{{ currentIndex + 1 }}</span>
          <span :class="['picked-tag', currentItem.complete === 1 ? 'done' : '']">
            {{ currentItem.complete === 1 ? '已作业' : '待作业' }}
          </span>
        </div>
        <div class="item-body">
          <div class="item-info">
            <div class="info-line">
              <span class="info-label">厂家：</span>
              <span class="info-value">{{ currentItem.remark }}</span>
            </div>
            <div class="info-line">
              <span class="info-label">对应款号：</span>
              <span class="info-value">{{ currentItem.reason }}({{ currentItem.flAllName }})</span>
            </div>
            <div class="info-line">
              <span class="info-label">物料编码：</span>
              <span class="info-value">{{ currentItem.flCode }}</span>
            </div>
            <div class="info-line">
              <span class="info-label">物料名称：</span>
              <span class="info-value">{{ currentItem.flName }}</span>
            </div>
            <div class="info-line">
              <span class="info-label">颜色：</span>
              <span class="info-value">{{ currentItem.flColor || '-' }}</span>
            </div>
            <div class="info-line">
              <span class="info-label">规格：</span>
              <span class="info-value">{{ currentItem.flType || '-' }}</span>
            </div>
            
            <div class="info-line">
              <span class="info-label">库位：</span>
              <span class="info-value">{{ currentItem.storageCode || '-' }}</span>
            </div>
            <div class="info-line quantity-line">
              <span class="info-label">拣货数量：</span>
              <span class="info-value quantity">{{ currentItem.stockNumber }}</span>
            </div>
          </div>
        </div>
        <div class="item-footer" v-if="currentItem.complete !== 1">
          <div class="custom-quantity-section">
            <div class="custom-quantity-label">自定义下架数量（只能多下）：</div>
            <div class="custom-quantity-input">
              <el-input-number 
                v-model="customQuantity" 
                :min="currentItem.stockNumber" 
                :step="1"
                controls-position="right"
                class="quantity-input"
              />
              <span class="quantity-tip">最少 {{ currentItem.stockNumber }}，已设置多下 {{ customQuantity - currentItem.stockNumber }}</span>
            </div>
          </div>
          <div class="upload-section">
            <div class="upload-btn" @click.stop="takePhoto">
              <span class="upload-text">上传图片</span>
            </div>
            <div class="preview-images" v-if="currentImages.length > 0">
              <div class="preview-image" v-for="(img, index) in currentImages" :key="index">
                <img :src="img" alt="照片预览" />
                <div class="remove-image" @click.stop="removeImage(index)">✕</div>
                <span class="image-index">{{ index + 1 }}</span>
              </div>
            </div>
          </div>
          <div class="action-buttons">
            <el-button 
              type="primary" 
              class="submit-btn"
              :disabled="currentImages.length === 0 || submitting"
              @click.stop="submitPicking"
            >
              确认下架
            </el-button>
            <el-button 
              type="warning" 
              class="shortage-btn"
              @click.stop="showShortageModal"
            >
              报缺
            </el-button>
          </div>
          <div class="nav-buttons">
            <el-button 
              class="nav-btn prev-btn" 
              :disabled="!hasPrevItem"
              @click.stop="goToPrev"
            >
              上一条
            </el-button>
            <el-button 
              class="nav-btn next-btn" 
              :disabled="!hasNextItem"
              @click.stop="goToNext"
            >
              下一条
            </el-button>
          </div>
        </div>
        <div class="item-footer completed-footer" v-else>
          <div class="completed-info">
            <span class="completed-icon">✓</span>
            <span class="completed-text">该物料已完成作业</span>
          </div>
          <div class="nav-buttons">
            <el-button 
              class="nav-btn prev-btn" 
              :disabled="!hasPrevItem"
              @click.stop="goToPrev"
            >
              上一条
            </el-button>
            <el-button 
              class="nav-btn next-btn" 
              :disabled="!hasNextItem"
              @click.stop="goToNext"
            >
              下一条
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <el-dialog 
      v-model="shortageModalVisible" 
      title="报缺" 
      width="80%" 
      :close-on-click-modal="false"
    >
      <div class="shortage-content">
        <div class="shortage-info">
          <div class="shortage-item">
            <span class="shortage-label">物料编码：</span>
            <span class="shortage-value">{{ currentItem?.flCode }}</span>
          </div>
          <div class="shortage-item">
            <span class="shortage-label">物料名称：</span>
            <span class="shortage-value">{{ currentItem?.flName }}</span>
          </div>
          <div class="shortage-item">
            <span class="shortage-label">系统库存：</span>
            <span class="shortage-value">{{ currentItem?.stockNumber }}</span>
          </div>
        </div>
        <div class="shortage-form">
          <el-form-item label="实际库存">
            <el-input 
              v-model="shortageForm.actualStock" 
              type="number" 
              placeholder="请输入实际库存数量"
              class="shortage-input"
            />
          </el-form-item>
          <el-form-item label="报缺照片">
            <div class="shortage-upload">
                <div class="shortage-upload-btn" @click.stop="takeShortagePhoto">
                  <span class="upload-text">上传图片</span>
                </div>
                <div class="shortage-preview-images" v-if="shortageImages.length > 0">
                  <div class="shortage-preview-image" v-for="(img, index) in shortageImages" :key="index">
                    <img :src="img" alt="报缺照片" />
                    <div class="shortage-remove" @click.stop="removeShortageImage(index)">✕</div>
                    <span class="image-index">{{ index + 1 }}</span>
                  </div>
                </div>
              </div>
          </el-form-item>
          <el-form-item label="报缺原因">
            <el-input 
              v-model="shortageForm.reason" 
              type="textarea" 
              :rows="3"
              placeholder="请输入报缺原因"
              class="shortage-textarea"
            />
          </el-form-item>
        </div>
      </div>
      <template #footer>
        <el-button @click="shortageModalVisible = false">取消</el-button>
        <el-button type="primary" :loading="shortageLoading" @click="submitShortage">确认报缺</el-button>
      </template>
    </el-dialog>

    <div class="bottom-action" v-if="hasCompletedItems">
      <el-button type="success" class="complete-btn" @click="completeAll">
        完成全部拣货
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/js/request.js'
import { uploadFileToCOS } from '@/utils/cos'
import getDate from '@/js/getDate'

const router = useRouter()
const route = useRoute()

const pickingItems = ref([])
const currentIndex = ref(0)
const currentImages = ref([])
const imageFiles = ref([])
const customQuantity = ref(0)
const submitting = ref(false)
const completing = ref(false)

const shortageModalVisible = ref(false)
const shortageLoading = ref(false)
const shortageForm = ref({
  actualStock: '',
  reason: ''
})
const shortageImages = ref([])
const shortageImageFiles = ref([])

const currentItem = computed(() => {
  return pickingItems.value[currentIndex.value] || null
})

watch(currentItem, (newItem) => {
  if (newItem) {
    customQuantity.value = newItem.stockNumber || 0
  }
}, { immediate: true })

const completedCount = computed(() => {
  return pickingItems.value.filter(item => item.complete === 1).length
})

const progressPercent = computed(() => {
  if (pickingItems.value.length === 0) return 0
  return Math.round((completedCount.value / pickingItems.value.length) * 100)
})

const hasCompletedItems = computed(() => {
  return completedCount.value > 0 && completedCount.value === pickingItems.value.length
})

const hasNextItem = computed(() => {
  return currentIndex.value < pickingItems.value.length - 1
})

const hasPrevItem = computed(() => {
  return currentIndex.value > 0
})

const getPickingDetail = () => {
  const pickingId = route.params.id
  request.post('/api/fl/getPickingOrderDetail', { id: pickingId })
  .then(res => {
    pickingItems.value = res.data.data || []
    if (pickingItems.value.length > 0) {
      const firstUncompleted = pickingItems.value.findIndex(item => item.complete !== 1)
      currentIndex.value = firstUncompleted >= 0 ? firstUncompleted : 0
    }
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取拣货单详情失败')
  })
}

const goToNext = () => {
  if (hasNextItem.value) {
    currentIndex.value++
    currentImages.value = []
    imageFiles.value = []
  }
}

const goToPrev = () => {
  if (hasPrevItem.value) {
    currentIndex.value--
    currentImages.value = []
    imageFiles.value = []
  }
}

const goToItem = (index) => {
  if (index >= 0 && index < pickingItems.value.length) {
    currentIndex.value = index
    currentImages.value = []
    imageFiles.value = []
  }
}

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
    })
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
        if (base64) currentImages.value.push(base64)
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
          if (base64) currentImages.value.push(base64)
        }
      })
    }
  })
}

const removeImage = (index) => {
  currentImages.value.splice(index, 1)
  imageFiles.value.splice(index, 1)
}

const submitPicking = async () => {
  if (submitting.value) return
  submitting.value = true
  
  if (currentImages.value.length === 0) {
    ElMessage.warning('请先上传图片')
    submitting.value = false
    return
  }
  
  const item = currentItem.value
  const quantity = customQuantity.value
  
  if (item.complete === 1) {
    ElMessage.warning('该物料已完成作业，无需重复提交')
    submitting.value = false
    return
  }
  if (!currentItem.value.storageCode) {
    ElMessage.warning('该物料未分配库位编码')
    submitting.value = false
    return
  }
  if (quantity < item.stockNumber) {
    ElMessage.warning('下架数量不能少于拣货数量')
    submitting.value = false
    return
  }
  
  try {
    const bucket = 'photo-1331824112'
    const region = 'ap-guangzhou'

    ElMessage.info('正在上传图片到云端...')
    const options = {
      folder: 'flPicking',
      useDateFolder: true,
      projectCode: route.params.id || 'default'
    }
    
    const imageUrls = await Promise.all(
      imageFiles.value.map(file => uploadFileToCOS(file, bucket, region, options))
    )
    const imageUrl = imageUrls.join(';')

    const hasCompletedItem = pickingItems.value.some(item => item.complete === 1)
    const flNumber = hasCompletedItem ? 0 : 1

    const res = await request.post('/api/fl/pda/submitPickingItem', {
      id: item.id,
      mainId: route.params.id,
      storageCode: item.storageCode,
      flCode: item.flCode,
      stockNumber: quantity,
      demandNumber: item.stockNumber,
      extraNumber: quantity - item.stockNumber,
      imageUrl,
      flNumber,
      createTime: getDate(),
      createOperator: localStorage.getItem('nickname')
    })
    
    ElMessage.success(res.data.message || '拣货成功')
    item.complete = 1
    currentImages.value = []
    imageFiles.value = []
    
    if (hasNextItem.value) {
      currentIndex.value++
    } else {
      getPickingDetail()
    }
  } catch (err) {
    if (err.code === 'ECONNABORTED') {
      ElMessage.error('上传超时，请检查网络')
    } else if (err.response) {
      ElMessage.error(err.response.data.message || '服务器错误')
    } else {
      ElMessage.error(err.message || '拣货失败')
    }
  } finally {
    submitting.value = false
  }
}

const showShortageModal = () => {
  shortageForm.value = {
    actualStock: '',
    reason: ''
  }
  shortageImages.value = []
  shortageImageFiles.value = []
  shortageModalVisible.value = true
}

const takeShortagePhoto = () => {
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
        if (file) shortageImageFiles.value.push(file)
        if (base64) shortageImages.value.push(base64)
      }
    })
  })
  .catch(action => {
    if (action === 'cancel') {
      selectImages({
        useCamera: false,
        multiple: true,
        onFilesSelected: (file, base64) => {
          if (file) shortageImageFiles.value.push(file)
          if (base64) shortageImages.value.push(base64)
        }
      })
    }
  })
}

const removeShortageImage = (index) => {
  shortageImages.value.splice(index, 1)
  shortageImageFiles.value.splice(index, 1)
}

const submitShortage = async () => {
  if (shortageLoading.value) return
  
  const actualStock = parseInt(shortageForm.value.actualStock)
  const item = currentItem.value
  const systemStock = parseInt(item?.stockNumber)
  const reason = shortageForm.value.reason
  
  if (isNaN(actualStock) || actualStock < 0) {
    return ElMessage.warning('请输入有效的实际库存数量')
  }
  
  if (actualStock > systemStock) {
    return ElMessage.warning('实际库存不能大于系统库存')
  }
  
  if (shortageImages.value.length === 0) {
    return ElMessage.warning('请先上传报缺照片')
  }

  
  shortageLoading.value = true
  
  try {
    const bucket = 'photo-1331824112'
    const region = 'ap-guangzhou'

    ElMessage.info('正在上传图片到云端...')
    const options = {
      folder: 'flShortage',
      useDateFolder: true,
      projectCode: route.params.id || 'default'
    }
    
    const imageUrls = await Promise.all(
      shortageImageFiles.value.map(file => uploadFileToCOS(file, bucket, region, options))
    )
    const imageUrl = imageUrls.join(';')

      const hasCompletedItem = pickingItems.value.some(item => item.complete === 1)
      const flNumber = hasCompletedItem ? 0 : 1

      const res = await request.post('/api/fl/pda/submitShortage', {
        id: item.id,
        mainId: route.params.id,
        flCode: item.flCode,
        storageCode: item.storageCode,
        stockNumber: systemStock,
        realNumber: actualStock,
        remark: reason,
        imageUrl: imageUrl,
        flNumber,
        createTime: getDate(),
        createOperator: localStorage.getItem('nickname')
      })

    if (!hasCompletedItem) {
      try {
        await request.post('/api/fl/pda/pickOrder', {
          pickingNo: route.params.id,
          complete: 3,
          pickingOperator: localStorage.getItem('nickname') || '',
          startTime: getDate()
        })
      } catch (err) {
        console.error('更新拣货单状态失败:', err)
      }
    }
    
    ElMessage.success(res.data.message || '报缺成功')
    shortageModalVisible.value = false
    shortageImages.value = []
    shortageImageFiles.value = []
    item.complete = 1
    
    if (hasNextItem.value) {
      currentIndex.value++
      getPickingDetail()
    } else {
      getPickingDetail()
    }
  } catch (err) {
    if (err.response) {
      ElMessage.error(err.response.data.message || '报缺失败')
    } else {
      ElMessage.error(err.message || '报缺失败')
    }
  } finally {
    shortageLoading.value = false
  }
}

const completeAll = () => {
  ElMessageBox.confirm('确认完成全部拣货？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  .then(() => {
    completing.value = true
    request.post('/api/fl/pda/completePickingOrder', { 
      id: currentItem.value.id,
      mainId: route.params.id,
      createTime: getDate(),
      createOperator: localStorage.getItem('nickname')
     })
    .then(res => {
      ElMessage.success('拣货完成')
      router.push('/pda/pickingOrderList')
    })
    .catch(err => {
      ElMessage.error(err.response.data.message || err.message || '完成拣货失败')
    })
    .finally(() => {
      completing.value = false
    })
  })
  .catch(() => {})
}

const goBack = () => {
  router.push('/pda/pickingOrderList')
}

onMounted(() => {
  getPickingDetail()
})
</script>

<style scoped>
.pda-page {
  min-height: 100vh;
  width: 90vw;
  background-color: #f0f2f5;
  padding-bottom: 100px;
}

.page-header {
  background-color: #fff;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e4e7ed;
  position: sticky;
  top: 0;
  z-index: 100;
}

.back-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.back-icon {
  font-size: 18px;
  color: #606266;
}

.page-title {
  font-size: 16px;
  font-weight: 600;
  margin: 0;
}

.placeholder {
  width: 36px;
}

.order-info-card {
  background-color: #fff;
  margin: 12px;
  padding: 16px;
  border-radius: 8px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.info-row:last-child {
  border-bottom: none;
}

.label {
  font-size: 13px;
  color: #606266;
}

.value {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
}

.status-value {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.progress-section {
  background-color: #fff;
  margin: 0 12px 12px;
  padding: 12px 16px;
  border-radius: 8px;
}

.progress-info {
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
}

.progress-bar {
  height: 8px;
  background-color: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background-color: #67c23a;
  border-radius: 4px;
  transition: width 0.3s;
}

.items-header {
  padding: 0 12px;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.items-tabs-wrapper {
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  padding: 0;
}

.items-tabs {
  display: flex;
  gap: 8px;
  padding: 0 12px 12px;
  flex-shrink: 0;
}

.tab-item {
  flex-shrink: 0;
  width: 35px;
  height: 35px;
  border-radius: 8px;
  background: #fff;
  border: 2px solid #e4e7ed;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.tab-item.active {
  border-color: #409eff;
  background: #ecf5ff;
}

.tab-item.done {
  background: #f0f9eb;
  border-color: #67c23a;
}

.tab-item.done.active {
  background: #e1f3d8;
}

.tab-num {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.tab-item.done .tab-num {
  color: #67c23a;
}

.tab-item.active .tab-num {
  color: #409eff;
}

.tab-status {
  font-size: 10px;
  color: #67c23a;
  position: absolute;
  bottom: 2px;
  right: 4px;
}

.items-list {
  padding: 0 12px;
}

.item-card {
  background-color: #fff;
  border-radius: 8px;
  margin-bottom: 12px;
  overflow: hidden;
  border: 2px solid transparent;
}

.item-card.active {
  border-color: #409eff;
  box-shadow: 0 0 8px rgba(64, 158, 255, 0.2);
}

.item-card.completed {
  opacity: 0.6;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: #fafafa;
}

.item-number {
  font-size: 16px;
  font-weight: 600;
  color: #409eff;
}

.picked-tag {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  background-color: #f5f5f5;
  color: #909399;
}

.picked-tag.done {
  background-color: #e8f5e9;
  color: #67c23a;
}

.item-body {
  padding: 16px;
}

.item-info {
  background-color: #fafafa;
  padding: 12px;
  border-radius: 8px;
}

.info-line {
  display: flex;
  margin-bottom: 8px;
}

.info-line:last-child {
  margin-bottom: 0;
}

.info-label {
  font-size: 13px;
  color: #909399;
  width: 80px;
}

.info-value {
  font-size: 13px;
  color: #303133;
  flex: 1;
}

.quantity-line .info-value {
  font-weight: 600;
  color: #e6a23c;
}

.item-footer {
  padding: 16px;
  background-color: #f5f7ff;
}

.custom-quantity-section {
  margin-bottom: 16px;
  padding: 12px;
  background-color: #fff;
  border-radius: 8px;
}

.custom-quantity-label {
  font-size: 14px;
  color: #303133;
  margin-bottom: 12px;
  font-weight: 500;
}

.custom-quantity-input {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quantity-input {
  width: 100%;
}

.quantity-tip {
  font-size: 12px;
  color: #67c23a;
}

.item-footer.completed-footer {
  background-color: #f0f9eb;
}

.completed-info {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}

.completed-icon {
  font-size: 24px;
  color: #67c23a;
  margin-right: 8px;
}

.completed-text {
  font-size: 14px;
  color: #67c23a;
}

.upload-section {
  margin-bottom: 16px;
}

.upload-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  border: 2px dashed #c0c4cc;
  border-radius: 8px;
  background-color: #fff;
}

.camera-icon {
  font-size: 36px;
  margin-bottom: 8px;
}

.upload-text {
  font-size: 14px;
  color: #606266;
}

.preview-images {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
}

.preview-image {
  position: relative;
  width: calc(50% - 6px);
  border-radius: 8px;
  overflow: hidden;
}

.preview-image img {
  width: 100%;
  height: 150px;
  object-fit: cover;
}

.remove-image {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  background-color: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.image-index {
  position: absolute;
  bottom: 8px;
  left: 8px;
  padding: 2px 8px;
  background-color: rgba(0,0,0,0.5);
  color: #fff;
  font-size: 12px;
  border-radius: 4px;
}

.action-buttons {
  display: flex;
}

.submit-btn {
  flex: 1;
  height: 44px;
  font-size: 14px;
  margin-right: 10px;
}

.shortage-btn {
  flex: 1;
  height: 44px;
  font-size: 14px;
}

.nav-buttons {
  display: flex;
  gap: 10px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}

.nav-btn {
  flex: 1;
  height: 40px;
  font-size: 13px;
}

.prev-btn {
  flex: 1;
}

.next-btn {
  flex: 1;
}

.shortage-content {
  padding: 10px 0;
}

.shortage-info {
  background-color: #fafafa;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 16px;
}

.shortage-item {
  display: flex;
  margin-bottom: 8px;
}

.shortage-item:last-child {
  margin-bottom: 0;
}

.shortage-label {
  font-size: 13px;
  color: #909399;
  width: 80px;
}

.shortage-value {
  font-size: 13px;
  color: #303133;
}

.shortage-form {
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}

.shortage-upload {
  margin-top: 8px;
}

.shortage-upload-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  border: 2px dashed #c0c4cc;
  border-radius: 8px;
  background-color: #fff;
}

.shortage-upload-btn .upload-icon {
  font-size: 36px;
  margin-bottom: 8px;
}

.shortage-upload-btn .upload-text {
  font-size: 14px;
  color: #606266;
}

.shortage-preview-images {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
}

.shortage-preview-image {
  position: relative;
  width: calc(50% - 6px);
  border-radius: 8px;
  overflow: hidden;
}

.shortage-preview-image img {
  width: 100%;
  height: 150px;
  object-fit: cover;
}

.shortage-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  background-color: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.shortage-preview-image .image-index {
  position: absolute;
  bottom: 8px;
  left: 8px;
  padding: 2px 8px;
  background-color: rgba(0,0,0,0.5);
  color: #fff;
  font-size: 12px;
  border-radius: 4px;
}

:deep(.shortage-input) {
  width: 100%;
}

:deep(.shortage-textarea) {
  width: 100%;
}

.bottom-action {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px;
  background-color: #fff;
  border-top: 1px solid #e4e7ed;
}

.complete-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
}
</style>