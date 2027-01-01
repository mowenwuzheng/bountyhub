import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useNoticeStore } from './notice'

describe('notice store 未读数轮询（ARCHITECTURE §10）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })
  afterEach(() => {
    const store = useNoticeStore()
    store.stopPolling()
    vi.useRealTimers()
  })

  it('立即拉取并按间隔刷新', async () => {
    const store = useNoticeStore()
    const fetcher = vi.fn().mockResolvedValue(3)
    store.startPolling(fetcher, 100)
    await vi.advanceTimersByTimeAsync(0)
    expect(store.unreadCount).toBe(3)
    await vi.advanceTimersByTimeAsync(200)
    expect(fetcher.mock.calls.length).toBeGreaterThanOrEqual(3)
  })

  it('fetcher 抛错不影响轮询继续（登出/401 场景不崩）', async () => {
    const store = useNoticeStore()
    let calls = 0
    store.startPolling(() => {
      calls += 1
      return calls === 1 ? Promise.reject(new Error('401')) : Promise.resolve(1)
    }, 100)
    await vi.advanceTimersByTimeAsync(250)
    expect(calls).toBeGreaterThanOrEqual(2)
    expect(store.unreadCount).toBe(1)
  })
})
