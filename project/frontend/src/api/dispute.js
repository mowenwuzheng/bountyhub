import http from '../utils/http'

/** 争议接口（契约 §5：37、47-52）——骨架占位 */
export function listMyDisputes(params) {
  return http.get('/disputes', { params })
}
export function getDispute(disputeId) {
  return http.get('/disputes/' + disputeId)
}
export function listArbiterQueue(params) {
  return http.get('/disputes/queue', { params })
}
export function claimDispute(disputeId) {
  return http.post('/disputes/' + disputeId + '/claim')
}
export function ruleDispute(disputeId, payload) {
  return http.post('/disputes/' + disputeId + '/ruling', payload)
}
