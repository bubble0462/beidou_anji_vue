<template>
  <div class="page-container">
    <!-- 顶部状态栏 -->
    <GatewayStatusBar
      :gateway="gateway"
      @reboot="handleRebootGateway"
      @permission-change="handlePermissionChange"
    />

    <div class="main-content">
      <!-- 左侧边栏 -->
      <div class="sidebar">
        <DeviceTreePanel
          :tree-data="treeData"
          :selected-device="selectedDevice"
          :fence-list="fenceList"
          @node-click="handleNodeClick"
          @open-message="msgDialogVisible = true"
          @open-fence="openFencePanel"
          @delete-fence="handleDeleteFence"
        />
      </div>

      <div class="right-panel">
        <!-- 地图区域 -->
        <div class="map-wrapper" :style="{ height: showDataPanel ? '65%' : '100%' }">
          <l-map ref="mapRef" :zoom="zoom" :center="center" :min-zoom="3" :max-zoom="20" @click="onMapClick" style="cursor: crosshair;">
            <l-tile-layer url="https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}" :subdomains="['0','1','2','3']" layer-type="base" />

            <l-circle-marker
              v-for="(pt, index) in historyPoints"
              :key="'dot-' + index"
              :lat-lng="pt"
              :radius="4"
              color="#F56C6C"
              fill-color="#F56C6C"
              :fill-opacity="1"
              :weight="1"
            >
              <l-tooltip>历史位置点 #{{ index + 1 }}</l-tooltip>
            </l-circle-marker>

            <l-marker v-if="historyPoints.length > 0" :lat-lng="currentPosition">
              <l-tooltip :options="{ permanent: true, direction: 'top' }">
                <b>{{ selectedDevice?.label || '未知设备' }}</b>
              </l-tooltip>
            </l-marker>

            <template v-for="f in fenceList" :key="f.id">
              <l-polygon v-if="f.type === 2 && f.polygonPoints" :lat-lngs="f.polygonPoints" color="#409EFF" :fill-opacity="0.1">
                <l-popup><b>{{ f.name }}</b><br>多边形区域</l-popup>
              </l-polygon>
              <l-circle v-if="f.type === 1" :lat-lng="[f.centerLat, f.centerLng]" :radius="f.radius" color="#67C23A" :fill-opacity="0.1">
                <l-popup><b>{{ f.name }}</b><br>半径: {{ f.radius }}米</l-popup>
              </l-circle>
            </template>

            <div v-if="drawPanelVisible">
              <l-polygon v-if="fenceForm.shape === 'polygon' && fenceForm.polygonPoints.length > 0" :lat-lngs="fenceForm.polygonPoints" color="#E6A23C" :fill-opacity="0.3" />
              <l-marker v-for="(pt, idx) in fenceForm.polygonPoints" :key="`edit-${idx}`" :lat-lng="pt" />
              <l-circle v-if="fenceForm.shape === 'circle'" :lat-lng="[fenceForm.centerLat, fenceForm.centerLng]" :radius="fenceForm.radius" color="#F56C6C" :fill-opacity="0.2" :dash-array="'10, 10'" />
              <l-marker v-if="fenceForm.shape === 'circle'" :lat-lng="[fenceForm.centerLat, fenceForm.centerLng]" draggable @dragend="onCenterDragEnd" />
            </div>
          </l-map>

          <!-- 数据面板开关 -->
          <div class="toggle-data-btn">
            <el-button type="info" circle icon="ArrowDown" v-if="showDataPanel" @click="showDataPanel = false" />
            <el-button type="info" circle icon="ArrowUp" v-else @click="showDataPanel = true" />
          </div>

          <!-- 围栏绘制面板 -->
          <transition name="el-zoom-in-top">
            <div v-show="drawPanelVisible" class="floating-panel">
              <div class="panel-header">
                <span>绘制电子围栏</span>
                <el-icon class="close-btn" @click="drawPanelVisible = false"><Close /></el-icon>
              </div>
              <div class="panel-body">
                <el-form label-position="top" size="small">
                  <el-form-item label="围栏名称">
                    <el-input v-model="fenceForm.name" placeholder="请输入名称" />
                  </el-form-item>
                  <el-form-item label="形状选择">
                    <el-radio-group v-model="fenceForm.shape" @change="resetFenceDraw">
                      <el-radio-button value="circle">圆形 (自动离散)</el-radio-button>
                      <el-radio-button value="polygon">多边形点选</el-radio-button>
                    </el-radio-group>
                  </el-form-item>

                  <div v-if="fenceForm.shape === 'circle'" class="shape-config">
                    <el-form-item label="管控半径 (米)">
                      <el-input-number v-model="fenceForm.radius" :min="50" :max="999999" :step="100" style="width: 100%;" />
                    </el-form-item>
                    <div class="tips"><el-icon><Pointer /></el-icon> 拖拽地图上的红色标记可移动圆心</div>
                  </div>

                  <div v-if="fenceForm.shape === 'polygon'" class="shape-config">
                    <div class="tips"><el-icon><Pointer /></el-icon> 在地图上点击选取顶点</div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
                      <span style="font-size: 13px; color: #666;">已选: <b>{{ fenceForm.polygonPoints.length }}</b> 个点</span>
                      <el-button size="small" type="danger" plain @click="fenceForm.polygonPoints=[]">清空顶点</el-button>
                    </div>
                  </div>
                </el-form>
              </div>
              <div class="panel-footer">
                <el-button @click="drawPanelVisible = false" size="small">取消</el-button>
                <el-button type="primary" @click="confirmFence" size="small" style="width: 120px;">保存并下发</el-button>
              </div>
            </div>
          </transition>
        </div>

        <!-- 底部数据面板 -->
        <AlarmMessagePanel
          v-show="showDataPanel"
          :alarm-list="alarmList"
          :message-list="messageList"
        />

        <!-- 发送短报文对话框 -->
        <SendMessageDialog
          v-model="msgDialogVisible"
          :device-label="selectedDevice?.label || ''"
          @send="sendMarineMessage"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import "leaflet/dist/leaflet.css";
