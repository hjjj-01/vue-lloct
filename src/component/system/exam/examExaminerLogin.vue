<template>
  <div class="examiner-login">
    <h1>考官登录</h1>
    <input v-model="name" placeholder="考官账号" />
    <input v-model="password" type="password" placeholder="密码" />
    <button @click="login">登录</button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import axios from 'axios';

const router = useRouter();
const name = ref('');
const password = ref('');

const login = async () => {
  if (!name.value || !password.value) {
    ElMessage.warning('请输入账号和密码');
    return;
  }
  try {
    const res = await axios.post('/api/exam/examiner/login', {
      name: name.value.trim(),
      password: password.value
    });
    if (res.data.code !== 200) {
      ElMessage.error(res.data.message || '登录失败');
      return;
    }
    localStorage.setItem('examinerUser', JSON.stringify(res.data.data));
    router.push('/exam/examiner/home');
  } catch (e) {
    ElMessage.error('网络错误');
  }
};
</script>

<style scoped>
.examiner-login { min-height: 100vh; padding: 22vh 8vw; background: #f5f7fa; }
h1 { text-align: center; color: #303133; margin-bottom: 28px; }
input, button { width: 100%; box-sizing: border-box; padding: 14px; margin-bottom: 14px; border-radius: 8px; font-size: 16px; }
input { border: 1px solid #dcdfe6; }
button { border: 0; background: #0f766e; color: white; }
</style>
