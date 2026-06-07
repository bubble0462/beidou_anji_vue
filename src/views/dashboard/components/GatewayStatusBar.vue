<template>
  <div class="gateway-header">
    <div class="brand">
      <el-icon style="margin-right: 8px;"><Connection /></el-icon>
      北斗岸基综合网关指挥台
    </div>
    <div class="gateway-actions">
      <el-button type="danger" plain icon="Refresh" size="small" @click="$emit('reboot')">
        重启岸端基站
      </el-button>
    </div>
    <div class="gateway-status">
      <el-tag type="info" effect="dark" round>本地基站卡号: {{ gateway.localCardId }}</el-tag>
      <el-tag :type="gateway.signalLevel.includes('good') ? 'success' : 'danger'" effect="dark" round style="margin: 0 15px;">
        信号状态: {{ gateway.signalLevel }}
      </el-tag>
      <div class="switch-wrapper">
        <span style="font-size: 13px; margin-right: 8px;">外发权限</span>
        <el-switch
          :model-value="gateway.allowSend"
          active-text="开启" inactive-text="拦截"
          inline-prompt
          style="--el-switch-on-color: #13ce66; --el-switch-off-color: #ff4949"
          @change="$emit('permission-change', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { Connection, Refresh } from '@element-plus/icons-vue'

defineProps({
  gateway: { type: Object, required: true }
})

defineEmits(['reboot', 'permission-change'])
</script>

<style scoped>
.gateway-header {
  height: 56px; background: #1e222d; color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; box-shadow: 0 2px 10px rgba(0,0,0,0.15); z-index: 10;
}
.gateway-header .brand { font-size: 18px; font-weight: 600; display: flex; align-items: center;}
.gateway-status { display: flex; align-items: center; }
.switch-wrapper { display: flex; align-items: center; margin-left: 20px; background: rgba(255,255,255,0.1); padding: 4px 12px; border-radius: 20px;}
</style>
