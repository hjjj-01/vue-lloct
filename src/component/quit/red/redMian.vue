<template>
  <div class="admin-container">
     <el-icon @click="files" class="icon-files" size="20" ><Files/></el-icon>
     <el-icon @click="music" class="icon-music" size="20"  ><Mic/></el-icon>

      <div class="rank-box">
        <div class="rank-title">实时战况</div>
        <div class="rank-list">
          <div class="list-header">
            <span class="col-rank">排名</span>
            <span class="col-name">姓名</span>
            <span class="col-money">金额</span>
          </div>
          
          <transition-group name="list">
            <li v-for="(item, index) in rankList" :key="index" class="list-item">
              <span class="col-rank">
                <i v-if="index === 0">🥇</i>
                <i v-else-if="index === 1">🥈</i>
                <i v-else-if="index === 2">🥉</i>
                <span v-else>{{ index + 1 }}</span>
              </span>
              <span class="col-name">{{ item.userName }}</span>
              <span class="col-money">{{ item.amount }}元</span>
            </li>
          </transition-group>

          <div v-if="rankList.length === 0" class="empty-tip">
            暂无数据，等待开抢...
          </div>
        </div>
      </div>
    <div class="red-packet-container">
        <div class="control-area">
          <div class="header">
            <h1>红包雨总控台</h1>
            <p>STATUS: <span :class="statusColor">{{ statusText }}</span></p>
          </div>

          <div 
            class="control-btn" 
            :class="status"
            @click="handleButtonClick"
          >
              <span v-if="status === 'idle'">START</span>
              <span v-else-if="status === 'counting'" class="count-num">{{ count }}</span>
              <span v-else-if="status === 'running'">STOP</span>
              
              <div v-if="status === 'running'" class="ripple"></div>
              <div v-if="status === 'running'" class="ripple delay"></div>
          </div>

          <div class="tips">
            {{ tipText }}
          </div>
          
          <div class="btn-group">
            <el-button @click="initRedbox" type="primary" plain class="action-btn">重置红包池</el-button>
            <el-button @click="refreshRank" class="action-btn">刷新榜单</el-button>
          </div>
      </div>
    </div>
    

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import {Mic,Files} from '@element-plus/icons-vue'
import * as XLSX from 'xlsx';


// --- 控制台状态 ---
const status = ref('idle');
const count = ref(3);

// --- 排行榜数据 ---
const rankList = ref([]);
let rankTimer = null;

//音乐
let audioCtx = null;
let audioBuffer = null;
let audioSource = null;

// --- 状态计算 ---
const statusText = computed(() => {
  if (status.value === 'idle') return '等待指令';
  if (status.value === 'counting') return '准备发射...';
  if (status.value === 'running') return '正在下雨';
  return '';
});

const statusColor = computed(() => {
  if (status.value === 'idle') return 'text-green';
  if (status.value === 'counting') return 'text-yellow';
  if (status.value === 'running') return 'text-red';
  return '';
});

const tipText = computed(() => {
  if (status.value === 'idle') return '点击按钮开始 3 秒倒计时';
  if (status.value === 'counting') return '正在倒数...';
  if (status.value === 'running') return '点击按钮立刻结束活动';
  return '';
});

// --- 核心逻辑 ---

// 获取排行榜数据
const fetchRankData = async () => {
  try {
    const res = await axios.get('http://134.175.18.3:3000/api/records');
    
    if (res.data.data) {
      const rawList = res.data.data;
      
      // step 1: 定义一个对象用来存储 { 姓名: 总金额 }
      const userMap = {};

      // step 2: 遍历原始列表进行累加
      rawList.forEach(item => {
        const name = item.userName;
        // 注意：接口返回的 amount 可能是字符串，一定要转 Number，否则会变成字符串拼接
        const money = Number(item.amount); 

        if (userMap[name]) {
          // 如果已经在 map 里了，就累加
          userMap[name] += money;
        } else {
          // 如果是第一次出现，就初始化
          userMap[name] = money;
        }
      });

      // step 3: 将 map 对象转回数组格式 [{userName: 'xx', amount: 100}, ...]
      const mergedList = Object.keys(userMap).map(name => {
        return {
          userName: name,
          amount: userMap[name]
        };
      });

      // step 4: (重要) 既然合并了，通常需要重新按金额从大到小排序
      mergedList.sort((a, b) => b.amount - a.amount);

      // 赋值给响应式变量
      rankList.value = mergedList;
    }
  } catch (error) {
    console.error("获取排行榜失败", error);
  }
};

