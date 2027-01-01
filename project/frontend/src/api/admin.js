import http from '../utils/http'

/** 管理接口（契约 §5：9-18、53-56）——骨架占位 */
export function getOverview() {
  return http.get('/admin/overview')
}
export function listUsers(params) {
  return http.get('/admin/users', { params })
}
export function disableUser(userId) {
  return http.post('/admin/users/' + userId + '/disable')
}
export function enableUser(userId) {
  return http.post('/admin/users/' + userId + '/enable')
}
export function grantArbiter(userId) {
  return http.post('/admin/users/' + userId + '/arbiter-grant')
}
export function revokeArbiter(userId) {
  return http.post('/admin/users/' + userId + '/arbiter-revoke')
}
export function listAdminCategories() {
  return http.get('/admin/categories')
}
export function createCategory(payload) {
  return http.post('/admin/categories', payload)
}
export function disableCategory(categoryId) {
  return http.post('/admin/categories/' + categoryId + '/disable')
}
export function triggerJob(name) {
  return http.post('/admin/jobs/' + name)
}
