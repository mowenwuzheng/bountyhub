<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { register } from '../api/auth'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)
const form = reactive({ username: '', email: '', password: '', confirm: '' })
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9_]{3,20}$/, message: '3-20 位字母/数字/下划线', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, message: '密码至少 8 位（口令复杂度以服务端校验为准）', trigger: 'blur' }
  ],
  confirm: [
    {
      validator: (_rule, value, callback) =>
        value === form.password ? callback() : callback(new Error('两次输入的密码不一致')),
      trigger: 'blur'
    }
  ]
}
const formRef = ref()

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    const data = await register(form)
    auth.login(data.token, data.user, data.roles)
    router.push('/dashboard/published')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="bh-auth-wrap">
    <el-card class="bh-auth-card">
      <h2 class="bh-auth-title">注册 BountyHub</h2>
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @keyup.enter="submit"
      >
        <el-form-item label="用户名" prop="username"
          ><el-input v-model="form.username" placeholder="3-20 位字母/数字/下划线"
        /></el-form-item>
        <el-form-item label="邮箱" prop="email"
          ><el-input v-model="form.email" placeholder="请输入有效邮箱地址"
        /></el-form-item>
        <el-form-item label="密码" prop="password"
          ><el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="至少 8 位，建议含字母与数字"
        /></el-form-item>
        <el-form-item label="确认密码" prop="confirm"
          ><el-input
            v-model="form.confirm"
            type="password"
            show-password
            placeholder="请再次输入密码"
        /></el-form-item>
        <el-button type="primary" :loading="loading" style="width: 100%" @click="submit"
          >注册</el-button
        >
        <div class="bh-auth-footer">已有账号？<router-link to="/login">去登录</router-link></div>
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
