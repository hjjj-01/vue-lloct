<template>
  <div class="feishu-test">
    <el-card class="test-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">飞书接口测试</span>
        </div>
      </template>

      <div class="form-container">
        <el-form :model="formData" label-width="100px">
          <el-form-item label="baseList">
            <el-input
              v-model="formData.baseList"
              type="textarea"
              :rows="3"
              placeholder="请输入baseList，多个值用逗号分隔，如：a,b,c"
            />
          </el-form-item>
          <el-form-item label="realList">
            <el-input
              v-model="formData.realList"
              type="textarea"
              :rows="3"
              placeholder="请输入realList，多个值用逗号分隔，如：x,y,z"
            />
          </el-form-item>
        </el-form>

        <div class="button-group">
          <el-button type="primary" :loading="getLoading" @click="testGet">测试 GET 请求</el-button>
          <el-button type="success" :loading="postLoading" @click="testPost">测试 POST 请求</el-button>
          <el-button type="info" @click="resetForm">重置</el-button>
        </div>
      </div>

      <div class="result-container" v-if="resultVisible">
        <el-card class="result-card" shadow="never">
          <template #header>
            <div class="result-header">
              <span>{{ resultTitle }}</span>
              <el-tag :type="resultSuccess ? 'success' : 'danger'">
                {{ resultSuccess ? '成功' : '失败' }}
              </el-tag>
            </div>
          </template>
          <pre class="result-content">{{ resultText }}</pre>
        </el-card>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import request from '@/js/request.js';

const formData = ref({
  baseList: '',
  realList: ''
});

const getLoading = ref(false);
const postLoading = ref(false);
const resultVisible = ref(false);
const resultTitle = ref('');
const resultSuccess = ref(false);
const resultText = ref('');

const parseList = (str) => {
  if (!str.trim()) {
    return [];
  }
  return str.split(/[,，]/).map(item => item.trim()).filter(Boolean);
};

const testGet = () => {
  const baseList = parseList(formData.value.baseList);
  const realList = parseList(formData.value.realList);
  
  if (baseList.length === 0 && realList.length === 0) {
    ElMessage.warning('请至少输入一个列表值');
    return;
  }

  getLoading.value = true;
  
  const params = new URLSearchParams();
  baseList.forEach(item => params.append('baseList', item));
  realList.forEach(item => params.append('realList', item));

  request.get('/api/feishu/change', {
    params: params
  })
  .then(res => {
    resultTitle.value = 'GET 请求结果';
    resultSuccess.value = true;
    resultText.value = JSON.stringify(res, null, 2);
    resultVisible.value = true;
    ElMessage.success('GET 请求成功');
  })
  .catch(err => {
    resultTitle.value = 'GET 请求结果';
    resultSuccess.value = false;
    resultText.value = err.message || '请求失败';
    resultVisible.value = true;
    ElMessage.error('GET 请求失败');
  })
  .finally(() => {
    getLoading.value = false;
  });
};

const testPost = () => {
  const baseList = parseList(formData.value.baseList);
  const realList = parseList(formData.value.realList);
  
  if (baseList.length === 0 && realList.length === 0) {
    ElMessage.warning('请至少输入一个列表值');
    return;
  }

  postLoading.value = true;

  request.post('/api/feishu/change', {
    baseList: baseList,
    realList: realList
  })
  .then(res => {
    resultTitle.value = 'POST 请求结果';
    resultSuccess.value = true;
    resultText.value = JSON.stringify(res, null, 2);
    resultVisible.value = true;
    ElMessage.success('POST 请求成功');
  })
  .catch(err => {
    resultTitle.value = 'POST 请求结果';
    resultSuccess.value = false;
    resultText.value = err.message || '请求失败';
    resultVisible.value = true;
    ElMessage.error('POST 请求失败');
  })
  .finally(() => {
    postLoading.value = false;
  });
};

const resetForm = () => {
  formData.value.baseList = '';
  formData.value.realList = '';
  resultVisible.value = false;
};
</script>

<style scoped>
.feishu-test {
  padding: 20px;
}

.test-card {
  border-radius: 8px;
  border: none;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  position: relative;
  padding-left: 12px;
}

.header-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 16px;
  background-color: #409eff;
  border-radius: 2px;
}

.form-container {
  padding: 20px 0;
}

.button-group {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.result-container {
  margin-top: 24px;
}

.result-card {
  border-radius: 8px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.result-content {
  background-color: #f5f7fa;
  padding: 16px;
  border-radius: 4px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 14px;
  line-height: 1.6;
  max-height: 400px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>