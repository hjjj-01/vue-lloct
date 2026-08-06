<template>
    <div class="pda-container">
        <div class="fixed-header">
            <div class="input-group">
                <el-input
                    ref="skuInput"
                    v-model="input.skuCode"
                    placeholder="扫描/输入SKU"
                    @keyup.enter="handleSkuEnter"
                    :loading="validating"
                    class="large-input"
                ></el-input>
                <div v-if="skuInfo" class="sku-info">
                    <span class="sku-name">{{ skuInfo.name }}</span>
                </div>
                <div v-if="errorMsg" class="error-info">{{ errorMsg }}</div>
            </div>

            <div class="button-group">
                <el-button type="danger" @click="handleUndo" class="large-btn">撤销</el-button>
                <el-button type="success" @click="handleSubmit" class="large-btn">提交打包</el-button>
            </div>

            <div class="summary-bar">
                已登记 <strong>{{ tableData.length }}</strong> 种SKU，总计 <strong>{{ totalQuantity }}</strong> 件
            </div>
            
            <div class="input-group">
                <el-input
                    ref="totalWeightInput"
                    v-model="totalWeightInputValue"
                    type="number"
                    placeholder="请输入总重量"
                    step="0.01"
                    class="large-input"
                ></el-input>
            </div>
        </div>

        <div class="table-wrapper">
            <el-table :data="tableData" height="100%" border stripe size="small">
                <el-table-column type="index" label="#" width="40" align="center"></el-table-column>
                <el-table-column prop="sku" label="SKU编码" width="180"></el-table-column>
                <el-table-column prop="skuNumber" label="数量" width="100" align="center"></el-table-column>
            </el-table>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'
import axios from 'axios'

const input = ref({
    skuCode: ''
})

const tableData = ref([])
const skuInfo = ref(null)
const errorMsg = ref('')
const skuInput = ref(null)
const totalWeightInput = ref(null)
const totalWeightInputValue = ref('')
const validating = ref(false)

const totalQuantity = computed(() => {
    return tableData.value.reduce((sum, item) => sum + (item.skuNumber || 0), 0)
})

//sku验证
const handleSkuEnter = () => {
    const code = input.value.skuCode.trim()
    if (!code) {
        ElMessage.warning('请输入SKU编码')
        return
    }

    // 限制只能输入一种SKU
    if (tableData.value.length > 0 && tableData.value[0].sku !== code) {
        ElMessage.warning('只能输入一种SKU，请先撤销当前SKU')
        return
    }

    errorMsg.value = ''
    skuInfo.value = null
    validating.value = true

    axios.post('/api/Orders/validateSku', {
        sku: code
    }).then(res => {
        const data = res.data.data
        if (data === '该SKU不存在') {
            errorMsg.value = '未找到该SKU信息'
            ElMessage.error("该SKU不存在")
            return
        }
        skuInfo.value = {
            name: data
        }

        const existingIndex = tableData.value.findIndex(item => item.sku === code)
        if (existingIndex >= 0) {
            tableData.value[existingIndex].skuNumber += 1
            ElMessage.success(`${code} 数量 +1（当前 ${tableData.value[existingIndex].skuNumber} 件）`)
        } else {
            tableData.value.push({
                sku: code,
                skuNumber: 1
            })
            ElMessage.success(`${code} 已登记`)
        }
        input.value.skuCode = ''
        nextTick(() => {
            skuInput.value?.focus()
        })
    }).catch(err => {
        errorMsg.value = err.response?.data?.message || err.message || 'SKU验证失败'
        ElMessage.error(errorMsg.value)
    }).finally(() => {
        validating.value = false
    })
}

const handleUndo = () => {
    if (tableData.value.length === 0) {
        ElMessage.warning('无记录可撤销')
        return
    }
    const removed = tableData.value.pop()
    ElMessage.success(`已撤销 ${removed.sku}`)
    nextTick(() => {
        skuInput.value?.focus()
    })
}

const handleSubmit = () => {
    if (tableData.value.length === 0) {
        ElMessage.warning('请先登记SKU')
        return
    }
    
    if (!totalWeightInputValue.value.trim()) {
        ElMessage.warning('请输入总重量')
        totalWeightInput.value?.focus()
        return
    }
    
    // 把总重量添加到 tableData 的每一项里
    const dataToSubmit = tableData.value.map(item => ({
        ...item,
        totalWeight: totalWeightInputValue.value
    }))
    
    axios.post('/api/Orders/commitPackSku', 
        dataToSubmit
    ).then(res => {
        ElMessage.success(res.data.message || '打包提交成功')
        tableData.value = []
        totalWeightInputValue.value = ''
        skuInfo.value.name = res.data.data
    }).catch(err => {
        ElMessage.error(err.response?.data?.message || err.message || '打包提交失败')
    })
}
</script>

<style scoped>
.pda-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    padding: 8px;
    box-sizing: border-box;
    background-color: #f5f7fa;
    overflow: hidden;
}

.fixed-header {
    flex-shrink: 0;
    background: #fff;
    padding: 12px;
    border-radius: 6px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.input-group {
    margin-bottom: 10px;
}

.input-group .el-input {
    margin-bottom: 8px;
}

:deep(.large-input) {
    font-size: 14px;
}

:deep(.large-input .el-input__wrapper) {
    height: 38px;
}

:deep(.large-input .el-input__inner) {
    height: 38px;
    font-size: 14px;
    line-height: 38px;
    padding: 0 12px;
}

.sku-info {
    font-size: 14px;
    color: #67c23a;
    background: #f0f9eb;
    padding: 8px 12px;
    margin-bottom: 8px;
    border-radius: 4px;
    border: 1px solid #e1f3d8;
    display: flex;
    gap: 12px;
}

.sku-name {
    font-weight: 600;
}

.error-info {
    font-size: 14px;
    color: #f56c6c;
    background: #fef0f0;
    padding: 8px 12px;
    margin-bottom: 8px;
    border-radius: 4px;
    border: 1px solid #fde2e2;
}

.button-group {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
}

:deep(.large-btn) {
    flex: 1;
    height: 38px;
    font-size: 14px;
    font-weight: 500;
}

.summary-bar {
    font-size: 14px;
    color: #606266;
    background: #f5f7fa;
    padding: 10px 12px;
    border-radius: 4px;
    text-align: center;
    margin-bottom: 10px;
}

.summary-bar strong {
    color: #409eff;
}

.table-wrapper {
    flex-grow: 1;
    margin-top: 8px;
    background: #fff;
    border-radius: 6px;
    overflow: hidden;
}

:deep(.el-table .cell) {
    padding: 8px 6px;
    font-size: 14px;
}

:deep(.el-table th) {
    font-size: 14px;
    padding: 10px 6px;
}
</style>