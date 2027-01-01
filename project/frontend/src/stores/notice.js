import { defineStore } from 'pinia'

let timer = null

export const useNoticeStore = defineStore('notice', {
  state: () => ({ unreadCount: 0 }),
  actions: {
    setUnread(count) {
      this.unreadCount = Number(count) || 0
    },
    // 30s 轮询未读数（组件卸载/登出时 stop）；fetcher 由调用方注入以便单测
    startPolling(fetcher, intervalMs = 30000) {
      this.stopPolling()
      const run = () =>
        Promise.resolve(fetcher())
          .then((n) => this.setUnread(n))
          .catch(() => {})
      run()
      timer = setInterval(run, intervalMs)
    },
    stopPolling() {
      if (timer) clearInterval(timer)
      timer = null
    }
  }
})
