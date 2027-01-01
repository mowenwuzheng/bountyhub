import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from './index'
import { useAuthStore } from '../stores/auth'

describe('路由守卫（T-102）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    document.title = ''
  })

  it('未登录访问受保护路由跳 /login?redirect=（AC：401 跳登录语义）', async () => {
    const router = createAppRouter(createMemoryHistory())
    await router.push('/dashboard/published')
    await router.isReady()
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe('/dashboard/published')
  })

  it('已登录但无角色访问 /admin/** 跳 /403（AC：角色守卫）', async () => {
    const router = createAppRouter(createMemoryHistory())
    const auth = useAuthStore()
    auth.login('token-1', { nickname: '测试用户' }, ['MEMBER'])
    await router.push('/admin/overview')
    await router.isReady()
    expect(router.currentRoute.value.path).toBe('/403')
  })

  it('ADMIN 可访问管理路由并设置页面标题', async () => {
    const router = createAppRouter(createMemoryHistory())
    const auth = useAuthStore()
    auth.login('token-2', { nickname: '管理员' }, ['MEMBER', 'ADMIN'])
    await router.push('/admin/overview')
    await router.isReady()
    expect(router.currentRoute.value.path).toBe('/admin/overview')
    expect(document.title).toContain('管理概览')
  })

  it('未匹配路径兜底跳 /404', async () => {
    const router = createAppRouter(createMemoryHistory())
    await router.push('/no/such/page')
    await router.isReady()
    expect(router.currentRoute.value.path).toBe('/404')
  })
})
