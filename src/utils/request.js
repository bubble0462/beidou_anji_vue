// src/utils/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const request = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    timeout: 10000
})

// 请求拦截器：发请求前，自动带上 Token
request.interceptors.request.use(config => {
    const token = localStorage.getItem('token')
    if (token) {
        // 标准 Authorization: Bearer 格式
        config.headers['Authorization'] = 'Bearer ' + token
        // TODO: 后端完全迁移到 Bearer Token 后移除此行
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