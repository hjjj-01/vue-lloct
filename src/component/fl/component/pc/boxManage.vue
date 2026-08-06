<template>
    <div id="box">
       <!-- 装箱明细 -->
        <div class="main-box">
            <div class="operate-box">
                <div class="title">操作</div>
                <div>
                    <el-button :loading="loading" @click="getOrderList">查询记录</el-button>
                    <el-button :loading="loading" @click="refresh()">重置条件</el-button>
                    <el-button :loading="loading" @click="handleTuningWave()">调波普达</el-button>
                    <!-- <el-button @click="Export()">导出</el-button> -->
                </div>
                <hr>
                <div class="title">查询条件</div>
                <el-row :gutter="24">
                    <el-col :span="4" >
                        <el-input v-model="inputData.flBoxCode" placeholder="请输入箱编号" @keyup.enter="getOrderList"> </el-input>
                    </el-col>
                    <!-- <el-col :span="4" >
                        <el-input v-model="inputData.flAllName" placeholder="请输入辅料名称"> </el-input>
                    </el-col> -->
                    <!-- <el-col :span="8">日期范围：
                        <el-date-picker
                           v-model="rangeDate"
                           type="datetimerange"
                           range-separator="--"
                           start-placeholder="开始日期"
                           end-placeholder="结束日期"
                           value-format="YYYY-MM-DD HH:mm:ss"
                        /> 
                    </el-col> -->
                    <!-- <el-col :span="4">来源环节:
                        <el-select v-model="inputData.commitType">
                            <el-option label="质检" value="QCDH">质检</el-option>
                            <el-option label="打包" value="DBDH">打包</el-option>
                        </el-select>
                    </el-col> -->
                    <!-- <el-col :span="2">是否禁用:
                        <el-switch
                            v-model="orderStatus"
                            active-text="否"
                            inactive-text="是"
                            inline-prompt
                        />
                    </el-col> -->
                </el-row>
                
            </div>

            <div class="table-box" >
                <div class="title">装箱汇总表</div>
                <div>
                    <el-table border :data="tableData" @selection-change="SelectRowList" max-height="500" :row-class-name="tableRowClassName"> 
                        <el-table-column type="index"  fixed label="#" width="60px" />
                        <el-table-column type="selection" width="40px" fixed/>

                        <el-table-column show-overflow-tooltip label="箱号" width="160px" prop="flBoxCode" fixed >
                            <template #default="scope">
                                <span style="color: #409EFF;cursor: pointer" @click="handleClick(scope.row)">
                                    {{scope.row.flBoxCode}}
                                </span>
                            </template>
                        </el-table-column>
                        <el-table-column show-overflow-tooltip label="辅料总类" width="140px" prop="flType" />
                        <el-table-column show-overflow-tooltip label="辅料总数量" width="140px" prop="allNum"/>
                        <el-table-column show-overflow-tooltip label="登记时间" width="280px" prop="createTime"/>
                        <el-table-column show-overflow-tooltip label="是否调波" width="140px" prop="isTuning"/>

                    </el-table>
                    <el-pagination
                        :current-page="pageNum"
                        :page-size="pageSize"
                        :total="total"
                        layout="total, prev, pager, next"
                        @current-change="handlePageChange"
                    />
                    </div>
            </div>
           
        </div>
       <div class="right-box">
            <div>
                <div class="title">操作：</div>
                <div class="operate-box-right">
                    <el-button @click="completeDel()">删除</el-button>
                    <el-button >修改</el-button>
                    <el-button >新增</el-button>
                </div>
            </div>
            <div>
                <div>订单详情</div>
                <el-table border :data="tableItemDate" @selection-change="SelectRowDel" max-height="710" > 
                    <el-table-column type="index"  fixed label="#" width="60px" />
                    <el-table-column type="selection" width="40px" fixed/>
                    <el-table-column show-overflow-tooltip label="辅料编号" width="120px" prop="flCode" fixed/>  
                    <el-table-column show-overflow-tooltip label="辅料名称" width="250px" prop="flAllName" />
                    <el-table-column show-overflow-tooltip label="数量" width="100px" prop="flNumber" />
                </el-table>
                
            </div>
       </div>
        <el-dialog
            title="调波"
            v-model="TuningWaveDialogVisible"
            width="300px"
        >   
        车牌号：
            <el-input v-model="TuningWaveData.ticketNumber" placeholder="请输入货车 车牌号"></el-input>
            <template #footer>
                <el-button type="primary" @click="TuningWave()">确认</el-button>
            </template>
        </el-dialog>
        
    </div>
