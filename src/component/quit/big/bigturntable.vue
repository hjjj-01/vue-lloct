<template>
  <div class="gala-stage">
    <el-icon @click="music" class="icon-music" size="20"  ><Mic /></el-icon>
    <div class="bg-layer stars"></div>
    <div class="bg-layer spotlight"></div>
    <div class="bg-layer particles">
      <span style="float:left"><img src="/public/photo/lasen.png" alt=""></span>
    </div>

    <header class="stage-header">
      <span class="gala-title">拉森科技普达仓2026年 年会盛典</span>
      <p class="gala-subtitle">Lasen Technology 2026 Annual Gala</p>
    </header>

    <main class="machines-container">
      <section class="machine-card card-blue">
        <div class="card-glass-bg"></div>
        <div class="machine-title">幸运员工</div>
        
        <div class="machine-body">
          <div class="cage name-cage" :class="{ 'fast-spin': nameState === 'RUNNING' }">
            <div 
              v-for="ball in nameBalls" 
              :key="'n'+ball.id" 
              class="ball ball-silver"
              :style="ball.style"
            >
              {{ ball.content }}
            </div>
          </div>
          <div class="machine-base base-blue"></div>
        </div>

        <div class="result-display" :class="{ 'has-value': finalName }">
          <span class="label">当前中奖人</span>
          <div class="value">{{ finalName || '等待揭晓' }}</div>
        </div>

        <button 
          class="ctrl-btn btn-neon-blue"
          @click="handleNameDraw2"
          :disabled="nameState === 'RUNNING' || overlayState !== 'NONE'"
        >
          <span class="btn-text">{{ nameBtnText }}</span>
        </button>
      </section>

    </main>

    <aside class="history-corner">
      <div class="sidebar-glass-bg"></div>
      <div class="sidebar-header">
        <span class="icon"></span> 历史榜单 <span style="font-size:0.8em; margin-left:auto; opacity:0.7">(点击查看)</span>
      </div>
      
      <div class="history-list-container">
        <transition-group name="list-anim" tag="ul" class="history-list">
          <li 
            v-for="record in historyList" 
            :key="record.id" 
            class="history-item clickable" 
            :class="record.type"
            @click="openHistoryDetail(record)"
          >
            <div class="record-time">{{ record.time }}</div>
            <div class="record-content">
              <span class="badge">人物</span>
              <span class="text">{{ record.result }}</span>
            </div>
          </li>
          <li v-if="historyList.length === 0" class="empty-state" key="empty">
            暂无记录
          </li>
        </transition-group>
      </div>
    </aside>

    <transition name="modal-pop">
      <div v-if="overlayState !== 'NONE'" class="reveal-overlay">
        <div class="overlay-backdrop" @click="isHistoryView ? closeOverlay() : null"></div>
        <div class="light-rays"></div>

        <div class="dragon-egg" :class="{ 'cracked': isCracked }">
          
          <div class="scroll-content" :class="overlayState">
            <div class="scroll-inner">
              
              <div class="text-container" :style="{ opacity: (isCanvasReady || isHistoryView) ? 1 : 0 }">
                <div class="congrats-text">{{ isHistoryView ? '历史记录' : '幸运降临' }}</div>
                
                <template v-if="Array.isArray(tempResult)">
                    <div class="result-grid">
                        <div v-for="(name, index) in tempResult" :key="index" class="grid-item">
                            {{ name }}
                        </div>
                    </div>
                </template>
                
                <template v-else>
                  <div class="result-big-text">{{ tempResult }}</div>
                  <div v-if="tempResult === '杨传宗'">
                      <img src="/public/photo/123.png" alt="" style="max-height: 140px; margin-top: 10px;">
                    </div>
                </template>
              </div>
            </div>
          </div>

          <div class="shell left-shell" :class="overlayState"></div>
          <div class="shell right-shell" :class="overlayState"></div>
        </div>

        <button v-if="isScratchedDone || isHistoryView" class="close-overlay-btn" @click="closeOverlay">
          {{ isHistoryView ? '关闭' : '确认记录' }}
        </button>
      </div>
    </transition>
  </div>
