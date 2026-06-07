import request from '@/utils/request'

export function getFenceInfo(deviceId) {
    return request({ url: '/fence/info', method: 'get', params: { deviceId } })
}
export function setFence(data) {
    return request({ url: '/fence/set', method: 'post', data })
}
// 新增：删除围栏
export function deleteFence(id) {
    return request({ url: '/fence/delete', method: 'post', params: { id: id } }) 
    // 或者简写为 params: { id }
}