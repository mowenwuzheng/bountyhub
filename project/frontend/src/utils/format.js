/**
 * 展示格式化（ui-spec §1）：时间东八区 YYYY-MM-DD HH:mm；积分整数；空值 —
 */
export function formatDate(input) {
  if (!input) return '—'
  const d = new Date(input)
  if (Number.isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return (
    d.getFullYear() +
    '-' +
    p(d.getMonth() + 1) +
    '-' +
    p(d.getDate()) +
    ' ' +
    p(d.getHours()) +
    ':' +
    p(d.getMinutes())
  )
}

export function formatPoints(value) {
  if (value === null || value === undefined || value === '') return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  return String(n)
}

export function emptyText(value) {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}
