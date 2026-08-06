<template>
  <div class="matrix-container">
    <div class="matrix-bg"></div>
    <div class="matrix-overlay"></div>

    <div class="header">
      <h2 class="title">签到登记监控中心</h2>
      <!-- <div class="sub-title">拉森科技</div> -->
      <img src="/public/photo/lasen.png" alt="" class="lasen-logo">
    </div>

    <div v-if="loading" class="loading-box">
      <div class="loader"></div>
      <p>等待数据加载...</p>
    </div>

    <div v-else class="rows-container">
      <div 
        v-for="(rowItems, rowIndex) in chunkedRows" 
        :key="rowIndex" 
        class="row-viewport"
        ref="rowRefs"
      >
        <div 
          class="row-track"
          :class="{ 'move-left': rowIndex % 2 === 0, 'move-right': rowIndex % 2 !== 0 }"
          :style="{ 
            transform: `translateX(${getRowTransform(rowIndex)}px)`,
            width: 'max-content' 
          }"
        >
          <div 
            v-for="(item, idx) in rowItems" 
            :key="`${rowIndex}-${idx}`" 
            class="card-wrapper"
          >
            <div class="tech-card">
              <span class="name-text">{{ item.person }}</span>
              <div class="card-decor"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import axios from 'axios';
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';

// --- 配置项 ---
const ROW_COUNT = 8; // 显示几行
const BASE_SPEED = 1.4; // 基础速度

// --- 状态 ---
const userList = ref([]);
const loading = ref(true);
const rowRefs = ref([]); // 存储每行的 DOM 引用
const scrollPositions = ref(new Array(ROW_COUNT).fill(0)); // 每行的滚动距离
const rowSpeeds = ref([]); // 每行的速度

let animationFrameId = null;
let dataTimer = null;

// --- 数据处理：将一维数组拆分成多行，并为每一行填充足够的数据以实现循环 ---
const chunkedRows = computed(() => {
  if (userList.value.length === 0) return [];

  // 1. 初始化空行
  const rows = Array.from({ length: ROW_COUNT }, () => []);

  // 2. 分发数据 (Round Robin)
  userList.value.forEach((item, index) => {
    const targetRow = index % ROW_COUNT;
    rows[targetRow].push(item);
  });

  // 3. 为每一行“扩容”，保证无缝滚动
  // 每一行至少需要 N 个数据填满屏幕，建议复制多份
  return rows.map(row => {
    if (row.length === 0) return [];
    // 复制倍数：数据越少复制越多，确保视觉上填满宽屏
    const repeat = row.length < 5 ? 10 : 4; 
    let extended = [];
    for (let i = 0; i < repeat; i++) {
      extended = extended.concat(row);
    }
    return extended;
  });
});

// 初始化速度 (偶数行稍快，奇数行稍慢，制造错落感)
const initSpeeds = () => {
  rowSpeeds.value = Array.from({ length: ROW_COUNT }, (_, i) => {
    // 随机速度 0.8 ~ 1.5
    return BASE_SPEED + Math.random() * 0.5;
  });
};

const getUser = (isPolling = false) => {
  if (!isPolling) loading.value = true;

  axios.post('http://134.175.18.3:8080/api/Year/pd/getUser')
    .then(res => {
      userList.value = res.data.data || [];
      if (!isPolling) {
        initSpeeds();
        nextTick(() => startAnimation());
      }
    })
    .catch(err => console.error(err))
    .finally(() => {
      if (!isPolling) setTimeout(() => { loading.value = false; }, 500);
    });
};

// --- 核心动画循环 ---
const startAnimation = () => {
  const loop = () => {
    // 遍历每一行进行位置更新
    rowRefs.value.forEach((viewport, index) => {
      if (!viewport) return;
      
      const track = viewport.children[0]; // 获取轨道元素
      if (!track) return;

      // 1. 更新位置
      scrollPositions.value[index] += rowSpeeds.value[index];

      // 2. 无缝重置
      const totalWidth = track.scrollWidth;
      const limit = totalWidth / 2;
      
      if (scrollPositions.value[index] >= limit) {
        scrollPositions.value[index] -= limit;
      }

      // 3. 计算 3D 效果 (针对该行内的卡片)
      updateRow3DEffect(viewport, index);
    });

    animationFrameId = requestAnimationFrame(loop);
  };
  
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  animationFrameId = requestAnimationFrame(loop);
};

// 获取 CSS transform 值
const getRowTransform = (rowIndex) => {
  const pos = scrollPositions.value[rowIndex];
  return rowIndex % 2 === 0 ? -pos : -pos; 
};

