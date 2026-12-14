export function shouldIndexPublicAgency(agency: { company_name?: unknown; bio?: unknown; categories?: unknown }): boolean {
  if (typeof agency.company_name !== 'string' || !agency.company_name.trim()) return false
  // Public QA/demo registrations can exist in the directory. Keep them usable
  // without publishing an obvious placeholder as a business search result.
  if (/^(?:test|demo|exempel)(?:[\s-]+(?:test|demo|exempel))*$/i.test(agency.company_name.trim())) return false
  return typeof agency.bio === 'string' && agency.bio.trim().length > 0
    && Array.isArray(agency.categories) && agency.categories.some(category => typeof category === 'string' && category.trim().length > 0)
}
