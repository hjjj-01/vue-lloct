<template>
  <div class="page">
    <header><span>考官：{{ examiner.name }}</span><button @click="logout">退出</button></header>
    <main>
      <h2>选择考试</h2>
      <div v-for="paper in papers" :key="paper.id" class="paper" @click="selectPaper(paper)">
        <strong>{{ paper.title }}</strong>
        <span>通过分 {{ paper.passScore }} 分</span>
      </div>
      <template v-if="selectedPaper">
        <h2>{{ selectedPaper.title }} · 考生列表</h2>
        <div v-if="records.length === 0" class="empty">暂无考生记录</div>
        <div v-for="record in records" :key="record.id" class="record" @click="openRecord(record)">
          <div><strong>{{ record.userName }}</strong><small>{{ record.userCode || '' }}</small></div>
          <span :class="record.status === 'completed' ? 'done' : 'doing'">
            {{ record.status === 'completed' ? '已交卷' : '考试中' }}
          </span>
        </div>
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import axios from 'axios';

const router = useRouter();
const examiner = ref(JSON.parse(localStorage.getItem('examinerUser') || '{}'));
const papers = ref([]);
const records = ref([]);
const selectedPaper = ref(null);

onMounted(async () => {
  if (!examiner.value.id) return router.replace('/exam/examiner/login');
  const res = await axios.post('/api/exam/examiner/papers');
  if (res.data.code === 200) papers.value = res.data.data || [];
});

const selectPaper = async (paper) => {
  selectedPaper.value = paper;
  const res = await axios.post('/api/exam/examiner/records', { paperId: paper.id });
  if (res.data.code === 200) records.value = res.data.data || [];
};

const openRecord = (record) => {
  router.push({ name: 'examiner-record', params: { recordId: String(record.id) } });
};

const logout = () => {
  localStorage.removeItem('examinerUser');
  router.replace('/exam/examiner/login');
};
</script>

<style scoped>
* { box-sizing: border-box; }
.page { width: 100vw; min-height: 100vh; background: #f5f7fa; }
header { min-height: 64px; padding: calc(4vw) calc(5vw); padding-top: calc(4vw + env(safe-area-inset-top)); background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%); color: white; display: flex; justify-content: space-between; align-items: center; }
header button { color: white; background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.7); border-radius: 6px; padding: 6px 12px; }
main { width: 100%; min-height: calc(100vh - 64px); padding: calc(4vw) calc(5vw) calc(8vw); }
h2 { font-size: calc(4.8vw); color: #1f2937; margin: 0 0 calc(3vw); }
.paper, .record { background: white; margin: 10px 0; padding: 16px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; }
.paper span, small { color: #909399; display: block; margin-top: 6px; font-size: 12px; }
.record { cursor: pointer; }
.done { color: #10b981; }.doing { color: #f59e0b; }.empty { text-align: center; color: #999; padding: 30px; }
</style>
