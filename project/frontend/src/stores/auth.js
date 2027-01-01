import { defineStore } from 'pinia'
import { TOKEN_KEY } from '../utils/http'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || '',
    user: JSON.parse(localStorage.getItem('bh_user') || 'null'),
    roles: JSON.parse(localStorage.getItem('bh_roles') || '[]')
  }),
  getters: {
    isLoggedIn: (s) => Boolean(s.token),
    isAdmin: (s) => s.roles.includes('ADMIN'),
    isArbiter: (s) => s.roles.includes('ARBITER')
  },
  actions: {
    login(token, user, roles) {
      this.token = token
      this.user = user || null
      this.roles = roles || ['MEMBER']
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem('bh_user', JSON.stringify(this.user))
      localStorage.setItem('bh_roles', JSON.stringify(this.roles))
    },
    logout() {
      this.token = ''
      this.user = null
      this.roles = []
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('bh_user')
      localStorage.removeItem('bh_roles')
    }
  }
})
