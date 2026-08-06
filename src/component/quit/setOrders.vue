<template>
    <div id="box">
        <div class="input-box">
            <div class="title">请选择上传文件</div>
            <el-upload 
                ref="file"
                :auto-upload="false" 
                accept=".xlsx,.xls" 
                :limit="1"
                :on-change="handleChange"
                :file-list="fileList"
            >
                <template #trigger>
                    <el-button type="primary">请选择文件</el-button>
                </template>
                <br>
                <el-button type="primary" @click="submit">提交</el-button>
                <!-- <div v-if="fileList.length > 0" style="margin-top: 10px;">
                    已选择文件: {{ fileList[0].name }}
                </div> -->
            </el-upload>
        </div>
        <div class="main-box">
            <div class="operate-box">
                <div class="title">操作</div>
                <div>
                    <el-button :loading="loading" @click="getOrderList">查询所有订单</el-button>
                    <el-button :loading="loading" @click="getOrderListing">查询进行中订单</el-button>
                    <el-button :loading="loading" @click="getOrderStatusAll">查询状态总汇</el-button>
                    <el-button :loading="loading" @click="getworkView">查询拣货记录</el-button>
                    <!-- <el-button :loading="loading" @click="rightShow2=!rightShow2">压包完成列表</el-button> -->
                    <br/>
                    <el-button @click="reset()">条件重置</el-button>
                    <!-- <el-button @click="changeOrders()">修改单号</el-button> -->
                    <el-button @click="changeRemark()">修改备注</el-button>
                    <!-- <el-button @click="changeWorkNo()">修改工作号</el-button> -->
                    <el-button @click="Export()">导出</el-button>
                    <el-button @click="complete()">发货</el-button>
                    <!-- <el-button @click="cancel()">派单</el-button> -->
                </div>
            </div>
            <div class="check-box">
                <div class="title">查询条件</div>
                <el-row :gutter="24">
                    <el-col :span="3">订单编号<el-input v-model="ordersList" type="textarea"></el-input></el-col>
                
                    <el-col :span="3">备注
                        <el-input v-model="inputData[0].workRemark"> </el-input>
                    </el-col>
                    <el-col :span="3">状态查询
                        <el-select v-model="inputData[0].orderStatus" placeholder="订单状态选择">
                            <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value"></el-option>
                        </el-select>
                    </el-col>
                     <!-- <el-col :span="3">派单对象
                        <el-autocomplete v-model="inputData[0].person" placeholder="请输入派单对象"
                        :fetch-suggestions="queryEmployee"
                        @select="handleSelect"
                        >
                        </el-autocomplete>
                        
                    </el-col> -->
                    <el-col :span="8">创建时间范围
                            <el-date-picker
                            v-model="rangeDate"
                            type="datetimerange"
                            range-separator="--"
                            start-placeholder="开始日期"
                            end-placeholder="结束日期"
                            value-format="YYYY-MM-DD HH:mm:ss"
                            /> 
                    </el-col>
                   
                   
                </el-row>
            </div>

            <div class="table-box" >
                <div class="title">表格</div>
                <div>
                    <el-table border :data="tableData" @selection-change="SelectRow" max-height="490"> 
                        <el-table-column type="index"  fixed label="#" width="60px" />
                        <el-table-column type="selection" width="40px" fixed/>
                        <el-table-column show-overflow-tooltip label="订单号" width="180px" prop="orderNo" fixed/>
                        <el-table-column show-overflow-tooltip label="工作号" width="90px" prop="workNo" fixed/>
                        <el-table-column show-overflow-tooltip label="备注" width="130px" prop="remark" fixed/>
                        <el-table-column show-overflow-tooltip label="订单状态" width="140px" prop="orderStatus"/>
                        <el-table-column show-overflow-tooltip label="当前操作人员" width="120px" prop="person"/>
                        <el-table-column show-overflow-tooltip label="整单数量" width="120px" prop="productNum"/>
                        <el-table-column show-overflow-tooltip label="更换状态时间" width="200px" prop="statusTime"/>
                        <el-table-column show-overflow-tooltip label="创建时间" width="258px" prop="createTime"/>
                        
                    </el-table>
                </div>
            </div>
           
        </div>
        <div class="right-box" v-show="rightShow">
            <div>{{ inputData[0].orderStatus }} 订单汇总</div>
            <div class="number">
                <hr>
                <div>订单数量：{{ count[0] }}</div>
                <div>工作号数量：{{ count[1] }}</div>
                <div>总数量：{{ count[2] }}</div>
            </div>
        </div>
        <div class="right-box" v-show="rightShow2">
            <el-table border :data="tasks"  max-height="490"> 
                <el-table-column type="index"  fixed label="#" width="50px" />
                <el-table-column show-overflow-tooltip label="订单号" width="140px" prop="orderNo" />
                <el-table-column show-overflow-tooltip label="员工" width="90px" prop="userName"  />
            </el-table>
        </div>
        
    </div>
