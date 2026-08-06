<template>
  <div class="gala-stage">
    <el-icon @click="music" class="icon-music" size="20"><Mic/></el-icon>
    <div class="bg-layer stars">
    </div>
    <div class="bg-layer spotlight"></div>
    <div class="bg-layer particles">
      <span><img src="/public/photo/lasen.png" alt="" crossorigin="anonymous"></span>
    </div>

    <header class="stage-header">
      <div class="gala-title">好春仓&非寻同安工厂 2026年 年会盛典</div>
      <p class="gala-subtitle">Lasen Technology 2026 Annual Gala</p>
    </header>

    <main class="machines-container">
      <section class="machine-card card-gold">
        <div class="card-glass-bg"></div>
        
        <div class="machine-top-lights">
          <div v-for="i in 5" :key="i" class="bulb" :class="{ 'blink': nameState === 'ROLLING' || nameState === 'STOPPING' }"></div>
        </div>

        <div class="machine-title">幸运大抽奖</div>

        <div class="control-panel">
            <label>抽取人数：</label>
            <div class="input-wrapper">
                <button class="adjust-btn" @click="adjustCount(-1)" :disabled="nameState !== 'IDLE'">-</button>
                <input 
                    type="number" 
                    v-model.number="customCount" 
                    min="1" 
                    :max="nameList.length"
                    class="count-input"
                    :disabled="nameState !== 'IDLE'"
                >
                <button class="adjust-btn" @click="adjustCount(1)" :disabled="nameState !== 'IDLE'">+</button>
            </div>
        </div>
        
        <div class="slot-frame-outer">
          <div class="slot-frame-inner">
            <div class="slot-mask-top"></div>
            <div class="slot-mask-bottom"></div>
            
            <div class="slot-window" ref="slotWindowRef">
              <div 
                  class="slot-strip" 
                  :class="{ 'rolling-animation': nameState === 'ROLLING' }" 
                  :style="stripStyle"
                >
                <div 
                  v-for="(item, index) in displayList" 
                  :key="index" 
                  class="slot-item"
                  :class="{ 'winner-item': showHighlight && index === targetIndex }"
                >
                  {{ item }}
                </div>
              </div>
            </div>

            <div class="slot-handle" :class="{ 'pulled': nameState === 'ROLLING' }">
              <div class="handle-ball"></div>
              <div class="handle-bar"></div>
              <div class="handle-base"></div>
            </div>
          </div>
        </div>

        <div class="result-display" :class="{ 'has-value': finalName && customCount === 1 }">
          <span class="label">{{ customCount === 1 ? '当前中奖人' : '状态提示' }}</span>
          <div class="value">
              <span v-if="nameState === 'ROLLING'" class="blink-text">等待指令停止...</span>
              <span v-else-if="nameState === 'STOPPING'">正在锁定目标...</span>
              <span v-else-if="customCount > 1 && finalMultiNames.length > 0">已生成名单，请查看弹窗</span>
              <span v-else>{{ finalName || '???' }}</span>
          </div>
        </div>

        <button 
          class="ctrl-btn btn-neon-gold"
          @click="handleMainAction"
          :disabled="nameState === 'STOPPING'"
        >
          <span class="btn-text">
             {{ getBtnText() }}
          </span>
        </button>

      </section>
    </main>

    <aside class="history-corner">
      <div class="sidebar-glass-bg"></div>
      <div class="sidebar-header">
        <span class="icon"></span> 历史记录 <span style="font-size:0.8em; margin-left:auto; opacity:0.7">(点击查看)</span>
      </div>
      
      <div class="history-list-container">
        <transition-group name="list-anim" tag="ul" class="history-list">
          <li 
            v-for="record in historyList" 
            :key="record.id" 
            class="history-item clickable"
            @click="openHistoryDetail(record)"
          >
            <div class="record-time">{{ record.time }}</div>
            <div class="record-content">
              <span class="badge">{{ record.count > 1 ? `连抽(${record.count})` : '单抽' }}</span>
              <span class="text" :title="record.result">{{ record.result }}</span>
            </div>
          </li>
          <li v-if="historyList.length === 0" class="empty-state" key="empty">
            暂无记录
          </li>
        </transition-group>
      </div>
    </aside>

    <transition name="modal-pop">
        <div v-if="showMultiModal" class="multi-modal-overlay">
            <div class="modal-backdrop" @click="closeMultiModal"></div>
            <div class="modal-card">
                <div class="modal-header">
                    {{ isHistoryView ? '历史中奖名单' : ` 恭喜 ${finalMultiNames.length} 位幸运得主 ` }}
                </div>
                
                <div class="winners-grid">
                    <div v-for="(name, idx) in finalMultiNames" :key="idx" class="winner-tag">
                        {{ name }}
                    </div>
                </div>
                
                <button class="modal-close-btn" @click="closeMultiModal">
                    {{ isHistoryView ? '关闭' : '收下好运' }}
                </button>
            </div>
            <div v-if="!isHistoryView" class="confetti-layer"></div>
        </div>
    </transition>

  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, watch } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import {Mic} from '@element-plus/icons-vue'


