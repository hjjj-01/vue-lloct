<template>
  <div class="layout">
    <!-- 左侧菜单 -->
    <div class="sidebar">
      <div class="logo">
        辅料管理系统后台
      </div>

      <el-menu
        @select="handleSelect"
        :default-active="$route.path"
        background-color="#1f2d3d"
        text-color="#c0c4cc"
        active-text-color="#409EFF"
        class="menu"
      >
        <!-- 出库管理 -->
        <el-sub-menu index="/Main/outbound">
          <template #title>
            <el-icon><Goods /></el-icon>
            <span>出库管理</span>
          </template>
          <!-- <el-menu-item index="/Main/picking">
            <span>拣货管理（旧）</span>
          </el-menu-item> -->
          <el-menu-item index="/Main/originOrderManage">
            <span>生产单管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/outStorageOrderManage">
            <span>出库单管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/pickingOrderManage">
            <span>拣货单管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/collectOrderManage">
            <span>集货单管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/deliveryOrderManage">
            <span>发货单管理</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 入库管理 -->
        <el-sub-menu index="/Main/inbound">
          <template #title>
            <el-icon><Tickets /></el-icon>
            <span>入库管理</span>
          </template>
          <el-menu-item index="/Main/storageOrderQuery">
            <span>入库单管理</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 异常管理 -->
        <el-sub-menu index="/Main/exception">
          <template #title>
            <el-icon><QuestionFilled /></el-icon>
            <span>异常管理</span>
          </template>
          <el-menu-item index="/Main/exceptionManage">
            <span>入库异常管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/outboundExceptionManage">
            <span>出库异常管理</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 库存管理 -->
        <el-sub-menu index="/Main/inventory">

          <template #title>
            <el-icon><Box /></el-icon>
            <span>库存管理</span>
          </template>
           <el-menu-item index="/Main/stockTakeManage">
            <span>盘点管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/accessoriesInventoryManage">
            <span>辅料库位库存</span>
          </el-menu-item>
           <el-menu-item index="/Main/inventoryFlow">
            <span>辅料库存流水</span>
          </el-menu-item>
          <el-menu-item index="/Main/fabricInventoryManage">
            <span>面料库位库存</span>
          </el-menu-item>
          <el-menu-item index="/Main/boxInventoryManage">
            <span>装箱库存</span>
          </el-menu-item>
          <el-menu-item index="/Main/boxManage">
            <span>装箱明细</span>
          </el-menu-item>
         
         
        </el-sub-menu>

        <!-- 基础数据管理 -->
        <el-sub-menu index="/Main/basic">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>基础数据管理</span>
          </template>
          <el-menu-item index="/Main/accessoriesBase">
            <span>辅料管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/positionManage">
            <span>库位管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/userManage">
            <span>用户管理</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 压包管理 -->
        <!-- <el-sub-menu index="/Main/packing">
          <template #title>
            <el-icon><DataLine /></el-icon>
            <span>压包管理</span>
          </template>
          <el-menu-item index="/Main/packing/maintenance">
            <span>维护记录</span>
          </el-menu-item>
          <el-menu-item index="/Main/packing/materials">
            <span>配件管理</span>
          </el-menu-item>
          <el-menu-item index="/Main/packing/machine">
            <span>压包机管理</span>
          </el-menu-item>
        </el-sub-menu> -->

      </el-menu>
    </div>

    <!-- 右侧内容区 -->
    <div class="main">
      <div class="header">
        <div class="header-title">{{ $route.name }}</div>
        <div class="user-info">
          <div class="nickname">{{ nickname }}</div>
          <el-dropdown @command="handleCommand" class="logout-dropdown">
            <el-button type="text" class="user-button">
              <el-icon class="user-icon"><UserFilled /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout" class="dropdown-item">
                  <el-icon class="dropdown-icon"><SwitchButton /></el-icon>
                  <span>退出登录</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div class="content">
        
        <router-view />
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  Menu as IconMenu,
  Location,Van,Tickets,Document,Memo,
  UserFilled, SwitchButton,Box,List,DataLine,
  Goods,Setting,QuestionFilled
} from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { computed } from 'vue'
import { ElMessage } from 'element-plus'

const router = useRouter()

const handleSelect = (index) => {
    router.replace(index)
}

const nickname = computed(() => {
  return localStorage.getItem("nickname")
})

const handleCommand = (command) => {
  if (command === 'logout') {
    localStorage.removeItem('nickname')
    localStorage.removeItem('token')
    ElMessage.success('退出登录成功')
    router.push('/login')
  }
}
</script>

<style scoped>
/* 整体布局 */
.layout {
  display: flex;
  width: 100vw;
  height: 98vh;
  background-color: #f5f7fa;
}

/* 左侧 */
.sidebar {
  width: 220px;
  min-width: 220px;
  max-width: 220px;
  background-color: #1f2d3d;
  color: #fff;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}

.logo {
  height: 40px;
  line-height: 40px;
  text-align: center;
  font-size: 16px;
  font-weight: bold;
  border-bottom: 1px solid #2d3a4b;
}

.menu {
  border-right: none;
}

/* 右侧区域 */
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* 顶部栏 */
.header {
  height: 40px;
  background-color: #fff;
  display: flex;
  align-items: center;
  padding: 0 20px;
  font-size: 18px;
  font-weight: 500;
  border-bottom: 1px solid #ebeef5;
  justify-content: space-between;
}

.header-title {
  color: #303133;
}

/* 用户信息区域 */
.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
  position: relative;
}

.nickname {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
  background: #f5f7fa;
  padding: 4px 12px;
  border-radius: 16px;
  border: 1px solid #e4e7ed;
  transition: all 0.3s ease;
}

.nickname:hover {
  background: #ecf5ff;
  border-color: #d9ecff;
  color: #409EFF;
}

.user-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  transition: all 0.3s ease;
  border: 1px solid #e4e7ed;
}

.user-button:hover {
  background: #ecf5ff;
  border-color: #409EFF;
  color: #409EFF;
  transform: scale(1.1);
}

.user-icon {
  font-size: 18px;
}

/* 下拉菜单样式 */
.logout-dropdown {
  position: relative;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  transition: all 0.3s ease;
}

.dropdown-item:hover {
  background: #ecf5ff;
  color: #409EFF;
}

.dropdown-icon {
  font-size: 14px;
}

/* 内容区 */
.content {
  flex: 1;
  padding: 20px;
  /* overflow: auto; */
}

/* 响应式设计 */
@media (max-width: 768px) {
  .sidebar {
    width: 60px;
    min-width: 60px;
    max-width: 60px;
  }
  
  .logo {
    font-size: 12px;
  }
  
  .menu span {
    display: none;
  }
  
  .header {
    padding: 0 10px;
  }
  
  .header-title {
    font-size: 16px;
  }
  
  .nickname {
    font-size: 12px;
    padding: 2px 8px;
  }
}
</style>
