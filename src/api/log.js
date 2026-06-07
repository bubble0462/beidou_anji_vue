import request from '@/utils/request'

// 获取报警记录
export function getAlarmList(deviceId) {
    return request({ url: '/alarm/list', method: 'get', params: { deviceId } })
}
// 获取消息记录 (可传 direction: 1上行, 2下行)
export function getMessageList(deviceId, direction) {
    return request({ url: '/message/list', method: 'get', params: { deviceId, direction } })
}