<script setup>
defineProps({
  // 状态语义：图标 + 文字 + 语义色，不得只靠颜色（design-tokens §1.3）
  label: { type: String, required: true },
  type: { type: String, default: 'info' } // primary/success/warning/danger/info
})
const icons = { success: '✓', warning: '!', danger: '✕', primary: '●', info: '●' }
</script>

<template>
  <span class="bh-status" :class="'bh-status--' + type">
    <span class="bh-status-icon">{{ icons[type] || '●' }}</span>{{ label }}
  </span>
</template>

<style scoped>
.bh-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--bh-font-size-small);
  padding: 2px 8px;
  border-radius: var(--bh-radius-sm);
}
.bh-status--success {
  color: var(--bh-color-success);
  background: var(--bh-color-success-light);
}
.bh-status--warning {
  color: var(--bh-color-warning);
  background: var(--bh-color-warning-light);
}
.bh-status--danger {
  color: var(--bh-color-danger);
  background: var(--bh-color-danger-light);
}
.bh-status--primary {
  color: var(--bh-color-primary);
  background: var(--bh-color-primary-light);
}
.bh-status--info {
  color: var(--bh-color-info);
  background: var(--bh-color-info-light);
}
</style>
