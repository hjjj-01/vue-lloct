<template>
    <div id="box">
        
        <div class="main-box">
            <div class="operate-box">
                <div class="title">操作</div>
                <div>
                    <el-button :loading="loading" @click="getOrderList">查询</el-button>
                    <el-button @click="reset()">重置</el-button>
                    <!-- <el-button @click="changeOrders()">修改单号</el-button> -->
                    <!-- <el-button @click="changeRemark()">修改备注</el-button> -->
                    <el-button @click="Export()">导出</el-button>
                </div>
            </div>
            <div class="check-box">
                <div class="title">查询条件</div>
                <el-row :gutter="24">
                    <el-col :span="3">订单编号<el-input v-model="ordersList" type="textarea"></el-input></el-col>
                
                    <!-- <el-col :span="3">备注修改
                        <el-input v-model="inputData[0].remark"> </el-input>
                    </el-col> -->
                    
                </el-row>
            </div>

            <div class="table-box" >
                <div class="title">表格</div>
                <div>
                    <el-table border :data="tableData" @selection-change="SelectRow" max-height="490"> 
                        <el-table-column type="index"  fixed label="#" width="50px" />
                        <el-table-column type="selection" width="40px" fixed/>
                        <el-table-column show-overflow-tooltip label="订单号" width="190px" prop="orderNo" fixed/>
                        <el-table-column show-overflow-tooltip label="工作号" width="100px" prop="workNo" fixed/>
                        <el-table-column show-overflow-tooltip label="备注" width="130px" prop="remark" fixed/>
                        <el-table-column show-overflow-tooltip label="订单状态" width="140px" prop="orderStatus"/>
                        <el-table-column show-overflow-tooltip label="当前操作人员" width="140px" prop="person"/>
                        <el-table-column show-overflow-tooltip label="整单数量" width="120px" prop="productNum"/>
                        <el-table-column show-overflow-tooltip label="更换状态时间" width="237px" prop="statusTime"/>
                        <!-- <el-table-column show-overflow-tooltip label="创建时间" width="268px" prop="createTime"/> -->
                        
                    </el-table>
                </div>
            </div>
           
        </div>
        
    </div>
</template>
<script setup>
    import { ref } from 'vue';
    import axios from 'axios';
    import { ElMessage } from 'element-plus';
    import { ElUpload } from 'element-plus';
    import * as XLSX from 'xlsx';
    
    const inputData = ref([{
            orderNo:'',
            remark:'',
            orderStatus:'质检中'
        }
    ]); // 用于存储输入的数据
    const tableData = ref([{
        logs_id: '',
        orderNo: '',
        workNo: '',
        remark: '',
        orderStatus: '',
        statusTime: '',
        createTime: '',
        remark: '',
        person: '',
        productNum: '',

    }]); 
    const ordersList = ref("");
    
    const fileContent = ref([]); // 用于存储Excel文件内容

   

  
     const selectedRow = ref([]);
     const SelectRow = (selection) =>{
        selectedRow.value = selection;
        console.log(selectedRow.value)
    }
    // 提交
       const loading = ref(false); // 加载状态
    
    const getOrderList = async () => {
        // 获取并处理订单号列表
        const orderNumbers = ordersList.value.split('\n')
            .filter(item => item.trim())
            .map(item => item.trim());

        // 构建查询参数
        inputData.value[0].orderNo = orderNumbers.map(item => `${item}`).join(',');
        console.log('查询条件:', inputData.value[0]);
        
        // 设置加载状态
        loading.value = true;
        
        try {
            // 执行批量查询
            const res = await axios.post('http://134.175.18.3:8080/api/Orders/checkOrders', inputData.value[0], {
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            if (res.data && res.data.data) {
                tableData.value = res.data.data.map(item => ({
                    ...item,
                    orderStatus: item.orderStatus ? item.orderStatus : '拣货未取单'
                }));
                
                ElMessage.success(`获取订单列表成功，共查询到${tableData.value.length}条记录`);
                // console.log('表格数据:', tableData.value);
                fileContent.value = tableData.value;
            } else {
                tableData.value = [];
                ElMessage.warning('未查询到订单数据');
            }
        } catch (err) {
            // console.error('获取订单列表错误:', err);
            ElMessage.error(err.response?.data?.message || '获取订单列表失败，请检查网络或联系管理员');
        } finally {
            // 重置加载状态
            loading.value = false;
        }
    }
        const reset = () => {
        inputData.value = [{
            orderNo:'',
            remark:''
        }]
    }
    const Export = () => {
        const exportData = tableData.value.map(item => ({
            '订单号': item.orderNo,
            '工作号': item.workNo,
            '备注': item.remark,
            '订单状态': item.orderStatus,
            '操作人员': item.person,
            '整单数量': item.productNum,
            '更换状态时间': item.statusTime,
            '创建时间': item.createTime,
        }));
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
        XLSX.writeFile(wb, '订单列表.xlsx');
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
        margin-top: 10px;
    }
    .el-button{
        margin-top: 20px;
    }
    .el-input{
        width: 100%;
    }
    .number{
        display: inline-block;
        width: 50%;
    }
    .number > .el-input{
        width:50%;
    }
    .input-box{
        width: 200px;
        margin-left: 50px;
        border-radius: 10px;
        border: 1px solid #849aa7;
        background-color: #e5e8ee;
        /* background-color: aqua; */
    }
    .main-box{
        width: 60vw;
        margin-left: 50px;
        display: flex;
        flex-direction: column;
        justify-content: start;
        align-items: start;
        text-align: start;

        /* background-color: yellowgreen; */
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

</style>