// --- 1. 数据与状态 ---
const defaultNames = ["虚位以待", "等待开奖", "好运连连", "年会快乐", "恭喜发财"];
const nameList = ref([...defaultNames]); 

const nameState = ref('IDLE'); 
const customCount = ref(1); 

const displayList = ref([]); 
const stripStyle = ref({}); 
const itemHeight = 100; 
const targetIndex = ref(0); 
const showHighlight = ref(false); 

const finalName = ref('');
const finalMultiNames = ref([]);
const showMultiModal = ref(false);
const isHistoryView = ref(false); 
const historyList = ref([]);

//音乐
let audioCtx = null;
let audioBuffer = null;
let audioSource = null;

// --- 2. 初始化 ---
onMounted(async () => {
  await getUser(); 
  initSlotStrip(); 
});

watch(customCount, (val) => {
    if (val < 1) customCount.value = 1;
    if (nameList.value.length > 10 && val > nameList.value.length) {
        customCount.value = nameList.value.length;
    }
});

const adjustCount = (delta) => {
    const newVal = customCount.value + delta;
    if (newVal >= 1) customCount.value = newVal;
}

const getUser = async () => {
   try {
       const res = await axios.post('http://134.175.18.3:8080/api/Year/hc/getUser');
       if (res.data && res.data.data && res.data.data.length > 0) {
           nameList.value = res.data.data.map(item => item.person);
           console.log('获取名单成功', nameList.value);
       }else{
           nameList.value = [...defaultNames];
       }
   } catch (error) {
       console.error('获取名单失败', error);
   }
}

function initSlotStrip() {
  let sourceList = nameList.value;
  if (sourceList.length < 10) {
      sourceList = [...sourceList, ...sourceList, ...sourceList];
  }
  displayList.value = sourceList.slice(0, 15); 
  stripStyle.value = { transform: `translateY(0px)` };
}

const getBtnText = () => {
    if (nameState.value === 'IDLE') {
        return customCount.value === 1 ? '开始抽奖' : `抽取 ${customCount.value} 人`;
    } else if (nameState.value === 'ROLLING') {
        return '停止 !';
    } else {
        return '正在开奖...';
    }
}

// --- 3. 核心逻辑 ---

const handleMainAction = () => {
    if (nameList.value.length === 0) {
        alert("名单为空，无法抽奖！");
        return;
    }
    if (nameList.value.length < customCount.value) {
        alert(`名单只剩 ${nameList.value.length} 人，无法抽取 ${customCount.value} 人！`);
        customCount.value = nameList.value.length;
        return;
    }

    if (nameState.value === 'IDLE') {
        startRolling();
    } else if (nameState.value === 'ROLLING') {
        stopRolling();
    }
}

