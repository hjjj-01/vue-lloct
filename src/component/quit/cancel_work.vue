<template>
    <div class="main-box">
        <div class="login-box" v-if="!userName">
            <div>请输入作业人员姓名</div>
            <el-autocomplete
                v-model="inputName"
                placeholder="请输入作业人员姓名"
                :fetch-suggestions="queryEmployee"
                clearable
            >
            </el-autocomplete>
            <el-button type="primary" @click="login()">确定</el-button>
        </div>
        <div v-show="!showDetail" v-if="userName" class="content-box">
            <div class="title-box">
                <span>用户：{{userName}}</span>
                <el-button type="primary" @click="refresh">解锁语音播报</el-button>
                <el-button type="primary" @click="backLogin()">退出登录</el-button>
            </div>
            <div class="task-box">
                <div  v-for="(items,orderNo) in taskList" :key="orderNo"  class="task-item">
                        <span class="task-left" @click="getDetail(items)">
                            <div>订单：{{ items[0].orderNo }}----{{ items[0].halforderNo }}</div>
                            <div>派单时间：{{ items[0].statusTime }}</div>
                        </span>
                </div>
            </div>
        </div>
        <div class="detail-box" v-show="showDetail" v-if="userName" >
            <div>
                <div>订单号：{{ transferData[0].orderNo }}</div>
                <div>工作号：</div>
                <span v-for="(value, index) in transferData" :key="index">
                    <span>（{{ value.workNo }}）</span>
                </span>
                <div>备注：<span style="color:red;font-size: 25px;">{{ transferData[0].workRemark }}</span></div>
                <div>作业人员：{{ transferData[0].person }}</div>
                <div>派单时间：{{ transferData[0].statusTime }}</div>
            <hr>
            </div>
            
            <div class="detail-btn">
                <!-- <el-button type="primary" >领取</el-button> -->
                <el-button type="primary" @click="completeWork()">完成</el-button>
                <el-button type="primary" @click="backmain()">返回</el-button>
            </div>
        </div>
    </div>
