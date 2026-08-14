import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import print from 'vue3-print-nb'
import axios from 'axios'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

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

// 多个页面会在挂载时并发请求接口（例如考试管理页）。如果 JWT 已过期，
// 每个请求都会进入这里；必须保证同一页面只触发一次登录跳转，避免重复
// window.location.replace 造成页面闪回、窗口反复激活。
const redirectingToLogin = () => Boolean(window.__authRedirectingToLogin)

const redirectToLoginOnce = () => {
  if (redirectingToLogin()) return

  const currentPath = window.location.pathname
  const loginPath = getLoginPath()
  if (currentPath === loginPath || currentPath === `${loginPath}/`) return

  window.__authRedirectingToLogin = true
  clearLoginState()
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

// 部分后台组件直接使用 axios，统一为 Main、pda、system 页面注入共用 JWT。
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')

  // 登录页初始化当前用户时，也要为 /api/auth/me 携带刚获取的 JWT。
  if (token && (isProtectedBackendPage() || isCurrentUserRequest(config))) {
    config.headers = config.headers || {}
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }

  return config
})

axios.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status

    // 其他历史页面的 401 不属于后台 JWT 过期，不清理登录状态，也不跳转。
    if (isProtectedBackendPage() && status === 401) {
      redirectToLoginOnce()
    }

    return Promise.reject(error)
  }
)

const app = createApp(App)

app.use(router)
app.use(print)
app.use(ElementPlus, {
  locale: zhCn
})
app.config.globalProperties.$http = axios

app.mount('#app')

// 注册 PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js')
    .then(() => console.log('PWA 注册成功'))
    .catch(error => console.log('PWA 注册失败', error))
}
