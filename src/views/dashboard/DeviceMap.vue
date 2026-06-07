<template>
  <div class="page-container">
    
    <!-- 🌟 顶部岸端基站状态栏 -->
    <div class="gateway-header">
      <div class="brand">
        <el-icon style="margin-right: 8px;"><Connection /></el-icon>
        北斗岸基综合网关指挥台
      </div>
        <div class="gateway-actions">
        <!-- 🌟 新增：重启按钮 -->
        <el-button type="danger" plain icon="Refresh" size="small" @click="handleRebootGateway ">
          重启岸端基站
        </el-button>
        <div class="switch-wrapper">
          <!-- ... (外发权限开关) ... -->
        </div>
      </div>
      <div class="gateway-status">
        <el-tag type="info" effect="dark" round>本地基站卡号: {{ gateway.localCardId }}</el-tag>
        <el-tag :type="gateway.signalLevel.includes('good') ? 'success' : 'danger'" effect="dark" round style="margin: 0 15px;">
          信号状态: {{ gateway.signalLevel }}
        </el-tag>
        <div class="switch-wrapper">
          <span style="font-size: 13px; margin-right: 8px;">外发权限</span>
          <el-switch 
            v-model="gateway.allowSend" 
            active-text="开启" inactive-text="拦截"
            inline-prompt
            style="--el-switch-on-color: #13ce66; --el-switch-off-color: #ff4949"
            @change="handlePermissionChange"
          />
        </div>
      </div>
    </div>

      <div class="main-content">
      <div class="sidebar">
        <el-tabs v-model="leftTab" class="custom-tabs">
          <el-tab-pane label="终端列表" name="devices">
            <div class="tree-wrapper">
              <el-tree :data="treeData" :props="defaultProps" default-expand-all highlight-current @node-click="handleNodeClick">
                <template #default="{ node, data }">
                  <span class="custom-tree-node">
                    <el-icon v-if="data.children"><Folder /></el-icon>
                    <el-icon v-else :color="data.status===1 ? '#67C23A' : '#909399'"><Platform /></el-icon>
                    <span style="margin-left: 8px">{{ node.label }}</span>
                  </span>
                </template>
              </el-tree>
            </div>
            
            <!-- 🌟 新增：针对选中终端的操作按钮组 -->
            <div class="sidebar-footer" v-if="selectedDevice">
              <el-button type="primary" size="small" icon="ChatDotRound" style="width: 100%; margin-bottom: 8px;" @click="msgDialogVisible = true">
                发送短报文 (对讲)
              </el-button>
              <el-button type="warning" size="small" icon="Location" style="width: 100%; margin-left: 0;" @click="openFencePanel">
                配置电子围栏
              </el-button>
            </div>
          </el-tab-pane>
          
          <el-tab-pane label="围栏管理" name="fences" :disabled="!selectedDevice">
            <div style="padding: 15px;">
              <el-button type="primary" icon="Location" style="width: 100%; margin-bottom: 15px;" @click="openFencePanel">添加新围栏</el-button>
              
              <div class="fence-list">
                <el-card v-for="f in fenceList" :key="f.id" shadow="hover" class="fence-card" :body-style="{ padding: '12px' }">
                  <div class="fence-card-header">
                    <span class="fence-name"><el-icon color="#67C23A"><LocationInformation /></el-icon> {{ f.name }}</span>
                    <el-button type="danger" link icon="Delete" @click="handleDeleteFence(f.id)"></el-button>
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
      </div>

       <div class="right-panel">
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
          <!-- 数据面板开关按钮 -->
          <div class="toggle-data-btn">
             <el-button type="info" circle icon="ArrowDown" v-if="showDataPanel" @click="showDataPanel = false" />
             <el-button type="info" circle icon="ArrowUp" v-else @click="showDataPanel = true" />
          </div>

          <!-- 🌟 新增：悬浮的围栏配置面板 (不遮挡地图) 🌟 -->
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
                      <el-radio-button value="circle">📍 圆形 (自动离散)</el-radio-button>
                      <el-radio-button value="polygon">🗺️ 多边形点选</el-radio-button>
                    </el-radio-group>
                  </el-form-item>

                  <div v-if="fenceForm.shape === 'circle'" class="shape-config">
                    <el-form-item label="管控半径 (米)">
                      <!-- 🌟 升级：把 slider 换成 input-number，允许输入几十万米 🌟 -->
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

        <!-- 底部数据台 (报警与收发记录) -->
        <div class="data-panel" v-show="showDataPanel">
          <el-tabs v-model="dataTab">
            <el-tab-pane label="🚨 越界报警记录" name="alarms">
              <el-table :data="alarmList" height="220" size="small" stripe border>
                <el-table-column prop="alarmTime" label="报警时间" width="160" />
                <el-table-column prop="deviceId" label="终端卡号" width="120" />
                <el-table-column prop="fenceName" label="围栏名称" width="160">
                <template #default="{row}">
                  
                  <!-- 正常存在的围栏：淡蓝色底 + 圆角胶囊 + 完美居中 -->
                  <el-tag 
                    v-if="row.fenceName" 
                    type="primary" 
                    round
                    style="display: inline-flex; align-items: center; height: 26px; padding: 0 12px; border: none; font-weight: 500;"
                  >
                    <el-icon style="margin-right: 4px; font-size: 14px;"></el-icon>
                    <span>{{ row.fenceName }}</span>
                  </el-tag>
                  
                  <!-- 已删除/失效的围栏：灰色虚线框 -->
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
            
            <el-tab-pane label="✉️ 短报文收发日志" name="messages">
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
        <el-dialog v-model="msgDialogVisible" title="下发北斗短报文" width="400px">
      <el-form label-position="top">
        <el-form-item label="接收终端">
          <el-input :value="selectedDevice ? selectedDevice.label : ''" disabled />
        </el-form-item>
        <el-form-item label="报文内容">
          <el-input type="textarea" v-model="msgContent" rows="4" placeholder="请输入要发送给海上设备的文本内容..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="msgDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="sendMarineMessage">发射入轨 🚀</el-button>
        </span>
      </template>
    </el-dialog>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue';