</template>

<script setup>
import axios from 'axios';
import { ElMessage } from 'element-plus';
import { ref, computed, onMounted, nextTick, onUnmounted } from 'vue';
import {Mic} from '@element-plus/icons-vue'



// ---  数据配置 ---
const name1 = ref([]);//正常名单
const name2 = ref([]);//惩罚人名单

// ---状态定义 ---
const nameState = ref('IDLE');
const overlayState = ref('NONE'); 
const isCracked = ref(false);
const isHistoryView = ref(false); 

// 刮刮乐状态
const scratchCanvas = ref(null);
const isScratchedDone = ref(false); 
const isCanvasReady = ref(false);   
let ctx = null;
let isDrawing = false;

// 结果数据
const finalName = ref('');
const tempResult = ref(''); 

// 动画球体
const historyList = ref([]);
const nameBalls = ref([]);
let animationFrameId = null;
//音乐
let audioCtx = null;
let audioBuffer = null;
let audioSource = null;

const getDate = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();
        
        return `${year}-${month}-${day} ${hour}:${minute}`;
    }

// --- 3. 初始化 ---
onMounted(() => {
  getNames(); 
  getBadNames();
  startIdleMotion(); 
  initWebSocket();
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  if(animationFrameId) cancelAnimationFrame(animationFrameId);
});

//获取未抽名单
const getNames = () => {
    axios.post('http://134.175.18.3:8080/api/Year/pd/getUser')
    .then(res => {
        name1.value = res.data.data.map(item => item.person);
        nameBalls.value = createBalls(20, name1.value); // 初始化摇奖机可视化内容
    })
    .catch(error => {
        console.log(error);
    });

}
//获取惩罚名单
const getBadNames = () => {
    axios.post('http://134.175.18.3:8080/api/Year/pd/getBadUsers')
    .then(res => {
        name2.value = res.data.data.map(item => item.person);
        console.log(name2.value);
    })
    .catch(error => {
        console.log(error);
    });
}
// 初始化 WebSocket
let ws = null;
const initWebSocket = () => {
    ws = new WebSocket('ws://134.175.18.3:3001');
    ws.onopen = () => console.log('WebSocket 已连接');
    ws.onmessage = (msg) => {
        const data = JSON.parse(msg.data);
        console.log('WebSocket 收到消息:', data);
        
        if(data.type==='bigturntable' && data.data == "one"){
            console.log('WebSocket 收到消息:', data);
            handleNameDraw2();
        }else if(data.type==='bigturntable' && data.data == "more"){
            console.log('WebSocket 收到消息:', data);
            handleNameDraw4();
        }else if(data.type==='bigturntable' && data.data == "punish"){
            console.log('WebSocket 收到消息:', data);
            handleNameDraw3();
        }
        else{
          console.log("不是该频道")
        }
    }
    ws.onclose = ()=>{ setTimeout(initWebSocket,5000); };
};
// --- 4. 抽奖流程控制 ---
// 抽老杨
const handleNameDraw = () => {
  if (nameState.value === 'RUNNING') return;
  nameState.value = 'RUNNING';
  // 3秒动画后出结果
  setTimeout(() => {
    nameState.value = 'IDLE';
    const winner = "杨传宗"; 
    tempResult.value = winner;
    openOverlay2('NAME');
  }, 3000);
};

// 抽一位
const handleNameDraw2 = () => {
  if (nameState.value === 'RUNNING') return;
  nameState.value = 'RUNNING';
  setTimeout(() => {
    nameState.value = 'IDLE';
    const winner = name1.value[Math.floor(Math.random() * name1.value.length)];
    tempResult.value = winner;
    axios.post('http://134.175.18.3:8080/api/Year/pd/GoodComplete', {
        person: winner
    })
    .then(res => {
        getNames();
        ElMessage.success("抽奖成功！")
    })
    .catch(error => {
        console.log(error);
    });
    openOverlay2('NAME');
  }, 3000);
};

