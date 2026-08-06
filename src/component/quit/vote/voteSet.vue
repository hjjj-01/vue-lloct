<template>
  <div class="vote-container">
    <div class="background-decor"></div>
    
    <el-card class="vote-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <el-icon class="header-icon"><Trophy /></el-icon>
          <span>年度盛典节目投票</span>
        </div>
      </template>

      <el-form label-position="top" size="large">
        <el-form-item label="请选择您心仪的节目(可往下滑动)">
          <div class="program-list-container">
            <el-radio-group v-model="radioValue" class="custom-radio-group">
              <div 
                v-for="(item, index) in programList" 
                :key="index" 
                class="radio-wrapper"
                :class="{ 'is-active': radioValue === item.programName }"
              >
                <el-radio 
                  :label="item.programName" 
                  size="large" 
                  border
                >
                  <span class="program-text">{{ item.programName }}</span>
                </el-radio>
              </div>
            </el-radio-group>
            
            <el-empty v-if="programList.length === 0" description="暂无节目数据" :image-size="60"></el-empty>
          </div>
        </el-form-item>

        <el-divider border-style="dashed" />

        
        <div class="form-footer">
          <el-button 
            type="primary" 
            class="submit-btn" 
            @click="commitDate" 
            :loading="submitting"
            round
          >
            {{ submitting ? '提交中...' : '投 票' }}
          </el-button>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import { Trophy, User } from '@element-plus/icons-vue'; 

// 状态定义
const radioValue = ref('');
const inputValue = ref(''||localStorage.getItem('redName'));
const programList = ref([]);
const submitting = ref(false); // 提交加载状态

const getDate = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();
    const minute = date.getMinutes();
    const second = date.getSeconds();
    
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

// 获取节目列表
const getProgramList = () => {
  axios.post('http://134.175.18.3:8080/api/Year/pd/getProgramList')
    .then(res => {
      // 假设后端返回的数据结构是 { code: 200, data: [...] }
      if (res.data && Array.isArray(res.data.data)) {
        programList.value = res.data.data;
      } else {
        programList.value = []; // 防止数据格式错误
      }
    })
    .catch(error => {
      console.error('获取列表失败:', error);
      ElMessage.error('无法加载节目列表，请检查网络');
    });
};


const commitDate = () => {
    if(localStorage.getItem('voteName')){
        ElMessage.error("您已经投过票了！");
        return;
    }
    if (!radioValue.value) {
    ElMessage.warning('请先选择一个节目！');
    return;
  }
    axios.post('http://134.175.18.3:8080/api/Year/pd/voteSet', {
        createTime: getDate(),
        programName: radioValue.value
    })
    .then(res => {
        ElMessage.success("投票成功！")
        submitting.value = false;
        localStorage.setItem('voteName', "1");
    })
    .catch(error => {
        ElMessage.error(`投票失败，请稍后重试！`);
    })
}

onMounted(() => {
  getProgramList();
});
</script>

<style scoped>
/* 页面容器：全屏居中，渐变背景 */
.vote-container {
  min-height: 100vh; /* 核心修改：允许高度自动撑开 */
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: flex-start; /* 核心修改：顶部对齐，防止居中切割 */
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  position: relative;
  padding: 10px 15px 60px 15px; /* 核心修改：底部留足空间 */
  box-sizing: border-box;
}

/* 卡片主体 */
.vote-card {
  width: 100%;
  max-width: 500px;
  border-radius: 12px;
  border: none;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1) !important;
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  margin-top: 10px; /* 稍微离顶部一点距离 */
}

/* 卡片头部 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  color: #303133;
  padding: 2px 0;
}

.header-icon {
  color: #e6a23c; 
  margin-right: 8px;
  font-size: 24px;
}

/* 节目列表容器 */
.program-list-container {
  max-height: 50vh; /* 核心修改：使用vh单位，适应不同屏幕 */
  overflow-y: auto;
  padding-right: 5px;
  margin-bottom: 10px;
}

/* 自定义滚动条样式 */
.program-list-container::-webkit-scrollbar {
  width: 6px;
}
.program-list-container::-webkit-scrollbar-thumb {
  background: #e4e7ed;
  border-radius: 3px;
}

.custom-radio-group {
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 12px;
}

.radio-wrapper {
  width: 100%;
  transition: transform 0.2s;
}

/* 移动端去掉 hover 效果，防止点击粘滞 */
@media (min-width: 768px) {
    .radio-wrapper:hover {
      transform: translateX(5px);
    }
}

/* 覆盖 Element Radio 样式，使其占满宽度 */
:deep(.el-radio.is-bordered) {
  width: 100%;
  margin-right: 0;
  border-radius: 8px;
  height: auto;
  padding: 15px;
  background-color: #fff;
  white-space: normal; /* 防止文字过长撑破 */
  display: flex;
  align-items: center;
}

/* 选中状态的高亮效果 */
.radio-wrapper.is-active :deep(.el-radio.is-bordered) {
  border-color: #409eff;
  background-color: #ecf5ff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
}

.program-text {
  font-size: 16px;
  font-weight: 500;
  color: #606266;
  white-space: normal; /* 允许文字换行 */
  line-height: 1.4;
  word-break: break-all;
}

.radio-wrapper.is-active .program-text {
  color: #409eff;
  font-weight: bold;
}

/* 底部按钮区域 */
.form-footer {
  margin-top: 30px;
  text-align: center;
  padding-bottom: 10px;
}

.submit-btn {
  width: 100%;
  height: 48px;
  font-size: 18px;
  letter-spacing: 4px;
  box-shadow: 0 4px 14px rgba(64, 158, 255, 0.4);
  transition: all 0.3s;
}
</style>