// 🌟 修复1：引入 Leaflet 核心 CSS，解决地图乱码
import "leaflet/dist/leaflet.css"; 
// 🌟 修复2：补上 LTooltip
import { LMap, LTileLayer, LMarker, LPopup, LPolyline, LCircle, LPolygon, LTooltip, LCircleMarker } from "@vue-leaflet/vue-leaflet";

// 🌟 修复3：引入页面用到的所有图标 (如果你配置了自动引入，这部分可以忽略)
import { Folder, Platform, Connection, LocationInformation, ArrowDown, ArrowUp, Close, Pointer, ChatDotRound, Location, Delete } from '@element-plus/icons-vue';

// 接口导入 (请确保这些文件你已经建好了)
import { getDeviceList, getLatestLocation,getHistoryTrack } from '@/api/device';
import { setFence, getFenceInfo, deleteFence } from '@/api/fence';
import { getGatewayStatus, setSendPermission,rebootGateway } from '@/api/gateway';
import { getAlarmList, getMessageList } from '@/api/log';

// 🌟 修复4：引入我们马上要写的发消息 API
import { sendMessage } from '@/api/message'; 
import { ElMessage, ElMessageBox } from 'element-plus';


// --- UI 控制 ---
const leftTab = ref('devices');
const showDataPanel = ref(true);
const dataTab = ref('alarms');

// --- 地图 & 终端数据 ---
const mapRef = ref(null);
const zoom = ref(15);
const center = ref([26.066978, 119.163156]); 
const historyPoints = ref([]); 
const currentPosition = ref([26.066978, 119.163156]); 
const isFirstLocate = ref(true); // 🌟 新增：用来记录当前是否为切换设备后的“初次定位”
const treeData = ref([{ label: '已录入设备', children: [] }]);
const defaultProps = { children: 'children', label: 'label' };
const selectedDevice = ref(null);

// --- 网关与日志数据 ---
const gateway = reactive({ localCardId: '获取中...', signalLevel: '未知', allowSend: true });
const alarmList = ref([]);
const messageList = ref([]);

// --- 围栏数据 ---
const fenceList = ref([]);
const drawPanelVisible = ref(false);
const fenceForm = reactive({ name: '', shape: 'circle', radius: 500, centerLat: 39.9042, centerLng: 116.4074, polygonPoints:[] });

let pollTimer = null;

// --- 消息发送状态 ---
const msgDialogVisible = ref(false);
const msgContent = ref('');

