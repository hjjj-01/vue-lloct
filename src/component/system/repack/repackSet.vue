<template>
    <div class="scan-container">
        <div class="fixed-header">
            <div class="step-indicator">
                <div class="step-item" :class="{ active: currentStep >= 1, done: currentStep > 1 }">
                    <div class="step-num">1</div>
                    <span>获取箱码</span>
                </div>
                <div class="step-line" :class="{ active: currentStep > 1 }"></div>
                <div class="step-item" :class="{ active: currentStep >= 2, done: currentStep > 2 }">
                    <div class="step-num">2</div>
                    <span>扫描验证</span>
                </div>
                <div class="step-line" :class="{ active: currentStep > 2 }"></div>
                <div class="step-item" :class="{ active: currentStep >= 3 }">
                    <div class="step-num">3</div>
                    <span>提交登记</span>
                </div>
            </div>

            <div v-if="currentStep === 1" class="input-group">
                <div v-if="!isLoggedIn">
                    <label class="form-label">系统登录</label>
                    <div class="login-tip">
                        <el-icon><Info-Filled /></el-icon>
                        <span>登录后可获取 lasenyun WMS 箱码数据</span>
                    </div>
                    <el-button type="primary" class="large-btn full-btn" @click="handleLogin" :loading="loggingIn">
                        点击登录系统
                    </el-button>
                </div>
                <div v-else>
                    <div class="form-label flex-between">
                        <span>来源单号</span>
                        <el-button type="danger" link size="small" @click="handleLogout">退出登录</el-button>
                    </div>
                    <el-input
                        ref="sourceInput"
                        v-model="sourceOrderNo"
                        placeholder="请扫描/输入来源单号"
                        @keyup.enter="handleGetBoxCodes"
                        :loading="loading"
                        class="large-input"
                        clearable
                    ></el-input>
                    <label class="form-label">创建时间范围</label>
                    <el-date-picker
                        v-model="dateRange"
                        type="daterange"
                        range-separator="至"
                        start-placeholder="开始日期"
                        end-placeholder="结束日期"
                        value-format="YYYY-MM-DD"
                        class="large-input full-width"
                    ></el-date-picker>
                    <el-button type="primary" class="large-btn full-btn" @click="handleGetBoxCodes" :loading="loading">
                        获取箱码列表
                    </el-button>
                </div>
            </div>

            <div v-if="currentStep >= 2" class="input-group">
                <div class="order-info">
                    <span class="label">来源单号：</span>
                    <span class="value">{{ sourceOrderNo }}</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-text">
                        验证进度：<strong>{{ verifiedCount }}</strong> / {{ boxList.length }}
                    </div>
                    <el-progress :percentage="progressPercent" :color="progressColor" :stroke-width="8" />
                </div>
            </div>

            <div v-if="currentStep === 2" class="input-group">
                <label class="form-label">箱码扫描</label>
                <el-input
                    ref="boxInput"
                    v-model="scanBoxCode"
                    placeholder="请扫描/输入箱码"
                    @keyup.enter="handleVerifyBoxCode"
                    :loading="verifying"
                    class="large-input"
                ></el-input>
                <div v-if="verifyMsg" :class="['verify-msg', verifyMsgType]">
                    {{ verifyMsg }}
                </div>
            </div>

            <div v-if="currentStep === 3" class="input-group">
                <label class="form-label">登记人姓名</label>
                <el-input
                    ref="nameInput"
                    v-model="operatorName"
                    placeholder="请输入登记人姓名"
                    class="large-input"
                    clearable
                ></el-input>
                <div class="button-group">
                    <el-button class="large-btn" @click="handleBackToScan">返回修改</el-button>
                    <el-button type="success" class="large-btn" @click="handleSubmit" :loading="submitting">
                        提交登记
                    </el-button>
                </div>
            </div>
        </div>

        <div class="table-wrapper" v-if="boxList.length > 0">
            <el-table :data="boxList" height="100%" border stripe size="small">
                <el-table-column type="index" label="#" width="36" align="center"></el-table-column>
                <el-table-column prop="boxCode" label="箱码" min-width="120" show-overflow-tooltip></el-table-column>
                <el-table-column prop="status" label="状态" width="64" align="center">
                    <template #default="scope">
                        <el-tag :type="scope.row.status === '已验证' ? 'success' : 'info'" size="small">
                            {{ scope.row.status }}
                        </el-tag>
                    </template>
                </el-table-column>
                <el-table-column prop="verifyTime" label="验证时间" width="120" align="center">
                    <template #default="scope">
                        <span v-if="scope.row.verifyTime" class="time-text">{{ scope.row.verifyTime }}</span>
                        <span v-else>-</span>
                    </template>
                </el-table-column>
            </el-table>
        </div>

        <div v-else class="empty-tip" v-if="currentStep === 1">
            <el-empty description="请输入来源单号获取箱码列表" />
        </div>
    </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const API_BASE = 'https://wms.lasenyun.com/admin-api'
