<template>
  <div class="data-panel">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="越界报警记录" name="alarms">
        <el-table :data="alarmList" height="220" size="small" stripe border>
          <el-table-column prop="alarmTime" label="报警时间" width="160" />
          <el-table-column prop="deviceId" label="终端卡号" width="120" />
          <el-table-column prop="fenceName" label="围栏名称" width="160">
            <template #default="{row}">
              <el-tag
                v-if="row.fenceName"
                type="primary"
                round
                style="display: inline-flex; align-items: center; height: 26px; padding: 0 12px; border: none; font-weight: 500;"
              >
                <span>{{ row.fenceName }}</span>
              </el-tag>
              <el-tag
                v-else
                type="info"
                effect="plain"
                round
                style="display: inline-flex; align-items: center; height: 24px; border-style: dashed; color: #909399;"
              >
                <el-icon style="margin-right: 4px;"><Delete /></el-icon>
                <span style="font-size: 12px;">已失效/删除</span>
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="alarmType" label="报警类型" width="120">
            <template #default="{row}">
              <el-tag :type="row.alarmType === 'enter_fence' ? 'warning' : 'danger'" effect="dark">
                {{ row.alarmType === 'enter_fence' ? '驶入警告' : '越界警告' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="发生坐标 (经纬度)">
            <template #default="{row}">{{ row.lng }}, {{ row.lat }}</template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="短报文收发日志" name="messages">
        <el-table :data="messageList" height="220" size="small" stripe border>
          <el-table-column prop="createTime" label="时间" width="160" />
          <el-table-column prop="direction" label="方向" width="100">
            <template #default="{row}">
              <el-tag :type="row.direction === 1 ? 'success' : 'primary'">
                {{ row.direction === 1 ? '接收(上行)' : '发送(下行)' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="content" label="报文内容" />
        </el-table>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Delete } from '@element-plus/icons-vue'

defineProps({
  alarmList: Array,
  messageList: Array
})

const activeTab = ref('alarms')
</script>

<style scoped>
.data-panel { flex: 1; background: #fff; padding: 0 15px; overflow: hidden; display: flex; flex-direction: column;}
.data-panel :deep(.el-tabs__content) { flex: 1; overflow-y: auto; padding: 10px 0; }
</style>
