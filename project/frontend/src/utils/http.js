import axios from 'axios'
import { ElMessage } from 'element-plus'

/**
 * 统一请求实例（ARCHITECTURE §10）：
 * - 自动附带 Authorization: Bearer
 * - 成功解包 { code, data, traceId } 返回 data；blob 响应原样透传
 * - 错误按 code 映射提示；401 清登录态跳登录；429 读 Retry-After；503 提示稍后重试
 */
export const TOKEN_KEY = 'bh_token'

const http = axios.create({ baseURL: '/api/v1', timeout: 15000 })

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

// 401 处理钩子：由 main.js 注入路由跳转（便于单测替换）
let unauthorizedHandler = (redirect) => {
  window.location.assign('/login' + (redirect ? '?redirect=' + encodeURIComponent(redirect) : ''))
}
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

function notifyError(code, message, traceId) {
  const tip = {
    RATE_LIMITED: '请求过于频繁，请稍后重试',
    SERVICE_UNAVAILABLE: '服务繁忙，请稍后重试',
    SERVICE_DEGRADED: '服务繁忙，请稍后重试'
  }
  const text = tip[code] || message || '请求失败'
  ElMessage.error(traceId ? text + '（traceId: ' + traceId + '）' : text)
}

http.interceptors.response.use(
  (response) => {
    if (response.config.responseType === 'blob') return response
    const body = response.data
    if (body && body.code === 'OK') return body.data
    const errBody = body || {}
    notifyError(errBody.code, errBody.message, errBody.traceId)
    return Promise.reject(errBody)
  },
  (error) => {
    const body = (error.response && error.response.data) || {}
    const status = error.response ? error.response.status : 0
    const code = body.code || 'INTERNAL_ERROR'
    const traceId = body.traceId || (error.response && error.response.headers['x-trace-id']) || ''
    if (status === 401) {
      const redirect = window.location.pathname + window.location.search
      unauthorizedHandler(redirect)
    } else if (status === 429) {
      const retryAfter = error.response.headers['retry-after']
      ElMessage.error(
        '请求过于频繁' + (retryAfter ? '，请在 ' + retryAfter + ' 秒后重试' : '，请稍后重试')
      )
    } else {
      notifyError(code, body.message, traceId)
    }
    return Promise.reject({
      code,
      message: body.message || error.message,
      fieldErrors: body.fieldErrors || [],
      traceId,
      status
    })
  }
)

export default http