import { LMap, LTileLayer, LMarker, LPopup, LCircle, LPolygon, LTooltip, LCircleMarker } from "@vue-leaflet/vue-leaflet";
import { ArrowDown, ArrowUp, Close, Pointer } from '@element-plus/icons-vue';

import { getDeviceList, getLatestLocation, getHistoryTrack } from '@/api/device';
import { setFence, getFenceInfo, deleteFence } from '@/api/fence';
import { getGatewayStatus, setSendPermission, rebootGateway } from '@/api/gateway';
import { getAlarmList, getMessageList } from '@/api/log';
import { sendMessage } from '@/api/message';
import { ElMessage, ElMessageBox } from 'element-plus';

// 导入拆分组件
import GatewayStatusBar from './components/GatewayStatusBar.vue';
import DeviceTreePanel from './components/DeviceTreePanel.vue';
import AlarmMessagePanel from './components/AlarmMessagePanel.vue';
import SendMessageDialog from './components/SendMessageDialog.vue';

// 导入轮询管理
import { usePolling } from '@/composables/usePolling';

const { start: startPolling, stop: stopPolling, isPolling } = usePolling(3000);

// --- UI 控制 ---
const showDataPanel = ref(true);

// --- 地图 & 终端数据 ---
const mapRef = ref(null);
const zoom = ref(15);
const center = ref([26.066978, 119.163156]);
const historyPoints = ref([]);
const currentPosition = ref([26.066978, 119.163156]);
const isFirstLocate = ref(true);
const treeData = ref([{ label: '已录入设备', children: [] }]);
const selectedDevice = ref(null);

// --- 网关与日志数据 ---
const gateway = reactive({ localCardId: '获取中...', signalLevel: '未知', allowSend: true });
const alarmList = ref([]);
const messageList = ref([]);

// --- 围栏数据 ---
const fenceList = ref([]);
const drawPanelVisible = ref(false);
const fenceForm = reactive({ name: '', shape: 'circle', radius: 500, centerLat: 39.9042, centerLng: 116.4074, polygonPoints: [] });

// --- 消息发送状态 ---
const msgDialogVisible = ref(false);

// =======================
// API 轮询与数据加载
// =======================
const handleRebootGateway = () => {
  ElMessageBox.confirm(
    '确定要远程重启岸端基站硬件吗？设备将短暂离线。',
    '危险操作警告',
    { type: 'warning' }
  ).then(async () => {
    try {
      await rebootGateway();
      ElMessage.success('重启指令已发送，请等待设备重新上线...');
    } catch (e) {
      ElMessage.error('指令发送失败');
    }
  }).catch(() => { });
};

