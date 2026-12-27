import { useState, useEffect } from 'react'
import { Link } from '@/lib/router-compat'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { Button } from '@/components/ui/button'
import { STRIPE_PRODUCTS, TRIAL_LEADS } from '@/lib/constants'
import { monthlyComparison, pricingHeading, pricingIntro, pricingQuestions, pricingTitle } from '@/lib/publicPricing'
import { DIGITAL_MARKETING_PRICE_LINK, PRICE_GUIDES, priceGuideHref } from '@/lib/priceGuideData'
import { Check, Gift, ArrowRight, RotateCcw, Eye, UsersRound, HandCoins } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { setSEOMeta } from '@/lib/seoHelpers'

const supplierPlans = [
  {
    id: 'lead',
    name: 'Pay per lead',
    price: STRIPE_PRODUCTS.lead.price,
    per: '/lead',
    description: 'För byråer som vill välja enstaka uppdrag och bara betala när ett lead är relevant.',
    features: [
      'Se projektbrief, budget och tidsram före köp',
      'Lås bara upp leads ni själva väljer',
      '0 % provision på projektvärdet när ni vinner',
      'Begär kreditprövning vid ogiltig kontakt',
      'Ingen bindningstid',
    ],
    cta: 'Starta med gratis krediter',
    highlighted: false,
  },
  {
    id: 'monthly',
    name: 'Månadskort',
    price: STRIPE_PRODUCTS.monthly.price,
    per: '/mån',
    description: 'För byråer som vill kunna låsa upp alla relevanta uppdrag som finns i deras kategorier.',
    features: [
      'Obegränsade upplåsningar under aktiv månad',
      '0 % provision på projektvärdet när ni vinner',
      'Samma brief, offert och chattfunktioner',
      'Högst tre byråer kan lämna offert per uppdrag',
      'Ingen uppsägningstid',
    ],
    cta: 'Prova gratis först',
    highlighted: true,
  },
]