// 抽惩罚人
const handleNameDraw3 = () => {
  if (nameState.value === 'RUNNING') return;
  nameState.value = 'RUNNING';
  setTimeout(() => {
    nameState.value = 'IDLE';
    const winner = name2.value[Math.floor(Math.random() * name2.value.length)];
    axios.post('http://134.175.18.3:8080/api/Year/pd/BadComplete', {
        person: winner
    })
    .then(res => {
        getBadNames();
        ElMessage.success("回传成功！")
    })
    .catch(error => {
        ElMessage.error("回传失败，请稍后重试！")
        console.log(error);
    });
    tempResult.value = winner;
    openOverlay2('NAME');
  }, 3000);
};
// 抽四位
const handleNameDraw4 = () => {
  if (nameState.value === 'RUNNING') return;
  if (name1.value.length < 4) {
      ElMessage.error("名单不足四个人，无法抽奖！")
      return;
  }
  nameState.value = 'RUNNING';
  
  setTimeout(() => {
    nameState.value = 'IDLE';
    
    const shuffled = [...name1.value].sort(() => 0.5 - Math.random());
    const winners = shuffled.slice(0, 4);
    
    tempResult.value = winners;
    axios.post('http://134.175.18.3:8080/api/Year/pd/GoodsComplete', {
        person: winners.join(','),
        createTime: getDate()
    })
    .then(res => {
         getNames();
         ElMessage.success("抽奖成功！")
    })
    .catch(error => {
        ElMessage.error("抽奖失败，请稍后重试！")
    })
    openOverlay2('NAME');
  }, 3000);
};
// 抽lina
const handleNameBoss = () => {
  if (nameState.value === 'RUNNING') return;
  nameState.value = 'RUNNING';
  setTimeout(() => {
    nameState.value = 'IDLE';
    tempResult.value = "Lina";
    openOverlay2('NAME');
  }, 3000);
};

// 打开弹窗（重置状态）- 带涂层
const openOverlay = (type) => {
  overlayState.value = type;
  isCracked.value = false;
  isScratchedDone.value = false;
  isCanvasReady.value = false; 
  isHistoryView.value = false; // 标记为新抽奖

  setTimeout(() => { 
    isCracked.value = true; 
    setTimeout(() => {
      initScratchCard();
    }, 600);
  }, 600);
};

// 打开弹窗无涂层效果
const openOverlay2 = (type) => {
  overlayState.value = type;
  isCracked.value = false; 
  isScratchedDone.value = true;
  isCanvasReady.value = true; 
  isHistoryView.value = false; // 标记为新抽奖

  setTimeout(() => { 
    isCracked.value = true; 
  }, 600);
};

// 点击历史记录打开详情
const openHistoryDetail = (record) => {
    // 复原数据
    tempResult.value = record.rawResult; 
    overlayState.value = record.type || 'NAME';
    isHistoryView.value = true; // 标记为历史模式
    
    // 直接展示状态
    isCracked.value = true;
    isScratchedDone.value = true; 
    isCanvasReady.value = true;
};

// 关闭弹窗（保存记录）
const closeOverlay = () => {  
  // 历史查看，直接关闭，不执行保存逻辑
  if (isHistoryView.value) {
      overlayState.value = 'NONE';
      isCracked.value = false;
      return;
  }

  if (Array.isArray(tempResult.value)) {
      finalName.value = "恭喜四位!"; 
  } else {
      finalName.value = tempResult.value;
  }

  const now = new Date();
  const timeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0') + ':' + now.getSeconds().toString().padStart(2, '0');
  
  const historyResult = Array.isArray(tempResult.value) 
      ? tempResult.value.join('、') 
      : tempResult.value;

  historyList.value.unshift({
    id: Date.now(),
    type: overlayState.value,
    result: historyResult,
    rawResult: tempResult.value, 
    time: timeStr
  });
  
  overlayState.value = 'NONE';
  isCracked.value = false;
  isScratchedDone.value = false;
};

