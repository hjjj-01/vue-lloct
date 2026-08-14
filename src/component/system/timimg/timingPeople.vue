<template>
  <div>
    <el-form class="query-bar" inline :model="filterForm">
      <el-form-item label="姓名">
        <el-input
          v-model="filterForm.name"
          clearable
          placeholder="请输入姓名"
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
      <el-form-item label="组别">
        <el-input
          v-model="filterForm.group"
          clearable
          placeholder="请输入组别"
          @keyup.enter="applyFilters"
        />
      </el-form-item>
      <el-button type="primary" @click="applyFilters">查询</el-button>
      <el-button @click="resetFilters">重置</el-button>
    </el-form>

    <el-table :data="people" border stripe>
      <el-table-column prop="name" label="姓名" />
      <el-table-column label="岗位">
        <template #default="{ row }">
          <el-input v-model="row.position" placeholder="请输入一个岗位" maxlength="100" />
        </template>
      </el-table-column>
      <el-table-column label="组别">
        <template #default="{ row }">
          <el-input v-model="row.group" placeholder="请输入组别" maxlength="100" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="100">
        <template #default="{ row }">
          <el-button type="primary" link @click="save(row)">保存</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { timingApi } from './timingApi'

const peopleData = ref([])
const filterForm = ref({ name: '', position: '', group: '' })
const filters = ref({ name: '', position: '', group: '' })
const people = computed(() => {
  const name = String(filters.value.name || '').trim().toLowerCase()
  const position = String(filters.value.position || '').trim().toLowerCase()
  const group = String(filters.value.group || '').trim().toLowerCase()
  return peopleData.value.filter(person => {
    const personName = String(person.name ?? person.employee ?? '').toLowerCase()
    const personPosition = String(person.position ?? '').toLowerCase()
    const personGroup = String(person.group ?? person.groupName ?? person.group_name ?? '').toLowerCase()
    return (!name || personName.includes(name))
      && (!position || personPosition.includes(position))
      && (!group || personGroup.includes(group))
  })
})

const applyFilters = () => {
  filters.value = {
    name: String(filterForm.value.name || '').trim(),
    position: String(filterForm.value.position || '').trim(),
    group: String(filterForm.value.group || '').trim()
  }
}

const resetFilters = () => {
  filterForm.value = { name: '', position: '', group: '' }
  applyFilters()
}

const load = async () => {
  const response = await timingApi.people()
  const source = response.data?.data || []
  peopleData.value = source.map(person => ({
    ...person,
    group: person.group ?? person.groupName ?? person.group_name ?? ''
  }))
}
const save = async row => {
  const position = String(row.position || '').trim()
  if (position.includes('；') || position.includes(';')) { ElMessage.warning('一个人只能填写一个岗位'); return }
  const group = String(row.group ?? row.groupName ?? '').trim()
  await timingApi.updatePerson({ name: row.name, position, group })
  ElMessage.success('保存成功')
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

.query-bar :deep(.el-input) {
  width: 180px;
}

@media (max-width: 900px) {
  .query-bar :deep(.el-input) {
    width: 160px;
  }
}
</style>
