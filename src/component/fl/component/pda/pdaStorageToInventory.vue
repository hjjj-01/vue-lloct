<template>
  <div class="pda-inventory">
    <div class="header">
      <div class="back-button" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回</span>
      </div>
      <h1 class="title">库存查询辅料</h1>
      <div class="back-button" @click="goShelving">
        <span>上架</span>
        <el-icon><ArrowRight /></el-icon>
      </div>
      <!-- <div class="empty"></div> -->
      
    </div>
    
    <div class="search-container">
      <el-form :model="searchForm" :inline="true" class="search-form" @submit.native.prevent>
        <el-form-item label="库位编码">
          <el-input 
            v-model="searchForm.storageCode" 
            placeholder="扫描/输入库位编码" 
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
        </el-form-item>
      </el-form>
    </div>
    
    <div v-if="loading" class="loading-container">
      <el-loading :fullscreen="false" text="查询中..." />
    </div>
    
    <div v-else-if="inventoryData.length > 0" class="result-container">
      <h2 class="result-title">查询结果</h2>
      <el-table :data="inventoryData" border stripe >
        <el-table-column prop="flCode" label="辅料编码" width="90" />
        <el-table-column prop="flAllName" label="辅料名称" width="160" />
        <el-table-column prop="storageNumber" label="库存数量" width="90" />
      </el-table>
    </div>
    
    <div v-else-if="searched && inventoryData.length === 0" class="empty-result">
      <el-empty description="未找到库存信息" />
    </div>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'
import { ArrowRight } from 'lucide-vue-next'

const router = useRouter()

const searchForm = ref({
  flCode: ''
})

const inventoryData = ref([])
const loading = ref(false)
const searched = ref(false)

const handleSearch = async () => {
  if (!searchForm.value.storageCode) {
    ElMessage.warning('请输入库位编码')
    return
  }
  
  loading.value = true
  searched.value = true
  
  try {
    const response = await request.post('/api/fl/searchInventoryData', {
      storageCode: searchForm.value.storageCode,
      materialType: 1
    })
    
    if (response.data.data) {
      inventoryData.value = response.data.data.data
    } else {
      inventoryData.value = []
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '查询失败')
    inventoryData.value = []
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.back()
}
const goShelving = () => {
  router.replace('/pda/accessoriesShelving')
}


</script>

<style scoped>
.pda-inventory {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
  box-sizing: border-box;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30px;
}

.back-button {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #409eff;
  font-size: 16px;
}

.back-button:hover {
  text-decoration: underline;
}

.title {
  font-size: 20px;
  font-weight: bold;
  margin: 0;
}

.empty {
  width: 60px;
}

.search-container {
  background-color: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.search-form .el-form-item {
  margin-right: 10px;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
}

.result-container {
  background-color: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.result-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 15px;
  color: #303133;
}

.empty-result {
  background-color: #fff;
  padding: 40px 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.button-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.back-home-button {
  width: 150px;
  height: 40px;
  font-size: 16px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .pda-inventory {
    padding: 10px;
  }
  
  .search-container {
    padding: 15px;
  }
  
  .result-container {
    padding: 15px;
  }
  
  .search-form {
    flex-direction: column;
    align-items: stretch;
  }
  
  .search-form .el-form-item {
    margin-right: 0;
    margin-bottom: 10px;
  }
  
  .back-home-button {
    width: 200px;
  }
}
</style>
