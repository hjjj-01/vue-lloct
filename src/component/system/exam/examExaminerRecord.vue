<template>
  <div class="page">
    <header><button @click="router.back()">返回</button><span>实操考核</span><span>{{ record.userName }}</span></header>
    <main>
      <div v-if="practicals.length === 0" class="empty">本场考试没有实操题</div>
      <section v-for="item in practicals" :key="item.id" class="card">
        <h3>{{ item.questionTitle }}</h3>
        <p>满分：{{ item.questionScore }} 分</p>
        <div v-if="photoMap[item.id]?.length" class="photos">
          <div v-for="(url, index) in photoMap[item.id]" :key="`${url}-${index}`" class="photo-item">
            <img :src="url" />
            <button v-if="url.startsWith('data:')" class="remove-photo" @click="removePhoto(item.id, index)">×</button>
          </div>
        </div>
        <div v-if="item.status === 'completed'" class="done">已完成：{{ item.score }} 分</div>
        <template v-else>
          <button class="photo-btn" :disabled="uploadingId === item.id" @click="choosePhoto(item)">
            拍照/选择照片
          </button>
          <input :ref="el => fileInputs[item.id] = el" type="file" accept="image/*" capture="environment" hidden @change="uploadPhoto($event, item)" />
          <div class="photo-count">已上传 {{ photoMap[item.id]?.length || 0 }} 张照片</div>
          <div class="score-row">
            <input v-model.number="scoreMap[item.id]" type="number" min="0" :max="item.questionScore" :placeholder="`评分（0-${item.questionScore}）`" />
            <button @click="complete(item)">确认完成</button>
          </div>
        </template>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import axios from 'axios';
import { uploadFileToCOS } from '@/utils/cos';

const route = useRoute();
const router = useRouter();
const record = ref({});
const practicals = ref([]);
const fileInputs = {};
const photoMap = reactive({});
const fileMap = reactive({});
const scoreMap = reactive({});
const uploadingId = ref(null);
const examiner = JSON.parse(localStorage.getItem('examinerUser') || '{}');

onMounted(async () => {
  if (!examiner.id) return router.replace('/exam/examiner/login');
  await load();
});

const load = async () => {
  const detail = await axios.post('/api/exam/record/detail', { id: Number(route.params.recordId) });
  if (detail.data.code === 200) record.value = detail.data.data.record || {};
  const res = await axios.post('/api/exam/examiner/practical/detail', { recordId: Number(route.params.recordId) });
  if (res.data.code === 200) {
    practicals.value = res.data.data || [];
    practicals.value.forEach(item => {
      scoreMap[item.id] = item.score || 0;
      photoMap[item.id] = item.photos ? item.photos.split(';').filter(Boolean) : [];
      fileMap[item.id] = [];
    });
  }
};

const choosePhoto = (item) => fileInputs[item.id]?.click();

const uploadPhoto = async (event, item) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const preview = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    (photoMap[item.id] ||= []).push(preview);
    (fileMap[item.id] ||= []).push(file);
    ElMessage.success('照片已暂存，可继续删除或重拍');
  } catch (e) {
    ElMessage.error('照片读取失败');
  }
  event.target.value = '';
};

const removePhoto = (itemId, index) => {
  const photos = photoMap[itemId] || [];
  if (!photos[index]?.startsWith('data:')) return;
  const localIndex = photos.slice(0, index).filter(url => url.startsWith('data:')).length;
  photos.splice(index, 1);
  (fileMap[itemId] || []).splice(localIndex, 1);
};

const complete = async (item) => {
  const score = Number(scoreMap[item.id]);
  if (!Number.isFinite(score) || score < 0 || score > item.questionScore) {
    ElMessage.warning('请输入有效分数');
    return;
  }
  uploadingId.value = item.id;
  try {
    const localFiles = fileMap[item.id] || [];
    const uploadedUrls = await Promise.all(localFiles.map(file => uploadFileToCOS(
      file,
      'photo-1331824112',
      'ap-guangzhou',
      {
        folder: 'exam-practical',
        projectCode: String(record.value.id || 'record'),
        useDateFolder: true
      }
    )));
    const oldUrls = (photoMap[item.id] || []).filter(url => !url.startsWith('data:'));
    const res = await axios.post('/api/exam/examiner/practical/complete', {
      practicalId: item.id,
      examinerId: examiner.id,
      score,
      photos: [...oldUrls, ...uploadedUrls].join(';')
    });
    if (res.data.code === 200) {
      ElMessage.success('照片已上传，实操题已完成');
      await load();
    } else {
      ElMessage.error(res.data.message || '操作失败');
    }
  } catch (e) {
    ElMessage.error('照片上传失败，实操题暂未完成');
  } finally {
    uploadingId.value = null;
  }
};
</script>

<style scoped>
* { box-sizing: border-box; }
.page { width: 100vw; min-height: 100vh; background: #f5f7fa; }
header { min-height: 64px; padding: calc(4vw) calc(5vw); padding-top: calc(4vw + env(safe-area-inset-top)); background: linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%); color: white; display: flex; justify-content: space-between; align-items: center; }
header button { color: white; background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.7); border-radius: 6px; padding: 6px 12px; }
main { width: 100%; min-height: calc(100vh - 64px); padding: calc(4vw) calc(5vw) calc(8vw); }.card { background: white; border-radius: 10px; padding: calc(4vw); margin-bottom: calc(3vw); }
.photos { display: flex; gap: 8px; overflow-x: auto; }.photo-item { position: relative; flex: 0 0 auto; }.photos img { width: 90px; height: 90px; object-fit: cover; border-radius: 6px; }
.remove-photo { position: absolute; top: -6px; right: -6px; width: 24px; height: 24px; border: 0; border-radius: 50%; background: #ef4444; color: white; font-size: 18px; line-height: 20px; }
.photo-btn, .score-row button { background: #0f766e; color: white; border: 0; border-radius: 6px; padding: 10px 14px; }
.photo-count { color: #909399; margin: 10px 0; font-size: 13px; }.score-row { display: flex; gap: 8px; }
.score-row input { flex: 1; border: 1px solid #dcdfe6; border-radius: 6px; padding: 10px; }.done { color: #10b981; font-weight: 600; }.empty { text-align: center; color: #999; padding: 30px; }
</style>
