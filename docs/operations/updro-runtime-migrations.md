# Riktad Updro-migrering utan generell migrationskö

## Status och omfattning

Runnern finns i `scripts/updro-runtime-migrate.mjs`. Den kör lokalt eller i det manuella GitHub-flödet `.github/workflows/updro-runtime.yml`. Den använder en behörig Postgresanslutning och innehåller ingen HTTP-, RPC- eller Edge-endpoint för att köra SQL.

**Ingen produktionskörning eller databasändring har genomförts som del av implementationen.** Den aktuella miljön saknar en behörig anslutning till Updros databas. Kod, arbetsflöde och lokala regressioner är inte bevis på att funktionerna är driftsatta. Tills en lyckad körning och efterkontroll finns kvarstår offertversioner och AI-arbetsytor som väntande databasfunktioner.

### Körd 23 december 2026: 0004

Claude körde SQL:en i `drizzle/migrations/0004_profile_registration_boundary.sql` i produktionsdatabasen omkring kl. 14.31 UTC, efter Christoffers ja. Körningen gick direkt mot databasen i en transaktion, inte genom runnern eller Lovables migreringsverktyg.

- Kontrollsummorna för `profiles` och `supplier_profiles` är lika före och efter.
- `anon` och `authenticated` saknar INSERT på båda tabellerna. `service_role` har den kvar. Triggern `guard_profile_identity_update` är aktiv.
- Drizzles historik är orörd: fem rader, senaste `created_at` är `1795264101263`. Nästa ordnade körning kör därför 0004 igen. Filen tål det: tre körningar i rad gick bra i PGlite.
- Runnern går inte att använda som den är. Den kräver fyra historikrader, och den godtar inte att 0004 redan finns utan dess egen audit.
- `0005_account_benefits`, `0006_offer_revisions` och AI-tabellerna är inte körda.

Målprojektet är fast: `opgjoevvlwhsddscqmpe`, databasen `postgres`. Tre befintliga SQL-filer körs i följande ordning, tillsammans i **en transaktion**:

| Ordning | Version och fil | SHA-256 |
| --- | --- | --- |
| 1 | `supabase/migrations/20261205121500_profile_registration_boundary.sql` | `62262b9f3d65109f142500728f32807bf57e3fabcceb19b7304e41820b88c6cc` |
| 2 | `supabase/migrations/20260928065603_ai_visibility_workspaces.sql` | `b099ee377a13289cb53468ee320585f1aed82e4581d40a8d690a7ac9cc88ee97` |
| 3 | `supabase/migrations/20261206170000_offer_revisions.sql` | `7d259c5a9f65b3e884f9222e5ad2bae11ed9cc09bf61f143b30c060396f6033f` |

Profilgränsen körs först eftersom adminbehörigheten för AI-tabellerna och offert-RPC:erna beror på skyddet för `profiles.role`. Den återkallar klienternas direkta profilinsättning och skyddar identitetsflaggor vid uppdatering. Kontoregistreringens serverklient med `service_role` behåller INSERT på båda profiltabellerna. Filen är byte-identisk med `drizzle/migrations/0004_profile_registration_boundary.sql`; offertfilen är byte-identisk med `drizzle/migrations/0006_offer_revisions.sql`.

Runnern läser aldrig en generell migrationskö och tar inte emot valfri SQL, fil, målprojekt, versionsnummer eller ett `--force`-argument. `0005_account_benefits` körs aldrig. Priser, abonnemang, provperioder, krediter, Stripe-kopplingar och befintligt innehåll ska vara oförändrade. Att lagra AI-arbetsytor aktiverar inte externa AI-anrop, API-nycklar eller betald mätning.

## Förutsättningar och anslutning

Använd repositoryts granskade beroenden: Node enligt `package.json`, samt en installation från låsfilen. Runnern använder det befintliga paketet `postgres`; inga extra databasverktyg eller molnbyggtjänster behövs.

Den enda databashemligheten är miljövariabeln `UPDRO_MIGRATION_DATABASE_URL`. Hämta anslutningen från **Updro-projektets** anslutningsinställningar och förmedla den genom en hemlighetshanterare. Lägg den inte i en kommandoradsparameter, arbetsflödesinput, dokumentation, `.env` i Git eller ett loggat shellkommando.

