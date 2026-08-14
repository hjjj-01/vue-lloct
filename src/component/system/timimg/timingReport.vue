<template>
  <div class="phone-page">
    <el-card>
      <template #header>计时项目汇报</template>

      <el-form :model="form" label-position="top">
        <el-form-item label="二级项目">
          <div class="project-search-row">
            <el-select
              v-model="projectSearchMode"
              class="project-search-mode"
              aria-label="项目查询方式"
              @change="onSearchModeChange"
            >
              <el-option label="按名称" value="name" />
              <el-option label="按岗位" value="position" />
            </el-select>

            <el-select
              v-model="form.projectId"
              class="project-select"
              filterable
              remote
              clearable
              :placeholder="projectSearchMode === 'position' ? '搜索岗位并选择项目' : '搜索项目名称并选择项目'"
              :remote-method="searchProject"
              @change="onProjectChange"
            >
              <el-option
                v-for="project in secondProjects"
                :key="project.id"
                :label="`${parentNames[project.parentId] || ''} / ${project.name}`"
                :value="project.id"
              />
            </el-select>
          </div>
        </el-form-item>

        <el-form-item label="日期">
          <el-date-picker
            v-model="reportDate"
            type="date"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            placeholder="请选择日期"
            :disabled-date="disabledReportDate"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="时间段">
          <div class="range-row">
            <div class="time-line">
              <span>开始</span>
              <el-select v-model="startHour" class="time-select">
                <el-option v-for="hour in hours" :key="hour" :label="hour" :value="hour" />
              </el-select>
              <b>:</b>
              <el-input
                v-model="startMinute"
                class="minute-input"
                maxlength="2"
                inputmode="numeric"
                placeholder="分"
                @input="startMinute = minuteInput(startMinute)"
              />
            </div>

            <div class="time-line">
              <span>结束</span>
              <el-select v-model="endHour" class="time-select">
                <el-option v-for="hour in hours" :key="hour" :label="hour" :value="hour" />
              </el-select>
              <b>:</b>
              <el-input
                v-model="endMinute"
                class="minute-input"
                maxlength="2"
                inputmode="numeric"
                placeholder="分"
                @input="endMinute = minuteInput(endMinute)"
              />
            </div>
          </div>
        </el-form-item>

        <el-form-item label="件数" required>
          <el-input v-model="form.pieceCount" placeholder="例如：20件、3箱、5包" />
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" maxlength="500" show-word-limit />
        </el-form-item>

        <el-form-item label="登记人">
          <el-input v-model="form.employee" placeholder="请输入姓名" />
        </el-form-item>

        <el-button type="primary" :loading="loading" class="submit-button" @click="submit">
          提交汇报
        </el-button>

        <div class="history-actions">
          <el-button
            type="default"
            :loading="historyLoading && historyDate === todayText"
            @click="loadHistory(todayText)"
          >
            今天
          </el-button>
          <el-button
            type="default"
            :loading="historyLoading && historyDate === yesterdayText"
            @click="loadHistory(yesterdayText)"
          >
            昨天
          </el-button>
        </div>

        <el-table
          v-if="historyRows.length"
          :data="historyRows"
          border
          stripe
          size="small"
          class="history-table"
        >
          <el-table-column prop="employee" label="员工" width="70" />
          <el-table-column prop="secondName" label="二级分类" min-width="130" />
          <el-table-column prop="pieceCount" label="件数" width="60" />
          <el-table-column prop="hours" label="工时" width="60" />
          <el-table-column prop="startTime" label="开始时间" width="120" />
          <el-table-column prop="endTime" label="结束时间" width="120" />
          <el-table-column label="操作" width="60" fixed="right">
            <template #default="scope">
              <el-button
                type="danger"
                link
                :loading="voidLoadingId === scope.row.id"
                :disabled="!scope.row.id"
                @click="voidHistoryReport(scope.row)"
              >
                作废
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { timingApi } from './timingApi'