// =======================
// 📡 API 轮询与数据加载
// =======================
// 🌟 新增：重启按钮的点击事件处理
const handleRebootGateway  = () => {
  ElMessageBox.confirm(
    '确定要远程重启岸端基站硬件吗？设备将短暂离线。',
    '危险操作警告',
    { type: 'warning' }
  ).then(async () => {
    try {
      await rebootGateway(); // 调用后端 API
      ElMessage.success('重启指令已发送，请等待设备重新上线...');
    } catch(e) {
      ElMessage.error('指令发送失败');
    }
  }).catch(() => {});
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
  leftTab.value = 'fences'; 
  
  historyPoints.value = [];
  currentPosition.value = null;
  
  isFirstLocate.value = true; // 🌟 修复：每次点击新设备时，重置初次定位状态，让它可以飞一次视角

  loadFenceData(data.deviceId);
  fetchHistoryTrack(data.deviceId); 
  fetchLocation(); 
  fetchLogs(data.deviceId); 

  if (!pollTimer) {
    pollTimer = setInterval(() => {
      fetchLocation();
      fetchGatewayStatus(); 
      fetchLogs(selectedDevice.value.deviceId);
      loadFenceData(selectedDevice.value.deviceId); 
    }, 3000); 
  }
};

const fetchHistoryTrack = async (deviceId) => {
  try {
    // 🌟 换成你真正的后端接口
    const res = await getHistoryTrack(deviceId);
    if (res.code === 200 && res.data) {
      // 将后端返回的数组，转换为 Leaflet 认识的 [[lat, lng], [lat, lng]] 格式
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
      
      // 取出数组最后一个点进行对比，如果坐标变化了，才推入新点画线
      const lastPoint = historyPoints.value.at(-1);
      if (!lastPoint || lastPoint[0] !== newPos[0] || lastPoint[1] !== newPos[1]) {
         historyPoints.value.push(newPos);
      }
      
      // 🌟 核心修复：地图视角跟随逻辑
      if (mapRef.value && mapRef.value.leafletObject) {
        const map = mapRef.value.leafletObject;
        
        if (isFirstLocate.value) {
          // 场景 A：刚切换到该设备，强行把视角“飞”过去，并设置清晰的缩放级别
          map.setView(newPos, 16);
          isFirstLocate.value = false; // 标记完毕，后续不再强行 setView
        } else {
          // 场景 B：设备正在移动中（3秒轮询）
          // 🌟 做法1：画面平滑跟随船只移动（panTo），但【绝不】改变用户当前鼠标滚动的缩放大小！
          map.panTo(newPos);

          // 🌟 做法2 (如果连 panTo 都觉得烦，想自由看别的区域)：
          // 直接把上面的 map.panTo(newPos) 删掉，地图视角就不会动了，只有红点会自己往前走
        }
      }
    }
  } catch (e) {
    console.error("获取最新位置失败", e);
  }
};

const fetchLogs = async (deviceId) => {
  getAlarmList(deviceId).then(res => { if(res.code===200) alarmList.value = res.data; });
  getMessageList(deviceId, null).then(res => { if(res.code===200) messageList.value = res.data; });
};

// =======================
// 🛡️ 围栏交互逻辑
// =======================

const loadFenceData = async (deviceId) => {
  const res = await getFenceInfo(deviceId);
  if (res.data) {
     fenceList.value = res.data.map(item => {
         if(item.type === 2 && item.pointsJson) {
            try { item.polygonPoints = JSON.parse(item.pointsJson).map(p => [p.lat, p.lng]); } catch(e) { item.polygonPoints =[]; }
         }
         return item;
     });
  }
};

const openFencePanel = () => {
  if (!selectedDevice.value) return ElMessage.warning('请先在终端列表选择一个设备');
  fenceForm.name = `安全区域_${fenceList.value.length + 1}`;
  fenceForm.polygonPoints =[];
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
      const arr = fenceForm.polygonPoints.map(p => ({lat: p[0], lng: p[1]}));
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
    if(res.code === 200) {
        ElMessage.success('围栏已保存，系统正在下发硬件端');
        drawPanelVisible.value = false;
        loadFenceData(selectedDevice.value.deviceId);
    } else {
        ElMessage.error(res.msg);
    }
  } catch(e) { console.error(e); }
};

const handleDeleteFence = (fenceId) => {
  ElMessageBox.confirm('确定要删除此围栏并同步到硬件吗?', '警告', { type: 'warning' }).then(async () => {
    await deleteFence(fenceId); 
    ElMessage.success('删除成功');
    loadFenceData(selectedDevice.value.deviceId);
  }).catch(()=>{});
};

