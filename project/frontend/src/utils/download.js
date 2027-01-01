import http from './http'

/**
 * 带令牌 Blob 下载（ARCHITECTURE §10）：禁止裸 <a href> 直链
 */
export async function downloadFile(url, fallbackName = 'download') {
  const response = await http.get(url, { responseType: 'blob' })
  const disposition = response.headers['content-disposition'] || ''
  let name = fallbackName
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/)
  if (utf8Match) {
    name = decodeURIComponent(utf8Match[1])
  } else {
    const plain = disposition.match(/filename="?([^;"]+)"?/)
    if (plain) name = plain[1]
  }
  const blobUrl = URL.createObjectURL(response.data)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(blobUrl)
}
