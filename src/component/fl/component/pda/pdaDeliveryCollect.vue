<template>
  <div class="pda-page">
    <div class="page-header">
      <div class="back-btn" @click="goBack">
        <span class="back-icon">←</span>
      </div>
      <h2 class="page-title">集货作业</h2>
      <div class="placeholder"></div>
    </div>

   
    <div class="progress-section">
      <div class="progress-info">
        <span>集货进度：{{ collectedCount }} / {{ pickingOrders.length }}</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
    </div>

    <div class="scan-section">
      <div class="section-title">扫描拣货单</div>
      <el-input 
        ref="pickingInput"
        v-model="input.pickingNo" 
        placeholder="扫描或输入拣货单号" 
        class="scan-input"
        @keyup.enter="scanPickingOrder"
        :disabled="isAllCollected"
      />
      <el-button 
        type="primary" 
        class="scan-btn"
        :disabled="isAllCollected"
        @click="scanPickingOrder"
      >
        确认扫描
      </el-button>
      <div v-if="scanError" class="error-info">{{ scanError }}</div>
    </div>

    <div class="items-list">
      <div class="section-title">拣货单列表</div>
      <el-table 
        :data="uniquePickingOrders" 
        border 
        class="picking-table"
        :row-class-name="getRowClass"
      >
        <el-table-column prop="pickingNo" label="拣货单号" />
        <el-table-column prop="storageCode" label="库位" >
          <template #default="scope">
            {{ scope.row.storageCode || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="scope">
            <el-tag 
              v-if="scope.row.isScanned" 
              type="success" 
              size="small"
            >已扫描</el-tag>
            <el-tag 
              v-else 
              type="warning" 
              size="small"
            >未扫描</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="storage-section" v-if="isAllCollected && !isBinded">
      <div class="section-title">绑定暂存库位</div>
      <el-input 
        ref="storageInput"
        v-model="input.storageCode" 
        placeholder="扫描或输入暂存库位编码" 
        class="scan-input"
      />
      <div class="button-group">
        <el-button type="success" class="bind-btn" @click="bindStorage">绑定暂存库位</el-button>
      </div>
    </div>

    <div class="bind-info" v-if="isBinded">
      <div class="bind-success">
        <span class="success-icon">✓</span>
        <span class="success-text">集货完成，已绑定暂存库位：{{ deliveryOrder?.storageCode }}</span>
      </div>
      <el-button type="primary" class="complete-btn" @click="goBack">返回列表</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'
import getDate from '@/js/getDate'

const router = useRouter()
const route = useRoute()

const deliveryOrder = ref(null)
const pickingOrders = ref([])
const uniquePickingOrders = ref([])
const input = ref({
  pickingNo: '',
  storageCode: ''
})
const scanError = ref('')
const pickingInput = ref(null)
const storageInput = ref(null)

const collectedCount = computed(() => {
  return uniquePickingOrders.value.filter(item => item.isScanned).length
})

const progressPercent = computed(() => {
  if (uniquePickingOrders.value.length === 0) return 0
  return Math.round((collectedCount.value / uniquePickingOrders.value.length) * 100)
})

const isAllCollected = computed(() => {
  return uniquePickingOrders.value.length > 0 && collectedCount.value === uniquePickingOrders.value.length
})

const isBinded = computed(() => {
  return deliveryOrder.value?.status === '2'
})

const getRowClass = ({ row }) => {
  return row.isScanned ? 'collected-row' : ''
}

const getDeliveryOrderDetail = () => {
  const deliveryId = route.params.id
  request.post('/api/fl/pda/getCollectOrderList', { id: deliveryId })
  .then(res => {
    const data = res.data.data
    if (Array.isArray(data)) {
      pickingOrders.value = data
    } else {
      deliveryOrder.value = data.order || {}
      pickingOrders.value = data.pickingOrders || []
    }
    aggregatePickingOrders()
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取发货单详情失败')
  })
}

const aggregatePickingOrders = () => {
  const seen = new Set()
  uniquePickingOrders.value = pickingOrders.value.filter(item => {
    if (seen.has(item.pickingNo)) {
      return false
    }
    seen.add(item.pickingNo)
    item.isScanned = false
    return true
  })
}

const scanPickingOrder = () => {
  const pickingNo = input.value.pickingNo.trim()
  if (!pickingNo) {
    ElMessage.warning('请输入拣货单号')
    nextTick(() => {
      pickingInput.value?.focus()
    })
    return
  }

  scanError.value = ''

  const targetOrder = uniquePickingOrders.value.find(item => item.pickingNo === pickingNo)
  if (!targetOrder) {
    scanError.value = '该拣货单不属于当前发货单'
    return
  }

  if (targetOrder.isScanned) {
    scanError.value = '该拣货单已完成集货'
    return
  }

  ElMessage.success('集货成功')
  targetOrder.isScanned = true
  input.value.pickingNo = ''
  
  nextTick(() => {
    pickingInput.value?.focus()
  })

  if (isAllCollected.value) {
    ElMessage.info('所有拣货单已集货完成，请绑定暂存库位')
    nextTick(() => {
      storageInput.value?.focus()
    })
  }
}

const bindStorage = () => {
  const storageCode = input.value.storageCode.trim()
  if (!storageCode) {
    ElMessage.warning('请输入暂存库位编码')
    nextTick(() => {
      storageInput.value?.focus()
    })
    return
  }

  request.post('/api/fl/pda/bindStorageForDelivery', {
    id: route.params.id,
    storageCode: storageCode,
    createOperator: localStorage.getItem('nickname'),
    createTime: getDate()
  })
  .then(res => {
    ElMessage.success('绑定成功')
    
    setTimeout(() => {
      goBack()
    }, 1500)
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '绑定失败')
  })
}

const goBack = () => {
  router.push('/pda/deliveryOrderList')
}

onMounted(() => {
  getDeliveryOrderDetail()
  nextTick(() => {
    pickingInput.value?.focus()
  })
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

.status-pending {
  background-color: #fff3e0;
  color: #e65100;
}

.status-processing {
  background-color: #e3f2fd;
  color: #1976d2;
}

.status-completed {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.status-canceled {
  background-color: #f5f5f5;
  color: #909399;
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

.scan-section, .storage-section {
  background-color: #fff;
  margin: 0 12px 12px;
  padding: 16px;
  border-radius: 8px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}

.scan-input {
  margin-bottom: 12px;
}

.scan-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
}

.error-info {
  font-size: 13px;
  color: #f56c6c;
  background: #fef0f0;
  padding: 10px 12px;
  margin-top: 12px;
  border-radius: 4px;
  border: 1px solid #fde2e2;
  text-align: center;
}

.items-list {
  padding: 0 12px;
}

.picking-table {
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
}

:deep(.collected-row) {
  background-color: #f0f9eb;
}

.button-group {
  margin-top: 12px;
}

.bind-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
}

.bind-info {
  background-color: #fff;
  margin: 12px;
  padding: 24px 16px;
  border-radius: 8px;
  text-align: center;
}

.bind-success {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}

.success-icon {
  font-size: 32px;
  color: #67c23a;
  margin-right: 12px;
}

.success-text {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.complete-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
}
</style>
