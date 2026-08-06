<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-header">
        <h2>借用登记系统</h2>
        <p class="subtitle">请输入您的姓名</p>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="input-group">
          <div class="input-wrapper">
            <input 
              type="text" 
              v-model="userName" 
              placeholder="请输入姓名" 
              required 
              autocomplete="off"
              ref="inputRef"
            />
          </div>
        </div>

        <button type="submit" class="login-btn" :disabled="!userName.trim()">
          登 录
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';

const router = useRouter();
const userName = ref('');
const inputRef = ref(null);

const handleLogin = () => {
  if (!userName.value.trim()) {
    ElMessage.warning('请输入姓名');
    return;
  }

  try {
    localStorage.setItem('lendUserName', userName.value.trim());
    ElMessage.success('登录成功');
    
    setTimeout(() => {
      router.push('/outLend/user');
    }, 500);
  } catch (error) {
    ElMessage.error('登录失败，请重试');
  }
};

onMounted(() => {
  const savedUserName = localStorage.getItem('lendUserName');
  if (savedUserName) {
    router.push('/lend/user');
    return;
  }
  
  if (inputRef.value) {
    inputRef.value.focus();
  }
});
</script>

<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.login-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #a8e6cf 0%, #88d8b0 100%);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  padding: 20px;
  overflow: hidden;
}

.login-container::before {
  content: '';
  position: absolute;
  width: 300px;
  height: 300px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  top: -100px;
  right: -100px;
}

.login-container::after {
  content: '';
  position: absolute;
  width: 200px;
  height: 200px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 50%;
  bottom: -50px;
  left: -50px;
}

.login-card {
  position: relative;
  width: 100%;
  max-width: 400px;
  padding: 50px 30px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 24px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  z-index: 10;
  animation: slideUp 0.5s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.logo-icon {
  font-size: 56px;
  margin-bottom: 16px;
  animation: bounce 2s infinite;
}

@keyframes bounce {
  0%, 20%, 50%, 80%, 100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-10px);
  }
  60% {
    transform: translateY(-5px);
  }
}

.login-header h2 {
  font-size: 28px;
  color: #333;
  font-weight: 600;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 14px;
  color: #999;
}

.login-form {
  width: 100%;
}

.input-group {
  margin-bottom: 32px;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  background: #f5f7fa;
  border-radius: 12px;
  padding: 0 16px;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.input-wrapper:focus-within {
  border-color: #66bb6a;
  background: #fff;
  box-shadow: 0 0 0 4px rgba(102, 187, 106, 0.1);
}

.input-icon {
  font-size: 20px;
  margin-right: 12px;
  flex-shrink: 0;
}

.input-wrapper input {
  flex: 1;
  width: 100%;
  background: transparent;
  border: none;
  padding: 16px 0;
  font-size: 16px;
  color: #333;
  outline: none;
}

.input-wrapper input::placeholder {
  color: #aaa;
}

.login-btn {
  width: 100%;
  padding: 16px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #66bb6a 0%, #43a047 100%);
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 15px rgba(102, 187, 106, 0.4);
}

.login-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 187, 106, 0.5);
}

.login-btn:active:not(:disabled) {
  transform: translateY(0);
}

.login-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media screen and (max-width: 480px) {
  .login-card {
    padding: 40px 24px;
    border-radius: 20px;
  }

  .logo-icon {
    font-size: 48px;
  }

  .login-header h2 {
    font-size: 24px;
  }

  .input-wrapper input {
    font-size: 15px;
    padding: 14px 0;
  }

  .login-btn {
    padding: 14px;
    font-size: 16px;
  }
}

@media screen and (max-height: 600px) {
  .login-card {
    padding: 30px 24px;
  }

  .login-header {
    margin-bottom: 24px;
  }

  .input-group {
    margin-bottom: 24px;
  }
}
</style>