const startRolling = async () => {
    console.log(nameList.value)
    nameState.value = 'ROLLING';
    finalName.value = '';
    finalMultiNames.value = []; 
    showHighlight.value = false;
    isHistoryView.value = false; // 重置历史查看状态

    let loopList = [...nameList.value];
    while(loopList.length < 60) {
        loopList = [...loopList, ...nameList.value];
    }
    displayList.value = loopList;

    stripStyle.value = { transform: 'translateY(0px)', transition: 'none' };
    await nextTick();
    setTimeout(() => {}, 50); 
};

const stopRolling = async () => {
    nameState.value = 'STOPPING';

    let targetText = "";
    
    if (customCount.value === 1) {
        const winner = nameList.value[Math.floor(Math.random() * nameList.value.length)];
        targetText = winner;
        axios.post('http://134.175.18.3:8080/api/Year/hc/setUser', { person: winner })
        .then(res => {
             ElMessage.success('回传成功');
         })
        .catch(error => {
             ElMessage.error('回传失败');
         })
        
    } else {
        const shuffled = [...nameList.value].sort(() => 0.5 - Math.random());
        finalMultiNames.value = shuffled.slice(0, customCount.value);
        axios.post('http://134.175.18.3:8080/api/Year/hc/setUser', { person: finalMultiNames.value.join(',') })
        .then(res => {
             ElMessage.success('回传成功');
         })
        .catch(error => {
             ElMessage.error('回传失败');
         })
         
         
        targetText = "展示中奖名单"; 
    }

    stripStyle.value = { transform: 'translateY(0px)', transition: 'none', animation: 'none' };

    const scrollPadding = [];
    for (let i = 0; i < 30; i++) { 
        scrollPadding.push(nameList.value[Math.floor(Math.random() * nameList.value.length)]);
    }
    const newList = [...scrollPadding, targetText, ...nameList.value.slice(0, 2)];
    displayList.value = newList;

    const winIndex = newList.length - 1 - 2; 
    targetIndex.value = winIndex;

    nextTick(() => {
        const forceReflow = document.querySelector('.slot-strip')?.offsetHeight;
        requestAnimationFrame(() => {
            const targetY = -1 * (winIndex * itemHeight) + 60; 
            const duration = 2500; 

            stripStyle.value = {
                transform: `translateY(${targetY}px)`,
                transition: `transform ${duration}ms cubic-bezier(0.15, 0.9, 0.3, 1)` 
            };

            setTimeout(() => {
                finishDraw();
            }, duration);
        });
    });
};

const finishDraw = () => {
    nameState.value = 'IDLE';
    const now = new Date();
    const timeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

    if (customCount.value === 1) {
        // 单人结算
        showHighlight.value = true;
        const winnerName = displayList.value[targetIndex.value];
        finalName.value = winnerName;
        // 把单人也放入 finalMultiNames 以便统一用弹窗查看历史
        finalMultiNames.value = [winnerName]; 
        
        historyList.value.unshift({ 
            id: Date.now(), 
            count: 1, 
            result: winnerName, 
            rawList: [winnerName], 
            time: timeStr 
        });
    } else {
        // 多人结算
        showMultiModal.value = true;
        isHistoryView.value = false;
        
        historyList.value.unshift({ 
            id: Date.now(), 
            count: customCount.value, 
            result: finalMultiNames.value.join('、'), 
            rawList: [...finalMultiNames.value], 
            time: timeStr 
        });
    }
    getUser();
    initSlotStrip();
};

const closeMultiModal = () => {
    showMultiModal.value = false;
    initSlotStrip();
}

