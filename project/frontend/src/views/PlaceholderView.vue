<script setup>
import PageHeader from '../components/PageHeader.vue'
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <div class="bh-card">
    <PageHeader :title="route.meta.title || '页面'" />
    <el-empty description="业务功能待实装（由后续任务卡 T-14x 填充）" />
  </div>
</template>
