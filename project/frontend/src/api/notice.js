import http from '../utils/http'

/** 通知接口（契约 §5：43-46）——骨架占位 */
export function listNotifications(params) {
  return http.get('/notifications', { params })
}
export function getUnreadCount() {
  return http.get('/notifications/unread-count')
}
export function markRead(notificationId) {
  return http.post('/notifications/' + notificationId + '/read')
}
export function markAllRead() {
  return http.post('/notifications/read-all')
}
