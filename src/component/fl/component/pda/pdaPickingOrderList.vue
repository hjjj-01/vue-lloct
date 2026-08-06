<template>
  <div class="pda-page">
    <div class="page-header">
      <div class="back-btn" @click="goBack">
        <span class="back-icon">←</span>
      </div>
      <h2 class="page-title">拣货单拣货</h2>
      <div class="refresh-btn" @click="getPickingOrders">
        <span class="refresh-icon">↻</span>
      </div>
    </div>

    <div class="search-bar">
      <el-input 
        v-model="searchNo" 
        placeholder="搜索拣货单号" 
        class="search-input"
        @keyup.enter="getPickingOrders"
      />
      <el-button type="primary" @click="getPickingOrders">搜索</el-button>
    </div>

    <div class="order-list" v-if="pickingOrders.length > 0">
      <div 
        v-for="order in pickingOrders" 
        :key="order.id" 
        class="order-card"
        @click="goToPicking(order)"
      >
        <div class="order-header">
          <span class="order-no">拣货单号：{{ order.pickingNo }}</span>
          <span class="status-tag" :class="getStatusClass(order.complete)">{{ getStatusText(order.complete) }}</span>
        </div>
        <div class="order-header">
          <span class="order-no">款号：{{ order.targetStyle }}（{{ order.count }}）</span>
        </div>
         <div class="order-header">
          <span class="order-no">厂家：{{ order.factory }}</span>
        </div>
        <div class="order-info">
          <div class="info-item">派单时间：{{ order.pickTime }}</div>
        </div>
      </div>
    </div>

    <div class="empty-state" v-else>
      <p class="empty-text">暂无拣货单</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'

const router = useRouter()
const searchNo = ref('')
const pickingOrders = ref([])

const getPickingOrders = () => {
  request.post('/api/fl/pda/getPickingOrderByUserId', {
    userId: localStorage.getItem('userId'),
    pickingNo: searchNo.value
  })
  .then(res => {
    pickingOrders.value = res.data.data || []
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取拣货单失败')
  })
}

const getStatusText = (complete) => {
  const statusMap = {
    '2': '未开始',
    '3': '拣货中',
    '4': '已完成'
  }
  return statusMap[complete] || '未知'
}

const getStatusClass = (complete) => {
  const classMap = {
    '2': 'status-pending',
    '3': 'status-picking',
    '4': 'status-done'
  }
  return classMap[complete] || ''
}

const goToPicking = (order) => {
  if (order.status === '2' || order.status === '3') {
    ElMessage.warning('该拣货单状态不允许拣货')
    return
  }
  router.push(`/pda/pickingDetail/${order.id}`)
}

const goBack = () => {
  router.push('/pda')
}

onMounted(() => {
  getPickingOrders()
})
</script>

<style scoped>
.pda-page {
  min-height: 100vh;
  background-color: #f0f2f5;
  padding-bottom: 20px;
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

.back-btn, .refresh-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.back-icon, .refresh-icon {
  font-size: 18px;
  color: #606266;
}

.page-title {
  font-size: 16px;
  font-weight: 600;
  margin: 0;
}

.search-bar {
  background-color: #fff;
  margin: 12px;
  padding: 12px;
  border-radius: 8px;
  display: flex;
  gap: 12px;
}

.search-input {
  flex: 1;
}

.order-list {
  padding: 0 12px;
}

.order-card {
  background-color: #fff;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.order-no {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.status-tag {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.status-pending {
  background-color: #fdf6ec;
  color: #e6a23c;
}

.status-picking {
  background-color: #ecf5ff;
  color: #409eff;
}

.status-done {
  background-color: #f0f9eb;
  color: #67c23a;
}




.order-info {
  padding: 8px 0;
  border-top: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.info-item {
  font-size: 13px;
  color: #606266;
  margin-bottom: 6px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}

.operator {
  font-size: 12px;
  color: #909399;
}

.arrow {
  font-size: 16px;
  color: #c0c4cc;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
}

.empty-text {
  font-size: 14px;
  color: #909399;
}
</style>