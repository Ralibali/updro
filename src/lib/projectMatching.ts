import type { Profile, SupplierProfile } from '@/types'
import { CATEGORY_DEFINITIONS, resolveCategory } from '@/lib/constants'

export type MatchableProject = {
  category?: string | null
  title?: string | null
  description?: string | null
  city?: string | null
  start_time?: string | null
  lead_score?: number | null
}

const normalize = (value: string | null | undefined) =>
  (value || '')
    .toLocaleLowerCase('sv-SE')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export function projectCategoryValues(categories: string[]) {
  const values = new Set(categories)
  for (const item of CATEGORY_DEFINITIONS) {
    if (categories.some(value => resolveCategory(value) === item.value)) {
      for (const value of [item.value, item.label, item.slug, ...item.aliases]) values.add(value)
    }
  }
  return [...values]
}

export const scoreProjectMatch = (
  project: MatchableProject,
  supplier: Pick<SupplierProfile, 'categories' | 'services'> | null,
  profile?: Pick<Profile, 'city'> | null,
) => {
  let score = 0
  const reasons: string[] = []
  const category = resolveCategory(project.category) || normalize(project.category)
  const supplierCategories = (supplier?.categories || []).map(value => resolveCategory(value) || normalize(value))

  if (category && supplierCategories.includes(category)) {
    score += 60
    reasons.push('Matchar byråns kategorier')
  }

  const projectText = normalize(`${project.title || ''} ${project.description || ''}`)
  const matchingServices = (supplier?.services || [])
    .map(normalize)
    .filter(service => service.length >= 3 && projectText.includes(service))

  if (matchingServices.length > 0) {
    score += Math.min(20, matchingServices.length * 7)
    reasons.push('Matchar era tjänster')
  }

  if (profile?.city && project.city && normalize(profile.city) === normalize(project.city)) {
    score += 10
    reasons.push('Samma ort')
  }

  const qualityBonus = Math.min(10, Math.round((project.lead_score || 0) / 10))
  if (qualityBonus > 0) score += qualityBonus

  if (project.start_time === 'asap' || project.start_time === 'within_month') {
    score += 5
    reasons.push('Nära start')
  }

  return {
    score: Math.min(100, score),
    reasons,
  }
}

export const matchLabel = (score: number) => {
  if (score >= 75) return 'Mycket stark matchning'
  if (score >= 55) return 'Stark matchning'
  if (score >= 30) return 'Möjlig matchning'
  return 'Övrigt uppdrag'
}
