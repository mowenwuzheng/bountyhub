/**
 * 展示格式化（ui-spec §1）：时间东八区 YYYY-MM-DD HH:mm；积分整数；空值 —
 */
export function formatDate(input) {
  if (!input) return '—'
  const d = new Date(input)
  if (Number.isNaN(d.getTime())) return '—'
  // 统一东八区展示（ui-spec §1 / ADR-0010）：与运行环境时区无关，CI（UTC）与本地结果一致
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(d)
  const get = (t) => (parts.find((x) => x.type === t) || {}).value || ''
  const p = (n) => String(n).padStart(2, '0')
  return (
    get('year') +
    '-' +
    get('month') +
    '-' +
    get('day') +
    ' ' +
    p(Number(get('hour'))) +
    ':' +
    p(Number(get('minute')))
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
