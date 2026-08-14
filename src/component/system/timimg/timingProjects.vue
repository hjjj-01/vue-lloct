<template>
  <div class="page">
    <el-form class="query-bar" inline :model="filterForm">
      <el-form-item label="项目名称">
        <el-input
          v-model="filterForm.name"
          clearable
          placeholder="请输入项目名称"
          @keyup.enter="applyFilters"
        />
      </el-form-item>
      <el-form-item label="岗位">
        <el-input
          v-model="filterForm.position"
          clearable
          placeholder="请输入岗位"
          @keyup.enter="applyFilters"
        />
      </el-form-item>
      <el-form-item label="级别">
        <el-select v-model="filterForm.level" clearable placeholder="全部级别" style="width: 120px">
          <el-option label="一级" :value="1" />
          <el-option label="二级" :value="2" />
        </el-select>
      </el-form-item>
      <el-form-item label="类别">
        <el-select v-model="filterForm.programClass" clearable placeholder="全部类别" style="width: 120px">
          <el-option label="计时项" value="计时项" />
          <el-option label="计件项" value="计件项" />
        </el-select>
      </el-form-item>
      <el-button type="primary" @click="applyFilters">查询</el-button>
      <el-button @click="resetFilters">重置</el-button>
    </el-form>

    <div class="toolbar">
      <el-button type="primary" @click="open()">新增一级项目</el-button>
      <el-button @click="open(null, 2)">新增二级项目</el-button>
    </div>

    <el-table :data="rows" border stripe>
      <el-table-column prop="name" label="项目名称" />
      <el-table-column label="级别" width="100">
        <template #default="{ row }">{{ row.level === 1 ? '一级' : '二级' }}</template>
      </el-table-column>
      <el-table-column prop="parentName" label="所属一级" />
      <el-table-column prop="positions" label="岗位" />
      <el-table-column prop="programClass" label="类别" width="100" />
      <el-table-column label="操作" width="180">
        <template #default="{ row }">
          <el-button link type="primary" @click="open(row)">修改</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="visible" :title="editing ? '修改项目' : '新增项目'" width="420px">
      <el-form :model="draft" label-width="90px">
        <el-form-item label="级别">
          <el-radio-group v-model="draft.level" :disabled="editing">
            <el-radio :value="1">一级</el-radio>
            <el-radio :value="2">二级</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="draft.level === 2" label="一级项目">
          <el-select v-model="draft.parentId" style="width: 100%">
            <el-option v-for="p in parents" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="项目名称"><el-input v-model="draft.name" /></el-form-item>
        <el-form-item label="岗位"><el-input v-model="draft.positions" placeholder="多个岗位用；分割" /></el-form-item>
        <el-form-item label="类别">
          <el-select v-model="draft.programClass" style="width: 100%">
            <el-option label="计时项" value="计时项" />
            <el-option label="计件项" value="计件项" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { timingApi } from './timingApi'

const data = ref([])
const visible = ref(false)
const editing = ref(false)
const draft = ref({ level: 1, name: '', parentId: 0 })
const filterForm = ref({ name: '', position: '', level: '', programClass: '' })
const filters = ref({ name: '', position: '', level: '', programClass: '' })
const parents = computed(() => data.value.filter(item => item.level === 1))
const rows = computed(() => {
  const name = String(filters.value.name || '').trim().toLowerCase()
  const position = String(filters.value.position || '').trim().toLowerCase()
  const level = filters.value.level
  const programClass = String(filters.value.programClass || '').trim().toLowerCase()

  return data.value
    .filter(item => {
      const itemName = String(item.name || '').toLowerCase()
      const itemPosition = String(item.positions ?? item.position ?? '').toLowerCase()
      const itemClass = String(item.programClass ?? item.program_class ?? '').toLowerCase()
      return (!name || itemName.includes(name))
        && (!position || itemPosition.includes(position))
        && (!level || Number(item.level) === Number(level))
        && (!programClass || itemClass.includes(programClass))
    })
    .map(item => ({
      ...item,
      parentName: data.value.find(parent => parent.id === item.parentId)?.name || ''
    }))
})

const applyFilters = () => {
  filters.value = {
    name: String(filterForm.value.name || '').trim(),
    position: String(filterForm.value.position || '').trim(),
    level: filterForm.value.level,
    programClass: filterForm.value.programClass
  }
}

const resetFilters = () => {
  filterForm.value = { name: '', position: '', level: '', programClass: '' }
  applyFilters()
}

const load = async () => {
  const response = await timingApi.projects()
  data.value = response.data?.data || []
}

const open = (row = null, level = 1) => {
  editing.value = !!row
  draft.value = row ? { ...row } : { level, name: '', positions: '', programClass: '计时项', parentId: parents.value[0]?.id || 0 }
  visible.value = true
}

const save = async () => {
  if (!draft.value.name) {
    ElMessage.warning('请输入名称')
    return
  }
  const action = editing.value ? timingApi.updateProject : timingApi.addProject
  await action(draft.value)
  visible.value = false
  await load()
  ElMessage.success('保存成功')
}

const remove = async row => {
  await ElMessageBox.confirm('删除项目及其下级项目？', '提示')
  await timingApi.deleteProject(row.id)
  await load()
  ElMessage.success('删除成功')
}

onMounted(load)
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

.query-bar :deep(.el-button) {
  margin: 0;
}

.query-bar :deep(.el-input),
.query-bar :deep(.el-select) {
  width: 180px;
}

@media (max-width: 900px) {
  .query-bar :deep(.el-input),
  .query-bar :deep(.el-select) {
    width: 160px;
  }
}

.toolbar { margin-bottom: 16px; }
</style>