const fetchGatewayStatus = async () => {
  try {
    const res = await getGatewayStatus();
    if (res.code === 200 && res.data) Object.assign(gateway, res.data);
  } catch (e) { /* 忽略静默错误 */ }
};

const handlePermissionChange = async (val) => {
  try {
    await setSendPermission(val);
    ElMessage.success(val ? '已恢复网关外发功能' : '已强制拦截网关外发');
  } catch (e) { gateway.allowSend = !val; }
};

const loadDeviceTree = async () => {
  const res = await getDeviceList();
  if (res.code === 200) {
    treeData.value[0].children = res.data.map(item => ({
      label: item.name + ` (${item.deviceId})`, deviceId: item.deviceId, status: item.status
    }));
  }
};

const handleNodeClick = (data) => {
  if (data.children) return;
  selectedDevice.value = data;

  historyPoints.value = [];
  currentPosition.value = null;
  isFirstLocate.value = true;

  loadFenceData(data.deviceId);
  fetchHistoryTrack(data.deviceId);
  fetchLocation();
  fetchLogs(data.deviceId);

  // 使用 usePolling 统一管理轮询
  startPolling(() => {
    fetchLocation();
    fetchGatewayStatus();
    fetchLogs(selectedDevice.value.deviceId);
    loadFenceData(selectedDevice.value.deviceId);
  }, 3000);
};

const fetchHistoryTrack = async (deviceId) => {
  try {
    const res = await getHistoryTrack(deviceId);
    if (res.code === 200 && res.data) {
      historyPoints.value = res.data.map(item => [item.lat, item.lng]);
    }
  } catch (e) {
    console.error("获取历史轨迹失败:", e);
  }
};

const fetchLocation = async () => {
  if (!selectedDevice.value) return;
  try {
    const res = await getLatestLocation(selectedDevice.value.deviceId);
    if (res.data) {
      const newPos = [res.data.lat, res.data.lng];
      currentPosition.value = newPos;

      const lastPoint = historyPoints.value.at(-1);
      if (!lastPoint || lastPoint[0] !== newPos[0] || lastPoint[1] !== newPos[1]) {
        historyPoints.value.push(newPos);
      }

      if (mapRef.value && mapRef.value.leafletObject) {
        const map = mapRef.value.leafletObject;
        if (isFirstLocate.value) {
          map.setView(newPos, 16);
          isFirstLocate.value = false;
        } else {
          map.panTo(newPos);
        }
      }
    }
  } catch (e) {
    console.error("获取最新位置失败", e);
  }
};

const fetchLogs = async (deviceId) => {
  getAlarmList(deviceId).then(res => { if (res.code === 200) alarmList.value = res.data; });
  getMessageList(deviceId, null).then(res => { if (res.code === 200) messageList.value = res.data; });
};

// =======================
// 围栏交互逻辑
// =======================
const loadFenceData = async (deviceId) => {
  const res = await getFenceInfo(deviceId);
  if (res.data) {
    fenceList.value = res.data.map(item => {
      if (item.type === 2 && item.pointsJson) {
        try { item.polygonPoints = JSON.parse(item.pointsJson).map(p => [p.lat, p.lng]); } catch (e) { item.polygonPoints = []; }
      }
      return item;
    });
  }
};

const openFencePanel = () => {
  if (!selectedDevice.value) return ElMessage.warning('请先在终端列表选择一个设备');
  fenceForm.name = `安全区域_${fenceList.value.length + 1}`;
  fenceForm.polygonPoints = [];
  if (currentPosition.value) {
    fenceForm.centerLat = currentPosition.value[0];
    fenceForm.centerLng = currentPosition.value[1];
  }
  drawPanelVisible.value = true;
};

const onMapClick = (e) => {
  if (!drawPanelVisible.value) return;
  const latFixed = parseFloat(e.latlng.lat.toFixed(6));
  const lngFixed = parseFloat(e.latlng.lng.toFixed(6));

  if (fenceForm.shape === 'circle') {
    fenceForm.centerLat = latFixed;
    fenceForm.centerLng = lngFixed;
  } else {
    fenceForm.polygonPoints.push([latFixed, lngFixed]);
  }
};

