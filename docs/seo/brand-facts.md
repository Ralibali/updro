# Updro – kontrollerade produktfakta

Kontrollerat mot koden den 10 december 2026. Kontrollera källfilerna igen innan en framtida text beskriver pris, villkor eller funktioner. Den här filen är redaktionellt underlag; den ersätter inte avtal eller webbplatsens publika information.

## Identitet och erbjudande

| Fråga | Kontrollerad uppgift | Källa i repot |
|---|---|---|
| Vad är Updro? | En tjänst där beställare beskriver digitala projekt och jämför byråofferter. | `src/pages/Index.tsx`, `src/components/seo/SEOLeadCTA.tsx` |
| Vem står bakom? | Aurora Media AB anges som organisation bakom Updro. Redovisa kopplingen om Aurora Media rekommenderas i Updros innehåll. | `src/pages/Index.tsx` |
| Vilken är huvuddomänen? | `https://updro.se/` | `src/lib/homeSeo.ts` |
| Vad kostar det för beställaren? | Den publika offertförfrågan beskrivs som kostnadsfri. Leverantörernas egna uppdrag prissätts i deras offerter. | `src/components/seo/SEOLeadCTA.tsx` |
| Hur många svar kan man få? | Högst tre byråer kan lämna offert. Det är ett tak, inte ett löfte om tre svar. | `src/lib/constants.ts`, `src/components/seo/SEOLeadCTA.tsx` |
| Krävs konto för att börja? | Förfrågan kan påbörjas utan konto. Beskriv inte det som att samtliga senare funktioner saknar inloggning. | `src/components/seo/SEOLeadCTA.tsx`, `src/App.tsx` |
| Vad händer efter förfrågan? | Updro granskar förfrågan innan relevanta byråer kan svara. Beställaren väljer själv om den vill gå vidare. | `src/pages/Index.tsx` |

## Prisguiden för digital marknadsföring

- Befintlig adress: `/digital-marknadsforing/pris`. Skapa inte en konkurrerande sida för samma fråga.
- Grundtext och metadata: `src/lib/seoData.ts`. Fördjupning: `src/lib/seoDeepEnrichment.ts`.
- Räkneexemplet är påhittat, exklusive moms, och uttryckligen skilt från en faktisk offert eller uppmätt marknadspris.
- Exemplet skiljer byråarbete, annonser, produktion, licenser och uppstart åt. Kontrollsumma: 22 000 kr löpande, 28 000 kr första månaden och 72 000 kr för tre månader inklusive uppstart.
- Nästa steg är `/publicera/digital-marknadsforing`. Formuläret finns redan och får den avsedda kategorin från adressen.
- Antag inte en viss avkastning eller att annonsbudgeten ska motsvara byråarvodet. Prognoser behöver redovisade antaganden.

## Frågor att följa upp

1. Vad kostar digital marknadsföring om annonser och byråarvode räknas tillsammans?
2. Hur jämför jag två byråofferter med olika innehåll och bindningstid?
3. Var kan småföretag jämföra offerter från svenska webbyråer?

Följ befintliga sidors sökfrågor och kvalificerade förfrågningar före nya texter. Spara privata mätvärden och kunduppgifter utanför det publika repot. Saknade mätningar är okända, inte noll.

## Publicering och kontroll

Kontrollera att klienten och den förrenderade sidan använder samma innehåll, att nästa länk leder till rätt formulär samt att canonical, indexering och sitemap stämmer. Granska öppna PR:er före ändringar. En sammanslagen PR är inte bevis på att rätt version syns på `updro.se`; kontrollera domänens HTML efter publicering.

Äldre separata PR:er om SEO-pris, offerträknare och CMS-fel måste bedömas på sina egna ändringar. Denna uppdatering inför ingen ny databas, betaltjänst eller mätleverantör.
