<template>
  <div class="exam-room">
    <div class="header">
      <div class="timer" :class="{ warning: remainingTime <= 300 }">
        {{ formatTime(remainingTime) }}
      </div>
      <div class="progress">
        {{ currentIndex + 1 }} / {{ questions.length }}
      </div>
      <button class="card-btn" @click="showCard = true">答题卡</button>
    </div>

    <div v-if="questions.length > 0" class="question-area">
      <div class="question-type">{{ getTypeLabel(questions[currentIndex].type) }}</div>
      <div class="question-title">{{ questions[currentIndex].title }}</div>

      <div v-if="questions[currentIndex].type === 'single'" class="options">
        <div v-for="(opt, i) in parseOptions(questions[currentIndex].options)" :key="i"
          class="option" :class="{ selected: answers[currentIndex] === getOptionLetter(i) }"
          @click="selectAnswer(currentIndex, getOptionLetter(i))">
          <span class="option-letter">{{ getOptionLetter(i) }}</span>
          <span>{{ opt }}</span>
        </div>
      </div>

      <div v-if="questions[currentIndex].type === 'multiple'" class="options">
        <div v-for="(opt, i) in parseOptions(questions[currentIndex].options)" :key="i"
          class="option" :class="{ selected: isMultiSelected(currentIndex, getOptionLetter(i)) }"
          @click="toggleMultiAnswer(currentIndex, getOptionLetter(i))">
          <span class="option-letter">{{ getOptionLetter(i) }}</span>
          <span>{{ opt }}</span>
        </div>
      </div>

      <div v-if="questions[currentIndex].type === 'judge'" class="options">
        <div class="option" :class="{ selected: answers[currentIndex] === '对' }" @click="selectAnswer(currentIndex, '对')">
          对
        </div>
        <div class="option" :class="{ selected: answers[currentIndex] === '错' }" @click="selectAnswer(currentIndex, '错')">
          错
        </div>
      </div>

      <div v-if="questions[currentIndex].type === 'essay'" class="essay-area">
        <textarea v-model="answers[currentIndex]" placeholder="请输入答案" rows="6"></textarea>
      </div>

      <div v-if="questions[currentIndex].type === 'practical'" class="practical-area">
        <div class="practical-status" :class="getPracticalStatus(questions[currentIndex].id) === 'completed' ? 'done' : 'pending'">
          {{ getPracticalStatus(questions[currentIndex].id) === 'completed' ? '考官已确认完成' : '等待考官现场确认' }}
        </div>
        <div class="practical-tip">实操题由考官现场拍照、评分并确认完成。</div>
      </div>
    </div>

    <div class="footer-nav">
      <button :disabled="currentIndex === 0" @click="prev">上一题</button>
      <button v-if="currentIndex < questions.length - 1" class="primary" @click="next">下一题</button>
      <button v-else class="primary submit" :disabled="hasPendingPractical()" @click="submitExam">完成考试</button>
    </div>

    <div v-if="showCard" class="card-modal" @click.self="showCard = false">
      <div class="card-content">
        <h3>答题卡</h3>
        <div class="card-grid">
          <div v-for="(q, i) in questions" :key="i" class="card-item"
            :class="{ answered: answers[i] && answers[i].toString().trim() !== '' }" @click="jumpTo(i)">
            {{ i + 1 }}
          </div>
        </div>
        <button class="btn-primary" @click="showCard = false">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus'; 
import axios from 'axios'

const route = useRoute();
const router = useRouter();
const paperId = ref(null);
const recordId = ref(null);
const questions = ref([]);
const answers = ref([]);
const currentIndex = ref(0);
const remainingTime = ref(0);
const showCard = ref(false);
const timer = ref(null);
const duration = ref(60);
const practicalStatuses = ref([]);
const practicalTimer = ref(null);

onMounted(() => {
  const stored = localStorage.getItem('examUser');
  if (!stored) {
    router.replace('/exam/login');
    return;
  }
  paperId.value = parseInt(route.query.paperId);
  recordId.value = parseInt(route.query.recordId);
  if (!paperId.value || !recordId.value) {
    router.replace('/exam/home');
    return;
  }
  loadPaper();
});

