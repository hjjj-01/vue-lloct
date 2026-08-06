    <template>
  <div class="login-stage">
    <div class="bg-layer stars"></div>
    <div class="bg-layer spotlight"></div>
    <div class="bg-layer particles">
        </div>

    <main class="login-container">
      <div class="login-card">
        <div class="card-glass-bg"></div>
        
        <header class="login-header">
            <div class="logo-text">LS TECHNOLOGY</div>
            <h1 class="main-title">2026 年会盛典</h1>
            <p class="sub-title">签到登录</p>
        </header>

        <div class="form-body">
            <div class="input-group" :class="{ 'error': showError }">
                <input 
                    type="text" 
                    v-model="inputDate.person" 
                    placeholder="请输入您的真实姓名" 
                    @keyup.enter="handleLogin"
                    @focus="showError = false"
                />
            </div>
            
            <div class="error-msg" :style="{ opacity: showError ? 1 : 0 }">
                请填写姓名签到
            </div>

            <button 
                class="ctrl-btn btn-neon-gold"
                @click="handleLogin"
            >
                <span class="btn-text" >登记</span>
            </button>
        </div>

        <div class="login-footer">
            © 2026 拉森科技 · 好春仓&非寻同安工厂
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
    axios.post('http://134.175.18.3:8080/api/Year/hc/addUser', {
        createTime: getDate(),
        person: inputDate.value.person
    })
    .then(res => {
        ElMessage.success("登记成功！")
    })
    .catch(error => {
        ElMessage.error('登记失败,是否重复登记!');
    })
   
};
</script>

<style scoped>
/* =================================
   全局背景 (复用抽奖页风格)
   ================================= */
.login-stage {
  position: relative; height: 98.5vh; width: 100%; overflow: hidden; 
  
  background: radial-gradient(
      #e74c3c 0%,       /* 中心亮红 */
      #c0392b 30%,      /* 中间深红 */
      #8e0e00 70%,      /* 边缘暗红 */
      #2c0500 100%      /* 角落接近黑色，增加深邃感 */
      circle at 50% 30%, 
  );

  font-family: 'Microsoft YaHei', sans-serif; color: #fff;
  display: flex; justify-content: center; align-items: center;
}

/* 保持之前的光效层，这会在渐变之上增加质感 */
.stars { 
    background: radial-gradient(circle at 50% -20%, rgba(255, 215, 0, 0.2) 0%, transparent 70%); 
    position: absolute; width: 100%; height: 100%; 
    mix-blend-mode: screen; /* 混合模式让光效更自然 */
}
.spotlight { 
    background: conic-gradient(from 0deg at 50% -50%, transparent 45%, rgba(255,215,0,0.1) 50%, transparent 55%); 
    filter: blur(50px); 
    position: absolute; width: 100%; height: 100%; 
}

/* 简单的背景动效复用 */
.stars { background: radial-gradient(circle at 50% -20%, rgba(255, 215, 0, 0.2) 0%, transparent 70%); position: absolute; width: 100%; height: 100%; }
.spotlight { background: conic-gradient(from 0deg at 50% -50%, transparent 45%, rgba(255,215,0,0.15) 50%, transparent 55%); filter: blur(40px); position: absolute; width: 100%; height: 100%; }

/* =================================
   登录卡片样式
   ================================= */
.login-container {
    z-index: 10;
    animation: slideUp 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.login-card {
  position: relative; width: 80vw; padding: 50px 40px; border-radius: 24px;
  box-shadow: 0 30px 60px rgba(0,0,0,0.6), 0 0 30px rgba(255, 215, 0, 0.1);
  display: flex; flex-direction: column; align-items: center;
  background: linear-gradient(145deg, rgba(44, 62, 80, 0.8), rgba(0, 0, 0, 0.9));
  border: 2px solid rgba(255, 215, 0, 0.3);
  backdrop-filter: blur(10px);
}

.card-glass-bg { position: absolute; top:0; left:0; width:100%; height:100%; background: radial-gradient(circle at top right, rgba(255,215,0,0.05), transparent); border-radius: 24px; z-index: -1; }

/* 头部文字 */
.login-header { text-align: center; margin-bottom: 40px; }
.logo-text { font-size: 0.9rem; letter-spacing: 4px; color: rgba(255, 255, 255, 0.6); margin-bottom: 5px; font-weight: bold; }
.main-title { 
    font-size: 2.2rem; margin: 0; font-weight: 900; 
    background: linear-gradient(to bottom, #fff8db, #ffd700); -webkit-background-clip: text; color: transparent; 
    text-shadow: 0 2px 10px rgba(0,0,0,0.5); letter-spacing: 2px;
}
.sub-title { font-size: 1.1rem; color: #d35400; letter-spacing: 8px; margin-top: 10px; font-weight: bold; text-transform: uppercase; opacity: 0.8; }

/* 表单区域 */
.form-body { width: 100%; display: flex; flex-direction: column; gap: 10px; }

.input-group { position: relative; width: 100%; transition: all 0.3s; }
.input-group input {
    width: 100%; padding: 18px 20px 18px 50px;
    background: rgba(0, 0, 0, 0.3);
    border: 2px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    font-size: 1.1rem; color: #fff; outline: none;
    transition: all 0.3s;
    box-sizing: border-box; /* 确保padding不撑大宽度 */
}

/* 输入框聚焦态 */
.input-group input:focus {
    background: rgba(0, 0, 0, 0.5);
    border-color: #ffd700;
    box-shadow: 0 0 15px rgba(255, 215, 0, 0.2);
}

/* 输入框错误态 */
.input-group.error { animation: shake 0.4s ease-in-out; }
.input-group.error input { border-color: #ff4757; background: rgba(255, 71, 87, 0.1); }

.input-group .icon {
    position: absolute; left: 18px; top: 50%; transform: translateY(-50%);
    font-size: 1.2rem; filter: grayscale(1); opacity: 0.6; transition: all 0.3s;
}
.input-group input:focus + .icon { filter: grayscale(0); opacity: 1; transform: translateY(-50%) scale(1.1); }

.error-msg { font-size: 0.85rem; color: #ff4757; height: 20px; padding-left: 10px; transition: opacity 0.3s; }

/* 登录按钮 (复用抽奖按钮风格) */
.ctrl-btn {
  width: 100%; padding: 16px 0; margin-top: 10px;
  border: none; border-radius: 50px; cursor: pointer;
  background: linear-gradient(to right, #ffd700, #f39c12);
  border: 2px solid #fff;
  box-shadow: 0 5px 15px rgba(243, 156, 18, 0.4);
  transition: all 0.3s; position: relative; overflow: hidden;
}
.ctrl-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(243, 156, 18, 0.6); }
.ctrl-btn:active { transform: translateY(1px); }
.ctrl-btn:disabled { filter: grayscale(0.8); cursor: not-allowed; transform: none; }

.btn-text { font-size: 1.3rem; font-weight: bold; color: #8e0e00; letter-spacing: 2px; }
.loading { opacity: 0.8; animation: pulse 1s infinite; }

/* 底部文字 */
.login-footer { margin-top: 40px; font-size: 0.8rem; color: rgba(255, 255, 255, 0.3); letter-spacing: 1px; }

/* =================================
   动画
   ================================= */
@keyframes slideUp { from { opacity: 0; transform: translateY(50px); } to { opacity: 1; transform: translateY(0); } }
@keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
@keyframes pulse { 0% { opacity: 0.6; } 50% { opacity: 1; } 100% { opacity: 0.6; } }

/* 占位符颜色适配 */
::placeholder { color: rgba(255, 255, 255, 0.3); }
</style>