</template>
<script setup>
    // 按sku查询，sku绑定款号
    import { ref } from 'vue';
    import axios, { all } from 'axios';
    import { ElMessage } from 'element-plus';
    import * as XLSX from 'xlsx';
    import request from '@/js/request.js';
    import getDate from '@/js/getDate';


    const inputData = ref({
        flBoxCode:'',
        flAllName:'',
        // person:'',
        // createTime:'',
        // statusTime:'',
        // commitType:'',
        // complete:'',
    })
    const TuningWaveData = ref({
        ticketNumber:'',
    })
    const exportData = ref([])
    const tableData = ref([{}]);
    // const orderStatus = ref(false);
    const tableItemDate = ref([{}])
    // const rangeDate = ref([]);
    const TuningWaveDialogVisible = ref(false);

    const pageNum = ref(1)
    const pageSize = ref(200)
    const total = ref(0)
    const storageCheck = ref({
        flBoxCode: '',
    });//保存查询的箱号

    const loading = ref(false); // 加载状态
        
    const selectedRowList = ref([]);
    const selectedRowDel = ref([]); 
    const SelectRowList = (selection) =>{
        selectedRowList.value = selection;
        console.log(selectedRowList.value)
    }
    const SelectRowDel = (selection) =>{
        selectedRowDel.value = selection;
        console.log(selectedRowDel.value)
        console.log(storageCheck.value)
    }
    const getOrderList = () => {
        loading.value = true;
        // if(rangeDate.value.length !== 0){
        //     inputData.value.statusTime = rangeDate.value[1];
        //     inputData.value.createTime = rangeDate.value[0];
        // }
        inputData.value.pageNum = pageNum.value;
        inputData.value.pageSize = pageSize.value;
        // if(orderStatus.value){
        //     inputData.value.complete = '0';
        // }else{
        //     inputData.value.complete = '1';
        // }
        console.log(inputData.value);
        // request.post('https://www.lspuda.top/api/fl/checkBoxList',inputData.value)
        request.post('https://www.lspuda.top/api/fl/checkBoxList',inputData.value)
        .then(res => {
            ElMessage.success('查询成功');
            tableData.value = res.data.data.data.map(item => ({
                ...item,
                isTuning: item.isTuning === 1 ? '是' : '否',
            }));
            total.value = res.data.data.total;
            console.log(res.data);
            loading.value = false;
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
            loading.value = false;

        })
    }

    
    const handleClick = (row) => {
        console.log(row);
        request.post('https://www.lspuda.top/api/fl/checkBoxDetail',{
            flBoxCode: row.flBoxCode,
        })
        .then(res => {
            storageCheck.value = {
                flBoxCode: row.flBoxCode,
            }
            tableItemDate.value = res.data.data
            
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    
    const refresh = () => {
        // rangeDate.value = [];
        inputData.value.flBoxCode = '';
        // inputData.value.createTime = '';
        // inputData.value.statusTime = '';
        // inputData.value.commitType = '';
    }
    //SKU禁用
    const completeDel = () => {
        if(selectedRowDel.value.length === 0){
            ElMessage.error('请选择要删除的SKU/FN');
            return;
        }
        if(selectedRowDel.value.length > 1){
            ElMessage.error('只能选择单个SKU/FN');
            return;
        }
        loading.value = true;
        request.post('https://www.lspuda.top/api/fl/deleteBoxDetail',{
            flBoxCode: storageCheck.value.flBoxCode,
            flCode: selectedRowDel.value[0].flCode,
        },{
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            ElMessage.success('删除成功');
            handleClick(storageCheck.value);
            getOrderList();
            loading.value = false;
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
            loading.value = false;
        })
    }

    const Export = () => {
        loading.value = true;

        if(rangeDate.value.length !== 0){
            inputData.value.statusTime = rangeDate.value[1];
            inputData.value.createTime = rangeDate.value[0];
        }else{
            ElMessage.error("请选择时间段")
            loading.value = false
            return
        }
        axios.post('https://www.lspuda.top/api/repair/checkExportList',inputData.value,{
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            ElMessage.success('查询成功');
            exportData.value = res.data.data
            console.log(res.data);
            loading.value = false;
            const exportDatas = exportData.value.map(item => ({
                '订单号': item.orderNo,
                '登记人':item.person,
                'fn码':item.sku,
                '数量':item.commitNum,
                '登记时间': item.createTime,

            }));
            const ws = XLSX.utils.json_to_sheet(exportDatas);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
            XLSX.writeFile(wb, '异常登记记录.xlsx');
            })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
            loading.value = false;

        })
        
    }
    const handlePageChange = (page) => {
        pageNum.value = page
        getOrderList()
    }
    const handleTuningWave = () =>{
        if(selectedRowList.value.length === 0){
            ElMessage.error('请选择要调波普达的箱号');
            return;
        }
        TuningWaveDialogVisible.value = true;

        
    }
    const TuningWave = () => {
        if(TuningWaveData.value.ticketNumber === ''){
            ElMessage.error('请输入车牌号');
            return;
        }
        TuningWaveData.value.accessories = selectedRowList.value.map(item => item.flBoxCode)
        TuningWaveData.value.createTime = getDate();
        TuningWaveData.value.operator = localStorage.getItem('nickname');
        console.log(TuningWaveData.value)
        request.post('https://www.lspuda.top/api/fl/tuningWave',TuningWaveData.value)
        .then(res => {
            ElMessage.success('调波单创建成功');
            TuningWaveDialogVisible.value = false;
            getOrderList();
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }

    // 为调波为是的行添加特殊样式
    const tableRowClassName = ({ row }) => {
        if (row.isTuning === '是') {
            return 'tuning-row';
        }
        return '';
    }
</script>
<style scoped>
    #box{
        width: 100%;
        height: 91vh;
        text-align: center;
        display: flex;
        flex-direction: row;
        justify-content: start;
        align-items: start;
        /* background-color: #0955a1; */
    }
   
    .main-box {
        flex: 1;
        margin-left: 20px; /* 适当减小边距，增加紧凑感 */
        display: flex;
        flex-direction: column;
        gap: 16px; 
        text-align: left;
        height: 80vh;
    }

    /* 通用高级卡片样式 */
    .operate-box, .check-box, .table-box {
        background-color: #ffffff !important; /* 统一白色底色 */
        border: 1px solid #e2e8f0 !important; /* 极细边框 */
        border-radius: 12px !important; /* 统一大圆角 */
        padding: 20px !important;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05); /* 轻量阴影 */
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
    .check-box .el-row {
        align-items: flex-end; 
    }

    /* 标签文字样式 */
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

    /* 分页器美化 */
    .el-pagination {
        margin-top: 20px;
        justify-content: flex-end; /* 居右对齐 */
    }

    /* 自定义表格内的订单号高亮 */
    .order-no-span {
        color: #409EFF;
        font-weight: 600;
        text-decoration: none;
        transition: color 0.2s;
    }

    .order-no-span:hover {
        color: #79bbff;
    }

    /* 滚动条整体美化 */
    :deep(.el-table__body-wrapper::-webkit-scrollbar) {
        width: 6px;
    }
    :deep(.el-table__body-wrapper::-webkit-scrollbar-thumb) {
        background-color: #e2e8f0;
        border-radius: 10px;
    }
    
    /* 调波为是的行样式 */
    :deep(.tuning-row) {
        background-color: #dae6cc !important;
    }
    
    /* 调波为是的行悬停样式 */
    :deep(.tuning-row:hover > td) {
        background-color: #d2d4d0 !important;
    }
    .right-box {
    height: 91vh; 
    margin-left: 24px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: stretch; /* 让内部表格撑满宽度 */
    
    /* 核心：改掉生硬的背景色和边框 */
    background-color: #ffffff;
    border: 1px solid #e2e8f0; 
    border-radius: 12px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
    transition: all 0.3s ease;
    box-sizing: border-box;
}

/* 操作区域标题排版 */
.right-box > div:first-child {
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 1px solid #f1f5f9;
}

/* 详情标题样式优化 */
.right-box .title {
    font-size: 16px;
    font-weight: 600;
    color: #1e293b;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
}

/* 蓝色小装饰条（高级感来源） */
.right-box .title::before {
    content: "";
    display: inline-block;
    width: 4px;
    height: 16px;
    background-color: #409EFF;
    border-radius: 2px;
    margin-right: 8px;
}
.operate-box-right{
    display: flex;
    gap: 20px;
    margin-bottom: 0;
}



/* 详情表格美化 */
.right-box .el-table {
    border-radius: 8px;
    overflow: hidden; /* 圆角修边 */
    border: none !important;
}

/* 修改表格头部背景色，使其更精致 */
.right-box :deep(.el-table th.el-table__cell) {
    background-color: #f8fafc !important;
    color: #64748b;
    font-weight: 600;
    font-size: 13px;
    height: 44px;
}

/* 单元格样式 */
.right-box :deep(.el-table .el-table__cell) {
    padding: 8px 0;
    border-bottom: 1px solid #f1f5f9;
}

/* 鼠标悬停行高亮颜色 */
.right-box :deep(.el-table--enable-row-hover .el-table__body tr:hover > td) {
    background-color: #f0f9ff !important;
}

/* 按钮样式微调 */
.right-box .el-button {
    width: 100%; /* 侧边栏按钮建议撑满，更具点击感 */
    margin-top: 10px;
    border-radius: 6px;
    font-weight: 500;
    letter-spacing: 1px;
    transition: all 0.2s;
}

/* 删除按钮特定样式 */
.right-box .el-button--default:hover {
    color: #f56c6c;
    border-color: #fab6b6;
    background-color: #fef2f2;
}

/* 针对滚动条的精致化处理（WebKit浏览器） */
.right-box :deep(.el-table__body-wrapper::-webkit-scrollbar) {
    width: 6px;
}
.right-box :deep(.el-table__body-wrapper::-webkit-scrollbar-thumb) {
    background-color: #e2e8f0;
    border-radius: 10px;
}
.right-box :deep(.el-table__body-wrapper::-webkit-scrollbar-track) {
    background-color: transparent;
}


</style>
