import http from '../utils/http'

/** 公开元数据（分类 / 技能标签） */
export function getCategories() {
  return http.get('/categories')
}
export function getSkillTags() {
  return http.get('/skill-tags')
}
