<template>
  <div class="pda-check-detail">
    <div class="header">
      <div class="back-button" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回</span>
      </div>
      <h1 class="title">盘点详情</h1>
      <div class="empty"></div>
    </div>
    
    <div class="fl-info-card">
      <div class="fl-info-title">辅料名称</div>
      <div class="fl-info-value">{{ flAllName }}</div>
    </div>
    
    <div v-if="loading" class="loading-container">
      <div class="loading-content">
        <span class="loading-text">加载库位信息中...</span>
      </div>
    </div>
    
    <div v-else-if="storageList.length > 0" class="storage-container">
      <div class="storage-header">
        <span class="header-text">库位列表 ({{ storageList.length }}个)</span>
        <span class="progress">已完成 {{ completedCount }}/{{ storageList.length }}</span>
      </div>
      
      <div class="storage-list">
        <div 
          v-for="(storage, index) in storageList" 
          :key="index" 
          class="storage-item"
          :class="{ completed: storage.submitted }"
        >
          <div class="item-header">
            <span class="item-index">{{ index + 1 }}</span>
            <span class="fl-code">{{ storage.flCode }}</span>
            <el-tag v-if="storage.submitted" type="success" size="small">已提交</el-tag>
          </div>
          
          <div class="item-body">
            <div class="info-row">
              <span class="label">库位编码：</span>
              <span class="value">{{ storage.storageCode }}</span>
            </div>
            <div class="info-row">
              <span class="label">系统库存：</span>
              <span class="value">{{ storage.storageNumber }} {{ storage.flUnit || '' }}</span>
            </div>
          </div>
          
          <div v-if="!storage.submitted" class="item-footer">
            <div class="input-group">
              <span class="input-label">实盘数量：</span>
              <el-input 
                v-model.number="storage.actualNumber" 
                type="number" 
                placeholder="请输入实盘数量"
                class="actual-input"
              />
            </div>
            <el-button 
              type="primary" 
              size="small"
              class="submit-btn"
              @click="submitCheckItem(storage)"
              :disabled="!storage.actualNumber && storage.actualNumber !== 0"
            >
              提交盘点
            </el-button>
          </div>
        </div>
      </div>
      
      <div v-if="completedCount === storageList.length" class="all-completed">
        <el-button v-if="!taskCompleted" type="primary" @click="completeCheckTask">完成盘点任务</el-button>
        <div v-else class="completed-status">
          <span>盘点任务已完成</span>
        </div>
      </div>
    </div>
    
    <div v-else class="empty-result">
      <el-empty description="未找到库位信息" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/js/request.js'
import getDate from '@/js/getDate.js'

const router = useRouter()
const route = useRoute()

const flAllName = ref('')
const checkId = ref('')
const storageList = ref([])
const loading = ref(false)

const completedCount = computed(() => {
  return storageList.value.filter(item => item.submitted).length
})

const loadData = async () => {
  flAllName.value = route.query.flAllName || ''
  checkId.value = route.query.checkId || ''
  
  if (!flAllName.value) {
    ElMessage.warning('参数错误')
    return
  }
  
  loading.value = true
  
  try {
    const codeResponse = await request.post('/api/fl/selectFlDetailListStockTask', {
      flName: flAllName.value,
    })
    
    const flList = codeResponse.data.data?.data || []
    if (flList.length === 0) {
      storageList.value = []
      loading.value = false
      confirmZeroStock('未查询到该辅料在系统中的存在')
      return
    }
    
    const allStorageList = []
    
    for (const flItem of flList) {
      const flCode = flItem.flCode
      
      const storageResponse = await request.post('/api/fl/searchInventoryData', {
        flCode,
        materialType: 1
      })
      
      if (storageResponse.data.data) {
        const storages = storageResponse.data.data.data || []
        storages.forEach(storage => {
          storage.flCode = flCode
          storage.actualNumber = ''
          storage.submitted = false
        })
        allStorageList.push(...storages)
      }
    }
    
    if (allStorageList.length === 0) {
      storageList.value = []
      loading.value = false
      confirmZeroStock('未查询到该辅料在系统中的库位数据')
      return
    }
    
    storageList.value = allStorageList
  } catch (error) {
    ElMessage.error('查询库位信息失败')
    storageList.value = []
  } finally {
    loading.value = false
  }
}

const taskCompleted = ref(false)

