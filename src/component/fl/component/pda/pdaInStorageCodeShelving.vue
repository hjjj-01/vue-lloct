<template>
  <div class="pda-accessories">
    <div class="header">
      <div class="back-button" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回</span>
      </div>
      <h1 class="title">入库单上架</h1>
      <div class="empty"></div>
    </div>
    
    <div class="form-container">
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="入库单号" prop="inStorageCode">
          <div class="input-with-button">
            <el-input 
              v-model="formData.inStorageCode" 
              placeholder="扫描/输入入库单号" 
              class="in-storage-input"
              @input="resetCheckStatus"
            />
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
        </el-form-item>
        <el-form-item label="辅料编码" prop="flCode">
          <el-input 
            v-model="formData.flCode" 
            placeholder="请输入入库单号并验证后再操作" 
            :disabled="!checkedCode"
            @keyup.enter="CodetoName"
          />
        </el-form-item>
        <div v-if="accessoriesMessage" class="message-info">{{accessoriesMessage}}</div>
        <el-form-item label="库位编码" prop="storageCode">
          <el-input 
            v-model="formData.storageCode" 
            placeholder="请输入入库单号并验证后再操作" 
            :disabled="!checkedCode"
            ref="storageInput"
            @keyup.enter="focusNum"
          />
        </el-form-item>
        
        <el-form-item label="上架数量" prop="storageNumber">
          <el-input 
            v-model="formData.storageNumber" 
            placeholder="请输入入库单号并验证后再操作" 
            type="number" 
            :disabled="!checkedCode"
            ref="numberInput"
          />
        </el-form-item>
      </el-form>
    </div>
    
    <div class="button-container">
      <el-button type="primary" class="submit-button" @click="handleSubmit" :disabled="!checkedCode">上架</el-button>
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
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/js/request.js'
import axios from 'axios'
import getDate from '@/js/getDate.js'

const router = useRouter()
const route = useRoute()
const formRef = ref()
const storageInput = ref()
const numberInput = ref()

const STORAGE_KEY = 'pda_instorage_shelving_last_submit'

// 保存最近一次提交数据到localStorage
const saveLastSubmit = (data) => {
  const lastSubmit = {
    flCode: data.flCode,
    storageCode: data.storageCode,
    storageNumber: data.storageNumber,
    timestamp: Date.now()
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lastSubmit))
}

// 获取最近一次提交数据
const getLastSubmit = () => {
  const data = localStorage.getItem(STORAGE_KEY)
  return data ? JSON.parse(data) : null
}

// 检查是否与上次提交相同
const isSameAsLastSubmit = (data) => {
  const lastSubmit = getLastSubmit()
  if (!lastSubmit) return false
  return (
    lastSubmit.flCode === data.flCode &&
    lastSubmit.storageCode === data.storageCode &&
    lastSubmit.storageNumber === data.storageNumber
  )
}

const checkedCode = ref('')
const checkingCode = ref(false)
const accessoriesMessage = ref('')  
const id = ref('')

const resetCheckStatus = () => {
  checkedCode.value = ''
  id.value = ''
  accessoriesMessage.value = ''
  formData.value.flCode = ''
  formData.value.storageCode = ''
  formData.value.storageNumber = 1
}

const CodetoName = () => {
    request.post('/api/fl/pda/codetoName', {
        flCode: formData.value.flCode,
        materialType: 1
    }).then(res => {
        accessoriesMessage.value = res.data.data
        ElMessage.success('查询辅料编码成功')
        // 自动聚焦到数量输入框
        if (storageInput.value) {
                storageInput.value.focus()
            }
    }).catch(err => {
        accessoriesMessage.value = err.response.data.message || err.message
        ElMessage.error('查询辅料编码失败')
    })
}

const focusNum = () => {
    if (numberInput.value) {
        numberInput.value.focus()
    }
}

