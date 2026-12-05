# SEO-läge Updro

Ögonblicksbild 2026-12-02, uppföljd 2026-12-05. Märkning: **V** = kontrollerad 2026-12-02, **T** = tidigare uppgift som inte är kontrollerad i dag, **?** = okänd.

## Projektregister

| Uppgift | Värde | Status |
|---|---|---|
| Publik domän | https://updro.se. Startsidan: titel "Jämför digitala byråer och offerter – max tre svar", canonical till startsidan, `index, follow`, H1 "Beskriv projektet. Jämför upp till tre offerter." | V |
| Repo | Ralibali/updro | V |
| Produktion | Vercel-bygget för `dcb0fc7` dokumenterades 2026-11-30. Vilken värd och revision som betjänar den publika domänen i dag har inte bekräftats i värdens kontrollpanel. Se uppföljningen nedan. | T |
| Omdirigeringar | Kodbasen har omdirigeringsregler. För faktisk respons från den publika domänen, se uppföljningen nedan. | T |
| Analys | GA4 med Consent Mode och direkt Google Ads-konvertering vid sparat uppdrag (`docs/analytics.md`). Ingen åtkomst till GA4, Google Ads eller Search Console i denna omgång. | V |
| Viktigaste konvertering | Publicerat uppdrag som får sin första offert (`.lovable/north-star/north-star.md`). Köparens handling på sajten: "Beskriv ditt projekt" → `/publicera`. | V |

## Kontrollerat live 2026-12-02

Startsidans text, menyn (Hitta byrå, För byråer, Om Updro, Beskriv ditt projekt) och FAQ finns i HTML-svaret (WebFetch). Sidan är inte ett tomt JavaScript-skal.

## Uppföljning 2026-12-05

- `/ai-synlighet` visar den nya jämförelsen för AI-sök i utloggad mobilwebbläsare. Bing-citeringar 0 → 4 (och omvänt) visas som en faktisk ändring, medan tomma Google-värden visas som saknade och förblir tomma i CSV. Länken till SEO-briefen öppnar `/publicera/seo`. Ingen brief skickades.
- `/hitta-seo-byra` svarar HTTP 200 med omedelbar meta refresh till `/basta-seo-byran`. Målet svarar HTTP 200 och finns i den publika sitemapen; den gamla adressen finns inte där. Det är en avsiktlig flytt i stickprovet, inte en HTTP 301. Kontrollera motsvarande exempel från Search Console innan ni föreslår en rättning.
- Huvudgren, grön Vercel-kontroll och aktuell revision på egen domän är olika bevis. Här är funktion och HTTP-svar på `updro.se` kontrollerade, inte vilken produktionsalias som betjänar domänen. Produktionsbygget är fortfarande databeroende enligt `build/publicContent.ts`; ingen sökdata har granskats.

## Öppna PR:er

| PR | Innehåll | Läge |
|---|---|---|
| #77 | Lättare att hitta en byrå och beskriva ett uppdrag på mobilen | Öppen sedan 2026-11-29. Påverkar konverteringen direkt. |
| #75 | 15 publicerade databasartiklar i HTML och sitemap (utkast) | Kontrollera mot omläggningen 2026-11-30 innan den mergas. |
| #70 | Egna noindex-sidor och serveromdirigeringar för publiceringskategorier | Från 2026-10-08, troligen delvis ersatt. |
| #22, #23, #30 | Vercel-flytt och äldre utkast | Historiska utkast; bedöm mot aktuell publiceringslösning innan de stängs. |

## Prioriterade åtgärder

1. **Ge åtkomst till Search Console** för updro.se. Utan den går det inte att se om omläggningen 2026-11-30 tappade eller vann sidor.
2. **Granska riktiga URL-exempel i Search Console** och komplettera stickprovet med `npm run test:http-routing`. Prioritera felaktiga mål, gamla adresser i sitemap eller aktiva sidor som omdirigeras av misstag.
3. **Beslut om PR #77.** Den ändrar vägen till `/publicera` på mobilen, och det är affärens viktigaste steg.
4. Lokala byråsidor (`/byraer/<stad>/<tjänst>`) indexeras bara med minst tre verifierade profiler (`.lovable/plan.md`). Fler anslutna byråer i en stad ger fler indexerbara sidor; det är ett säljarbete och inte en SEO-ändring.

## Portföljregister 2026-12-02 (historisk ögonblicksbild)

Tabellen återger läget den 2 december. Se den daterade uppföljningen ovan för senare förändringar.

| Projekt | Domän | Repo | Publicering | Data | Läge |
|---|---|---|---|---|---|
| Hönsgården | honsgarden.se (V) | honsgarden-85030ffc (V) | main → Vercel (V) | GSC via ChatSEO (V) | Arbetsomgång 1 (vinterartikeln) klar för granskning |
| Odlingsdagboken | odlingsdagboken.com (V) | garden-magic-bloom (V) | Lovable-hosting (T) | Ingen GSC-åtkomst | Såkalender 2027 live med innehåll i HTML (V). PR #44 öppen sedan 2026-11-11. |
| Updro | updro.se (V) | updro (V) | main → Vercel (V) | Ingen GSC-åtkomst | Se ovan |
| Aurora Transport | auroratransport.se (V) | aurora-k (V) | main och Lovable-publicering är separata steg (V) | Ingen GSC-åtkomst | PR #67 (SEO vecka 1) väntar på godkännande |
| Aurora Media | auroramedia.se (repo) | aurora-media-lead-generation (V) | vercel.json finns (T) | ? | Inte kontrollerad live |
| Bergs Slussar Glamping | goglampingsweden.se (repo) | g-ta-kanal-glamping (V) | ? | ? | Bokningsflödet ändras just nu; inga SEO-ändringar |
| StayBoost | stayboost.se (repo) | stayboost-guest-flow (V) | Dockerfile, DEPLOY.md (T) | ? | Aktiv utveckling; inga SEO-ändringar |
| Cykelhjälpen | cykelhjalpen.se (repo) | cykelhjalpen (V) | vercel.json (T) | ? | Affärsmodellen ska kontrolleras först |

"repo" betyder att domänen kommer från canonical i repot men inte är kontrollerad live i dag. Updro och Aurora Media har olika roller: om Aurora Media visas i en jämförelse på Updro ska kopplingen redovisas.
