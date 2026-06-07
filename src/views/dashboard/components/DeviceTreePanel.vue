<template>
  <el-tabs v-model="activeTab" class="custom-tabs">
    <!-- 终端列表 -->
    <el-tab-pane label="终端列表" name="devices">
      <div class="tree-wrapper">
        <el-tree :data="treeData" :props="defaultProps" default-expand-all highlight-current @node-click="$emit('node-click', $event)">
          <template #default="{ node, data }">
            <span class="custom-tree-node">
              <el-icon v-if="data.children"><Folder /></el-icon>
              <el-icon v-else :color="data.status===1 ? '#67C23A' : '#909399'"><Platform /></el-icon>
              <span style="margin-left: 8px">{{ node.label }}</span>
            </span>
          </template>
        </el-tree>
      </div>

      <div class="sidebar-footer" v-if="selectedDevice">
        <el-button type="primary" size="small" icon="ChatDotRound" style="width: 100%; margin-bottom: 8px;" @click="$emit('open-message')">
          发送短报文 (对讲)
        </el-button>
        <el-button type="warning" size="small" icon="Location" style="width: 100%; margin-left: 0;" @click="$emit('open-fence')">
          配置电子围栏
        </el-button>
      </div>
    </el-tab-pane>

    <el-tab-pane label="围栏管理" name="fences" :disabled="!selectedDevice">
      <div style="padding: 15px;">
        <el-button type="primary" icon="Location" style="width: 100%; margin-bottom: 15px;" @click="$emit('open-fence')">添加新围栏</el-button>

        <div class="fence-list">
          <el-card v-for="f in fenceList" :key="f.id" shadow="hover" class="fence-card" :body-style="{ padding: '12px' }">
            <div class="fence-card-header">
              <span class="fence-name">
                <el-icon color="#67C23A"><LocationInformation /></el-icon> {{ f.name }}
              </span>
              <el-button type="danger" link icon="Delete" @click="$emit('delete-fence', f.id)"></el-button>
            </div>
            <div class="fence-info">
              形状: {{ f.type === 1 ? '圆形' : '多边形' }}
              <el-tag size="small" type="success" style="float: right;" v-if="f.syncStatus===1">已生效</el-tag>
              <el-tag size="small" type="warning" style="float: right;" v-else>待同步</el-tag>
            </div>
          </el-card>
        </div>
        <el-empty v-if="fenceList.length === 0" description="请先在地图上绘制围栏" :image-size="80" />
      </div>
    </el-tab-pane>
  </el-tabs>
</template>

<script setup>
import { ref } from 'vue'
import { Folder, Platform, Location, LocationInformation, ChatDotRound, Delete } from '@element-plus/icons-vue'

defineProps({
  treeData: Array,
  selectedDevice: Object,
  fenceList: Array
})

defineEmits(['node-click', 'open-message', 'open-fence', 'delete-fence'])

const defaultProps = { children: 'children', label: 'label' }
const activeTab = ref('devices')
</script>

<style scoped>
.custom-tabs :deep(.el-tabs__header) { margin: 0; background: #f5f7fa; }
.custom-tabs :deep(.el-tabs__item.is-active) { background: #fff; font-weight: bold; border-bottom-color: transparent;}
.tree-wrapper { padding: 15px 10px; }
.sidebar-footer { padding: 15px; border-top: 1px solid #ebeef5; background: #fafafa; }
.fence-list { overflow-y: auto; max-height: calc(100vh - 180px); }
.fence-card { margin-bottom: 12px; border-radius: 6px; border: 1px solid #ebeef5; transition: all 0.3s;}
.fence-card:hover { border-color: #409EFF; }
.fence-card-header { display: flex; justify-content: space-between; align-items: center; font-weight: bold; font-size: 14px;}
.fence-name { display: flex; align-items: center; gap: 5px; color: #303133;}
.fence-info { font-size: 12px; color: #909399; margin-top: 8px; }
</style>
