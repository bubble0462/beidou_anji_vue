<template>
  <div class="app-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>设备列表</span>
          <el-button type="primary" icon="Plus" @click="handleAdd">新增设备</el-button>
        </div>
      </template>

      <!-- 表格区域 -->
      <el-table :data="tableData" border style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="deviceId" label="北斗卡号/设备ID" width="180" />
        <el-table-column prop="name" label="设备名称" />
        <el-table-column prop="owner" label="持机人" width="120" />
        <el-table-column prop="phone" label="联系电话" width="150" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === 1 ? 'success' : 'info'">
              {{ scope.row.status === 1 ? '在线' : '离线' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="lastActiveTime" label="最后活跃时间" width="180" />
      </el-table>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" title="新增设备" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="北斗卡号">
          <el-input v-model="form.deviceId" placeholder="请输入硬件ID" />
        </el-form-item>
        <el-form-item label="设备名称">
          <el-input v-model="form.name" placeholder="例如：1号抢险车" />
        </el-form-item>
        <el-form-item label="持机人">
          <el-input v-model="form.owner" />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="form.phone" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getDeviceList, saveDevice } from '@/api/device'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const tableData = ref([])
const dialogVisible = ref(false)
const form = ref({
  deviceId: '',
  name: '',
  owner: '',
  phone: ''
})

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    const res = await getDeviceList()
    tableData.value = res.data
  } finally {
    loading.value = false
  }
}

// 点击新增
const handleAdd = () => {
  form.value = { deviceId: '', name: '', owner: '', phone: '' }
  dialogVisible.value = true
}

// 提交保存
const submitForm = async () => {
  if(!form.value.deviceId) return ElMessage.warning('请输入北斗卡号')
  
  await saveDevice(form.value)
  ElMessage.success('保存成功')
  dialogVisible.value = false
  loadData() // 刷新列表
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>