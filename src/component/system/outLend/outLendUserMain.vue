<template>
  <div class="user-main-container">
    <!-- 顶部用户信息栏 -->
    <div class="header-bar">
      <div class="user-info">
        <span class="user-name">{{ userName }}</span>
      </div>
      <el-button type="danger" size="small" @click="handleLogout">退出登录</el-button>
    </div>

    <div class="content-wrapper">
      <!-- 上半部分：领用内容 -->
      <div class="section borrow-section">
        <div class="section-title">领用物品</div>
        <el-form :model="borrowForm" :rules="borrowRules" ref="borrowFormRef" label-width="80px">
          <el-form-item label="物品名称" prop="itemName">
            <el-input v-model="borrowForm.itemName" placeholder="请输入物品名称" />
          </el-form-item>
          <el-form-item label="楼层" prop="floor">
            <el-select v-model="borrowForm.floor" placeholder="请选择楼层" style="width: 100%">
              <el-option label="1楼" value="1" />
              <el-option label="2楼" value="2" />
            </el-select>
          </el-form-item>
          <el-form-item label="数量" prop="quantity">
            <el-input-number v-model="borrowForm.quantity" :min="1" :max="100" style="width: 100%" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleBorrow" style="width: 100%" :loading="loading">确认领用</el-button>
          </el-form-item>
        </el-form>
      </div>

      <!-- 下半部分：领用记录 -->
      <div class="section record-section">
        <div class="section-title">领用记录</div>
        <div class="record-list" v-loading="listLoading">
          <div v-for="(record, index) in recordList" :key="index" class="record-item">
            <div class="record-header">
              <span class="record-item-name">{{ record.itemName }}</span>
              <span class="record-status" :class="{ 'active': record.complete === 1 }">
                {{ record.complete === 1 ? '领用中' : '已归还' }}
              </span>
            </div>
            <div class="record-detail">
              <div class="detail-row">
                <span class="detail-label">楼层：</span>
                <span class="detail-value">{{ record.floor }}楼</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">数量：</span>
                <span class="detail-value">{{ record.quantity }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">领用时间：</span>
                <span class="detail-value">{{ record.createTime }}</span>
              </div>
            </div>
            <el-button 
              v-if="record.complete === 1" 
              type="success" 
              size="small" 
              @click="handleReturn(record, index)"
              class="return-btn"
            >
              归还
            </el-button>
          </div>
          <el-empty v-if="recordList.length === 0 && !listLoading" description="暂无领用记录" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import getDate from '@/js/getDate'
import axios from 'axios'

const router = useRouter();
const userName = ref('');
const loading = ref(false);
const listLoading = ref(false);
const borrowFormRef = ref(null);

const borrowForm = ref({
  itemName: '',
  floor: '',
  quantity: 1
});

const borrowRules = {
  itemName: [{ required: true, message: '请输入物品名称', trigger: 'blur' }],
  floor: [{ required: true, message: '请选择楼层', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'blur' }]
};

const recordList = ref([]);

const handleLogout = () => {
  ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    localStorage.removeItem('lendUserName');
    ElMessage.success('已退出登录');
    router.push('/outLend/login');
  }).catch(() => {});
};

// 获取领用记录列表
const getRecordList = () => {
  listLoading.value = true;
  axios.post('/api/lend/getOutRecordList', {
    userName: userName.value
  }).then(res => {
    recordList.value = res.data.data || [];
    listLoading.value = false;
  }).catch(() => {
    listLoading.value = false;
  });
};

// 领用物品
const handleBorrow = async () => {
  if (!borrowFormRef.value) return;
  
  await borrowFormRef.value.validate((valid) => {
    if (valid) {
      loading.value = true;
      axios.post('/api/lend/outBorrow', {
        userName: userName.value,
        itemName: borrowForm.value.itemName,
        floor: borrowForm.value.floor,
        quantity: borrowForm.value.quantity,
        createTime:getDate(),
      }).then(res => {
        ElMessage.success('领用成功');
        loading.value = false;
        borrowFormRef.value.resetFields();
        getRecordList();
      }).catch(error => {
        loading.value = false;
        ElMessage.error(error.response?.data?.message || '领用失败');
      });
    }
  });
};

// 归还物品
const handleReturn = (record, index) => {
  ElMessageBox.confirm(`确定要归还「${record.itemName}」吗？`, '归还确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'success'
  }).then(() => {
    axios.post('/api/lend/outReturn', {
      id: record.id
    }).then(res => {
      ElMessage.success('归还成功');
      getRecordList();
    }).catch(error => {
      ElMessage.error(error.response?.data?.message || '归还失败');
    });
  }).catch(() => {});
};

onMounted(() => {
  const savedUserName = localStorage.getItem('lendUserName');
  if (savedUserName) {
    userName.value = savedUserName;
    getRecordList();
  } else {
    router.push('/outLend/login');
  }
});
</script>

<style scoped>
.user-main-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #a8e6cf 0%, #88d8b0 100%);
  padding-bottom: 20px;
}

.header-bar {
  background: #fff;
  padding: 15px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-icon {
  font-size: 24px;
}

.user-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.content-wrapper {
  padding: 15px;
}

.section {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 15px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 2px solid #88d8b0;
}

.record-list {
  max-height: 500px;
  overflow-y: auto;
}

.record-item {
  border: 1px solid #e8f5e9;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 12px;
  background: #f1f8f4;
  position: relative;
}

.record-item:last-child {
  margin-bottom: 0;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.record-item-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.record-status {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 12px;
  font-weight: 500;
}

.record-status.active {
  background: #e3f2fd;
  color: #1976d2;
}

.record-status.returned {
  background: #e8f5e9;
  color: #388e3c;
}

.record-detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.detail-row {
  display: flex;
  font-size: 14px;
}

.detail-label {
  color: #999;
  min-width: 70px;
}

.detail-value {
  color: #666;
  flex: 1;
}

.return-btn {
  margin-top: 12px;
  width: 100%;
}

@media screen and (max-width: 480px) {
  .header-bar {
    padding: 12px 15px;
  }
  
  .user-name {
    font-size: 15px;
  }
  
  .section {
    padding: 15px;
  }
  
  .section-title {
    font-size: 16px;
  }
  
  .record-item {
    padding: 12px;
  }
}
</style>
