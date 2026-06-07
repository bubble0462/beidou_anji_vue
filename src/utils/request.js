// src/utils/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const request = axios.create({
    // baseURL 在 Task 7 中会改为环境变量配置
    baseURL: 'http://localhost:8080/api',
    timeout: 10000
})

// 请求拦截器：发请求前，自动带上 Token
request.interceptors.request.use(config => {
    const token = localStorage.getItem('token')
    if (token) {
        // 优先使用标准 Authorization: Bearer 格式
        config.headers['Authorization'] = 'Bearer ' + token
        // 兼容旧版后端（同时保留 token header）
        config.headers['token'] = token
    }
    return config
})

// 响应拦截器：后端返回401时，自动踢回登录页
request.interceptors.response.use(
    response => {
        const res = response.data
        if (res.code !== 200) {
            ElMessage.error(res.msg || '系统错误')
            if (res.code === 401) { // 未登录或令牌失效
                localStorage.removeItem('token')
                router.push('/login')
            }
            return Promise.reject(new Error(res.msg))
        }
        return res
    },
    error => {
        ElMessage.error('网络错误: ' + error.message)
        return Promise.reject(error)
    }
)

export default request