Runnern accepterar bara dessa mål:

- Direktanslutning: `db.opgjoevvlwhsddscqmpe.supabase.co`, användare `postgres`, port 5432, databas `postgres`.
- Supabases officiella sessionspooler: en värd på formen `<officiell-poolervärd>.pooler.supabase.com`, användare `postgres.opgjoevvlwhsddscqmpe`, port 5432, databas `postgres`. Använd värdnamnet från projektets anslutningsinställningar; välj inte en gissad region.

Transaktionspoolerns port 6543 accepteras inte av denna migreringsväg. Andra användare, projekt, databaser och anslutningsoptioner avvisas innan en anslutning öppnas. Endast `sslmode=require` eller `sslmode=verify-full` får förekomma i URL:ens querydel; certifikatverifiering är på i båda fallen.

TLS använder alltid `rejectUnauthorized: true`. Om projektets direktanslutning kräver en extra CA måste den officiella projekt-CA:n läggas till Nodes förtroendekedja före processstart, exempelvis via `NODE_EXTRA_CA_CERTS` till en kontrollerad PEM-fil. Sänk aldrig verifieringen och använd inte `NODE_TLS_REJECT_UNAUTHORIZED=0`. En redan betrodd sessionspooler kan användas om direktanslutningens nätverk eller certifikatkedja inte fungerar.

## Kommandon och vad de faktiskt gör

```bash
# Offline: verifierar de tre lokala källfilerna mot fasta SHA-256.
node scripts/updro-runtime-migrate.mjs plan

# Läsande transaktion; skapar inga tabeller, auditposter eller andra objekt.
node scripts/updro-runtime-migrate.mjs preflight

# Samma läsande kontroll. Kör inte DDL och simulerar inte en produktionsmigrering.
node scripts/updro-runtime-migrate.mjs dry-run

# Den enda skrivande åtgärden. Kräver redan säkert tillförd miljövariabel.
node scripts/updro-runtime-migrate.mjs apply --confirm-project=opgjoevvlwhsddscqmpe

# Läsande kontroll efteråt, eller första åtgärd efter ett oklart körningsutfall.
node scripts/updro-runtime-migrate.mjs preflight
```

Utan argument väljs `plan`. Motsvarande package scripts är `runtime:plan`, `runtime:preflight`, `runtime:dry-run` och `runtime:apply`. Vid `runtime:apply` måste även den uttryckliga flaggan ovan skickas med. För lokal regression finns `test:runtime-db`.

`preflight` och `dry-run` använder en Postgres-transaktion med `READ ONLY`. De kontrollerar målkontrakt, grants, förekomsten av objekt och befintlig audit. De rapporterar `pending` när de tre migreringarna saknas och visar vilka klientroller som före ändringen har tabell-INSERT på profilerna. Sådan tabell-INSERT är den avsedda åtgärden för den första filen och stoppar därför inte en i övrigt giltig applicering.

Förkontrollen stoppar bland annat vid:

- Fel databas, saknade Updro-tabeller/kolumner/funktioner eller otillräckligt ägarskap/schemaåtkomst.
- Saknade roller, saknad `service_role`-INSERT på `profiles` eller `supplier_profiles`, avstängd RLS på dessa tabeller eller saknad körbehörighet för `authenticated` på `auth.uid()`/`is_admin(uuid)`.
- Explicita klientgrants för INSERT på enskilda profilkolumner. Den fasta SQL-filen återkallar tabellgrants, så ett sådant avvikande läge måste granskas separat.
- Direkt INSERT, UPDATE eller DELETE på `offers` för `anon` eller `authenticated`, inklusive kolumngrants för INSERT/UPDATE. Det befintliga RPC-skyddet måste redan gälla; dessa tre filer reparerar inte avvikande offertgrants.
- Annan Drizzle-baslinje än exakt fyra historikposter med senaste `created_at = 1795264101263`, alltså det granskade läget till och med 0003. En senare ordnad migrering kräver en ny bedömning av denna tidsbegränsade reparationsväg.
- Helt eller delvis befintliga målobjekt utan runnerns verifierade audit, eller målversioner som redan registrerats separat i Supabases migrationshistorik utan denna audit.
- Avvikande versionsnummer, källhash, schemafingeravtryck, behörigheter eller avstängda triggers efter en tidigare körning.

