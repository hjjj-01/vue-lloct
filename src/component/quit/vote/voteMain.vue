<template>
  <div class="page-container">
    <div class="svg-header">
      <div class="title-container">
        <h1>最佳节目实时投票情况</h1>
        <div class="live-dot"></div>
        <span class="live-text">LIVE</span>
      </div>
      <div class="sub-line"></div>
    </div>

    <div ref="chartRef" class="echarts-box"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import * as echarts from 'echarts';
import axios from 'axios';

const chartRef = ref(null);
let myChart = null;
let timer = null;

const initChart = (xData, yData) => {
  if (!chartRef.value) return;

  if (!myChart) {
    myChart = echarts.init(chartRef.value);
  }

  const realMax = yData.length > 0 ? Math.max(...yData) : 100;
  const yAxisMax = Math.ceil(realMax * 1.2); 
  const backgroundData = yData.map(() => yAxisMax);

  const option = {
    // 🔥 关键点1：背景透明，让 CSS 背景图透出来
    backgroundColor: 'transparent',
    
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(20, 30, 60, 0.9)',
      borderColor: '#00f2fe',
      textStyle: { color: '#fff' },
      axisPointer: { type: 'shadow' },
    },
    grid: {
      top: '10%', 
      left: '5%',
      right: '5%',
      bottom: '5%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xData,
      axisTick: { show: false },
      axisLabel: { show: false }, // 隐藏底部文字
      axisLine: { 
        show: true, 
        lineStyle: {
            color: '#4facfe', 
            width: 2,        
            opacity: 0.5      
        }
      },
    },
    yAxis: {
      type: 'value',
      max: yAxisMax,
      splitLine: {
        show: true,
        lineStyle: {
          color: 'rgba(255, 255, 255, 0.1)',
          type: 'dashed'
        }
      },
      axisLabel: { color: '#fff', fontSize: 12 }
    },
    series: [
      {
        type: 'bar',
        barWidth: 40,
        barGap: '-100%',
        data: backgroundData, 
        itemStyle: {
          color: 'rgba(255, 255, 255, 0.05)',
          borderRadius: 30
        },
        z: 1,
        tooltip: { show: false },
        animation: false // 背景条不需要动画
      },
      {
        type: 'bar',
        barWidth: 40,
        data: yData,
        z: 2,
        itemStyle: {
          borderRadius: [30, 30, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00f2fe' },
            { offset: 1, color: '#4facfe' }
          ]),
          shadowColor: 'rgba(0, 242, 254, 0.6)',
          shadowBlur: 20
        },
        label: {
            show: true,
            position: 'top', 
            distance: 15,    
            color: '#fff',   
            fontSize: 17,     
            fontWeight: 'bold',
            formatter: '{b}\n{c}'  
        }
      },
      {
        type: 'pictorialBar',
        symbol: 'circle',
        symbolPosition: 'end',
        symbolSize: [40, 12], 
        symbolOffset: [0, -6],
        z: 3,
        itemStyle: {
          color: '#ffffff',
          opacity: 0.5
        },
        data: yData,
        tooltip: { show: false }
      }
    ],
    animationDuration: 1000,
    animationDurationUpdate: 800 
  };

  myChart.setOption(option);
};

const handleResize = () => { myChart?.resize(); };

const getProgramList = () => {
  axios.post('http://134.175.18.3:8080/api/Year/pd/getProgramAllnum')
    .then(res => {
      const dataList = res.data.data; 
      if (!Array.isArray(dataList)) return;
      const xData = dataList.map(item => item.programName);
      const yData = dataList.map(item => item.allNum); 
      initChart(xData, yData);
    })
    .catch(error => { console.error(error); });
}

onMounted(() => {
  getProgramList();
  timer = setInterval(getProgramList, 3000); // 3秒刷新一次即可，1秒太快了
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  if(timer) clearInterval(timer);
  window.removeEventListener('resize', handleResize);
  myChart?.dispose();
});
</script>

<style>
body, html {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>

<style scoped>
.page-container {
  width: 100vw;
  height: 100vh;
  position: relative;
  background-image: url('/photo/voteBackgroud.png');
  background-size: cover;
  background-position: center;
}

.echarts-box {
  width: 100%;
  height: 100%;
  background-image: url('/photo/tip3.png');
  background-size: 99% 99%; 
  background-position: center;
  
}

/* 标题样式保持不变 */
.svg-header {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none; 
}

.title-container {
  display: flex;
  align-items: center;
  gap: 15px;
}

h1 {
  font-size: 36px;
  color: white;
  margin: 0;
  font-family: "Microsoft YaHei", sans-serif;
  letter-spacing: 5px;
  /* 增加一点阴影让文字更清晰 */
  text-shadow: 0 0 10px rgba(0, 242, 254, 0.3);
  background: -webkit-linear-gradient(top, #fff, #89cff0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.live-dot {
  width: 10px;
  height: 10px;
  background-color: #ff4d4f;
  border-radius: 50%;
  box-shadow: 0 0 10px #ff4d4f;
  animation: blink 1s infinite alternate;
}

.live-text {
  color: #ff4d4f;
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 1px;
}

.sub-line {
  margin-top: 10px;
  width: 400px;
  height: 2px;
  background: radial-gradient(circle, #00f2fe 0%, transparent 100%);
}

@keyframes blink {
  from { opacity: 1; transform: scale(1); }
  to { opacity: 0.5; transform: scale(0.8); }
}
</style>