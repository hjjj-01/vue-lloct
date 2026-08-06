<template>
  <div class="mobile-container">
    <div class="brand-logo">
      <img src="/public/photo/lasen.png" alt="Logo" class="logo-img" />
    </div>

    <div class="bg-shape shape-blue"></div>
    <div class="bg-shape shape-purple"></div>

    <div class="form-card glass-effect">
      <div class="header">
        <h2 class="title">欢迎登记</h2>
        <p class="subtitle">请在下方输入您的姓名</p>
      </div>

      <div class="input-group">
        <el-input 
          v-model="inputData" 
          placeholder="请输入您的姓名" 
          size="large" 
          clearable
          class="mobile-input"
        ></el-input>
      </div>

      <el-button 
        type="primary" 
        size="large" 
        class="submit-btn gradient-btn" 
        round 
        @click="handleSubmit"
      >
        确认提交
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import axios from 'axios';

const inputData = ref('');

const handleSubmit = () => {
  if (!inputData.value.trim()) {
    ElMessage.warning('姓名不能为空哦');
    return;
  }
  axios.post('http://134.175.18.3:8080/api/Orders/commitFace', {
    person: inputData.value
  })
   .then(() => {
      ElMessage.success('提交成功');
      inputData.value = '';
    })
   .catch(e => {
      ElMessage.error(e.response.data.message);
    });
};
</script>

<style scoped>
/* 整个页面的背景容器 */
.mobile-container {
  position: relative;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f0f4f8; /* 更干净的浅色基底 */
  overflow: hidden; /* 防止背景光晕溢出出现滚动条 */
  padding: 40px;
  box-sizing: border-box;
}

/* 左上角 Logo 样式 */
.brand-logo {
  position: absolute;
  top: 24px;
  left: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  z-index: 10; /* 确保在最上层 */
}

.logo-img {
  height: 36px;
  border-radius: 8px; /* 轻微圆角 */
  object-fit: cover;
  background-color: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.brand-name {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  letter-spacing: 1px;
}

/* 背景光晕装饰 */
.bg-shape {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px); /* 产生光晕效果 */
  z-index: 1;
  opacity: 0.6;
}

.shape-blue {
  width: 250px;
  height: 250px;
  background: #a8cbfb;
  top: -50px;
  right: -50px;
}

.shape-purple {
  width: 200px;
  height: 200px;
  background: #e1c5ff;
  bottom: 10%;
  left: -50px;
}

/* 核心表单卡片 - 毛玻璃特效 */
.form-card {
  position: relative;
  z-index: 2; /* 确保在光晕上方 */
  width: 100%;
  max-width: 380px; 
  background: rgba(255, 255, 255, 0.75); /* 半透明白色 */
  backdrop-filter: blur(16px); /* 核心：背景模糊 */
  -webkit-backdrop-filter: blur(16px); /* 兼容 Safari */
  padding: 40px 24px;
  border-radius: 24px; 
  border: 1px solid rgba(255, 255, 255, 0.5); /* 边缘高光 */
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.05); /* 更柔和的投影 */
  display: flex;
  flex-direction: column;
  margin-bottom: 50px;
}

/* 标题样式 */
.header {
  text-align: center;
  margin-bottom: 32px;
}

.title {
  margin: 0;
  font-size: 26px;
  color: #1f2225;
  font-weight: 700;
  letter-spacing: 1px;
}

.subtitle {
  margin: 8px 0 0;
  font-size: 14px;
  color: #8c929d;
}

/* 输入框区域 */
.input-group {
  margin-bottom: 28px;
}

/* 深度修改 Element Plus 输入框样式 */
:deep(.mobile-input .el-input__wrapper) {
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: 14px;
  box-shadow: 0 0 0 1px #ebedf0 inset;
  padding: 6px 16px;
  transition: all 0.3s ease;
}

:deep(.mobile-input .el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #c0c4cc inset;
}

:deep(.mobile-input .el-input__wrapper.is-focus) {
  background-color: #ffffff;
  box-shadow: 0 0 0 2px #409eff inset; /* 聚焦时加粗边框 */
}

:deep(.mobile-input .el-input__inner) {
  height: 38px;
  font-size: 15px;
}

/* 按钮样式：渐变、阴影与点击动效 */
.submit-btn.gradient-btn {
  width: 100%;
  font-size: 16px;
  font-weight: bold;
  letter-spacing: 2px;
  height: 50px; 
  border-radius: 25px;
  border: none;
  background: linear-gradient(135deg, #409eff 0%, #2b85e4 100%); /* 微渐变提升质感 */
  box-shadow: 0 6px 16px rgba(64, 158, 255, 0.3); /* 按钮发光投影 */
  transition: transform 0.2s ease, box-shadow 0.2s ease; /* 点击动画过渡 */
}

/* 移动端点击时的按下状态 */
.submit-btn.gradient-btn:active {
  transform: scale(0.96); /* 按下时稍微缩小 */
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
}
</style>