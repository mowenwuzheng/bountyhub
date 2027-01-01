<script setup>
defineProps({
  message: { type: String, default: '加载失败，请稍后重试' },
  traceId: { type: String, default: '' }
})
defineEmits(['retry'])
</script>

<template>
  <el-result icon="error" title="出错了" :sub-title="message">
    <template #extra>
      <el-button type="primary" @click="$emit('retry')">重试</el-button>
      <span v-if="traceId" class="bh-trace">traceId: {{ traceId }}</span>
    </template>
  </el-result>
</template>

<style scoped>
.bh-trace {
  color: var(--bh-text-placeholder);
  font-size: var(--bh-font-size-small);
  margin-left: 8px;
}
</style>