Runnern gör ingen automatisk adoption av redan befintliga objekt och ingen historikreparation. Det gäller även ett schema som ser korrekt ut men saknar verifierbar tillämpningshistorik.

## GitHub Actions

Arbetsflödet **Updro runtime database** startas endast med `workflow_dispatch` och tillåter körning på `main`.

1. Standardläget `plan` gör en offlineplan och kör de lokala PGlite-testerna. Det öppnar ingen databasanslutning och behöver ingen DB-hemlighet.
2. Lägena `preflight`, `dry-run` och `apply` går vidare till ett separat jobb i GitHub-miljön `production`, efter de lokala kontrollerna.
3. Behörig driftansvarig ska konfigurera `UPDRO_MIGRATION_DATABASE_URL` som en skyddad Actions-hemlighet, helst i miljön `production`. Hemligheten exponeras enbart för steget som kör DB-operationen, inte för installation eller lokala tester.
4. För en skrivande körning väljs `mode=apply` och `confirm_project=opgjoevvlwhsddscqmpe`. Alla andra lägen är läsande eller offline.

Repositoryts miljöskydd och nödvändiga granskare måste vara konfigurerade separat i GitHub; deklarationen `environment: production` skapar inte ensam ett krav på manuell granskning. Arbetsflödet tillåter bara ett runtime-jobb åt gången och avbryter inte en pågående migration till förmån för en ny.

En push eller vanlig CI-körning applicerar aldrig migreringarna. Arbetsflödet och en giltig hemlighet måste finnas på den valda granskade main-committen innan den uttryckliga produktionskörningen kan lyckas.

## Atomisk applicering och bevarandekontroller

Vid `apply` verifieras källhasharna igen. Runnern startar en transaktion, tar ett rådgivande transaktionslås och gör om förkontrollen inne i transaktionen. Därefter låses berörda befintliga tabeller och migrationshistoriker under den korta ändringen. Låsväntan är begränsad till fem sekunder, varje SQL-statement till 60 sekunder och en inaktiv transaktion till 60 sekunder. Ett aktivt kundflöde kan därför göra att körningen avbryts säkert och behöver planeras om.

Databasen beräknar kontrollsummor för hela `profiles`, `supplier_profiles`, befintliga `offers` (utan den nya kolumnen `revision`), `projects`, `project_agreements` och `notifications`, samt befintliga Drizzle-/Supabasehistoriker. Samma kontroller görs efter de tre SQL-filerna. Bara aggregerade kontrollsummor används; kundrader och innehåll skrivs inte i CLI-loggen. En skillnad stoppar och rullar tillbaka hela transaktionen.

Efterkontrollen kräver bland annat:

- Ingen klient-INSERT på profiler, oförändrad INSERT för `service_role`, borttagna gamla insättningspolicyer och rätt aktiv invoker-trigger för roll/verifieringsflaggor.
- RLS och rätt adminpolicy/grants för de två AI-tabellerna.
- Alla offertobjekt inklusive `offers.revision`, rätt funktioners grants/SECURITY DEFINER/search path och aktiva triggers för offert- och avtalshistorik. Offertversionstabellen saknar direkt klientåtkomst.

Den dedikerade tabellen `updro_runtime.migration_audit` registrerar exakt de tre versionerna, projektet, källsökväg, källans SHA-256, schemafingeravtryck, verktygsversion, tidpunkt, databasroll och bevarandekontrollsumma. Applikationsroller saknar schema- och tabellåtkomst till denna audit. Historiken skapas och skrivs i samma transaktion som objekten.

Vid en korrekt omkörning kontrolleras audit och schema igen, varefter `already-applied` och `wrote: false` returneras. Den icke-idempotenta råa AI-migrationen körs alltså inte en andra gång. Schemat jämförs även mot sparade kolumn-, constraint-, policy-, ägar-, funktions- och triggerdefinitioner. Aktiveringstillståndet för triggers ingår.