// 计算单行的 3D 效果
const updateRow3DEffect = (viewport, rowIndex) => {
  const viewportRect = viewport.getBoundingClientRect();
  const centerX = viewportRect.left + viewportRect.width / 2;
  const cards = viewport.querySelectorAll('.card-wrapper');

  cards.forEach(wrapper => {
    const card = wrapper.children[0]; // .tech-card
    const rect = wrapper.getBoundingClientRect();
    const itemCenterX = rect.left + rect.width / 2;
    const distance = Math.abs(centerX - itemCenterX);
    
    // 影响范围
    const maxDist = viewportRect.width / 2;
    
    if (distance < maxDist) {
      // 离中心越近，越大、越亮
      const factor = 1 - (distance / maxDist); // 0 ~ 1
      
      // 缩放：中心 1.1，边缘 0.85
      const scale = 0.85 + (factor * 0.25);
      
      const opacity = 0.3 + (factor * 0.7);
      
      let rotateY = (itemCenterX - centerX) / 20; 
      
      // 应用样式
      card.style.transform = `perspective(500px) rotateY(${rotateY}deg) scale(${scale})`;
      card.style.opacity = opacity;
      
      // 高亮中心
      if (factor > 0.2) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
      
      wrapper.style.zIndex = Math.round(scale * 100);
    }
  });
};

onMounted(() => {
  getUser(false);
  dataTimer = setInterval(() => { getUser(true); }, 3000);
});

onUnmounted(() => {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  if (dataTimer) clearInterval(dataTimer);
});
</script>

<style scoped>
/* --- 全屏容器 --- */
.matrix-container {
  width: 100vw;
  height: 100vh;
  background-image: url('/public/photo/biguser.png');
  background-size: cover;
  background-position: center;
  position: relative;
  overflow: hidden;
  font-family: 'Segoe UI', 'Roboto', sans-serif;
  display: flex;
  flex-direction: column;
}


.matrix-overlay {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 0%, #000510 90%);
  z-index: 1;
  pointer-events: none;
}

/* --- 头部 --- */
.header {
  position: relative;
  z-index: 10;
  text-align: center;
  padding-top: 15px;
  background-image: url("/public/photo/usertitle.png");
  background-size: cover;
  background-position: center;
  background-size: 25% 100%;
  background-repeat: no-repeat;
}
.title {
  color: #fff;
  font-size: 2.5rem;
  font-weight: 900;
  letter-spacing: 6px;
  margin: 0;
  text-shadow: 0 0 15px rgba(0, 119, 254, 0.6);
}
.sub-title {
  color: #4facfe;
  font-size: 1.4rem;
  letter-spacing: 3px;
  margin-top: 5px;
  opacity: 0.8;
  padding-bottom: 10px;
}
.lasen-logo {
    width: 200px;
}

/* --- 多行滚动主区域 --- */
.rows-container {
  flex: 1;
  position: relative;
  z-index: 5;
  display: flex;
  flex-direction: column;
  justify-content: center; /* 垂直居中所有行 */
  gap: 10px; /* 行间距 */
  margin-top:-20px
}

/* 单行视口 */
.row-viewport {
  width: 100%;
  height: 100px; /* 单行高度 */
  display: flex;
  align-items: center;
  position: relative;
  /* 左右渐变遮罩 */
  mask-image: linear-gradient(to right, transparent, black 15%, black 85%, transparent);
  -webkit-mask-image: linear-gradient(to right, transparent, black 15%, black 85%, transparent);
}

.row-track {
  display: flex;
  align-items: center;
  will-change: transform;
  padding-left: 50vw; /* 初始偏移 */
}

/* --- 卡片样式 --- */
.card-wrapper {
  width: 180px; /* 宽度 */
  height: 60px; /* 高度 */
  margin: 0 15px; /* 水平间距 */
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  align-items: center;
}

.tech-card {
  width: 100%;
  height: 100%;
  /* 玻璃质感蓝底 */
  background: rgba(10, 30, 60, 0.4); 
  border: 1px solid rgba(0, 242, 254, 0.2);
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  
  /* 科技感切角 */
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
  
  transition: box-shadow 0.2s, border-color 0.2s, background-color 0.2s;
}

.name-text {
  color: #a0cfff;
  font-size: 1.6rem;
  font-weight: 600;
  letter-spacing: 1px;
  white-space: nowrap;
}

/* 装饰条 */
.card-decor {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 30%;
  height: 2px;
  background-color: rgba(0, 242, 254, 0.3);
}

/* --- 高亮状态 (位于中间时) --- */
.tech-card.active {
  border-color: #00f2fe;
  background: rgba(117, 179, 182, 0.15);
  box-shadow: 0 0 20px rgba(0, 242, 254, 0.3);
}
.tech-card.active .name-text {
  color: #fff;
  text-shadow: 0 0 5px #00f2fe;
}
.tech-card.active .card-decor {
  width: 100%;
  background-color: #00f2fe;
  box-shadow: 0 0 5px #00f2fe;
}

/* --- Loading --- */
.loading-box {
  margin: auto;
  text-align: center;
  color: #00f2fe;
}
.loader {
  width: 40px; height: 40px;
  border: 3px solid rgba(0,242,254,0.3);
  border-top-color: #00f2fe;
  border-radius: 50%;
  animation: spin 1s infinite linear;
  margin: 0 auto 15px;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>