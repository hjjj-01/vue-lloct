<template>
    <div id="box">
       
        <div class="main-box">
            <div class="operate-box">
                <div class="title">操作</div>
                <div>
                    <el-button :loading="loading" @click="getOrderList">查询记录</el-button>
                    <el-button :loading="loading" @click="refresh()">重置条件</el-button>
                    <el-button @click="Export()">导出</el-button>
                </div>
            </div>
            <div class="check-box">
                <div class="title">查询条件</div>
                <el-row :gutter="24">
                    <el-col :span="8">日期范围
                        <el-date-picker
                           v-model="rangeDate"
                           type="datetimerange"
                           range-separator="--"
                           start-placeholder="开始日期"
                           end-placeholder="结束日期"
                           value-format="YYYY-MM-DD HH:mm:ss"
                        /> 
                    </el-col>
                    <el-col :span="3">sku:
                        <el-input v-model="inputData.sku" placeholder="请输入SKU"> </el-input>
                    </el-col>
                    <el-col :span="3">订单状态:
                        <el-select v-model="inputData.orderStatus">
                            <el-option label="可修复" value="可修">可修复</el-option>
                            <el-option label="不可修复" value="不可修">不可修复</el-option>

                        </el-select>
                    </el-col>
                    
                </el-row>
            </div>

            <div class="table-box" >
                <div class="title">表格</div>
                <div>
                    <el-table border :data="tableData" @selection-change="SelectRow" max-height="490"> 
                        <el-table-column type="index"  fixed label="#" width="60px" />
                        <el-table-column type="selection" width="40px" fixed/>
                        <el-table-column show-overflow-tooltip label="sku" width="160px" prop="sku" fixed/>
                        <el-table-column show-overflow-tooltip label="商品款号" width="280px" prop="shopName" />
                        <el-table-column show-overflow-tooltip label="登记时间" width="180px" prop="createTime"/>
                        <el-table-column show-overflow-tooltip label="异常数量" width="100px" prop="productNum"/>
                        <el-table-column show-overflow-tooltip label="是否可修" width="100px" prop="orderStatus"/>
                        <el-table-column show-overflow-tooltip label="异常来源" width="100px" prop="cstyle"/>
                        <el-table-column show-overflow-tooltip label="备注" width="185px" prop="remark"/>
                        <el-table-column show-overflow-tooltip label="厂家" width="132px" prop="companyShort"/>
                        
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
       
        
        
    </div>
