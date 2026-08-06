<template>
    <div>
        <div style="width: 0; height: 0; overflow: hidden; position: absolute; z-index: -999;">
            <img src="https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/openred.png">
            <img src="https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/box1.png">
            <img src="https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/box1.png">
        </div>
        <div class="login-container" v-if="isShow">
            <div class="login-card">
            <div class="login-header">
                <h2>恭喜发财</h2>
                <p>登录账号开始抢红包</p>
            </div>

            <form @submit.prevent="handleLogin">
                <div class="form-group">
                <input 
                    v-model="username" 
                    type="text" 
                    class="input-field" 
                    placeholder="请输入你的姓名" 
                    required
                >
                </div>
                <button 
                type="submit" 
                class="login-btn" 
                :disabled="isLoading"
                :class="{ 'is-loading': isLoading }"
                >
                {{ isLoading ? '登录中...' : '立即登录' }}
                </button>
            </form>

            
            </div>
        </div>
        <div class="title" v-if="!isShow">
                <span>姓名：{{ username }}</span>
                <span>金额：{{ amountAll }}元</span>
            </div>
        <div class="red-packet-container"  v-if="!isShow">  
            
            <div class="bg-pattern"></div>
            <div class="content decoration-border">
            <h1>新年快乐!</h1>
            <p>拉森科技祝您<br>新年新气象，好运连连</p>
                
            </div>

            <div class="packet-layer">
            <div
                v-for="packet in packetList"
                :key="packet.id"
                class="falling-item"
                :class="{ 'pop': packet.isPopped }"
                :style="packet.style"
                @click="handlePacketClick(packet.id)"
            >
                <img 
                    :src="packet.imageUrl" 
                    alt="红包" 
                    style="width: 100%; height: 100%; object-fit: contain;"
                >
            </div>
            </div>
        </div>
        <el-dialog
            v-model="showResultDialog"
            width="280px"
            align-center
            center
            :show-close="false"
            :close-on-click-modal="false"
            class="red-packet-dialog"
            >
            <div style="text-align: center;padding: 10px;">
                <div v-if="currentAmount > 0">
                <p style="font-size: 20px; color: black;">恭喜发财，大吉大利！</p>
                <h1 style="color: #f56c6c; font-size: 40px; margin: 10px 0;">
                    {{ currentAmount }} <span style="font-size: 16px;">元</span>
                </h1>
                </div>
                
                <div v-else>
                <p style="font-size: 25px; color: #999;">拉森科技祝您</p>
                <p style="font-size: 16px; color: black;">{{textMessage}}</p>
                </div>
            </div>
        </el-dialog>
    </div>
  
</template>

<script setup>
import axios from 'axios';
import { ref, onMounted, onUnmounted,reactive } from 'vue';
import { ElMessage } from 'element-plus';

const packetList = ref([]);
let timer = null;
let timer2 = null;
let idCounter = 0;
let idCounter2 = 0;
const showResultDialog = ref(false); // 控制弹窗
const currentAmount = ref(0);        // 抢到的金额
const textMessage = ref("")
const amountAll = ref(0);           // 红包总额
const isShow = ref(true);
const username = ref(''||localStorage.getItem('redName'));
const itemsPool = [
    'https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/box1.png',
    'https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/box2.png',
]; 

