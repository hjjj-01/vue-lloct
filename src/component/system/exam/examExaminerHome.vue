<template>
  <div class="page">
    <header>
      <span>考官：{{ examiner.name }}</span>
      <button @click="logout">退出</button>
    </header>
    <nav class="view-nav" aria-label="考官功能">
      <button :class="{ active: activeView === 'exams' }" @click="activeView = 'exams'">现场监考</button>
      <button :class="{ active: activeView === 'certs' }" @click="activeView = 'certs'">证书扣分</button>
    </nav>
    <main>
      <template v-if="activeView === 'exams'">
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
      </template>

      <template v-else>
        <section class="certificate-panel">
          <h2>证书扣分</h2>
          <p class="hint">输入通过考试的员工姓名，查询证书后扣除证书分数（初始 10 分）。</p>
          <div class="cert-search">
            <input
              v-model.trim="certificateSearchName"
              type="search"
              autocomplete="off"
              placeholder="请输入员工姓名"
              @keyup.enter="searchCertificates"
            />
            <button :disabled="certificateLoading || !certificateSearchName" @click="searchCertificates">
              {{ certificateLoading ? '查询中…' : '查询' }}
            </button>
          </div>

          <div v-if="certificateSearched && certificateResults.length === 0" class="empty">
            未找到该员工的通过证书
          </div>
          <div v-for="certificate in certificateResults" :key="certificate.id" class="certificate-card">
            <div class="certificate-info">
              <strong>{{ certificate.userName || certificateSearchName }}</strong>
              <span>{{ certificate.paperTitle || '考试证书' }}</span>
              <small>证书编号：{{ certificate.certCode || certificate.id }}</small>
              <small>通过日期：{{ certificate.createTime || certificate.passDate || '-' }}</small>
            </div>
            <div class="certificate-score">
              <div class="score-label">剩余分数</div>
              <div class="score-value">{{ certificateScore(certificate) }}<small>/10</small></div>
              <div class="deduct-row">
                <input
                  v-model.number="deductMap[certificate.id]"
                  type="number"
                  min="0"
                  :max="certificateScore(certificate)"
                  step="1"
                  inputmode="numeric"
                  placeholder="扣分"
                />
                <button
                  class="deduct-btn"
                  :disabled="deductingId === certificate.id"
                  @click="deductCertificate(certificate)"
                >
                  {{ deductingId === certificate.id ? '提交中…' : '确认扣分' }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import axios from 'axios';

const router = useRouter();
const examiner = ref(JSON.parse(localStorage.getItem('examinerUser') || '{}'));
const activeView = ref('exams');
const papers = ref([]);
const records = ref([]);
const selectedPaper = ref(null);
const certificateSearchName = ref('');
const certificateResults = ref([]);
const certificateSearched = ref(false);
const certificateLoading = ref(false);
const deductingId = ref(null);
const deductMap = reactive({});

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

/** 证书分数兼容后端返回 score / certificateScore 两种字段名。 */
const certificateScore = (certificate) => {
  const value = Number(certificate?.certificateScore ?? certificate?.score);
  return Number.isFinite(value) ? Math.max(0, Math.min(10, value)) : 10;
};

const searchCertificates = async () => {
  const name = certificateSearchName.value.trim();
  if (!name) {
    ElMessage.warning('请输入员工姓名');
    return;
  }
  certificateLoading.value = true;
  certificateSearched.value = false;
  try {
    const res = await axios.post('/api/exam/examiner/cert/search', { userName: name });
    if (res.data.code === 200) {
      const data = res.data.data;
      certificateResults.value = Array.isArray(data)
        ? data
        : (data?.certificates || data?.list || (data ? [data] : []));
      certificateResults.value.forEach(certificate => {
        if (deductMap[certificate.id] === undefined) {
          deductMap[certificate.id] = certificateScore(certificate) > 0 ? 1 : 0;
        }
      });
      certificateSearched.value = true;
    } else {
      certificateResults.value = [];
      certificateSearched.value = true;
      ElMessage.error(res.data.message || '查询证书失败');
    }
  } catch (error) {
    certificateResults.value = [];
    certificateSearched.value = true;
    ElMessage.error(error?.response?.data?.message || '查询证书失败');
  } finally {
    certificateLoading.value = false;
  }
};

const deductCertificate = async (certificate) => {
  const current = certificateScore(certificate);
  const deduct = Number(deductMap[certificate.id]);
  if (!Number.isInteger(deduct) || deduct < 0 || deduct > current) {
    ElMessage.warning(`请输入 0-${current} 的扣分值`);
    return;
  }
  // 0 分表示不调整，直接保留当前证书分数；实际扣分由服务端按整数处理。
  if (deduct === 0) {
    ElMessage.info('扣分为 0，证书分数未改变');
    return;
  }
  deductingId.value = certificate.id;
  try {
    const res = await axios.post('/api/exam/examiner/cert/deduct', {
      id: certificate.id,
      deductScore: deduct
    });
    if (res.data.code === 200) {
      const updated = res.data.data;
      const nextScore = Number(updated?.certificateScore ?? updated?.score);
      if (Number.isFinite(nextScore)) {
        certificate.certificateScore = nextScore;
      } else {
        certificate.certificateScore = Math.max(0, current - deduct);
      }
      deductMap[certificate.id] = 1;
      ElMessage.success(`已扣除 ${deduct} 分，剩余 ${certificateScore(certificate)} 分`);
      // 重新查询一次，确保页面与服务端保存的剩余分数一致。
      await searchCertificates();
    } else {
      ElMessage.error(res.data.message || '扣分失败');
    }
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || '扣分失败');
  } finally {
    deductingId.value = null;
  }
};
</script>