const openHistoryDetail = (record) => {
    finalMultiNames.value = record.rawList || [record.result]; 
    isHistoryView.value = true; // 标记为历史模式
    showMultiModal.value = true;
}

    const initAudio = async () => {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (!audioBuffer) {
                const res = await fetch("/hc_bigmusic.mp3");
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
/* =================================
   复用样式 
   ================================= */
.gala-stage { position: relative; height: 98.5vh; width: 100%; overflow: hidden; background-image: url("https://photo-1331824112.cos.ap-guangzhou.myqcloud.com/hc-big.png"); background-size: cover !important; background-position: center; display: flex; flex-direction: column; align-items: center; font-family: 'Microsoft YaHei', sans-serif; color: #fff;}
.stars { background: radial-gradient(circle at 50% -20%, #2c3e50 0%, #000000 100%); opacity: 0.8; }
.spotlight { background: conic-gradient(from 0deg at 50% -50%, transparent 45%, rgba(255,215,0,0.1) 50%, transparent 55%); filter: blur(30px); }
.stage-header { width: 100vw; margin-top: 10px; text-align: center; z-index: 10; margin-bottom: 20px;}
.gala-title { font-size: 3.2rem; margin: 0; background: linear-gradient(to bottom, #fff8db, #ffd700, #d4a017); -webkit-background-clip: text; color: transparent; text-shadow: 0 5px 10px rgba(0,0,0,0.8); font-weight: 900; letter-spacing: 5px; }
.gala-subtitle { font-size: 1.2rem; color: #ffd700b3; letter-spacing: 8px; text-transform: uppercase; margin-top: 10px; }
.machines-container {zoom:0.80; flex-grow: 1; width: 100%; display: flex; justify-content: center; align-items: center; z-index: 10; padding-bottom: 10px; }
.machine-card { position: relative; width: 500px; padding: 40px; border-radius: 30px; box-shadow: 0 40px 80px rgba(0,0,0,0.8), inset 0 0 20px rgba(255,215,0,0.2); display: flex; flex-direction: column; align-items: center; background: linear-gradient(145deg, #e03b3b, #eb190b9f); border: 2px solid #ffd700; }
.card-glass-bg { position: absolute; top:0; left:0; width:100%; height:100%; background: rgba(0,0,0,0.2); backdrop-filter: blur(5px); border-radius: 26px; z-index: -1; }
.machine-top-lights { display: flex; gap: 15px; margin-bottom: 20px; }
.bulb { width: 15px; height: 15px; border-radius: 50%; background: #444; border: 1px solid #222; }
.bulb.blink { animation: blinkAnim 0.3s infinite alternate; background: #ffeb3b; box-shadow: 0 0 15px #ffeb3b; }
@keyframes blinkAnim { from { opacity: 0.3; } to { opacity: 1; } }
.machine-title { font-size: 3rem; font-weight: 900; color: #ffd700; text-shadow: 0 0 10px rgba(255, 215, 0, 0.5); margin-bottom: 20px; letter-spacing: 2px; }
/* 控制面板 */
.control-panel { display: flex; align-items: center; justify-content: center; gap: 15px; margin-bottom: 20px; background: rgba(0,0,0,0.4); padding: 10px 25px; border-radius: 50px; border: 1px solid rgba(255,215,0,0.3); }
.control-panel label { font-size: 1.2rem; color: #ffd700; font-weight: bold; }
.input-wrapper { display: flex; align-items: center; }
.count-input { width: 60px; height: 40px; background: transparent; border: none; border-bottom: 2px solid #ffd700; color: #fff; font-size: 1.5rem; text-align: center; font-weight: bold; outline: none; margin: 0 10px; }
.count-input::-webkit-outer-spin-button, .count-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.adjust-btn { width: 30px; height: 30px; border-radius: 50%; border: 2px solid #ffd700; background: transparent; color: #ffd700; font-size: 1.2rem; cursor: pointer; display: flex; justify-content: center; align-items: center; transition: all 0.2s; }
.adjust-btn:hover:not(:disabled) { background: #ffd700; color: #8e0e00; }
.adjust-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.slot-frame-outer { background: linear-gradient(to right, #444, #222, #444); padding: 15px; border-radius: 15px; box-shadow: inset 0 0 15px #000; position: relative; margin-bottom: 25px; border: 1px solid #666; }
.slot-frame-inner { position: relative; width: 340px; height: 220px; background: #fff; overflow: hidden; border-radius: 8px; border: 3px solid #000; }
.slot-mask-top { position: absolute; top: 0; left: 0; width: 100%; height: 50px; background: linear-gradient(to bottom, rgba(0,0,0,0.9), transparent); z-index: 5; pointer-events: none;}
.slot-mask-bottom { position: absolute; bottom: 0; left: 0; width: 100%; height: 50px; background: linear-gradient(to top, rgba(0,0,0,0.9), transparent); z-index: 5; pointer-events: none;}
.slot-window { width: 100%; height: 100%; position: relative; }
.slot-strip { width: 100%; text-align: center; will-change: transform; }
.slot-item { height: 100px; line-height: 100px; font-size: 2.6rem; font-weight: bold; color: #333; border-bottom: 1px solid #eee; box-sizing: border-box; }
.winner-item { color: #d35400; font-size: 3rem; text-shadow: 0 2px 10px rgba(211, 84, 0, 0.4); background: #fffbe6;}
.rolling-animation { animation: infiniteScroll 0.3s linear infinite; }
@keyframes infiniteScroll { 0% { transform: translateY(0); } 100% { transform: translateY(-1500px); } }
.slot-handle { position: absolute; right: -60px; top: 60px; width: 40px; height: 160px; z-index: -1; transition: transform 0.3s; transform-origin: bottom center; }
.handle-ball { width: 35px; height: 35px; background: #c0392b; border-radius: 50%; position: absolute; top: -15px; left: 2px; box-shadow: inset -3px -3px 5px rgba(0,0,0,0.5); }
.handle-bar { width: 10px; height: 110px; background: linear-gradient(to right, #bdc3c7, #95a5a6); margin: 0 auto; border-radius: 5px; }
.handle-base { width: 40px; height: 50px; background: #7f8c8d; position: absolute; bottom: 0; border-radius: 5px; border: 1px solid #555;}
.slot-handle.pulled { transform: rotateX(180deg); }
.result-display { width: 100%; text-align: center; margin-bottom: 25px; padding: 10px; background: rgba(0,0,0,0.6); border-radius: 12px; border: 1px solid #555; height: 90px; display: flex; flex-direction: column; justify-content: center; }
.has-value { border-color: #ffd700; background: rgba(100,0,0,0.6); box-shadow: 0 0 15px rgba(255,215,0,0.2); }
.result-display .label { font-size: 14px; color: #aaa; margin-bottom: 5px; }
.result-display .value { font-size: 2.2rem; color: #ffd700; font-weight: bold; }
.blink-text { animation: blinkTextAnim 0.5s infinite alternate; }
@keyframes blinkTextAnim { from { opacity: 0.5; } to { opacity: 1; } }
.ctrl-btn { width: 100%; padding: 18px 0; border: none; border-radius: 60px; cursor: pointer; display: flex; justify-content: center; align-items: center; font-size: 1.6rem; font-weight: bold; transition: all 0.2s; }
.ctrl-btn:disabled { filter: grayscale(1); cursor: not-allowed; opacity: 0.8;}
.btn-neon-gold { background: linear-gradient(180deg, #ffd700 0%, #ff8c00 100%); border: 2px solid #fff; color: #5a0000; box-shadow: 0 5px 15px rgba(0,0,0,0.5); }
.btn-neon-gold:hover:not(:disabled) { transform: scale(1.02); box-shadow: 0 0 25px rgba(255, 215, 0, 0.6); filter: brightness(1.1); }
.btn-neon-gold:active:not(:disabled) { transform: scale(0.98); }

/* 侧边栏样式优化 */
.history-corner { position: absolute; right: 20px; bottom: 20px; width: 280px; height: 350px; border-radius: 16px; padding: 15px; display: flex; flex-direction: column; border: 1px solid rgba(255, 215, 0, 0.3); box-shadow: 0 10px 30px rgba(0,0,0,0.6); z-index: 20; }
.sidebar-glass-bg { position: absolute; top:0; left:0; width:100%; height:100%; background: rgba(20, 20, 20, 0.9); backdrop-filter: blur(10px); border-radius: 16px; z-index: -1; }
.sidebar-header { font-size: 1rem; font-weight: bold; color: #ffd700; border-bottom: 1px solid rgba(255, 215, 0, 0.2); padding-bottom: 10px; margin-bottom: 10px; display: flex; align-items: center; gap: 8px; }
.history-list-container { flex: 1; overflow-y: auto; padding-right: 2px; }
.history-list { list-style: none; padding: 0; margin: 0; }
/* ✅ 新增 clickable 样式 */
.history-item { display: flex; align-items: center; justify-content: space-between; padding: 10px; margin-bottom: 6px; border-radius: 8px; background: rgba(255,255,255,0.08); border-left: 3px solid transparent; transition: all 0.2s;}
.history-item.clickable:hover { background: rgba(255,255,255,0.2); cursor: pointer; transform: translateX(-2px); border-left-color: #ffd700;}
.record-time { font-size: 0.7rem; color: #888; margin-right: 5px; }
.badge { font-size: 0.6rem; padding: 2px 6px; border-radius: 4px; background: rgba(255, 215, 0, 0.2); color: #ffd700; margin-bottom: 2px;}
.record-content { text-align: right; display: flex; flex-direction: column; align-items: flex-end; width: 65%; }
.text { font-size: 0.95rem; font-weight: bold; color: #fff; width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right;}
.list-anim-enter-active, .list-anim-leave-active { transition: all 0.5s ease; }
.list-anim-enter-from, .list-anim-leave-to { opacity: 0; transform: translateX(20px); }

/* 弹窗 */
.multi-modal-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 999; display: flex; justify-content: center; align-items: center; }
.modal-backdrop { position: absolute; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.85); backdrop-filter: blur(8px); }
.modal-card { position: relative; width: 600px; background: linear-gradient(135deg, #b71c1c, #560000); border: 4px solid #ffd700; border-radius: 24px; padding: 40px; text-align: center; box-shadow: 0 0 60px rgba(255, 215, 0, 0.5); z-index: 10; animation: popUp 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
.modal-header { font-size: 2.5rem; color: #ffd700; font-weight: 900; margin-bottom: 35px; text-shadow: 0 3px 6px rgba(0,0,0,0.6); letter-spacing: 2px; }
.winners-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; margin-bottom: 40px; }
.winner-tag { background: #fff; color: #b71c1c; font-size: 2rem; font-weight: bold; padding: 12px 30px; border-radius: 12px; box-shadow: 0 8px 20px rgba(0,0,0,0.4); border: 2px solid #ffd700; animation: tagEnter 0.5s backwards; }
.winner-tag:nth-child(1) { animation-delay: 0.1s; } .winner-tag:nth-child(2) { animation-delay: 0.2s; } .winner-tag:nth-child(3) { animation-delay: 0.3s; } .winner-tag:nth-child(4) { animation-delay: 0.4s; } .winner-tag:nth-child(5) { animation-delay: 0.5s; }
.modal-close-btn { padding: 15px 50px; font-size: 1.4rem; background: linear-gradient(180deg, #ffd700, #ff8f00); border: 2px solid #fff; border-radius: 50px; color: #5a0000; font-weight: bold; cursor: pointer; box-shadow: 0 5px 20px rgba(0,0,0,0.4); transition: transform 0.2s; }
.modal-close-btn:hover { transform: scale(1.05) translateY(-2px); }
.confetti-layer { position: absolute; top:0; left:0; width:100%; height:100%; pointer-events: none; background-image: radial-gradient(#ffd700 4px, transparent 4px), radial-gradient(#fff 3px, transparent 3px); background-size: 80px 80px; background-position: 0 0, 40px 40px; animation: confettiFall 10s linear infinite; opacity: 0.4; }
@keyframes confettiFall { from { background-position: 0 0, 40px 40px; } to { background-position: 0 800px, 40px 840px; } }
@keyframes popUp { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes tagEnter { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.icon-music{
    position:absolute;
    top: 10px;
    right: 10px;
    cursor: pointer;
}


</style>