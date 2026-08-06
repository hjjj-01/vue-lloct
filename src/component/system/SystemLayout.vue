<template>
    <div class="layout">
        <div class="sidebar">
            <div class="logo">
                整合管理系统
            </div>

            <el-menu
                @select="handleSelect"
                :default-active="$route.path"
                background-color="#1f2d3d"
                text-color="#c0c4cc"
                active-text-color="#409EFF"
                class="menu"
            >
                <el-menu-item v-for="menu in menuList" :key="menu.path" :index="menu.path">
                    <el-icon :size="18">{{ menu.icon }}</el-icon>
                    <span>{{ menu.name }}</span>
                </el-menu-item>
            </el-menu>
        </div>

        <div class="main">
            <div class="header">
                <div class="header-title">{{ $route.name }}</div>
            </div>

            <div class="content">
                <router-view />
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'


const router = useRouter()

const menuList = ref([
    { path: '/system/btocMain', name: 'C单拣货主页'},
    { path: '/system/btocMaining', name: 'C单拣货记录表' },
    { path: '/system/pdaPackSkuRecord', name: 'PDA打包记录'},
    { path: '/system/repairMain', name: '车工返工后台' },
    { path: '/system/YYrepairMain', name: '雅艺车工返工后台' },
    { path: '/system/moreMain', name: '多货后台' },
    { path: '/system/hrMain', name: '面试后台'},
    { path: '/system/examAdmin', name: '考试管理后台' },
    { path: '/system/lendMain', name: '外借登记后台' },
    { path: '/system/outLendMain', name: '出库借用登记后台' },
    { path: '/system/exceptionMain', name: '异常登记后台' },
    { path: '/system/repackMain', name: '预压核验后台' },
    { path: '/system/storageRecordMain', name: '库位登记后台' },
    { path: '/system/qaCrawlMain', name: 'QA不良爬取' },
    { path: '/system/feishuTest', name: '飞书接口测试' }
])

const handleSelect = (index) => {
    router.replace(index)
}
</script>

<style scoped>
.layout {
    display: flex;
    width: 100vw;
    height: 98vh;
    background-color: #f5f7fa;
}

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

.main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.header {
    height: 40px;
    background-color: #fff;
    display: flex;
    align-items: center;
    padding: 0 20px;
    font-size: 18px;
    font-weight: 500;
    border-bottom: 1px solid #ebeef5;
}

.header-title {
    color: #303133;
}

.content {
    flex: 1;
    padding: 20px;
    overflow: auto;
}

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
}
</style>