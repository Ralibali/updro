import { TRIAL_LEADS } from './constants'

/** Title, description and h1 for single pages, written once so the server and the browser agree. */
export const PAGE_META = {
  agencies: {
    title: 'Digitala byråer i Sverige: sök på stad och tjänst | Updro',
    description: 'Hitta webbyråer, SEO-byråer, e-handelsbyråer och andra digitala byråer per stad. Läs profilerna eller beskriv ditt projekt och få högst tre offerter.',
    h1: 'Digitala byråer i Sverige',
  },
  cities: {
    title: 'Digitala byråer per stad | Updro',
    description: 'Välj din stad. Du ser vilka byråer som har kontor där, vad de gör och vad ett uppdrag kan kosta.',
    h1: 'Digitala byråer per stad',
  },
  articles: {
    title: 'Artiklar och guider om digitala projekt | Updro',
    description: 'Guider om webb, SEO, e-handel, annonsering och digitala byråval för dig som ska köpa digitala tjänster.',
    h1: 'Artiklar och guider',
  },
  suppliers: {
    title: 'Få fler kunder som webbyrå – digitala leads utan provision | Updro',
    description: `Få digitala leads till din webbyrå eller digitalbyrå. ${TRIAL_LEADS} gratis leads, max tre byråer per uppdrag, brief före köp och 0 % provision på vunna projekt.`,
    h1: 'Få fler relevanta uppdrag. Behåll hela projektvärdet.',
  },
  about: {
    title: 'Om Updro – digitala uppdrag och byråsamarbeten',
    description: 'Updro drivs av Aurora Media AB och hjälper företag att jämföra upp till tre offerter från digitala byråer.',
    h1: 'Om Updro',
  },
  publish: {
    title: 'Publicera uppdrag – få offerter från digitala byråer | Updro',
    description: 'Beskriv ditt digitala projekt gratis. Updro granskar briefen och högst tre relevanta byråer kan lämna offert. Du väljer själv om du vill gå vidare.',
    h1: 'Beskriv ditt uppdrag och jämför offerter',
  },
  publishWebsite: {
    title: 'Publicera webbutvecklingsuppdrag – jämför webbyråer | Updro',
    description: 'Beskriv webbutvecklingsuppdraget gratis. Updro granskar briefen och högst tre relevanta webbyråer kan lämna offert.',
    h1: 'Publicera ett webbuppdrag och jämför byråer',
  },
  editorialPolicy: {
    title: 'Redaktionell policy – så jobbar Updro med innehåll',
    description: 'Hur vi väljer ämnen, vilka källor vi använder och hur vi rättar fel. Updros redaktionella policy för guider och artiklar.',
    h1: 'Redaktionell policy',
  },
  method: {
    title: 'Vår metod – granskning och ett tydligare byråval | Updro',
    description: 'Läs hur projektbriefar och byråuppgifter hanteras på Updro och vad du själv bör kontrollera innan du väljer en byrå.',
    h1: 'Metod',
  },
  privacy: {
    title: 'Integritetspolicy | Updro',
    description: 'Läs hur Aurora Media AB behandlar personuppgifter i Updro enligt GDPR.',
    h1: 'Integritetspolicy',
  },
  terms: {
    title: 'Allmänna villkor | Updro',
    description: 'Allmänna villkor för beställare och byråer som använder Updro.',
    h1: 'Allmänna villkor',
  },
  cookies: {
    title: 'Cookiepolicy | Updro',
    description: 'Läs om Updros nödvändiga lagring, Google Analytics, Google Ads och hur du ändrar samtycke.',
    h1: 'Cookiepolicy',
  },
  support: {
    title: 'Support | Updro',
    description: 'Få hjälp med konto, bekräftelsemejl, uppdrag, offerter och betalningar på Updro.',
    h1: 'Support',
  },
} as const
