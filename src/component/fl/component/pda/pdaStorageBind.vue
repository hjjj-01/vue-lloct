<template>
  <div class="pda-container">
    <div class="fixed-header">
      <div class="title-bar">
        <el-button class="back-btn" @click="goBack">返回</el-button>
        <h2>绑定暂存区</h2>
      </div>

      <div class="input-group">
        <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
          <el-form-item label="库位编码" prop="storageCode">
            <el-input 
              ref="storageInput"
              v-model="formData.storageCode" 
              placeholder="扫描/输入库位编码" 
              class="large-input"
            ></el-input>
          </el-form-item>
          
          <div v-if="storageInfo" class="message-info">{{ storageInfo }}</div>

          <el-form-item label="拣货单号" prop="pickingNo">
            <el-input 
              ref="pickingInput"
              v-model="formData.pickingNo" 
              placeholder="扫描/输入拣货单号" 
              class="large-input"
            ></el-input>
          </el-form-item>
        </el-form>
      </div>

      <div class="button-group">
        <el-button type="primary" class="large-btn" @click="handleSubmit">确认绑定</el-button>
      </div>

      <div v-if="errorMsg" class="error-info">{{ errorMsg }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'
import getDate from '@/js/getDate.js'

const router = useRouter()
const formRef = ref(null)
const storageInput = ref(null)
const pickingInput = ref(null)

const formData = ref({
  storageCode: '',
  pickingNo: ''
})

const rules = {
  storageCode: [{ required: true, message: '请输入库位编码', trigger: 'blur' }],
  pickingNo: [{ required: true, message: '请输入拣货单号', trigger: 'blur' }]
}

const storageInfo = ref('')
const errorMsg = ref('')

const goBack = () => {
  router.push('/pda')
}

const handleStorageCode = () => {
  const storageCode = formData.value.storageCode.trim()
  if (!storageCode) {
    ElMessage.warning('请输入库位编码')
    return
  }

  request.post('/api/fl/pda/checkStorageCode', {
    storageCode: storageCode
  }).then(res => {
    storageInfo.value = res.data.data || '库位有效'
    ElMessage.success('库位验证成功')
    nextTick(() => {
      pickingInput.value?.focus()
    })
  }).catch(err => {
    storageInfo.value = err.response?.data?.message || '库位不存在'
    ElMessage.warning(storageInfo.value)
  })
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      errorMsg.value = ''
      const operator = localStorage.getItem('nickname') || '未知用户'

      try {
        const response = await request.post('/api/fl/pda/pickingBindStorage', {
          storageCode: formData.value.storageCode.trim(),
          pickingNo: formData.value.pickingNo.trim(),
          createTime: getDate(),
          createOperator: operator
        })
        
        ElMessage.success('绑定成功')
        
        formData.value = {
          storageCode: '',
          pickingNo: ''
        }
        storageInfo.value = ''
        
        nextTick(() => {
          storageInput.value?.focus()
        })
      } catch (error) {
        errorMsg.value = error.response?.data?.message || '绑定失败'
        ElMessage.error(errorMsg.value)
      }
    }
  })
}

onMounted(() => {
  nextTick(() => {
    storageInput.value?.focus()
  })
})
</script>

<style scoped>
.pda-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 95vw;
  margin: 0 auto;
  padding: 10px;
  box-sizing: border-box;
  background-color: #eaedf0;
  overflow: hidden;
}

.fixed-header {
  flex-shrink: 0;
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

.input-group {
  margin-bottom: 15px;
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

.message-info {
  font-size: 12px;
  color: #409eff;
  background: #ecf5ff;
  padding: 8px 12px;
  margin-bottom: 15px;
  border-radius: 4px;
  border: 1px solid #d9ecff;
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

.error-info {
  font-size: 14px;
  color: #f56c6c;
  background: #fef0f0;
  padding: 10px 15px;
  margin-top: 10px;
  border-radius: 4px;
  border: 1px solid #fde2e2;
  text-align: center;
}

:deep(.el-form-item) {
  margin-bottom: 15px;
}
</style>