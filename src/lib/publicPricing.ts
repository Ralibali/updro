import { STRIPE_PRODUCTS, TRIAL_DAYS, TRIAL_LEADS } from './constants'

const leadPrice = STRIPE_PRODUCTS.lead.price
const monthlyPrice = STRIPE_PRODUCTS.monthly.price
const paidLeads = Math.floor(monthlyPrice / leadPrice) + 1

export const pricingHeading = 'Vad kostar Updro för byråer och beställare?'
export const pricingTitle = 'Updros priser för byråer och beställare'
export const pricingIntro = `Gratis för beställare. Som byrå betalar ni ${leadPrice} kr per uppdrag ni låser upp eller ${monthlyPrice.toLocaleString('sv-SE')} kr i månaden. Årskort finns också. Byråpriserna är exklusive moms.`
export const monthlyComparison = `Månadskortet blir billigare från ${paidLeads} betalda upplåsningar under samma månad. Antalet tillgängliga uppdrag varierar mellan kategorier.`

const pricingQuestionRows: [string, string][] = [
  ['Tar Updro provision när vi vinner ett projekt?', 'Nej. Updro tar ingen procent av offert- eller projektvärdet när beställaren väljer er. Ni betalar enligt vald lead- eller abonnemangsmodell.'],
  ['Vad innebär månadskortet?', `Månadskortet kostar ${monthlyPrice.toLocaleString('sv-SE')} kr/mån exkl. moms och ger obegränsade lead-upplåsningar medan abonnemanget är aktivt. Antalet tillgängliga uppdrag varierar över tid och mellan kategorier.`],
  ['Vad kostar årskortet?', `Årskortet kostar ${STRIPE_PRODUCTS.yearly.price.toLocaleString('sv-SE')} kr per år exkl. moms. Ni hittar det bland betalningsalternativen på byråkontot.`],
  ['Hur fungerar pay per lead?', `Ni betalar ${leadPrice} kr exkl. moms för varje lead ni själva väljer att låsa upp. Brief, kategori, budget och tidsram visas innan beslutet.`],
  ['Vad händer om kontaktuppgifterna är fel?', 'Ni kan skicka in en begäran om kreditprövning vid ogiltig kontakt, falsk förfrågan, dubblett eller tydligt felaktigt scope. Updro granskar ärendet innan krediten återförs.'],
  ['Hur fungerar de kostnadsfria krediterna?', `I standarderbjudandet får ett nytt byråkonto ${TRIAL_LEADS} lead-krediter som kan användas under den ${TRIAL_DAYS} dagar långa provperioden.`],
  ['Kan abonnemanget avslutas?', 'Ja. Månadskortet kan hanteras och avslutas via Stripe Billing Portal och har ingen uppsägningstid.'],
  ['När blir månadskortet billigare?', monthlyComparison],
]

export const pricingQuestions = pricingQuestionRows.map(([q, a]) => ({ q, a }))
