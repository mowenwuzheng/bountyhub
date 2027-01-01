import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// dev 代理 /api → 本地网关（8080）；测试环境 jsdom
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: true } }
  },
  test: { environment: 'jsdom' }
})
