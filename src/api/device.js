import request from '@/utils/request'

// 获取设备列表
export function getDeviceList() {
    return request({
        url: '/device/list',
        method: 'get'
    })
}

// 添加/修改设备
export function saveDevice(data) {
    return request({
        url: '/device/add', // 对应后端 Controller 的路径
        method: 'post',
        data
    })
}

// 获取最新位置 (地图用)
export function getLatestLocation(deviceId) {
    return request({
        url: '/location/latest',
        method: 'get',
        params: { deviceId }
    })
}

export function getHistoryTrack(deviceId) {
  return request({
    url: '/location/history',
    method: 'get',
    params: { deviceId }
  })
}