<template>
  <div class="result-page">
    <div class="header">
      <h1>考试结果</h1>
    </div>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else class="content">
      <div class="score-card">
        <div class="score-num">{{ record.score }}</div>
        <div class="score-label">分</div>
        <div class="score-title">{{ record.paperTitle }}</div>
        <div class="score-info">
          通过标准 {{ record.passScore ?? 60 }} 分 ·
          <span :class="isPassed ? 'passed' : 'failed'">{{ isPassed ? '考核通过' : '未通过' }}</span>
        </div>
        <div class="score-info">
          用时 {{ formatDuration(record.durationUsed) }}
        </div>
        <div v-if="record.examinerName" class="score-info">
          监考考官：{{ record.examinerName }}
        </div>
      </div>

      <template v-if="isPassed">
        <button class="btn-cert" :disabled="generating" @click="generateCertificate">
          {{ generating ? '处理中...' : (hasCert ? '重新获取证书编码' : '生成证书编码') }}
        </button>

        <div v-if="hasCert" class="cert-info">
          <div class="cert-code">证书编码：{{ certCode }}</div>
          <div class="cert-time">生成时间：{{ certCreateTime }}</div>
          <img v-if="certQrUrl" class="cert-qr" :src="certQrUrl" alt="证书条形码" />
          <div class="cert-tip">（条形码与证书编码一一对应，可用于核验）</div>
        </div>

        <button class="btn-certificate" :disabled="!hasCert || downloading" @click="downloadCertificate">
          {{ downloading ? '生成中...' : '下载证书(JPG)' }}
        </button>
        <img v-if="certificateUrl" class="certificate-preview" :src="certificateUrl" alt="考核通过证书" />
      </template>

      <button class="btn-back" @click="router.push('/exam/home')">返回首页</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import axios from 'axios'
import JsBarcode from 'jsbarcode'

const route = useRoute();
const router = useRouter();
const record = ref({});
const loading = ref(true);
const companyName = '拉森-晋江普达仓';
const isPassed = computed(() => Number(record.value.score || 0) >= Number(record.value.passScore ?? 60));

// 证书相关状态
const generating = ref(false);
const downloading = ref(false);
const hasCert = ref(false);
const certCode = ref('');
const certCreateTime = ref('');
const certQrUrl = ref('');
const certificateUrl = ref('');

const generateBarcode = (text) => {
  const canvas = document.createElement('canvas');
  JsBarcode(canvas, text, {
    format: 'CODE128',
    width: 2,
    height: 70,
    displayValue: true,
    fontSize: 16,
    textMargin: 4
  });
  return canvas.toDataURL('image/png');
};

const getExamUser = () => {
  try {
    return JSON.parse(localStorage.getItem('examUser') || '{}');
  } catch {
    return {};
  }
};

onMounted(() => {
  const stored = localStorage.getItem('examUser');
  if (!stored) {
    router.replace('/exam/login');
    return;
  }
  const recordId = route.params.recordId || route.query.recordId;
  if (!recordId) {
    router.replace('/exam/home');
    return;
  }
  loadResult(parseInt(recordId));
});

const loadResult = async (id) => {
  try {
    const res = await axios.post('/api/exam/record/detail', { id });
    if (res.data.code === 200) {
      record.value = res.data.data.record || {};
      // 进入页面即查询该考生本场考试是否已有证书编码
      await fetchExistingCert();
    } else {
      ElMessage.error('加载结果失败');
    }
  } catch (e) {
    ElMessage.error('网络错误');
  } finally {
    loading.value = false;
  }
};

const fetchExistingCert = async () => {
  try {
    const user = getExamUser();
    const res = await axios.post('/api/exam/cert/get', {
      userId: user.id || null,
      userName: record.value.userName,
      paperId: record.value.paperId
    });
    if (res.data.code === 200 && res.data.data) {
      certCode.value = res.data.data.certCode;
      certCreateTime.value = res.data.data.createTime;
      certQrUrl.value = await generateBarcode(res.data.data.certCode);
      hasCert.value = true;
    }
  } catch (e) {
    // 查询失败不影响成绩展示
  }
};

const generateCertificate = async () => {
  if (!isPassed.value || generating.value) return;
  generating.value = true;
  try {
    const user = getExamUser();
    const res = await axios.post('/api/exam/cert/generate', {
      userId: user.id || null,
      userName: record.value.userName,
      paperId: record.value.paperId
    });
    if (res.data.code === 200 && res.data.data) {
      certCode.value = res.data.data.certCode;
      certCreateTime.value = res.data.data.createTime;
      certQrUrl.value = await generateBarcode(res.data.data.certCode);
      hasCert.value = true;
      if (res.data.data.reused) {
        ElMessage.info('您已拥有该考试的证书编码，已为您展示');
      } else {
        ElMessage.success('证书编码生成成功');
      }
    } else {
      ElMessage.error(res.data.message || '生成失败');
    }
  } catch (e) {
    ElMessage.error('网络错误');
  } finally {
    generating.value = false;
  }
};

