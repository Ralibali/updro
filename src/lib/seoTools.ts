export const toolsIndexSeo = {
  title: 'Kalkylatorer för webbprojekt och byråofferter | Updro',
  description: 'Uppskatta budgeten innan du begär offert, eller räkna på första året med de priser du redan fått.',
  h1: 'Räkna på webbprojekt och jämför offerter',
}

export interface ToolPage {
  slug: 'hemsida-pris-kalkylator' | 'jamfor-byraofferter'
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
      { label: 'Hitta webbyrå', href: '/hitta-webbyra' },
      { label: 'Beskriv ditt webbprojekt', href: '/publicera/webbutveckling' },
    ],
  },
]

export const findTool = (slug: string) => TOOLS.find(tool => tool.slug === slug)
