<script setup>
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
</script>

<template>
  <el-container class="bh-public">
    <el-header class="bh-header">
      <div class="bh-header-inner">
        <span class="bh-logo">BountyHub</span>
        <el-menu mode="horizontal" :ellipsis="false" router class="bh-menu">
          <el-menu-item index="/bounties">悬赏大厅</el-menu-item>
          <el-menu-item index="/leaderboard">排行榜</el-menu-item>
        </el-menu>
        <div class="bh-header-actions">
          <template v-if="auth.isLoggedIn">
            <el-button text @click="$router.push('/dashboard/published')">工作台</el-button>
            <el-button text @click="$router.push('/settings/profile')">{{
              auth.user?.nickname || '我的'
            }}</el-button>
          </template>
          <template v-else>
            <el-button text @click="$router.push('/login')">登录</el-button>
            <el-button type="primary" @click="$router.push('/register')">注册</el-button>
          </template>
        </div>
      </div>
    </el-header>
    <el-main><router-view /></el-main>
  </el-container>
</template>

<style scoped>
.bh-header {
  border-bottom: 1px solid var(--bh-border);
  background: var(--bh-bg-card);
}
.bh-header-inner {
  display: flex;
  align-items: center;
  gap: var(--bh-space-lg);
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}
.bh-logo {
  font-size: var(--bh-font-size-h3);
  font-weight: 700;
  color: var(--bh-color-primary);
}
.bh-menu {
  flex: 1;
  border-bottom: none;
}
.bh-public {
  height: 100%;
}
.el-main {
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}
</style>
