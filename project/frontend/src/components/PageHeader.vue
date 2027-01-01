<script setup>
defineProps({ title: { type: String, required: true } })
</script>

<template>
  <div class="bh-page-header">
    <h2>{{ title }}</h2>
    <div class="bh-actions"><slot /></div>
  </div>
</template>

<style scoped>
.bh-page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--bh-space-md);
}
.bh-page-header h2 {
  font-size: var(--bh-font-size-h2);
}
</style>
