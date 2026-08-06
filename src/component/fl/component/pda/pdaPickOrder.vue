<template>
    <div class="pda-container">
        <div class="fixed-header">
            <div class="title-bar">
                <el-button class="back-btn" @click="goBack">返回</el-button>
                <h2>辅料取单回单</h2>
            </div>

            <div class="type-selector">
                <el-switch 
                    v-model="orderType" 
                    active-text="回单" 
                    inactive-text="取单" 
                />
            </div>

            <div class="input-group">
                <el-input 
                    ref="orderInput" 
                    v-model="input.pickingNo" 
                    :placeholder="orderType ? '扫描/输入拣货单号(回单)' : '扫描/输入拣货单号(取单)'" 
                    @keyup.enter="handleSubmit"
                    class="large-input"
                ></el-input>
            </div>

            <div class="info-row">
                <div class="info-item">
                    <span class="label">拣货人：</span>
                    <span class="value">{{ pickingOperator }}</span>
                </div>
            </div>

            <div class="button-group">
                <el-button type="primary" class="large-btn" @click="handleSubmit">{{ orderType ? '确认回单' : '确认取单' }}</el-button>
            </div>

            <div v-if="errorMsg" class="error-info">{{ errorMsg }}</div>
        </div>

        <div class="table-wrapper">
            <el-table :data="pickingList" height="100%" border stripe v-loading="loading">
                <el-table-column type="index" label="#" width="50" align="center"></el-table-column>
                <el-table-column prop="pickingNo" label="拣货单号" min-width="100"></el-table-column>
                <el-table-column prop="startTime" label="取单时间" min-width="120"></el-table-column>
            </el-table>
        </div>
    </div>
</template>

<script setup>
import { ref, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'
import getDate from '@/js/getDate.js'

const router = useRouter()

const input = ref({
    pickingNo: ''
})

const orderType = ref(false)
const pickingOperator = ref('')
const errorMsg = ref('')
const pickingList = ref([])
const orderInput = ref(null)
const loading = ref(false)

const goBack = () => {
    router.push('/pda')
}

const getList = () => {
    loading.value = true
    request.post('/api/fl/getPickingList', {
        complete: 2,
        pickingOperator: pickingOperator.value
    }).then(res => {
        pickingList.value = res.data.data.data || []
        loading.value = false
    }).catch(err => {
        console.error('获取列表失败:', err)
        loading.value = false
    })
}


const handleSubmit = () => {
    const pickingNo = input.value.pickingNo.trim()
    if (!pickingNo) {
        ElMessage.warning('请输入拣货单号')
        nextTick(() => {
            orderInput.value?.focus()
        })
        return
    }

    errorMsg.value = ''
    
    const complete = orderType.value ? 3 : 2
    const completeText = orderType.value ? '回单' : '取单'

    request.post('/api/fl/pda/pickOrder', {
        pickingNo: pickingNo,
        complete: complete,
        pickingOperator: pickingOperator.value,
        startTime: getDate()
    }).then(res => {
        ElMessage.success(`${completeText}成功`)
        
        input.value.pickingNo = ''
        getList()
        nextTick(() => {
            orderInput.value?.focus()
        })
    }).catch(err => {
        errorMsg.value = err.response?.data?.message || err.message || `${completeText}失败`
        ElMessage.error(errorMsg.value)
    })
}

onMounted(() => {
    pickingOperator.value = localStorage.getItem('nickname') || '未知用户'
    getList()
})
</script>

<style scoped>
.pda-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 95vw;
    margin: 0 auto;
    padding: 10px;
    box-sizing: border-box;
    background-color: #eaedf0;
    overflow: hidden;
}

.fixed-header {
    flex-shrink: 0;
    background: #fff;
    padding: 15px;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    margin-bottom: 10px;
}

.title-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 15px;
    position: relative;
}

.back-btn {
    position: absolute;
    left: 0;
    padding: 8px 16px;
    font-size: 14px;
}

.title-bar h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: #303133;
}

.type-selector {
    display: flex;
    justify-content: center;
    margin-bottom: 15px;
}

:deep(.large-input) {
    width: 100%;
}

:deep(.large-input .el-input__wrapper) {
    height: 45px;
}

:deep(.large-input .el-input__inner) {
    height: 45px;
    font-size: 15px;
    line-height: 45px;
    padding: 0 15px;
}

.input-group {
    margin-bottom: 15px;
}

.info-row {
    display: flex;
    justify-content: space-between;
    padding: 10px 15px;
    background: #f8fafc;
    border-radius: 6px;
    margin-bottom: 15px;
}

.info-item {
    font-size: 14px;
}

.info-item .label {
    color: #64748b;
}

.info-item .value {
    color: #303133;
    font-weight: 500;
}

.button-group {
    display: flex;
    gap: 10px;
}

:deep(.large-btn) {
    flex: 1;
    height: 45px;
    font-size: 16px;
    font-weight: 600;
    border-radius: 6px;
}

.error-info {
    font-size: 14px;
    color: #f56c6c;
    background: #fef0f0;
    padding: 10px 15px;
    margin-top: 10px;
    border-radius: 4px;
    border: 1px solid #fde2e2;
    text-align: center;
}

.table-wrapper {
    flex-grow: 1;
    background: #fff;
    border-radius: 8px;
    overflow: hidden;
}

:deep(.el-table .cell) {
    padding: 10px 8px;
    font-size: 13px;
}

:deep(.el-table th) {
    font-size: 13px;
    padding: 12px 8px;
    background-color: #f8fafc;
}

.type-pick {
    background-color: #e8f5e9;
    color: #2e7d32;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 12px;
}

.type-return {
    background-color: #fff3e0;
    color: #e65100;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 12px;
}
</style>
