<template>
  <div class="staff-page">
    <!-- 扫描区域 -->
    <div class="scan-section" v-if="!currentHandover">
      <div class="scan-card">
        <h2>全检作业</h2>
        <p class="scan-tip">请扫描或输入交接单号</p>
        <div class="scan-input-group">
          <el-input
            ref="scanInputRef"
            v-model="handoverNoInput"
            placeholder="扫描/输入交接单号"
            size="large"
            @keyup.enter="scanHandover"
            clearable
          />
          <div class="scan-actions">
            <el-button type="primary" size="large" @click="scanHandover">查询</el-button>
            <el-button type="success" size="large" @click="scannerVisible = true">扫一扫</el-button>
          </div>
        </div>
        <div class="nav-to-register" @click="goToRegister">
          登记页面 →
        </div>
      </div>
    </div>
    <!-- 交接单详情 -->
    <div class="handover-detail" v-else>
      <!-- 头部信息 -->
      <div class="detail-header">
        <div class="back-btn" @click="goBack">
          <span>← 返回</span>
        </div>
        <div class="header-info">
          <div class="handover-title">{{ currentHandover.handover_no }}</div>
          <div class="handover-status">
            <el-tag v-if="currentHandover.status === 0" type="info">待作业</el-tag>
            <el-tag v-else-if="currentHandover.status === 1" type="warning">作业中</el-tag>
            <el-tag v-else-if="currentHandover.status === 2" type="success">已完成</el-tag>
          </div>
        </div>
        <div class="nav-to-btn" @click="goToRegisterWithNo">登记</div>
      </div>

      <!-- 进度条 -->
      <div class="progress-section">
        <div class="progress-text">
          环节进度：{{ stageProgressPercent }}%
        </div>
        <el-progress
          :percentage="stageProgressPercent"
          :stroke-width="12"
          :color="stageStatus.takenAway ? '#67c23a' : '#409eff'"
        />
      </div>

      <!-- 环节状态提示 -->
      <div class="stage-status-bar">
        <div :class="['stage-dot', { done: stageStatus.beforeRepair }]">
          <span class="dot"></span><span>全检前</span>
        </div>
        <div class="stage-line"></div>
        <div :class="['stage-dot', { done: stageStatus.repairCompleted, active: stageStatus.beforeRepair && !stageStatus.repairCompleted }]">
          <span class="dot"></span><span>全检作业</span>
        </div>
        <div class="stage-line"></div>
        <div :class="['stage-dot', { done: stageStatus.afterRepair }]">
          <span class="dot"></span><span>全检后</span>
        </div>
        <div class="stage-line"></div>
        <div :class="['stage-dot', { done: stageStatus.takenAway }]">
          <span class="dot"></span><span>已取走</span>
        </div>
      </div>

      <!-- 未完成全检前登记的拦截提示 -->
      <div class="block-warning" v-if="!stageStatus.beforeRepair">
        <span> 该交接单尚未完成【全检前】库位登记，无法进行全检操作</span>
      </div>

      <!-- 入库单列表 -->
      <div class="items-section">
        <div class="items-header">入库单列表</div>
        <div
          v-for="(item, index) in items"
          :key="item.id"
          :class="['item-card', { completed: item.status === 1 }]"
        >
          <div class="item-index">{{ index + 1 }}</div>
          <div class="item-info">
            <div class="info-row">
              <span class="label">入库单号：</span>
              <span class="value">{{ item.storage_no }}</span>
            </div>
            <div class="info-row">
              <span class="label">件数：</span>
              <span class="value">{{ item.piece_count }}</span>
            </div>
            <div class="info-row" v-if="item.style_no">
              <span class="label">款号：</span>
              <span class="value">{{ item.style_no }}</span>
            </div>
            <div class="info-row" v-if="item.other_info">
              <span class="label">备注：</span>
              <span class="value">{{ item.other_info }}</span>
            </div>
          </div>
          <div class="item-action">
            <template v-if="item.status === 0">
              <el-button
                type="primary"
                size="small"
                @click="confirmCompleteItem(item)"
                :loading="item._loading"
                :disabled="!stageStatus.beforeRepair"
              >
                确认完成
              </el-button>
            </template>
            <template v-else>
              <span class="done-tag">✓ 已完成</span>
              <div class="done-detail">
                <span>{{ item.complete_time }}</span>
                <span>{{ item.complete_operator }}</span>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- 完成全部按钮 -->
      <div class="bottom-action" v-if="stageStatus.repairCompleted && !stageStatus.takenAway">
        <el-button type="success" size="large" class="complete-all-btn" @click="completeAll" :loading="completing">
          完成交接单
        </el-button>
      </div>
    </div>
    <BarcodeScanner v-model="scannerVisible" @scan="onBarcodeScan" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'