// 手动刷新
const refreshRank = () => {
  fetchRankData();
  ElMessage.success('榜单已刷新');
}

const handleButtonClick = () => {
  if (status.value === 'idle') startCountdown();
  else if (status.value === 'counting') return;
  else if (status.value === 'running') stopRain();
};

const startCountdown = () => {
  status.value = 'counting';
  count.value = 3;
  const timer = setInterval(() => {
    count.value--;
    if (count.value <= 0) {
      clearInterval(timer);
      startRain();
    }
  }, 1000);
};

const startRain = async () => {
  try {
    await axios.post('http://134.175.18.3:3000/api/admin/start-rain');
    status.value = 'running';
    ElMessage.success('红包雨开始！');
    startPolling(1000);
  } catch (e) {
    status.value = 'idle';
    ElMessage.error('连接服务器失败');
  }
};

const stopRain = async () => {
  try {
    await axios.post('http://134.175.18.3:3000/api/admin/stop-rain');
    status.value = 'idle';
    ElMessage.info('活动已结束');
    startPolling(5000);
  } catch (e) {
    ElMessage.error('停止失败');
  }
};

const initRedbox = async () => {
  try {
    await axios.get('http://134.175.18.3:3000/api/reset-packets');
    ElMessage.success('红包池已重置');
    // 重置时清空排行榜数据
    rankList.value = [];
  } catch (e) {
    ElMessage.error('初始化失败');
  }
};

// 轮询控制函数
const startPolling = (intervalTime) => {
  if (rankTimer) clearInterval(rankTimer);
  rankTimer = setInterval(fetchRankData, intervalTime);
};

onMounted(() => {
  fetchRankData(); 
  startPolling(2000); 
});

onUnmounted(() => {
  if (rankTimer) clearInterval(rankTimer);
});

