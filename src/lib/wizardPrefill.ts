import { BUDGET_OPTIONS, resolveCategory } from '@/lib/constants'
import type { BudgetRange, Category } from '@/types'

/** Concrete example shown in the empty step-1 description field. */
export const PROJECT_DESCRIPTION_EXAMPLE =
  'T.ex. Ny företagssajt, ca 10 sidor, bokning och koppling till vårt CRM.'

/** Query values and legacy aliases resolve to the same stored category as path slugs. */
export const resolveWizardCategory = (
  pathSlug?: string | null,
  queryKategori?: string | null,
): Category | '' => resolveCategory(queryKategori) || resolveCategory(pathSlug)

const PRICED_BUDGETS = new Set<string>(BUDGET_OPTIONS.map(option => option.value).filter(value => value !== 'unknown'))

/** A ?budget= value from a price tool. Unknown or invalid values leave the wizard default untouched. */
export const resolveWizardBudget = (value?: string | null): Exclude<BudgetRange, 'unknown'> | '' =>
  value && PRICED_BUDGETS.has(value) ? value as Exclude<BudgetRange, 'unknown'> : ''

/** The budget option that holds the middle of an estimated price range in SEK. */
export const budgetForEstimate = (low: number, high: number): Exclude<BudgetRange, 'unknown'> => {
  const middle = (low + high) / 2
  if (middle < 10_000) return 'under_10k'
  if (middle < 50_000) return '10k_50k'
  if (middle <= 150_000) return '50k_150k'
  return 'over_150k'
}

export const descriptionHelpMessage = (length: number): string => {
  if (length >= 40) return 'Bra! Detaljerade uppdrag får fler relevanta offerter.'
  if (length >= 10) return 'Toppen – nu har byråer ett bra underlag.'
  if (length === 0) return 'Ta gärna med mål, omfattning och önskad tidsplan.'
  return `Skriv ${10 - length} tecken till för att fortsätta.`
}
