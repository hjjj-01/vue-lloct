<template>
  <div class="home-page">
    <div class="header">
      <h1>在线考试</h1>
      <div class="user-info">
        <span>{{ userName }}</span>
        <button class="logout-btn" @click="logout">退出</button>
      </div>
    </div>

    <div class="content">
      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="exams.length === 0" class="empty">
        <p>暂无可用考试</p>
      </div>

      <div v-else class="exam-list">
        <div v-for="exam in exams" :key="exam.id" class="exam-card" @click="startExam(exam)">
          <div class="exam-title">{{ exam.title }}</div>
          <div class="exam-meta">
            <span>{{ exam.questionCount }} 题</span>
            <span>{{ exam.duration }} 分钟</span>
            <span>总分 {{ exam.totalScore }} 分</span>
          </div>
          <div class="exam-status">
            <span v-if="getExamRecord(exam.id)?.status === 'completed'" class="score">
              已完成
            </span>
            <span v-else-if="getExamRecord(exam.id)?.status === 'in_progress'" class="continue">
              继续考试
            </span>
            <span v-else class="new">未参加</span>
          </div>
        </div>
      </div>

      <div v-if="records.length > 0" class="history-section">
        <h3>考试记录</h3>
        <div class="history-list">
          <div v-for="record in records" :key="record.id" class="history-item" @click="viewResult(record)">
            <div>
              <div class="history-title">{{ record.paperTitle }}</div>
              <div class="history-time">{{ formatTime(record.createTime) }}</div>
            </div>
            <div class="history-right">
              <div class="history-score">{{ record.score }}分</div>
              <button class="history-view" @click.stop="viewResult(record)">查看结果</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus'; 
import axios from 'axios'

const router = useRouter();
const userName = ref('');
const userCode = ref('');
const userId = ref(null);
const exams = ref([]);
const records = ref([]);
const loading = ref(true);

onMounted(() => {
  const stored = localStorage.getItem('examUser');
  if (!stored) {
    router.replace('/exam/login');
    return;
  }
  const user = JSON.parse(stored);
  userName.value = user.name || '';
  userCode.value = user.code || '';
  userId.value = user.id || null;
  loadData();
});

const loadData = async () => {
  loading.value = true;
  try {
    // 获取已发布的考试列表
    const examRes = await axios.post('/api/exam/paper/list', { status: 1, pageNum: 1, pageSize: 100 });
    if (examRes.data.code === 200) {
      exams.value = examRes.data.data || [];
    }
    // 获取个人考试记录
    const recordRes = await axios.post('/api/exam/record/my', {
      userName: userName.value
    });
    if (recordRes.data.code === 200) {
      records.value = recordRes.data.data || [];
    }
  } catch (e) {
    // ElMessage.error('加载数据失败');
  } finally {
    loading.value = false;
  }
};

const hasTakenExam = (paperId) => {
  return getExamRecord(paperId)?.status === 'completed';
};

const getExamRecord = (paperId) => {
  return records.value.find(r => r.paperId === paperId);
};

const startExam = async (exam) => {
  if (hasTakenExam(exam.id)) {
    ElMessage.warning('您已参加过该考试，不可重复参加');
    return;
  }
  try {
    const res = await axios.post('/api/exam/record/start', {
      paperId: exam.id,
      userName: userName.value,
      userCode: userCode.value,
      userId: userId.value
    });
    if (res.data.code === 200) {
      const recordId = res.data.data;
      router.push({
        path: '/exam/room',
        query: { paperId: exam.id, recordId: recordId }
      });
    } else {
      ElMessage.error(res.data.message || '开始考试失败');
    }
  } catch (e) {
    ElMessage.error('网络错误');
  }
};

const formatTime = (t) => {
  if (!t) return '';
  return t.replace('T', ' ').substring(0, 16);
};

const viewResult = (record) => {
  if (!record?.id) return;
  router.push({
    name: 'exam-result',
    params: { recordId: String(record.id) }
  });
};

const logout = () => {
  localStorage.removeItem('examUser');
  router.replace('/exam/login');
};
</script>

<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.home-page {
  width: 100vw;
  min-height: 100vh;
  background: #f5f7fa;
}

.header {
  background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%);
  padding: calc(5vw);
  padding-top: calc(5vw + env(safe-area-inset-top));
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header h1 {
  font-size: calc(5.5vw);
  font-weight: bold;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: calc(3.5vw);
}

.logout-btn {
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: calc(3vw);
  cursor: pointer;
}

.content {
  padding: calc(4vw);
}

.loading,
.empty {
  text-align: center;
  padding: 40px;
  color: #999;
  font-size: calc(4vw);
}

.exam-list {
  display: flex;
  flex-direction: column;
  gap: calc(3vw);
  margin-bottom: calc(5vw);
}

.exam-card {
  background: white;
  border-radius: 12px;
  padding: calc(4vw);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: transform 0.2s;
}

.exam-card:active {
  transform: scale(0.98);
}

.exam-title {
  font-size: calc(4.5vw);
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.exam-meta {
  display: flex;
  gap: 12px;
  font-size: calc(3.2vw);
  color: #666;
  margin-bottom: 8px;
}

.exam-status .score {
  color: #f59e0b;
  font-size: calc(3.5vw);
  font-weight: 600;
}

.exam-status .new {
  color: #10b981;
  font-size: calc(3.5vw);
}

.exam-status .continue {
  color: #f59e0b;
  font-size: calc(3.5vw);
  font-weight: 600;
}

.history-section h3 {
  font-size: calc(4.5vw);
  margin-bottom: calc(3vw);
  color: #333;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: calc(2vw);
}

.history-item {
  background: white;
  border-radius: 8px;
  padding: calc(3vw);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-title {
  font-size: calc(3.8vw);
  color: #333;
}

.history-time {
  font-size: calc(3vw);
  color: #999;
  margin-top: 4px;
}

.history-score {
  font-size: calc(5vw);
  font-weight: bold;
  color: #0f766e;
}

.history-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.history-view {
  border: none;
  background: #0f766e;
  color: white;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: calc(3vw);
}
</style>
