<template>
    <div class="pda-container">
        <div  v-if="route.path === '/pda'">
          <div class="pda-header" @click="goBack">
              <h1 class="title">PDA 操作中心</h1>
              <div class="status-bar">
                  <span class="dot"></span> {{ nickname }}
              </div>
          </div>
          
          <div class="menu-content">
              <div class="category-section">
                  <h3 class="category-title">上下架</h3>
                  <div class="button-grid">
                      <div 
                      v-for="item in shelvingItems" 
                      :key="item.path" 
                      class="grid-item"
                      @click="navigateTo(item.path)"
                      >
                        <span class="label">{{ item.label }}</span>
                      </div>
                  </div>
              </div>
              <div class="category-section">
                  <h3 class="category-title">出库模块</h3>
                  <div class="button-grid">
                      <div 
                      v-for="item in outStorageItems" 
                      :key="item.path" 
                      class="grid-item"
                      @click="navigateTo(item.path)"
                      >
                        <span class="label">{{ item.label }}</span>
                      </div>
                  </div>
              </div>
              
              <div class="category-section">
                  <h3 class="category-title">查询</h3>
                  <div class="button-grid">
                      <div 
                      v-for="item in queryItems" 
                      :key="item.path" 
                      class="grid-item"
                      @click="navigateTo(item.path)"
                      >
                        <span class="label">{{ item.label }}</span>
                      </div>
                  </div>
              </div>
              
              <div class="category-section">
                  <h3 class="category-title">其他</h3>
                  <div class="button-grid">
                      <div 
                      v-for="item in otherItems" 
                      :key="item.path" 
                      class="grid-item"
                      @click="navigateTo(item.path)"
                      >
                        <span class="label">{{ item.label }}</span>
                      </div>
                      <div class="grid-item logout" @click="logout">
                        <span class="label">重新登录</span>
                      </div>
                  </div>
              </div>
          </div>
        </div>

            <div v-if="route.path !== '/pda'">
                <router-view />
            </div>
      </div>
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router'
import { ref } from 'vue'
import { Plus } from '@element-plus/icons-vue'


const router = useRouter()
const route = useRoute()
const nickname = ref( localStorage.getItem('nickname') || '用户')

const shelvingItems = [
  { label: '辅料上架', path: 'pda/accessoriesShelving'},
  { label: '入库单上架', path: 'pda/inStorageCodeShelving'},
  { label: '面料上架', path: 'pda/fabricShelving'},
  { label: '跺脚架上库位', path: 'pda/fabricBoxShelving'},
  { label: '辅料下架', path: 'pda/accessoriesDelist'},  
  { label: '面料下架', path: 'pda/fabricDelist'},
]
const outStorageItems = [
  { label: '拣货单拣货', path: 'pda/pickingOrderList'},
  { label: '拣货单绑定暂存区', path: 'pda/storageBind'},
  { label: '发货单集货', path: 'pda/deliveryOrderList'},
  { label: '发货', path: 'pda/delivery'},
]

const queryItems = [
  { label: '辅料查询库位', path: 'pda/inventoryToStorage'},
  { label: '库存查询辅料', path: 'pda/storageToInventory'},
  { label: '跺脚架查询面料', path: 'pda/fabricStorageToInventory'},
]

const otherItems = [
  { label: '打包装箱', path: 'pda/packing' },
  { label: '面料更新', path: 'pda/fabricUpdate'},
  { label: '取单回单', path: 'pda/pickOrder'},
  { label: '入库完成拍照', path: 'pda/storageComplete'},
  { label: '异常提报', path: 'pda/exceptionReport'},
  { label: '辅料盘点', path: 'pda/inventoryCheck'},
]

const navigateTo = (path) => {
  router.push(`/${path}`)
}

const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("nickname");
  window.location.replace('/PdaLogin');
}
</script>

<style scoped>
.pda-container {
  min-height: 100vh;
  background-color: #f0f2f5;
  color: #333;
}

.pda-header {
  background-color: #fff;
  padding: 16px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e4e7ed;
}

.title {
  font-size: 18px;
  margin: 0;
  font-weight: bold;
}

.status-bar {
  font-size: 12px;
  color: #67C23A;
  display: flex;
  align-items: center;
}

.dot {
  width: 6px;
  height: 6px;
  background-color: #67C23A;
  border-radius: 50%;
  margin-right: 4px;
}

.menu-content {
  padding: 16px;
}

.category-section {
  margin-bottom: 20px;
}

.category-title {
  font-size: 14px;
  font-weight: 600;
  color: #606266;
  margin-bottom: 10px;
  padding-left: 8px;
  border-left: 3px solid #409eff;
}

.button-grid {
  display: grid;
  grid-template-columns: repeat(4, 80px);
  gap: 12px;
}

.grid-item {
  background-color: #fff;
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
  transition: background-color 0.2s;
}

.logout {
  background-color: #5e5c5c;
  color: #fff;
}

.grid-item:active {
  background-color: #ecf5ff;
}

.label {
  font-size: 12px;
  font-weight: 500;
  text-align: center;
  padding: 0 4px;
}

@media (max-width: 768px) {
  .button-grid {
    grid-template-columns: repeat(3, 70px);
    gap: 10px;
  }
  
  .label {
    font-size: 11px;
  }
}
</style>