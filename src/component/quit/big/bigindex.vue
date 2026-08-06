<template>
  <div class="login-stage">
    <div class="bg-layer stars"></div>
    <div class="bg-layer spotlight"></div>
    <div class="bg-layer particles"></div>

    <main class="login-container">
      <div class="login-card">
        <div class="card-shine"></div>
        
        <header class="login-header">
          <img src="/public//photo/lasen.png" alt="" class="icon-lasen">
          <h1 class="main-title">2026 年会盛典</h1>
          <p class="sub-title">签到登录</p>
        </header>

        <div class="form-body">
            <div class="input-group" :class="{ 'error': showError }">
                <input 
                    type="text" 
                    v-model="inputDate.person" 
                    placeholder="请输入您的姓名" 
                    @keyup.enter="handleLogin"
                    @focus="showError = false"
                />
                <span class="icon">👤</span>
            </div>
            
            <div class="error-msg" :style="{ opacity: showError ? 1 : 0 }">
                请填写姓名签到
            </div>

            <button 
                class="ctrl-btn btn-neon-gold"
                @click="handleLogin"
            >
                <span class="btn-text">立即登记</span>
            </button>
        </div>

        <div class="login-footer">
            © 2026 拉森科技 · 普达仓
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';

// --- 状态定义 ---
const inputDate = ref({
    createTime: '',
    person:''
});
const showError = ref(false);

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

// --- 登录逻辑 ---
const handleLogin = () => {
    if (!inputDate.value.person.trim()) {
        showError.value = true;
        return;
    }
    inputDate.value.person = inputDate.value.person.trim();
    console.log(inputDate.value);
    axios.post('http://134.175.18.3:8080/api/Year/pd/addUser', {
        createTime: getDate(),
        person: inputDate.value.person
    })
    .then(res => {
        ElMessage.success("登记成功！")
    })
    .catch(error => {
        ElMessage.error(`${inputDate.value.person},您已经登记过了！`);
    })
   
};
</script>

<style scoped>
/* =================================
   全局背景：红金盛典风格
   ================================= */
.login-stage {
  position: relative; height: 98.5vh; width: 100%; overflow: hidden; 
  /* 修复了原代码中的语法错误，并调整为更有质感的红 */
  background: radial-gradient(
      circle at 50% 30%, 
      #d92027 0%,       /* 中心：亮中国红 */
      #9a0e16 40%,      /* 中间：深酒红 */
      #580000 80%,      /* 边缘：暗红褐 */
      #2b0000 100%      /* 角落：接近黑色 */
  );

  font-family: 'Microsoft YaHei', sans-serif; color: #fff;
  display: flex; justify-content: center; align-items: center;
}

