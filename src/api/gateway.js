import request from '@/utils/request'

// 获取岸端基站状态
export function getGatewayStatus() {
    return request({ url: '/gateway/status', method: 'get' })
}

// 设置发送权限
export function setSendPermission(allowSend) {
    return request({ 
        url: '/gateway/setSendPermission', 
        method: 'post', 
        params: { allowSend } // 用 params 发送 query 参数
    })
}
export function rebootGateway() {
    return request({
        url: '/gateway/reboot',
        method: 'post'
    })
}