// =======================
// 💬 发送短报文逻辑
// =======================
const sendMarineMessage = async () => {
    if (!msgContent.value) return ElMessage.warning("内容不能为空");
    
    try {
        // 调用发送接口
        await sendMessage({
            deviceId: selectedDevice.value.deviceId,
            content: msgContent.value
        });
        ElMessage.success("报文已加入发射队列！");
        msgDialogVisible.value = false;
        msgContent.value = '';
    } catch(e) { 
        ElMessage.error("发送失败");
    }
};

onMounted(() => { 
  loadDeviceTree(); 
  fetchGatewayStatus(); 
});
onUnmounted(() => { if(pollTimer) clearInterval(pollTimer); });
</script>

<style scoped>
/* 🌟 新增：侧边栏底部的操作区样式 */
.sidebar-footer { padding: 15px; border-top: 1px solid #ebeef5; background: #fafafa; }
/* 样式保留你的深色系和布局 */
.page-container { display: flex; flex-direction: column; height: 100vh; overflow: hidden; background: #f0f2f5;}

/* 顶部炫酷导航栏 */
.gateway-header { 
  height: 56px; background: #1e222d; color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; box-shadow: 0 2px 10px rgba(0,0,0,0.15); z-index: 10;
}
.gateway-header .brand { font-size: 18px; font-weight: 600; display: flex; align-items: center;}
.gateway-status { display: flex; align-items: center; }
.switch-wrapper { display: flex; align-items: center; margin-left: 20px; background: rgba(255,255,255,0.1); padding: 4px 12px; border-radius: 20px;}

.main-content { display: flex; flex: 1; height: calc(100vh - 56px); }

/* 左侧深色侧边栏 */
.sidebar { width: 280px; background: #fff; display: flex; flex-direction: column; border-right: 1px solid #e4e7ed; box-shadow: 2px 0 8px rgba(0,0,0,0.05); z-index: 5;}
.custom-tabs :deep(.el-tabs__header) { margin: 0; background: #f5f7fa; }
.custom-tabs :deep(.el-tabs__item.is-active) { background: #fff; font-weight: bold; border-bottom-color: transparent;}
.tree-wrapper { padding: 15px 10px; }
.fence-list { overflow-y: auto; max-height: calc(100vh - 180px); }
.fence-card { margin-bottom: 12px; border-radius: 6px; border: 1px solid #ebeef5; transition: all 0.3s;}
.fence-card:hover { border-color: #409EFF; }
.fence-card-header { display: flex; justify-content: space-between; align-items: center; font-weight: bold; font-size: 14px;}
.fence-name { display: flex; align-items: center; gap: 5px; color: #303133;}
.fence-info { font-size: 12px; color: #909399; margin-top: 8px; }

/* 右侧主区域 */
.right-panel { flex: 1; display: flex; flex-direction: column; position: relative; background: #e6e8eb;}
.map-wrapper { transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1); position: relative; border-bottom: 1px solid #ddd;}
.toggle-data-btn { position: absolute; bottom: 20px; right: 20px; z-index: 999; box-shadow: 0 4px 12px rgba(0,0,0,0.15); border-radius: 50%;}

/* 🌟 核心：悬浮面板的样式，绝对不遮挡，极其优雅 🌟 */
.floating-panel {
  position: absolute;
  top: 20px; 
  left: 20px; /* 改到左边，因为右边可能有缩放按钮 */
  width: 320px; 
  background: rgba(255, 255, 255, 0.95); 
  backdrop-filter: blur(10px);
  border-radius: 12px; 
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  z-index: 1000; 
  overflow: hidden;
  border: 1px solid rgba(0,0,0,0.05);
}
.panel-header { background: linear-gradient(135deg, #409EFF, #3a8ee6); color: white; padding: 12px 20px; font-weight: bold; font-size: 15px; display: flex; justify-content: space-between; align-items: center;}
.close-btn { cursor: pointer; font-size: 18px; transition: transform 0.3s;}
.close-btn:hover { transform: rotate(90deg); }
.panel-body { padding: 20px; }
.shape-config { background: #f8f9fa; padding: 15px; border-radius: 8px; margin-top: 15px; border: 1px dashed #dcdfe6;}
.tips { font-size: 12px; color: #E6A23C; display: flex; align-items: center; gap: 5px;}
.panel-footer { padding: 15px 20px; background: #fafafa; border-top: 1px solid #ebeef5; display: flex; justify-content: flex-end; gap: 10px;}

/* 底部数据面板 */
.data-panel { flex: 1; background: #fff; padding: 0 15px; overflow: hidden; display: flex; flex-direction: column;}
.data-panel :deep(.el-tabs__content) { flex: 1; overflow-y: auto; padding: 10px 0; }
</style>