</template>
<script setup>
    import { ref,onMounted,onBeforeUnmount,computed } from 'vue';
    import axios from 'axios';
    import { ElMessage } from 'element-plus';
    import { ElUpload } from 'element-plus';
    import * as XLSX from 'xlsx';
    
    const inputData = ref([{
            orderNo:'',
            workRemark:'',
            orderStatus:'',
            createTime:'',
            statusTime:'',
            person:'',
        }
    ]); 
    const options = [
        {
            value: '拣货未取单',
            label: '拣货未取单'
        },
        {
            value: '拣货中',
            label: '拣货中'
        },
        {
            value: '拣货已完成',
            label: '拣货已完成'
        },
        {
            value: '质检中',
            label: '质检中'
        },
        {
            value: '压包中',
            label: '压包中'
        },
        {
            value: '压包已完成',
            label: '压包已完成'
        },
        {
            value: '打包中',
            label: '打包中'
        },
    ]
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

    }]); // 用于存储表格的数据

    const file = ref();
    const fileContent = ref([]); // 用于存储Excel文件内容
    const fileList = ref([]); // 用于存储文件列表
    const selectedFile = ref(null); // 存储当前选择的文件
    const ordersList = ref("");
    const count = ref([]); 
    const rightShow = ref(false); // 右侧显示状态
    const rightShow2 = ref(false); // 右侧显示状态
    const rangeDate = ref([]); // 日期范围
    const employeeList = ref([]); // 员工列表

    // ---------------------- redis接收完成任务 ----------------------
    // let ws = null;
    // const tasks = ref([]); // 用于存储完成的订单
    // //获取历史订单
    // const fetchTasks = async () => {
    //     const res = await axios.get('http://134.175.18.3:3000/api/tasks');
    //     tasks.value = res.data.data.reverse();
    //     console.log('历史任务:', tasks.value);
    // };
    // // 实时获取完成的任务
    // const initWebSocket = () => {
    //     ws = new WebSocket('ws://134.175.18.3:3001');
    //     ws.onopen = () => console.log('WebSocket 已连接');
    //     ws.onmessage = (msg) => {
    //         const data = JSON.parse(msg.data);
    //         if(data.type==='complete_task'){
    //             tasks.value.unshift(data.data);
    //             console.log('WebSocket 收到消息:', data);
    //         }
    //     };
    //     ws.onclose = ()=>{ setTimeout(initWebSocket,5000); };
    //     ws.onerror = () => {
    //         console.log("WebSocket 错误，准备重连...");
    //         ws.close(); // 主动触发 onclose，才会重连
    //     };
    // };
    // ------------------ 派单推送----------
    // const pushToRedis = () => {
    //     if(inputData.value[0].person == ""){
    //         ElMessage.error('请选择派单对象');
    //         return;
    //     }
    //     axios.post(
    //         'http://134.175.18.3:3000/api/Orders/pushTaskToRedis',
    //         { newTask: inputData.value[0].person },
    //         { headers: { 'Content-Type': 'application/json' }}
    //     )
    //     .then(res => {
    //         ElMessage.success('语音推送成功');
    //     })
    //     .catch(err => {
    //         ElMessage.error('语音推送失败');
    //         console.log('推送失败:', err);
    //     });
    
    // }

    // onMounted(async () => {
    //     await fetchTasks();// 先获取历史任务
    //     initWebSocket();// 再初始化 WebSocket
    //     getEmployeeList();
    // });

    // onBeforeUnmount(() => {
    //     if (ws) ws.close();
    // });


    
    // 处理文件选择变化
    const handleChange = (file, fileList) => {
        // 存储选择的文件
        if (fileList && fileList.length > 0) {
            selectedFile.value = file.raw; // 存储原始文件对象
        }
    };

    // 读取Excel文件内容
    const readExcelFile = (file) => {
        return new Promise((resolve, reject) => {
            //用于读取文件的API
            const reader = new FileReader();
            // 读取文件内容成功时触发
            reader.onload = (f) => {
                try {
                    const data = new Uint8Array(f.target.result); //获取数据
                    const workbook = XLSX.read(data, { type: 'array' }); // 读取Excel文件为数组类型
                    const worksheetName = workbook.SheetNames[0]; // 获取第一个工作表名称
                    const worksheet = workbook.Sheets[worksheetName]; // 获取工作表对象
                    const jsonData = XLSX.utils.sheet_to_json(worksheet); // 转换为JSON格式
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            // 读取文件内容失败时触发
            reader.onerror = (error) => {
                reject(error);
            };
            //读取操作，程序的入库
            reader.readAsArrayBuffer(file);
        });
    };
    
    const getDate = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();
        
        return `${year}-${month}-${day} ${hour}:${minute}`;
    } 
     const selectedRow = ref([]);
     const SelectRow = (selection) =>{
        selectedRow.value = selection;
        console.log(selectedRow.value)
    }
    // 提交
    const submit = async () => {
        
        if (!selectedFile.value) {
            ElMessage.warning('请先选择文件');
            return;
        }

        try {
            // 读取Excel文件内容
            const date = new Date();
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hour = String(date.getHours()).padStart(2, '0');
            const minute = String(date.getMinutes()).padStart(2, '0');
            const second = String(date.getSeconds()).padStart(2, '0');
            const formattedDate = `${year}-${month}-${day} ${hour}:${minute}:${second}`;

            const data = await readExcelFile(selectedFile.value);
            const preciseData = data.map(item => ({
                orderNo: item['订单号'],
                halforderNo: item['订单号'] ? String(item['订单号']).slice(-4) : '',
                productNum: item['总计划出库件数'],
                remark: '正常单',
                createTime: formattedDate,
                complete:'未发货'
            }));
            
            // 筛选出订单号以FBA开头的数据
            const fbaOrders = preciseData.filter(item => 
                item.orderNo && typeof item.orderNo === 'string' && item.orderNo.includes('FBA')
            );
            
            fileContent.value = data;
            ElMessage.success('文件读取成功，共筛选出 ' + fbaOrders.length + ' 条FBA的订单');
            // console.log('Excel文件内容:', data);
            // console.log('需要的内容:', preciseData);
            console.log('FBA开头的订单:', fbaOrders);
            axios.post('http://134.175.18.3:8080/api/Orders/addOrders', fbaOrders,{
                headers: {
                    'Content-Type': 'application/json'
                }
            })
            .then(res => {
                ElMessage.success('订单添加成功,'+ res.data.message);
                console.log(res.data);
            })
            .catch(err => {
                ElMessage.error('订单添加失败');
                console.error('添加订单错误:'+ err);
            });
            
        } catch (error) {
            ElMessage.error('文件读取失败');
            console.error('读取Excel文件错误:', error);
        }
    };
    const loading = ref(false); // 加载状态
    //获取订单列表
    const getOrderList = async () => {
        ElMessage.info('正在查询订单列表，请稍后...');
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
    //获取进行中订单
    const getOrderListing = async () => {
        // 获取并处理订单号列表
        const orderNumbers = ordersList.value.split('\n')
            .filter(item => item.trim())
            .map(item => item.trim());

        // 构建查询参数
        inputData.value[0].orderNo = orderNumbers.map(item => `${item}`).join(',');
        // console.log('查询条件:', inputData.value[0]);
        
        // 设置加载状态
        loading.value = true;
        
        try {
            // 执行批量查询
            const res = await axios.post('http://134.175.18.3:8080/api/Orders/checkingOrders', inputData.value[0], {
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
    //查询拣货记录
    const getworkView = async () => {
  
        // 设置加载状态
        if(rangeDate.value.length == 0){
            ElMessage.error('请选择日期范围');
            return;
        }
        if(rangeDate.value.length !== 0){
            inputData.value[0].statusTime = rangeDate.value[1];
            inputData.value[0].createTime = rangeDate.value[0];
        }
        loading.value = true;

        try {
            // 执行批量查询
            const res = await axios.post('http://134.175.18.3:8080/api/Orders/checkworkView', inputData.value[0], {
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
    // 获取订单状态总汇
    const getOrderStatusAll = async () => {
        if(inputData.value[0].orderStatus === ''){
            ElMessage.error('请选择订单状态');
            return;
        }
        await getOrderList();
        rightShow.value = true;
        const orderNumbers = Array.from(new Set(tableData.value.map(item => item.orderNo))).length;
        const workNumber = tableData.value.map(item => item.workNo).length;
        const uniqueNumbers = [...new Set(tableData.value.map(({orderNo, productNum}) => JSON.stringify({orderNo, productNum})))].map(JSON.parse);
        const Number = uniqueNumbers.map(item => item.productNum).reduce((a, b) => a + b, 0);
        count.value = [orderNumbers, workNumber, Number];
        console.log(uniqueNumbers);
    }
    // 发货
    const complete =  () => {
        if(ordersList.value === ''){
            ElMessage.error('请输入订单号');
            return;
        }
        // 获取并处理订单号列表
        const orderNumbers = ordersList.value.split('\n')
            .filter(item => item.trim())
            .map(item => item.trim());

        // 构建删除参数
        inputData.value[0].orderNo = orderNumbers.map(item => `${item}`).join(',');
        console.log('查询条件:', inputData.value[0]);
        
        try {
            // 执行批量删除
            axios.post('http://134.175.18.3:8080/api/Orders/completeOrders', inputData.value[0], {
                headers: {
                    'Content-Type': 'application/json'
                }
            })
            .then(res => {
                ElMessage.success('订单发货成功');
                // ordersList.value='';
                getOrderList();
            })
            .catch(err => {
                ElMessage.error('订单发货失败');
                console.error('订单发货错误:', err);
            });
            
           
        } catch (error) {
            // console.error('获取订单列表错误:', err);
            
        } 
    }
    // 修改备注
    const changeRemark = () => {
        if(selectedRow.value.length === 0){
            ElMessage.error('请选择需要修改备注的订单');
            return;
        }
        const newRemark = selectedRow.value.map(item => ({
                ...item,
                remark: inputData.value[0].workRemark
            })
        );
        console.log(newRemark);
        axios.post('http://134.175.18.3:8080/api/Orders/changeRemark',newRemark,{
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            ElMessage.success('修改备注成功');
            getOrderList();
        })
        .catch(err => {
            ElMessage.error('修改备注失败');
            console.error('修改备注错误:', err);
        })
    
    }
    // 重置
    const reset = () => {
        inputData.value = [{
            orderNo:'',
            remark:'',
            orderStatus:''
        }],
        ordersList.value=''

        
    }
    // 导出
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
    //派单
    // const cancel = () => {
    //     if(selectedRow.value.length === 0){
    //         ElMessage.error('请选择需要派单的订单');
    //         return;
    //     }
    //     if(inputData.value[0].person === ''){
    //         ElMessage.error('请选择派单人员');
    //         return;
    //     }
    //     const newPerson = selectedRow.value.map(item => ({
    //         ...item,
    //         person: inputData.value[0].person,
    //         workRemark: inputData.value[0].workRemark,
    //         statusTime: getDate(),
    //         })
    //     );
    //     console.log(newPerson);
    //     axios.post('http://134.175.18.3:8080/api/Orders/cancelOrders',newPerson,{
    //         headers: {
    //             'Content-Type': 'application/json'
    //         }
    //     })
    //     .then(res => {
    //         ElMessage.success('派单成功');
    //         getOrderList();
    //         pushToRedis();
    //     })
    //     .catch(err => {
    //         ElMessage.error('派单失败');
    //         console.error('派单错误:', err);
    //     })
    
    // }
    // //获取员工列表
    // const getEmployeeList = () => {
    //     axios.get('http://134.175.18.3:8080/api/Orders/getEmployee')
    //     .then(res => {
    //         // console.log(res.data.data);
    //         employeeList.value = res.data.data;
    //     })
    //     .catch(err => {
    //         ElMessage.error('获取员工列表失败');
    //         console.error('获取员工列表错误:', err);
    //     })
    // }
    // //autocompete的查询函数
    // const queryEmployee = (queryString, cb) => {
    //     const results = employeeList.value
    //     .filter(item => item.person.includes(queryString))
    //     .map(item => ({
    //         value: item.person,
    //         ...item,
    //     }));
    //     // console.log(results);
    //     cb(results);
    // }
    // const handleSelect = (item) => {
    //     inputData.value[0].person = item.value;
    // }
</script>
<style scoped>
    #box{
        width: 100%;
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
        width: 13.5vw;
        margin-left: 30px;
        float:right;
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

</style>