const initAudio = async () => {
      if (!audioCtx) {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (!audioBuffer) {
          const res = await fetch("/pd_bigmusic.mp3");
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
const files =async () => {
    const res = await axios.get('http://134.175.18.3:3000/api/records');
    const exportData = res.data.data.map(item => ({
        '员工姓名': item.userName,
        '获取金额': item.amount,
        '抢到时间': item.timestamp,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, '抽奖记录.xlsx');
}
</script>

<style scoped>
.admin-container {
  width: 99vw;
  height: 98.5vh;
  position: relative;
  background-image: url('https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/redMian.png'); 
  background-size: cover;
  background-position: center;
  color: white;
  overflow: hidden;
}


/* 左侧排行榜样式*/
.rank-box {
  width: 20vw;
  height: 90vh;
  position: absolute;
  top: 5vh;
  left: 5vh;
  background: rgba(30, 30, 30, 0.6);
  backdrop-filter: blur(5px); 
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 0 20px rgba(0,0,0,0.5);
}

.rank-title {
  padding: 20px;
  font-size: 1.7rem;
  font-weight: bold;
  color: #facc15;
  text-align: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0,0,0,0.2);
}

.rank-list {
  flex: 1;
  overflow-y: auto; 
  padding: 10px;
}

.rank-list::-webkit-scrollbar { width: 4px; }
.rank-list::-webkit-scrollbar-thumb { background: #444; border-radius: 2px; }

.list-header {
  display: flex;
  padding: 10px;
  font-size: 1.5rem;
  color: #eee9e9;
  border-bottom: 1px solid rgba(255,255,255,0.05);
}

.list-item {
  display: flex;
  padding: 12px 10px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  align-items: start;
  transition: all 0.3s;
  font-size: 1.3rem;

}
.list-item:hover {
  background: rgba(255,255,255,0.05);
}

.col-rank { width: 50px; text-align: center; }
.col-name { flex: 1; padding-left: 50px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.col-money { width: 80px;font-size:25px;padding-right: 20px; text-align: right; color: #f0e329; font-weight: 700; }

.empty-tip {
  text-align: center;
  color: #666;
  margin-top: 50px;
}

/* 列表动画 */
.list-enter-active,
.list-leave-active {
  transition: all 0.5s ease;
}
.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}

/*右侧控制区*/
.red-packet-container {
    width: 99.5vw;
    height: 92vh;
    top: 100px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    /* background-color: #15803d; */
}
.control-area {
  width: 600px;
  height: 92vh;
  display: flex;
  flex-direction: column;
  justify-content: start;
  align-items: center;
  position: relative;
}

.header {
  /* position: absolute; */
  /* top: 10%; */
  margin-top: 40px;
  text-align: center;
}

.header h1 {
  font-size: 4rem;
  letter-spacing: 3px;
  /* margin-bottom: 10px; */
  color: #eee;
  text-shadow: 0 0 10px rgba(255,255,255,0.1);
}

.header p {
  font-size: 2.2rem;
  color: #e4dede;
  font-family: monospace;
}

.text-green { color: #42db7a; }
.text-yellow { color: #facc15; }
.text-red { color: hsl(56, 100%, 57%); text-shadow: 0 0 10px #f87171; }

.control-btn {
    width: 320px;
    height: 320px;
    margin-top: 2.5vh;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 4rem;
    font-weight: bold;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    position: relative;
    box-shadow: 0 10px 40px rgba(0,0,0,0.6);
    user-select: none;
}

.control-btn.idle {
  background: #15803d;
  color: white;
  border: 4px solid #14532d;
  box-shadow: 0 0 30px rgba(34, 197, 94, 0.2);
}
.control-btn.idle:hover {
  transform: scale(1.05);
  box-shadow: 0 0 50px rgba(34, 197, 94, 0.5);
}

.control-btn.counting {
  background: #e7aa24;
  color: #000;
  border: 4px solid #713f12;
  font-size: 6rem;
  cursor: default;
}
.count-num { animation: popNum 0.9s infinite; }

.control-btn.running {
  background: #e0612f;
  color: white;
  border: 4px solid #7f1d1d;
  box-shadow: 0 0 40px rgba(239, 68, 68, 0.5);
  z-index: 10;
}
.control-btn.running:active { transform: scale(0.95); }

.ripple {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 200px; height: 200px;
  border-radius: 50%;
  border: 2px solid #e3e4d1;
  opacity: 0;
  animation: rippleAnim 2s linear infinite;
  z-index: -1;
}
.ripple.delay { animation-delay: 1s; }

@keyframes rippleAnim {
  0% { width: 200px; height: 200px; opacity: 0.8; }
  100% { width: 600px; height: 600px; opacity: 0; }
}

@keyframes popNum {
  0% { transform: scale(0.5); opacity: 0; }
  50% { transform: scale(1.2); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

.tips {
    margin-top: 2.2vh;
    color: #d4cfcf;
    font-size: 1.2rem;
 }

.btn-group {
  margin-top: 5vh;
}
.action-btn {
  width: 120px;
  height: 50px;

  background: linear-gradient(180deg, #e63946 0%, #b91c1c 100%);
  border: 3px solid #ffd700;
  color: #ffffff;

  border-radius: 100px; 
  font-weight:400; 
  font-size: 18px;
  cursor: pointer;    
  
  box-shadow: 0 4px 6px rgba(185, 28, 28, 0.4);
  
  transition: all 0.2s ease-in-out;
}

.action-btn:hover {
  background: linear-gradient(180deg, #ff5e6c 0%, #d32f2f 100%);
  box-shadow: 0 0 10px rgba(255, 215, 0, 0.6), inset 0 0 5px rgba(255, 255, 255, 0.2);
  border-color: #fffacd; /* 边框变亮金 */
}

.action-btn:active {
  transform: translateY(2px); /* 向下按压 */
  box-shadow: 0 1px 2px rgba(185, 28, 28, 0.4); /* 阴影变小 */
}
.icon-music{
    position:absolute;
    top: 5px;
    right: 5px;
}
.icon-music:hover{
    cursor: pointer;
}
.icon-files{
    position:absolute;
    top: 5px;
    right: 30px;
}
.icon-files:hover{
    cursor: pointer;
}
</style>