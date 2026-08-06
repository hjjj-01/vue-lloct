<template>
  <div class="welcome-container">

    <div class="welcome-header">
      <h1>欢迎回来，<span class="highlight">{{ nickname }}</span></h1>
      <p class="subtitle">今天是 {{ currentDate }}，准备好管理你的辅料库了吗？</p>
    </div>



    <div class="game-box">
      <div class="game-header">
      </div>
      <div class="game-canvas" @mousedown="spawnBall">
        <p v-if="balls.length === 0" class="guide">点击此处释放压力小球</p>
        <div 
          v-for="ball in balls" 
          :key="ball.id" 
          class="ball"
          :style="{ 
            left: ball.x + 'px', 
            top: ball.y + 'px', 
            backgroundColor: ball.color,
            width: ball.size + 'px',
            height: ball.size + 'px'
          }"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { List, Box, Van, MagicStick } from '@element-plus/icons-vue';

const nickname = computed(() => localStorage.getItem("nickname") || '管理员');
const currentDate = new Date().toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

const stats = [
  { label: '辅料库存', value: '1,284', icon: List },
  { label: '待装箱单', value: '12', icon: Box },
  { label: '今日调拨', value: '45', icon: Van },
];

// 小游戏逻辑
const balls = ref([]);
let id = 0;

const spawnBall = (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const colors = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399'];
  const ball = {
    id: id++,
    x: e.clientX - rect.left - 15,
    y: e.clientY - rect.top - 15,
    size: Math.random() * 20 + 20,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
  balls.value.push(ball);
  if (balls.value.length > 20) balls.value.shift();
};
</script>

<style scoped>
.welcome-container {
  padding: 20px;
  position: relative;
  overflow: hidden;
  height: 98%;
  display: flex;
  flex-direction: column;
  gap: 30px;
}

/* 欢迎语 */
.welcome-header h1 { font-size: 28px; color: #303133; margin-bottom: 8px; }
.highlight { color: #409EFF; }
.subtitle { color: #909399; font-size: 14px; }



/* 互动区 */
.game-box {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  border: 1px dashed #dcdfe6;
}
.game-header { padding: 15px; border-bottom: 1px solid #f2f6fc; color: #606266; font-size: 14px; }
.game-canvas {
  flex: 1;
  position: relative;
  overflow: hidden;
  cursor: crosshair;
}
.guide { text-align: center; margin-top: 100px; color: #c0c4cc; }
.ball {
  position: absolute;
  border-radius: 50%;
  animation: bounce 2s infinite ease-in-out;
  pointer-events: none;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0) scale(1); opacity: 1; }
  50% { transform: translateY(-20px) scale(1.1); opacity: 0.7; }
}

.bg-decoration .circle {
  position: absolute; border-radius: 50%; filter: blur(80px); z-index: -1;
}
.circle-1 { width: 300px; height: 300px; background: rgba(64, 158, 255, 0.1); top: -100px; right: -50px; }
.circle-2 { width: 200px; height: 200px; background: rgba(103, 194, 58, 0.1); bottom: 50px; left: -50px; }
</style>