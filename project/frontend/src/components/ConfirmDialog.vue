<script setup>
import { ElMessageBox } from 'element-plus'

/**
 * 危险操作二次确认（ui-spec §1）：resolve=true 表示用户确认
 */
defineProps({
  title: { type: String, default: '确认操作' },
  message: { type: String, required: true },
  danger: { type: Boolean, default: false }
})

async function confirm() {
  await ElMessageBox.confirm(this?.message, this?.title, {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: this?.danger ? 'warning' : 'info'
  })
}
defineExpose({ confirm })
</script>

<template>
  <span />
</template>