const formatDuration = (seconds) => {
  if (!seconds) return '未知';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}分${s}秒`;
};

const formatDate = (value) => {
  if (!value) return new Date().toLocaleDateString('zh-CN');
  return String(value).replace('T', ' ').substring(0, 10);
};

const downloadCertificate = async () => {
  if (!isPassed.value || downloading.value || !hasCert.value) return;
  downloading.value = true;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1100;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 18;
    ctx.strokeRect(35, 35, canvas.width - 70, canvas.height - 70);
    ctx.strokeStyle = '#ead59b';
    ctx.lineWidth = 3;
    ctx.strokeRect(65, 65, canvas.width - 130, canvas.height - 130);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8f6b22';
    ctx.font = 'bold 72px "Microsoft YaHei", sans-serif';
    ctx.fillText('考 核 通 过 证 书', canvas.width / 2, 230);
    ctx.fillStyle = '#333';
    ctx.font = '36px "Microsoft YaHei", sans-serif';
    ctx.fillText(`证明 ${record.value.userName || ''} 已通过本次考核`, canvas.width / 2, 380);
    ctx.font = 'bold 48px "Microsoft YaHei", sans-serif';
    ctx.fillText(record.value.paperTitle || '', canvas.width / 2, 490);
    ctx.font = '42px "Microsoft YaHei", sans-serif';
    ctx.fillText(`成绩：${record.value.score ?? 0} 分`, canvas.width / 2, 610);
    ctx.font = '34px "Microsoft YaHei", sans-serif';
    ctx.fillText(`通过日期：${formatDate(record.value.endTime || record.value.createTime)}`, canvas.width / 2, 740);
    ctx.textAlign = 'left';
    ctx.font = '34px "Microsoft YaHei", sans-serif';
    ctx.fillText(companyName, 180, 930);
    ctx.textAlign = 'right';
    ctx.fillText(formatDate(record.value.endTime || record.value.createTime), canvas.width - 180, 930);

    // 条形码 + 证书编码
    if (certQrUrl.value) {
      const barW = 380;
      const barH = 76;
      const barX = canvas.width - 35 - barW - 20;
      const barY = 720;
      const img = new Image();
      img.src = certQrUrl.value;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      ctx.drawImage(img, barX, barY, barW, barH);
      ctx.fillStyle = '#333';
      ctx.font = '26px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('证书编码：' + certCode.value, canvas.width - 35 - 20, barY + barH + 34);
    }

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
    if (!blob) throw new Error('证书生成失败');
    const url = URL.createObjectURL(blob);
    if (certificateUrl.value) URL.revokeObjectURL(certificateUrl.value);
    certificateUrl.value = url;
    const link = document.createElement('a');
    link.href = url;
    link.download = `考核证书_${record.value.userName || '考生'}_${record.value.paperTitle || '考试'}.jpg`;
    link.click();
    ElMessage.success('证书已生成并开始下载');
  } catch (e) {
    ElMessage.error('证书生成失败');
  } finally {
    downloading.value = false;
  }
};
</script>

<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.result-page {
  width: 100vw;
  min-height: 100vh;
  background: #f5f7fa;
}

.header {
  background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%);
  padding: calc(5vw);
  padding-top: calc(5vw + env(safe-area-inset-top));
  color: white;
  text-align: center;
}

.header h1 {
  font-size: calc(5.5vw);
  font-weight: bold;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #999;
}

.content {
  padding: calc(4vw);
}

.score-card {
  background: white;
  border-radius: 16px;
  padding: calc(6vw);
  text-align: center;
  margin-bottom: calc(4vw);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.score-num {
  font-size: calc(15vw);
  font-weight: bold;
  color: #0f766e;
  line-height: 1;
}

.score-label {
  font-size: calc(4vw);
  color: #666;
  margin-bottom: 8px;
}

.score-title {
  font-size: calc(4.5vw);
  color: #333;
  font-weight: 600;
  margin-bottom: 6px;
}

.score-info {
  font-size: calc(3.2vw);
  color: #999;
}

.passed {
  color: #10b981;
  font-weight: 600;
}

.failed {
  color: #ef4444;
  font-weight: 600;
}

.btn-cert {
  width: 100%;
  padding: 14px;
  background: #0f766e;
  color: white;
  border: none;
  border-radius: 10px;
  font-size: calc(4.2vw);
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 12px;
}

.btn-cert:disabled {
  opacity: 0.65;
}

.cert-info {
  background: white;
  border: 1px dashed #c89b3c;
  border-radius: 12px;
  padding: calc(4vw);
  text-align: center;
  margin-bottom: 12px;
}

.cert-code {
  font-size: calc(4vw);
  font-weight: bold;
  color: #8f6b22;
  word-break: break-all;
}

.cert-time {
  font-size: calc(3vw);
  color: #666;
  margin: 6px 0 12px;
}

.cert-qr {
  width: 100%;
  height: auto;
  max-height: 140px;
  object-fit: contain;
}

.cert-tip {
  font-size: calc(2.8vw);
  color: #999;
  margin-top: 8px;
}

.btn-certificate {
  width: 100%;
  padding: 14px;
  background: #c89b3c;
  color: white;
  border: none;
  border-radius: 10px;
  font-size: calc(4.2vw);
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 12px;
}

.btn-certificate:disabled {
  opacity: 0.65;
}

.certificate-preview {
  display: block;
  width: 100%;
  margin: 0 auto 16px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);
}

.btn-back {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: calc(4.2vw);
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 20px;
}
</style>
