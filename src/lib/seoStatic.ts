import { uxBuyerQuestion, categoryAdvice, categoryAgencyLabel, categoryMeta } from './agencyCategoryCopy'
import { pricingHeading, pricingIntro, pricingQuestions, pricingTitle } from './publicPricing'
import { isPrivateRoute } from './privateSeo'
import { getOgImage } from './seoHelpers'
import { completeMetaDescription } from './metaDescription'
import { mergeDeep } from './seoDeepEnrichment'
import { shouldIndexCityService } from './seoCityIndexing'
import { localDirectorySchema } from './localDirectorySchema'
import { PARTNA_FACTS, PARTNA_FAQS } from './partnaComparison'

export { shouldIndexCityService } from './seoCityIndexing'

import { seoLeadPath } from './seoLeadPath'
import { SEO_PAGES, getCategoryNavLinks } from './seoData'
import { CITIES, SERVICE_CATEGORIES } from './seoCities'
import { COMPARISON_PAGES } from './seoComparisons'
import { ARTICLES, type ArticlePage } from './seoArticles'
import { TOOLS, toolsIndexSeo } from './seoTools'
import { PRICE_GUIDES, guidePriceTable } from './priceGuideData'
import { cityServiceGuide } from './cityServiceGuide'
import { localAgencies, type PublicProfile, type LocalAgency } from './localAgencies'
import { EDITORIAL_AGENCY_DISCLOSURE, isExcludedPublicAgency, isPublicAgencySlug, isUpdroOperatorAgency, UPDRO_OPERATOR_DISCLOSURE } from './agencyPublicTrust'
import { canonicalInternalHref, resolveLegacyRedirect } from './seoRedirects'
import { publicContentHref } from './publicUrl'
import { categoryLabel } from './constants'
import { shouldIndexPublicAgency } from './seoAgencyProfile'
import { CITY_DEEP } from './seoCityContent'
import { BRAND_DESCRIPTION, HOME_TITLE, HOME_DESCRIPTION, HOME_H1, HOME_FAQ } from './homeSeo'
import { FOOTER_CITY_LINKS, FOOTER_COLUMNS, FOOTER_LEGAL_LINKS } from './footerLinks'
import { agencyFinderStaticContent, DIGITAL_AGENCY_FINDER, WEB_AGENCY_FINDER } from './agencyFinder'

export { FOOTER_CITY_LINKS, FOOTER_COLUMNS, FOOTER_LEGAL_LINKS } from './footerLinks'
export type { FooterColumn, FooterLink } from './footerLinks'

export const SITE_URL = 'https://updro.se'
export type SitemapSection = 'main' | 'cities' | 'articles' | 'tools' | 'comparisons'
export const SITEMAP_SECTIONS: SitemapSection[] = ['main', 'cities', 'articles', 'tools', 'comparisons']

export interface StaticSeoRoute {
  path: string
  title: string
  description: string
  h1: string
  priority: number
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  lastmod?: string | undefined
  noindex?: boolean | undefined
  links?: { label: string; href: string }[] | undefined
  faq?: { q: string; a: string }[] | undefined
  directory?: { heading: string; agencies: LocalAgency[] } | undefined
  nearbyLinks?: { label: string; href: string }[] | undefined
  article?: { published?: string; modified?: string } | undefined
  agency?: PublicProfile | undefined
  intro?: string | undefined
  sections?: { heading: string; content: string }[] | undefined
  sources?: { label: string; href: string }[] | undefined
  /** Hero convert CTA in the static main (H1 area). Header/footer stay generic. */
  cta?: { label: string; href: string } | undefined
}