const itemsPool2 = [
    "https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/gold.png",
    "https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/gold2.png",
];
// 生成单个掉落物
const createPacket = () => {
  const id = idCounter++;
  const duration = Math.random() * 3 + 3; 
  const randomImage  = itemsPool[Math.floor(Math.random() * itemsPool.length)];

  const newPacket = {
    id: id,
    imageUrl: randomImage,
    type: 'red_packet',
    isPopped: false,
    style: {
      left: Math.random() * 100 + 'vw', 
      width: (Math.random()*5+12) + 'vw',
      animationDuration: duration + 's',
      transform: `rotate(${Math.random() * 360}deg)`
    }
  };

  packetList.value.push(newPacket);

  setTimeout(() => {
    removePacket(id);
  }, duration * 1000 + 500);
};
const createPacket2 = () => {
  const id = idCounter2++;
  const duration = Math.random() * 3 + 3; 
  const randomImage  = itemsPool2[Math.floor(Math.random() * itemsPool2.length)];

  const newPacket = {
    id: id,
    imageUrl: randomImage,
    type: 'text', // 保持这个 type='text' 为了让它不可点击（handlePacketClick里有判断）
    isPopped: false,
    style: {
      left: Math.random() * 100 + 'vw', 
      
      // ❌ 原代码错误：图片不能用 fontSize
      // fontSize: (Math.random() * 2 + 5) + 'vw', 
      
      // ✅ 修改点：改为 width，设置一个比红包稍小或不同的大小
      width: (Math.random() * 4 + 8) + 'vw', 
      
      animationDuration: duration + 's',
      transform: `rotate(${Math.random() * 360}deg)`
    }
  };

  packetList.value.push(newPacket);

  setTimeout(() => {
    removePacket(id);
  }, duration * 1000 + 500);
};

//  点击移除
const removePacket = (id) => {
  const index = packetList.value.findIndex(p => p.id === id);
  if (index !== -1) {
    packetList.value.splice(index, 1);
  }
};

// 点击交互
const handlePacketClick = (id) => {
  const packet = packetList.value.find(p => p.id === id);
  if (packet && !packet.isPopped && packet.type !== 'text') {
    packet.isPopped = true; 
    setTimeout(() => {
      removePacket(id);
    }, 300);
    const redisData = {
        userName:username.value,
    }
    axios.post('http://134.175.18.3:3000/api/claim',{redisData},{ headers: {'Content-Type': 'application/json'} }
    )
    .then(res => {
        if(res.data.message == "money"){
          const amount = res.data.amount;
          currentAmount.value = amount;
          console.log(amountAll.value+amount);
          amountAll.value = parseInt(amountAll.value) + parseInt(amount);
        }else{
          currentAmount.value = 0;
          const text = res.data.textmessage;
          textMessage.value = text
          console.log(textMessage.value)
        }
        // 打开弹窗
        showResultDialog.value = true;
        setTimeout(() => {
          showResultDialog.value = false;
        }, 1000);

     })
    .catch(error => {
        console.log('错误状态码:', error.response?.status);
        console.log('错误信息:', error.response?.data.message);
        ElMessage.error(error.response?.data.message);
    })
  }
};
// 登录逻辑
const handleLogin = async () => {
   axios.post('http://134.175.18.3:8080/api/Year/pd/selectUser',{person:username.value},{ headers: {'Content-Type': 'application/json'} }
   )
  .then(res => {
      console.log(res.data);
      if(res.data.message == "账号存在"){
          ElMessage.success("登录成功！");
          localStorage.setItem('redName', username.value);
          isShow.value = false;
      }else{
        ElMessage.error(res.data.message+",请先扫码二维码登录");
      }
   })
  .catch(error => {
      console.log('错误状态码:', error.response?.status);
      console.log('错误信息:', error.response?.data.message);
      ElMessage.error(error.response?.data.message);
   })
   
};
// 初始化 WebSocket
    let ws = null;
   const initWebSocket = () => {
    ws = new WebSocket('ws://134.175.18.3:3001');
    ws.onopen = () => console.log('WebSocket 已连接');
    ws.onmessage = (msg) => {
        const data = JSON.parse(msg.data);
        if(data.type==='red_packet' && data.data == "start"){
            console.log('WebSocket 收到消息: 活动开始');
            
            if (!timer) timer = setInterval(createPacket, 200);
            if (!timer2) timer2 = setInterval(createPacket2, 500); 
        }else{
            clearInterval(timer);
            clearInterval(timer2);
            timer = null;
            timer2 = null;
        }
    }
    ws.onclose = ()=>{ setTimeout(initWebSocket,5000); };
};
//获取红包登录状态
const getRedStatus = async () => {
  try {
    const res = await axios.get('http://134.175.18.3:3000/api/getStart');
    console.log(res);
    if(res.data == true){
        console.log('红包活动开始');
        timer = setInterval(createPacket, 200);
        timer2 = setInterval(createPacket2, 500);
    }else{
        console.log('红包活动未开始');
    }
  } catch (error) {
    console.log('错误状态码:', error.response?.status);
    console.log('错误信息:', error.response?.data.message);
    ElMessage.error(error.response?.data.message);
  }
}


