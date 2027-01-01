import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

import PublicLayout from '../layouts/PublicLayout.vue'
import MemberLayout from '../layouts/MemberLayout.vue'
import AdminLayout from '../layouts/AdminLayout.vue'
import PlaceholderView from '../views/PlaceholderView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import ForbiddenView from '../views/ForbiddenView.vue'
import NotFoundView from '../views/NotFoundView.vue'

/** 23 路由（page-flow.md §2）；工厂形式便于单测注入 memory history */
export function createAppRouter(history) {
  const router = createRouter({
    history: history || createWebHistory(),
    routes: [
      { path: '/', redirect: '/bounties' },
      {
        path: '/',
        component: PublicLayout,
        children: [
          {
            path: 'bounties',
            name: 'hall',
            component: PlaceholderView,
            meta: { title: '悬赏大厅' }
          },
          {
            path: 'bounties/:bountyId',
            name: 'bounty-detail',
            component: PlaceholderView,
            meta: { title: '悬赏详情' }
          },
          {
            path: 'users/:userId',
            name: 'user-home',
            component: PlaceholderView,
            meta: { title: '个人主页' }
          },
          {
            path: 'leaderboard',
            name: 'leaderboard',
            component: PlaceholderView,
            meta: { title: '信誉排行榜' }
          }
        ]
      },
      {
        path: '/login',
        name: 'login',
        component: LoginView,
        meta: { title: '登录', public: true }
      },
      {
        path: '/register',
        name: 'register',
        component: RegisterView,
        meta: { title: '注册', public: true }
      },
      {
        path: '/',
        component: MemberLayout,
        children: [
          {
            path: 'dashboard/published',
            component: PlaceholderView,
            meta: { title: '工作台 · 我发布的', requiresAuth: true }
          },
          {
            path: 'dashboard/applied',
            component: PlaceholderView,
            meta: { title: '工作台 · 我申请的', requiresAuth: true }
          },
          {
            path: 'dashboard/assigned',
            component: PlaceholderView,
            meta: { title: '工作台 · 我承接的', requiresAuth: true }
          },
          {
            path: 'bounties/new',
            component: PlaceholderView,
            meta: { title: '创建悬赏', requiresAuth: true }
          },
          {
            path: 'bounties/:bountyId/edit',
            component: PlaceholderView,
            meta: { title: '编辑悬赏', requiresAuth: true }
          },
          {
            path: 'bounties/:bountyId/delivery',
            component: PlaceholderView,
            meta: { title: '交付工作区', requiresAuth: true }
          },
          {
            path: 'wallet',
            component: PlaceholderView,
            meta: { title: '钱包与流水', requiresAuth: true }
          },
          {
            path: 'notifications',
            component: PlaceholderView,
            meta: { title: '通知中心', requiresAuth: true }
          },
          {
            path: 'disputes',
            component: PlaceholderView,
            meta: { title: '我的争议', requiresAuth: true }
          },
          {
            path: 'disputes/:disputeId',
            component: PlaceholderView,
            meta: { title: '争议详情', requiresAuth: true }
          },
          {
            path: 'disputes/queue',
            component: PlaceholderView,
            meta: { title: '仲裁队列', requiresAuth: true, roles: ['ARBITER', 'ADMIN'] }
          },
          {
            path: 'settings/profile',
            component: PlaceholderView,
            meta: { title: '个人设置', requiresAuth: true }
          }
        ]
      },
      {
        path: '/admin',
        component: AdminLayout,
        children: [
          {
            path: 'overview',
            component: PlaceholderView,
            meta: { title: '管理概览', requiresAuth: true, roles: ['ADMIN'] }
          },
          {
            path: 'categories',
            component: PlaceholderView,
            meta: { title: '分类管理', requiresAuth: true, roles: ['ADMIN'] }
          },
          {
            path: 'users',
            component: PlaceholderView,
            meta: { title: '用户管理', requiresAuth: true, roles: ['ADMIN'] }
          }
        ]
      },
      { path: '/403', name: 'forbidden', component: ForbiddenView, meta: { title: '无权限' } },
      { path: '/404', name: 'not-found', component: NotFoundView, meta: { title: '页面不存在' } },
      { path: '/:pathMatch(.*)*', redirect: '/404' }
    ]
  })

  router.beforeEach((to) => {
    const auth = useAuthStore()
    if (to.meta.requiresAuth && !auth.isLoggedIn) {
      return { path: '/login', query: { redirect: to.fullPath } }
    }
    if (to.meta.roles && !to.meta.roles.some((r) => auth.roles.includes(r))) {
      return '/403'
    }
    document.title = to.meta.title ? to.meta.title + ' - BountyHub' : 'BountyHub'
  })

  return router
}

// main.js 401 钩子注入点（避免 http.js 与 router 循环依赖）
let loginRedirect = () => {}
export function setUnauthorizedHandler(fn) {
  loginRedirect = fn
}
export { loginRedirect }

export default createAppRouter()