const abs = (path: string) => `${SITE_URL}${path === '/' ? '/' : path}`
const clean = (value = '') => value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const trunc = (value: string, max = 155) => clean(value).length <= max ? clean(value) : `${clean(value).slice(0, max - 1).trim()}…`
const words = (slug: string) => slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
const esc = (value = '') => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const baseRoutes = (): StaticSeoRoute[] => [
  { path: '/ai-synlighet', title: 'AI-synlighet – gratis svensk testplan | Updro', description: 'Skapa 30 testfrågor och jämför sidans Google AI-klick, exponeringar och Bing-citeringar över två lika långa perioder. Spara dina mätvärden som CSV.', h1: 'Syns ditt företag i AI-svaren?', priority: 0.7, changefreq: 'monthly', intro: 'Skapa en gratis testplan utifrån tjänst och marknad. Detta är en testplan, inte en automatisk mätning av synlighet.', sections: [{ heading: 'Mät med verifierade stickprov', content: 'Spara fråga, datum, AI-tjänst, exakt svar och källor. Upprepa samma frågor för att följa förändringar. Ingen generell synlighetspoäng räknas ut utan observationer.' }, { heading: 'Jämför sidans synlighet i AI-svar', content: 'Fyll i värden från Google Search Console och Bing Webmaster Tools för samma sida. Jämför klick, exponeringar, klickfrekvens och citeringar med föregående lika långa period. Du kan spara mätningen som CSV.' }], links: [{ href: '/lokal-synlighet', label: 'Testa lokal synlighet' }] },
  { path: '/lokal-synlighet', title: 'Gratis lokal synlighetsaudit – Google Maps & recensioner | Updro', description: 'Gör en snabb självskattning av Google-företagsprofil, recensioner, lokala sidor och företagsuppgifter. Få en prioriterad åtgärdslista direkt.', h1: 'Hur stark är din lokala synlighet?', priority: 0.7, changefreq: 'monthly', intro: 'Självskatta åtta viktiga delar av er lokala synlighet och få en prioriterad åtgärdslista. Testet hämtar ingen extern Google-data och ska inte förväxlas med en rankingmätning.', sections: [{ heading: 'Vad testet kontrollerar', content: 'Google-företagsprofil, kategori, öppettider, färska recensioner, recensionssvar, lokal landningssida, strukturerad data och konsekventa företagsuppgifter.' }, { heading: 'Så använder du resultatet', content: 'Börja med de tyngsta luckorna i grunden. När profil och företagsuppgifter är korrekta kan ni gå vidare med verklig konkurrens- och rankingmätning.' }], links: [{ href: '/ai-synlighet', label: 'Testa även AI-synlighet' }, { href: '/publicera/seo', label: 'Beskriv ett SEO-projekt' }] },
  {
    path: '/',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    h1: HOME_H1,
    priority: 1,
    changefreq: 'daily',
    links: [
      { label: 'Beskriv ditt projekt', href: '/publicera' },
      { label: 'Hitta byråer', href: '/byraer' },
      { label: 'För byråer', href: '/for-byraer' },
      { label: 'Artiklar och guider', href: '/artiklar' },
      { label: 'Webbutveckling', href: '/webbutveckling' },
      { label: 'E-handel', href: '/ehandel' },
      { label: 'SEO', href: '/seo' },
      { label: 'Digital marknadsföring', href: '/digital-marknadsforing' },
    ],
    faq: HOME_FAQ,
  },
  { path: '/publicera', title: 'Publicera uppdrag – få offerter från digitala byråer | Updro', description: 'Beskriv ditt digitala projekt gratis. Briefen granskas och högst tre relevanta byråer kan lämna offert.', h1: 'Beskriv ditt uppdrag och jämför offerter', priority: 0.9, changefreq: 'weekly' },
  { path: '/publicera/webbutveckling', title: 'Publicera webbutvecklingsuppdrag – jämför webbyråer | Updro', description: 'Beskriv webbutvecklingsuppdraget gratis. Briefen granskas och högst tre relevanta webbyråer kan lämna offert.', h1: 'Publicera ett webbuppdrag och jämför byråer', priority: 0.9, changefreq: 'weekly' },
  { path: '/byraer', title: 'Hitta digitala byråer i Sverige | Updro', description: 'Jämför webbyråer, SEO-byråer, e-handelsbyråer och digitala specialister i Sverige.', h1: 'Hitta rätt digital byrå', priority: 0.9, changefreq: 'weekly' },
  {
    path: '/priser',
    title: pricingTitle,
    description: pricingIntro,
    h1: pricingHeading,
    priority: 0.8,
    changefreq: 'weekly',
    faq: pricingQuestions,
    cta: { label: 'Skapa byråkonto', href: '/registrera/byra' },
    links: [{ label: 'Beskriv ett projekt gratis', href: '/publicera' }],
  },
  {
    path: '/for-byraer',
    title: 'Få fler kunder som webbyrå – digitala leads utan provision | Updro',
    description: 'Få digitala leads till din webbyrå eller digitalbyrå. 5 gratis leads, max tre byråer per uppdrag, brief före köp och 0 % projektprovision.',
    h1: 'Få fler relevanta uppdrag. Behåll hela projektvärdet.',
    priority: 0.9,
    changefreq: 'weekly',
    links: [
      { label: 'Se priser för byråer', href: '/priser' },
      { label: 'Skapa byråkonto', href: '/registrera/byra' },
      { label: 'Jämför Updro och Partna', href: '/partna-alternativ' },
      { label: 'Byt från Partna', href: '/for-byraer/byt-fran-partna' },
    ],
    faq: [
      { q: 'Tar Updro provision när vi vinner ett projekt?', a: 'Nej. Updro tar ingen procent av offert- eller projektvärdet när beställaren väljer er. Ni betalar enligt vald lead- eller abonnemangsmodell.' },
      { q: 'Vad kostar ett lead på Updro?', a: 'Ett enskilt valt lead kostar 99 kronor exklusive moms. Ni ser brief, kategori, budget och tidsram innan ni väljer att låsa upp kontakten.' },
      { q: 'Hur många byråer konkurrerar om samma uppdrag?', a: 'Högst tre byråer kan lämna offert på samma uppdrag.' },
      { q: 'Måste vi teckna abonnemang?', a: 'Nej. Ni kan använda pay-per-lead. För högre volym finns även månadskort med obegränsade upplåsningar under aktiv period.' },
      { q: 'Kan vi testa Updro innan vi betalar?', a: 'Ja. Nya byråkonton får 5 gratis leads under den inledande provperioden utan krav på kortuppgifter vid registrering.' },
    ],
  },
  { path: '/om-oss', title: 'Om Updro – marknadsplatsen för digitala uppdrag', description: 'Updro hjälper företag att hitta rätt digital byrå genom granskade briefar, högst tre offerter och tydligare beslutsunderlag.', h1: 'Om Updro', priority: 0.6, changefreq: 'monthly' },
  { path: '/artiklar', title: 'Artiklar och guider om digitala projekt | Updro', description: 'Guider om webb, SEO, e-handel, annonsering och digitala byråval för dig som ska köpa digitala tjänster.', h1: 'Artiklar och guider', priority: 0.8, changefreq: 'weekly', links: ARTICLES.map(article => ({ label: article.h1, href: `/artiklar/${article.slug}` })) },
  { path: '/verktyg', ...toolsIndexSeo, intro: toolsIndexSeo.description, priority: 0.8, changefreq: 'weekly' },
  { path: '/stader', title: 'Hitta digitala byråer per stad | Updro', description: 'Utforska digitala byråer per stad och jämför offerter från lokala och nationella specialister.', h1: 'Digitala byråer per stad', priority: 0.8, changefreq: 'weekly' },
  { path: '/jamfor', title: 'Jämför byråer och alternativ | Updro', description: 'Välj byrå för webb, e-handel, SEO eller design. Använd köpguiderna för att jämföra arbetsprover, offerter och ansvar.', h1: 'Så jämför du byråer och offerter', intro: 'Välj den tjänst du behöver. I köpguiderna hittar du frågor att ställa till byrån och underlag att be om innan du skriver avtal.', priority: 0.8, changefreq: 'weekly' },
  ...[WEB_AGENCY_FINDER, DIGITAL_AGENCY_FINDER].map(page => ({ ...agencyFinderStaticContent(page), priority: 0.9, changefreq: 'weekly' as const })),
  {
    path: '/hjalp-med-hemsida',
    title: 'Hjälp med hemsida – jämför offerter | Updro',
    description: 'Behöver du hjälp med hemsida? Så bestämmer du omfattning, vad det kostar och hur du får offert på hemsida från upp till tre byråer.',
    h1: 'Hjälp med hemsida – så vet du vad du ska beställa',
    priority: 0.8,
    changefreq: 'monthly',
    links: [
      { label: 'Vad kostar en hemsida?', href: '/webbutveckling/pris' },
      { label: 'Webbutveckling', href: '/webbutveckling' },
      { label: 'Hitta webbyrå', href: '/hitta-webbyra' },
      { label: 'Beskriv ditt projekt', href: '/publicera' },
    ],
    faq: [
      { q: 'Jag vet inte vad jag ska beställa – hur börjar jag?', a: 'Börja med målet i stället för lösningen. Skriv ner vad du vill att en besökare ska göra på sajten och vad som är fel med dagens situation. Byrån föreslår sedan omfattning och teknik.' },
      { q: 'Hur mycket ska ett litet företag räkna med att lägga på en hemsida?', a: 'En enkel företagssida på fem till tio sidor landar oftast mellan 15 000 och 50 000 kronor. Bokning, e-handel eller integrationer höjer nivån.' },
      { q: 'Måste jag ha budget klar innan jag begär offert?', a: 'Nej, men ett spann hjälper. Utan riktning gissar byråerna olika på omfattning och offerterna blir svåra att jämföra.' },
      { q: 'Vad kostar det att driva hemsidan efter lansering?', a: 'Domän och webbhotell kostar från några hundra kronor per år. Ett förvaltningsavtal med uppdateringar, säkerhet och backup ligger vanligen på 500–3 000 kronor per månad.' },
      { q: 'Äger jag hemsidan när den är klar?', a: 'Det ska stå i avtalet. Be om att domän, hostingkonto, källkod, designfiler och analyskonton står i ditt företags namn.' },
    ],
  },
  { path: '/redaktionell-policy', title: 'Redaktionell policy | Updro', description: 'Så arbetar Updro med granskning, kvalitet och transparens i guider och jämförelser.', h1: 'Redaktionell policy', priority: 0.4, changefreq: 'monthly' },
  { path: '/metod', title: 'Metod för jämförelser och guider | Updro', description: 'Läs hur Updro tar fram guider, jämförelser och rekommendationer för digitala projekt.', h1: 'Metod', priority: 0.4, changefreq: 'monthly' },
  { path: '/integritetspolicy', title: 'Integritetspolicy | Updro', description: 'Så hanterar Updro personuppgifter, cookies och dataskydd.', h1: 'Integritetspolicy', priority: 0.3, changefreq: 'yearly' },
  { path: '/villkor', title: 'Villkor | Updro', description: 'Villkor för att använda Updros marknadsplats och offerttjänst.', h1: 'Villkor', priority: 0.3, changefreq: 'yearly' },
  { path: '/cookies', title: 'Cookiepolicy | Updro', description: 'Information om hur Updro använder cookies och liknande tekniker.', h1: 'Cookiepolicy', priority: 0.3, changefreq: 'yearly' },
  { path: '/partna-alternativ', title: 'Partna pris 2026 & alternativ – Updro vs Partna', description: 'Jämför Updro och Partna för digitala uppdrag: leadpris, abonnemang, konkurrens per uppdrag, slagavgift och hur total kostnad kan skilja sig.', h1: 'Partna pris 2026 – och hur Updro skiljer sig', priority: 0.9, changefreq: 'weekly', links: [{ label: 'Alla jämförelser', href: '/jamfor' }, { label: 'För byråer', href: '/for-byraer' }, { label: 'Byt från Partna', href: '/for-byraer/byt-fran-partna' }] },
  { path: '/swivrr-alternativ', title: 'Alternativ till Swivrr – jämför Updro och Swivrr', description: 'Jämför Updro och Swivrr för digitala uppdrag: antal offerter, byråpriser, AI-brief, prisuppskattning, prisguider och byråprofiler.', h1: 'Updro eller Swivrr – vad passar bäst?', priority: 0.8, changefreq: 'monthly', links: [{ label: 'Alla jämförelser', href: '/jamfor' }] },
  { path: '/for-byraer/byt-fran-partna', title: 'Testa Updro som alternativ till Partna – för digitala byråer', description: 'Jämför pris, konkurrens per uppdrag och produktflöde. Börja med 5 gratis leads och mät faktisk kostnad per vunnen affär.', h1: 'Testa Updro parallellt – byt först när siffrorna säger det', priority: 0.8, changefreq: 'monthly', links: [{ label: 'För byråer', href: '/for-byraer' }, { label: 'Saklig jämförelse Updro och Partna', href: '/partna-alternativ' }] },
  { path: '/bekrafta-epost', title: 'Bekräfta e-post | Updro', description: 'Bekräfta din e-postadress för ditt Updro-konto.', h1: 'Bekräfta e-post', priority: 0.1, changefreq: 'yearly', noindex: true },
  { path: '/support', title: 'Support | Updro', description: 'Kontakta Updros support för hjälp med uppdrag, offerter, konto eller fakturering.', h1: 'Support', priority: 0.4, changefreq: 'monthly', intro: 'Mejla info@auroramedia.se för hjälp med ditt konto, uppdrag eller betalning. Ange kontots e-postadress och eventuell uppdragsreferens. Skicka aldrig lösenord eller bekräftelselänkar.', sections: [{ heading: 'Saknar du bekräftelsemejlet?', content: 'Du kan skicka bekräftelsen igen på inloggningssidan. Kontrollera även skräpposten.' }, { heading: 'Vad händer efter att jag skickat ett uppdrag?', content: 'Updro granskar förfrågan innan relevanta byråer kan lämna offert. Du kan få högst tre offerter och väljer själv om du vill gå vidare.' }], links: [{ label: 'Logga in och skicka bekräftelse igen', href: '/logga-in' }, { label: 'Återställ lösenord', href: '/aterstall-losenord' }, { label: 'Priser och betalning', href: '/priser' }] },
  { path: '/rapportera-innehall', title: 'Rapportera innehåll | Updro', description: 'Anmäl misstänkt olagligt innehåll eller överklaga ett modereringsbeslut.', h1: 'Rapportera innehåll eller överklaga beslut', priority: 0.3, changefreq: 'yearly' },
  { path: '/integritet/prospektering', title: 'Integritetsinformation för prospektering | Updro', description: 'GDPR-information om Updros begränsade research av offentliga företagswebbplatser.', h1: 'Integritetsinformation för företagsprospektering', priority: 0.3, changefreq: 'yearly' },
]

