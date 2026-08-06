<template>
    <div class="pda-container">
        <div class="fixed-header">
            <div class="input-group">
                <el-input 
                    ref="codeInput" 
                    v-model="input.flCode" 
                    placeholder="扫描/输入辅料编码" 
                    @keyup.enter="CodetoName"
                    size="small"
                ></el-input>
                <div v-if="message" class="message-info">{{message}}</div>
                
                <el-input 
                    ref="numberInput" 
                    v-model="input.flNumber" 
                    placeholder="请输入数量" 
                    @input="handleNumberInput"
                    @keyup.enter="handleSubmit" 
                    size="small"
                ></el-input>
            </div>

            <div class="button-group">
                <el-button type="primary" size="small" @click="handleSubmit">装箱</el-button>
                <el-button type="warning" size="small" @click="handleQuit">撤销</el-button>
                <el-button type="success" size="small" @click="handleCancel">完成</el-button>
            </div>
            
            <div class="last-box">上一箱：{{boxCode || '无'}}
                <span style="margin-left: 175px;">
                    <el-switch v-model="materialType" active-text="辅料" inactive-text="面料" />
                </span>
            </div>
        </div>

        <div class="table-wrapper">
            <el-table :data="tableData" height="70%" border stripe size="small">
                <el-table-column prop="flCode" label="编码" min-width="120"></el-table-column>
                <el-table-column prop="flNumber" label="数量" width="80" type="number"></el-table-column>
            </el-table>
        </div>
    </div>
</template>
<script setup>
import { ref, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import axios, { Axios } from 'axios'

const input = ref({
    flCode: '',
    flNumber: ''
})
const tableData = ref([])
const message = ref('')
const codeInput = ref(null)
const numberInput = ref(null)

const handleNumberInput = (value) => {
    input.value.flNumber = value.replace(/[^\d]/g, '')
}

const CodetoName = () => {
    request.post('https://www.lspuda.top/api/fl/pda/codetoName', {
        flCode: input.value.flCode,
        materialType: materialType.value ? 1 : 0
    }).then(res => {
        message.value = res.data.data
        ElMessage.success('查询辅料编码成功')
        // 自动聚焦到数量输入框
        if (numberInput.value) {
                numberInput.value.focus()
            }
    }).catch(err => {
        message.value = err.response.data.message || err.message
        ElMessage.error('查询辅料编码失败')
    })
}

// 装箱
const handleSubmit = () => {
    if (!input.value.flCode ) {
        ElMessage.error('辅料编码不能为空')
        return
    }
    tableData.value.push({
        flCode: input.value.flCode,
        flNumber: input.value.flNumber
    })
    input.value.flCode = ''
    input.value.flNumber = ''
    message.value = ''
}

const getDate = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();
    const minute = date.getMinutes();
    const second = date.getSeconds();
    
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}
const boxCode = ref('')
const materialType = ref(true) // true: 辅料, false: 面料
// 完成装箱
const handleCancel = () => {
    const date = getDate()
    request.post('https://www.lspuda.top/api/fl/pda/commitBox', {
        flList: tableData.value,
        createTime: date,
        materialType: materialType.value ? 1 : 0
    }).then(res => {
        boxCode.value = res.data.data
        ElMessage.success(`装箱成功，箱号为${boxCode.value}`)
        // 清空数据
        tableData.value = []
        message.value = ''
        input.value.flCode = ''
        input.value.flNumber = ''
    }).catch(err => {
        ElMessage.error('装箱失败')
    })
}

const handleQuit = () => {
    tableData.value = tableData.value.slice(0, -1)
}
</script>
<style scoped>
/* 强制充满屏幕，禁止外层滚动 */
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
    flex-shrink: 0; /* 防止头部被压缩 */
    background: #fff;
    padding: 10px;
    border-radius: 4px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.input-group .el-input {
    margin-bottom: 8px; /* 缩小间距 */
}

.message-info {
    font-size: 12px;
    color: #409eff;
    background: #ecf5ff;
    padding: 4px 8px;
    margin-bottom: 8px;
    border-radius: 4px;
    border: 1px solid #d9ecff;
}

.button-group {
    display: flex;
    gap: 4px;
    margin-bottom: 8px;
}

.button-group .el-button {
    flex: 1;
    padding: 8px 0; /* 适配PDA点击 */
}

.last-box {
    font-size: 12px;
    color: #666;
    margin-bottom: 4px;
}

/* 核心：表格区域自动填充剩余高度 */
.table-wrapper {
    flex-grow: 1; 
    margin-top: 8px;
    background: #fff;
    border-radius: 4px;
    overflow: hidden; /* 必须，否则table会撑开容器 */
}

/* 针对 PDA 窄屏微调 Element Plus 样式 */
:deep(.el-table .cell) {
    padding: 0 4px;
    font-size: 12px;
}
</style>