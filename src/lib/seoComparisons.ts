export interface ComparisonPage {
  slug: string
  category?: string
  reviewedAt?: string
  sources?: { label: string; href: string }[]
  metaTitle: string
  metaDesc: string
  h1: string
  intro: string
  sections: { heading: string; content: string }[]
  faq: { q: string; a: string }[]
  relatedLinks: { label: string; href: string }[]
}

export const COMPARISON_PAGES: ComparisonPage[] = [
{
  "slug": "basta-seo-byran",
  "category": "SEO",
  "reviewedAt": "2026-09-06",
  "metaTitle": "Bästa SEO-byrån för ditt företag – jämför rätt saker | Updro",
  "metaDesc": "Välj SEO-byrå utifrån relevanta case, arbetsplan och affärsmål. Använd vår checklista och jämför upp till tre offerter gratis via Updro.",
  "h1": "Vilken SEO-byrå är bäst för ditt företag?",
  "intro": "Rätt SEO-byrå ska kunna förklara vad som behöver göras på din webbplats, vem som gör arbetet och hur ni följer upp affärsnyttan. Här får du ett underlag för att jämföra kandidater. Updro publicerar ingen verifierad topplista över Sveriges SEO-byråer.",
  "sections": [
    {
      "heading": "Börja med problemet du vill lösa",
      "content": "Vill du få fler offertförfrågningar, sälja fler produkter eller bli hittad på en viss ort? Skriv ned ett affärsmål och hur du mäter det i dag. Ge alla byråer samma underlag: webbplats, målgrupp, viktigaste tjänster och vad som redan har prövats. Då blir deras förslag lättare att bedöma.\n\nEn webbplats som knappt indexeras behöver en annan första insats än en butik som redan får relevant trafik men få köp. Be byrån skilja på tekniska hinder, innehållsarbete och förbättringar av kundflödet."
    },
    {
      "heading": "Sex frågor som gör offerterna jämförbara",
      "content": "| Fråga | Det du vill få beskrivet |\n|---|---|\n| Vad gör ni först? | En prioriterad genomgång av just din webbplats och varför åtgärderna behövs. |\n| Vad ingår varje månad? | Konkreta leveranser, ansvarig person och vad som kostar extra. |\n| Vem genomför ändringarna? | Om utveckling och textproduktion ingår eller måste köpas separat. |\n| Hur mäter vi effekten? | Relevanta organiska besök, förfrågningar eller köp, med utgångsläge och uppföljning. |\n| Vilka resultat kan ni styrka? | Case med period, förutsättningar och möjlighet att kontakta en referens. |\n| Vad händer om vi avslutar? | Uppsägning, ägande av material och fortsatt åtkomst till konton och rapporter. |"
    },
    {
      "heading": "Bedöm ett case utan att fastna vid procenttal",
      "content": "Be om utgångsvärdet bakom en redovisad ökning. En stor procentuell förändring kan utgå från mycket liten trafik. Fråga också om resultatet gäller varumärkessökningar, andra sökord eller faktisk försäljning.\n\nJämför hur lik kundens situation är din egen: affärsmodell, konkurrens, webbplatsens storlek och tillgängliga resurser. Ett bra case är ett underlag för samtal, ingen garanti för ditt resultat."
    },
    {
      "heading": "Jämför total arbetskostnad, inte bara månadspriset",
      "content": "Be varje byrå skilja på analys, genomförande, innehåll och rapportering. Kontrollera eventuella startavgifter, verktygskostnader och arbete som ditt eget team förväntas göra. En offert med lägre månadspris kan omfatta färre leveranser.\n\nAnvänd Updros prisguide som ett första planeringsunderlag. Begär sedan ett specificerat förslag för ditt behov och bedöm budgeten mot den affärsnytta du vill uppnå. Det finns ingen månadsbudget som automatiskt garanterar ett visst resultat."
    },
    {
      "heading": "Varningssignaler att reda ut före avtal",
      "content": "- Garantier om förstaplatsen på Google.\n- Otydliga svar om vilka ändringar som ska göras och varför.\n- Löften om köpta länkar eller stora mängder innehåll utan kvalitetsbedömning.\n- Konton och rapporter som du inte får tillgång till.\n- Resultatrapportering som saknar koppling till ditt affärsmål.\n\nGoogle rekommenderar att kontrollera referenser och vara skeptisk till garanterade placeringar. Be om en förklaring när ett arbetssätt eller ett resultatlöfte är oklart."
    },
    {
      "heading": "Så använder du Updro för nästa steg",
      "content": "Beskriv ditt behov och välj SEO som kategori. Updro granskar briefen innan relevanta byråer kan lämna offert. Högst tre byråer kan svara på samma uppdrag. Det är gratis för beställare och du väljer själv om du vill gå vidare.\n\nUpdro finansieras av byråernas leadköp eller abonnemang. Guiden är ett beslutsstöd från marknadsplatsen, inte en oberoende certifiering eller en ranking av enskilda byråer. Kontrollera alltid referenser, kompetens och villkor för den byrå du överväger."
    }
  ],
  "faq": [
    {
      "q": "Vilken SEO-byrå är bäst?",
      "a": "Det beror på din webbplats, målgrupp och vad du behöver hjälp med. Jämför relevant erfarenhet, en tydlig arbetsplan och hur byrån kopplar arbetet till dina affärsmål. Updro har ingen verifierad topplista över Sveriges bästa SEO-byråer."
    },
    {
      "q": "Kan en SEO-byrå garantera en förstaplats på Google?",
      "a": "Nej. Google varnar uttryckligen för byråer som garanterar förstaplatsen. Be i stället om en realistisk plan, tydliga leveranser och löpande uppföljning."
    },
    {
      "q": "Vad ska finnas med i en SEO-offert?",
      "a": "Mål, prioriterade åtgärder, konkreta leveranser, ansvarsfördelning, total kostnad och avtalsvillkor. Kontrollera om textproduktion och teknisk implementering ingår."
    },
    {
      "q": "Är det gratis att jämföra SEO-offerter på Updro?",
      "a": "Ja, för beställare. Beskriv behovet utan att skapa konto. Updro granskar uppdraget och högst tre relevanta byråer kan lämna offert. Du förbinder dig inte att köpa."
    }
  ],
  "relatedLinks": [
    {
      "label": "Prisguide för SEO",
      "href": "/priser/seo"
    },
    {
      "label": "Se SEO-byråprofiler",
      "href": "/byraer/kategori/seo"
    },
    {
      "label": "Så fungerar vår metod",
      "href": "/metod"
    }
  ],
  "sources": [
    {
      "label": "Google Search Central: Att anlita en SEO",
      "href": "https://developers.google.com/search/docs/fundamentals/do-i-need-seo"
    }
  ]
},
  {
    slug: 'basta-webbyran',
    metaTitle: 'Välja webbyrå – jämför offerter och referenser | Updro',
    metaDesc: 'Välj webbyrå efter vad webbplatsen ska göra. Fråga vem som ansvarar för innehåll, utveckling, lansering och support när du jämför offerter.',
    h1: 'Hur väljer du webbyrå för din webbplats?',
    intro: 'Be två byråer beskriva hur de skulle lösa samma uppgift på din webbplats, till exempel att göra det lättare att boka ett besök. Jämför förslagen, be om en liknande referens och ta reda på vem som sköter webbplatsen efter lanseringen.',
    sections: [
      { heading: 'Vad gör en webbyrå bäst?', content: 'De bästa webbbyråerna utmärker sig genom:\n\n- **Stark portfolio** – Imponerande webbplatser som konverterar\n- **Teknisk bredd** – WordPress, React, Webflow, custom\n- **UX-fokus** – Användarvänlig design som driver resultat\n- **Projektledning** – Tydlig process och kommunikation\n- **Efterservice** – Löpande support och underhåll' },
      { heading: 'Prisöversikt', content: '| Projekt | Prisintervall |\n|---|---|\n| Enkel företagssida | 15 000 – 50 000 kr |\n| Avancerad hemsida | 30 000 – 120 000 kr |\n| E-handelsplattform | 40 000 – 200 000 kr |\n| Webbapplikation | 80 000 – 500 000+ kr |' },
    ],
    faq: [
      { q: 'Vad kostar det att anlita en webbyrå?', a: 'En enkel företagssida kostar 15 000–50 000 kr. Mer avancerade projekt kostar 50 000–200 000+ kr beroende på funktionalitet.' },
      { q: 'Hur lång tid tar det att bygga en hemsida?', a: 'En enkel sida tar 3–6 veckor, avancerade projekt 8–16 veckor.' },
    ],
    relatedLinks: [
      { label: 'Webbutveckling', href: '/webbutveckling' },
      { label: 'Webbutveckling pris', href: '/webbutveckling/pris' },
      { label: 'Webbutveckling Stockholm', href: '/byraer/stockholm/webbutveckling' },
      { label: 'Webbdesign', href: '/webbdesign' },
    ]
  },
  {
    slug: 'basta-webbyran-stockholm',
    metaTitle: 'Välja webbyrå i Stockholm – frågor inför offerten | Updro',
    metaDesc: 'Vill du träffa din webbyrå i Stockholm? Jämför vilka som deltar i mötena, hur de arbetar med din webbplats och vad som ingår efter lansering.',
    h1: 'Vilken webbyrå i Stockholm passar ditt projekt?',
    intro: 'Behöver du mötas i Stockholm, be byrån ange vilka i projektteamet du kan träffa och om workshops ingår. Jämför sedan arbetsprover och offerter för samma uppdrag.',
    sections: [
      { heading: 'Möten med projektteamet', content: 'Ska kollegor från försäljning och kundservice delta i en workshop? Ange var och när de kan träffas och be om en agenda med vad ni ska ha beslutat efter mötet.' },
      { heading: 'Priser i Stockholm', content: 'Skicka samma underlag till de byråer du jämför. Be om separata belopp för workshops, design, utveckling och löpande underhåll.' },
    ],
    faq: [
      { q: 'Hur jämför jag två webbprojekt med olika pris?', a: 'Stäm av om båda offerterna omfattar text, bilder, innehållsflytt och stöd efter lansering. Be om separata priser för de delar som endast finns i den ena offerten.' },
    ],
    relatedLinks: [
      { label: 'Webbutveckling Stockholm', href: '/byraer/stockholm/webbutveckling' },
      { label: 'SEO Stockholm', href: '/seo/stockholm' },
      { label: 'Bästa webbyrån', href: '/basta-webbyran' },
    ]
  },
  {
    slug: 'basta-ehandel-byran',
    metaTitle: 'Välja e-handelsbyrå – jämför plattform och drift | Updro',
    metaDesc: 'Jämför e-handelsbyråer utifrån kassa, lagerkopplingar och löpande drift. Be om ett referensprojekt med samma behov som din butik.',
    h1: 'Hur väljer du e-handelsbyrå för din butik?',
    intro: 'Be byrån visa ett köp från varukorg till lageruppdatering i en butik den byggt. Kontrollera vilka integrationer, tester och kostnader för drift som ingår i din offert.',
    sections: [
      { heading: 'Hur vi utvärderar', content: 'Vi bedömer byråerna baserat på:\n- Plattformskompetens (Shopify, WooCommerce, Magento)\n- Konverteringsoptimering\n- UX/UI-design för e-handel\n- Integrationer och betallösningar\n- Kundrecensioner och case studies' },
      { heading: 'Kostnader för e-handelsutveckling', content: '| Plattform | Prisintervall |\n|---|---|\n| Shopify Basic | 15 000 – 40 000 kr |\n| Shopify Plus | 100 000 – 300 000 kr |\n| WooCommerce | 20 000 – 80 000 kr |\n| Magento | 200 000 – 1 000 000+ kr |' },
    ],
    faq: [
      { q: 'Vilken e-handelsplattform ska jag välja?', a: 'Shopify för enkelhet, WooCommerce för flexibilitet, Magento för stora volymer.' },
    ],
    relatedLinks: [
      { label: 'E-handel', href: '/ehandel' },
      { label: 'E-handel Shopify', href: '/ehandel/shopify' },
      { label: 'E-handel WooCommerce', href: '/ehandel/woocommerce' },
    ]
  },
  {
    slug: 'basta-apputvecklare',
    metaTitle: 'Välja apputvecklare för iOS och Android | Updro',
    metaDesc: 'Jämför utvecklare utifrån appens viktigaste användarflöde, plattformsval, publicering och underhåll. Be om en app som går att prova.',
    h1: 'Vilken apputvecklare passar din produkt?',
    intro: 'Be utvecklaren visa en publicerad app med ett användarflöde som liknar ditt. Kontrollera vilka plattformar offerten omfattar och vem som sköter butikskonton och uppdateringar efter lanseringen.',
    sections: [
      { heading: 'Vad utmärker toppbyråerna?', content: '- Native utveckling (Swift/Kotlin) och cross-platform (React Native/Flutter)\n- Stark UX/UI-design för mobil\n- Agil projektmetodik\n- App Store-optimering\n- Löpande underhåll och vidareutveckling' },
      { heading: 'Apputveckling priser', content: '| Typ | Pris |\n|---|---|\n| Enkel app (en plattform) | 100 000 – 300 000 kr |\n| Avancerad app | 300 000 – 800 000 kr |\n| Enterprise-app | 500 000 – 2 000 000+ kr |' },
    ],
    faq: [
      { q: 'Hur lång tid tar apputveckling?', a: 'En enkel app tar 2–4 månader, avancerade appar 4–12 månader.' },
    ],
    relatedLinks: [
      { label: 'App-utveckling', href: '/app-utveckling' },
      { label: 'App-utveckling pris', href: '/app-utveckling/pris' },
      { label: 'Mjukvaruutveckling', href: '/mjukvaruutveckling' },
    ]
  },
  {
    slug: 'basta-marknadsforingsbyra',
    metaTitle: 'Välja marknadsföringsbyrå – jämför uppdrag och mål | Updro',
    metaDesc: 'Jämför vad marknadsföringsbyrån tar betalt för, vem som producerar materialet och hur ni följer upp resultatet i era egna konton.',
    h1: 'Hur väljer du marknadsföringsbyrå?',
    intro: 'Skriv vilket affärsmål byrån ska hjälpa dig med och be om ett konkret förslag på den första insatsen. Skilj kostnaden för arbetet från annonsbudgeten när du jämför offerterna.',
    sections: [
      { heading: 'Utvärderingskriterier', content: '- Bredd av tjänster (SEO, SEM, sociala medier, content)\n- ROI och dokumenterade resultat\n- Transparens i rapportering\n- Branschexpertis\n- Kundnöjdhet och långsiktiga samarbeten' },
      { heading: 'Prisöversikt', content: '| Tjänst | Månadspris |\n|---|---|\n| SEO | 5 000 – 30 000 kr |\n| Google Ads | 5 000 – 25 000 kr + annonsbudget |\n| Sociala medier | 8 000 – 25 000 kr |\n| Fullservice | 20 000 – 80 000 kr |' },
    ],
    faq: [
      { q: 'Nischad eller fullservice-byrå?', a: 'Nischad för specifika behov (t.ex. bara SEO), fullservice om du vill ha allt under ett tak.' },
    ],
    relatedLinks: [
      { label: 'Digital marknadsföring', href: '/digital-marknadsforing' },
      { label: 'SEO', href: '/seo' },
      { label: 'Sociala medier', href: '/sociala-medier' },
    ]
  },
  {
    slug: 'basta-designbyran',
    metaTitle: 'Välja designbyrå – bedöm arbetsprover och leverans | Updro',
    metaDesc: 'Jämför designbyråers process, arbetsprover, originalfiler och användningsrättigheter innan du beställer en ny visuell identitet.',
    h1: 'Vilken designbyrå passar ditt varumärke?',
    intro: 'Be att få se hur en tidigare kund använder byråns design i verkligheten. För en grafisk profil behöver du veta vilka mallar, originalfiler och användningsrättigheter som följer med.',
    sections: [
      { heading: 'Vad utmärker toppbyråerna?', content: '- Stark och varierad portfolio\n- UX/UI-kompetens\n- Strategiskt tänkande, inte bara estetik\n- Tydlig designprocess\n- Bra kommunikation och samarbete' },
    ],
    faq: [
      { q: 'Vad kostar en designbyrå?', a: 'Logotyp 5 000–30 000 kr, grafisk profil 15 000–60 000 kr, UX/UI-design 20 000–100 000 kr.' },
    ],
    relatedLinks: [
      { label: 'Grafisk design', href: '/grafisk-design' },
      { label: 'Webbdesign', href: '/webbdesign' },
      { label: 'Webbutveckling', href: '/webbutveckling' },
    ]
  },
  {
    slug: 'basta-it-konsulten',
    metaTitle: 'Välja IT-konsult – jämför kompetens och ansvar | Updro',
    metaDesc: 'Beskriv din IT-miljö och jämför hur konsulterna skulle lösa samma uppgift. Kontrollera vem som dokumenterar arbetet och tar över vid avslut.',
    h1: 'Hur väljer du IT-konsult för ett uppdrag?',
    intro: 'Beskriv ett konkret problem i din nuvarande miljö och be konsulten förklara hur det skulle undersökas. Jämför relevant erfarenhet, tillgänglighet och vilka delar av lösningen ditt team ska förvalta.',
    sections: [
      { heading: 'Utvärderingskriterier', content: '- Teknisk bredd och djup\n- Branscherfarenhet\n- Projektleverans och tidshållning\n- Support och tillgänglighet\n- Pris/kvalitet-förhållande' },
    ],
    faq: [
      { q: 'Vad kostar en IT-konsult?', a: 'Timpris 800–2 000 kr beroende på specialisering och erfarenhet.' },
    ],
    relatedLinks: [
      { label: 'IT-konsult', href: '/it-konsult' },
      { label: 'IT-support', href: '/it-support' },
      { label: 'Mjukvaruutveckling', href: '/mjukvaruutveckling' },
    ]
  },
  {
    slug: 'basta-sociala-medier-byran',
    metaTitle: 'Välja byrå för sociala medier – innehåll och annonser | Updro',
    metaDesc: 'Jämför produktion, publicering, moderering och annonsering när du tar in offerter från byråer för sociala medier.',
    h1: 'Hur väljer du byrå för sociala medier?',
    intro: 'Be byrån visa vad den skulle publicera i en kanal där dina kunder redan finns. Jämför hur många produktioner, återkopplingsrundor och timmar för moderering som ingår.',
    sections: [
      { heading: 'Vad utmärker de bästa?', content: '- Stark content-produktion\n- Datadriven annonsering\n- Plattformsexpertis (Instagram, TikTok, LinkedIn)\n- Influencer-samarbeten\n- ROI-fokuserad rapportering' },
    ],
    faq: [
      { q: 'Vad kostar en social media-byrå?', a: 'Räkna med 8 000–25 000 kr/månad beroende på antal kanaler och tjänsteomfattning.' },
    ],
    relatedLinks: [
      { label: 'Sociala medier', href: '/sociala-medier' },
      { label: 'Digital marknadsföring', href: '/digital-marknadsforing' },
      { label: 'Video & Foto', href: '/video-foto' },
    ]
  },
  {
    slug: 'basta-ai-byran',
    metaTitle: 'Välja AI-byrå – jämför pilotprojekt och drift | Updro',
    metaDesc: 'Be AI-byrån beskriva hur en pilot ska utvärderas, vem som kontrollerar svaren och vad löpande användning kostar.',
    h1: 'Hur väljer du AI-byrå för ett pilotprojekt?',
    intro: 'Ge byrån en avgränsad arbetsuppgift och några representativa exempel som du får dela. Be om kriterier för vad piloten ska klara, hur fel upptäcks och vad driften skulle kosta.',
    sections: [
      { heading: 'AI-tjänster att jämföra', content: '- Chatbots och virtuella assistenter\n- Processautomation\n- Prediktiv analys\n- NLP och textanalys\n- Datorseende\n- AI-strategi och rådgivning' },
    ],
    faq: [
      { q: 'Vad kostar AI-utveckling?', a: 'Chatbot 30 000–150 000 kr. Custom AI-lösning 100 000–1 000 000+ kr.' },
    ],
    relatedLinks: [
      { label: 'AI-utveckling', href: '/ai-utveckling' },
      { label: 'Mjukvaruutveckling', href: '/mjukvaruutveckling' },
      { label: 'IT-konsult', href: '/it-konsult' },
    ]
  },
  {
    slug: 'basta-google-ads-byran',
    metaTitle: 'Välja Google Ads-byrå – budget, mätning och konto | Updro',
    metaDesc: 'Jämför Google Ads-byråer genom att skilja arvode från annonsbudget. Stäm av vem som äger kontot och vilka resultat ni ska mäta.',
    h1: 'Hur väljer du Google Ads-byrå?',
    intro: 'Be byrån beskriva hur den följer ett köp eller en förfrågan från annons till resultat. Jämför arvode, annonsbudget och vilka ändringar byrån gör i ett konto som ditt företag har tillgång till.',
    sections: [
      { heading: 'Våra urvalskriterier', content: '- **Google Partner-certifiering** – Verifierad kompetens\n- **ROAS (Return On Ad Spend)** – Dokumenterad avkastning\n- **Konverteringsoptimering** – Inte bara klick, utan resultat\n- **Transparens** – Full insyn i konto och resultat\n- **Kundrecensioner** – Referenser från tidigare kunder\n- **Budgetstorlek** – Erfarenhet med din budget-nivå' },
      { heading: 'Priser för Google Ads-hantering', content: '| Servicenivå | Byråavgift/mån | Typisk annonsbudget |\n|---|---|---|\n| Basic | 3 000 – 8 000 kr | 5 000 – 15 000 kr |\n| Standard | 8 000 – 15 000 kr | 15 000 – 50 000 kr |\n| Premium | 15 000 – 30 000 kr | 50 000 – 200 000 kr |\n| Enterprise | 25 000+ kr | 200 000+ kr |\n\nVissa byråer tar procent av annonsbudgeten (10–20%) istället för fast pris.' },
      { heading: 'Vanliga kampanjtyper', content: '- **Sökkampanjer** – Mest vanligt, visas vid relevanta sökningar\n- **Shopping** – Produktannonser med bild, pris och butik\n- **Display** – Bannerannonser på webbplatser\n- **YouTube** – Videoannonser innan och under klipp\n- **Performance Max** – AI-optimerade kampanjer som använder alla kanaler\n- **Remarketing** – Nå tillbaka besökare som inte konverterade' },
      { heading: 'Röda flaggor att undvika', content: '- Byrån vill inte ge dig tillgång till kontot\n- Långa bindningstider (12+ månader)\n- Ingen konverteringsspårning\n- Rapporter som bara visar klick, inte konverteringar\n- "Garanterade" placeringar\n- Extremt låga priser (under 3 000 kr/mån)' },
    ],
    faq: [
      { q: 'Hur snabbt ger Google Ads resultat?', a: 'Du kan se klick och trafik redan dag 1. Optimerade konverteringsresultat tar 2–4 veckor. Full potential efter 2–3 månader.' },
      { q: 'Google Ads eller Facebook Ads?', a: 'Google Ads fångar aktiv sökintention (folk söker efter din tjänst). Facebook Ads bygger medvetenhet och når nya målgrupper. Bäst med båda.' },
      { q: 'Hur vet jag om min byrå gör ett bra jobb?', a: 'Följ ROAS (mål: 3-5x), kostnad per konvertering, kvalitetspoäng och CTR. En bra byrå rapporterar dessa KPI:er månatligen.' },
      { q: 'Kan jag byta byrå mitt i allt?', a: 'Ja, se till att du äger Google Ads-kontot. Då kan du enkelt byta byrå utan att förlora data eller kampanjhistorik.' },
    ],
    relatedLinks: [
      { label: 'Google Ads', href: '/google-ads' },
      { label: 'Google Ads pris', href: '/google-ads/pris' },
      { label: 'SEO', href: '/seo' },
      { label: 'Bästa SEO-byrån', href: '/basta-seo-byran' },
      { label: 'Digital marknadsföring', href: '/digital-marknadsforing' },
    ]
  },
  {
    slug: 'basta-ux-byran',
    metaTitle: 'Välja UX-byrå – jämför användartester och prototyper | Updro',
    metaDesc: 'Jämför UX-byråer utifrån vilka användare de testar med och hur insikterna omsätts i förbättringar som ditt team kan genomföra.',
    h1: 'Hur väljer du UX-byrå för din tjänst?',
    intro: 'Välj ett flöde som användarna har svårt att slutföra. Be byrån beskriva hur den hittar rätt testpersoner, dokumenterar problemen och lämnar över lösningar som utvecklarna kan använda.',
    sections: [
      { heading: 'Vad gör en UX-byrå?', content: '- **Användarforskning** – Intervjuer, enkäter, användartester\n- **Informationsarkitektur** – Struktur och navigation\n- **Wireframing** – Skisser på sidlayout och flöden\n- **Prototyping** – Interaktiva prototyper i Figma/Sketch\n- **Visuell design** – UI-design med design systems\n- **Användartestning** – Validering med riktiga användare\n- **Design systems** – Återanvändbara komponenter och riktlinjer' },
      { heading: 'UX-design priser', content: '| Tjänst | Prisintervall |\n|---|---|\n| UX-audit | 15 000 – 40 000 kr |\n| Wireframes & prototyp | 20 000 – 60 000 kr |\n| Fullständig UX/UI-design | 40 000 – 150 000 kr |\n| Design system | 50 000 – 200 000 kr |\n| Löpande UX-konsulting | 10 000 – 30 000 kr/mån |' },
    ],
    faq: [
      { q: 'Vad är skillnaden mellan UX och UI?', a: 'UX (User Experience) handlar om hur produkten fungerar och känns. UI (User Interface) handlar om det visuella – färger, typografi, ikoner. Båda behövs.' },
      { q: 'Behöver jag en UX-byrå?', a: 'Om din webbplats eller app har dålig konvertering, hög bounce rate eller klagomål på användarvänlighet – ja, definitivt.' },
    ],
    relatedLinks: [
      { label: 'Webbdesign', href: '/webbdesign' },
      { label: 'Grafisk design', href: '/grafisk-design' },
      { label: 'Webbutveckling', href: '/webbutveckling' },
    ]
  },
  {
    slug: 'basta-webbyran-goteborg',
    metaTitle: 'Välja webbyrå i Göteborg – jämför arbetsprov | Updro',
    metaDesc: 'Vill du anlita en webbyrå i Göteborg? Jämför hur teamet tar fram innehåll och design, vem som deltar på plats och vad driften kostar.',
    h1: 'Hur väljer du webbyrå i Göteborg?',
    intro: 'Om ni ska arbeta på plats i Göteborg, berätta vilka personer från ditt företag som behöver delta. Be byrån visa en tidigare leverans med motsvarande krav på design, innehåll eller integrationer.',
    sections: [
      { heading: 'Granska projekt som liknar ditt', content: 'Öppna en webbplats som byrån har byggt och prova den uppgift som dina egna kunder ska kunna lösa. Be byrån beskriva vilken del av arbetet den ansvarade för och vem som sköter webbplatsen i dag.' },
      { heading: 'Priser i Göteborg', content: '| Projekt | Prisintervall |\n|---|---|\n| Enkel företagssida | 15 000 – 45 000 kr |\n| Avancerad hemsida | 30 000 – 100 000 kr |\n| E-handelsplattform | 35 000 – 180 000 kr |\n| Webbapplikation | 60 000 – 400 000+ kr |' },
    ],
    faq: [
      { q: 'Hur jämför jag en Göteborgsbyrå med ett team på distans?', a: 'Be om offerter för samma arbetsmoment. Om fysiska möten behövs, jämför också restid, resekostnader och vilka personer som deltar.' },
    ],
    relatedLinks: [
      { label: 'Webbutveckling Göteborg', href: '/byraer/goteborg/webbutveckling' },
      { label: 'Bästa webbyrån', href: '/basta-webbyran' },
      { label: 'Bästa webbyrån Stockholm', href: '/basta-webbyran-stockholm' },
    ]
  },
  {
    slug: 'basta-webbyran-malmo',
    metaTitle: 'Välja webbyrå i Malmö – underlag för offert | Updro',
    metaDesc: 'Jämför webbyråer i Malmö med samma brief. Ange om uppdraget gäller flera språk och vilka möten du vill kunna hålla på plats.',
    h1: 'Hur väljer du webbyrå i Malmö?',
    intro: 'Skriv vad du behöver hjälp med och vilka delar av arbetet du vill göra tillsammans i Malmö. Behöver webbplatsen fungera på flera språk, be byrån visa hur redaktören uppdaterar och kontrollerar översättningarna.',
    sections: [
      { heading: 'Testa redaktörens arbetsflöde', content: 'Be om en genomgång där du själv provar att ändra en kontaktsida och publicera en nyhet. För en flerspråkig sajt kan du också testa att ändra öppettider på två språk.' },
    ],
    faq: [
      { q: 'Hur hittar jag webbyrå i Malmö?', a: 'Beskriv projektet och ange om möten i Malmö är ett krav. Updro granskar förfrågan och upp till tre byråer kan lämna offert. Det är gratis för beställaren.' },
    ],
    relatedLinks: [
      { label: 'Webbutveckling Malmö', href: '/webbutveckling/malmo' },
      { label: 'Bästa webbyrån Göteborg', href: '/basta-webbyran-goteborg' },
    ]
  },
  {
    slug: 'updro-vs-offerta',
    metaTitle: 'Updro vs Offerta – vilken plattform är bäst? 2026',
    metaDesc: 'Jämför Updro och Offerta – två sätt att hitta rätt byrå. Vi går igenom skillnader i pris, tjänster, kvalitetssäkring och användarupplevelse.',
    h1: 'Updro vs Offerta – Vilken plattform passar dig?',
    intro: 'Funderar du på om du ska använda Updro eller Offerta för att hitta leverantör? Båda plattformarna kopplar ihop företag med leverantörer – men på helt olika sätt. Här jämför vi de viktigaste skillnaderna så att du kan göra rätt val.',
    sections: [
      { heading: 'Översikt', content: 'Offerta är en bred förmedlingstjänst som täcker allt från hantverkare till digitala tjänster. Updro är specialiserad på digitala uppdrag – webb, SEO, appar, design och marknadsföring. På Updro beskriver du ditt behov i en brief som granskas innan relevanta byråer kan lämna offert.' },
      { heading: 'Byråuppgifter och referenser', content: 'Läs byråprofilen på **Updro** och kontrollera företagsuppgifterna med byrån. En listning innebär inte att alla typer av företagskontroller har genomförts. Be om relevanta arbetsprover och referenser.\n\nJämför vilka företagsuppgifter, omdömen och kontroller som faktiskt visas för leverantören på **Offerta** och Updro. Bedöm den byrå du överväger utifrån det underlag som finns för just den.' },
      { heading: 'Pris och kostnad', content: 'Båda plattformarna är gratis för uppdragsgivare. Skillnaden ligger i affärsmodellen:\n\n- **Updro** – Byråer betalar 99 kr per lead eller 1 995 kr/månad, med 0 % provision. Kostnaden är känd i förväg, oavsett om uppdraget blir av.\n- **Offerta** – Leverantörer betalar per lead, oavsett utfall.' },
      { heading: 'Användarupplevelse', content: 'Updros formulär utgår från digitala projekt. Du beskriver behov, budget och önskad tidsplan. Updro granskar briefen före publicering och högst tre byråer kan lämna offert. Antalet svar och svarstiden beror på byråernas intresse och tillgänglighet.\n\nNär du jämför förmedlingstjänster, kontrollera att formuläret ger utrymme för de krav och integrationer som ditt projekt behöver.' },
      { heading: 'Vem passar plattformen bäst?', content: '**Updro kan passa om:**\n- Du söker en digital byrå (webb, SEO, app, design, marknadsföring)\n- Du vill beskriva uppdraget i en gemensam brief\n- Du vill jämföra svar från högst tre byråer\n\n**Offerta kan passa om:**\n- Du söker hantverkare eller fysiska tjänster\n- Du vill undersöka leverantörer inom flera tjänstekategorier' },
      { heading: 'Sammanfattning', content: 'Utgå från vilken tjänst du söker och vilka leverantörer som kan ta ditt uppdrag. Updro fokuserar på digitala projekt och låter högst tre byråer lämna offert på samma brief. Jämför aktuella byråprofiler, referenser och villkor innan du väljer leverantör.' },
    ],
    faq: [
      { q: 'Är Updro gratis?', a: 'Ja, det är helt gratis att använda Updro som uppdragsgivare. Du betalar ingenting – varken för att publicera ditt projekt eller för att jämföra offerter.' },
      { q: 'Vad är skillnaden mot Offerta?', a: 'Updro fokuserar på digitala uppdrag och granskar briefen innan högst tre byråer kan lämna offert. Offerta täcker även andra tjänster. Kontrollera vilka uppgifter och verifieringar som visas för den enskilda leverantören på respektive plattform.' },
      { q: 'Hur snabbt får jag offerter?', a: 'Svarstiden varierar med uppdraget och byråernas tillgänglighet. Efter att Updro har granskat briefen kan högst tre byråer lämna offert. Vi garanterar varken en viss svarstid eller att tre byråer svarar.' },
      { q: 'Kan jag använda båda plattformarna?', a: 'Absolut. Det är helt gratis att använda båda. Använd samma projektbeskrivning och krav när du jämför offerterna, så blir skillnader i omfattning och ansvar lättare att bedöma.' },
    ],
    relatedLinks: [
      { label: 'Hitta webbyrå', href: '/hitta-webbyra' },
      { label: 'Hitta SEO-byrå', href: '/basta-seo-byran' },
      { label: 'Bästa webbyrån', href: '/basta-webbyran' },
      { label: 'Updro vs Hittabyrå', href: '/updro-vs-hittabyra' },
    ]
  },
  {
    slug: 'updro-vs-hittabyra',
    metaTitle: 'Updro vs Hittabyrå – vilken tjänst är bäst? 2026',
    metaDesc: 'Jämför Updro och Hittabyrå för att hitta digital byrå. Skillnader i matchning, kvalitetssäkring och offerter.',
    h1: 'Updro vs Hittabyrå – Vilken tjänst ska du välja?',
    intro: 'Både Updro och Hittabyrå hjälper dig hitta digitala byråer i Sverige. Men tjänsterna fungerar på helt olika sätt. Här går vi igenom de viktigaste skillnaderna.',
    sections: [
      { heading: 'Översikt', content: 'Hittabyrå fungerar i huvudsak som en katalog där du själv söker och kontaktar byråer. På Updro kan du beskriva ditt digitala projekt i en brief. Efter granskning kan relevanta byråer ta del av uppdraget och lämna offert.' },
      { heading: 'Matchning och offerter', content: '**Updro** – Du beskriver ditt projekt och Updro granskar briefen. Högst tre byråer kan lämna offert. Svarstiden och antalet svar beror på intresse och tillgänglighet.\n\n**Hittabyrå** – Du kan söka i katalogen, läsa byråprofiler och kontakta de byråer som verkar passa ditt behov. Kontrollera tjänstens aktuella funktioner när du jämför alternativen.' },
      { heading: 'Byråuppgifter och referenser', content: 'En publicerad byråprofil på Updro visar att byrån finns i katalogen. Be byrån om relevanta arbetsprover, referenser och de företagsuppgifter du behöver inför ett avtal.\n\nGör samma bedömning när du använder Hittabyrå: granska informationen om den byrå du överväger och fråga om sådant som saknas.' },
      { heading: 'Kostnad', content: 'Båda tjänsterna är gratis att använda för dig som söker byrå.\n\n- **Updro** – Byråer betalar 99 kr per lead eller 1 995 kr/månad, med 0 % provision\n- **Hittabyrå** – Byråer betalar för sin listning' },
      { heading: 'Att jämföra byråer', content: 'Med Updro kan du beskriva projektet i en gemensam brief och jämföra de svar som kommer in. Kontrollera själv byråernas referenser, föreslagna arbetssätt och villkor innan du bestämmer dig.\n\nI en byråkatalog kan du börja med att läsa profiler och välja vilka byråer du vill kontakta. Använd samma projektunderlag i kontakterna för att kunna jämföra svaren.' },
      { heading: 'Sammanfattning', content: 'Updro kan passa dig som vill publicera en brief för digitala uppdrag och jämföra svar från högst tre byråer. Hittabyrå är ett alternativ för att undersöka byråprofiler och ta egna kontakter. Vilken väg som passar beror på uppdraget och vilka byråer som är tillgängliga.' },
    ],
    faq: [
      { q: 'Måste jag registrera mig på Updro?', a: 'Nej, du kan lämna en förfrågan utan att skapa ett konto.' },
      { q: 'Hur skiljer sig offertprocessen?', a: 'På Updro kan byråer lämna offert efter att din brief har granskats. Högst tre byråer kan svara på samma uppdrag. I Hittabyrås katalog kan du läsa profiler och kontakta byråerna själv.' },
      { q: 'Vilken tjänst har flest byråer?', a: 'Utbudet förändras och vi har inget verifierat, jämförbart totalantal. Sök på din tjänst och ort i respektive katalog och kontrollera vilka byråer som kan ta ditt uppdrag.' },
    ],
    relatedLinks: [
      { label: 'Hitta digital byrå', href: '/hitta-digital-byra' },
      { label: 'Hitta webbyrå', href: '/hitta-webbyra' },
      { label: 'Updro vs Offerta', href: '/updro-vs-offerta' },
      { label: 'Bästa SEO-byrån', href: '/basta-seo-byran' },
    ]
  },
]

export const findComparisonPage = (slug: string) => COMPARISON_PAGES.find(p => p.slug === slug)

export const getComparisonNavLinks = () => COMPARISON_PAGES.map(p => ({
  label: p.h1,
  href: `/${p.slug}`,
}))
