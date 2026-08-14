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
                unique-opened
            >
                <el-sub-menu
                    v-for="category in visibleMenuCategories"
                    :key="category.title"
                    :index="category.title"
                >
                    <template #title>
                        <span class="category-icon">{{ category.icon }}</span>
                        <span class="category-title">{{ category.title }}</span>
                    </template>
                    <el-menu-item
                        v-for="menu in category.items"
                        :key="menu.path"
                        :index="menu.path"
                    >
                        <span>{{ menu.name }}</span>
                    </el-menu-item>
                </el-sub-menu>
            </el-menu>
        </div>

        <div class="main">
            <div class="header">
                <div class="header-title">{{ $route.name }}</div>
                <div class="header-actions">
                    <span class="current-user">
                        当前用户：{{ currentUserName }}
                    </span>
                    <el-button link type="primary" @click="logout">
                        退出登录
                    </el-button>
                </div>
            </div>

            <div class="content">
                <router-view />
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
    clearPermissions,
    hasPagePermission,
    hasPermission
} from '@/utils/permission.js'


const router = useRouter()
const currentUserName = ref(
    localStorage.getItem('nickname')
    || localStorage.getItem('userName')
    || '当前用户'
)

const menuCategories = ref([
    {
        title: '出库模块',
        items: [
            { path: '/system/btocMain', name: 'C单拣货主页' },
            { path: '/system/btocMaining', name: 'C单拣货记录表' },
            { path: '/system/pdaPackSkuRecord', name: 'PDA打包记录' },
            { path: '/system/outLendMain', name: '出库借用登记后台' },
            { path: '/system/repackMain', name: '预压核验后台' },
            { path: '/system/PDrepairMain', name: '车工返工后台' },
            { path: '/system/YYrepairMain', name: '雅艺车工返工后台' },
            { path: '/system/examAdmin', name: '考试管理后台' },
            { path: '/system/storageRecordMain', name: '库位登记后台' },
            { path: '/system/exceptionMain', name: '异常登记后台' },
            { path: '/system/repairMain', name: '不良操作后台' },
        ]
    },
    {
        title: '入库模块',
        items: [
            { path: '/system/moreMain', name: '多货后台' },
            { path: '/system/fullInspectionHandoverAdmin', name: '全检交接后台' },
        ]
    },
    {
        title: '工具模块',
        items: [
            { path: '/system/lendMain', name: '外借登记后台' },
            { path: '/system/qaCrawlMain', name: 'QA不良爬取' },
            { path: '/system/hrMain', name: '面试后台' },
            { path: '/system/feishuTest', name: '飞书接口测试' },
            { path: '/system/timingProjects', name: '计时项目管理' },
            { path: '/system/timingSummary', name: '计时汇总' },
            { path: '/system/timingPeople', name: '提交人管理' },
            { path: '/system/userManage', name: '用户管理' },
            { path: '/system/permissionManage', name: '权限管理', permission: 'system:auth:manage' }
        ]
    }
])

//控制是否渲染菜单
const visibleMenuCategories = computed(() => menuCategories.value
    .map(category => ({
        ...category,
        items: category.items.filter(item =>
            hasPagePermission(item.path)
            && (!item.permission || hasPermission(item.permission))
        )
    }))
    .filter(category => category.items.length > 0)
)

const handleSelect = (index) => {
    router.replace(index)
}

const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('nickname')
    localStorage.removeItem('userId')
    localStorage.removeItem('userName')
    clearPermissions()
    currentUserName.value = '当前用户'
    router.replace('/system/login')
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
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
}

.category-icon {
    margin-right: 8px;
    font-size: 16px;
}

.category-title {
    font-weight: 600;
    font-size: 14px;
}

/* 子菜单标题样式 */
:deep(.el-sub-menu__title) {
    color: #e0e0e0 !important;
    font-weight: 600;
}

:deep(.el-sub-menu__title:hover) {
    background-color: #2d3a4b !important;
}

/* 子菜单展开内容背景 */
:deep(.el-menu) {
    background-color: #1a2734 !important;
}

/* 移动端折叠时隐藏分类图标和文字 */
@media (max-width: 768px) {
    .menu .category-icon {
        display: inline !important;
        margin-right: 0;
        font-size: 18px;
    }
}

/* 自定义滚动条样式 */
.menu::-webkit-scrollbar {
    width: 6px;
}

.menu::-webkit-scrollbar-track {
    background: #1f2d3d;
}

.menu::-webkit-scrollbar-thumb {
    background: #3a4a5c;
    border-radius: 3px;
}

.menu::-webkit-scrollbar-thumb:hover {
    background: #4a5a6c;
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

.header-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-left: auto;
}

.current-user {
    color: #606266;
    font-size: 14px;
    white-space: nowrap;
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
