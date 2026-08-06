<template>
    <div class="main-box">
        <div class="login-box" v-if="!userName">
            <div>请输入作业人员姓名</div>
            <el-input v-model="inputName"></el-input>
            <el-button type="primary" @click="login()">确定</el-button>
        </div>
        <div v-show="!showDetail" v-if="userName" class="content-box">
            <div class="title-box">
                <span>用户：{{userName}}</span>
                <el-button type="primary" @click="refresh">刷新</el-button>
                <el-button type="primary" @click="checkComplete()">查看完成</el-button>
                <el-button type="primary" @click="backLogin()">退出登录</el-button>
            </div>
            <div class="task-box">
                <div  v-for="(item,index) in taskList" :key="index" @click="getDetail(item)" :class="['task',item.urgent=='加急'?'task-urgent':'']" >
                    <span class="task-left">
                        <div>需求人员：{{ item.cstyle }}</div>
                        <div>SKU：{{ item.sku }}</div>
                    </span>
                    <span class="task-right">
                        <div>执行人：{{ item.personJH }}</div>
                        <div>是否完成：{{ item.complete }}</div>
                    </span>
                </div>
            </div>
        </div>
        <div class="detail-box" v-show="showDetail" v-if="userName" >
            <div>
                <div>sku：{{ transferData.sku }} </div>
                <div>异常数量：{{ transferData.productNum }}</div>
                <div>需求人员：{{ transferData.cstyle }}</div>
                <div>备注：<span style="color:red">{{ transferData.remark }}</span></div>
            <hr>
            </div>
            <div class="detail-box2">
                <div class="detail-input">
                    <div>库位号</div>
                    <el-input  placeholder="请输入库位号" v-model="commitData.storage"></el-input>
                    <div>sku</div>
                    <el-input placeholder="请输入sku" @input="inputNumber()" v-model="commitData.sku"></el-input>
                    <!-- <div>总数/已完成/未完成</div> -->
                    
                </div>
                    <h2>数量：{{ transferData.productNum }}/{{ totalNumber }}</h2>
                    <div>已扫描数量：{{ commitNumber }}</div>
                    <div class="detail-btn">
                        <el-button type="primary" @click="commit()">提交</el-button>
                        <el-button type="primary" @click="getOrders()">领取</el-button>
                        <el-button type="primary" @click="backmain()">返回</el-button>
                    </div>
                    <div class="detail-btn">
                        <el-button type="primary" @click="lackGoods()">缺货</el-button>
                        <el-button type="primary" @click="checkSkuStorage()">查询库位</el-button>
                    </div>
                    <div v-for="(item,index) in storageList" :key="index" class="commit-box">
                        <div>{{ item.storage }}</div>
                    </div>  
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
        const second = date.getSeconds();
        
        return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
        
    }
    const inputName = ref('');
    const userName = ref('');
    const taskList = ref([])
    const showDetail = ref(false);
    const transferData = ref({
        btoc_id:'',
        sku:'',
        // storage:'',
        productNum:'',
        person:'',
        complete:'',
        personJH:'',
        cstyle:'',
        remark:''
    });
    const commitData = ref({
        btocId:'',
        sku:'',
        storage:'',
        productNum:'',
        personJH:'hjj',
        statusTime:'',
        complete:''
    });
    const storageList = ref([])
    const commitNumber = ref(0);
    const getcommitNumber = ref(0)
    const totalNumber = ref(0)
    const statusradio = ref('未完成')
    const audio = ref(null)
    const oldNum = ref(0)
    const newNum = ref(0)
    let interval = ref(null);
    let audioCtx = null;
    let audioBuffer = null;
    let audioSource = null;

    

    onMounted(() => {
        userName.value = localStorage.getItem('userName') || '';
        refresh();
        initAudio();
        interval.value = setInterval(() => {
           refresh();
        }, 15000);

    })
    onUnmounted(() => {
        clearInterval(interval.value);
        interval.value = null;
    })
    const login = () => {

        localStorage.setItem('userName', inputName.value);
        userName.value = localStorage.getItem('userName') || '';
        refresh();
        ElMessage.success('登录成功');
    }
    const backLogin = () => {
        localStorage.removeItem('userName');
        userName.value = '';
        ElMessage.success('退出登录成功');
    }
    //刷新
    const refresh = () => {
               axios.get('/api/Corders/checkCorders')
           .then(res => {
                console.log(res.data.data);
                taskList.value = res.data.data.sort((a, b) => {
                    return (b.urgent === '加急') - (a.urgent === '加急');
                });
                newNum.value = Math.max(...taskList.value.map(item => item.btocId))
                // console.log(newNum.value)
            
           })
           .catch(error => {
                console.log('错误状态码:', error.response?.status);
                console.log('错误信息:', error.response?.data.message);
                ElMessage.error(error.response?.data.message);
            })
        statusradio.value = '未完成'
        if(newNum.value > oldNum.value){
            music()
            oldNum.value = newNum.value
        }
    }
    //查询已完成订单
    const checkComplete = () => {
        axios.post('/api/Corders/checkCordersComplete',{complete:'已完成',personJH:userName.value},
            {headers: {'Content-Type': 'application/json;'}}
        )
           .then(res => {
                console.log(res.data.data);
                taskList.value = res.data.data;
           })
           .catch(error => {
                console.log('错误状态码:', error.response?.status);
                console.log('错误信息:', error.response?.data.message);
                ElMessage.error(error.response?.data.message);
            })
        statusradio.value = '已完成'
    }
    //获取提交数量
    const getCommitNum = (btocId) => {
        axios.post('/api/Corders/getCommitNum',{btocId:btocId},
        {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
             console.log(res.data.data);
             getcommitNumber.value = res.data.data;
             totalNumber.value = commitNumber.value + getcommitNumber.value;
             ElMessage.success('获取成功');
        })
        .catch(error => {
            ElMessage.error('获取失败');
            console.log('错误状态码:', error.response?.status);
        })
    }
    const getDetail = (item) => {
        showDetail.value = true;
        transferData.value.btoc_id = item.btocId;
        transferData.value.sku = item.sku;
        // transferData.value.storage = item.storage;
        transferData.value.productNum = item.productNum;
        transferData.value.person = item.person;
        transferData.value.complete = item.complete;
        transferData.value.personJH = item.personJH;
        transferData.value.cstyle = item.cstyle;
        transferData.value.remark = item.remark;
        getCommitNum(item.btocId);
    }
    //输入数量
    const inputNumber = () => {
        // console.log(transferData.value.sku);
        // console.log(commitData.value.sku)
        if(commitData.value.sku == transferData.value.sku && transferData.value.productNum > commitNumber.value+getcommitNumber.value ){
            commitNumber.value = commitNumber.value + 1;
            commitData.value.sku = ''
            totalNumber.value = commitNumber.value + getcommitNumber.value;

        }else{
            // ElMessage.error('SKU或数量输入错误');
        }
    }
    //取单
    const getOrders = () => {
        if(transferData.value.complete == '已完成' || transferData.value.complete == '进行中'){
            ElMessage.error('该订单已完成或进行中，请勿重复领取');
            return;
        }
        commitData.value.btocId = transferData.value.btoc_id;
        commitData.value.personJH = userName.value;
        commitData.value.complete = '进行中';
        commitData.value.productNum = transferData.value.productNum - commitNumber.value;
        commitData.value.statusTime = getDate();
        console.log(commitData.value);
        axios.post('/api/Corders/getOrders',commitData.value,
        {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            ElMessage.success('领取成功');
            transferData.value.personJH = userName.value;
         })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    //提交
    const commit = () => {  
        if(transferData.value.personJH !== userName.value){
            ElMessage.error('执行人与您不一致');
            return;
        }
        if(commitData.value.storage == '' || commitNumber.value == 0 || userName.value == ''){
            ElMessage.error('请完整填写信息');
            return;
        }
        commitData.value.btocId = transferData.value.btoc_id;
        commitData.value.personJH = userName.value;
        commitData.value.productNum = commitNumber.value;
        commitData.value.sku = transferData.value.sku;
        commitData.value.statusTime = getDate();
        // console.log(commitData.value);

        axios.post('/api/Corders/commitjh',commitData.value,
        {headers: {'Content-Type': 'application/json;'}}
        )
        .then(res => {
            ElMessage.success('提交成功');
            commitData.value.sku = ''
            commitNumber.value = 0;
            getCommitNum(transferData.value.btoc_id);
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })

    }
    //返回
    const backmain = () => {
        showDetail.value = false;
        commitNumber.value = 0;
        commitData.value.storage = '';  
        commitData.value.sku = '';
        if(statusradio.value == '未完成'){
            refresh();
        }else{
            checkComplete();
        }
    }
    //缺货
    const lackGoods = () => {
        if(transferData.value.personJH !== userName.value){
            ElMessage.error('执行人与您不一致');
            return;
        }
        axios.post('/api/Corders/lackGoods',{btocId:transferData.value.btoc_id},{
            headers: {'Content-Type': 'application/json;'}
        })
        .then(res => {
            ElMessage.success('提交缺货成功');
            backmain();
            // transferData.value.complete = '缺货';
        })
       .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
       })
    }
    //库位号查询
    const checkSkuStorage = () => {
        if(transferData.value.sku == ''){
            ElMessage.error('数据传输错误');
            return;
        }
        axios.post('/api/Corders/checkSkuStorage',{sku:transferData.value.sku},{
            headers: {'Content-Type': 'application/json;'}
        })
        .then(res => {
            console.log(res.data.data);
            storageList.value = res.data.data;
            ElMessage.success('库位号查询成功');
        })
        .catch(error => {
            console.log('错误状态码:', error.response?.status);
            console.log('错误信息:', error.response?.data.message);
            ElMessage.error(error.response?.data.message);
        })
    }
    //音乐播放
   const initAudio = async () => {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (!audioBuffer) {
            const res = await fetch("/jh.mp3");
            const arrayBuffer = await res.arrayBuffer();
            audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        }
    };
    const music = () => {
        if (!audioCtx) {
            initAudio()
        }

        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = audioBuffer;
        audioSource.connect(audioCtx.destination);
        audioSource.start(0);
    };
    

    

</script>
<style scoped>
    .main-box {
        width: 100vw;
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
        overflow: auto;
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
    .task-left{
        display: inline-block;
        width: 50%;
        height: 100%;
        padding-left: 0.5vw;
        font-size: 4vw;
        line-height: 6.4vw;
    }
    .task-right{

        float: right;
        width: 40%;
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
        font-size: 18px;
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
        justify-content: space-between;
        align-items: center;
        /* margin-bottom: 8vh; */
        margin-top: 20px;
    
    }
    span{
        margin-left: 10px;
    }
    .detail-box2{
        height: 65vh;
        /* background-color: #ce4747; */
        overflow: auto;
    }
    .commit-box{
        height: 30px;
        line-height: 30px;
        font-size: 16px;
        text-align: center;
    }
    .commit-box:last-child{
        margin-bottom: 30px;
    }
</style>