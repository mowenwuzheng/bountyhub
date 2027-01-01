<script setup></script>

<template>
  <div class="bh-auth-wrap">
    <el-result icon="info" title="404" sub-title="页面不存在或您无权访问（不区分以保护隐私）">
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
