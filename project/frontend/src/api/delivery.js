import http from '../utils/http'

/** 交付/附件接口（契约 §5：29-34）——骨架占位 */
export function listStagedAttachments(bountyId) {
  return http.get('/bounties/' + bountyId + '/attachments')
}
export function uploadAttachment(bountyId, formData, onProgress) {
  return http.post('/bounties/' + bountyId + '/attachments', formData, {
    onUploadProgress: onProgress,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
export function deleteAttachment(bountyId, attachmentId) {
  return http.delete('/bounties/' + bountyId + '/attachments/' + attachmentId)
}
export function submitDelivery(bountyId, payload) {
  return http.post('/bounties/' + bountyId + '/deliveries', payload)
}
export function listDeliveryRounds(bountyId) {
  return http.get('/bounties/' + bountyId + '/deliveries')
}