const categoryRoutes = (): StaticSeoRoute[] => SERVICE_CATEGORIES.map(category => ({
  path: `/byraer/kategori/${category.slug}`,
  title: `${categoryAgencyLabel(category.slug, category.name)} i Sverige | Updro`,
  description: categoryMeta(category.slug, category.name),
  sections: [{ heading: 'Så får du jämförbara offerter', content: categoryAdvice(category.slug) }, ...(category.slug === 'ux-ui-design' ? [uxBuyerQuestion] : [])],
  cta: { label: 'Beskriv ditt projekt', href: seoLeadPath(category.slug) },
  h1: `${categoryAgencyLabel(category.slug, category.name)} i Sverige`,
  priority: 0.7,
  changefreq: 'weekly' as const,
  links: [
    { label: 'Alla byråer', href: '/byraer' },
    ...SERVICE_CATEGORIES.filter(other => other.slug !== category.slug).map(other => ({ label: `${other.name}-byråer`, href: `/byraer/kategori/${other.slug}` })),
  ],
}))

const serviceRoutes = (): StaticSeoRoute[] => SEO_PAGES.flatMap((page: any) => [
  { path: `/${page.categorySlug}`, title: page.metaTitle, description: completeMetaDescription(page.metaDesc || page.intro), h1: page.h1 || page.categoryName, intro: page.intro, sections: page.sections, priority: 0.9, changefreq: 'weekly', cta: { label: 'Jämför offerter gratis', href: `/publicera/${page.categorySlug}` }, links: (page.subPages || []).map((subPage: any) => ({ label: subPage.h1 || subPage.title, href: `/${page.categorySlug}/${subPage.slug}` })), faq: (page.faq || []) },
  ...(page.subPages || []).map((subPage: any) => ({ path: `/${page.categorySlug}/${subPage.slug}`, title: subPage.title || `${page.categoryName} ${words(subPage.slug)} | Updro`, description: completeMetaDescription(subPage.metaDesc || subPage.intro), h1: subPage.h1 || `${page.categoryName} ${words(subPage.slug)}`, intro: subPage.intro, sections: subPage.sections, cta: { label: "Jämför offerter gratis", href: seoLeadPath(page.categorySlug) }, priority: 0.7, changefreq: 'monthly' as const, links: [{ label: page.categoryName, href: `/${page.categorySlug}` }, ...((subPage.relatedLinks || []).slice(0, 6))], faq: (subPage.faq || []) })),
])