</template>
<script setup>
    // 按sku查询，sku绑定款号
    import { ref } from 'vue';
    import axios from 'axios';
    import { ElMessage } from 'element-plus';
    import { ElUpload } from 'element-plus';
    import * as XLSX from 'xlsx';
    const inputData = ref({
        sku:'',
        createTime:'',
        statusTime:'',
        orderStatus:'',
        pageNum:'',
        pageSize:'',
    })
    const tableData = ref([{
        sku:'',
        shopName:'',
        createTime:'',
        productNum:'',
        cstyle:'',
        remark:'',
        orderStatus:'',
        companyShort:'',
    }]);
    const rangeDate = ref([]);

    const pageNum = ref(1)
    const pageSize = ref(500)
    const total = ref(0)
        
    const selectedRow = ref([]);
    const SelectRow = (selection) =>{
        selectedRow.value = selection;
        console.log(selectedRow.value)
    }
    const getOrderList = () => {
        loading.value = true;
        // console.log(rangeDate.value);
        if(rangeDate.value.length !== 0){
            inputData.value.statusTime = rangeDate.value[1];
            inputData.value.createTime = rangeDate.value[0];
        }
        inputData.value.pageNum = pageNum.value;
        inputData.value.pageSize = pageSize.value;
        // console.log(inputData.value);
        axios.post('http://134.175.18.3:8080/api/repair/HC_checkLogs',inputData.value,{
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            ElMessage.success('查询成功');
            tableData.value = res.data.data.list;
            total.value = res.data.data.total;
            // console.log(res.data);
            loading.value = false;
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    // const deleteLog = () => {
    //     loading.value = true;
    //     axios.post('http://134.175.18.3:8080/api/Corders/deleteLog',selectedRow.value,{
    //         headers: {
    //             'Content-Type': 'application/json'
    //         }
    //     })
    //     .then(res => {
    //         ElMessage.success('删除成功');
    //         getOrderList();
    //         loading.value = false;
    //     })
    //     .catch(error => {
    //         console.log('错误状态码:', error.response?.status);
    //         console.log('错误信息:', error.response?.data.message);
    //         ElMessage.error(error.response?.data.message);
    //     })
    // }
    const refresh = () => {
        rangeDate.value = [];
        inputData.value.sku = '';
        inputData.value.createTime = '';
        inputData.value.statusTime = '';
        inputData.value.orderStatus = '';
    }

    const loading = ref(false); // 加载状态
    const Export = () => {
        const exportData = tableData.value.map(item => ({
            'sku': item.sku,
            '商品款号':item.shopName,
            '登记时间': item.createTime,
            '异常数量': item.productNum,
            '是否可修': item.orderStatus,
            '异常来源': item.cstyle,
            '备注': item.remark,

        }));
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
        XLSX.writeFile(wb, '异常登记记录.xlsx');
    }
    const handlePageChange = (page) => {
        pageNum.value = page
        getOrderList()
    }
</script>
<style scoped>
    #box{
        text-align: center;
        display: flex;
        flex-direction: row;
        justify-content: start;
        align-items: start;
    }
    #box > div{
        margin-top: 7px;
    }
    .el-button{
        margin-top: 20px;
        /* padding-top: 100/px; */
    }
    .el-input{
        width: 100%;
    }
    /* 增加优先级，覆盖内联样式 */
    .check-box .el-select {
        width: 150px !important;
    }
    .number{
        display: inline-block;
        width: 80%;
    }
    .number > .el-input{
        widows: 50%;
    }
    .input-box{
        width: 200px;
        margin-left: 30px;
        border-radius: 10px;
        border: 1px solid #849aa7;
        background-color: #e5e8ee;
        /* background-color: aqua; */
    }
    .main-box{
        width: 70vw;
        margin-left: 30px;
        display: flex;
        flex-direction: column;
        justify-content: start;
        align-items: start;
        text-align: start;

        /* background-color: yellowgreen; */
    }
    .right-box{
        width: 12vw;
        margin-left: 30px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        text-align: center;
        font-size: 18px;
        border: 1px solid #849aa7;
        border-radius: 5px;
        background-color: #e5e8ee;
    }
    .operate-box {
        padding: 0;
        /* margin-bottom: 5px; */
        padding-left: 10px;
        width: 99.9%;
        border-radius: 10px;
        border: 1px solid #849aa7;
        background-color: #e5e8ee;
    }

    .table-box {
        /* padding: 0; */
        margin-top: 3px;
        width: 100%;
        /* height: 100%; */
        padding-left: 10px;
       
        border-radius: 10px;
        border: 1px solid #849aa7;
        background-color: #e5e8ee;
    }
    .check-box {
        padding: 0;
        margin: 5px 0;
        padding-left: 10px;
        width: 99.9%;
        border-radius: 10px;
        border: 1px solid #849aa7;
        background-color: #e5e8ee;

    }


    .title{
        padding-left: 10px;
        padding-right: 10px;
        padding-top: 3px;
        padding-bottom: 5px;
        font-size: 18px;
    }
    .el-button{
        margin-top: 5px;
        margin-bottom: 10px;
    }
    .el-input{
        margin-bottom: 5px;
    }
    .number{
        display: inline-block;
        width: 80%;
    }
    .right-box{
        width: 12vw;
        margin-left: 30px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        text-align: center;
        font-size: 18px;
        border: 1px solid #849aa7;
        border-radius: 5px;
        background-color: #e5e8ee;
    }


</style>
