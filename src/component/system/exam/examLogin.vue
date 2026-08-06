<template>
  <div class="login-page">
    <div class="header">
      <h1>普达考试系统</h1>
    </div>

    <div class="card">
      <div class="form">
        <div class="form-item">
          <label>登录身份</label>
          <select v-model="loginType">
            <option value="student">考生</option>
            <option value="examiner">考官</option>
          </select>
        </div>
        <div v-if="loginType === 'student'" class="form-item">
          <label>姓名</label>
          <input v-model="studentName" placeholder="请输入姓名" type="text" />
        </div>
        <div v-if="loginType === 'student'" class="form-item">
          <label>考号/工号</label>
          <input v-model="studentCode" placeholder="请输入考号或工号（可选）" type="text" />
        </div>
        <div v-if="loginType === 'examiner'" class="form-item">
          <label>考官账号</label>
          <input v-model="examinerName" placeholder="请输入考官账号" type="text" />
        </div>
        <div v-if="loginType === 'examiner'" class="form-item">
          <label>密码</label>
          <input v-model="examinerPassword" placeholder="请输入密码" type="password" />
        </div>
        <button class="btn-primary" @click="studentLogin">进入考试</button>
      </div>
    </div>

    <div class="footer">
      <p>如有问题请联系管理员</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import axios from 'axios';

const router = useRouter();
const loginType = ref('student');
const studentName = ref('');
const studentCode = ref('');
const examinerName = ref('');
const examinerPassword = ref('');

const studentLogin = async () => {
  if (loginType.value === 'examiner') {
    if (!examinerName.value.trim() || !examinerPassword.value) {
      ElMessage.warning('请输入考官账号和密码');
      return;
    }
  } else if (!studentName.value.trim()) {
    ElMessage.warning('请输入姓名');
    return;
  }
  try {
    const res = loginType.value === 'examiner'
      ? await axios.post('/api/exam/examiner/login', {
          name: examinerName.value.trim(),
          password: examinerPassword.value
        })
      : await axios.post('/api/exam/login', {
          type: 'student',
          name: studentName.value.trim(),
          code: studentCode.value.trim()
        });
    if (res.data.code !== 200 || !res.data.data) {
      ElMessage.error(res.data.message || '登录失败');
      return;
    }
    if (loginType.value === 'examiner') {
      localStorage.setItem('examinerUser', JSON.stringify(res.data.data));
      router.push('/exam/examiner/home');
    } else {
      localStorage.setItem('examUser', JSON.stringify(res.data.data));
      router.push('/exam/home');
    }
    ElMessage.success('登录成功');
  } catch (e) {
    ElMessage.error('网络错误');
  }
};
</script>

<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.login-page {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.header {
  text-align: center;
  margin-bottom: 30px;
  color: white;
}

.header h1 {
  font-size: calc(7vw);
  font-weight: bold;
  margin-bottom: 8px;
}

.header p {
  font-size: calc(3.5vw);
  opacity: 0.9;
}

.card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.form-item {
  margin-bottom: 16px;
}

.form-item label {
  display: block;
  font-size: calc(3.5vw);
  color: #333;
  margin-bottom: 6px;
  font-weight: 500;
}

.form-item input,
.form-item select {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: calc(3.8vw);
  outline: none;
  transition: border 0.3s;
  background: white;
}

.form-item input:focus,
.form-item select:focus {
  border-color: #0f766e;
}

.btn-primary {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: calc(4vw);
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s;
}

.btn-primary:active {
  transform: scale(0.98);
}

.footer {
  margin-top: 20px;
  color: rgba(255, 255, 255, 0.7);
  font-size: calc(3vw);
}
</style>