// --- 5. 刮刮乐核心逻辑 ---
function initScratchCard() {
  nextTick(() => {
    const canvas = scratchCanvas.value;
    if (!canvas) return;

    const width = 340; 
    const height = 220; 
    canvas.width = width;
    canvas.height = height;

    ctx = canvas.getContext('2d');
    
    // 绘制涂层背景 (银色渐变)
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#bdc3c7');
    gradient.addColorStop(0.5, '#ecf0f1');
    gradient.addColorStop(1, '#95a5a6');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // 绘制涂层上的提示文字
    ctx.font = 'bold 24px Microsoft YaHei';
    ctx.fillStyle = '#7f8c8d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✨ 刮开赢好运 ✨', width / 2, height / 2);

    ctx.globalCompositeOperation = 'destination-out';
    isCanvasReady.value = true;
  });
}

function getPos(e) {
  const canvas = scratchCanvas.value;
  const rect = canvas.getBoundingClientRect();
  let clientX, clientY;
  
  if (e.changedTouches) {
    clientX = e.changedTouches[0].clientX;
    clientY = e.changedTouches[0].clientY;
  } else {
    clientX = e.clientX;
    clientY = e.clientY;
  }
  
  return {
    x: clientX - rect.left,
    y: clientY - rect.top
  };
}

function startScratch(e) {
  if (isScratchedDone.value) return;
  e.preventDefault();
  isDrawing = true;
  const pos = getPos(e);
  draw(pos.x, pos.y);
}

function scratching(e) {
  if (!isDrawing || isScratchedDone.value) return;
  e.preventDefault();
  const pos = getPos(e);
  draw(pos.x, pos.y);
}

function stopScratch() {
  if (!isDrawing) return;
  isDrawing = false;
  checkScratchPercent();
}

function draw(x, y) {
  if (!ctx) return;
  ctx.beginPath();
  ctx.arc(x, y, 25, 0, Math.PI * 2);
  ctx.fill();
}

function checkScratchPercent() {
  if (!ctx) return;
  const w = scratchCanvas.value.width;
  const h = scratchCanvas.value.height;
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  let scratchedPixels = 0;
  
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) scratchedPixels++;
  }

  const percent = scratchedPixels / (w * h);
  
  if (percent > 0.4) {
    isScratchedDone.value = true;
    scratchCanvas.value.style.opacity = '0'; 
  }
}

// --- 6. 视觉辅助函数 ---
const nameBtnText = computed(() => nameState.value === 'RUNNING' ? '洗牌中...' : '抽取幸运儿');

function createBalls(count, contentList) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    content: contentList.length > 0 ? contentList[i % contentList.length] : '', 
    x: Math.random() * 90, y: Math.random() * 90,
    vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5,
    style: {}
  }));
}

function startIdleMotion() {
  const update = () => {
    updateBalls(nameBalls.value, nameState.value === 'RUNNING');
    animationFrameId = requestAnimationFrame(update);
  };
  update();
}

function updateBalls(balls, isRunning) {
  const speedMultiplier = isRunning ? 20 : 0.8; 
  balls.forEach(ball => {
    ball.x += ball.vx * speedMultiplier; ball.y += ball.vy * speedMultiplier;
    if (ball.x <= 0 || ball.x >= 90) ball.vx *= -1;
    if (ball.y <= 0 || ball.y >= 90) ball.vy *= -1;
    ball.x = Math.max(0, Math.min(90, ball.x)); ball.y = Math.max(0, Math.min(90, ball.y));
    ball.style = {
      left: ball.x + '%', top: ball.y + '%',
      transform: isRunning ? `scale(1.1) rotate(${Math.random()*360}deg)` : `scale(1) rotate(0deg)`
    };
  });
}

const handleKeydown = (e) => {
  console.log('按键：', e.key)
  if (e.key === '1') { // 抽老杨
       handleNameDraw();
  }
  if (e.key === '2') { // 抽Lina
       handleNameBoss();
  }
  if (e.key === '3') { 
      handleNameDraw3();
  }
  if (e.key === '7') { // 抽一位
      handleNameDraw2();
  }
  if (e.key === '8') { // 抽四位
      handleNameDraw4();
  }
  
}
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
</script>

<style scoped>
   /* 全局样式 */