const PricingPage = () => {
  const [allGuides, setAllGuides] = useState(false)
  const [tab, setTab] = useState<'supplier' | 'buyer'>('supplier')

  useEffect(() => {
    setSEOMeta({
      title: pricingTitle,
      description: pricingIntro,
      canonical: 'https://updro.se/priser',
    })
  }, [])

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="updro-page-heading py-14 md:py-20 text-center mb-10">
          <div className="container">
            <h1 className="font-display text-4xl md:text-5xl font-bold">{pricingHeading}</h1>
            <p className="text-muted-foreground mt-3 max-w-xl mx-auto">{pricingIntro}</p>

            <div className="flex justify-center mt-8">
              <div className="inline-flex bg-muted rounded-xl p-1">
                <button aria-pressed={tab === 'supplier'} onClick={() => setTab('supplier')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'supplier' ? 'bg-card shadow-sm' : ''}`}>För byråer</button>
                <button aria-pressed={tab === 'buyer'} onClick={() => setTab('buyer')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'buyer' ? 'bg-card shadow-sm' : ''}`}>För beställare</button>
              </div>
            </div>
          </div>
        </section>

        {tab === 'supplier' ? (
          <>
            <section className="container mb-12">
              <div className="bg-mint-gradient rounded-2xl p-6 md:p-8 text-center max-w-3xl mx-auto">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Gift className="h-5 w-5 text-accent" />
                  <span className="font-display font-bold text-lg">Testa innan ni betalar</span>
                </div>
                <p className="text-muted-foreground mb-4">I standarderbjudandet får nya byråer {TRIAL_LEADS} gratis leads utan slutdatum. Inget kreditkort krävs.</p>
                <Button className="bg-accent hover:bg-brand-mint-hover text-accent-foreground rounded-full px-6" asChild><Link to="/registrera/byra">Skapa byråkonto <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              </div>
            </section>

            <section className="container mb-16">
              <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                {supplierPlans.map(plan => (
                  <article key={plan.id} className={`bg-card rounded-2xl border p-7 relative flex flex-col ${plan.highlighted ? 'border-primary shadow-lg ring-2 ring-primary/20' : ''}`}>
                    {plan.highlighted && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold rounded-full px-3 py-1">Rekommenderad</span>}
                    <h2 className="font-display font-bold text-xl">{plan.name}</h2>
                    <p className="mt-2 text-sm text-muted-foreground min-h-[42px]">{plan.description}</p>
                    <div className="mt-5 mb-5">
                      <span className="text-4xl font-bold">{plan.price.toLocaleString('sv-SE')}</span>
                      <span className="text-muted-foreground ml-1">kr{plan.per} exkl. moms</span>
                    </div>
                    {plan.id === 'monthly' && <p className="text-sm text-muted-foreground mb-4 -mt-2">{monthlyComparison}</p>}
                    <ul className="space-y-2.5 mb-7 flex-1">
                      {plan.features.map(feature => (
                        <li key={feature} className="flex items-start gap-2 text-sm"><Check className="h-4 w-4 text-accent mt-0.5 flex-shrink-0" /><span>{feature}</span></li>
                      ))}
                    </ul>
                    <Button className="w-full rounded-xl" variant={plan.highlighted ? 'default' : 'outline'} asChild><Link to="/registrera/byra" className="mt-auto">{plan.cta}</Link></Button>
                  </article>
                ))}
              </div>
            </section>

            <section className="container mb-16">
              <div className="max-w-5xl mx-auto rounded-2xl border bg-muted/30 p-6 md:p-8">
                <h2 className="font-display text-2xl font-bold text-center mb-8">Det som gäller oavsett betalningsmodell</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="text-center"><Eye className="h-6 w-6 mx-auto text-primary" /><h3 className="font-semibold mt-3">Brief före upplåsning</h3><p className="text-sm text-muted-foreground mt-1">Bedöm relevansen innan en kredit används.</p></div>
                  <div className="text-center"><UsersRound className="h-6 w-6 mx-auto text-primary" /><h3 className="font-semibold mt-3">Max tre byråer</h3><p className="text-sm text-muted-foreground mt-1">Begränsad konkurrens på varje uppdrag.</p></div>
                  <div className="text-center"><HandCoins className="h-6 w-6 mx-auto text-primary" /><h3 className="font-semibold mt-3">0 % projektprovision</h3><p className="text-sm text-muted-foreground mt-1">Updro tar ingen procent av er offert när ni vinner.</p></div>
                  <div className="text-center"><RotateCcw className="h-6 w-6 mx-auto text-primary" /><h3 className="font-semibold mt-3">Kreditprövning</h3><p className="text-sm text-muted-foreground mt-1">Rapportera ogiltig kontakt, falskt lead eller tydligt fel scope.</p></div>
                </div>
              </div>
            </section>

            <section className="container mb-16 max-w-2xl mx-auto">
              <h2 className="font-display text-2xl font-bold text-center mb-8">Vanliga frågor</h2>
              <Accordion type="single" collapsible className="space-y-2">
                {pricingQuestions.map(({ q: question, a: answer }) => (
                  <AccordionItem key={question} value={question} className="bg-card rounded-xl border px-4">
                    <AccordionTrigger className="text-sm font-medium">{question}</AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground">{answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>
          </>
        ) : (
          <section className="container mb-16 text-center">
            <div className="max-w-lg mx-auto bg-card rounded-2xl border p-8">
              <h2 className="font-display text-3xl font-bold mb-2">Gratis för beställare</h2>
              <p className="text-muted-foreground mb-6">Det kostar inget att beskriva ett projekt, ta emot offerter eller välja att avstå.</p>
              <ul className="space-y-3 text-left max-w-sm mx-auto mb-6">
                {['Ingen registrering krävs för att börja', 'Briefen granskas före publicering', 'Högst tre byråer kan lämna offert', 'Jämför pris, upplägg och kompetens utan förpliktelse'].map(feature => (
                  <li key={feature} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-accent" /> {feature}</li>
                ))}
              </ul>
              <Button className="bg-accent hover:bg-brand-mint-hover text-accent-foreground rounded-full px-6" asChild><Link to="/publicera">Beskriv ditt projekt <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            </div>
          </section>
        )}

        <section aria-labelledby="project-prices" className="container mb-16">
          <div className="max-w-3xl mx-auto">
            <h2 id="project-prices" className="font-display text-2xl font-bold mb-2">Vad kostar projektet?</h2>
            <p className="text-sm text-muted-foreground mb-5">Se riktpriser och vad som påverkar kostnaden. Vet du redan vad du behöver kan du <Link to="/publicera" className="text-primary underline underline-offset-4">publicera ett uppdrag gratis</Link>.</p>
            <div className="grid sm:grid-cols-2 gap-3 text-left">
              {[DIGITAL_MARKETING_PRICE_LINK, ...(allGuides ? PRICE_GUIDES : PRICE_GUIDES.slice(0, 5)).map(guide => ({ label: guide.h1, href: priceGuideHref(guide.slug) }))].map(link => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="group flex items-center justify-between gap-2 bg-card rounded-xl border px-5 py-6 text-base font-medium hover:border-accent transition-colors"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-accent transition-colors" />
                </Link>
              ))}
            </div>
            <Button variant="outline" className="mt-5" aria-expanded={allGuides} onClick={() => setAllGuides(!allGuides)}>{allGuides ? 'Visa färre prisguider' : 'Se alla prisguider'}</Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default PricingPage
