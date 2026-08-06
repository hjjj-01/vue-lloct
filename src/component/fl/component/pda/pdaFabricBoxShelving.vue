<!-- 跺脚架上库位 -->
<template>
  <div class="pda-accessories">
    <div class="header">
      <div class="back-button" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回</span>
      </div>
      <h1 class="title">跺脚架上库位</h1>
      <div class="empty"></div>
    </div>
    
    <div class="form-container">
      
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="跺脚架编码" prop="fabricBoxCode">
          <el-input 
            v-model="formData.fabricBoxCode" 
            placeholder="扫描跺脚架编码" 
          />
        </el-form-item>
        <el-form-item label="库位编码" prop="storageCode">
          <el-input 
            v-model="formData.storageCode" 
            placeholder="扫描/输入库位编码" 
            ref="codeInput"
          />
        </el-form-item>
        <div v-if="fabricMessage" class="message-info">{{fabricMessage}}</div>
        
      </el-form>
    </div>
    
    <div class="button-container">
      <el-button type="primary" class="submit-button" @click="handleSubmit">上架</el-button>
    </div>
    
    <div v-if="message" class="message" :class="messageType">
      {{ message }}
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import request from '@/js/request.js'
import getDate from '@/js/getDate'


const router = useRouter()
const route = useRoute()
const formRef = ref()
const codeInput = ref()

const fabricMessage = ref('')

const formData = ref({
  fabricBoxCode: '',
  storageCode: '',
  createTime: '',
  createOperator:''
})



const rules = {
  fabricBoxCode: [{ required: true, message: '请输入脚架编码', trigger: 'blur' }],
  storageCode: [{ required: true, message: '请输入库位编码', trigger: 'blur' }],
}

const message = ref('')
const messageType = ref('')

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      formData.value.createTime = getDate()
      formData.value.createOperator = localStorage.getItem("nickname")
      try {
        const response = await request.post('/api/fl/pda/fabricBoxShelving', {
          storageCode: formData.value.storageCode,  
          fabricBoxCode: formData.value.fabricBoxCode,
          createTime: formData.value.createTime,
          createOperator: formData.value.createOperator
        })
        ElMessage.success('上架成功')
        message.value = '上架成功'
        messageType.value = 'success'
        
        // 清空表单
        formData.value = {
          fabricBoxCode: '', 
          storageCode: '',
          createTime: '',
          createOperator: ''
        }
        fabricMessage.value = ''
      } catch (error) {
        ElMessage.error(error.response?.data?.message || '上架失败')
        message.value = error.response?.data?.message || '上架失败'
        messageType.value = 'error'
      }
    }
  })
}

const goBack = () => {
  router.back()
}

const goHome = () => {
  router.push('/pda')
}
</script>

<style scoped>
.pda-accessories {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
  box-sizing: border-box;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30px;
}

.back-button {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #409eff;
  font-size: 16px;
}

.back-button:hover {
  text-decoration: underline;
}

.title {
  font-size: 20px;
  font-weight: bold;
  margin: 0;
}

.empty {
  width: 60px;
}

.form-container {
  background-color: #fff;
  padding:  20px 20px 20px 10px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.form-container .el-form-item {
  margin-bottom: 20px;
}

.button-container {
  display: flex;
  gap: 20px;
  justify-content: center;
  margin-bottom: 20px;
}

.submit-button,
.back-home-button {
  width: 150px;
  height: 40px;
  font-size: 16px;
}

.message {
  padding: 10px;
  border-radius: 4px;
  text-align: center;
  font-size: 14px;
  margin-top: 20px;
}
.message-info {
    font-size: 12px;
    color: #409eff;
    background: #ecf5ff;
    padding: 4px 8px;
    margin-bottom: 8px;
    margin-left: 15px;
    border-radius: 4px;
    border: 1px solid #d9ecff;
}

.message.success {
  background-color: #f0f9eb;
  color: #67c23a;
  border: 1px solid #e1f5d4;
}

.message.error {
  background-color: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fbc4c4;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .pda-accessories {
    padding: 10px;
  }
  
  .form-container {
    padding: 15px;
  }
  
  .button-container {
    flex-direction: column;
    align-items: center;
  }
  
  .submit-button,
  .back-home-button {
    width: 200px;
  }
}
</style>
