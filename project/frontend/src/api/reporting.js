import http from '../utils/http'

/** 只读视图接口（契约 §5：5、6、19、20）——骨架占位 */
export function getUserHome(userId) {
  return http.get('/users/' + userId)
}
export function getLeaderboard() {
  return http.get('/leaderboard')
}