const cityRoutes = (profiles?: PublicProfile[]): StaticSeoRoute[] => CITIES.flatMap(city => {
  const cityDeep = CITY_DEEP[city.slug]
  const cityPath = '/byraer/' + city.slug
  const services = SERVICE_CATEGORIES.map(service => {
    const agencies = localAgencies(city.slug, service.slug, profiles)
    const page = cityServiceGuide(city, service, agencies)
    const noindex = !shouldIndexCityService(city.slug, service.slug, profiles)
    return {
      path: cityPath + '/' + service.slug, h1: page.h1, title: page.title, description: page.description,
      intro: page.intro, sections: page.sections, faq: page.faq, nearbyLinks: page.nearbyLinks,
      directory: { heading: page.directoryHeading, agencies },
      cta: { label: 'Jämför offerter gratis', href: seoLeadPath(service.slug) },
      priority: noindex ? 0.2 : 0.7, changefreq: 'monthly' as const, noindex,
      links: [
        { label: 'Digitala byråer i ' + city.name, href: cityPath },
        { label: categoryAgencyLabel(service.slug, service.name) + ' i Sverige', href: '/byraer/kategori/' + service.slug },
      ],
    }
  })
  return [{
    path: cityPath, title: cityDeep?.searchTitle ?? 'Digitala byråer i ' + city.name + ' – jämför offerter | Updro',
    h1: 'Digitala byråer i ' + city.name,
    description: cityDeep?.searchDescription ?? trunc(cityDeep?.intro || 'Jämför digitala byråer i ' + city.name + ' och se deras tjänster.'),
    intro: cityDeep?.intro, directory: { heading: 'Byråer i ' + city.name, agencies: localAgencies(city.slug, undefined, profiles) },
    sections: cityDeep?.sections.map(section => ({ heading: section.heading, content: section.paragraphs.join('\n\n') })),
    priority: 0.8, changefreq: 'weekly' as const, faq: cityDeep?.faq, lastmod: cityDeep?.reviewedAt,
    cta: cityDeep?.leadLabel ? { label: cityDeep.leadLabel, href: '/publicera' } : undefined,
    links: services.filter(page => !page.noindex).map(page => ({ label: page.h1, href: page.path })),
  }, ...services]
})

