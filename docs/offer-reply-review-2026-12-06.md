# Offert, svar och dialog – granskning 6 december 2026

## Omfattning och slutsats

Granskningen följer byråns offert till beställarens beslut och dialogen tillbaka
till byrån. Kärnflödet finns. Ett isolerat test av den kompilerade webbappen med
två samtidiga roller verifierar att samma offert och konversation används åt
båda håll. Produktionsdatabasen har endast lästs för att kontrollera funktioner,
behörigheter, realtime, schemaläggning och aggregerad driftstatus.

Inga riktiga offerter, meddelanden eller testmejl har skickats och ingen
produktionsdata har skapats eller ändrats av granskningen.

## Tillgängliga funktioner

| Funktion | Beteende |
| --- | --- |
| Lämna offert | Upplåst byrå kan förhandsgranska och skicka en offert per uppdrag. Servern kontrollerar plats, behörighet och fält. |
| Beställarens svar | Beställaren kan öppna offerten, skriva till byrån, acceptera eller avböja. Accepterande kräver bekräftelse. |
| Byråns svar | Byrån kan läsa och svara i samma projektkonversation. En upplåst byrå kan även skriva före en offert. |
| Accepterande | Ett uppdrag kan ha högst en accepterad offert. Andra väntande offerter avböjs i samma transaktion. |
| Offertbilaga | Privat lagring för PDF, DOC, DOCX, JPG och PNG, högst 10 MB. Beställaren får läsa bilagan till sin offert. |
| Avtal | Beställaren skapar och bekräftar ett utkast; byrån bekräftar därefter. Versionskontroll skyddar mot bekräftelse av äldre villkor. |
| Gästbeställare | Uppdraget kopplas till ett konto efter registrering med samma verifierade e-postadress. Därefter kan personen besluta och chatta. |

## Rättade fel

1. En ny offert visas på en redan öppen beställarsida genom en begränsad
   realtime-prenumeration för det aktuella uppdraget.
2. Byråns offertstatus uppdateras efter beställarens beslut. En beslutsnotis
   fungerar även när den pekar till sidan som redan är öppen. Sena lässvar får
   inte skriva över nyare status. Osparade privata uppföljningsanteckningar
   bevaras vid bakgrundsuppdatering och tillfälliga läsfel. Båda offertvyerna
   hämtar även missade händelser när realtime-anslutningen återupprättas.
3. En ny inkommande konversation och svar i andra trådar uppdaterar chattlistan.
   Den aktiva tråden fortsätter ta emot svar. Täta händelser samlas till en
   listuppdatering och sena svar ignoreras efter byte eller avmontering.
4. Notisklockan följer serverns läst-status när en konversation öppnas, även
   när användaren inte klickar på själva notisen.
5. Historikgränsen hämtar nu de senaste 1 000 meddelandena och visar dem i
   kronologisk ordning. Tidigare kunde en lång tråd dölja senaste svaret.
6. Båda mejlfunktionerna skiljer tillfälliga databasfel från faktiskt saknade
   mottagare eller uppdrag. Berörda köposter återförs för nytt försök innan
   något mejl skickas för dem; först vid femte försöket blir felet permanent.
   Läsfel returneras och loggas som HTTP 500, utan att förväxlas med legitim
   överhoppning av exempelvis en redan läst chattnotis.
7. Byråns avtalspanel läser den aktuella avtalsversionen när en avtalsnotis
   öppnas på samma sida. Samtycke till föregående version nollställs. Vanliga
   bakgrundsuppdateringar av offerter återställer inte avtal eller privata utkast.

## Verifiering

### Isolerat tvåpartstest av kompilerad webbapp

Testet använder ordinarie routes, Supabase SDK, chattfunktioner och
marknadsplatsanrop mot en gemensam minnesfixture med två roller. Realtime
levereras över en lokal Phoenix/WebSocket-fixture. Alla externa anrop blockeras.
Detta provar webbappens beteende, inte produktionens SQL-körning eller faktisk
e-postleverans.

- 13 kontrollpunkter godkända: förhandsgranskning utan oavsiktligt skick,
  exakt en offert, samma belopp/text hos beställaren, ny offert utan omladdning,
  första inkommande konversation, tvåvägssvar, läst notis, misslyckat skick med
  bevarat utkast och lyckad återhämtning utan dublett, avböjande, bekräftad
  accept och korrekt status/avtalsnästa steg hos båda roller.