const pad = value => String(value).padStart(2, '0')
const now = new Date()
const todayText = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

const reportDate = ref(todayText)
const yesterdayText = (() => {
  const date = new Date(now)
  date.setDate(date.getDate() - 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
})()
const disabledReportDate = date => {
  const value = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return value !== todayText && value !== yesterdayText
}
const hours = Array.from({ length: 24 }, (_, index) => pad(index))
const startHour = ref('00')
const startMinute = ref('00')
const endHour = ref('00')
const endMinute = ref('30')
const allProjects = ref([])
const loading = ref(false)
const historyLoading = ref(false)
const voidLoadingId = ref(null)
const historyDate = ref('')
const historyRows = ref([])
const projectSearchMode = ref('name')
const form = ref({
  projectId: null,
  employee: localStorage.getItem('timingEmployee') || '',
  pieceCount: '',
  remark: '',
  keyword: ''
})

const parentNames = computed(() => Object.fromEntries(
  allProjects.value.filter(project => project.level === 1).map(project => [project.id, project.name])
))
const secondProjects = computed(() => allProjects.value.filter(project => (
  project.level === 2 && matchesProjectSearch(project, form.value.keyword)
)))

const matchesProjectSearch = (project, keyword) => {
  const query = String(keyword || '').trim().toLowerCase()
  if (!query) return true

  if (projectSearchMode.value === 'position') {
    // positions may contain either Chinese or English semicolons. Searching the
    // complete value also supports a partial岗位 query (e.g. “打包”).
    return String(project.positions || '').toLowerCase().includes(query)
  }
  return String(project.name || '').toLowerCase().includes(query)
}

const searchProject = keyword => {
  form.value.keyword = keyword || ''
}

const onSearchModeChange = () => {
  form.value.keyword = ''
  form.value.projectId = null
}
const pieceProjects = new Set([
  '卸货', '扫描入库', '上架', '拣货', '质检', '压包', '裁边', '打包',
  '测量', '抽样拿货', 'C单', '整理袋子', '库内全检', '预包质检', '预压质检',
  '封空箱', '封顶箱'
])

const onProjectChange = projectId => {
  const project = allProjects.value.find(item => item.id === projectId)
  if (!project) return
  ElMessage.info(pieceProjects.has(project.name) ? '这是计件选项，件数填0' : '计时选项，件数必填')
}

const minuteInput = value => {
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, 2)
  if (!digits) return ''
  return String(Math.min(Number(digits), 59)).padStart(digits.length === 2 ? 2 : 1, '0')
}
const timeValue = (hour, minute) => `${reportDate.value} ${hour.value}:${pad(Number(minute.value))}:00`
const formatHistoryTime = value => String(value || '').replace('T', ' ').slice(0, 16)
const formatHistoryHours = value => {
  const hours = Number(value || 0)
  if (!Number.isFinite(hours)) return '0H'
  return `${hours.toFixed(2).replace(/\.?(0+)$/, '')}H`
}

const historyProjectName = report => {
  const name = report.secondName
    ?? report.second_name
    ?? report.secondProjectName
    ?? report.second_project_name
    ?? report.projectName
    ?? report.project_name
  if (name) return name

  const project = allProjects.value.find(item => Number(item.id) === Number(report.projectId))
  return project?.name || ''
}