onBeforeUnmount(() => {
  if (timer.value) clearInterval(timer.value);
  if (practicalTimer.value) clearInterval(practicalTimer.value);
});

const loadPaper = async () => {
  try {
    const res = await axios.post('/api/exam/paper/detail', { id: paperId.value });
    if (res.data.code === 200) {
      const data = res.data.data;
      duration.value = data.paper.duration || 60;
      remainingTime.value = duration.value * 60;
      try {
        const recordRes = await axios.post('/api/exam/record/detail', { id: recordId.value });
        const startTime = recordRes.data?.data?.record?.startTime;
        if (startTime) {
          const startedAt = new Date(String(startTime).replace(' ', 'T')).getTime();
          const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
          remainingTime.value = Math.max(0, duration.value * 60 - elapsed);
        }
      } catch (e) {
        // 无法读取开始时间时保留默认时长
      }
      // 从关联表中组装题目，并按题型排序：单选 -> 多选 -> 判断 -> 问答
      const typeOrder = { single: 1, multiple: 2, judge: 3, essay: 4, practical: 5 };
      questions.value = (data.questions || []).map(q => ({
        id: q.question_id,
        type: q.type,
        title: q.title,
        options: q.options,
        score: q.score || 10
      })).sort((a, b) => (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99));
      answers.value = new Array(questions.value.length).fill('');
      startTimer();
      await loadPracticalStatus();
      if (questions.value.some(q => q.type === 'practical')) {
        practicalTimer.value = setInterval(loadPracticalStatus, 5000);
      }
    } else {
      ElMessage.error('加载试卷失败');
    }
  } catch (e) {
    ElMessage.error('网络错误');
  }
};

const loadPracticalStatus = async () => {
  if (!recordId.value) return;
  try {
    const res = await axios.post('/api/exam/record/practical/status', { recordId: recordId.value });
    if (res.data.code === 200) practicalStatuses.value = res.data.data || [];
  } catch (e) {
    // 状态轮询失败不影响当前答题
  }
};

const getPracticalStatus = (questionId) => {
  const item = practicalStatuses.value.find(p => p.questionId === questionId);
  return item?.status || 'pending';
};

const hasPendingPractical = () => questions.value
  .filter(q => q.type === 'practical')
  .some(q => getPracticalStatus(q.id) !== 'completed');

const startTimer = () => {
  timer.value = setInterval(() => {
    remainingTime.value--;
    if (remainingTime.value <= 0) {
      clearInterval(timer.value);
      ElMessage.warning('考试时间到，自动交卷');
      doSubmit();
    }
  }, 1000);
};

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const getTypeLabel = (type) => {
  const map = { single: '单选题', multiple: '多选题', judge: '判断题', essay: '问答题', practical: '实操题' };
  return map[type] || type;
};

const parseOptions = (optionsStr) => {
  try {
    return JSON.parse(optionsStr);
  } catch {
    return [];
  }
};

const getOptionLetter = (index) => {
  return String.fromCharCode(65 + index);
};

const selectAnswer = (index, value) => {
  answers.value[index] = value;
};

const isMultiSelected = (index, letter) => {
  const ans = answers.value[index];
  if (!ans) return false;
  return ans.split('').includes(letter);
};

const toggleMultiAnswer = (index, letter) => {
  let current = answers.value[index] || '';
  const arr = current.split('').filter(Boolean);
  const pos = arr.indexOf(letter);
  if (pos >= 0) {
    arr.splice(pos, 1);
  } else {
    arr.push(letter);
  }
  answers.value[index] = arr.sort().join('');
};

const prev = () => {
  if (currentIndex.value > 0) currentIndex.value--;
};

const next = () => {
  if (currentIndex.value < questions.value.length - 1) currentIndex.value++;
};

const jumpTo = (index) => {
  currentIndex.value = index;
  showCard.value = false;
};