/* 金色星光 */
.stars { 
    background-image: 
        radial-gradient(2px 2px at 20px 30px, #ffd700, rgba(0,0,0,0)),
        radial-gradient(2px 2px at 40px 70px, #fff, rgba(0,0,0,0)),
        radial-gradient(2px 2px at 50px 160px, #ffd700, rgba(0,0,0,0)),
        radial-gradient(2px 2px at 90px 40px, #fff, rgba(0,0,0,0));
    background-size: 200px 200px;
    animation: shine 4s linear infinite;
    position: absolute; width: 100%; height: 100%; 
    opacity: 0.6;
}

/* 顶部聚光灯 (暖金色) */
.spotlight { 
    background: conic-gradient(from 0deg at 50% -50%, transparent 45%, rgba(255, 223, 107, 0.2) 50%, transparent 55%); 
    filter: blur(60px); 
    position: absolute; width: 100%; height: 100%; 
    animation: swing 10s ease-in-out infinite alternate;
}

/* =================================
   登录卡片：红釉金边风格
   ================================= */
.login-container {
    z-index: 10;
    animation: slideUp 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.login-card {
  position: relative; width: 80vw; padding: 50px 40px; border-radius: 24px;
  /* 阴影改为红色光晕 */
  box-shadow: 0 20px 50px rgba(88, 0, 0, 0.8), 0 0 0 1px rgba(255, 215, 0, 0.2);
  display: flex; flex-direction: column; align-items: center;
  
  /* 背景：深红磨砂玻璃 */
  background: linear-gradient(145deg, rgba(139, 0, 0, 0.85), rgba(60, 0, 0, 0.95));
  backdrop-filter: blur(12px);
  
  /* 边框：金边 */
  border: 2px solid #ffd700;
  overflow: hidden;
}

/* 卡片内部流光特效 */
.card-shine {
    position: absolute; top: 0; left: -100%; width: 50%; height: 100%;
    background: linear-gradient(to right, transparent, rgba(255, 215, 0, 0.1), transparent);
    transform: skewX(-25deg);
    animation: shineCard 6s infinite;
    pointer-events: none;
}
.icon-lasen{
    width: 40vw;
}

/* 头部文字 */
.login-header { text-align: center; margin-bottom: 40px; position: relative; z-index: 2; }

.logo-text { 
    font-size: 0.9rem; letter-spacing: 4px; 
    color: rgba(255, 223, 128, 0.8); /* 淡金 */
    margin-bottom: 8px; font-weight: bold; 
}

.main-title { 
    font-size: 2.4rem; margin: 0; font-weight: 900; 
    /* 纯金渐变文字 */
    background: linear-gradient(to bottom, #fffbcc 0%, #ffd700 40%, #b8860b 100%); 
    -webkit-background-clip: text; color: transparent; 
    text-shadow: 0 4px 10px rgba(139, 0, 0, 0.5); 
    letter-spacing: 2px;
}

.sub-title { 
    font-size: 1.2rem; 
    color: #ffecd2; /* 肤金色，对比红色背景清晰 */
    letter-spacing: 8px; margin-top: 10px; font-weight: bold; 
    text-transform: uppercase; 
    text-shadow: 0 2px 4px rgba(0,0,0,0.3);
}

/* 表单区域 */
.form-body { width: 100%; display: flex; flex-direction: column; gap: 10px; position: relative; z-index: 2; }

.input-group { position: relative; width: 100%; transition: all 0.3s; }

.input-group input {
    width: 100%; padding: 18px 20px 18px 50px;
    /* 输入框背景：半透明暗红 */
    background: rgba(0, 0, 0, 0.2);
    /* 边框：暗金 */
    border: 1px solid rgba(255, 215, 0, 0.3);
    border-radius: 50px; /* 圆角更大更圆润 */
    font-size: 1.1rem; color: #fff; outline: none;
    transition: all 0.3s;
    box-sizing: border-box;
}

/* 输入框聚焦态 */
.input-group input:focus {
    background: rgba(80, 0, 0, 0.4);
    border-color: #ffd700;
    box-shadow: 0 0 15px rgba(255, 215, 0, 0.4);
}

/* 占位符颜色适配 */
::placeholder { color: rgba(255, 255, 255, 0.4); font-style: italic;}

.input-group .icon {
    position: absolute; left: 20px; top: 50%; transform: translateY(-50%);
    font-size: 1.2rem; 
    filter: none; /* 去掉灰度，保留 emoji 原色 */
    transition: all 0.3s;
}

/* 错误态 */
.input-group.error input { border-color: #ffcccb; background: rgba(255, 0, 0, 0.2); }
.error-msg { font-size: 0.85rem; color: #ffcccb; height: 20px; padding-left: 15px; font-weight: bold;}

/* 登录按钮：纯金风格 */
.ctrl-btn {
  width: 100%; padding: 16px 0; margin-top: 15px;
  border: none; border-radius: 50px; cursor: pointer;
  /* 豪华金色渐变 */
  background: linear-gradient(180deg, #ffecb3 0%, #ffd700 50%, #ffa500 100%);
  border: 1px solid #fff;
  /* 金色光晕 */
  box-shadow: 0 6px 20px rgba(255, 215, 0, 0.4);
  transition: all 0.3s; position: relative; overflow: hidden;
}

.ctrl-btn:hover { 
    transform: translateY(-2px) scale(1.02); 
    box-shadow: 0 10px 30px rgba(255, 215, 0, 0.6); 
    filter: brightness(1.1);
}

.ctrl-btn:active { transform: translateY(1px); }

/* 按钮文字：深红，形成反差 */
.btn-text { 
    font-size: 1.3rem; font-weight: 900; 
    color: #8b0000; 
    letter-spacing: 4px; 
}

/* 底部文字 */
.login-footer { 
    margin-top: 40px; font-size: 0.8rem; 
    color: rgba(255, 215, 0, 0.5); /* 暗金文字 */
    letter-spacing: 1px; 
    position: relative; z-index: 2;
}

/* =================================
   动画
   ================================= */
@keyframes slideUp { from { opacity: 0; transform: translateY(50px); } to { opacity: 1; transform: translateY(0); } }
@keyframes shine { 0% { background-position: 0 0; } 100% { background-position: 0 200px; } }
@keyframes swing { 0% { transform: rotate(-5deg); opacity: 0.5; } 100% { transform: rotate(5deg); opacity: 0.8; } }
@keyframes shineCard { 0% { left: -100%; } 20% { left: 200%; } 100% { left: 200%; } }

</style>