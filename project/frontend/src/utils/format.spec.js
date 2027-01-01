import { describe, it, expect } from 'vitest'
import { formatDate, formatPoints, emptyText } from './format'

describe('format.js（ui-spec §1 展示约定）', () => {
  it('formatDate 输出 YYYY-MM-DD HH:mm（东八区）', () => {
    expect(formatDate('2026-12-31T12:34:56+08:00')).toBe('2026-12-31 12:34')
  })

  it('formatDate 空值返回 —', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate('')).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
  })

  it('formatPoints 整数直出、空值 —', () => {
    expect(formatPoints(1000)).toBe('1000')
    expect(formatPoints(0)).toBe('0')
    expect(formatPoints(null)).toBe('—')
  })

  it('emptyText 空值兜底', () => {
    expect(emptyText(undefined)).toBe('—')
    expect(emptyText('x')).toBe('x')
  })
})