const checkInStorageCode = async () => {
  const code = (formData.value.inStorageCode || '').trim()
  if (!code) {
    ElMessage.warning('请输入入库单号')
    checkedCode.value = ''
    id.value = ''
    return false
  }

  if (code === checkedCode.value && id.value) {
    ElMessage.success('入库单已验证')
    return true
  }

  checkingCode.value = true

  try {
    const res = await request.post('/api/fl/getStorageOrderList', { inStorageCode: code })
    const total = res.data?.data?.total || 0
    if (total <= 0) {
      checkedCode.value = ''
      id.value = ''
      ElMessage.warning('未查询到入库单信息，请确认入库单号')
      return false
    }

    const dataList = res.data?.data?.data || []
    if (dataList.length > 0) {
      id.value = dataList[0].id || ''
    }

    checkedCode.value = code
    ElMessage.success('入库单校验成功')
    return true
  } catch (error) {
    checkedCode.value = ''
    id.value = ''
    ElMessage.error(error.response?.data?.message || '入库单校验失败')
    return false
  } finally {
    checkingCode.value = false
  }
}

const formData = ref({
  inStorageCode: '',
  flCode: '',
  storageCode: '',
  storageNumber: 1
})

const rules = {
  inStorageCode: [{ required: true, message: '请输入入库单号', trigger: 'blur' }],
  flCode: [{ required: true, message: '请输入辅料编码', trigger: 'blur' }],
  storageCode: [{ required: true, message: '请输入库位编码', trigger: 'blur' }],
  storageNumber: [{ required: true, message: '请输入上架数量', trigger: 'blur' }]
}

const message = ref('')
const messageType = ref('')
const submitting = ref(false)
const lastSubmitTime = ref(0)

const handleSubmit = async () => {
  const now = Date.now()
  if (now - lastSubmitTime.value < 1000) {
    ElMessage.warning('操作过于频繁，请稍后再试')
    return
  }
  if (submitting.value) {
    ElMessage.warning('正在处理中，请稍候')
    return
  }
  if (!formRef.value) return

  if (!formData.value.inStorageCode) {
    return ElMessage.warning('请输入入库单号')
  }

  if (!checkedCode.value) {
    return ElMessage.warning('请先校验入库单号')
  }
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      // 检查是否与上次提交相同
      if (isSameAsLastSubmit(formData.value)) {
        try {
          await ElMessageBox.confirm(
            '检测到与上次提交的辅料编码、库位编码、数量完全相同，是否确认继续提交？',
            '重复提交提醒',
            {
              confirmButtonText: '确认提交',
              cancelButtonText: '取消',
              type: 'warning'
            }
          )
        } catch {
          // 用户取消
          return
        }
      }
      
      submitting.value = true
      lastSubmitTime.value = Date.now()
      
      formData.value.createTime = getDate()
      formData.value.createOperator = localStorage.getItem("nickname")
      formData.value.id = id.value
      try {
        const response = await request.post('/api/fl/pda/accessoriesShelving', formData.value)
        // 保存本次提交数据
        saveLastSubmit(formData.value)
        
        ElMessage.success('上架成功')
        message.value = '上架成功'
        messageType.value = 'success'
        
        // 清空表单但保留入库单号和验证状态
        formData.value = {
          inStorageCode: checkedCode.value,
          flCode: '',
          storageCode: '',
          storageNumber: 1, 
          createTime: '',
          createOperator:'',
          id: id.value
        }
        accessoriesMessage.value = ''
      } catch (error) {
        ElMessage.error(error.response?.data?.message || '上架失败')
        message.value = error.response?.data?.message || '上架失败'
        messageType.value = 'error'
      } finally {
        submitting.value = false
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

.input-with-button {
  display: flex;
  gap: 10px;
}

.in-storage-input {
  flex: 1;
}

.verify-btn {
  flex-shrink: 0;
}

.verified-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  padding: 4px 12px;
  background-color: #f0f9eb;
  color: #67c23a;
  font-size: 12px;
  border-radius: 4px;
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
