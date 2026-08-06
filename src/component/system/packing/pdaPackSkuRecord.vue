<template>
    <div class="pdaPackSku">
        <div class="main-box">
            <div class="operate-box">
                <div class="title">操作</div>
                <div>
                    <el-button :loading="loading" @click="getList">查询记录</el-button>
                    <el-button :loading="loading" @click="refresh()">重置条件</el-button>
                    <el-button :loading="loading" @click="Export()">导出</el-button>
                </div>
                <hr>
                <div class="title">查询条件</div>
                <el-row :gutter="24">
                    <el-col :span="6"> 
                       <el-input v-model="inputData.sku" placeholder="请输入SKU" @keyup.enter="getList"></el-input>
                    </el-col>
                    <!-- <el-col :span="6"> 
                       <el-input v-model="inputData.sku" placeholder="请输入SKU" @keyup.enter="getList"></el-input>
                    </el-col> -->
                </el-row>
            </div>

            <div class="table-box">
                <div class="title">PDA打包记录表</div>
                <div>
                    <el-table border :data="tableData" max-height="450">
                        <el-table-column type="index" label="#" width="60px" />
                        <el-table-column show-overflow-tooltip label="箱号" prop="boxCode" width="180px" />
                        <el-table-column show-overflow-tooltip label="SKU" prop="sku" width="180px" />
                        <el-table-column show-overflow-tooltip label="商品名称" prop="skuName" width="220px" />
                        <el-table-column show-overflow-tooltip label="数量" prop="skuNumber" width="120px" />
                        <el-table-column show-overflow-tooltip label="总重量" prop="totalWeight" width="140px" />
                        <!-- <el-table-column show-overflow-tooltip label="提交时间" prop="createTime" width="200px" /> -->
                        <el-table-column show-overflow-tooltip label="操作人" prop="operator" width="120px" />
                    </el-table>
                    <div class="pagination-bar">
                        <span class="page-size-label">每页显示：</span>
                        <el-select v-model="pageSize" @change="handlePageSizeChange" class="page-size-select">
                            <el-option :value="20" label="20条" />
                            <el-option :value="50" label="50条" />
                            <el-option :value="100" label="100条" />
                            <el-option :value="200" label="200条" />
                        </el-select>
                        <el-pagination
                            :current-page="pageNum"
                            :page-size="pageSize"
                            :total="total"
                            layout="total, prev, pager, next"
                            @current-change="handlePageChange"
                            class="pagination"
                        />
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import * as XLSX from 'xlsx';
import request from '@/js/request.js';

const inputData = ref({
    sku: '',
})
const tableData = ref([{}]);
const exportData = ref([]);
const rangeDate = ref([]);
const pageNum = ref(1)
const pageSize = ref(50)
const total = ref(0)
const loading = ref(false);

const getList = () => {
    loading.value = true;
    if (rangeDate.value.length !== 0) {
        inputData.value.endTime = rangeDate.value[1];
        inputData.value.startTime = rangeDate.value[0];
    }
    inputData.value.pageNum = pageNum.value;
    inputData.value.pageSize = pageSize.value;
    console.log(inputData.value);
    request.post('/api/Orders/pdaPackSkuRecord', inputData.value)
        .then(res => {
            ElMessage.success('查询成功');
            tableData.value = res.data.data.list || [];
            total.value = res.data.data.total || 0;
            console.log(res.data);
            loading.value = false;
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message || '查询失败');
            loading.value = false;
        })
}

const refresh = () => {
    rangeDate.value = [];
    inputData.value.sku = '';
    inputData.value.startTime = '';
    inputData.value.endTime = '';
}

const handlePageChange = (page) => {
    pageNum.value = page
    getList()
}

const handlePageSizeChange = () => {
    pageNum.value = 1
    getList()
}

const Export = () => {
    loading.value = true;
    inputData.value.pageNum = 1;
    inputData.value.pageSize = 99999;
    request.post('/api/Orders/pdaPackSkuRecord', inputData.value)
        .then(res => {
            ElMessage.success('导出成功');
            exportData.value = res.data.data.list || [];
            const exportDatas = exportData.value.map(item => ({
                '箱号': item.boxCode,
                'SKU': item.sku,
                '商品名称': item.skuName,
                '数量': item.skuNumber,
                '总重量': item.totalWeight,
                '提交时间': item.createTime,
                '操作人': item.operator,
            }));
            const ws = XLSX.utils.json_to_sheet(exportDatas);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'PDA打包记录');
            XLSX.writeFile(wb, 'PDA打包记录.xlsx');
            loading.value = false;
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message || '导出失败');
            loading.value = false;
        })
}
</script>

<style scoped>
.pdaPackSku {
    width: 100%;
    height: 84vh;
    text-align: center;
    display: flex;
    flex-direction: row;
    justify-content: start;
    align-items: start;
}

.main-box {
    flex: 1;
    margin-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    text-align: left;
    height: 70vh;
}

/* 通用高级卡片样式 */
.operate-box, .table-box {
    background-color: #ffffff !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 12px !important;
    padding: 20px !important;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    box-sizing: border-box;
    width: 100% !important;
}

/* 标题样式：带蓝色装饰条 */
.main-box .title {
    font-size: 16px;
    font-weight: 600;
    color: #1e293b;
    margin-bottom: 16px;
    padding: 0;
    display: flex;
    align-items: center;
}

.operate-box .title::before {
    content: "";
    display: inline-block;
    width: 4px;
    height: 16px;
    background-color: #409EFF;
    border-radius: 2px;
    margin-right: 8px;
}

/* 分割线美化 */
hr {
    border: none;
    border-top: 1px solid #f1f5f9;
    margin: 20px 0;
}

/* 操作区域按钮排列 */
.operate-box > div:nth-child(2) {
    display: flex;
    gap: 12px;
    margin-bottom: 0;
}

/* 覆盖 Element Plus 按钮默认边距 */
.operate-box .el-button {
    margin: 0 !important;
    border-radius: 6px;
    font-weight: 500;
}

/* 查询条件表单对齐 */
.el-col {
    color: #64748b;
    font-size: 14px;
}

/* 表格区域美化 */
.table-box {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.table-box .el-table {
    max-width: 1200px;
}

/* 表头深度美化 */
:deep(.el-table th.el-table__cell) {
    background-color: #f8fafc !important;
    color: #475569;
    font-weight: 600;
}

/* 分页栏样式 */
.pagination-bar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 20px;
}

.page-size-label {
    font-size: 14px;
    color: #64748b;
}

.page-size-select {
    width: 100px;
}

/* 分页器美化 */
.pagination {
    margin-top: 0;
}

/* 滚动条整体美化 */
:deep(.el-table__body-wrapper::-webkit-scrollbar) {
    width: 6px;
}
:deep(.el-table__body-wrapper::-webkit-scrollbar-thumb) {
    background-color: #e2e8f0;
    border-radius: 10px;
}
</style>