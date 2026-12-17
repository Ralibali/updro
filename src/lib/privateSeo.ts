/** Direct entry points that need their own HTML even before the app starts. */
const entryPages = {
  '/logga-in': { h1: 'Logga in', title: 'Logga in | Updro', description: 'Logga in på ditt Updro-konto för att hantera uppdrag, offerter och meddelanden.' },
  '/registrera': { h1: 'Skapa konto', title: 'Registrera dig – Skapa gratis konto | Updro', description: 'Skapa ett gratis konto på Updro och börja publicera uppdrag eller registrera din byrå.' },
  '/registrera/byra': { h1: 'Registrera din byrå', title: 'Registrera din byrå – Skapa byråkonto | Updro', description: 'Registrera din byrå på Updro. Fem gratis leads, högst tre byråer per uppdrag och möjlighet till leadgaranti.' },
  '/aterstall-losenord': { h1: 'Återställ lösenord', title: 'Återställ lösenord | Updro', description: 'Återställ lösenordet till ditt Updro-konto.' },
  '/bekrafta-epost': { h1: 'Bekräfta din e-post', title: 'Bekräfta din e-post | Updro', description: 'Bekräfta e-postadressen för ditt Updro-konto.' },
  '/kundportal': { h1: 'Kundportal', title: 'Kundportal | Updro', description: 'Öppna din kundportal med länken från din byrå.' },
  '/dashboard': { h1: 'Din översikt', title: 'Din översikt | Updro', description: 'Logga in för att öppna översikten för ditt Updro-konto.' },
  '/dashboard/buyer': { h1: 'Dina uppdrag', title: 'Dina uppdrag | Updro', description: 'Logga in för att följa dina uppdrag och jämföra offerter.' },
  '/dashboard/supplier': { h1: 'Byråns översikt', title: 'Byråns översikt | Updro', description: 'Logga in för att följa byråns uppdrag och offerter.' },
  '/admin': { h1: 'Administration', title: 'Administration | Updro', description: 'Logga in för att öppna administrationen.' },
  '/landing': { h1: 'Beskriv ditt projekt', title: 'Beskriv ditt projekt | Updro', description: 'Beskriv ditt projekt och jämför offerter från digitala byråer.' },
  '/jamfor-offerter': { h1: 'Jämför offerter', title: 'Jämför offerter | Updro', description: 'Beskriv ditt behov och ta emot upp till tre offerter från digitala byråer.' },
  '/sitemap': { h1: 'Sitemap', title: 'Sitemap – Alla sidor | Updro', description: 'Hitta Updros tjänster, städer, artiklar, verktyg och jämförelser.' },
}

export const privateEntries = Object.entries(entryPages).map(([path, page]) => ({ path, ...page }))

export const privatePageMeta = (path: keyof typeof entryPages) => ({
  title: entryPages[path].title,
  description: entryPages[path].description,
  canonical: 'https://updro.se' + path,
  noindex: true,
})

const privatePaths = new Set([...privateEntries.map(page => page.path), '/bekrafta-epost', '/landing/byra'])
export const isPrivateRoute = (path: string) => privatePaths.has(path) || /^\/(admin|dashboard)(\/|$)/.test(path)
