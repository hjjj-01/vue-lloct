<template>
  <div class="admin-page">
    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-input v-model="searchForm.handoverNo" placeholder="交接单号" clearable style="width: 200px" />
      <el-select v-model="searchForm.status" placeholder="环节状态" clearable style="width: 160px; margin-left: 10px">
        <el-option label="全部" :value="null" />
        <el-option label="待登记" :value="0" />
        <el-option label="全检前已登记" :value="1" />
        <el-option label="全检已完成" :value="2" />
        <el-option label="全检后已登记" :value="3" />
        <el-option label="已取走" :value="4" />
      </el-select>
      <el-button type="primary" @click="loadList" style="margin-left: 10px">查询</el-button>
      <el-button type="success" @click="showCreateDialog">生成交接单</el-button>
    </div>

    <!-- 数据表格 -->
    <el-table :data="tableData" border stripe v-loading="loading" style="margin-top: 15px">
      <el-table-column prop="handover_no" label="交接单号" min-width="140" />
      <el-table-column prop="total_count" label="入库单数" width="90" align="center" />
      <el-table-column prop="completed_count" label="已完成" width="80" align="center" />
      <el-table-column label="状态" width="130" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.has_taken_away == 1" type="success" size="small">已取走</el-tag>
          <el-tag v-else-if="row.has_after_repair == 1" type="primary" size="small">全检后已登记</el-tag>
          <el-tag v-else-if="row.repair_completed == 1" type="warning" size="small">全检已完成</el-tag>
          <el-tag v-else-if="row.has_before_repair == 1" type="" size="small">全检前已登记</el-tag>
          <el-tag v-else type="info" size="small">待登记</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="进度" min-width="150">
        <template #default="{ row }">
          <el-progress
            :percentage="getStageProgress(row)"
            :stroke-width="14"
            :color="row.has_taken_away == 1 ? '#67c23a' : '#409eff'"
          />
        </template>
      </el-table-column>
      <el-table-column prop="create_time" label="创建时间" width="170" />
      <el-table-column label="操作" width="260" align="center" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="showDetailDialog(row)">详情</el-button>
          <el-button type="warning" size="small" @click="printBarcode(row)">打印条码</el-button>
          <el-button type="danger" size="small" @click="deleteHandover(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrap">
      <el-pagination
        v-model:current-page="searchForm.pageNum"
        v-model:page-size="searchForm.pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @size-change="loadList"
        @current-change="loadList"
      />
    </div>

    <!-- 创建交接单弹窗 -->
    <el-dialog v-model="createDialogVisible" title="生成交接单" width="800px" :close-on-click-modal="false">
      <div class="create-header">
        <span class="label">交接单号：</span>
        <span class="handover-no-preview">{{ nextHandoverNo }}</span>
      </div>
      <el-table :data="createForm.items" border style="margin-top: 15px">
        <el-table-column label="序号" width="60" align="center">
          <template #default="{ $index }">{{ $index + 1 }}</template>
        </el-table-column>
        <el-table-column label="入库单号" min-width="160">
          <template #default="{ row, $index }">
            <el-input v-model="row.storageNo" placeholder="请输入入库单号" size="small" />
          </template>
        </el-table-column>
        <el-table-column label="件数" width="100">
          <template #default="{ row, $index }">
            <el-input-number v-model="row.pieceCount" :min="1" size="small" controls-position="right" style="width: 90px" />
          </template>
        </el-table-column>
        <el-table-column label="款号" min-width="140">
          <template #default="{ row, $index }">
            <el-input v-model="row.styleNo" placeholder="请输入款号" size="small" />
          </template>
        </el-table-column>
        <el-table-column label="其他信息" min-width="140">
          <template #default="{ row, $index }">
            <el-input v-model="row.otherInfo" placeholder="备注" size="small" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="70" align="center">
          <template #default="{ $index }">
            <el-button type="danger" size="small" :icon="Delete" circle @click="removeCreateItem($index)" />
          </template>
        </el-table-column>
      </el-table>
      <el-button type="primary" style="margin-top: 10px" @click="addCreateItem">添加入库单</el-button>

      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="createLoading" @click="submitCreate">确认生成</el-button>
      </template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailDialogVisible" title="交接单详情" width="900px">
      <template v-if="detailData">
        <div class="detail-header">
          <el-descriptions :column="4" border size="small">
            <el-descriptions-item label="交接单号">{{ detailData.handover_no }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag v-if="detailData.status === 0" type="info" size="small">待作业</el-tag>
              <el-tag v-else-if="detailData.status === 1" type="warning" size="small">作业中</el-tag>
              <el-tag v-else-if="detailData.status === 2" type="success" size="small">已完成</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="入库单数">{{ detailData.total_count }}</el-descriptions-item>
            <el-descriptions-item label="已完成">{{ detailData.completed_count }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 环节状态 -->
        <div style="margin: 12px 0; padding: 10px 14px; background: #fafafa; border-radius: 6px; font-size: 13px;">
          <span style="color: #606266; margin-right: 8px;">环节：</span>
          <span :style="{ color: detailData.stageStatus?.beforeRepair ? '#67c23a' : '#909399', fontWeight: detailData.stageStatus?.beforeRepair ? '600' : '400' }">全检前{{ detailData.stageStatus?.beforeRepair ? ' ✓' : '' }}</span>
          <span style="margin: 0 6px; color: #c0c4cc;">→</span>
          <span :style="{ color: detailData.stageStatus?.repairCompleted ? '#67c23a' : '#909399', fontWeight: detailData.stageStatus?.repairCompleted ? '600' : '400' }">全检作业{{ detailData.stageStatus?.repairCompleted ? ' ✓' : '' }}</span>
          <span style="margin: 0 6px; color: #c0c4cc;">→</span>
          <span :style="{ color: detailData.stageStatus?.afterRepair ? '#67c23a' : '#909399', fontWeight: detailData.stageStatus?.afterRepair ? '600' : '400' }">全检后{{ detailData.stageStatus?.afterRepair ? ' ✓' : '' }}</span>
          <span style="margin: 0 6px; color: #c0c4cc;">→</span>
          <span :style="{ color: detailData.stageStatus?.takenAway ? '#67c23a' : '#909399', fontWeight: detailData.stageStatus?.takenAway ? '600' : '400' }">已取走{{ detailData.stageStatus?.takenAway ? ' ✓' : '' }}</span>
        </div>

        <h4 style="margin: 15px 0 10px">入库单明细</h4>
        <el-table :data="detailData.items" border size="small">
          <el-table-column label="序号" width="50" align="center">
            <template #default="{ $index }">{{ $index + 1 }}</template>
          </el-table-column>
          <el-table-column prop="storage_no" label="入库单号" min-width="150" />
          <el-table-column prop="piece_count" label="件数" width="70" align="center" />
          <el-table-column prop="style_no" label="款号" min-width="120" />
          <el-table-column prop="other_info" label="其他信息" min-width="120" />
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.status === 0" type="info" size="small">未完成</el-tag>
              <el-tag v-else type="success" size="small">已完成</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="complete_time" label="完成时间" width="160" />
          <el-table-column prop="complete_operator" label="操作人" width="100" />
        </el-table>

        <h4 style="margin: 15px 0 10px">环节登记记录</h4>
        <el-table :data="detailData.registers" border size="small">
          <el-table-column label="环节" width="100" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.stage === 'before_repair'" type="warning" size="small">全检前</el-tag>
              <el-tag v-else-if="row.stage === 'after_repair'" type="primary" size="small">全检后</el-tag>
              <el-tag v-else type="success" size="small">已取走</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="location" label="位置" min-width="150" />
          <el-table-column label="照片" min-width="200">
            <template #default="{ row }">
              <div class="photo-list" v-if="row.photos">
                <img
                  v-for="(url, idx) in row.photos.split(';').filter(Boolean)"
                  :key="idx"
                  :src="url"
                  class="photo-thumb"
                  @click="previewPhoto(url)"
                />
              </div>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column prop="register_time" label="登记时间" width="160" />
          <el-table-column prop="operator" label="操作人" width="100" />
        </el-table>
      </template>

      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 图片预览 -->
    <el-dialog v-model="photoPreviewVisible" title="照片预览" width="600px">
      <img :src="previewUrl" style="width: 100%" />
    </el-dialog>

    <!-- 条码打印区域(隐藏) -->
    <div ref="barcodePrintArea" class="barcode-print-area" v-show="false">
      <div class="barcode-label">
        <div class="barcode-no">{{ printHandoverNo }}</div>
        <svg ref="barcodeSvg"></svg>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import axios from 'axios'
import JsBarcode from 'jsbarcode'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)

const searchForm = reactive({
  handoverNo: '',
  status: null,
  pageNum: 1,
  pageSize: 10
})

// 创建弹窗
const createDialogVisible = ref(false)
const createLoading = ref(false)
const nextHandoverNo = ref('')
const createForm = reactive({
  items: []
})

// 详情弹窗
const detailDialogVisible = ref(false)
const detailData = ref(null)

// 图片预览
const photoPreviewVisible = ref(false)
const previewUrl = ref('')

// 条码打印
const barcodePrintArea = ref(null)
const barcodeSvg = ref(null)
const printHandoverNo = ref('')

const getStageProgress = (row) => {
  if (row.has_taken_away == 1) return 100
  if (row.has_after_repair == 1) return 75
  if (row.repair_completed == 1) return 50
  if (row.has_before_repair == 1) return 25
  return 0
}

const loadList = () => {
  loading.value = true
  axios.post('/api/fullInspectionHandover/admin/listHandover', {
    handoverNo: searchForm.handoverNo || null,
    status: searchForm.status,
    pageNum: searchForm.pageNum,
    pageSize: searchForm.pageSize
  }).then(res => {
    if (res.data.code === 200) {
      tableData.value = res.data.data || []
      total.value = res.data.count || 0
    } else {
      ElMessage.error(res.data.message || '查询失败')
    }
  }).catch(err => {
    ElMessage.error('网络错误')
  }).finally(() => {
    loading.value = false
  })
}

const showCreateDialog = () => {
  createForm.items = [{ storageNo: '', pieceCount: 1, styleNo: '', otherInfo: '' }]
  axios.post('/api/fullInspectionHandover/admin/getNextHandoverNo').then(res => {
    if (res.data.code === 200) {
      nextHandoverNo.value = res.data.data
    }
  })
  createDialogVisible.value = true
}

const addCreateItem = () => {
  createForm.items.push({ storageNo: '', pieceCount: 1, styleNo: '', otherInfo: '' })
}

const removeCreateItem = (index) => {
  if (createForm.items.length <= 1) {
    ElMessage.warning('至少保留一条入库单')
    return
  }
  createForm.items.splice(index, 1)
}

const submitCreate = () => {
  for (let i = 0; i < createForm.items.length; i++) {
    const item = createForm.items[i]
    if (!item.storageNo) {
      ElMessage.warning(`第 ${i + 1} 行入库单号不能为空`)
      return
    }
  }

  createLoading.value = true
  axios.post('/api/fullInspectionHandover/admin/createHandover', {
    items: createForm.items,
    createTime: getDateTime()
  }).then(res => {
    if (res.data.code === 200) {
      ElMessage.success('交接单生成成功: ' + res.data.data.handoverNo)
      createDialogVisible.value = false
      loadList()
    } else {
      ElMessage.error(res.data.message || '创建失败')
    }
  }).catch(err => {
    ElMessage.error('网络错误')
  }).finally(() => {
    createLoading.value = false
  })
}

const showDetailDialog = (row) => {
  axios.post('/api/fullInspectionHandover/admin/getHandoverDetail', {
    handoverId: row.id
  }).then(res => {
    if (res.data.code === 200) {
      detailData.value = res.data.data
      detailDialogVisible.value = true
    } else {
      ElMessage.error(res.data.message || '获取详情失败')
    }
  })
}

const previewPhoto = (url) => {
  previewUrl.value = url
  photoPreviewVisible.value = true
}

const deleteHandover = (row) => {
  ElMessageBox.confirm(`确认删除交接单 ${row.handover_no}？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    axios.post('/api/fullInspectionHandover/admin/deleteHandover', {
      handoverId: row.id
    }).then(res => {
      if (res.data.code === 200) {
        ElMessage.success('删除成功')
        loadList()
      } else {
        ElMessage.error(res.data.message || '删除失败')
      }
    })
  }).catch(() => {})
}

const printBarcode = (row) => {
  printHandoverNo.value = row.handover_no
  nextTick(() => {
    const svgEl = barcodeSvg.value
    if (svgEl) {
      // 清空旧内容
      svgEl.innerHTML = ''
    }
    // 使用 JsBarcode 在 SVG 上生成条形码
    try {
      JsBarcode(barcodeSvg.value, row.handover_no, {
        format: 'CODE128',
        width: 2,
        height: 40,
        displayValue: false,
        margin: 2,
        background: '#ffffff',
        lineColor: '#000000'
      })
    } catch (e) {
      // 如果 JsBarcode 未加载，使用备用方案
      console.warn('JsBarcode not loaded, using fallback')
    }

    setTimeout(() => {
      printBarcodeContent(row.handover_no)
    }, 300)
  })
}

const printBarcodeContent = (handoverNo) => {
  const printArea = barcodePrintArea.value
  if (!printArea) return

  const printWindow = window.open('', '_blank', 'width=400,height=300')
  const barcodeSvgHtml = printArea.querySelector('svg') ? printArea.querySelector('svg').outerHTML : ''
  printWindow.document.write(`
    <html>
    <head>
      <title>打印条码 - ${handoverNo}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        @page { size: 60mm 30mm; margin: 0; }
        @media print {
          html, body {
            width: 60mm;
            height: 30mm;
            overflow: hidden;
          }
        }
        body { 
          display: flex; 
          justify-content: center; 
          align-items: center; 
          width: 60mm;
          height: 30mm;
          font-family: Arial, sans-serif;
        }
        .label {
          width: 58mm;
          height: 28mm;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 1mm;
        }
        .label .no {
          font-size: 14px;
          font-weight: bold;
          margin-bottom: 1mm;
          letter-spacing: 1px;
          white-space: nowrap;
        }
        .label svg { 
          width: 56mm; 
          height: auto; 
          max-height: 18mm;
        }
      </style>
    </head>
    <body>
      <div class="label">
        <div class="no">${handoverNo}</div>
        ${barcodeSvgHtml}
      </div>
      <script>
        window.onload = function() {
          window.print();
          setTimeout(function() { window.close(); }, 500);
        }
      <\/script>
    </body>
    </html>
  `)
  printWindow.document.close()
}

const getDateTime = () => {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

onMounted(() => {
  loadList()
})
</script>

<style scoped>
.admin-page {
  padding: 0;
}

.search-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.pagination-wrap {
  margin-top: 15px;
  display: flex;
  justify-content: flex-end;
}

.create-header {
  font-size: 15px;
}
.create-header .label {
  color: #606266;
}
.create-header .handover-no-preview {
  font-weight: bold;
  color: #409eff;
  font-size: 16px;
}

.detail-header {
  margin-bottom: 5px;
}

.photo-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.photo-thumb {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid #e4e7ed;
}
.photo-thumb:hover {
  border-color: #409eff;
}

.barcode-print-area {
  position: absolute;
  left: -9999px;
  top: -9999px;
}
.barcode-label {
  width: 58mm;
  height: 28mm;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.barcode-no {
  font-size: 16px;
  font-weight: bold;
  letter-spacing: 1px;
}
</style>
