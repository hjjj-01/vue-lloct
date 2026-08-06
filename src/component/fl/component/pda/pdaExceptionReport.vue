<template>
  <div class="pda-container">
    <div class="fixed-header">
      <div class="title-bar">
        <el-button class="back-btn" @click="goBack">返回</el-button>
        <h2>异常提报</h2>
      </div>

      <div class="input-group">
        <el-input
          v-model="formData.inStorageCode"
          placeholder="扫描/输入入库单号"
          clearable
          class="large-input"
          @input="resetCheckStatus"
        ></el-input>
        <el-button 
          type="primary" 
          class="verify-btn" 
          @click="checkInStorageCode"
          :loading="checkingCode"
        >
          验证
        </el-button>
      </div>

      <div v-if="checkedCode" class="verified-tag">
        <i class="el-icon-check"></i>
        <span>入库单已验证</span>
      </div>

      <div class="form-item">
        <el-input 
          v-model="formData.remark" 
          type="textarea"
          :rows="6"
          placeholder="请输入异常原因..."
          :disabled="!checkedCode"
          class="exception-textarea"
        ></el-input>
      </div>

      <div v-if="resMessage" class="result-box" :class="resultStatus">
        <i :class="resultIcon"></i>
        <span>{{ resMessage }}</span>
      </div>

      <div class="button-group">
        <el-button 
          type="primary" 
          size="large" 
          @click="submitForm" 
          :loading="loading" 
          :disabled="!checkedCode"
          class="large-btn"
        >
          提交
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/js/request.js'
import { ElMessage } from 'element-plus'
import getDate from '@/js/getDate'

const router = useRouter()

const loading = ref(false)
const checkingCode = ref(false)
const checkedCode = ref('')

const formData = ref({
  inStorageCode: '',
  remark: ''
})

const resMessage = ref('')
const resultStatus = ref('success')

const resultIcon = computed(() => {
  return resultStatus.value === 'success' ? 'el-icon-success' : 'el-icon-error'
})

const goBack = () => {
  router.back()
}

const resetCheckStatus = () => {
  checkedCode.value = ''
  formData.value.remark = ''
  resMessage.value = ''
}

const checkInStorageCode = async () => {
  const code = (formData.value.inStorageCode || '').trim()
  if (!code) {
    ElMessage.warning('请输入入库单号')
    checkedCode.value = ''
    return false
  }

  if (code === checkedCode.value) {
    ElMessage.success('入库单已验证')
    return true
  }

  checkingCode.value = true

  try {
    const res = await request.post('/api/fl/getStorageOrderList', { inStorageCode: code })
    const total = res.data?.data?.total || 0
    if (total <= 0) {
      checkedCode.value = ''
      ElMessage.warning('未查询到入库单信息，请确认入库单号')
      return false
    }

    checkedCode.value = code
    ElMessage.success('入库单校验成功')
    return true
  } catch (error) {
    checkedCode.value = ''
    ElMessage.error(error.response?.data?.message || '入库单校验失败')
    return false
  } finally {
    checkingCode.value = false
  }
}

const submitForm = async () => {
  if (!formData.value.inStorageCode) {
    return ElMessage.warning('请输入入库单号')
  }

  if (!checkedCode.value) {
    return ElMessage.warning('请先校验入库单号')
  }

  if (!formData.value.remark.trim()) {
    return ElMessage.warning('请输入异常原因')
  }

  loading.value = true

  try {
    const res = await request.post('/api/fl/reportException', {
      inStorageCode: formData.value.inStorageCode,
      reason: formData.value.remark,
      createOperator: localStorage.getItem("nickname") || '',
      createTime: getDate()
    })
    
    resMessage.value = res.data.message || '提交成功'
    resultStatus.value = 'success'
    ElMessage.success('提交成功')
    
    formData.value.remark = ''
    
  } catch (err) {
    console.error('提交失败:', err)
    if (err.code === 'ECONNABORTED') {
      resMessage.value = '提交超时，请检查网络'
    } else if (err.response) {
      resMessage.value = err.response?.data?.message || '服务器错误'
    } else {
      resMessage.value = err.message || '提交失败，请检查网络连接'
    }
    resultStatus.value = 'error'
    ElMessage.error(resMessage.value)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.pda-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #eaedf0;
  padding: 10px;
  box-sizing: border-box;
}

.fixed-header {
  background: #fff;
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.title-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 15px;
  position: relative;
}

.back-btn {
  position: absolute;
  left: 0;
  padding: 8px 16px;
  font-size: 14px;
}

.title-bar h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

:deep(.large-input) {
  width: 100%;
}

:deep(.large-input .el-input__wrapper) {
  height: 45px;
}

:deep(.large-input .el-input__inner) {
  height: 45px;
  font-size: 15px;
  line-height: 45px;
  padding: 0 15px;
}

.input-group {
  margin-bottom: 15px;
  display: flex;
  gap: 10px;
}

.input-group .large-input {
  flex: 1;
}

:deep(.verify-btn) {
  height: 45px;
  padding: 0 20px;
  font-size: 14px;
  font-weight: 600;
}

.verified-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 15px;
  padding: 4px 12px;
  background-color: #f0f9eb;
  color: #67c23a;
  font-size: 12px;
  border-radius: 4px;
}

.form-item {
  margin-bottom: 15px;
}

:deep(.exception-textarea .el-textarea__inner) {
  font-size: 14px;
  padding: 12px 15px;
  border-radius: 8px;
}

.result-box {
  margin-bottom: 15px;
  padding: 12px 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.result-box.success {
  background-color: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.result-box.error {
  background-color: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.button-group {
  display: flex;
  gap: 10px;
}

:deep(.large-btn) {
  flex: 1;
  height: 45px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 6px;
}
</style>