- 1 005 lagrade meddelanden ger 1 000 visade i rätt ordning, från meddelande
  0006 till senaste meddelandet 1005.
- Inga externa anrop, runtimefel eller okända fixtureanrop i dessa körningar.
- Mejlfunktionernas och mejlkompositionens riktade tester: 25 godkända.
  De nya läsfelsregressionerna misslyckas mot den tidigare koden och lyckas
  med rättningarna. E-posttransporten är ersatt i testerna.
- Ett separat gränssnittstest använder den riktiga avtalspanelen med ersatt
  datagräns: notisen uppdaterar version 2 till version 3 och kräver nytt
  godkännande, medan en osparad privat säljanteckning finns kvar. Avtalets
  skapa-/bekräfta-transaktioner ingår inte i tvåpartsfixturen ovan.

### Läsning av produktionskontrakt och drift

Vid kontrollen 6 december svensk tid:

- Nödvändiga offert-, chatt-, gästkopplings- och avtalsfunktioner finns och
  kan köras av `authenticated`. Åtta centrala livefunktioners definitioner
  matchar repositoryts senaste motsvarande migrationer.
- RLS är aktiverat på relevanta tabeller. Meddelanden får bara skickas av den
  autentiserade avsändaren till en tillåten projektpart. Direkt offertskrivning
  är inte tillåten för vanliga klienter; serverfunktioner hanterar besluten.
- `offers`, `messages` och `notifications` finns i realtime-publiceringen.
- Offert- och meddelandenotisers triggers samt mejlköernas schemalagda jobb
  är aktiva. Den ordinarie notismejlaren körs varannan minut och gästmejlaren
  var femte minut.
- Sju dagars lagrade körningar för dessa två mejlfunktioner var HTTP 200:
  4 968 respektive 1 982 körningar. Köerna var tomma vid kontrollen.
- Produktionen innehöll **0 offerter och 0 meddelanden**. Det finns därför
  ingen verklig tvåpartstransaktion eller mottagen offert-/chattavisering att
  använda som bevis för leverans. Lyckade körningar med tom kö bevisar inte
  att ett mejl nått mottagarens inkorg.

De befintliga omfattande SQL-regressionerna har lästs men inte körts mot
produktionen. Ingen ny databasstruktur eller migrering behövs för dessa fixar.

## Funktioner som ännu saknas

- Strukturerat motbud och en ny version av en redan skickad offert.
- Återkallelse av en skickad offert från användargränssnittet.
- Bilagor i chatten. Offertbilagor finns redan.
- Automatisk import av svar på aviseringsmejlet till projektchatten.
  Aviseringarna länkar till Updro där parterna skriver sina svar.
- Sidvis hämtning av historik äldre än de senaste 1 000 meddelandena.

Pris och omfattning kan diskuteras i textchatten. Den skickade offertens
belopp ändras inte genom chatten. Dessa produktutökningar har inte lagts till
som en del av felrättningen.

## Releasekontroll

Följande kontroller är godkända på den samlade koden före push:

- ESLint för hela repositoryt, utan fel eller varningar.
- TypeScript för både app- och byggkonfigurationen.
- **698 tester i 111 filer**, samtliga godkända.
- Schemakontrakt: sex tabeller och 17 RPC-signaturer.
- Den befintliga lokala databasgrinden för AI-synlighet och dess behörigheter.
  Denna grind gäller inte offertflödets SQL.
- Redaktionell innehållskontroll och komplett produktionsbygge.
- Den sista kompilerade tvåpartsverifieringens 13 kontrollpunkter. Samtliga
  459 filer under `src` har samma innehållshash som under fixturebygget.

Miljön dödade den parallella testprocessen utan testdiagnostik. Hela sviten
kördes därefter med en worker och godkändes på 110,39 sekunder. Bygget klarade
sig med en Node-heap på 768 MB; inga källändringar krävdes för omkörningen.

Publiceringen behöver omfatta både webbappen och de befintliga funktionerna
`send-notification-emails` och `send-guest-offer-emails`. Inga nya funktioner,
databasmigreringar, hemligheter eller testutskick behövs. Driftsätt endast den
granskade koden; en frontendpublicering ersätter inte funktionernas deployment.
Den publicerade webbversionen kontrolleras genom dess entry-fil och
innehållshash för ändrade sid- och komponentfiler.
