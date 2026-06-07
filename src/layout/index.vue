<!-- src/layout/index.vue -->
<template>
  <el-container class="layout-container">
    <el-aside width="200px">
      <div class="logo">北斗监控系统</div>
      <el-menu default-active="/dashboard" router>
        <el-menu-item index="/dashboard">
          <el-icon><Monitor /></el-icon>
          <span>实时监控</span>
        </el-menu-item>
        <el-menu-item index="/device-manage">
          <el-icon><Setting /></el-icon>
          <span>设备管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header>
        <div>欢迎您，{{ username }}</div>
        <el-button type="danger" link @click="logout">退出登录</el-button>
      </el-header>
      <el-main>
        <!-- 子页面会在这里显示 -->
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
const router = useRouter()

const username = computed(() => {
  try {
    const token = localStorage.getItem('token')
    if (!token) return '用户'
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.username || '用户'
  } catch {
    return '用户'
  }
})

const logout = () => {
  localStorage.removeItem('token')
  router.push('/login')
}
</script>

<style scoped>
.layout-container { height: 100%; }
.el-aside { background-color: #304156; }
.logo {
  height: 60px;
  line-height: 60px;
  text-align: center;
  color: #fff;
  font-size: 18px;
  background-color: #2b2f3a;
}
.el-menu { background-color: #304156; border-right: none; }
.el-menu-item { color: #bfcbd9; }
.el-menu-item.is-active { color: #409eff; }
.el-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0,21,41,.08);
}
.el-main { background-color: #f0f2f5; padding: 20px; }
</style>