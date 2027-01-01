import http from '../utils/http'

/** 账本接口（契约 §5：41-42）——骨架占位 */
export function getWallet() {
  return http.get('/wallet')
}
export function listLedgerEntries(params) {
  return http.get('/wallet/entries', { params })
}