import BarcodeScanner from '@/component/common/BarcodeScanner.vue'

const router = useRouter()
const route = useRoute()

const handoverNoInput = ref('')
const scanInputRef = ref(null)
const scannerVisible = ref(false)
const onBarcodeScan = value => { handoverNoInput.value = value; scanHandover() }
const currentHandover = ref(null)
const items = ref([])
const completing = ref(false)
const stageStatus = ref({
  beforeRepair: false,
  repairCompleted: false,
  afterRepair: false,
  takenAway: false
})

const completedCount = computed(() => {
  return items.value.filter(i => i.status === 1).length
})

const progressPercent = computed(() => {
  if (items.value.length === 0) return 0
  return Math.round((completedCount.value / items.value.length) * 100)
})

const stageProgressPercent = computed(() => {
  if (stageStatus.value.takenAway) return 100
  if (stageStatus.value.afterRepair) return 75
  if (stageStatus.value.repairCompleted) return 50
  if (stageStatus.value.beforeRepair) return 25
  return 0
})

const allCompleted = computed(() => {
  // 所有入库单完成 + 已取走
  return stageStatus.value.takenAway
})

const scanHandover = () => {
  const no = handoverNoInput.value.trim()
  if (!no) {
    ElMessage.warning('请输入交接单号')
    return
  }

  axios.post('/api/fullInspectionHandover/staff/scanHandover', {
    handoverNo: no
  }).then(res => {
    if (res.data.code === 200) {
      currentHandover.value = res.data.data
      items.value = (res.data.data.items || []).map(item => ({
        ...item,
        _loading: false
      }))
      // 注入环节状态
      const ss = res.data.data.stageStatus
      if (ss) {
        stageStatus.value = {
          beforeRepair: ss.beforeRepair || false,
          repairCompleted: ss.repairCompleted || false,
          afterRepair: ss.afterRepair || false,
          takenAway: ss.takenAway || false
        }
      }
      handoverNoInput.value = ''
    } else {
      ElMessage.error(res.data.message || '未找到该交接单')
    }
  }).catch(err => {
    ElMessage.error('网络错误')
  })
}

