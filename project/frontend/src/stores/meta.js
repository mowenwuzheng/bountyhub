import { defineStore } from 'pinia'
import { getCategories, getSkillTags } from '../api/meta'

export const useMetaStore = defineStore('meta', {
  state: () => ({ categories: [], skillTags: [], loaded: false }),
  actions: {
    async loadAll() {
      if (this.loaded) return
      const [categories, skillTags] = await Promise.all([getCategories(), getSkillTags()])
      this.categories = categories || []
      this.skillTags = skillTags || []
      this.loaded = true
    },
    invalidate() {
      this.loaded = false
    }
  }
})
