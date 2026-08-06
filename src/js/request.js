import axios from 'axios';
import { ElMessage,ElMessageBox } from 'element-plus';

// 创建 axios 实例
const service = axios.create({
    // baseURL: 'http://localhost:8080', 
    baseURL: 'https://www.lspuda.top', 
    timeout: 10000
});

service.interceptors.request.use(
    config => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = 'Bearer ' + token;
        }
        return config;
    },
    error => {
        return Promise.reject(error);
    }
);

service.interceptors.response.use(
    response => response,
    error => {
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            const currentPath = window.location.pathname;
            // 决定跳转到哪个登录页
            let loginPath = '/login';        
            if (currentPath.startsWith('/pda')) {
                loginPath = '/PdaLogin';     
            }
            ElMessageBox.alert('登录已过期，请重新登录', '提示', {
                confirmButtonText: '确定',
            }).then(() => {
                localStorage.removeItem('token');
                window.location.replace(loginPath);
            }).catch(() => {
                localStorage.removeItem('token');
                window.location.replace(loginPath);
            });
        }
        return Promise.reject(error);
    }
);

export default service;