const profileRoutes = (profiles: PublicProfile[]): StaticSeoRoute[] => profiles
  .filter(profile => !!profile.company_name.trim() && isPublicAgencySlug(profile.slug) && !isExcludedPublicAgency(profile))
  .map(profile => ({
    path: `/byra/${profile.slug}`, title: `${profile.company_name} – Byråprofil | Updro`,
    description: `Se ${profile.company_name}s profil på Updro. Tjänster och presentation. Beskriv ditt projekt och jämför offerter.`,
    h1: profile.company_name, intro: profile.bio?.trim() || profile.categories.map(categoryLabel).join(', '),
    agency: profile, priority: 0.6, changefreq: 'monthly',
    // Sparse registrations remain accessible but do not become search landing pages.
    noindex: !shouldIndexPublicAgency(profile),
    sections: [
      ...(isUpdroOperatorAgency(profile) ? [{ heading: 'Ägarrelation', content: UPDRO_OPERATOR_DISCLOSURE }] : []),
      ...(profile.categories.length ? [{ heading: 'Tjänster', content: profile.categories.map(category => '- ' + categoryLabel(category)).join('\n') }] : []),
      ...(profile.city ? [{ heading: 'Ort', content: profile.city }] : []),
    ],
    links: [{ label: 'Alla byråprofiler', href: '/byraer' }],
    cta: { label: 'Beskriv ditt projekt', href: seoLeadPath(profile.categories[0]) },
  }))

const contentRoutes = (articles: ArticlePage[]): StaticSeoRoute[] => [
  ...COMPARISON_PAGES.map((page: any) => ({ path: `/${page.slug}`, title: page.metaTitle || page.title || `${words(page.slug)} | Updro`, description: trunc(page.metaDesc || page.description || `Jämför ${words(page.slug)}.`), h1: page.h1 || page.title || words(page.slug), intro: page.intro, sections: page.sections, sources: page.sources, cta: { label: "Jämför offerter gratis", href: seoLeadPath(page.category) }, priority: 0.8, changefreq: 'monthly' as const, links: [{ label: 'Alla jämförelser', href: '/jamfor' }, ...(page.relatedLinks || [])], faq: page.faq, lastmod: page.reviewedAt, article: page.reviewedAt ? { modified: page.reviewedAt } : undefined })),
  ...articles.map(article => ({ path: `/artiklar/${article.slug}`, title: article.metaTitle, description: article.metaDesc, h1: article.h1, intro: article.intro, sections: article.sections, faq: article.faq, sources: article.sources, priority: 0.7, changefreq: 'monthly' as const, lastmod: article.updatedDate || article.publishedDate, article: { published: article.publishedDate, modified: article.updatedDate || article.publishedDate }, links: [{ label: 'Alla artiklar', href: '/artiklar' }, ...article.relatedLinks], cta: { label: 'Beskriv ditt projekt', href: '/publicera' } })),
  ...TOOLS.map(tool => ({
    path: `/verktyg/${tool.slug}`, title: tool.metaTitle, description: trunc(tool.metaDesc),
    h1: tool.h1, intro: tool.intro, sections: tool.sections, priority: 0.7, changefreq: 'monthly' as const,
    links: [{ label: 'Alla verktyg', href: '/verktyg' }, ...tool.relatedLinks],
  })),
  ...PRICE_GUIDES.map(guide => ({ path: `/priser/${guide.slug}`, title: guide.title, description: trunc(guide.metaDescription), h1: guide.h1, intro: guide.quickAnswer, sections: [{ heading: 'Prisintervall per nivå', content: guidePriceTable(guide) }, { heading: 'Vad påverkar priset?', content: guide.drivers.map(driver => '- ' + driver).join('\n') }], priority: 0.8, changefreq: 'monthly' as const, links: [{ label: 'Alla prisguider', href: '/priser' }, ...PRICE_GUIDES.filter(other => other.slug !== guide.slug).map(other => ({ label: other.h1, href: `/priser/${other.slug}` }))], faq: guide.faq })),
]

// Hubs expose every child, including pages outside the main navigation.
const hubLinks = (articles: ArticlePage[]): Record<string, { label: string; href: string }[]> => ({
  '/byraer': [
    ...SERVICE_CATEGORIES.map(category => ({ label: `${categoryAgencyLabel(category.slug, category.name)} i Sverige`, href: `/byraer/kategori/${category.slug}` })),
    ...CITIES.map(city => ({ label: `Digitala byråer i ${city.name}`, href: `/byraer/${city.slug}` })),
  ],
  '/stader': CITIES.map(city => ({ label: `Digitala byråer i ${city.name}`, href: `/byraer/${city.slug}` })),
  '/jamfor': [
    ...COMPARISON_PAGES.map(page => ({ label: page.h1, href: `/${page.slug}` })),
    { label: 'Alternativ till Partna', href: '/partna-alternativ' },
    { label: 'Alternativ till Swivrr', href: '/swivrr-alternativ' },
    { label: 'Byt från Partna (för byråer)', href: '/for-byraer/byt-fran-partna' },
  ],
  '/artiklar': articles.map(article => ({ label: article.h1, href: `/artiklar/${article.slug}` })),
  '/verktyg': TOOLS.map(tool => ({ label: tool.h1, href: `/verktyg/${tool.slug}` })),
  '/priser': PRICE_GUIDES.map(guide => ({ label: guide.h1, href: `/priser/${guide.slug}` })),
  '/integritetspolicy': [{ label: 'Integritetsinformation för prospektering', href: '/integritet/prospektering' }],
})

const deepEnrichedPaths = new Set([
  ...SEO_PAGES.flatMap(page => [`/${page.categorySlug}`, ...(page.subPages || []).map(sub => `/${page.categorySlug}/${sub.slug}`)]),
  ...ARTICLES.map(article => `/artiklar/${article.slug}`),
  ...COMPARISON_PAGES.filter(page => !page.reviewedAt).map(page => `/${page.slug}`),
])

