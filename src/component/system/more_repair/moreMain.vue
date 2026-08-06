<template>
    <div class="box">
       
        <div class="main-box">
            <div class="operate-box">
                <div class="title">操作</div>
                <div>
                    <el-button :loading="loading" @click="getOrderList">查询记录</el-button>
                    <el-button :loading="loading" @click="refresh()">重置条件</el-button>
                    <el-button :loading="loading" @click="complete()">完成</el-button>
                    <el-button @click="Export()">导出</el-button>
                </div>
                <hr>
                <div class="title">查询条件</div>
                <el-row :gutter="24">
                    <el-col :span="8">日期范围：
                        <el-date-picker
                           v-model="rangeDate"
                           type="datetimerange"
                           range-separator="--"
                           start-placeholder="开始日期"
                           end-placeholder="结束日期"
                           value-format="YYYY-MM-DD HH:mm:ss"
                        /> 
                    </el-col>
                   <el-col :span="4">订单号:
                        <el-input v-model="inputData.orderNo" placeholder="请输入订单号"> </el-input>
                    </el-col>
                    <el-col :span="4">来源环节:
                        <el-select v-model="inputData.commitType">
                            <el-option label="质检" value="QCDH">质检</el-option>
                            <el-option label="打包" value="DBDH">打包</el-option>

                        </el-select>
                    </el-col>
                    <el-col :span="2">是否禁用:
                        <el-switch
                            v-model="orderStatus"
                            active-text="否"
                            inactive-text="是"
                            inline-prompt
                        />
                    </el-col>
                </el-row>
                
            </div>

            <div class="table-box" >
                <div class="title">订单统计表</div>
                <div>
                    <el-table border :data="tableData" @selection-change="SelectRowList" max-height="440"> 
                        <el-table-column type="index"  fixed label="#" width="60px" />
                        <el-table-column type="selection" width="40px" fixed/>

                        <el-table-column show-overflow-tooltip label="订单号" width="200px" prop="orderNo" fixed>
                            <template #default="scope">
                                <span 
                                    style="color: #409EFF; cursor: pointer;" 
                                    @click="checkItems(scope.row)"
                                >
                                    {{ scope.row.orderNo }}
                                </span>
                            </template>
                        </el-table-column>
                        <el-table-column show-overflow-tooltip label="登记人" width="200px" prop="person" />
                        <el-table-column show-overflow-tooltip label="总数量" width="120px" prop="allNum"/>
                        <el-table-column show-overflow-tooltip label="登记时间" width="280px" prop="createTime"/>
                        <el-table-column show-overflow-tooltip label="登记环节" width="160px" prop="commitType"/>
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
                <el-button @click="completeDel()">删除</el-button>
            </div>
            <div>
                <div>订单详情</div>
                <el-table border :data="tableItemDate" @selection-change="SelectRowDel" max-height="400" > 
                    <el-table-column type="index"  fixed label="#" width="60px" />
                    <el-table-column type="selection" width="40px" fixed/>
                    <el-table-column show-overflow-tooltip label="SKU/FN" width="200px" prop="sku" fixed/>  
                    <el-table-column show-overflow-tooltip label="数量" width="100px" prop="commitNum" />
                </el-table>
                
            </div>
       </div>
        
        
    </div>
</template>
<script setup>
    // 按sku查询，sku绑定款号
    import { ref } from 'vue';
    import axios, { all } from 'axios';
    import { ElMessage } from 'element-plus';
    import * as XLSX from 'xlsx';
    const inputData = ref({
        orderNo:'',
        person:'',
        createTime:'',
        statusTime:'',
        commitType:'',
        complete:'',
    })
    const exportData = ref([])
    const tableData = ref([{
       
    }]);
    const orderStatus = ref(false);
    const tableItemDate = ref([{}])
    const rangeDate = ref([]);

    const pageNum = ref(1)
    const pageSize = ref(200)
    const total = ref(0)
    const storageCheck = ref({
        orderNo: '',
        commitType: '',
    });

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
    }
    const getOrderList = () => {
        loading.value = true;
        if(rangeDate.value.length !== 0){
            inputData.value.statusTime = rangeDate.value[1];
            inputData.value.createTime = rangeDate.value[0];
        }
        inputData.value.pageNum = pageNum.value;
        inputData.value.pageSize = pageSize.value;
        if(orderStatus.value){
            inputData.value.complete = '0';
        }else{
            inputData.value.complete = '1';
        }
        console.log(inputData.value);
        axios.post('/api/repair/checkMoreList',inputData.value,{
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            ElMessage.success('查询成功');
            tableData.value = res.data.data.list.map(item => {

                if(item.commitType=="QCDH"){
                    item.commitType= '质检'
                }else if(item.commitType=="DBDH"){
                    item.commitType='打包'
                }else{
                    item.commitType='短出'
                }

                return item;
            });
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

    const checkItems = (row) => {
        console.log(row);
        axios.post('/api/repair/checkMoreDetail',{
            orderNo: row.orderNo,
            commitType:row.commitType
        },{headers:{'Content-Type': 'application/json'}})
        .then(res => {
            storageCheck.value = {
                orderNo: row.orderNo,
                commitType:row.commitType,
                allNum:row.allNum,
            }
            tableItemDate.value = res.data.data.map(item => ({
                sku: item.sku,
                commitNum: item.commitNum,
            }));
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    //订单禁用
    const complete = () => {
        loading.value = true;
        axios.post('/api/repair/completeMore',selectedRowList.value,{
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            ElMessage.success('禁用成功');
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
    const refresh = () => {
        rangeDate.value = [];
        inputData.value.orderNo = '';
        inputData.value.createTime = '';
        inputData.value.statusTime = '';
        inputData.value.commitType = '';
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
        axios.post('/api/repair/completeDelMore',{
            orderNo: storageCheck.value.orderNo,
            sku: selectedRowDel.value[0].sku,
            allNum: storageCheck.value.allNum,
            commitType: storageCheck.value.commitType
        },{
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            ElMessage.success('删除成功');
            checkItems(storageCheck.value);
            getOrderList();
            storageCheck.value.allNum --;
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
        axios.post('/api/repair/checkExportList',inputData.value,{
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
</script>
<style scoped>
    .box{
        width: 100%;
        height: 8vh;
        text-align: center;
        display: flex;
        flex-direction: row;
        justify-content: start;
        align-items: start;
        background-color: #f8fafc;
    }
   
    .main-box {
        flex: 1; /* 自动占据剩余空间 */
        margin-left: 20px; /* 适当减小边距，增加紧凑感 */
        display: flex;
        flex-direction: column;
        gap: 16px; /* 模块之间的间距 */
        text-align: left;
        height: 84vh;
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
    .right-box {
    height: calc(98.3vh - 70px); /* 撑满高度，减去上下margin */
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
