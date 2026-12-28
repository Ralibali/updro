import { localAgencies, localListingsChecked, type PublicProfile } from './localAgencies'
import { agencyNames, countWord, membersNote, namedDescription, serviceField, uniqueNames } from './localDirectoryText'
import { SERVICE_CATEGORIES } from './seoCities'
import { getCityDeep } from './seoCityContent'

/** Title, description and opening of /byraer/<stad>. The server and the page use the same text. */
export function cityPageText(city: { slug: string; name: string }, agencies = localAgencies(city.slug), profiles?: PublicProfile[]) {
  const deep = getCityDeep(city.slug)
  const count = uniqueNames(agencies).length
  const services = SERVICE_CATEGORIES
    .map(service => ({ field: serviceField(service.slug, service.name), count: localAgencies(city.slug, service.slug, profiles).length }))
    .filter(service => service.count > 1)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map(service => service.field + ' (' + service.count + ')')
  const strengths = services.length > 1 ? ' Flest arbetar med ' + services.slice(0, -1).join(', ') + ' och ' + services.at(-1) + '.' : ''
  const summary = count
    ? 'Här visas ' + countWord(count) + (count === 1 ? ' digital byrå' : ' digitala byråer') + ' i ' + city.name + ': ' + agencyNames(agencies) + '.' + strengths + membersNote(agencies)
    : 'Vi har ännu ingen byrå i ' + city.name + ' i jämförelsen. Du kan beskriva uppdraget gratis, och byråer från andra orter kan svara.'
  const compare = count > 1
  // Without a page of its own for web agencies, the city page has to answer that search too.
  const both = 'Digital byrå och webbyrå i ' + city.name
  const plainTitle = both + ' – beskriv uppdraget gratis'
  return {
    h1: deep?.h1 ?? 'Digitala byråer i ' + city.name,
    title: deep?.searchTitle ?? (compare
      ? 'Digital byrå i ' + city.name + ' – jämför lokala digitalbyråer'
      : plainTitle.length <= 60 ? plainTitle : both + ' | Updro'),
    description: deep?.searchDescription
      ?? (compare ? namedDescription('Digitala byråer i ' + city.name + ': ', '. Se vad de gör, vad det kostar och vad du bör fråga.', agencies) : undefined)
      ?? 'Söker du digital byrå eller webbyrå i ' + city.name + '? Beskriv uppdraget gratis på Updro. Högst tre byråer kan lämna offert och du väljer själv.',
    summary,
    updated: [deep?.reviewedAt, localListingsChecked(city.slug)].filter(date => date !== undefined).sort().at(-1),
  }
}