// All consumers (prerender, sitemap and tests) receive the production content.
// Clone mutable arrays before mergeDeep so the shared source data stays intact.
export const getAllStaticSeoRoutes = (profiles?: PublicProfile[], cmsArticles: ArticlePage[] = []): StaticSeoRoute[] => {
  const articles = [...ARTICLES.filter(source => !cmsArticles.some(page => page.slug === source.slug)), ...cmsArticles]
  const map = new Map<string, StaticSeoRoute>()
  const agencies = profileRoutes(profiles ?? [])
  for (const route of [...baseRoutes(), ...serviceRoutes(), ...cityRoutes(profiles), ...categoryRoutes(), ...contentRoutes(articles), ...agencies]) {
    if (!resolveLegacyRedirect(route.path)) map.set(route.path, route)
  }
  const hubs = hubLinks(articles)
  hubs['/byraer']!.push(...agencies.filter(route => !route.noindex).map(route => ({
    label: route.agency && isUpdroOperatorAgency(route.agency) ? route.h1 + ' (driver Updro)' : route.h1,
    href: route.path,
  })))
  const noindexPaths = new Set([...map.values()].filter(route => route.noindex).map(route => route.path))
  return [...map.values()].map(route => {
    const enriched = { ...route, sections: [...(route.sections || [])], faq: [...(route.faq || [])] }
    if (route.path === '/partna-alternativ') {
      enriched.title = 'Partna pris 2026 & alternativ – Updro vs Partna'
      enriched.description = `Jämför Partna och Updro: ${PARTNA_FACTS.payAsYouGo} kr per Partna-förfrågan, ${Math.round(PARTNA_FACTS.successFeeRate * 100)} % slagavgift vid vunnen affär, upp till ${PARTNA_FACTS.maxOffers} offerter – mot Updros 99 kr per valt lead och max tre byråer.`
      enriched.h1 = 'Partna pris och alternativ – Updro vs Partna'
      enriched.faq = PARTNA_FAQS.map(item => ({ q: item.q, a: item.a }))
    }
    if (deepEnrichedPaths.has(route.path)) mergeDeep(enriched, route.path)
    const seen = new Set<string>()
    enriched.links = [...(route.links || []), ...(hubs[route.path] || [])].flatMap(link => {
      const href = publicContentHref(link.href)
      return href ? [{ ...link, href: canonicalInternalHref(href) }] : []
    }).filter(link => {
      if (noindexPaths.has(link.href) || link.href === route.path || seen.has(link.href)) return false
      seen.add(link.href)
      return true
    })
    return enriched
  })
}

export const getIndexableSeoRoutes = (profiles?: PublicProfile[]) => getAllStaticSeoRoutes(profiles).filter(route => !route.noindex)
export const getNoindexSeoRoutes = (profiles?: PublicProfile[]) => getAllStaticSeoRoutes(profiles).filter(route => route.noindex)

const section = (path: string): SitemapSection => {
  if (path.startsWith('/artiklar/')) return 'articles'
  if (path.startsWith('/verktyg/')) return 'tools'
  if (path.startsWith('/byraer/') || path.startsWith('/stader/')) return 'cities'
  if (path === '/jamfor' || path.includes('jamfor') || path.startsWith('/basta-') || path.includes('alternativ') || path.includes('partna') || path.includes('swivrr')) return 'comparisons'
  return 'main'
}

const urlset = (routes: StaticSeoRoute[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(route => `  <url><loc>${abs(route.path)}</loc>${route.lastmod ? `<lastmod>${route.lastmod}</lastmod>` : ''}<changefreq>${route.changefreq}</changefreq><priority>${route.priority.toFixed(1)}</priority></url>`).join('\n')}\n</urlset>`
export const generateSitemapXml = (routes = getIndexableSeoRoutes()) => urlset(routes)
export const generateSectionSitemapXml = (sitemapSection: SitemapSection, indexable = getIndexableSeoRoutes()) => {
  const routes = indexable.filter(route => section(route.path) === sitemapSection)
  return routes.length ? urlset(routes) : null
}
export const generateSitemapIndexXml = (routes = getIndexableSeoRoutes()) => `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SITEMAP_SECTIONS.filter(sitemapSection => routes.some(route => section(route.path) === sitemapSection)).map(sitemapSection => `  <sitemap><loc>${SITE_URL}/sitemap-${sitemapSection}.xml</loc></sitemap>`).join('\n')}\n</sitemapindex>`

export interface Breadcrumb {
  name: string
  path: string
}

let routeH1ByPath: Map<string, string> | null = null
const lookupH1 = (path: string): string | undefined => {
  routeH1ByPath ??= new Map(getAllStaticSeoRoutes().map(route => [route.path, route.h1]))
  return routeH1ByPath.get(path)
}

// Brödsmulor för undersidor: Hem > … > aktuell sida. Startsidan har inga.
export const getBreadcrumbs = (route: StaticSeoRoute): Breadcrumb[] => {
  if (route.path === '/') return []
  const segments = route.path.split('/').filter(Boolean)
  const crumbs: Breadcrumb[] = [{ name: 'Hem', path: '/' }]
  segments.forEach((segment, index) => {
    const path = `/${segments.slice(0, index + 1).join('/')}`
    const isLast = index === segments.length - 1
    const name = isLast ? route.h1 : lookupH1(path)
    if (name) crumbs.push({ name, path })
  })
  return crumbs
}

const jsonLd = (route: StaticSeoRoute) => {
  const breadcrumbs = getBreadcrumbs(route)
  const pageSchema = route.directory
    ? localDirectorySchema({ url: abs(route.path), name: route.h1, description: route.description, agencies: route.directory.agencies })
    : { '@type': 'WebPage', '@id': `${abs(route.path)}#webpage`, url: abs(route.path), name: route.title, headline: route.h1, description: route.description, inLanguage: 'sv-SE' }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'Updro', legalName: 'Aurora Media AB', description: BRAND_DESCRIPTION, url: SITE_URL, logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo-updro.png`, width: 800, height: 512 }, email: 'info@auroramedia.se' }, { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: 'Updro', publisher: { '@id': `${SITE_URL}/#organization` }, inLanguage: 'sv-SE' }, pageSchema, ...(breadcrumbs.length ? [{ '@type': 'BreadcrumbList', '@id': `${abs(route.path)}#breadcrumb`, itemListElement: breadcrumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, item: abs(crumb.path) })) }] : []), ...(route.agency ? [{ '@type': 'ProfessionalService', '@id': abs(route.path), name: route.agency.company_name, url: abs(route.path), description: route.agency.bio || route.description, areaServed: route.agency.city || 'Sverige', ...(route.agency.city ? { address: { '@type': 'PostalAddress', addressLocality: route.agency.city, addressCountry: 'SE' } } : {}) }] : []), ...(route.article ? [{ '@type': 'Article', '@id': `${abs(route.path)}#article`, headline: route.h1, description: route.description, ...(route.article.published ? { datePublished: route.article.published } : {}), ...(route.article.modified ? { dateModified: route.article.modified } : {}), author: { '@type': 'Organization', name: 'Updro-redaktionen', url: `${SITE_URL}/redaktionell-policy` }, publisher: { '@id': `${SITE_URL}/#organization` }, mainEntityOfPage: { '@id': `${abs(route.path)}#webpage` }, image: ogImageFor(route.path), inLanguage: 'sv-SE' }] : []), ...(route.faq?.length ? [{ '@type': 'FAQPage', mainEntity: route.faq.map(faq => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })) }] : [])] }).replace(/</g, '\\u003c')
}

