# Avgränsad produktionsreparation – 2026-12-14

Källcommit: `43a4cdaa02f5d70753e4ed19b7559711af3b31d6`.

## Migrationer: inte applicerade

- `supabase/migrations/20261206170000_offer_revisions.sql` är byte-identisk med `drizzle/migrations/0006_offer_revisions.sql`. SHA-256: `7d259c5a9f65b3e884f9222e5ad2bae11ed9cc09bf61f143b30c060396f6033f`.
- `supabase/migrations/20260928065603_ai_visibility_workspaces.sql`. SHA-256: `b099ee377a13289cb53468ee320585f1aed82e4581d40a8d690a7ac9cc88ee97`.
- Det tillgängliga migrationsverktyget skapar en Drizzle-migration, uppdaterar projektets migrationsfiler och kör också tidigare väntande poster. Det erbjuder inte en riktad körning mot `supabase_migrations.schema_migrations`. CLI erbjuder bara läsande databasdiagnostik. Därför kördes ingen schemaändring och ingen historik skrevs manuellt.
- Drizzle-historiken är oförändrad. Senaste `created_at` är `1795264101263`, motsvarande `0003`. `0004_profile_registration_boundary`, `0005_account_benefits` och `0006_offer_revisions` kvarstår för en framtida ordnad körning; ingen tidigare lucka har markerats som utförd.
- Ingen av de två begärda versionerna finns i Supabases migrationshistorik. Om offertmigrationen senare appliceras genom en stödd riktad mekanism får en framtida ordnad Drizzle-körning köra den idempotenta `0006` igen. Den riktade appliceringen har **inte** skett här.

## Verifierade databasförutsättningar och kvarstående hinder

Läsande kontroller före och efter reparationen visar:

- `project_agreements`, `notifications`, `is_admin`, `notify_unanswered_unlocks`, `send_offer_decision_reminders` och `notify_expiring_offer_slots` finns.
- `offers.revision`, `offer_revisions`, `revise_project_offer`, `get_offer_revisions` och `decide_project_offer_version` saknas fortfarande. Nya RPC-rättigheter och historikens åtkomstskydd kan därför inte verifieras i produktion.
- `ai_visibility_workspaces` och `ai_visibility_checks` saknas fortfarande. Deras RLS kan därför inte verifieras i produktion. Källfilen har adminpolicy för arbetsytor och endast adminläsning för kontroller, med skrivåtkomst för `service_role`; den har inte ändrats.
- Inga offerter eller upplåsta leads fanns vid förkontrollen. Inga testposter skapades.

## Utförd reparation

- Endast befintliga `offer-reminder-cron` driftsattes från aktuell kod och befintlig konfiguration, `verify_jwt = false`.
- Deployverktyget bekräftade lyckad driftsättning. Inskickad källkontrollsumma för filer och inställningar: `515c59c81492defeb96a9da4196a19c59824b0903012f10959f96858e149bd3b`. Verktyget gav inget versionsnummer eller distributions-ID.
- Endast cronjobb `jobid = 1`, `offer-reminder-daily`, fick ett nytt anropskommando via `cron.alter_job`. Samma endpoint används. Namn, id, schema `0 9 * * *` och `active = true` är bevarade.
- Reparationen kontrollerade atomiskt jobbets identitet, att endast ett jobb anropar endpointen och att den namngivna Vault-hemligheten finns med ett icke-tomt värde. Inga hemliga värden lästes ut till klienten eller sparades i dokumentation.
- Anropet använder `Content-Type: application/json` och `x-cron-secret`, med värdet hämtat från Vault `lead_alert_cron_secret` vid varje schemalagd körning. Den inbäddade Bearer-tokenen har tagits bort.
- Läsande efterkontroll bekräftade rätt endpoint, JSON-header, cron-header, namngiven hemlighetsreferens, avsaknad av Bearer samt exakt ett jobb med det bevarade namnet.
- Ingen manuell funktionskörning, inget testutskick och inga AI-anrop utfördes. Nästa ordinarie cronkörning är inte verifierad här.

## Oförändrat och avgränsning

- Leverantörernas abonnemang, provperioder, använda provkrediter, leadkrediter och Stripe-kopplingar hade samma aggregerade kontrollsumma före och efter: `ae5ab74c3ddbc807844a9bfee090d24c` för 20 profiler. Inga priser, betalningsfunktioner, hemligheter eller kreditförmåner ändrades.
- Ingen frontend eller paketfil ändrades av detta arbete, och ingen frontend publicerades. Den befintliga lokala ändringen i `bun.lock` lämnades orörd.
- Endast denna dokumentationsfil tillkom i projektet. Inga genererade typer eller migrationsfiler ändrades.
- Förhandsvisningens befintliga typfel gäller de tre saknade offert-RPC:erna. De kvarstår; ingen frontendfix eller typgenerering ingick i denna reparation.

## Separat kontroll för den ännu inte driftsatta offertversioneringen

Frontendens senare kompatibilitetsfix använder en lokal, smal RPC-typ och kontrollerar svar vid körning. De genererade typerna ska fortsätta beskriva den verkliga databasen. Det installerar inte offertmigrationen.

- `bun run verify:schema` kräver fortfarande samtliga sex övriga tabeller och sjutton övriga RPC:er. När hela offertversionsgruppen saknas rapporteras den uttryckligen som `PENDING`; en delvis närvarande grupp stoppar även baskontrollen.
- Den äldre databasen stöds genom att revideringsknappen kräver `offer.revision` och att endast beslut om version 1 kan falla tillbaka vid saknad versions-RPC. Saknad versionshistorik ska ge ett fel, inte ett påhittat tomt resultat.
- `bun run verify:schema:offer-revisions` (samma som `verify:schema --require-offer-revisions`) ska vara godkänd innan full offertversionering kan betraktas som driftsatt. Den kräver `offer_revisions`, `offers.revision` och alla tre nya RPC:er och är fortfarande blockerad med nuvarande databassnapshot.
- Kontrollerna granskar en genererad schemasnapshot. Efter en framtida stödd migration måste typerna genereras om från måldatabasen och produktionsbehörigheter verifieras separat. AI-synlighetens saknade tabeller är fortfarande ett separat drifthinder.
