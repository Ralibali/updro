import type { LocalAgency } from './localAgencies'

/** Describe the directory and its actual entries, not Updro as a local supplier. */
export function localDirectorySchema({ url, name, description, agencies }: {
  url: string
  name: string
  description: string
  agencies: LocalAgency[]
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    isPartOf: { '@id': 'https://updro.se/#website' },
    publisher: { '@id': 'https://updro.se/#organization' },
    inLanguage: 'sv-SE',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: agencies.length,
      itemListElement: agencies.map((agency, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: agency.name,
        url: new URL(agency.href, 'https://updro.se').href,
      })),
    },
  }
}