export const ogImageFor = (path: string): string => {
  const fallback = getOgImage()
  for (const segment of path.split('/').filter(Boolean).reverse()) {
    for (const candidate of [segment, segment.replace(/-/g, '')]) {
      const image = getOgImage(candidate)
      if (image !== fallback) return image
    }
  }
  return section(path) === 'comparisons' ? getOgImage('jamfor') : fallback
}

const homeHeroPreload = '<link rel="preload" as="image" href="/images/home/studio-hero.webp" imagesrcset="/images/home/studio-hero-small.webp 720w, /images/home/studio-hero.webp 1450w" imagesizes="(min-width: 1264px) 1200px, (max-width: 767px) calc(100vw - 32px), calc(100vw - 64px)" fetchpriority="high" />'

const head = (route: StaticSeoRoute) => [...(route.path === '/' ? [homeHeroPreload] : []), `<title>${esc(route.title)}</title>`, `<meta name="description" content="${esc(route.description)}" />`, `<meta name="robots" content="${route.noindex ? (isPrivateRoute(route.path) ? 'noindex, nofollow' : 'noindex, follow') : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}" />`, `<link rel="canonical" href="${abs(route.path)}" />`, `<meta property="og:type" content="${route.article ? 'article' : route.agency ? 'profile' : 'website'}" />`, `<meta property="og:site_name" content="Updro" />`, `<meta property="og:locale" content="sv_SE" />`, `<meta property="og:url" content="${abs(route.path)}" />`, `<meta property="og:title" content="${esc(route.title)}" />`, `<meta property="og:description" content="${esc(route.description)}" />`, `<meta property="og:image" content="${ogImageFor(route.path)}" />`, `<meta name="twitter:image" content="${ogImageFor(route.path)}" />`, `<meta name="twitter:card" content="summary_large_image" />`, `<meta name="twitter:title" content="${esc(route.title)}" />`, `<meta name="twitter:description" content="${esc(route.description)}" />`, `<script type="application/ld+json" id="updro-static-schema" data-updro-seo-route="${esc(route.path)}">${jsonLd(route)}</script>`].join('\n    ')

// Crawlbar header som speglar Navbar.tsx: logotyp, huvudlänkar, samtliga
// tjänstekategorier (samma data som nav-dropdownen) och CTA:n.
const staticHeader = () => `<header><nav aria-label="Huvudnavigation"><a href="/">Updro</a><a href="/byraer">Hitta byrå</a><a href="/for-byraer">För byråer</a><a href="/om-oss">Om Updro</a><a href="/publicera">Beskriv ditt projekt</a></nav><nav aria-label="Kategorier"><ul>${getCategoryNavLinks().map(link => `<li><a href="${esc(link.href)}">${esc(link.label)}</a></li>`).join('')}</ul></nav></header>`

const staticBreadcrumbs = (route: StaticSeoRoute) => {
  const crumbs = getBreadcrumbs(route)
  if (!crumbs.length) return ''
  return `<nav aria-label="Brödsmulor"><ol>${crumbs.map((crumb, index) => index === crumbs.length - 1 ? `<li aria-current="page">${esc(crumb.name)}</li>` : `<li><a href="${esc(crumb.path)}">${esc(crumb.name)}</a></li>`).join('')}</ol></nav>`
}

// Crawlbar footer som speglar Footer.tsx – samma länkdata (FOOTER_*).
const staticFooter = () => `<footer><p>Jämför digitala byråer och offerter utan massutskick.</p>${FOOTER_COLUMNS.map(column => `<nav aria-label="${esc(column.title)}"><h2>${esc(column.title)}</h2><ul>${column.links.map(link => `<li><a href="${esc(link.href)}">${esc(link.label)}</a></li>`).join('')}</ul></nav>`).join('')}<nav aria-label="Byråer per stad"><span>Byråer i</span>${FOOTER_CITY_LINKS.map(city => `<a href="${esc(city.href)}">${esc(city.label)}</a>`).join('')}<a href="/stader">Alla städer</a></nav><nav aria-label="Juridik">${FOOTER_LEGAL_LINKS.map(link => `<a href="${esc(link.href)}">${esc(link.label)}</a>`).join('')}</nav><p>© ${new Date().getFullYear()} Updro – Aurora Media AB, org.nr 559272-0220</p></footer>`

const convertCta = (route: StaticSeoRoute) => route.cta ? `<p><a href="${esc(route.cta.href)}">${esc(route.cta.label)}</a></p>` : ''

