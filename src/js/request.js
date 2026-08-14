import axios from 'axios'
import { ElMessage } from 'element-plus'

const isPathUnder = (currentPath, basePath) => (
    currentPath === basePath || currentPath.startsWith(`${basePath}/`)
)

const isProtectedBackendPage = () => {
    const currentPath = window.location.pathname
    const isSystemLoginPage = currentPath === '/system/login'
        || currentPath === '/system/login/'

    return isPathUnder(currentPath, '/Main')
        || isPathUnder(currentPath, '/pda')
        || (isPathUnder(currentPath, '/system') && !isSystemLoginPage)
}

const isCurrentUserRequest = (config = {}) => {
    const requestUrl = config.url || ''
    return /\/api\/auth\/me(?:\?|$)/.test(requestUrl)
}

const clearLoginState = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('nickname')
    localStorage.removeItem('userId')
    localStorage.removeItem('userName')
    localStorage.removeItem('permissions')
}

// 一个页面可能同时发起多个请求；JWT 失效时只允许第一个请求触发提示和
// 跳转，避免重复弹框/replace 让浏览器窗口出现闪回或反复抢焦点。
const redirectToLoginOnce = () => {
    if (window.__authRedirectingToLogin) return

    const currentPath = window.location.pathname
    const loginPath = getLoginPath()
    if (currentPath === loginPath || currentPath === `${loginPath}/`) return

    window.__authRedirectingToLogin = true
    clearLoginState()
    // 使用非模态提示，避免 MessageBox 自动聚焦确认按钮后再次抢回窗口焦点。
    ElMessage.error('登录已过期，请重新登录')
    window.location.replace(loginPath)
}

const getLoginPath = () => {
    const currentPath = window.location.pathname

    if (currentPath.startsWith('/system')) {
        return '/system/login'
    }

    if (currentPath.startsWith('/pda')) {
        return '/PdaLogin'
    }

    return '/login'
}

const service = axios.create({
    baseURL: 'https://www.lspuda.top',
    // baseURL: 'http://localhost:8080',
    timeout: 10000
})

service.interceptors.request.use(
    config => {
        const token = localStorage.getItem('token')

        // 只有 Main、pda、system 后台页面发送 JWT。
        // 登录页初始化当前用户时，也要为 /api/auth/me 携带刚获取的 JWT。
        if (token && (isProtectedBackendPage() || isCurrentUserRequest(config))) {
            config.headers = config.headers || {}
            config.headers.Authorization = `Bearer ${token}`
        }

        return config
    },
    error => Promise.reject(error)
)

service.interceptors.response.use(
    response => response,
    error => {
        const status = error.response?.status

        // 未受保护的历史页面即使返回 401，也不能被当成后台 JWT 过期处理。
        if (isProtectedBackendPage() && status === 401) {
            redirectToLoginOnce()
        } else if (isProtectedBackendPage() && status === 403) {
            ElMessage.error('当前用户没有访问该功能的权限')
        }

        return Promise.reject(error)
    }
)

export default service
