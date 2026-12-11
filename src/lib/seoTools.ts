export const toolsIndexSeo = {
  title: 'Kalkylatorer för webbprojekt och byråofferter | Updro',
  description: 'Uppskatta budgeten, skriv en kravspecifikation och räkna på första året med de offerter du fått.',
  h1: 'Räkna på webbprojekt och jämför offerter',
}

export interface ToolPage {
  slug: 'hemsida-pris-kalkylator' | 'jamfor-byraofferter' | 'kravspecifikation-mall'
  metaTitle: string
  metaDesc: string
  h1: string
  intro: string
  description: string
  sections?: { heading: string; content: string }[]
  relatedLinks: { label: string; href: string }[]
}

/**
 * Bara färdiga, verkligt användbara verktyg ska ligga här.
 * Listan driver både /verktyg och de statiska SEO-rutterna/sitemap.
 * Lägg inte tillbaka ett verktyg förrän själva interaktionen är implementerad.
 */
export const TOOLS: ToolPage[] = [
  {
    slug: 'hemsida-pris-kalkylator',
    metaTitle: 'Hemsida pris kalkylator – beräkna kostnaden | Updro',
    metaDesc: 'Beräkna ett prisintervall för din hemsida utifrån omfattning och funktioner. Gratis kalkylator utan registrering – jämför sedan med riktiga offerter.',
    h1: 'Hemsida pris kalkylator',
    intro: 'Få ett första riktvärde på vad en ny hemsida kan kosta utifrån dina behov. Kalkylatorn ger ett scenario att utgå från innan du jämför riktiga offerter.',
    description: 'Kalkylatorn väger in omfattning och funktionalitet för att ge ett första prisintervall. Resultatet är ett planeringsunderlag, inte en bindande offert.',
    relatedLinks: [
      { label: 'Webbutveckling pris', href: '/webbutveckling/pris' },
      { label: 'Vad kostar en hemsida?', href: '/artiklar/vad-kostar-en-hemsida-2026' },
      { label: 'Hitta webbyrå', href: '/hitta-webbyra' },
      { label: 'Jämför offerter', href: '/publicera/webbutveckling' },
      { label: 'Räkna på offerter du redan fått', href: '/verktyg/jamfor-byraofferter' },
      { label: 'Skriv en kravspecifikation', href: '/verktyg/kravspecifikation-mall' },
    ],
  },
  {
    slug: 'jamfor-byraofferter',
    metaTitle: 'Jämför byråofferter och räkna på första året | Updro',
    metaDesc: 'Jämför två eller tre byråofferter med engångspris och månadsavgift. Se första årets kostnad och vilka frågor du kan ställa innan du väljer byrå.',
    h1: 'Jämför byråofferter för första året',
    intro: 'Vad kostar varje offert när driften räknas med? Lägg ihop engångspriset och tolv månadsavgifter. Jämför sedan vad byråerna levererar för pengarna.',
    description: 'Räkna på två eller tre offerter med samma period och momsunderlag.',
    sections: [
      {
        heading: 'Räkneexempel med två fiktiva webbyråer',
        content: `Ett företag ska beställa en ny webbplats. Båda byråerna tar betalt för bygget och för drift från första månaden. Beloppen är påhittade och anges exklusive moms.

| Kostnad | Byrå A | Byrå B |
| --- | --- | --- |
| Bygge av webbplats | 45 000 kr | 58 000 kr |
| Drift per månad | 1 800 kr | 450 kr |
| Drift i tolv månader | 21 600 kr | 5 400 kr |
| Totalt första året | 66 600 kr | 63 400 kr |

Byrå B tar 13 000 kr mer för bygget. Med tolv månaders drift blir B ändå 3 200 kr billigare första året. Om en avgift börjar först efter lansering, be båda byråerna räkna från samma datum.`,
      },
      {
        heading: 'Frågor att skicka till båda byråerna',
        content: `- Vilka sidor och funktioner ingår i engångspriset? Ange även hur många ändringsrundor som ingår och timpriset för tillägg.
- Vad täcker månadsavgiften? Dela upp drift, licenser och support och ange när debiteringen börjar.
- Vilken bindnings- och uppsägningstid gäller? Vad får vi med oss om vi byter leverantör och vad kostar en flytt?`,
      },
    ],
    relatedLinks: [
      { label: 'Beräkna priset på en hemsida', href: '/verktyg/hemsida-pris-kalkylator' },
      { label: 'Skriv en kravspecifikation', href: '/verktyg/kravspecifikation-mall' },
      { label: 'Hitta webbyrå', href: '/hitta-webbyra' },
      { label: 'Beskriv ditt webbprojekt', href: '/publicera/webbutveckling' },
    ],
  },
  {
    slug: 'kravspecifikation-mall',
    metaTitle: 'Kravspecifikation för hemsida – gratis mall | Updro',
    metaDesc: 'Fyll i några fält och få en färdig kravspecifikation för din nya hemsida. Kopiera den och skicka till byråer. Inget sparas och ingen inloggning krävs.',
    h1: 'Kravspecifikation för hemsida',
    intro: 'Svara på frågorna så skriver verktyget en kravspecifikation du kan skicka till webbyråer. Allt händer i din webbläsare och inget sparas.',
    description: 'Fyll i mål, målgrupp, omfattning och budget och få en kravspecifikation att kopiera.',
    sections: [
      {
        heading: 'Varför en kravspecifikation ger bättre offerter',
        content: `När byråer får samma underlag kan du jämföra deras offerter rad för rad. Utan underlag gissar varje byrå på omfattningen, och priserna går inte att jämföra.

Specifikationen behöver inte vara lång. Det viktiga är att den säger vad webbplatsen ska leda till, vem den är till för och vad som ska ingå. Skriv "vet inte" hellre än att lämna ett fält tomt. Då vet byrån att den ska fråga.`,
      },
      {
        heading: 'Det här tar mallen inte upp',
        content: `- Detaljerad design. Låt byrån föreslå den utifrån målen.
- Teknisk plattform. Skriv bara ett krav om ni redan har ett system som webbplatsen måste fungera med.
- Juridik som avtal och personuppgifter. Ta det i offertrundan med de byråer du går vidare med.`,
      },
    ],
    relatedLinks: [
      { label: 'Räkna på priset först', href: '/verktyg/hemsida-pris-kalkylator' },
      { label: 'Jämför offerterna du får', href: '/verktyg/jamfor-byraofferter' },
      { label: 'Hitta webbyrå', href: '/hitta-webbyra' },
      { label: 'Beskriv ditt webbprojekt', href: '/publicera/webbutveckling' },
    ],
  },
]

export const findTool = (slug: string) => TOOLS.find(tool => tool.slug === slug)
