<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login } from '../api/auth'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)
const form = reactive({ username: '', password: '' })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}
const formRef = ref()

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    const data = await login(form)
    auth.login(data.token, data.user, data.roles)
    router.push(route.query.redirect || '/dashboard/published')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="bh-auth-wrap">
    <el-card class="bh-auth-card">
      <h2 class="bh-auth-title">登录 BountyHub</h2>
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @keyup.enter="submit"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="3-20 位字母/数字/下划线" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="请输入密码"
          />
        </el-form-item>
        <el-button type="primary" :loading="loading" style="width: 100%" @click="submit"
          >登录</el-button
        >
        <div class="bh-auth-footer">
          还没有账号？<router-link to="/register">去注册</router-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.bh-auth-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}
.bh-auth-card {
  width: 380px;
}
.bh-auth-title {
  text-align: center;
  margin-bottom: var(--bh-space-md);
}
.bh-auth-footer {
  text-align: center;
  margin-top: var(--bh-space-md);
}
</style>
