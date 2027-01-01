import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import { createAppRouter, setUnauthorizedHandler } from './router'
import { setUnauthorizedHandler as setHttpUnauthorized } from './utils/http'
import './styles/tokens.css'
import './styles/base.css'

const app = createApp(App)
const pinia = createPinia()
const router = createAppRouter()

app.use(pinia)
app.use(router)
app.use(ElementPlus)

// 401 统一处理：清登录态并跳登录（携带回跳地址）
setHttpUnauthorized((redirect) => {
  localStorage.removeItem('bh_token')
  router.push({ path: '/login', query: redirect ? { redirect } : {} })
})
setUnauthorizedHandler(setHttpUnauthorized)

app.mount('#app')
