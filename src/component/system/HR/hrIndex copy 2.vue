<template>
  <div class="mobile-container">
    <div class="header">
      <h2>拉森普达仓面试入口</h2>
    </div>

    <div class="form-card">
      <div class="input-group">
        <label>订单号</label>
        <el-input v-model="commitData.orderNo" placeholder="请输入或扫描订单号" clearable></el-input>
      </div>

      <div class="row">
        <div class="input-group flex-1">
          <label>抽检数</label>
          <el-input v-model.number="commitData.checkNum" type="number" placeholder="0"></el-input>
        </div>
        <div class="input-group flex-1">
          <label>合格数</label>
          <el-input v-model.number="commitData.passNum" type="number" placeholder="0"></el-input>
        </div>
      </div>

      <div class="input-group switch-group">
        <div class="switch-wrapper">
          <span :class="{ 'active-text': !commitData.ispassed }">不合格</span>
          <el-switch v-model="commitData.ispassed" active-color="#13ce66" inactive-color="#ff4949"></el-switch>
          <span :class="{ 'active-text': commitData.ispassed }">合格</span>
        </div>
      </div>

      <div class="input-group" >
        <label>返工数量</label>
        <el-input v-model.number="commitData.returnNum" type="number" placeholder="请输入数量"></el-input>
      </div>

      <div class="input-group" >
        <label>返工原因</label>
        <el-input v-model="commitData.returnReason" type="textarea" rows="2" placeholder="请输入具体原因"></el-input>
      </div>

      <div class="upload-section">
        <label>现场照片 (已拍 {{ fileList.length }} 张)</label>
        <div class="preview-grid">
          <div v-for="(img, index) in previewList" :key="index" class="preview-item">
            <img :src="img" class="preview-img" />
            <div class="delete-btn" @click="removeImage(index)">×</div>
          </div>
          
          <div class="camera-placeholder" @click="triggerCamera">
            <i class="el-icon-camera"></i>
            <span>拍照</span>
          </div>
        </div>
      </div>

      <input 
        type="file" 
        accept="image/*" 
        capture="camera" 
        @change="onCameraReturn" 
        ref="cameraInput"
        style="display: none"
      />

      <div class="footer-actions">
        <el-button type="primary" size="large" block @click="submitAll" :loading="loading" class="submit-btn">
          提交检验结果
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus'; 
const cameraInput = ref(null);
const loading = ref(false);
const commitData = ref({
  orderNo: '',
  checkNum: '',
  passNum: '',
  returnNum: '',
  returnReason: '',
  ispassed: true, 
});

const fileList = ref([]);
const previewList = ref([]);

const triggerCamera = () => {
  cameraInput.value.click();
};

const onCameraReturn = (event) => {
  const file = event.target.files[0];
  if (!file) return;
  fileList.value.push(file);
  previewList.value.push(URL.createObjectURL(file));
  event.target.value = '';
};

const removeImage = (index) => {
  fileList.value.splice(index, 1);
  previewList.value.splice(index, 1);
};

const submitAll = async () => {
  if (!commitData.value.orderNo) {
    return ElMessage.warning('请输入订单号');
  }

  loading.value = true;
  
  // 重要修复：上传文件必须使用 FormData
  const formData = new FormData();
  
  // 1. 塞入文字字段
  Object.keys(commitData.value).forEach(key => {
    formData.append(key, commitData.value[key]);
  });
  
  // 2. 塞入所有照片
  fileList.value.forEach((file) => {
    formData.append('files', file); // 后端对应 List<MultipartFile> files
  });

  try {
    const res = await axios.post('/api/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    ElMessage.success('提交成功');
    // 重置表单
    fileList.value = [];
    previewList.value = [];
  } catch (err) {
    ElMessage.error('提交失败，请检查内网连接');
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
/* 移动端基础容器 */
.mobile-container {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 15px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

.header h2 {
  font-size: 20px;
  color: #303133;
  margin-bottom: 20px;
  text-align: center;
}

/* 卡片样式 */
.form-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

.input-group {
  margin-bottom: 18px;
}

.input-group label {
  display: block;
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
  font-weight: 500;
}

.row {
  display: flex;
  gap: 15px;
}

.flex-1 { flex: 1; }

/* 开关样式优化 */
.switch-group .switch-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f0f2f5;
  padding: 8px 15px;
  border-radius: 8px;
  width: fit-content;
}

.active-text {
  color: #409eff;
  font-weight: bold;
}

/* 预览网格适配移动端（2列布局） */
.preview-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 10px;
}

.preview-item, .camera-placeholder {
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  overflow: hidden;
  position: relative;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.delete-btn {
  position: absolute;
  top: 2px;
  right: 2px;
  background: rgba(255, 73, 73, 0.8);
  color: white;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  text-align: center;
  line-height: 18px;
  font-size: 14px;
}

.camera-placeholder {
  border: 2px dashed #dcdfe6;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #909399;
  background: #fafafa;
}

.camera-placeholder i { font-size: 24px; }
.camera-placeholder span { font-size: 12px; margin-top: 4px; }

/* 底部按钮固定或加宽 */
.footer-actions {
  margin-top: 30px;
}

.submit-btn {
  width: 100%;
  height: 48px;
  font-size: 16px;
  border-radius: 24px;
}
</style>