// --- 生命周期 ---
onMounted(() => {
  // preloadImages(itemsPool);
  // preloadImages(Imgbackground);
  initWebSocket();
  getRedStatus();
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
  if (timer2) clearInterval(timer2);
  packetList.value = [];
  if (ws) ws.close();
});
</script>

<style scoped>
.title {
    font-size: 20px;
    background-color: #cc2d2d;
    padding: 10px 15px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid rgba(231, 34, 34, 0.2);
}

.title span {
    font-weight: bold;
    font-family: "Microsoft YaHei", sans-serif;
    
    background-image: linear-gradient(to bottom, #fff, #ffe082); 
    -webkit-background-clip: text; 
    background-clip: text;
    color: transparent; 
    filter: drop-shadow(0 1px 1px rgba(160, 0, 0, 0.3));
}
.red-packet-container {
  position: relative;
  width: 100%;
  height: 92vh;
  overflow: hidden;
  background-image: url("https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/redbox.jpg");
  background-size: cover;
  background-position: center;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: center;
  color: #fcd68a;
  padding-top: 30px;
  box-sizing: border-box;
}




.content {
  z-index: 10;
  text-align: center;
  position: relative;
  padding: 1.5rem 2rem;
  
  background: rgba(100, 0, 0, 0.3);
  border: 2px solid #ffde00;
  border-radius: 20px;
  backdrop-filter: blur(8px);
  
  box-shadow: 
    0 0 10px #ffde00, 
    inset 0 0 10px #ffde00;
}
.content::before, .content::after {
    content: '✳'; 
    position: absolute;
    color: #fcd68a;
    font-size: 1.5rem;
    opacity: 0.8;
}
.content::before { top: -10px; left: -10px; }
.content::after { bottom: -10px; right: -10px; }


h1 {
  font-size: 2.5rem;
  margin: 0  10px;
  background: linear-gradient(to bottom, #fff1c6, #fcd68a);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(1px 1px 2px rgba(0,0,0,0.3));
}

p {
  font-size: 1.1rem;
  margin-top: 12px;
  line-height: 1.5;
  color: #ffd1c6;
}


/* 红包层*/
.packet-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 20; 
}

.falling-item {
  position: absolute;
  top: -80px;
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  animation-name: fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform, top;
  text-shadow: 0 0 5px rgba(255, 215, 0, 0.5);
}

@keyframes fall {
  0% { top: -10%; }
  100% { top: 110%; transform: rotate(720deg); }
}

.pop {
  animation: popAnim 0.3s ease-out forwards !important;
}

@keyframes popAnim {
  0% { transform: scale(1); opacity: 1; filter: brightness(1); }
  50% { transform: scale(1.8); opacity: 0.7; filter: brightness(2); }
  100% { transform: scale(2.5); opacity: 0; }
}

@media (max-width: 768px) {
  .caishen-top { max-height: 110px; }
  h1 { font-size: 2rem; }
  p { font-size: 1rem; }
  .content { padding: 1.2rem 1.8rem; }
}

.login-container {
  width: 100%;
  min-height: 100vh; 
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  background: radial-gradient(circle at center top, #ff5722, #d81b60, #880e4f);
  position: relative;
  font-family: "Microsoft YaHei", sans-serif;
}
.login-container::before, .login-container::after {
  content: '';
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  pointer-events: none;
  background-image: 
      radial-gradient(circle, #ffd700 2px, transparent 2px),
      radial-gradient(circle, #ffd700 1px, transparent 1px);
  background-size: 60px 60px;
  background-position: 0 0, 30px 30px;
  animation: goldRise 20s linear infinite;
  opacity: 0.2;
  z-index: 1;
}
.login-container::after {
   background-size: 90px 90px;
   background-position: 15px 15px, 45px 45px;
   animation-duration: 30s;
   opacity: 0.1;
}

@keyframes goldRise {
  from { transform: translateY(0); }
  to { transform: translateY(-100%); }
}

.login-card {
  width: 90%;
  max-width: 420px;
  background: #fffef8; 
  padding: 2rem 2rem;
  border-radius: 20px;
  box-shadow: 0 15px 35px rgba(136, 14, 79, 0.5), 
              0 5px 15px rgba(255, 215, 0, 0.3);
  text-align: center;
  position: relative;
  z-index: 10;
  border: 2px solid #eebf5d;
  overflow: hidden;
}

.login-card::before {
  content: '';
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  width: 120%;
  height: 50px;
  background: radial-gradient(farthest-side at 50% 100%, #d81b60, #ff5722);
  border-radius: 50%;
  z-index: -1;
  opacity: 0.15;
}

.login-header h2 {
  background: linear-gradient(to right, #d4af37, #ff5722);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-size: 1.8rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
  letter-spacing: 2px;
}
.login-header p {
  color: #999;
  font-size: 0.9rem;
  margin-bottom: 2rem;
}

.form-group {
  margin-bottom: 2rem;
  text-align: left;
}

.input-field {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid #f0e6d2;
  background-color: #fffcf5;
  border-radius: 10px;
  font-size: 1rem;
  transition: all 0.3s ease;
  outline: none;
  color: #333;
  box-sizing: border-box; 
}

.input-field:focus {
  border-color: #ff5722;
  box-shadow: 0 0 10px rgba(255, 87, 34, 0.2);
  background-color: #fff;
}

.login-btn {
  width: 50%;
  padding: 14px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(45deg, #d81b60, #ff5722, #d4af37);
  background-size: 200% auto;
  color: white;
  font-size: 1.1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.4s ease;
  box-shadow: 0 5px 15px rgba(216, 27, 96, 0.4);
  letter-spacing: 4px;
}

.login-btn:hover:not(:disabled) {
  background-position: right center;
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(216, 27, 96, 0.6);
}

.login-btn:active:not(:disabled) {
  transform: translateY(1px);
  box-shadow: 0 3px 10px rgba(216, 27, 96, 0.4);
}

.login-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  background: #ccc; 
  box-shadow: none;
}
.login-footer {
  margin-top: 1.5rem;
  font-size: 0.9rem;
  color: #888;
  display: flex;
  justify-content: space-between;
}

.login-footer a {
  color: #d81b60;
  text-decoration: none;
  transition: color 0.3s;
}
.login-footer a:hover {
  color: #ff5722;
}

/* --- 极小屏幕适配 --- */
@media (max-height: 600px) {
  .login-card {
      padding: 1.5rem;
  }
  .login-header h2 {
      font-size: 1.5rem;
  }
}
</style>
<style>
.red-packet-dialog {
    background-image: url("https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/openred.jpg") !important;
    background-size: cover !important;
    background-position: center !important;
    background-size: 100% 100% !important;
    background-repeat: no-repeat;
    background-position: center;

    --el-dialog-bg-color: transparent !important;
    background-color: transparent !important;
    box-shadow: none !important;
    
    /* border: none !important; */
    border: 2px solid #ddb139 !important;
}

/* 去掉弹窗 body 的默认内边距和背景，防止有白边 */
.red-packet-dialog .el-dialog__body {
    background: transparent !important;
    padding: 0 !important;
}

/* 调整标题颜色 */
.red-packet-dialog .el-dialog__title {
    color: #fcd68a !important; /* 金色标题 */
}
</style>  