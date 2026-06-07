import { ref, onUnmounted } from 'vue'

/**
 * 统一轮询管理 Composable
 * @param {number} defaultInterval - 默认轮询间隔(ms)
 * @returns {Object} { isPolling, start, stop, restart }
 */
export function usePolling(defaultInterval = 3000) {
  const isPolling = ref(false)
  let timer = null

  /**
   * 启动轮询
   * @param {Function} callback - 轮询回调函数
   * @param {number} interval - 轮询间隔(ms)
   */
  const start = (callback, interval = defaultInterval) => {
    if (timer) {
      console.warn('[usePolling] 轮询已在运行，先停止旧轮询')
      stop()
    }

    isPolling.value = true

    // 立即执行一次
    Promise.resolve().then(() => callback()).catch(e => console.error('[usePolling]', e))

    // 定时执行
    timer = setInterval(() => {
      Promise.resolve().then(() => callback()).catch(e => console.error('[usePolling]', e))
    }, interval)
  }

  /**
   * 停止轮询
   */
  const stop = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    isPolling.value = false
  }

  /**
   * 重启轮询
   */
  const restart = (callback, interval = defaultInterval) => {
    stop()
    start(callback, interval)
  }

  // 组件卸载时自动清理
  onUnmounted(() => {
    stop()
  })

  return {
    isPolling,
    start,
    stop,
    restart
  }
}
