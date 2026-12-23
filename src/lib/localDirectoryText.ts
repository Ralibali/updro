import type { LocalAgency } from './localAgencies'

const DESCRIPTION_MAX = 155
const numbers = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv']
export const countWord = (count: number) => numbers[count] ?? String(count)

/** What the agencies work with, as it reads in the middle of a sentence. */
const fields: Record<string, string> = {
  webbutveckling: 'webbutveckling', ehandel: 'e-handel', seo: 'SEO', 'google-ads': 'Google Ads',
  'digital-marknadsforing': 'digital marknadsföring', apputveckling: 'apputveckling', 'grafisk-design': 'grafisk design',
  'e-postmarknadsforing': 'e-postmarknadsföring', 'analys-data': 'analys och data', 'ux-ui-design': 'UX- och UI-design',
}
export const serviceField = (slug: string, name: string) => fields[slug] ?? name.toLocaleLowerCase('sv')

/** Aurora Media runs Updro, so its name never stands in a list without saying so. */
const publicName = (agency: LocalAgency) => agency.operatorOwned ? agency.name + ' (driver Updro)' : agency.name
export const uniqueNames = (agencies: LocalAgency[]) => [...new Set(agencies.map(publicName))]

/** "A, B och C". Names beyond the limit become "och 4 till". */
export function agencyNames(agencies: LocalAgency[], max = 6): string {
  const names = uniqueNames(agencies)
  const shown = names.slice(0, max)
  if (names.length > shown.length) return shown.join(', ') + ' och ' + (names.length - shown.length) + ' till'
  return shown.length < 2 ? shown.join('') : shown.slice(0, -1).join(', ') + ' och ' + shown.at(-1)
}

export const membersNote = (agencies: LocalAgency[]) => {
  const members = agencies.filter(agency => agency.profile).length
  if (!members) return ''
  const lead = countWord(members)
  return members === agencies.length ? ' Alla har profil på Updro.' : ' ' + lead.charAt(0).toUpperCase() + lead.slice(1) + ' av dem har profil på Updro.'
}

/** The short answer under the heading: which agencies the page lists. */
export function serviceSummary(city: string, field: string, agencies: LocalAgency[]): string {
  const count = uniqueNames(agencies).length
  if (!count) return 'Vi har ännu ingen lokal byrå i den här jämförelsen.'
  return 'Här visas ' + countWord(count) + (count === 1 ? ' byrå' : ' byråer') + ' i ' + city + ' som arbetar med ' + field + ': ' + agencyNames(agencies) + '.' + membersNote(agencies)
}

/** Names as many agencies as fit in a search result. */
export function namedDescription(prefix: string, suffix: string, agencies: LocalAgency[]): string | undefined {
  for (let max = 6; max > 1; max--) {
    const text = prefix + agencyNames(agencies, max) + suffix
    if (text.length <= DESCRIPTION_MAX) return text
  }
  return undefined
}

/** 2026-12-23 becomes "23 december 2026", the same on the server and in the browser. */
export const swedishDate = (date: string) => new Date(date).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