const submitExam = () => {
  const practicalPending = hasPendingPractical();
  if (practicalPending) {
    ElMessage.warning('还有实操题等待考官确认完成');
    return;
  }
  const answered = answers.value.filter(a => a && a.toString().trim() !== '').length;
  const msg = answered < questions.value.length
    ? `还有 ${questions.value.length - answered} 题未作答，确定交卷？`
    : '确定交卷？';
  ElMessageBox.confirm(msg, '提示', { confirmButtonText: '确定', cancelButtonText: '取消' })
    .then(() => doSubmit());
};

const doSubmit = async () => {
  if (timer.value) clearInterval(timer.value);
  const payload = questions.value.map((q, i) => ({
    questionId: q.id,
    questionType: q.type,
    userAnswer: answers.value[i] || ''
  }));
  try {
    const res = await axios.post('/api/exam/record/submit', {
      recordId: recordId.value,
      answers: payload
    });
    if (res.data.code === 200) {
      router.push({
        name: 'exam-result',
        params: { recordId: String(recordId.value) }
      });
    } else {
      ElMessage.error(res.data.message || '交卷失败');
    }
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

.exam-room {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f8f9fa;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: calc(3vw);
  padding-top: calc(3vw + env(safe-area-inset-top));
  background: white;
  border-bottom: 1px solid #eee;
}

.timer {
  font-size: calc(4.5vw);
  font-weight: bold;
  color: #10b981;
}

.timer.warning {
  color: #ef4444;
}

.progress {
  font-size: calc(3.5vw);
  color: #666;
}

.card-btn {
  background: #0f766e;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: calc(3.2vw);
  cursor: pointer;
}

.question-area {
  flex: 1;
  padding: calc(4vw);
  overflow-y: auto;
}

.question-type {
  display: inline-block;
  background: #0f766e;
  color: white;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: calc(3vw);
  margin-bottom: 12px;
}

.question-title {
  font-size: calc(4.2vw);
  color: #333;
  line-height: 1.6;
  margin-bottom: 20px;
}

.options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.option {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-size: calc(3.8vw);
}

.option.selected {
  border-color: #0f766e;
  background: #ecfeff;
}

.option-letter {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: calc(3.2vw);
  flex-shrink: 0;
}

.selected .option-letter {
  background: #0f766e;
  color: white;
}

.essay-area textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: calc(3.8vw);
  resize: none;
  outline: none;
}

.practical-area {
  background: white;
  border-radius: 10px;
  padding: 24px;
  text-align: center;
}

.practical-status {
  display: inline-block;
  padding: 10px 18px;
  border-radius: 20px;
  font-size: calc(4vw);
  font-weight: 600;
}

.practical-status.pending {
  color: #d97706;
  background: #fff7ed;
}

.practical-status.done {
  color: #059669;
  background: #ecfdf5;
}

.practical-tip {
  margin-top: 14px;
  color: #999;
  font-size: calc(3.2vw);
}

.footer-nav {
  display: flex;
  justify-content: space-between;
  padding: calc(3vw);
  background: white;
  border-top: 1px solid #eee;
  gap: 10px;
}

.footer-nav button {
  flex: 1;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: white;
  font-size: calc(3.8vw);
  cursor: pointer;
}

.footer-nav button.primary {
  background: #0f766e;
  color: white;
  border-color: #0f766e;
}

.footer-nav button.submit {
  background: #ef4444;
  border-color: #ef4444;
}

.footer-nav button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.card-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.card-content {
  background: white;
  border-radius: 12px;
  padding: 20px;
  width: 80%;
  max-width: 300px;
}

.card-content h3 {
  text-align: center;
  margin-bottom: 16px;
  font-size: calc(4.5vw);
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}

.card-item {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: calc(3.5vw);
  cursor: pointer;
}

.card-item.answered {
  background: #0f766e;
  color: white;
  border-color: #667eea;
}

.btn-primary {
  width: 100%;
  padding: 12px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: calc(4vw);
  cursor: pointer;
}
</style>