const confirmZeroStock = (reason) => {
  ElMessageBox.confirm(
    `${reason}，是否确认辅料归零并完成盘点？`,
    '确认',
    {
      confirmButtonText: '确认归零',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      await request.post('/api/fl/completeCheckTask', {
        id: checkId.value,
        flAllName: flAllName.value,
        realNumber: 0,
        remark: reason,
        endTime: getDate()
      })
      ElMessage.success('盘点任务已完成')
      taskCompleted.value = true
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '完成盘点任务失败')
    }
  }).catch(() => {
    ElMessage.info('已取消')
  })
}

const completeCheckTask = async () => {
  ElMessageBox.confirm(
    '确认完成该辅料的盘点任务吗？',
    '确认',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const realNumber = storageList.value.reduce((sum, item) => {
        return sum + (item.actualNumber || 0)
      }, 0)
      
      const remark = storageList.value.map(item => {
        return `${item.storageCode}：${item.actualNumber || 0}`
      }).join(' | ')
      
      await request.post('/api/fl/completeCheckTask', {
        id: checkId.value,
        flAllName: flAllName.value,
        realNumber,
        remark,
        endTime: getDate()
      })
      ElMessage.success('盘点任务已完成')
      taskCompleted.value = true
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '完成盘点任务失败')
    }
  }).catch(() => {
    ElMessage.info('已取消')
  })
}

const submitCheckItem = async (storage) => {
  if (!storage.actualNumber && storage.actualNumber !== 0) {
    ElMessage.warning('请输入实盘数量')
    return
  }
  
  ElMessageBox.confirm(
    `确认提交盘点数据吗？\n辅料：${flAllName.value}\n库位：${storage.storageCode}\n实盘数量：${storage.actualNumber}`,
    '确认',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      await request.post('/api/fl/submitCheck', {
          storageCode: storage.storageCode,
          flCode: storage.flCode,
          realNumber: storage.actualNumber,
          storageNumber: storage.storageNumber,
          createTime: getDate(),
          createOperator: localStorage.getItem('nickname')
        })
      ElMessage.success('盘点提交成功')
      storage.submitted = true
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '提交失败')
    }
  }).catch(() => {
    ElMessage.info('已取消')
  })
}

const goBack = () => {
  router.back()
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.pda-check-detail {
  width: 375px;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 15px;
  box-sizing: border-box;
  margin: 0 auto;
  overflow-x: hidden;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.back-button {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #409eff;
  font-size: 14px;
}

.back-button:hover {
  text-decoration: underline;
}

.title {
  font-size: 18px;
  font-weight: bold;
  margin: 0;
}

.empty {
  width: 60px;
}

.fl-info-card {
  background-color: #fff;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.fl-info-title {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.fl-info-value {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
}

.loading-content {
  text-align: center;
}

.loading-text {
  font-size: 14px;
  color: #909399;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.storage-container {
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.storage-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 15px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.header-text {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.progress {
  font-size: 12px;
  color: #409eff;
}

.storage-list {
  padding: 10px;
}

.storage-item {
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 10px;
  transition: all 0.2s;
}

.storage-item.completed {
  border-color: #e8f5e9;
  background-color: #fafafa;
}

.item-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.item-index {
  width: 24px;
  height: 24px;
  background-color: #409eff;
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  flex-shrink: 0;
}

.storage-item.completed .item-index {
  background-color: #67C23A;
}

.fl-code {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.item-body {
  background-color: #f9fafb;
  border-radius: 6px;
  padding: 10px;
  margin-bottom: 10px;
}

.info-row {
  display: flex;
  margin-bottom: 6px;
  font-size: 13px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-row .label {
  color: #909399;
  width: 70px;
  flex-shrink: 0;
}

.info-row .value {
  color: #303133;
  flex: 1;
}

.item-footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.input-group {
  display: flex;
  align-items: center;
}

.input-label {
  font-size: 13px;
  color: #606266;
  margin-right: 8px;
}

.actual-input {
  flex: 1;
}

.submit-btn {
  width: 100%;
}

.all-completed {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #67c23a;
  font-size: 14px;
  padding: 20px;
  border-top: 1px dashed #e4e7ed;
  margin-top: 10px;
}

.completed-status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.empty-result {
  background-color: #fff;
  padding: 40px 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: center;
  align-items: center;
}

@media (max-width: 768px) {
  .pda-check-detail {
    padding: 10px;
  }
  
  .storage-item {
    padding: 10px;
  }
}
</style>
