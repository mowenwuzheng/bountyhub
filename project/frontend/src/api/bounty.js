import http from '../utils/http'

/** 悬赏接口（契约 §5：8-28）——骨架占位，字段以 api-contract.md 为准 */
export function listBounties(params) {
  return http.get('/bounties', { params })
}
export function getBounty(bountyId) {
  return http.get('/bounties/' + bountyId)
}
export function createDraft(payload) {
  return http.post('/bounties', payload)
}
export function updateDraft(bountyId, payload) {
  return http.put('/bounties/' + bountyId, payload)
}
export function publishBounty(bountyId) {
  return http.post('/bounties/' + bountyId + '/publish')
}
export function listApplications(bountyId) {
  return http.get('/bounties/' + bountyId + '/applications')
}
export function selectAssignee(bountyId, applicationId) {
  return http.post('/bounties/' + bountyId + '/applications/' + applicationId + '/selection')
}