## Historik, rollback och återhämtning

**Drizzles och Supabases migrationshistorik ändras aldrig av runnern.** Detta är en separat, verklig audit av en riktad tillämpning; den låtsas inte att en generell migrationskö har gått framåt. Även efter lyckad körning ligger Drizzles historik på 0003. 0004:s motsvarande SQL har då faktiskt utförts och dokumenterats separat, medan 0005 fortfarande är helt orörd.

- **Fel före COMMIT:** SQL-ändringar, grants, funktioner, triggers och audit ligger i samma transaktion och rullas tillbaka. Kör läsande `preflight` igen efter att ha förstått felet. Ändra inte källfiler eller kontrollsummor för att få igenom ett okänt driftläge.
- **Anslutningsavbrott kring COMMIT:** ett klientfel bevisar inte att databasen rullade tillbaka. Runnern rapporterar därför att ingen lyckad commit har bekräftats. Kör `preflight` först. Fullständig matchande audit ger `already-applied`; helt saknad audit och helt saknade målobjekt ger `pending`. Delvisa eller avvikande fynd kräver separat granskning.
- **Problem efter en bekräftad commit:** kör inte en automatisk destruktiv down-migration. Bevara offertversioner, arbetsytor och audithistorik. Stoppa användningen av den berörda funktionen om det behövs, granska händelsen och gör en separat granskad korrigeringsmigration. Att återställa en äldre klientversion innebär inte att historik eller säkerhetsgränser ska raderas.
- **Senare generell migrering:** en behörig granskare måste ta hänsyn till denna audit. De motsvarande Drizzle-filerna 0004 och 0006 är skrivna för att kunna köras om; 0005 ska fortfarande bedömas separat innan någon ordnad kö körs. Den råa Supabase-filen för AI-tabellerna är inte idempotent och ska inte köras om blint. Radera eller förfalska aldrig historik för att lösa köordningen.

Vid ett fel loggas bara kontrollerade felkoder/förklaringar. Driverfelens meddelanden, querytext, parametrar, stack, servernotiser och connection settings skrivs inte ut eftersom de kan innehålla hemligheter eller personuppgifter. Behåll utfall, commit och tidpunkt som driftbevis utan att lägga till hemliga anslutningsvärden.

## Vad som återstår efter en verklig körning

En lyckad `apply` plus efterföljande `preflight` styrker endast det kontrollerade DB-kontraktet. Genererade Supabase-typer måste därefter hämtas från **den faktiskt uppdaterade måldatabasen**; skriv inte in saknade typer manuellt. Kör sedan `verify:schema:offer-revisions` mot den nya snapshoten och kontrollera verkliga produktionsbehörigheter inom godkänd driftåtkomst.

Denna runner utför inga kundregistreringar, offerter, köp, upplåsningar, e-postutskick eller externa AI-anrop i produktion. Sådana flöden är inte bevisade bara för att SQL och lokala tester är gröna. AI-mätningens nycklar/aktiveringsflagga och cronjobbens ordinarie körningar är separata driftförutsättningar.

## Lokalt verifierade regressionsfall

`src/test/updroRuntimeMigrations.test.ts` använder PGlite och de exakta SQL-filerna. Syntetiska fixtures kontrollerar bland annat offlineplan, målprojekt och argument, källhashfel, databasens READ ONLY-skydd, profilregistrering via `service_role`, normala profiluppdateringar, blockerade roll-/verifieringsändringar för vanliga användare, tillåten adminuppdatering, idempotens, saknade eller olämpliga grants, avvikande ledger/schema, avstängda triggers, schema-/audithashdrift och full rollback efter fel i den sista migrationen. Alla pris-, kredit-, abonnemangs- och Stripe-värden i fixture samt båda befintliga historikerna jämförs före/efter.

PGlite bevisar lokal Postgreslogik och transaktionsbeteende. Det bevisar inte Supabase-projektets nätverk, TLS-kedja, faktiska roller/grants, Edge-versioner eller att produktionsmigreringen har körts.
