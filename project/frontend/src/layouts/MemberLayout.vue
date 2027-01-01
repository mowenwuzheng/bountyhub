<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useNoticeStore } from '../stores/notice'

const router = useRouter()
const auth = useAuthStore()
const notice = useNoticeStore()

const logout = () => {
  auth.logout()
  notice.stopPolling()
  router.push('/login')
}
</script>

<template>
  <el-container class="bh-member">
    <el-aside width="200px" class="bh-aside">
      <div class="bh-logo">BountyHub</div>
      <el-menu router default-active="/dashboard/published" class="bh-side-menu">
        <el-menu-item index="/dashboard/published">我发布的</el-menu-item>
        <el-menu-item index="/dashboard/applied">我申请的</el-menu-item>
        <el-menu-item index="/dashboard/assigned">我承接的</el-menu-item>
        <el-menu-item index="/bounties/new">发布悬赏</el-menu-item>
        <el-menu-item index="/bounties">悬赏大厅</el-menu-item>
        <el-menu-item index="/wallet">钱包</el-menu-item>
        <el-menu-item index="/notifications">
          通知
          <el-badge v-if="notice.unreadCount > 0" :value="notice.unreadCount" class="bh-badge" />
        </el-menu-item>
        <el-menu-item index="/disputes">我的争议</el-menu-item>
        <el-menu-item v-if="auth.isArbiter || auth.isAdmin" index="/disputes/queue"
          >仲裁队列</el-menu-item
        >
        <el-menu-item index="/settings/profile">设置</el-menu-item>
        <el-menu-item v-if="auth.isAdmin" index="/admin/overview">管理后台</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="bh-topbar">
        <span>{{ auth.user?.nickname || '成员' }}</span>
        <el-button text @click="logout()">退出</el-button>
      </el-header>
      <el-main><router-view /></el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.bh-member {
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
  font-size: var(--bh-font-size-h3);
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
.bh-badge {
  margin-left: 6px;
}
</style>