<style scoped>
* { box-sizing: border-box; }
.page { width: 100vw; min-height: 100vh; background: #f5f7fa; }
header { min-height: 64px; padding: calc(4vw) calc(5vw); padding-top: calc(4vw + env(safe-area-inset-top)); background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%); color: white; display: flex; justify-content: space-between; align-items: center; }
header button { color: white; background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.7); border-radius: 6px; padding: 6px 12px; }
.view-nav { display: flex; width: 100%; background: white; border-bottom: 1px solid #e5e7eb; }
.view-nav button { flex: 1; border: 0; background: transparent; color: #64748b; padding: 13px 8px; font-size: 15px; }
.view-nav button.active { color: #0f766e; font-weight: 600; border-bottom: 2px solid #0f766e; }
main { width: 100%; min-height: calc(100vh - 64px); padding: calc(4vw) calc(5vw) calc(8vw); }
h2 { font-size: calc(4.8vw); color: #1f2937; margin: 0 0 calc(3vw); }
.paper, .record { background: white; margin: 10px 0; padding: 16px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; }
.paper span, small { color: #909399; display: block; margin-top: 6px; font-size: 12px; }
.record { cursor: pointer; }
.done { color: #10b981; }.doing { color: #f59e0b; }.empty { text-align: center; color: #999; padding: 30px; }
.certificate-panel { width: 100%; }
.hint { color: #64748b; font-size: 13px; line-height: 1.6; margin: -1vw 0 4vw; }
.cert-search { display: flex; gap: 8px; margin-bottom: 16px; }
.cert-search input { min-width: 0; flex: 1; border: 1px solid #d1d5db; border-radius: 8px; padding: 12px; font-size: 15px; outline: none; }
.cert-search input:focus { border-color: #0f766e; box-shadow: 0 0 0 2px rgba(15,118,110,.12); }
.cert-search button, .deduct-btn { border: 0; border-radius: 8px; background: #0f766e; color: white; padding: 0 18px; font-size: 14px; }
.cert-search button:disabled, .deduct-btn:disabled { opacity: .55; }
.certificate-card { background: white; border-radius: 10px; padding: 16px; margin: 12px 0; display: flex; gap: 14px; justify-content: space-between; align-items: flex-start; box-shadow: 0 1px 2px rgba(15,23,42,.04); }
.certificate-info { min-width: 0; flex: 1; }
.certificate-info strong { display: block; color: #1f2937; font-size: 16px; }
.certificate-info span { display: block; margin-top: 5px; color: #334155; font-size: 14px; overflow-wrap: anywhere; }
.certificate-score { flex: 0 0 145px; text-align: right; }
.score-label { color: #64748b; font-size: 12px; }
.score-value { color: #0f766e; font-size: 24px; font-weight: 700; line-height: 1.25; }
.score-value small { display: inline; color: #94a3b8; font-size: 12px; font-weight: 400; }
.deduct-row { display: flex; gap: 5px; margin-top: 8px; }
.deduct-row input { min-width: 0; width: 48px; border: 1px solid #d1d5db; border-radius: 6px; padding: 8px 5px; text-align: center; }
.deduct-btn { padding: 8px 7px; white-space: nowrap; font-size: 12px; }
@media (max-width: 480px) {
  .certificate-card { display: block; }
  .certificate-score { width: 100%; margin-top: 12px; text-align: left; }
  .deduct-row { max-width: 240px; }
  .score-value { display: inline-block; margin-right: 10px; }
}
</style>
