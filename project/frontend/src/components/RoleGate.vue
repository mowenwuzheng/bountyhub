<script setup>
import { useAuthStore } from '../stores/auth'

const props = defineProps({ roles: { type: Array, required: true } })
const auth = useAuthStore()
const visible = props.roles.some((r) => auth.roles.includes(r))
</script>

<template>
  <slot v-if="visible" />
</template>