const TENANT_ID = '1965736155545583618'

const currentStep = ref(1)
const sourceOrderNo = ref('')
const scanBoxCode = ref('')
const operatorName = ref('')
const boxList = ref([])
const loading = ref(false)
const verifying = ref(false)
const submitting = ref(false)
const loggingIn = ref(false)
const verifyMsg = ref('')
const verifyMsgType = ref('success')
const token = ref(localStorage.getItem('repack_token') || '')
const dateRange = ref([])
const sourceInput = ref(null)
const boxInput = ref(null)
const nameInput = ref(null)

const isLoggedIn = computed(() => !!token.value)

const verifiedCount = computed(() => {
    return boxList.value.filter(item => item.status === '已验证').length
})

const progressPercent = computed(() => {
    if (boxList.value.length === 0) return 0
    return Math.round((verifiedCount.value / boxList.value.length) * 100)
})

const progressColor = computed(() => {
    if (progressPercent.value === 100) return '#67c23a'
    if (progressPercent.value >= 50) return '#409eff'
    return '#e6a23c'
})

const formatTime = () => {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    const second = String(date.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

const formatDateTime = (date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    const second = String(date.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

const initDateRange = () => {
    const now = new Date()
    const halfMonthAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000)
    const startDate = `${halfMonthAgo.getFullYear()}-${String(halfMonthAgo.getMonth() + 1).padStart(2, '0')}-${String(halfMonthAgo.getDate()).padStart(2, '0')}`
    const endDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    dateRange.value = [startDate, endDate]
}

const handleLogin = () => {
    loggingIn.value = true

    axios.post(`${API_BASE}/system/auth/login`, {
        username: 'YBHY01',
        password: '123456',
        rememberMe: true
    }, {
        headers: {
            'tenant-id': TENANT_ID
        }
    }).then(res => {
        const data = res.data
        if (data.code === 0 || data.code === 200) {
            const accessToken = data.data?.accessToken || data.data?.token || data.data
            if (accessToken && typeof accessToken === 'string') {
                token.value = accessToken
                localStorage.setItem('repack_token', accessToken)
                ElMessage.success('登录成功')
                nextTick(() => {
                    sourceInput.value?.focus()
                })
            } else {
                ElMessage.error('登录响应中未找到token')
            }
        } else {
            ElMessage.error(data.msg || data.message || '登录失败')
        }
    }).catch(err => {
        ElMessage.error(err.response?.data?.msg || err.response?.data?.message || err.message || '登录失败')
    }).finally(() => {
        loggingIn.value = false
    })
}

const handleGetBoxCodes = () => {
    const orderNo = sourceOrderNo.value.trim()
    if (!orderNo) {
        ElMessage.warning('请输入来源单号')
        return
    }

    if (!token.value) {
        ElMessage.warning('请先登录系统')
        return
    }

    loading.value = true
    verifyMsg.value = ''

    const startTime = dateRange.value?.[0] ? dateRange.value[0] + ' 00:00:00' : ''
    const endTime = dateRange.value?.[1] ? dateRange.value[1] + ' 23:59:59' : ''

    axios.get(`${API_BASE}/wms/order-delivery-pack/page`, {
        params: {
            pageNo: 1,
            pageSize: 1000,
            deliveryNo: '',
            deliveryOrderCode: orderNo,
            expressNo: '',
            packageCode: '',
            skuCode: '',
            status: '',
            creationMethods: '',
            'createTime[0]': startTime,
            'createTime[1]': endTime
        },
        headers: {
            Authorization: 'Bearer ' + token.value,
            'tenant-id': TENANT_ID
        }
    }).then(res => {
        const list = res.data.data?.list || res.data.data?.records || res.data.data || []
        if (!list || list.length === 0) {
            ElMessage.warning('未找到该来源单号对应的箱码')
            boxList.value = []
            return
        }

        boxList.value = list.map(item => ({
            boxCode: item.packageCode || item.boxCode || item.code || item.packageNumber || item.trackingNumber || '',
            status: '待验证',
            verifyTime: ''
        })).filter(item => item.boxCode)

        if (boxList.value.length === 0) {
            ElMessage.warning('未找到有效的箱码信息')
            return
        }

        axios.post('/api/repack/selectRecord', {
            deliveryOrderCode:orderNo,
            pageNum:1,
            pageSize:3000
        }).then(recordRes => {
            const recordList = recordRes.data?.data.data || recordRes.data?.list || (Array.isArray(recordRes.data) ? recordRes.data : []) || []
            const verifiedMap = new Map()
            recordList.forEach(item => {
                const code = item.boxCode || item.packageCode || item.code || ''
                if (code) {
                    verifiedMap.set(code, item.verifyTime || '')
                }
            })

            let verifiedCount = 0
            boxList.value.forEach(item => {
                if (verifiedMap.has(item.boxCode)) {
                    item.status = '已验证'
                    item.verifyTime = verifiedMap.get(item.boxCode)
                    verifiedCount++
                }
            })

            if (verifiedCount > 0) {
                ElMessage.success(`获取成功，共 ${boxList.value.length} 个箱码，其中 ${verifiedCount} 个已登记`)
            } else {
                ElMessage.success(`获取成功，共 ${boxList.value.length} 个箱码`)
            }

            if (verifiedCount === boxList.value.length) {
                currentStep.value = 3
                ElMessage.success('所有箱码已登记完成，请输入登记人姓名提交')
                nextTick(() => {
                    nameInput.value?.focus()
                })
            } else {
                currentStep.value = 2
                nextTick(() => {
                    boxInput.value?.focus()
                })
            }
        }).catch(() => {
            currentStep.value = 2
            ElMessage.success(`获取成功，共 ${boxList.value.length} 个箱码`)
            nextTick(() => {
                boxInput.value?.focus()
            })
        })
    }).catch(err => {
        if (err.response?.status === 401) {
            ElMessage.error('登录已过期，请重新登录')
            token.value = ''
            localStorage.removeItem('repack_token')
        } else {
            ElMessage.error(err.response?.data?.msg || err.response?.data?.message || err.message || '获取箱码列表失败')
        }
    }).finally(() => {
        loading.value = false
    })
}

const handleVerifyBoxCode = () => {
    let code = scanBoxCode.value.trim()
    if (!code) {
        ElMessage.warning('请输入箱码')
        return
    }

    // 如果是PD:开头，过滤掉PD:
    if (code.startsWith('PD:')) {
        code = code.substring(3)
    }

    verifying.value = true
    verifyMsg.value = ''

    const targetIndex = boxList.value.findIndex(item => item.boxCode === code)

    if (targetIndex === -1) {
        verifyMsg.value = `箱码 ${code} 不在当前列表中`
        verifyMsgType.value = 'error'
        ElMessage.error('箱码不匹配')
        scanBoxCode.value = ''
        verifying.value = false
        nextTick(() => {
            boxInput.value?.focus()
        })
        return
    }

    if (boxList.value[targetIndex].status === '已验证') {
        verifyMsg.value = `箱码 ${code} 已验证过`
        verifyMsgType.value = 'warning'
        ElMessage.warning('该箱码已验证')
        scanBoxCode.value = ''
        verifying.value = false
        nextTick(() => {
            boxInput.value?.focus()
        })
        return
    }

    const verifyTime = formatTime()

    axios.post(`/api/repack/verify`, {
        boxCode: code,
        deliveryOrderCode: sourceOrderNo.value.trim(),
        verifyTime: verifyTime
    }, {
        headers: {
            Authorization: 'Bearer ' + token.value,
            'tenant-id': TENANT_ID
        }
    }).then(res => {
        boxList.value[targetIndex].status = '已验证'
        boxList.value[targetIndex].verifyTime = verifyTime

        verifyMsg.value = `箱码 ${code} 验证成功`
        verifyMsgType.value = 'success'
        ElMessage.success('验证成功')

        scanBoxCode.value = ''

        if (verifiedCount.value === boxList.value.length) {
            setTimeout(() => {
                currentStep.value = 3
                ElMessage.success('所有箱码已验证完成，请输入登记人姓名提交')
                nextTick(() => {
                    nameInput.value?.focus()
                })
            }, 500)
        } else {
            nextTick(() => {
                boxInput.value?.focus()
            })
        }
    }).catch(err => {
        if (err.response?.status === 401) {
            ElMessage.error('登录已过期，请重新登录')
            token.value = ''
            localStorage.removeItem('repack_token')
        } else {
            verifyMsg.value = err.response?.data?.msg || err.response?.data?.message || '验证失败'
            verifyMsgType.value = 'error'
            ElMessage.error(err.response?.data?.msg || err.response?.data?.message || err.message || '验证失败')
        }
    }).finally(() => {
        verifying.value = false
    })
}

const handleBackToScan = () => {
    currentStep.value = 2
    nextTick(() => {
        boxInput.value?.focus()
    })
}

const handleSubmit = () => {
    const name = operatorName.value.trim()
    if (!name) {
        ElMessage.warning('请输入登记人姓名')
        nameInput.value?.focus()
        return
    }

    if (verifiedCount.value !== boxList.value.length) {
        ElMessage.warning('还有未验证的箱码，请先完成所有验证')
        return
    }

    submitting.value = true

    axios.post('/api/repack/completeVerify', {
        createOperator: name,
        deliveryOrderCode: sourceOrderNo.value.trim()
    }).then(res => {
        ElMessage.success('提交登记成功')
        handleReset()
    }).catch(err => {
        ElMessage.error(err.response?.data?.message || err.message || '提交登记失败')
    }).finally(() => {
        submitting.value = false
    })
}

const handleReset = () => {
    currentStep.value = 1
    sourceOrderNo.value = ''
    scanBoxCode.value = ''
    operatorName.value = ''
    boxList.value = []
    verifyMsg.value = ''
    nextTick(() => {
        if (isLoggedIn.value) {
            sourceInput.value?.focus()
        }
    })
}

const handleLogout = () => {
    token.value = ''
    localStorage.removeItem('repack_token')
    handleReset()
    ElMessage.success('已退出登录')
}

onMounted(() => {
    initDateRange()
    nextTick(() => {
        if (isLoggedIn.value) {
            sourceInput.value?.focus()
        }
    })
})
</script>

<style scoped>
.scan-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    padding: 8px;
    box-sizing: border-box;
    background-color: #f5f7fa;
    overflow: hidden;
    max-width: 480px;
    margin: 0 auto;
}

.fixed-header {
    flex-shrink: 0;
    background: #fff;
    padding: 12px;
    border-radius: 6px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.step-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;
    padding: 8px 0;
}

.step-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #909399;
}

.step-item .step-num {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #f0f2f5;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: 600;
    color: #909399;
}

.step-item.active {
    color: #409eff;
}

.step-item.active .step-num {
    background: #409eff;
    color: #fff;
}

.step-item.done {
    color: #67c23a;
}

.step-item.done .step-num {
    background: #67c23a;
    color: #fff;
}

.step-line {
    flex: 1;
    height: 2px;
    background: #f0f2f5;
    margin: 0 8px;
    max-width: 40px;
    margin-bottom: 16px;
}

.step-line.active {
    background: #67c23a;
}

.form-label {
    display: block;
    font-size: 14px;
    font-weight: 500;
    color: #606266;
    margin-bottom: 8px;
}

.form-label.flex-between {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.login-tip {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: #909399;
    background: #f5f7fa;
    padding: 10px 12px;
    border-radius: 4px;
    margin-bottom: 12px;
}

.input-group {
    margin-bottom: 12px;
}

.input-group .el-input {
    margin-bottom: 10px;
}

:deep(.large-input) {
    font-size: 14px;
}

:deep(.large-input .el-input__wrapper) {
    height: 40px;
}

:deep(.large-input .el-input__inner) {
    height: 40px;
    font-size: 14px;
    line-height: 40px;
    padding: 0 12px;
}

.order-info {
    font-size: 14px;
    color: #606266;
    margin-bottom: 10px;
    padding: 8px 12px;
    background: #f5f7fa;
    border-radius: 4px;
}

.order-info .label {
    color: #909399;
}

.order-info .value {
    font-weight: 600;
    color: #303133;
}

.progress-bar {
    margin-bottom: 12px;
}

.progress-text {
    font-size: 13px;
    color: #606266;
    margin-bottom: 6px;
}

.progress-text strong {
    color: #409eff;
    font-size: 16px;
}

.verify-msg {
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 13px;
    margin-bottom: 10px;
    border: 1px solid transparent;
}

.verify-msg.success {
    background: #f0f9eb;
    color: #67c23a;
    border-color: #e1f3d8;
}

.verify-msg.error {
    background: #fef0f0;
    color: #f56c6c;
    border-color: #fde2e2;
}

.verify-msg.warning {
    background: #fdf6ec;
    color: #e6a23c;
    border-color: #faecd8;
}

.button-group {
    display: flex;
    gap: 8px;
}

:deep(.large-btn) {
    flex: 1;
    height: 40px;
    font-size: 14px;
    font-weight: 500;
}

.full-btn {
    width: 100%;
}

.full-width {
    width: 100%;
}

:deep(.full-width .el-date-editor) {
    width: 100%;
}

:deep(.full-width .el-input__inner) {
    font-size: 13px;
    padding: 0 8px;
}

.table-wrapper {
    flex-grow: 1;
    margin-top: 8px;
    background: #fff;
    border-radius: 6px;
    overflow: hidden;
}

:deep(.el-table .cell) {
    padding: 8px 6px;
    font-size: 13px;
}

:deep(.el-table th) {
    font-size: 13px;
    padding: 10px 6px;
}

.time-text {
    font-size: 11px;
    color: #909399;
}

.empty-tip {
    flex-grow: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #fff;
    border-radius: 6px;
    margin-top: 8px;
}
</style>
