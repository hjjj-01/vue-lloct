<template>
  <div>
    <el-form class="query-bar" inline :model="query">
      <el-form-item label="员工">
        <el-input v-model="query.employee" clearable />
      </el-form-item>
      <el-form-item label="岗位">
        <el-input v-model="query.position" placeholder="按岗位模糊查询" clearable />
      </el-form-item>
      <el-form-item label="组别">
        <el-input v-model="query.group" placeholder="按组别模糊查询" clearable />
      </el-form-item>
      <el-form-item label="日期">
        <el-date-picker v-model="date" type="daterange" value-format="YYYY-MM-DD" />
      </el-form-item>
      <el-button type="primary" @click="load">查询</el-button>
      <el-button type="success" @click="exportCsv">导出</el-button>
    </el-form>

    <el-table :data="rows" border stripe :span-method="spanMethod">
      <el-table-column prop="employee" label="员工" width="90" />
      <el-table-column prop="submitterPosition" label="岗位" width="120" />
      <el-table-column prop="submitterGroup" label="组别" width="120" />
      <el-table-column prop="employeeTotal" label="总工时" width="100" />
      <el-table-column prop="firstDisplay" label="一级分类" width="150" />
      <el-table-column prop="secondDisplay" label="二级分类" width="220" />
      <el-table-column prop="programClass" label="类别" width="100" />
      <el-table-column prop="pieceCount" label="件数" width="90" />
      <el-table-column prop="start_time" label="开始时间" />
      <el-table-column prop="end_time" label="结束时间" />
      <el-table-column prop="hours" label="工时" width="80" />
      <el-table-column prop="remark" label="备注" min-width="120" />
    </el-table>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { timingApi } from './timingApi'

const pad = value => String(value).padStart(2, '0')
const now = new Date()
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

const rows = ref([])
const query = ref({ employee: '', position: '', group: '' })
const date = ref([today, today])

const formatTime = value => String(value || '').slice(0, 16).replace('T', ' ')
const hoursText = value => `${Number(value || 0).toFixed(2).replace(/\.?(0+)$/, '')}H`

/**
 * The report API may return submitter metadata directly. The people lookup is
 * kept as a fallback for older API responses and also handles a person whose
 * reports predate the metadata join.
 */
