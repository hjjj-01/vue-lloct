<template>
  <div class="pda-page">
    <div class="page-header">
      <div class="back-btn" @click="goBack">
        <span class="back-icon">←</span>
      </div>
      <h2 class="page-title">发货单集货</h2>
      <div class="refresh-btn" @click="getDeliveryOrders">
        <span class="refresh-icon">↻</span>
      </div>
    </div>

    <div class="search-bar">
      <el-input 
        v-model="searchNo" 
        placeholder="搜索发货单号" 
        class="search-input"
        @keyup.enter="getDeliveryOrders"
      />
      <el-button type="primary" @click="getDeliveryOrders">搜索</el-button>
    </div>

    <div class="order-list" v-if="deliveryOrders.length > 0">
      <div 
        v-for="order in deliveryOrders" 
        :key="order.id" 
        class="order-card"
        @click="goToCollect(order)"
      >
        <div class="order-header">
          <span class="order-no">发货单号：{{ order.shipCode }}</span>
          
        </div>
        <div class="order-info">
          <div class="info-item">创建时间：{{ order.createTime }}</div>
        </div>
      </div>
    </div>

    <div class="empty-state" v-else>
      <p class="empty-text">暂无发货单</p>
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
const deliveryOrders = ref([])

const getDeliveryOrders = () => {
  request.post('/api/fl/getDeliveryOrderList', {
    pageNum: 1,
    pageSize: 20,
    complete:1
  })
  .then(res => {
    deliveryOrders.value = res.data.data.data || []
  })
  .catch(err => {
    ElMessage.error(err.response.data.message || err.message || '获取发货单失败')
  })
}

const getStatusText = (status) => {
  const statusMap = {
    '0': '待集货',
    '1': '集货中',
    '2': '已完成',
    '3': '已取消'
  }
  return statusMap[status] || '未知'
}

const getStatusClass = (status) => {
  const classMap = {
    '0': 'status-pending',
    '1': 'status-processing',
    '2': 'status-completed',
    '3': 'status-canceled'
  }
  return classMap[status] || ''
}

const goToCollect = (order) => {
  if (order.status === '2' || order.status === '3') {
    ElMessage.warning('该发货单状态不允许集货')
    return
  }
  router.push(`/pda/deliveryCollect/${order.id}`)
}

const goBack = () => {
  router.push('/pda')
}

onMounted(() => {
  getDeliveryOrders()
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
