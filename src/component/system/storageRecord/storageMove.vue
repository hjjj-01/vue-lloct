<template>
  <div class="mobile-container">
    <div class="header">
      <h1 class="title">移库登记</h1>
      <div class="header-right">
        <el-button type="text" class="jump-btn" @click="goToStorageSet">去登记</el-button>
        <el-button type="text" class="jump-btn" @click="goToStorageQuery">去查询</el-button>
        <span class="user-name">{{ storageRecordName }}</span>
      </div>
    </div>

    <div class="form-card">
      <div class="input-group">
        <label>来源单号</label>
        <div class="search-input-row">
          <el-input
            v-model="queryOrderNo"
            placeholder="请输入或扫描来源单号"
            clearable
            @keyup.enter="fetchStorageList"
          ></el-input>
          <el-button
            type="primary"
            class="search-btn"
            @click="fetchStorageList"
            :loading="queryLoading"
          >
            查询
          </el-button>
        </div>
        <p class="input-tip">输入完来源单号后点击查询，获取已登记的库位列表</p>
      </div>
    </div>

    <div v-if="recordList.length > 0" class="section-container">
      <div class="section-title">已登记库位 (请选择一项)</div>
      
      <div class="record-list">
        <div 
          v-for="item in recordList" 
          :key="item.id" 
          class="record-item"
          :class="{ 'is-selected': selectedRecord?.id === item.id }"
          @click="selectRecord(item)"
        >
          <div class="record-radio">
            <span class="radio-core"></span>
          </div>
          <div class="record-info">
            <div class="info-row">
              <span class="info-label">来源单号:</span>
              <span class="info-val highlight">{{ item.orderNo }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">当前库位:</span>
              <span class="info-val highlight">{{ item.storage }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">环节/登记人:</span>
              <span class="info-val">{{ item.link }} / {{ item.person || '未知' }}</span>
            </div>
            <div class="info-row grid-2">
              <div><span class="info-label">在库板数:</span> <span class="info-val">{{ item.palletCount || 0 }} </span></div>
              <div><span class="info-label">在库箱数:</span> <span class="info-val">{{ item.boxCount || 0 }} </span></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="hasSearched" class="empty-card">
      <i class="el-icon-warning-outline"></i>
      <p>该单号下暂无登记的库位数据</p>
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="移库操作"
      width="90%"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      :append-to-body="true"
      @close="handleDialogClose"
    >
      <div v-if="selectedRecord" class="move-form-card">
        <div class="section-sub-title">
          <i class="el-icon-rank"></i> 移出库位：{{ selectedRecord.storage }}
        </div>

        <div class="input-group">
          <label>目标库位</label>
          <el-input
            v-model="moveForm.targetStorage"
            placeholder="请输入或扫描目标库位编码"
            clearable
          ></el-input>
        </div>

        <div class="input-row-group">
          <div class="input-group flex-1">
            <label>移动板数</label>
            <el-input-number
              v-model="moveForm.palletCount"
              :min="0"
              :max="selectedRecord.palletCount || 0"
              :precision="0"
              placeholder="板数"
              controls-position="right"
              class="w-full"
            ></el-input-number>
            <p class="max-tip">最大: {{ selectedRecord.palletCount || 0 }}</p>
          </div>
          <div class="input-group flex-1">
            <label>移动箱数</label>
            <el-input-number
              v-model="moveForm.boxCount"
              :min="0"
              :max="selectedRecord.boxCount || 0"
              :precision="0"
              placeholder="箱数"
              controls-position="right"
              class="w-full"
              :disabled="selectedRecord.palletCount === 1"
            ></el-input-number>
            <p class="max-tip">最大: {{ selectedRecord.boxCount || 0 }} <span v-if="selectedRecord.palletCount === 1">（最大板数为1时箱数必须为最大值）</span></p>
          </div>
        </div>

        <div v-if="resMessage" class="result-card" :class="resultStatus">
          <div class="result-header">
            <i :class="resultIcon"></i>
            <span>{{ resultTitle }}</span>
          </div>
          <div class="result-content">{{ resMessage }}</div>
        </div>
      </div>

      <template #footer>
        <el-button type="primary" size="large" block @click="submitMove" :loading="submitLoading" class="submit-btn">
          确认移库提交
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import getDate from '@/js/getDate.js'

const router = useRouter()

const storageRecordName = ref('')
const queryOrderNo = ref('')
const queryLoading = ref(false)
const submitLoading = ref(false)
const hasSearched = ref(false)
const dialogVisible = ref(false)

// 存储列表数据
const recordList = ref([])
// 被选中的源记录
const selectedRecord = ref(null)

// 移库目标表单
const moveForm = ref({
  targetStorage: '',
  palletCount: undefined,
  boxCount: undefined
})

const resMessage = ref('')
const resultStatus = ref('success')

const resultIcon = computed(() => {
  return resultStatus.value === 'success' ? 'el-icon-success' : 'el-icon-error'
})

const resultTitle = computed(() => {
  return resultStatus.value === 'success' ? '移库成功' : '移库失败'
})

onMounted(() => {
  // 复用之前登记页面的登录人缓存
  storageRecordName.value = localStorage.getItem('storageRecord_name') || '系统用户'
})

const goToStorageSet = () => {
  router.replace('/storageSet')
}

const goToStorageQuery = () => {
  router.replace('/storagePhoneQuery')
}

// 根据订单号查询已登记的所有库位
const fetchStorageList = async () => {
  const orderNo = queryOrderNo.value.trim()
  if (!orderNo) {
    return ElMessage.warning('请输入来源单号')
  }

  queryLoading.value = true
  selectedRecord.value = null
  resMessage.value = ''
  
  try {
    const res = await axios.post('/api/storageRecord/storageRecordList', {
      orderNo: orderNo,
      pageNum: 1,
      pageSize: 50 // 支持一次性渲染较多库位
    })
    
    // 兼容可能存在的后端嵌套结构数据
    const list = res.data?.data?.list || res.data?.data || []
    recordList.value = list
    hasSearched.value = true
    
    if (list.length > 0) {
      ElMessage.success(`成功载入 ${list.length} 个登记库位`)
    } else {
      ElMessage.warning('未查询到相关库位登记记录')
    }
  } catch (error) {
    recordList.value = []
    hasSearched.value = true
    ElMessage.error(error.response?.data?.message || '库位记录查询失败')
  } finally {
    queryLoading.value = false
  }
}

// 选择一条记录
const selectRecord = (item) => {
  selectedRecord.value = item
  moveForm.value.palletCount = item.palletCount || 0
  moveForm.value.boxCount = item.boxCount || 0
  moveForm.value.targetStorage = ''
  resMessage.value = ''
  dialogVisible.value = true
}

const handleDialogClose = () => {
  dialogVisible.value = false
  resMessage.value = ''
}

// 监听选中记录变化，当最大板数为1时自动设置箱数为最大值
watch(() => selectedRecord.value, (newVal) => {
  if (newVal && newVal.palletCount === 1) {
    moveForm.value.boxCount = newVal.boxCount || 0
  }
})

// 提交移库
const submitMove = async () => {
  if (!selectedRecord.value) {
    return ElMessage.warning('请选择需要移出的库位记录')
  }
  if (!moveForm.value.targetStorage.trim()) {
    return ElMessage.warning('请输入目标库位编码')
  }
  if (moveForm.value.targetStorage.trim() === selectedRecord.value.storage) {
    return ElMessage.warning('目标库位不能与原库位相同')
  }
  if ((moveForm.value.palletCount || 0) === 0 && (moveForm.value.boxCount || 0) === 0) {
    return ElMessage.warning('移动的板数或箱数至少一项需大于0')
  }
  if (selectedRecord.value.palletCount === 1 && moveForm.value.boxCount !== (selectedRecord.value.boxCount || 0)) {
    return ElMessage.warning('最大板数为1时，箱数必须为最大值')
  }

  submitLoading.value = true

  try {
    // 假设移库操作提交到 /api/storageRecord/storageMoveSave (可根据实际后端接口调整)
    const res = await axios.post('/api/storageRecord/storageMoveSave', {
      storageRecordId: selectedRecord.value.storageRecordId, // 原记录ID
      orderNo: selectedRecord.value.orderNo,   // 关联单号（使用记录的真实单号）
      storage: selectedRecord.value.storage, // 原库位
      targetStorage: moveForm.value.targetStorage.trim(), // 目标库位
      palletCount: moveForm.value.palletCount || 0,
      boxCount: moveForm.value.boxCount || 0,
      person: localStorage.getItem('storageRecord_name') || '',
      updateTime: getDate(),
      link: selectedRecord.value.link || ''
    })

    if (res.data?.code === 200) {
        resMessage.value = res.data?.message || '移库操作登记成功'
        resultStatus.value = 'success'
        ElMessage.success(resMessage.value)
        
        setTimeout(() => {
          dialogVisible.value = false
          fetchStorageList() 
        }, 1500)
      } else {
      resMessage.value = res.data?.message || '移库操作失败'
      resultStatus.value = 'error'
      ElMessage.error(resMessage.value)
    }
  } catch (err) {
    console.error('移库失败:', err)
    resMessage.value = err.response?.data?.msg || err.response?.data?.message || err.message || '移库网络异常'
    resultStatus.value = 'error'
    ElMessage.error(resMessage.value)
  } finally {
    submitLoading.value = false
  }
}
</script>

<style scoped>
.mobile-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #e8f4ff 0%, #d6e9ff 100%);
  padding: 15px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  box-sizing: border-box;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 0;
}

.header .title {
  font-size: 18px;
  font-weight: 600;
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.jump-btn {
  padding: 0 !important;
  font-size: 14px;
  color: #409eff;
  font-weight: 500;
}

.jump-btn:hover {
  color: #2d7bff;
}

.user-name {
  font-size: 14px;
  color: #5a8ab5;
  background: rgba(255, 255, 255, 0.6);
  padding: 4px 10px;
  border-radius: 12px;
}

.form-card {
  background: linear-gradient(135deg, #ffffff 0%, #fafcff 100%);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.15);
  border: 1px solid rgba(64, 158, 255, 0.1);
  margin-bottom: 15px;
}

.move-form-card {
  padding: 10px 0;
}

.input-group {
  margin-bottom: 15px;
}

.input-group label {
  display: block;
  font-size: 14px;
  color: #5a8ab5;
  margin-bottom: 8px;
  font-weight: 500;
}

.input-tip {
  font-size: 12px;
  color: #8ba8c8;
  margin: 6px 0 0 0;
}

.max-tip {
  font-size: 11px;
  color: #909399;
  margin: 4px 0 0 4px;
}

.search-input-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.search-input-row .el-input {
  flex: 1;
  min-width: 0;
}

.search-btn {
  flex: 0 0 78px;
  height: 40px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
}

/* 列表渲染相关设计 */
.section-container {
  margin-top: 10px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #4a6b8a;
  margin: 15px 0 10px 5px;
}

.section-sub-title {
  font-size: 15px;
  font-weight: 600;
  color: #2d7bff;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.record-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 280px;
  overflow-y: auto;
  padding: 2px;
}

.record-item {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 12px 15px;
  border-radius: 12px;
  border: 1px solid rgba(64, 158, 255, 0.1);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.05);
  transition: all 0.2s ease;
}

.record-item:active {
  transform: scale(0.99);
}

.record-item.is-selected {
  border-color: #409eff;
  background: #f0f7ff;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
}

.record-radio {
  width: 18px;
  height: 18px;
  border: 2px solid #dcdfe6;
  border-radius: 50%;
  margin-right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.record-item.is-selected .record-radio {
  border-color: #409eff;
}

.radio-core {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: transparent;
  transition: background 0.2s ease;
}

.record-item.is-selected .radio-core {
  background: #409eff;
}

.record-info {
  flex: 1;
}

.info-row {
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-row.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed #f0f2f5;
  color: #909399;
}

.info-label {
  color: #8ba8c8;
  margin-right: 6px;
}

.info-val.highlight {
  font-weight: bold;
  color: #2d5a8a;
  font-size: 15px;
}

/* 并排输入框 */
.input-row-group {
  display: flex;
  gap: 15px;
  width: 100%;
}

.flex-1 {
  flex: 1;
}

.w-full {
  width: 100% !important;
}

.w-full :deep(.el-input__wrapper) {
  width: 100%;
  box-sizing: border-box;
}

/* 按钮及全局 */
.submit-btn {
  width: 100%;
  height: 46px;
  font-size: 15px;
  font-weight: 600;
  border-radius: 23px;
  background: linear-gradient(135deg, #409eff 0%, #2d7bff 100%);
  border: none;
  color: #fff;
}

.empty-card {
  background: rgba(255, 255, 255, 0.6);
  border-radius: 16px;
  padding: 40px 20px;
  text-align: center;
  color: #8ba8c8;
  border: 1px dashed rgba(64, 158, 255, 0.2);
}

.empty-card i {
  font-size: 32px;
  margin-bottom: 10px;
}

.empty-card p {
  margin: 0;
  font-size: 14px;
}

/* 结果框 */
.result-card {
  margin-top: 15px;
  padding: 12px;
  border-radius: 10px;
}

.result-card.success {
  background: linear-gradient(135deg, #e8f4ff, #d6e9ff);
  border: 1px solid rgba(64, 158, 255, 0.3);
}

.result-card.error {
  background: linear-gradient(135deg, #fff5f5, #ffe6e6);
  border: 1px solid rgba(255, 116, 116, 0.3);
}

.result-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  margin-bottom: 6px;
}

.result-card.success .result-header { color: #2d7bff; }
.result-card.error .result-header { color: #ff6b6b; }

.result-content {
  font-size: 13px;
  color: #5a8ab5;
}
</style>