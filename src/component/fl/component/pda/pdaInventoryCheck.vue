<template>
  <div class="pda-check">
    <div class="header">
      <div class="back-button" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回</span>
      </div>
      <h1 class="title">辅料盘点</h1>
      <div class="user-info">{{ nickname }}</div>
    </div>
    
    <div v-if="loading" class="loading-container">
      <div class="loading-content">
        <span class="loading-text">查询中...</span>
      </div>
    </div>
    
    <div v-else-if="checkList.length > 0" class="list-container">
      <div class="list-header">
        <span class="header-text">盘点任务 ({{ checkList.length }}项)</span>
        <span class="progress">已完成 {{ completedCount }}/{{ checkList.length }}</span>
      </div>
      
      <div class="check-list">
        <div 
          v-for="(item, index) in checkList" 
          :key="item.id" 
          class="check-item"
          :class="{ completed: item.checkStatus === 1 }"
          @click="goToDetail(item)"
        >
          <div class="item-left">
            <span class="item-index">{{ index + 1 }}</span>
            <div class="item-info">
              <span class="item-name">{{ item.flAllName }}</span>
              <span class="item-status">{{ item.checkStatus === 1 ? '已盘点' : '未盘点' }}</span>
            </div>
          </div>
          <el-icon class="arrow-icon"><ArrowRight /></el-icon>
        </div>
      </div>
    </div>
    
    <div v-else-if="searched && checkList.length === 0" class="empty-result">
      <el-empty description="暂无盘点任务" />
    </div>
    
    <div v-else class="tips-container">
      <div class="tips">
        <el-icon><InfoFilled /></el-icon>
        <span>加载您的盘点任务中...</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onActivated } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, InfoFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'

const router = useRouter()

const checkList = ref([])
const loading = ref(false)
const searched = ref(false)

const nickname = computed(() => {
  return localStorage.getItem('nickname') || '用户'
})

const completedCount = computed(() => {
  return checkList.value.filter(item => item.checkStatus === 1).length
})

const getList = async () => {
  loading.value = true
  searched.value = true
  
  try {
    const response = await request.post('/api/fl/searchCheckByUserId', {
      userId: localStorage.getItem('userId')
    })
    
    if (response.data.code === 200 && response.data.data) {
      checkList.value = response.data.data || []
    } else {
      checkList.value = []
      ElMessage.info('暂无盘点任务')
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '查询失败')
    checkList.value = []
  } finally {
    loading.value = false
  }
}

const goToDetail = (item) => {
  router.push({
    path: '/pda/inventoryCheckDetail',
    query: {
      flAllName: item.flAllName,
      checkId: item.id
    }
  })
}

const goBack = () => {
  router.back()
}

onMounted(() => {
  getList()
})

onActivated(() => {
  getList()
})
</script>

<style scoped>
.pda-check {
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

.user-info {
  font-size: 12px;
  color: #606266;
  background: #fff;
  padding: 4px 10px;
  border-radius: 12px;
  border: 1px solid #e4e7ed;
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

.list-container {
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.list-header {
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

.check-list {
  padding: 10px;
}

.check-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 10px;
  transition: all 0.2s;
  cursor: pointer;
}

.check-item:hover {
  border-color: #409eff;
  background-color: #f5f7ff;
}

.check-item.completed {
  border-color: #e8f5e9;
  background-color: #fafafa;
}

.item-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  overflow: hidden;
}

.item-index {
  width: 28px;
  height: 28px;
  background-color: #409eff;
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: bold;
  flex-shrink: 0;
}

.check-item.completed .item-index {
  background-color: #67C23A;
}

.item-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  overflow: hidden;
  width: 0;
}

.item-name {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  overflow: hidden;
  word-break: break-all;
}

.item-status {
  font-size: 12px;
  color: #909399;
}

.check-item.completed .item-status {
  color: #67c23a;
}

.arrow-icon {
  font-size: 16px;
  color: #c0c4cc;
  flex-shrink: 0;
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

.tips-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
}

.tips {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #909399;
  font-size: 14px;
}

@media (max-width: 768px) {
  .pda-check {
    padding: 10px;
  }
  
  .check-item {
    padding: 10px;
  }
}
</style>