const load = async () => {
  const params = {
    employee: query.value.employee,
    // Keep these parameters in the request so newer backends can filter at
    // the database layer. The client-side filter below remains as a
    // compatibility fallback for older deployments.
    position: query.value.position,
    group: query.value.group,
    start: `${date.value?.[0] || today} 00:00:00`,
    end: `${date.value?.[1] || today} 23:59:59`
  }
  const [reportResponse, peopleResponse] = await Promise.all([
    timingApi.reports(params),
    timingApi.people().catch(() => ({ data: { data: [] } }))
  ])
  const source = reportResponse.data?.data || []
  const people = peopleResponse.data?.data || []
  const peopleMap = people.reduce((map, person) => {
    const name = String(person.name ?? person.employee ?? '').trim()
    if (name) map.set(name, person)
    return map
  }, new Map())

  const normalizedPosition = String(query.value.position || '').trim().toLowerCase()
  const normalizedGroup = String(query.value.group || '').trim().toLowerCase()
  const matchesFilter = (value, keyword) => !keyword
    || String(value || '').toLowerCase().includes(keyword)

  // Resolve submitter metadata before calculating totals. This guarantees
  // employee totals and merged rows reflect only the filtered result set.
  const preparedSource = source.map(report => {
    const person = peopleMap.get(String(report.employee ?? '').trim()) || {}
    const submitterPosition = report.submitterPosition
      ?? report.submitter_position
      ?? report.position
      ?? person.position
      ?? ''
    const submitterGroup = report.submitterGroup
      ?? report.submitter_group
      ?? report.group
      ?? report.groupName
      ?? report.group_name
      ?? person.group
      ?? person.groupName
      ?? ''
    return { report, submitterPosition, submitterGroup }
  }).filter(({ submitterPosition, submitterGroup }) => (
    matchesFilter(submitterPosition, normalizedPosition)
    && matchesFilter(submitterGroup, normalizedGroup)
  ))

  const totals = preparedSource.reduce((result, item) => {
    const report = item.report
    result[report.employee] = (result[report.employee] || 0) + Number(report.hours || 0)
    return result
  }, {})
  const firstTotals = preparedSource.reduce((result, item) => {
    const report = item.report
    const key = `${report.employee}|${report.firstName || ''}`
    result[key] = (result[key] || 0) + Number(report.hours || 0)
    return result
  }, {})

  const prepared = preparedSource.map(item => {
    const report = item.report
    const { submitterPosition, submitterGroup } = item
    const pieceCount = report.pieceCount ?? report.piece_count ?? ''

    return {
      ...report,
      pieceCount,
      employeeTotal: hoursText(totals[report.employee]),
      submitterPosition,
      submitterGroup,
      firstDisplay: `${report.firstName || '未分类'} ${hoursText(firstTotals[`${report.employee}|${report.firstName || ''}`])}`,
      secondDisplay: `${report.secondName || ''} ${hoursText(report.hours)} ${pieceCount}`.trim(),
      start_time: formatTime(report.start_time),
      end_time: formatTime(report.end_time),
      _sortTime: String(report.start_time || '').replace('T', ' ').slice(0, 19)
    }
  })

  const groupMin = prepared.reduce((result, report) => {
    const key = `${report.employee}|${report.firstName || ''}`
    result[key] = !result[key] || report._sortTime < result[key] ? report._sortTime : result[key]
    return result
  }, {})

  rows.value = prepared.sort((a, b) => {
    const employeeCompare = String(a.employee).localeCompare(String(b.employee))
    if (employeeCompare) return employeeCompare
    const aGroup = groupMin[`${a.employee}|${a.firstName || ''}`]
    const bGroup = groupMin[`${b.employee}|${b.firstName || ''}`]
    return aGroup.localeCompare(bGroup) || a._sortTime.localeCompare(b._sortTime)
  })
}

onMounted(load)

const spanMethod = ({ row, rowIndex, columnIndex }) => {
  // Employee, total hours, position, and group are merged for each employee.
  const employeeColumn = columnIndex <= 3
  // The first-level project is merged within each employee only.
  const firstColumn = columnIndex === 4
  if (!employeeColumn && !firstColumn) return

  const key = firstColumn ? 'firstName' : 'employee'
  const sameGroup = previous => previous[key] === row[key]
    && (!firstColumn || previous.employee === row.employee)
  if (rowIndex > 0 && sameGroup(rows.value[rowIndex - 1])) return [0, 0]

  let rowspan = 1
  for (let index = rowIndex + 1; index < rows.value.length; index += 1) {
    if (!sameGroup(rows.value[index])) break
    rowspan += 1
  }
  return [rowspan, 1]
}

const exportCsv = () => {
  if (!rows.value.length) {
    ElMessage.info('暂无数据')
    return
  }

  const headers = [
    '员工',
    '员工总工时(小时)',
    '岗位',
    '组别',
    '一级项目',
    '二级项目',
    '类别',
    '件数',
    '开始时间',
    '结束时间',
    '工时(小时)',
    '备注'
  ]
  const csv = [
    headers.join(','),
    ...rows.value.map(row => [
      row.employee,
      row.employeeTotal,
      row.submitterPosition,
      row.submitterGroup,
      row.firstDisplay,
      row.secondDisplay,
      row.programClass,
      row.pieceCount,
      row.start_time,
      row.end_time,
      row.hours,
      row.remark
    ].map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
  ].join('\n')

  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '计时汇总.csv'
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<style scoped>
.query-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  margin-bottom: 16px;
}

.query-bar :deep(.el-form-item) {
  margin: 0;
}

.query-bar :deep(.el-input),
.query-bar :deep(.el-date-editor) {
  width: 180px;
}

.query-bar :deep(.el-date-editor) {
  width: 260px;
}

.query-bar > .el-button {
  margin: 0;
}

@media (max-width: 900px) {
  .query-bar :deep(.el-input),
  .query-bar :deep(.el-date-editor) {
    width: 160px;
  }

  .query-bar :deep(.el-date-editor) {
    width: 240px;
  }
}
</style>
