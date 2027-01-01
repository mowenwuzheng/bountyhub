<script setup>
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
</script>

<template>
  <el-container class="bh-admin">
    <el-aside width="200px" class="bh-aside">
      <div class="bh-logo">BountyHub 管理后台</div>
      <el-menu router class="bh-side-menu">
        <el-menu-item index="/admin/overview">概览</el-menu-item>
        <el-menu-item index="/admin/categories">分类管理</el-menu-item>
        <el-menu-item index="/admin/users">用户管理</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="bh-topbar">
        <span>管理员：{{ auth.user?.nickname || 'admin' }}</span>
        <el-button text @click="$router.push('/bounties')">返回前台</el-button>
      </el-header>
      <el-main><router-view /></el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.bh-admin {
  height: 100vh;
}
.bh-aside {
  border-right: 1px solid var(--bh-border);
  background: var(--bh-bg-card);
}
.bh-logo {
  font-weight: 700;
  color: var(--bh-color-primary);
  padding: var(--bh-space-md);
}
.bh-side-menu {
  border-right: none;
}
.bh-topbar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--bh-space-md);
  border-bottom: 1px solid var(--bh-border);
  background: var(--bh-bg-card);
}
</style>
