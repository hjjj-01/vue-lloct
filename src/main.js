import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import print from 'vue3-print-nb'
import axios from 'axios'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

const app = createApp(App)

app.use(router)
app.use(print)
app.use(ElementPlus, {
  locale: zhCn,
})
app.config.globalProperties.$http = axios

app.mount('#app')
// 注册 PWA
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/service-worker.js")
    .then(() => console.log("PWA 注册成功"))
    .catch(err => console.log("PWA 注册失败", err));
}