const loadHistory = async targetDate => {
  const employee = String(form.value.employee || '').trim()
  if (!employee) {
    ElMessage.warning('请先填写登记人')
    return
  }

  historyLoading.value = true
  historyDate.value = targetDate
  try {
    const response = await timingApi.reports({
      employee,
      start: `${targetDate} 00:00:00`,
      end: `${targetDate} 23:59:59`
    })
    if (response.data?.code !== 200) {
      historyRows.value = []
      ElMessage.error(response.data?.message || '查询提交记录失败')
      return
    }

    const reports = Array.isArray(response.data?.data) ? response.data.data : []
    historyRows.value = reports
      .filter(report => Number(report.hours || 0) > 0)
      .map(report => ({
        id: report.id ?? report.ID,
        employee: report.employee ?? report.name ?? employee,
        secondName: historyProjectName(report),
        pieceCount: report.pieceCount ?? report.piece_count ?? '',
        hours: formatHistoryHours(report.hours),
        startTime: formatHistoryTime(report.start_time ?? report.startTime),
        endTime: formatHistoryTime(report.end_time ?? report.endTime)
      }))

    if (!historyRows.value.length) {
      ElMessage.info(`${targetDate === todayText ? '今天' : '昨天'}暂无工时记录`)
    }
  } catch (error) {
    historyRows.value = []
    ElMessage.error(error?.response?.data?.message || '查询提交记录失败')
  } finally {
    historyLoading.value = false
  }
}

const voidHistoryReport = async row => {
  if (!row?.id || voidLoadingId.value !== null) return

  try {
    await ElMessageBox.confirm(
      `确定作废 ${row.employee || '该员工'} 的“${row.secondName || '二级项目'}”记录吗？作废后工时将变为0。`,
      '确认作废',
      {
        type: 'warning',
        confirmButtonText: '确定作废',
        cancelButtonText: '取消'
      }
    )
  } catch (error) {
    // Canceling the confirmation closes the promise; no error message is needed.
    return
  }

  voidLoadingId.value = row.id
  try {
    const response = await timingApi.voidReport(row.id)
    if (response.data?.code !== 200) {
      ElMessage.error(response.data?.message || '作废失败')
      return
    }
    ElMessage.success('记录已作废')
    await loadHistory(historyDate.value || todayText)
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || '作废失败')
  } finally {
    voidLoadingId.value = null
  }
}

onMounted(async () => {
  const response = await timingApi.projects()
  allProjects.value = response.data?.data || []
})

const submit = async () => {
  if (!form.value.projectId || !form.value.employee || !form.value.pieceCount.trim()) {
    ElMessage.warning('请完整填写项目、件数和登记人')
    return
  }

  const startMinuteValue = Number(startMinute.value)
  const endMinuteValue = Number(endMinute.value)
  if (![startMinuteValue, endMinuteValue].every(value => Number.isInteger(value) && value >= 0 && value <= 59)) {
    ElMessage.warning('分钟请输入0到59之间的数值')
    return
  }

  const startTime = timeValue(startHour, startMinute)
  const endTime = timeValue(endHour, endMinute)
  if (endTime <= startTime) {
    ElMessage.warning('结束时间必须晚于开始时间')
    return
  }

  loading.value = true
  try {
    const response = await timingApi.addReport({
      projectId: form.value.projectId,
      employee: form.value.employee,
      pieceCount: form.value.pieceCount.trim(),
      startTime,
      endTime,
      remark: form.value.remark
    })
    if (response.data?.code !== 200) {
      ElMessage.error(response.data?.message || '提交失败')
      return
    }
    localStorage.setItem('timingEmployee', form.value.employee)
    ElMessage.success('提交成功')
    form.value.remark = ''
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.phone-page {
  width: 95vw;
  max-width: 95vw;
  margin: 24px auto;
  padding: 0;
  box-sizing: border-box;
}

.phone-page :deep(.el-card) {
  width: 100%;
  box-sizing: border-box;
}

.range-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
}

.project-search-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.project-search-mode {
  flex: 0 0 92px;
}

.project-select {
  flex: 1;
  min-width: 0;
}

.time-line {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.time-select,
.minute-input {
  width: 72px;
}

.submit-button {
  width: 100%;
}

.history-actions {
  display: flex;
  gap: 8px;
  width: 100%;
  margin-top: 12px;
}

.history-actions .el-button {
  flex: 1;
  margin: 0;
}

.history-table {
  width: 100%;
  margin-top: 12px;
}
</style>
