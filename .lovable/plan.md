# Svar: 404 före JavaScript på updro.se (inga ändringar)

## Kontrollerat
- Publicering: publicerad, offentlig, osparade ändringar väntar (senast publicerad 2026-11-01).
- Stack: Classic React/Vite (`vite build` + eget prerender-skript).
- Live: `https://updro.se/finns-inte-xyz` ger HTTP 200, liksom giltiga sidor.

## Slutsats för nuvarande hosting
- Ingen verifierbar inställning finns. Lovables hosting serverar alltid `index.html` för okända sökvägar (SPA-fallback); dokumentationen anger ingen inställning för att ändra det.
- `public/_redirects` och `public/_headers` finns i projektet men läses inte av Lovables hosting – de har ingen effekt (bekräftat av livetestet ovan).
- Det som går i dag: `noindex` + 404-sida i JavaScript (en "soft 404"), inte en riktig HTTP-404.

## Stackuppgradering
- Stödd väg: "Migrate to TanStack Start" (skriv "/" i chatten eller Project settings → Project actions). Projektet är på Classic-stacken och därmed berättigat att starta migreringen; den kostar krediter och kan ångras via chatthistoriken.
- Med server-rendering kan en saknad route i princip svara med riktig 404 innan JavaScript körs, medan giltiga djuplänkar renderas normalt. Dokumentationen garanterar dock inte statuskoden uttryckligen – det måste verifieras med curl efter migrering i förhandsvisningen innan publicering.

## Ingen åtgärd
Inga filer ändras, ingen migrering startas, inget publiceras. Godkänn bara om du vill gå vidare med migreringen som separat uppdrag.
