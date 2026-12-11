// Builds a plain-text requirements brief for a website project.
// Runs in the browser only; nothing is sent or stored.

export interface BriefInput {
  company: string
  goal: string
  audience: string
  pages: string
  features: string[]
  content: string
  currentSite: string
  budget: string
  deadline: string
  upkeep: string
  other: string
}

export const BRIEF_FEATURES = [
  'Kontaktformulär',
  'Bokning av tider',
  'Webbshop',
  'Blogg eller nyheter',
  'Inloggning för kunder',
  'Flera språk',
  'Koppling till affärssystem eller CRM',
  'Nyhetsbrev',
] as const

export const BRIEF_PAGE_OPTIONS = ['1–5 sidor', '6–15 sidor', '16–40 sidor', 'Fler än 40 sidor', 'Vet inte'] as const

export const BRIEF_CONTENT_OPTIONS = [
  'Vi skriver texter och tar fram bilder själva',
  'Vi vill ha hjälp med texter',
  'Vi vill ha hjälp med texter och bilder',
  'Vet inte',
] as const

export const BRIEF_UPKEEP_OPTIONS = [
  'Vi uppdaterar webbplatsen själva',
  'Byrån sköter drift och uppdateringar',
  'Vet inte',
] as const

export const emptyBrief = (): BriefInput => ({
  company: '', goal: '', audience: '', pages: '', features: [], content: '',
  currentSite: '', budget: '', deadline: '', upkeep: '', other: '',
})

const MISSING = '[Fyll i]'
const line = (value: string) => value.trim() || MISSING

export function buildBrief(input: BriefInput): string {
  const features = input.features.length ? input.features.map(f => `- ${f}`).join('\n') : `- ${MISSING}`
  return [
    '# Kravspecifikation: ny webbplats',
    '',
    '## Om oss',
    line(input.company),
    '',
    '## Mål med webbplatsen',
    line(input.goal),
    '',
    '## Målgrupp',
    line(input.audience),
    '',
    '## Omfattning',
    `Antal sidor: ${line(input.pages)}`,
    `Nuvarande webbplats: ${line(input.currentSite)}`,
    '',
    '## Funktioner',
    features,
    '',
    '## Innehåll',
    line(input.content),
    '',
    '## Drift efter lansering',
    line(input.upkeep),
    '',
    '## Budget och tidsplan',
    `Budget: ${line(input.budget)}`,
    `Klart senast: ${line(input.deadline)}`,
    '',
    '## Övrigt',
    line(input.other),
    '',
    '## Det här vill vi se i offerten',
    '- Pris för bygget och vad som ingår, inklusive antal ändringsrundor',
    '- Månadskostnad för drift, licenser och support, och när den börjar',
    '- Tidsplan med datum för utkast, test och lansering',
    '- Vem som äger webbplatsen, domänen och koden efter leverans',
    '- Bindnings- och uppsägningstid',
  ].join('\n')
}

/** Number of fields left empty, so the page can say what is missing. */
export function missingFields(input: BriefInput): number {
  const text = [input.company, input.goal, input.audience, input.pages, input.content, input.currentSite, input.budget, input.deadline, input.upkeep]
  return text.filter(v => !v.trim()).length + (input.features.length ? 0 : 1)
}
