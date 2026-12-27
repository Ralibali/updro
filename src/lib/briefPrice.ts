import { CATEGORY_PRICE_MAP, LEVEL_LABELS } from './categoryPriceMap'
import { PRICE_GUIDES, PRICE_MATRIX, type LevelKey } from './priceGuideData'
import { budgetForEstimate } from './wizardPrefill'
import type { BudgetRange } from '@/types'

export type BriefPriceLevel = {
  level: LevelKey
  label: string
  range: string
  includes: string
  /** Empty for monthly and hourly prices, which the project budget options cannot express. */
  budget: Exclude<BudgetRange, 'unknown'> | ''
}

const LEVELS: LevelKey[] = ['enkel', 'standard', 'avancerad']

const projectBudget = (range: string): BriefPriceLevel['budget'] => {
  if (range.includes('/')) return ''
  const [low, high] = range.split('–').map(part => Number(part.replace(/\D/g, '')))
  return low && high ? budgetForEstimate(low, high) : ''
}

/** Updro's guide prices for the category the buyer picked, or null when no guide covers it. */
export const briefPriceFor = (category: string): { service: string; levels: BriefPriceLevel[] } | null => {
  const entry = CATEGORY_PRICE_MAP[category]
  const matrix = entry && PRICE_MATRIX[entry.matrixKey]
  if (!entry || !matrix) return null
  const guide = PRICE_GUIDES.find(item => item.matrixKey === entry.matrixKey)
  return {
    service: entry.guideLabel,
    levels: LEVELS.map(level => ({
      level,
      label: LEVEL_LABELS[level],
      range: matrix[level].range,
      includes: guide?.levels.find(item => item.level === level)?.includes ?? '',
      budget: projectBudget(matrix[level].range),
    })),
  }
}
