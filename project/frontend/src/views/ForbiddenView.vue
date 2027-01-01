<script setup></script>

<template>
  <div class="bh-auth-wrap">
    <el-result icon="warning" title="403" sub-title="您没有权限访问该页面">
      <template #extra>
        <el-button type="primary" @click="$router.push('/bounties')">返回大厅</el-button>
      </template>
    </el-result>
  </div>
</template>

<style scoped>
.bh-auth-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}
</style>
