import http from '../utils/http'

/** 认证接口（契约 §5：1 登录 / 2 注册）；字段以 api-contract.md 为准 */
export function login(payload) {
  return http.post('/auth/login', payload)
}

export function register(payload) {
  return http.post('/auth/register', payload)
}