.gala-stage {
  position: relative;
  height: 98.5vh;
  width: 100%;
  overflow: hidden;
  background-image: url("https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/bigturntable.png");
  background-size: cover !important;
  background-position: center;
  background-repeat: no-repeat;
  font-family: 'Microsoft YaHei', sans-serif;
  color: #fff;
  display: flex; flex-direction: column; align-items: center;
}
.stars { background: radial-gradient(circle at 50% -20%, #c0392b 0%, #8e0e00 50%, #1a0000 100%); }
.spotlight { background: conic-gradient(from 0deg at 50% -50%, transparent 45%, rgba(255,215,0,0.1) 50%, transparent 55%); filter: blur(30px); }
.particles { background-image: radial-gradient(#ffd700 1px, transparent 1px); background-size: 60px 60px; opacity: 0.8; animation: particleFloat 60s linear infinite; }
@keyframes particleFloat { from { background-position: 0 0; } to { background-position: 0 -1000px; } }

.stage-header { width: 100vw; margin-top: 30px; text-align: center; z-index: 10; margin-bottom: 20px;}
.gala-title { font-size: 3.5rem; margin: 0; background: linear-gradient(to bottom, #fff8db, #ffd700, #d4a017); -webkit-background-clip: text; color: transparent; text-shadow: 0 5px 10px rgba(142, 14, 0, 0.5); font-weight: 900; letter-spacing: 5px; }
.gala-subtitle { font-size: 1.2rem; color: rgba(255,215,0,0.7); letter-spacing: 8px; text-transform: uppercase; margin-top: 10px; }


   /* 机器css */
.machines-container {
  flex-grow: 1;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
  padding-bottom: 150px;
  zoom:0.9;
}

   /* 摇奖记录 */
.history-corner {
  position: absolute;
  right: 20px;
  bottom: 20px;
  width: 280px;
  height: 350px;
  border-radius: 16px;
  padding: 15px;
  display: flex; flex-direction: column;
  border: 1px solid rgba(255, 215, 0, 0.2);
  box-shadow: 0 10px 30px rgba(0,0,0,0.6);
  z-index: 20;
}
.sidebar-glass-bg {
  position: absolute; top:0; left:0; width:100%; height:100%;
  background: rgba(40, 0, 0, 0.6);
  backdrop-filter: blur(10px);
  border-radius: 16px; z-index: -1;
}
.sidebar-header {
  font-size: 1rem; font-weight: bold; color: #ffd700;
  border-bottom: 1px solid rgba(255, 215, 0, 0.2);
  padding-bottom: 10px; margin-bottom: 10px;
  display: flex; align-items: center; gap: 8px;
  text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
}
.history-list-container {
  flex: 1; overflow-y: auto; padding-right: 2px;
  scrollbar-width: thin; scrollbar-color: #d35400 rgba(0,0,0,0.1);
}
.history-list-container::-webkit-scrollbar { width: 4px; }
.history-list-container::-webkit-scrollbar-thumb { background-color: #d35400; border-radius: 2px; }
.history-list { list-style: none; padding: 0; margin: 0; }

.history-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 10px;
  margin-bottom: 6px;
  border-radius: 8px;
  background: rgba(0,0,0,0.2);
  border-left: 3px solid transparent;
  transition: all 0.3s;
}
.history-item:hover { background: rgba(255,255,255,0.1); }
.history-item.clickable { cursor: pointer; }
.history-item.clickable:hover { transform: translateX(-3px); border-left-color: #fff; }

.history-item.NAME { border-left-color: #00d2ff; }
.record-time { font-size: 0.7rem; color: rgba(255,255,255,0.4); font-family: monospace; }
.record-content { text-align: right; display: flex; flex-direction: column; align-items: flex-end; }
.badge { font-size: 0.6rem; padding: 1px 4px; border-radius: 3px; margin-bottom: 2px; display: inline-block;}
.NAME .badge { background: rgba(0, 210, 255, 0.2); color: #00d2ff; }
.text { font-size: 0.9rem; font-weight: bold; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px; }
.empty-state { text-align: center; color: rgba(255,255,255,0.3); padding-top: 30px; font-size: 0.8rem; }

/* 列表动画 */
.list-anim-enter-active, .list-anim-leave-active { transition: all 0.5s ease; }
.list-anim-enter-from, .list-anim-leave-to { opacity: 0; transform: translateX(20px); }

   /* 机器样式 */
.machine-card {
  position: relative; width: 480px;height: 680px;; padding: 30px; border-radius: 28px;
  border: 1px solid rgba(255, 217, 0, 0.2); box-shadow: 0 30px 60px rgba(0,0,0,0.6);
  display: flex; flex-direction: column; align-items: center; transition: transform 0.3s;
}
.machine-card:hover { transform: translateY(-8px); }
.card-glass-bg { position: absolute; top:0; left:0; width:100%; height:100%; background: rgba(102, 17, 17, 0.2); backdrop-filter: blur(12px); border-radius: 28px; z-index: -1; }
.card-blue { border-top: 5px solid #e6fd17; }
.machine-title { font-size: 2.8rem; font-weight: bold; margin-bottom: 25px; color: #ffd700; text-shadow: 0 2px 4px rgba(0,0,0,0.6); }

.machine-body { position: relative; width: 310px; height: 312px; margin-bottom: 25px; }
.cage { width: 280px; height: 280px; border-radius: 50%; margin: 0 auto; position: relative; border: 4px solid #dff51dc2; overflow: hidden; background: radial-gradient(circle at 70% 30%, rgba(255,255,255,0.15), transparent 60%); }
.fast-spin { animation: vibrate 0.08s infinite; }
@keyframes vibrate { 0% { transform: rotate(1deg); } 50% { transform: rotate(-1deg); } }
.ball { position: absolute; width: 45px; height: 45px; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-size: 13px; font-weight: bold; color: #333; box-shadow: inset -2px -2px 8px rgba(245, 213, 30, 0.4), 2px 2px 5px rgba(0,0,0,0.3); overflow: hidden; white-space: nowrap; }
.ball-silver { background: linear-gradient(135deg, #db1e1e, #df6464); color: #ece7e7; }
.machine-base { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 180px; height: 40px; border-radius: 12px; box-shadow: 0 8px 20px rgba(0,0,0,0.4); }
.base-blue { background: linear-gradient(to right, #243949, #517fa4); }

.result-display { width: 100%; text-align: center; margin-bottom: 25px; padding: 15px; background: rgba(50,0,0,0.4); border-radius: 14px; border: 1px solid rgba(255,215,0,0.1); }
.has-value { background: rgba(100,0,0,0.5); border-color: rgba(255,215,0,0.3); }
.result-display .label { font-size: 20px; color: rgba(255,255,255,0.6); }
.result-display .value { font-size: 3.2rem; font-weight: bold; color: #ffd700; text-shadow: 1px 1px 2px rgba(0,0,0,0.5); }
.ctrl-btn { width: 100%; padding: 18px 0; border: none; border-radius: 60px; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 10px; font-size: 1.1rem; font-weight: bold; transition: all 0.3s; position: relative; }
.ctrl-btn:disabled { filter: grayscale(1) brightness(0.7); opacity: 0.8; cursor: not-allowed; }
.btn-neon-blue { background: linear-gradient(to right, rgba(212, 192, 8, 0.1), rgba(255, 251, 0, 0.466)); border: 3px solid #ebd406; color: #00d2ff; box-shadow: 0 0 20px rgba(0,210,255,0.2); }
.btn-text {
    font-size: 1.8rem;
    color: #efff10;
}
/* 弹窗 */
.modal-pop-enter-active, .modal-pop-leave-active { transition: opacity 0.4s; }
.modal-pop-enter-from, .modal-pop-leave-to { opacity: 0; }
.reveal-overlay { position: fixed; top:0; left:0; width:100vw; height:100vh; z-index: 999; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.overlay-backdrop { position: absolute; width:100%; height:100%; background: rgba(40, 0, 0, 0.95); backdrop-filter: blur(15px); }
.light-rays { position: absolute; width: 100vw; height: 100vw; background: radial-gradient(circle, rgba(255,215,0,0.15) 0%, transparent 60%); animation: spinRay 25s linear infinite; }
@keyframes spinRay { from {transform:rotate(0deg);} to {transform:rotate(360deg);} }

.dragon-egg { position: relative; width: 324px; height: 380px; animation: eggEnter 0.7s cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes eggEnter { from { transform: scale(0.3) translateY(300px); opacity:0; } to { transform: scale(1) translateY(0); opacity:1; } }

.shell { position: absolute; top:0; width: 150px; height: 380px; z-index: 10; transition: transform 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55); border: 8px solid #fff; box-shadow: inset 0 0 40px rgba(0,0,0,0.4), 0 30px 60px rgba(0,0,0,0.5); }
.shell.NAME { background: radial-gradient(circle at 30% 30%, #e0e0e0, #bdc3c7, #7f8c8d); border-color: #ecf0f1; }
.left-shell { left:0; border-radius: 190px 0 0 190px; transform-origin: bottom right; }
.right-shell { right:0; border-radius: 0 190px 190px 0; transform-origin: bottom left; }
.cracked .left-shell { transform: rotate(-35deg) translate(-70px, 30px); opacity: 0; }
.cracked .right-shell { transform: rotate(35deg) translate(70px, 30px); opacity: 0; }

.scroll-content { 
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0); 
  width: 420px; height: 310px; z-index: 5; 
  display: flex; justify-content: center; align-items: center; 
  transition: transform 0.6s 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); 
  border-radius: 18px; box-shadow: 0 0 80px rgba(255,215,0,0.3); 
  overflow: hidden; 
}
.cracked .scroll-content { transform: translate(-50%, -50%) scale(1); }
.scroll-content.NAME { background: linear-gradient(135deg, #e2d523, #ff6600); border: 4px solid #cceeff; }

.scroll-inner { 
  position: relative; width: 100%; height: 100%;
  display: flex; flex-direction: column; justify-content: center; align-items: center;
}

.text-container {
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  width: 100%; height: 100%;
  transition: opacity 0.1s;
  position: relative; z-index: 10;
}

.congrats-text { font-size: 2.4rem; margin-bottom: 15px; opacity: 0.9; color: #ffffff; }
.result-big-text { font-size: 3.8rem; font-weight: 900; text-shadow: 0 4px 10px rgba(0,0,0,0.4); line-height: 1.2; color: #fff; }

.scratch-canvas {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  z-index: 20; cursor: pointer; transition: opacity 0.5s;
}
.scratch-canvas.fade-out { opacity: 0; pointer-events: none; }

.scratch-tip {
  position: absolute; bottom: 10px; font-size: 0.9rem; color: rgba(255,255,255,0.8);
  z-index: 21; pointer-events: none; text-shadow: 0 1px 2px rgba(0,0,0,0.5);
  animation: pulseTip 1.5s infinite;
}
@keyframes pulseTip { 0%,100%{opacity: 0.6} 50%{opacity:1} }

.close-overlay-btn { margin-top: 80px; padding: 18px 50px; font-size: 1.3rem; font-weight: bold; background: linear-gradient(to bottom, #ffd700, #ffa500); border: 3px solid #fff; color: #8E0E00; border-radius: 60px; cursor: pointer; z-index: 20; transition: all 0.3s; opacity: 0; animation: fadeIn 0.5s 0.2s forwards; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
.close-overlay-btn:hover { transform: scale(1.05); background: #fff; color: #c0392b; }
@keyframes fadeIn { to {opacity: 1;} }
.result-grid {
    display: grid;
    grid-template-columns: 1fr 1fr; /* 两列 */
    grid-template-rows: 1fr 1fr;    /* 两行 */
    gap: 15px;                      /* 间距 */
    width: 90%;
    height: 60%;
    justify-items: center;
    align-items: center;
    margin-top: 10px;
}

.grid-item {
    font-size: 2.2rem;       /* 字体比单人小一些 */
    font-weight: bold;
    color: #fff;
    text-shadow: 0 2px 5px rgba(0,0,0,0.5);
    background: rgba(255, 255, 255, 0.2); /* 稍微加个底色背景 */
    width: 100%;
    text-align: center;
    padding: 5px 0;
    border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.4);
}
.icon-music{
    position:absolute;
    top: 5px;
    right: 5px;
}
</style>