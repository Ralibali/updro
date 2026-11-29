# Steg 1: lokal byråkatalog för /byraer/<stad>/<tjänst> (pilot: västerås/google-ads)

## Läget idag (verifierat)
- `/byraer/vasteras/google-ads` finns som route (`src/pages/seo/AgencyCityCategoryPage.tsx`) men är **noindex** och saknas i sitemap: `shouldIndexCityService` (`src/lib/seoCityIndexing.ts`) kräver djupinnehåll i `CITY_CATEGORY_DEEP` (`src/lib/seoCityCategoryContent.ts`), och där finns bara 23 kombinationer – för Västerås endast `digital-marknadsforing`.
- Byrålistan hämtas i webbläsaren via `get_public_agencies` (`src/hooks/useAgencyDirectory.ts`). Den statiska HTML:en (`scripts/prerender.mjs` + `src/lib/seoStatic.ts`, som även skriver sitemaps) innehåller ingen byrålista.
- Databasen just nu: 18 byråprofiler med publik adress, 2 med Google Ads, **0 i Västerås, 0 Google Ads i Västerås**. Inga redaktionella byråexempel för Västerås finns i koden.
- Kostnadsdata finns i `src/lib/priceGuideData.ts` (Google Ads: arvode 6 000–50 000 kr/mån, normalt 12 000–25 000 kr/mån utöver annonsbudget; ofta 10–20 % av spend). Det är Updros egna riktvärden utan extern källa.
- Stockholm: djupinnehåll för webbutveckling, seo, digital-marknadsforing och ehandel; gamla adresser `/webbyra-stockholm` → `/byraer/stockholm` och `/seo-byra-stockholm` → `/seo/stockholm` i `src/lib/seoRedirects.ts`. `public/_redirects` körs inte av hostingen; omdirigeringar sker i React Router (`src/App.tsx`).

## Steg 1 (senare, i build-läge)
1. Byggsteg: nytt skript före `prerender.mjs` läser publika byråfält (namn, slug, stad, kategorier) via anon-nyckeln och `get_public_agencies`, skriver `src/generated/agencyDirectory.json` med datum.
2. Gräns på 3: sidan indexeras bara om minst tre verifierade Updro-profiler finns för staden+tjänsten, eller om djupinnehåll finns. Annars noindex, som idag.
3. Statisk HTML: tabell (byrå, stad, tjänster, länk till profil), fyra FAQ med FAQPage-schema, närliggande städer och lokala köparfrågor. Redaktionella exempel märks separat från Updro-profiler och räknas aldrig mot gränsen.
4. Sitemap och React-sidan använder samma regel (en funktion i `seoCityIndexing.ts`).
5. Tester: gräns 2 vs 3, felfall i datakällan, att sitemap och noindex stämmer.

## Risk om databasen fallerar vid build
Om hämtningen misslyckas eller ger tomt svar får bygget inte tolka det som "0 byråer" och plötsligt sätta noindex eller ta bort hundratals sidor ur sitemap. Lösning: bygget avbryts, eller använder senast incheckade JSON-ögonblicksbild. Omvänt: aldrig indexera på gamla siffror som visar byråer som inte längre finns – ögonblicksbilden får max vara några dagar gammal.

## Textförhandsvisning: /byraer/vasteras/google-ads
Med dagens data (0 profiler) blir sidan **noindex** enligt gränsen. Texten nedan visar läget ärligt:

> **Google Ads-byrå i Västerås – jämför offerter**
> Beskriv ditt annonsbehov gratis. Högst tre byråer kan lämna offert.
>
> **Byråer på Updro i Västerås:** 0 profiler inom Google Ads just nu. Byråer från andra orter kan ta uppdrag på distans – 2 Google Ads-byråer finns på Updro totalt.
> *Redaktionella exempel: inga ännu.*
>
> **Vad kostar det?** Arvodet ligger ofta på 12 000–25 000 kr/mån utöver annonsbudgeten (spann 6 000–50 000 kr). Källa: Updros prisguide för Google Ads, egna riktvärden.
>
> **Vanliga frågor**
> 1. Hur stor annonsbudget behöver jag? – Under 10 000 kr/mån i spend äter arvodet ofta för mycket.
> 2. Fast arvode eller procent av spend? – Fast är mer förutsägbart; procent bör ha tak.
> 3. Äger jag annonskontot? – Ja, kräv att kontot står på ditt företag.
> 4. Hur snabbt syns resultat? – Trafik direkt, 4–8 veckor till stabil kostnad per konvertering.
>
> **Närliggande städer:** Eskilstuna, Uppsala, Örebro, Stockholm.
> **Lokala frågor att ställa:** Har ni kunder i Mälardalen? Kan vi träffas i Västerås? Hur rapporterar ni B2B-leads?

## Viktiga filer
`scripts/prerender.mjs`, `src/lib/seoStatic.ts`, `src/lib/seoCityIndexing.ts`, `src/lib/seoCityCategoryContent.ts`, `src/lib/seoCities.ts`, `src/lib/priceGuideData.ts`, `src/hooks/useAgencyDirectory.ts`, `src/pages/seo/AgencyCityCategoryPage.tsx`, `src/lib/seoRedirects.ts`, `src/App.tsx`.