const onCenterDragEnd = (e) => {
  const { lat, lng } = e.target.getLatLng();
  fenceForm.centerLat = parseFloat(lat.toFixed(6));
  fenceForm.centerLng = parseFloat(lng.toFixed(6));
};

const resetFenceDraw = () => {
  if (fenceForm.shape === 'circle' && fenceForm.polygonPoints.length > 0) {
    fenceForm.centerLat = fenceForm.polygonPoints[0][0];
    fenceForm.centerLng = fenceForm.polygonPoints[0][1];
  }
};

const confirmFence = async () => {
  if (fenceForm.shape === 'polygon' && fenceForm.polygonPoints.length < 3) {
    return ElMessage.warning('多边形至少需要3个顶点');
  }

  let pointsJson = null;
  if (fenceForm.shape === 'polygon') {
    const arr = fenceForm.polygonPoints.map(p => ({ lat: p[0], lng: p[1] }));
    pointsJson = JSON.stringify(arr);
  }

  const data = {
    deviceId: selectedDevice.value.deviceId,
    name: fenceForm.name,
    type: fenceForm.shape === 'circle' ? 1 : 2,
    centerLat: fenceForm.centerLat,
    centerLng: fenceForm.centerLng,
    radius: fenceForm.radius,
    pointsJson: pointsJson
  };

  try {
    const res = await setFence(data);
    if (res.code === 200) {
      ElMessage.success('围栏已保存，系统正在下发硬件端');
      drawPanelVisible.value = false;
      loadFenceData(selectedDevice.value.deviceId);
    } else {
      ElMessage.error(res.msg);
    }
  } catch (e) { console.error(e); }
};

const handleDeleteFence = (fenceId) => {
  ElMessageBox.confirm('确定要删除此围栏并同步到硬件吗?', '警告', { type: 'warning' }).then(async () => {
    await deleteFence(fenceId);
    ElMessage.success('删除成功');
    loadFenceData(selectedDevice.value.deviceId);
  }).catch(() => { });
};

// =======================
// 发送短报文逻辑
// =======================
const sendMarineMessage = async (content) => {
  try {
    await sendMessage({
      deviceId: selectedDevice.value.deviceId,
      content: content
    });
    ElMessage.success("报文已加入发射队列！");
    msgDialogVisible.value = false;
  } catch (e) {
    ElMessage.error("发送失败");
  }
};

onMounted(() => {
  loadDeviceTree();
  fetchGatewayStatus();
});
onUnmounted(() => {
  stopPolling();
});
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; height: 100vh; overflow: hidden; background: #f0f2f5; }

.main-content { display: flex; flex: 1; height: calc(100vh - 56px); }

/* 左侧深色侧边栏 */
.sidebar { width: 280px; background: #fff; display: flex; flex-direction: column; border-right: 1px solid #e4e7ed; box-shadow: 2px 0 8px rgba(0,0,0,0.05); z-index: 5; }

/* 右侧主区域 */
.right-panel { flex: 1; display: flex; flex-direction: column; position: relative; background: #e6e8eb; }
.map-wrapper { transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1); position: relative; border-bottom: 1px solid #ddd; }
.toggle-data-btn { position: absolute; bottom: 20px; right: 20px; z-index: 999; box-shadow: 0 4px 12px rgba(0,0,0,0.15); border-radius: 50%; }

/* 悬浮面板的样式 */
.floating-panel {
  position: absolute;
  top: 20px;
  left: 20px;
  width: 320px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  z-index: 1000;
  overflow: hidden;
  border: 1px solid rgba(0,0,0,0.05);
}
.panel-header { background: linear-gradient(135deg, #409EFF, #3a8ee6); color: white; padding: 12px 20px; font-weight: bold; font-size: 15px; display: flex; justify-content: space-between; align-items: center; }
.close-btn { cursor: pointer; font-size: 18px; transition: transform 0.3s; }
.close-btn:hover { transform: rotate(90deg); }
.panel-body { padding: 20px; }
.shape-config { background: #f8f9fa; padding: 15px; border-radius: 8px; margin-top: 15px; border: 1px dashed #dcdfe6; }
.tips { font-size: 12px; color: #E6A23C; display: flex; align-items: center; gap: 5px; }
.panel-footer { padding: 15px 20px; background: #fafafa; border-top: 1px solid #ebeef5; display: flex; justify-content: flex-end; gap: 10px; }
</style>