const confirmCompleteItem = (item) => {
  ElMessageBox.confirm(`确认完成入库单 ${item.storage_no}？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'info'
  }).then(() => {
    completeItem(item)
  }).catch(() => {})
}

const completeItem = (item) => {
  item._loading = true
  const operator = localStorage.getItem('nickname') || '未知操作员'
  const time = getDateTime()

  axios.post('/api/fullInspectionHandover/staff/completeItem', {
    itemId: item.id,
    operator: operator,
    time: time
  }).then(res => {
    if (res.data.code === 200) {
      item.status = 1
      item.complete_time = time
      item.complete_operator = operator

      // 更新交接单状态
      const result = res.data.data
      if (result) {
        currentHandover.value.completed_count = result.completedCount
        currentHandover.value.total_count = result.totalCount
        if (result.allCompleted) {
          currentHandover.value.status = 2
        } else if (result.completedCount > 0) {
          currentHandover.value.status = 1
        }
      }

      ElMessage.success('完成')
    } else {
      ElMessage.error(res.data.message || '操作失败')
    }
  }).catch(err => {
    ElMessage.error('网络错误')
  }).finally(() => {
    item._loading = false
  })
}

const completeAll = () => {
  ElMessageBox.confirm('确认完成整个交接单？完成后将无法修改。', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    completing.value = true
    axios.post('/api/fullInspectionHandover/staff/completeHandover', {
      handoverNo: currentHandover.value.handover_no,
      time: getDateTime()
    }).then(res => {
      if (res.data.code === 200) {
        ElMessage.success('交接单已完成')
        currentHandover.value.status = 2
      } else {
        ElMessage.error(res.data.message || '操作失败')
      }
    }).catch(err => {
      ElMessage.error('网络错误')
    }).finally(() => {
      completing.value = false
    })
  }).catch(() => {})
}

const goBack = () => {
  currentHandover.value = null
  items.value = []
  handoverNoInput.value = ''
  nextTick(() => {
    scanInputRef.value?.focus()
  })
}

const goToRegister = () => {
  router.push('/fullInspectionHandover/register')
}

const goToRegisterWithNo = () => {
  const no = currentHandover.value?.handover_no
  router.push({ path: '/fullInspectionHandover/register', query: { handoverNo: no } })
}

const getDateTime = () => {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

onMounted(() => {
  // 如果从登记页跳转过来，自动查询
  const queryNo = route.query.handoverNo
  if (queryNo) {
    handoverNoInput.value = queryNo
    scanHandover()
  }
  nextTick(() => {
    scanInputRef.value?.focus()
  })
})
</script>

<style scoped>
.staff-page {
  min-height: 100vh;
  background-color: #f0f2f5;
  padding-bottom: 80px;
}

/* 扫描区域 */
.scan-section {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 80vh;
  padding: 0 20px;
}

.scan-card {
  background: #fff;
  border-radius: 12px;
  padding: 30px 24px;
  width: 100%;
  max-width: 450px;
  text-align: center;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
}

.scan-card h2 {
  margin: 0 0 8px;
  font-size: 22px;
  color: #303133;
}

.scan-tip {
  color: #909399;
  font-size: 14px;
  margin-bottom: 20px;
}

.scan-input-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.scan-actions {
  display: flex;
  gap: 10px;
  width: 100%;
}

.scan-actions .el-button {
  flex: 1;
}

.scan-icon {
  font-size: 40px;
  margin-top: 20px;
  opacity: 0.5;
}

.nav-to-register {
  margin-top: 20px;
  font-size: 14px;
  color: #409eff;
  text-align: center;
  cursor: pointer;
}

.nav-to-btn {
  font-size: 14px;
  color: #409eff;
  cursor: pointer;
  white-space: nowrap;
  padding: 4px 10px;
  border: 1px solid #409eff;
  border-radius: 4px;
}

/* 详情区域 */
.handover-detail {
  max-width: 600px;
  margin: 0 auto;
  padding: 0;
}

.detail-header {
  background: #fff;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e4e7ed;
  position: sticky;
  top: 0;
  z-index: 10;
}

.back-btn {
  font-size: 15px;
  color: #409eff;
  cursor: pointer;
  margin-right: 12px;
  white-space: nowrap;
}

.header-info {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.handover-title {
  font-size: 17px;
  font-weight: 600;
  color: #303133;
}

.progress-section {
  background: #fff;
  margin: 12px;
  padding: 14px 16px;
  border-radius: 8px;
}

.progress-text {
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
}

/* 入库单列表 */
.items-section {
  padding: 0 12px;
}

.items-header {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 10px;
  padding: 0 4px;
}

.item-card {
  background: #fff;
  border-radius: 8px;
  padding: 14px 16px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  border: 2px solid transparent;
}

.item-card.completed {
  opacity: 0.7;
  background: #f0f9eb;
}

.item-index {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #409eff;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  flex-shrink: 0;
}

.item-card.completed .item-index {
  background: #67c23a;
}

.item-info {
  flex: 1;
}

.info-row {
  display: flex;
  margin-bottom: 4px;
  font-size: 13px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-row .label {
  color: #909399;
  width: 70px;
  flex-shrink: 0;
}

.info-row .value {
  color: #303133;
  font-weight: 500;
}

.item-action {
  flex-shrink: 0;
  margin-left: 10px;
}

.done-tag {
  font-size: 13px;
  color: #67c23a;
  font-weight: 600;
  display: block;
  text-align: right;
}

.done-detail {
  font-size: 11px;
  color: #909399;
  text-align: right;
  margin-top: 2px;
  display: flex;
  flex-direction: column;
}

/* 底部按钮 */
.bottom-action {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid #e4e7ed;
  z-index: 10;
}

.complete-all-btn {
  width: 100%;
  height: 46px;
  font-size: 16px;
}

/* 环节状态条 */
.stage-status-bar {
  background: #fff;
  margin: 0 12px 12px;
  padding: 12px 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stage-dot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: #909399;
}

.stage-dot .dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #dcdfe6;
  display: inline-block;
}

.stage-dot.done {
  color: #67c23a;
}
.stage-dot.done .dot {
  background: #67c23a;
}

.stage-dot.active {
  color: #409eff;
  font-weight: 600;
}
.stage-dot.active .dot {
  background: #409eff;
  box-shadow: 0 0 0 3px rgba(64,158,255,0.2);
}

.stage-line {
  flex: 1;
  height: 2px;
  background: #dcdfe6;
  margin: 0 2px;
  margin-bottom: 16px;
}

/* 拦截警告 */
.block-warning {
  background: #fef0f0;
  border: 1px solid #fde2e2;
  color: #f56c6c;
  margin: 0 12px 12px;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  text-align: center;
}
</style>
