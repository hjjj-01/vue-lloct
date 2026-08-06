<template>
  <div class="admin-control-stage">
    <div class="bg-pattern"></div>
    <div class="spotlight"></div>

    <nav class="mode-tabs">
      <div 
        class="tab-item" 
        :class="{ active: currentMode === 'ONE' }" 
        @click="switchMode('ONE')"
      >
        <span class="text">单人抽取</span>
      </div>

      <div 
        class="tab-item" 
        :class="{ active: currentMode === 'MORE' }" 
        @click="switchMode('MORE')"
      >
        <span class="text">多人连抽</span>
      </div>

      <div 
        class="tab-item" 
        :class="{ active: currentMode === 'PUNISH' }" 
        @click="switchMode('PUNISH')"
      >
        <span class="text">惩罚抽取</span>
      </div>

      <div class="tab-indicator" :style="{ left: indicatorLeft }"></div>
    </nav>

    <main class="action-container">
      <button 
        class="giant-btn"
        :class="btnClass"
        @click="handleDraw"
        :disabled="isLoading"
      >
        <div class="btn-content">
          <div class="btn-icon">{{ btnIcon }}</div>
          <div class="btn-title">{{ btnText }}</div>
          <div class="btn-sub">点击立刻发送指令</div>
        </div>
        
        <div class="btn-shine"></div>
      </button>
    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus'; 

// --- 状态 ---
const currentMode = ref('ONE'); // 'ONE' | 'MORE' | 'PUNISH'
const isLoading = ref(false);

// --- 计算属性：滑条位置 ---
const indicatorLeft = computed(() => {
  if (currentMode.value === 'ONE') return '0%';
  if (currentMode.value === 'MORE') return '33.33%';
  return '66.66%';
});

// --- 计算属性：按钮文字 ---
const btnText = computed(() => {
  if (currentMode.value === 'ONE') return '抽取幸运儿';
  if (currentMode.value === 'MORE') return '抽取幸运组';
  return '抽取倒霉蛋';
});


// --- 计算属性：按钮样式类 ---
const btnClass = computed(() => {
  if (currentMode.value === 'ONE') return 'btn-gold';
  if (currentMode.value === 'MORE') return 'btn-red-gold';
  return 'btn-dark-purple'; // 新增惩罚样式
});

// --- 方法 ---
const switchMode = (mode) => {
  currentMode.value = mode;
};

const handleDraw = async () => {
  if (isLoading.value) return;
  isLoading.value = true;

  let apiUrl = '';
  switch (currentMode.value) {
      case 'ONE':
          apiUrl = 'http://134.175.18.3:3000/api/big/onePerson';
          break;
      case 'MORE':
          apiUrl = 'http://134.175.18.3:3000/api/big/morePerson';
          break;
      case 'PUNISH':
          apiUrl = 'http://134.175.18.3:3000/api/big/punishPerson'; 
          break;
  }

  try {
    const res = await axios.post(apiUrl);
    console.log('指令发送成功:', res.data);
    ElMessage.success(`指令已发送: ${btnText.value}`);
  } catch (error) {
    console.error('指令发送失败:', error);
    ElMessage.error('连接服务器失败');
  } finally {
    setTimeout(() => {
      isLoading.value = false;
    }, 500);
  }
};
</script>

<style scoped>
/* =================================
   全局容器
   ================================= */
.admin-control-stage {
  position: relative; width: 99vw; height: 98vh; overflow: hidden;
  background: radial-gradient(circle at 50% 30%, #8e0e00 0%, #1f0000 100%);
  display: flex; flex-direction: column;
  font-family: 'Microsoft YaHei', sans-serif; user-select: none;
}
.spotlight {
  position: absolute; top: 0; left: 0; width: 100%; height: 60%;
  background: conic-gradient(from 0deg at 50% -20%, transparent 45%, rgba(255, 215, 0, 0.1) 50%, transparent 55%);
  filter: blur(50px); pointer-events: none;
}

/* =================================
   菜单栏 (3个选项适配)
   ================================= */
.mode-tabs {
  position: relative; height: 80px; display: flex;
  background: rgba(0, 0, 0, 0.3); backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 215, 0, 0.2); z-index: 10;
}

.tab-item {
  flex: 1; display: flex; justify-content: center; align-items: center;
  gap: 10px; font-size: 1.2rem; color: rgba(255, 255, 255, 0.5);
  cursor: pointer; transition: all 0.3s; position: relative; z-index: 2;
}

.tab-item.active {
  color: #ffd700; font-weight: bold; font-size: 1.3rem;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
}

/* 滑动底条：宽度改为 33.33% */
.tab-indicator {
  position: absolute; bottom: 0; left: 0;
  width: 33.33%; /* 3个选项平分 */
  height: 4px; background: #ffd700;
  box-shadow: 0 -2px 10px rgba(255, 215, 0, 0.8);
  transition: left 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
  z-index: 1;
}

/* =================================
   操作区与按钮
   ================================= */
.action-container { flex: 1; padding: 20px; display: flex; justify-content: center; align-items: center; z-index: 5; }

.giant-btn {
  position: relative; width: 300px; height: 300px;
  border: none; border-radius: 50%; cursor: pointer;
  transition: all 0.2s; overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  border: 4px solid rgba(255, 255, 255, 0.1);
}

/* 1. 金色风格 */
.btn-gold {
  background: linear-gradient(135deg, #ffd700 0%, #fdb931 50%, #d4af37 100%);
  color: #8e0e00; box-shadow: 0 0 30px rgba(255, 215, 0, 0.2); border: 4px solid #dbc33c;
}

/* 2. 红金风格 */
.btn-red-gold {
  background: linear-gradient(135deg, #ff512f 0%, #dd2476 100%);
  color: #fff; border: 4px solid #ffd700; box-shadow: 0 0 30px rgba(221, 36, 118, 0.4);
}

/* 3. 惩罚风格 (新增：暗紫色/恶魔风) */
.btn-dark-purple {
  background: linear-gradient(135deg, #2b1055 0%, #7597de 100%);
  color: #fff; border: 4px solid #a29bfe; 
  box-shadow: 0 0 30px rgba(108, 92, 231, 0.5);
}

.giant-btn:active:not(:disabled) { transform: scale(0.96); box-shadow: inset 0 0 20px rgba(0,0,0,0.3); }
.giant-btn:disabled { filter: grayscale(1); opacity: 0.6; cursor: not-allowed; }

.btn-content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; }
.btn-icon { font-size: 5rem; margin-bottom: 20px; filter: drop-shadow(0 5px 5px rgba(0,0,0,0.2)); }
.btn-title { font-size: 3rem; font-weight: 900; letter-spacing: 5px; text-transform: uppercase; }
.btn-sub { font-size: 1.2rem; opacity: 0.8; font-weight: normal; }

.btn-shine {
  position: absolute; top: 0; left: -100%; width: 50%; height: 100%;
  background: linear-gradient(to right, transparent, rgba(255,255,255,0.4), transparent);
  transform: skewX(-25deg); animation: shine 3s infinite; pointer-events: none;
}
@keyframes shine { 0% { left: -100%; } 20% { left: 200%; } 100% { left: 200%; } }

@media (max-width: 768px) { .btn-title { font-size: 2rem; } .btn-icon { font-size: 3rem; } }
</style>