</template>
<script setup>
    import { ref,onMounted,onUnmounted } from 'vue';
    import { ElMessage } from 'element-plus';
    
    import axios from 'axios';
    const getDate = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();
        
        return `${year}-${month}-${day} ${hour}:${minute}`;
    }
    const inputName = ref('');//输入的用户名
    const userName = ref('' || localStorage.getItem('YBuserName'));//已登录用户名
    const taskList = ref({});//任务列表
    const showDetail = ref(false);//展示详细信息
    const employeeList = ref([]);//员工列表
    //传输到详细的数据
    const transferData = ref([{
            orderNo:'',
            workNo:'',
            workRemark:'',
            orderStatus:'',
            createTime:'',
            statusTime:'',
            person:'',
        }
        
    ]);
    
    //声音需要字段
    // const statusradio = ref('未完成')
    const audio = ref(null)
    let audioCtx = null;//音频上下文对象
    let audioBuffer = null;//音频缓冲区对象,存储解码后的音频数据
    let audioSource = null;

    onMounted(() => {
        userName.value = localStorage.getItem('YBuserName') || '';
        refresh();
        initAudio();
        getEmployee();
        initWebSocket();
      
    })
    onUnmounted(() => {
        if (ws) ws.close();
    })

     // 推送完成任务信息
    const pushToRedis = (taskData) => {
        const redisData = {
            orderNo:transferData.value[0].orderNo,
            userName:userName.value,
            completeDate:getDate(),
        }
        axios.post(
            'http://134.175.18.3:3000/api/Orders/pushCompleteToRedis',
            { redisData },
            { headers: { 'Content-Type': 'application/json' } }
        )
        .then(res => {
            ElMessage.success('推送成功');
        })
        .catch(err => {
            console.log('出错:', err);
        });
    }
    //接收推送的信息
    let ws = null;
    const initWebSocket = () => {
        ws = new WebSocket('ws://134.175.18.3:3001');
        ws.onopen = () => console.log('WebSocket 已连接');
        ws.onmessage = (msg) => {
            const data = JSON.parse(msg.data);
            if(data.type==='new_task'){
                if(data.data === userName.value){
                    console.log('有新的任务');
                    music();
                    refresh();
                }
            }
        }
        ws.onclose = ()=>{ setTimeout(initWebSocket,5000); };
    };




    //刷新-获取任务列表
    const refresh = () => {
        axios.post('http://134.175.18.3:8080/api/Orders/checkingOrders',{person:userName.value,orderStatus:'压包中'},
            {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            // console.log(res.data.data);
            let dateLet = res.data.data.map(item => ({
                ...item,
                halforderNo: item.orderNo ? String(item.orderNo).slice(-4) : '',
            }))
            taskList.value = {};
            for(let i = 0;i<dateLet.length;i++){
                if(!taskList.value[dateLet[i].orderNo]){
                    taskList.value[dateLet[i].orderNo] = [];
                }
                taskList.value[dateLet[i].orderNo].push(dateLet[i]);
            }
            // console.log(taskList.value);

        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    // statusradio.value = '未完成'
       
    }

    //传输详细数据
    const getDetail = (item) => {
        showDetail.value = true;
        transferData.value = item;
        console.log(transferData.value);
    }
    //完成任务按钮
    const completeWork = () => {
        console.log(transferData.value);
        transferData.value = transferData.value.map(item => ({
            ...item,
            statusTime: getDate(),
        }))
        axios.post('http://134.175.18.3:8080/api/Orders/completeWork',transferData.value,
        {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            console.log(res.data.data);
            // 推送任务完成信息到Redis
            pushToRedis(transferData.value);
            ElMessage.success('完成成功');
            backmain();
            refresh();
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }

   
    
    //返回列表页
    const backmain = () => {
        showDetail.value = false;
    }
    //音频初始化
   const initAudio = async () => {
        if (!audioCtx) {
            audioCtx = new window.AudioContext();
        }
        if (!audioBuffer) {
            const res = await fetch("/jh.mp3");
            const arrayBuffer = await res.arrayBuffer(); //获取音频文件的二进制数据
            audioBuffer = await audioCtx.decodeAudioData(arrayBuffer); //解码音频数据   
        }
    };
    //放歌
    const music = async () => {
        if (!audioCtx) {
           await initAudio()
        }

        audioSource = audioCtx.createBufferSource(); //BufferSourceNode是Web Audio API中的音频源节点，专门用于播放音频缓冲区
        audioSource.buffer = audioBuffer; //将解码后的音频数据赋值给音频源节点
        audioSource.connect(audioCtx.destination); //将音频源节点连接到音频上下文的目标节点（扬声器）
        audioSource.start(0); //0表示立即播放音频
    };
    //////////////////////////////////////////////////////////////
    //登录
    const login = () => {
        localStorage.setItem('YBuserName', inputName.value);
        userName.value = localStorage.getItem('YBuserName');
        refresh();
        ElMessage.success('登录成功');
    }
    //退出登录
    const backLogin = () => {
        localStorage.removeItem('YBuserName');
        userName.value = '';
        ElMessage.success('退出登录成功');
    }
    //获取员工列表
    const getEmployee = () => {
        axios.get('http://134.175.18.3:8080/api/Orders/getEmployee')
        .then(res => {
            // console.log(res.data.data);
            employeeList.value = res.data.data
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    //查询员工
    const queryEmployee = (queryString , cb) => {
        const results = employeeList.value
        .filter(item => item.person.includes(queryString))
        .map(item => ({
            value: item.person,
            ...item,
        }))
        cb(results)
    }
   

</script>
<style scoped>
    .main-box {
        width: 100%;
        height: 99%;
        background-color: rgb(231, 243, 243);
        display: flex;
        flex-direction: column;
        justify-content: start;

    }
    .content-box {
        width: 100%;
        height: 100%;
    }
    .login-box {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
    }
    .login-box .el-input{
        width: 50%;
        height: 45px ;
        margin-bottom: 20px;
    }
    .title-box{
        width: 100%;
        height: 30px;
        background-color: #f0f2f5;
        line-height: 30px;
        font-size: 15px;
    }
    .title-box  span{
        display: inline-block;
        width: 33%;
        height: 100%;
    }
    .title-box  .el-button {
        width: 18%;
        height: 100%;
        font-size: 14px;
    }
    .detail-box .el-button{
        float: left;
        width: 30%;
        height: 100%;
    }
    
    .task-box{
        height: 95%;
        display: flex;
        flex-direction: column;
        justify-content: start;
        align-items: center;
        overflow: auto;
    }
    .task{
        width: 99%;
        /* height: 65px; */
        margin-top:5px;
        border: 1px solid #9daaad;
        background-color: #c7dbe0;
        border-radius: 5px;
    }
    .task-urgent{
        background-color: #ce4747;
    }
    .task-item{
        background-color: #b0c5e2;
        margin-top: 10px;
        border: 1px solid #9daaad;
        border-radius: 5px;
    }
    .task-left{
        display: inline-block;
        /* width: 60%; */
        height: 100%;
        padding-left: 0.5vw;
        font-size: 4vw;
        line-height: 6.4vw;
    }
    .task-right{
        float: right;
        /* width: 30%; */
        height: 100%;
        font-size: 4vw;
        line-height: 6.4vw;

    }
    .detail-box{
        widows: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: start;
        font-size: 22px;
        text-align: center;
        /* align-items: center; */
    }
    .detail-input{
        display: flex;
        flex-direction:column;
        justify-content: start;
        align-items: center;
        /* margin-top: -15vh; */

    }
    .el-input{
        /* padding-top: 10px; */
        height: 8vh;
    }

    
    .detail-btn{
        display: flex;
        height: 38px;
        justify-content: center;
        align-items: center;
        /* margin-bottom: 8vh; */
        margin-top: 20px;
    
    }

    
</style>