const staticText = (text: string) => text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map(part => {
  if (part.startsWith('**') && part.endsWith('**')) return `<strong>${esc(part.slice(2, -2))}</strong>`
  const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  if (link) {
    const label = link[1]!
    const href = link[2]!
    try {
      const url = new URL(href, SITE_URL)
      const supported = href.startsWith('https://') || /^\/(?!\/)/.test(href)
      if (supported && url.protocol === 'https:' && !url.username && !url.password && !/[\\\s]/.test(href)) {
        return `<a href="${esc(href)}">${esc(label)}</a>`
      }
    } catch { /* Keep unsupported destinations as escaped text. */ }
  }
  return esc(part)
}).join('')
const staticMarkdown = (text: string) => text.split('\n\n').map(block => {
  const lines = block.trim().split('\n')
  if (lines.every(line => /^-\s/.test(line))) return `<ul>${lines.map(line => `<li>${staticText(line.replace(/^-\s/, ''))}</li>`).join('')}</ul>`
  if (lines.every(line => /^\d+\.\s/.test(line))) return `<ol>${lines.map(line => `<li>${staticText(line.replace(/^\d+\.\s/, ''))}</li>`).join('')}</ol>`
  if (lines.length > 1 && lines.every(line => line.trim().startsWith('|') && line.trim().endsWith('|'))) {
    const rows = lines.filter(line => !/^\|[\s|:-]+\|$/.test(line)).map(line => line.trim().slice(1, -1).split('|').map(cell => staticText(cell.trim())))
    return `<table><thead><tr>${rows[0]!.map(cell => `<th>${cell}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  }
  return `<p>${staticText(block)}</p>`
}).join('')
const staticSections = (route: StaticSeoRoute) => (route.sections || []).map(section => `<section><h2>${esc(section.heading)}</h2>${staticMarkdown(section.content)}</section>`).join('')
const staticSources = (route: StaticSeoRoute) => route.sources?.length ? `<section><h2>Källor och vidare läsning</h2><ul>${route.sources.map(source => `<li><a href="${esc(source.href)}">${esc(source.label)}</a></li>`).join('')}</ul></section>` : ''

const staticDirectory = (directory: StaticSeoRoute['directory']) => {
  if (!directory) return ''
  const cards = directory.agencies.map(agency =>
    `<li><h3>${esc(agency.name)}</h3><p>${agency.profile ? 'Profil på Updro' : 'Redaktionell listning'}</p>${agency.operatorOwned ? '<p>' + esc(UPDRO_OPERATOR_DISCLOSURE) + '</p>' : ''}<p>${esc(agency.description)}</p><a href="${esc(agency.href)}" aria-label="${esc(agency.name)}, ${agency.profile ? 'Updro-profil' : 'byråns webbplats'}">${agency.profile ? 'Updro-profil' : 'Byråns webbplats'}</a></li>`
  )
  const disclosure = directory.agencies.some(agency => !agency.profile) ? '<p>' + esc(EDITORIAL_AGENCY_DISCLOSURE) + '</p>' : ''
  return `<section><h2>${esc(directory.heading)}</h2>${disclosure}${cards.length ? '<ul>' + cards.join('') + '</ul>' : '<p>Vi har ännu ingen lokal byrå att visa här.</p>'}</section>`
}
const staticNearby = (route: StaticSeoRoute) => route.nearbyLinks?.length
  ? '<nav aria-label="Samma tjänst i närliggande städer"><h2>Samma tjänst i närliggande städer</h2><ul>' + route.nearbyLinks.map(link => `<li><a href="${esc(link.href)}">${esc(link.label)}</a></li>`).join('') + '</ul></nav>'
  : ''

const body = (route: StaticSeoRoute) => `${staticHeader()}<main id="static-seo-content" data-static-route="${esc(route.path)}">${staticBreadcrumbs(route)}<h1>${esc(route.h1)}</h1><p>${esc(route.intro || route.description)}</p>${staticDirectory(route.directory)}${convertCta(route)}${staticSections(route)}${staticSources(route)}${route.links?.length ? `<section><h2>Relaterade sidor</h2><ul>${route.links.map(link => `<li><a href="${esc(link.href)}">${esc(link.label)}</a></li>`).join('')}</ul></section>` : ''}${route.faq?.length ? `<section><h2>Vanliga frågor</h2>${route.faq.map(faq => `<article><h3>${esc(faq.q)}</h3><p>${esc(faq.a)}</p></article>`).join('')}</section>` : ''}${staticNearby(route)}</main>${staticFooter()}`

export const renderStaticHtml = (template: string, route: StaticSeoRoute) => {
  let html = template
    .replace(/[ \t]*<title>[\s\S]*?<\/title>\s*\n?/gi, '')
    .replace(/[ \t]*<meta\s+name="description"[^>]*>\s*\n?/gi, '')
    .replace(/[ \t]*<meta\s+name="robots"[^>]*>\s*\n?/gi, '')
    .replace(/[ \t]*<link\s+rel="canonical"[^>]*>\s*\n?/gi, '')
    .replace(/[ \t]*<meta\s+property="og:[^>]*>\s*\n?/gi, '')
    .replace(/[ \t]*<meta\s+name="twitter:[^>]*>\s*\n?/gi, '')
    .replace(/[ \t]*<script type="application\/ld\+json">[\s\S]*?<\/script>\s*\n?/gi, '')
  if (!html.includes('</head>')) throw new Error(`renderStaticHtml: mallen saknar </head> – kan inte skriva head-metadata för ${route.path}`)
  html = html.replace('</head>', `    ${head(route)}\n  </head>`)
  const rootPattern = /<div id="root">[\s\S]*?<\/div>/
  if (!rootPattern.test(html)) throw new Error(`renderStaticHtml: kunde inte ersätta <div id="root"> för ${route.path} – mallen saknar rot-elementet. Bygget avbryts i stället för att skapa en tom sida.`)
  return html.replace(rootPattern, `<div id="root">${body(route)}</div>`)
}

/** Structured head data for server rendering. Mirrors head() above. */
export const staticHeadData = (route: StaticSeoRoute) => ({
  path: route.path,
  title: route.title,
  description: route.description,
  robots: route.noindex ? (isPrivateRoute(route.path) ? 'noindex, nofollow' : 'noindex, follow') : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  canonical: abs(route.path),
  ogType: route.article ? 'article' : route.agency ? 'profile' : 'website',
  ogImage: ogImageFor(route.path),
  jsonLd: jsonLd(route),
})
export type StaticHeadData = ReturnType<typeof staticHeadData>
