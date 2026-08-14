<template>
  <div class="login-container">
    <div class="login-card">
      <h2>{{ isSystemLogin ? '整合管理系统登录' : '辅料系统登录' }}</h2>
      
      <form @submit.prevent="submit">
        <div class="input-group">
          <input type="text" v-model="userName" placeholder="请输入账号" required />
          <span class="line"></span>
        </div>

        <div class="input-group">
          <input type="password" v-model="userPwd" placeholder="请输入密码" required />
          <span class="line"></span>
        </div>

        

        <button type="submit" class="login-btn">登 录</button>
      </form>


    </div>
  </div>
</template>

<script setup>
import axios from 'axios';
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { loadCurrentUser } from '@/utils/permission.js';


const userName = ref('')
const userPwd = ref('');

const isSystemLogin = window.location.pathname.startsWith('/system');

const submit = () => {
    // system 与 fl 共用登录接口、user_table 和 JWT，仅登录后的入口不同。
    axios.post('/api/fl/login', {
        userName: userName.value,
        userPwd: userPwd.value
    }).then(res => {
        if (res.data.code === 200) {
            ElMessage.success('登录成功');
            localStorage.setItem("token",res.data.data.token);
            localStorage.setItem("nickname",res.data.data.nickName);
            localStorage.setItem("userId",res.data.data.userId);
            localStorage.setItem("userName",userName.value);
            loadCurrentUser().catch(() => {}).finally(() => {
                // 新登录已完成，清除上一页可能留下的单次跳转标记。
                window.__authRedirectingToLogin = false;
                window.location.replace(isSystemLogin ? '/system' : '/Main');
            });
        } else {
            ElMessage.error(res.data.message || '登录失败');
        }
    }).catch(err => {
        ElMessage.error(err.response?.data?.message || '登录失败');
    })
}

</script>

<style scoped>
/* 全屏容器 */
.login-container {
  position: relative;
  width: 100vw  ;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: url('https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1920') no-repeat center center/cover;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  overflow: hidden;
}

/* 玻璃卡片主体 */
.login-card {
  width: 300px;
  padding: 20px 40px;
  background: rgba(255, 255, 255, 0.05); 
  backdrop-filter: blur(15px); 
  -webkit-backdrop-filter: blur(15px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 15px;
  box-shadow: 0 25px 45px rgba(0, 0, 0, 0.2);
  color: white;
  text-align: center;
  z-index: 10;
}

h2 {
  font-size: 2rem;
  margin-bottom: 40px;
  letter-spacing: 1px;
}

/* 输入框组 */
.input-group {
  position: relative;
  margin-bottom: 30px;
  text-align: left;
}

.input-group input {
  width: 100%;
  background: transparent;
  border: none;
  border-bottom: 2px solid rgba(255, 255, 255, 0.5);
  padding: 10px 0;
  color: white;
  outline: none;
  font-size: 1rem;
  transition: 0.3s;
}

.input-group input::placeholder {
  color: rgba(255, 255, 255, 0.8);
}

.input-group input:focus {
  border-bottom-color: #fff;
}

/* 选项栏 */
.options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.9rem;
  margin-bottom: 30px;
}

.remember-me {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.remember-me input {
  margin-right: 8px;
  accent-color: #fff; /* 复选框颜色 */
}

.forgot-pwd, .footer-text a {
  color: white;
  text-decoration: none;
  font-weight: 500;
}

.forgot-pwd:hover, .footer-text a:hover {
  text-decoration: underline;
}

/* 登录按钮 */
.login-btn {
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: 5px;
  background: #fff;
  color: #333;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: 0.3s;
  margin-bottom: 25px;
}

.login-btn:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: translateY(-2px);
}

.footer-text {
  font-size: 0.9rem;
  opacity: 0.9;
}
</style>
