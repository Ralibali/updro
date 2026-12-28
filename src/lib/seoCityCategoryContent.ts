// Djupinnehåll för prioriterade stad×kategori-sidor (/byraer/:stad/:kategori)
// Dessa combos valda utifrån konkurrentdata (Partna) – hög sökvolym, låg KD, svag konkurrent.
// När en combo finns här ersätter den generiskt titel/intro/FAQ på AgencyCityCategoryPage.

export interface CityCategoryDeepContent {
  /** Egen <title>. Utan den används "<h1> – jämför byråer och priser". */
  title?: string
  /** Egen beskrivning. Utan den namnger beskrivningen byråerna i listan. */
  metaDesc?: string
  h1: string
  /** Unik ingress, 2–4 meningar */
  intro: string
  /** Unika lokala sektioner som renderas som löpande prosa */
  sections: { heading: string; paragraphs: string[] }[]
  /** Lokalt anpassade FAQ (ersätter standard-FAQ) */
  faq: { q: string; a: string }[]
}

export const CITY_CATEGORY_DEEP: Record<string, CityCategoryDeepContent> = {
  'goteborg/ehandel': {
    title: 'E-handelsbyrå i Göteborg – Shopify, WooCommerce, Magento',
    h1: 'E-handelsbyrå i Göteborg',
    metaDesc: 'Jämför e-handelsbyråer i Göteborg. Se vilka som bygger webbutiker, vad olika projekt kostar och vad du bör fråga om drift, integrationer och support.',
    intro: 'Ta med antal produkter, affärssystem och vilken plattform ni använder i dag när ni ber om offert.',
    sections: [
      { heading: 'Shopify', paragraphs: ['Be byrån visa hur ert sortiment ser ut i en testbutik. Gå igenom vad som går att ändra i temat, vilka appar som krävs och vilka månadsavgifter som följer med. Testa en vanlig order och en retur tillsammans.'] },
      { heading: 'WooCommerce', paragraphs: ['Har ni redan en WordPress-webbplats kan WooCommerce låta butik och innehåll dela samma redaktörsmiljö. Be om en plan för drift, säkerhetskopior och test av tillägg före uppdateringar.'] },
      { heading: 'Magento och Adobe Commerce', paragraphs: ['Har ni flera butiker, separata prislistor eller företagskunder med egna avtal? Be om en demonstration med ert eget orderflöde. Jämför kostnaderna för licens, integrationer och löpande förvaltning innan ni väljer plattform.'] },
      { heading: 'Vilken e-handelsbyrå i Göteborg passar vår butik?', paragraphs: ['För en WooCommerce-butik i Göteborg kan ni jämföra Solvds arbete med drift och prestanda med AV Groups arbete med produktflöden. Grebban är ett annat lokalt exempel om uppdraget också omfattar butikens design. Fråga vem som tar ansvar om lagerstatus eller betalning slutar fungera under en kampanj. Be den som ska förvalta butiken delta i offertmötet.'] },
      { heading: 'Vilken förvaltning kan vi avtala om med SLA?', paragraphs: ['Be om ett serviceavtal som skiljer mellan svarstid och tid till åtgärd. Skriv in kontaktväg, bemannade tider, pris för beredskap och hur en utebliven order skiljs från ett fel som stoppar alla köp.'] },
    ],
    faq: [
      { q: 'Kan en webbyrå i Göteborg bygga en e-handel?', a: 'Ja. Se byrålistan och be om ett exempel som använder samma betalsätt, frakt och lagersystem som ni. Be gärna om att få tala med butikens förvaltare.' },
      { q: 'Vad blir butikens löpande kostnad?', a: 'Räkna med plattform eller drift, eventuella appar, support och avgifter vid försäljning. Be om en separat kalkyl för ett normalår och en månad med hög trafik.' },
      { q: 'Vad behöver flyttas vid ett plattformsbyte?', a: 'Inventera produkter, bilder, kunder, orderhistorik och gamla webbadresser. Bestäm vad som ska följa med och gör testorder innan domänen flyttas.' },
      { q: 'Hur jämför vi offerterna?', a: 'Ge alla byråer samma lista över integrationer och köpflöden. Jämför därefter vem som testar, vad lanseringen omfattar och vilken hjälp som ingår efteråt.' },
    ],
  },
  'norrkoping/seo': {
    title: 'SEO-byrå i Norrköping – jämför byråer och priser',
    h1: 'SEO-byrå i Norrköping',
    metaDesc: 'Jämför SEO-byråer i Norrköping. Se pris för lokal SEO, vad en SEO-analys bör innehålla och vad som ingår i ett löpande månadsuppdrag.',
    intro: 'Börja med att skilja kostnaden för en första analys från arbetet med att genomföra förslagen.',
    sections: [
      { heading: 'Vad kostar en SEO-analys i Norrköping?', paragraphs: [
        'För en engångsanalys kan ni begära fast pris på en genomgång av de sidor som säljer era tjänster. Be om en prioriterad åtgärdslista, uppskattad arbetsinsats och en genomgång med den som ska göra ändringarna. Ett månadspris går först att jämföra när ni vet vem som utför arbetet efter analysen.',
        'Ett publicerat exempel för Norrköping är från 4 995 kr per månad för arbete med lokal synlighet och från 7 995 kr per månad för ett bredare SEO-uppdrag. Leverantören använder samma priser nationellt. [Se paketen hos Seowebbyrån](https://seowebbyran.se/seo-byra/norrkoping).',
      ] },
      { heading: 'Sökmotoroptimering i Norrköping: de första 90 dagarna', paragraphs: [
        '- Dag 1–30: byrån går igenom tekniken och väljer sökord. Ni får en lista över vad som ska göras först.\n- Dag 31–60: de viktigaste sidorna skrivs om och tekniska fel rättas.\n- Dag 61–90: nya sidor och länkar tillkommer. Ni jämför klick och förfrågningar med läget före start.',
        'Tre månader räcker för att se om arbetet blir gjort. Placeringarna kan ta längre tid, så avtala om vad byrån ska leverera varje månad.',
      ] },
      { heading: 'Rapport, konton och ägarskap', paragraphs: [
        'Search Console och Analytics ska ligga på ert eget konto, där byrån får tillgång. Skriv i avtalet att texter, bilder och sidor är era även när uppdraget slutar. Be om en rapport varje månad som visar vad som gjordes, vilka sidor som fick klick och hur många som hörde av sig.',
      ] },
      { heading: 'Vilka sökningar i Östergötland ger kunder?', paragraphs: [
        'Om ni tar uppdrag både i Norrköping och Linköping, följ upp orterna var för sig. Ett företag som gör installationer kan mäta offertförfrågningar inom sitt serviceområde. För en butik kan butiksbesök och samtal om lagersaldo ge en bättre bild av efterfrågan.',
      ] },
    ],
    faq: [
      { q: 'Vad ska ingå i en SEO-analys?', a: 'Be om en genomgång av indexering, sökfrågor, viktiga landningssidor och interna länkar. För varje åtgärd bör det stå vem som kan genomföra den och hur ni följer upp den.' },
      { q: 'Ska jag välja engångsanalys eller månadsavtal?', a: 'En analys kan räcka om ni har ett eget webbteam. Om byrån även behöver publicera innehåll och rätta tekniska fel kan ni begära ett månadsförslag med specificerad arbetstid.' },
      { q: 'Hur mäter vi lokal SEO i Norrköping?', a: 'Spara nuläget i Search Console för de viktigaste tjänsterna. Följ därefter klick, förfrågningar och bokningar och anteckna när varje sida ändrades.' },
      { q: 'Kan en byrå garantera förstaplatsen?', a: 'Google bestämmer ordningen i sökresultaten. Be byrån visa vilka leveranser den ansvarar för och hur ni kan kontrollera effekten tillsammans.' },
    ],
  },
  'vasteras/google-ads': {
    title: 'Google Ads-byrå Västerås – jämför arvode, budget och konto',
    h1: 'Google Ads-byrå i Västerås',
    metaDesc: 'Jämför Google Ads-byråer för Västerås. Räkna på annonsbudget och arvode, kontrollera kontoägande, mätning och villkor vid ett framtida byråbyte.',
    intro: 'Jämför samma tre delar i varje offert: pengar som går till Google, byråns arvode och arbetet med mätning. Kontrollera också att företaget behåller åtkomsten till annonskonto, konverteringar och historik om ni byter byrå.',
    sections: [
      { heading: 'Ska annonserna nå Västerås eller hela Mälardalen?', paragraphs: [
        'Utgå från var ni faktiskt kan leverera. Ett företag som gör hembesök kan börja med Västerås och de postorter som ryms i arbetsdagen. En leverantör som redan skickar varor eller gör installationer i hela Mälardalen kan behöva separata kampanjer för exempelvis Västerås och Eskilstuna. Be byrån beskriva hur ni kan följa kostnaden och antalet kunder för varje område.',
        'Be att få se vilka geografiska inställningar byrån tänker använda. Någon som befinner sig i Västerås kan behöva boka en tjänst i dag, medan en person i en annan stad kan planera en framtida flytt. Båda sökningarna kan innehålla samma ortsnamn men kräva olika annonser och olika landningssidor. Er bokningshistorik hjälper er att välja vilken kundgrupp ni vill börja med.',
      ] },
      { heading: 'Vad skriver Google Ads-byråerna i Västerås själva?', paragraphs: [
        '| Byrå | Certifiering | Avtalstid | Kontor |\n|---|---|---|---|\n| Digiwise | Certifierad av Google, enligt byrån | Anges inte | Kopparbergsvägen 6 |\n| QuickNet | Google Partner, enligt byrån | Skriver att kampanjer kan avslutas när som helst | Badhusgatan 8 |\n| Werklig | Anges inte | Anges inte | Krangatan 1 |',
        'Vi läste byråernas egna sidor den 28 december 2026. Där anger ingen av dem arvode, startavgift eller vem som äger annonskontot. Fråga om det först, så kan ni jämföra svaren.',
      ] },
      { heading: 'Google Ads-konsult eller byrå i Västerås?', paragraphs: [
        'En konsult kan räcka när ni redan har ett konto och vill att en person sköter det. En byrå kan passa bättre när ni också behöver annonstexter, bilder eller landningssidor. Fråga båda vem som gör arbetet, hur många timmar som ingår och vem som tar över vid semester eller sjukdom.',
      ] },
      { heading: 'Räkna från affär till annonsbudget', paragraphs: [
        'Sätt ett tak för vad en affär får kosta att vinna. Om ni kan lägga 2 000 kronor på att vinna en kund och var fjärde relevant förfrågan leder till affär är utrymmet 500 kronor per förfrågan. Ska arvodet rymmas inom samma tak behöver ni dra av det innan ni bestämmer annonsbudgeten. Räkna med er egen marginal och andel vunna affärer.',
        'Be varje byrå räkna på samma exempel. Om 10 000 kronor går till annonser och arvodet är 6 000 kronor blir månadens kostnad 16 000 kronor före eventuella engångsposter. Med åtta relevanta förfrågningar blir kostnaden 2 000 kronor per förfrågan när arvodet räknas med. Det gör det lättare att jämföra en fast månadsavgift med en offert där en andel av annonsbudgeten går till byrån.',
      ] },
      { heading: 'Konto, mätning och överlämning ska gå att flytta', paragraphs: [
        'Låt företaget stå som administratör för Google Ads-kontot och ge byrån den åtkomst som uppdraget kräver. Skriv in vem som äger landningssidor, taggning, samtalsspårning och rapporter. Be också om en lista över eventuella licenser som slutar fungera när avtalet upphör. Ett konto som finns kvar utan fungerande mätning är inte en fullständig överlämning.',
        'Begär en kort överlämningspunkt redan i offerten: vilka kampanjer, negativa sökord, målgrupper och konverteringar ska dokumenteras, i vilket format och senast när? [Jämför sedan den totala Google Ads-kostnaden](/priser/google-ads) med samma tidsperiod och samma annonsbudget. När underlaget är klart kan ni [beskriva uppdraget för byråerna](/publicera/digital-marknadsforing) utan att blanda ihop pengar till Google med byråns ersättning.',
      ] },
      { heading: 'Vilka sökningar leder till en förfrågan?', paragraphs: [
        'Be om exempel på vilka söktermer byrån skulle köpa och vilka den skulle utesluta. För en installatör kan en sökning efter en offert på installation i Västerås vara värdefull. En sökning efter utbildning till installatör har ett annat syfte. Den som tar emot förfrågningarna i ert företag vet ofta vilka ord kunderna använder när de är redo att boka.',
        'Om ni säljer till andra företag kan en beställning komma flera månader efter det första samtalet. Bestäm redan vid start vem som återkopplar till byrån om vilka förfrågningar som blev offerter och vilka som blev affärer. Då kan ni bedöma sökord som ger få förfrågningar men stora beställningar. För en webbutik kan samma diskussion i stället handla om ordervärde, marginal och returer.',
      ] },
      { heading: 'Vad ska byrån visa vid första uppföljningen?', paragraphs: [
        'Be att få gå igenom ett faktiskt kundflöde tillsammans. Fungerar formuläret på telefonen? Registreras samma förfrågan flera gånger om kunden laddar om bekräftelsesidan? Går samtalet till rätt mottagare när företaget har stängt? Skriv upp vem som åtgärdar fel och hur mycket av månadsarbetet som finns kvar till annonserna.',
        'Be också om åtkomst till kontot och ett exempel på månadsrapporten. Ni ska kunna se annonskostnad, arvode och vilka ändringar byrån gjorde under perioden. Bestäm ett datum då ni tar ställning till om kampanjen ska fortsätta, om budgeten ska flyttas mellan orter eller om någon del av erbjudandet måste förtydligas för besökaren.',
      ] },
    ],
    faq: [
      { q: 'Vad ingår i priset för Google-annonsering i Västerås?', a: 'Ett löpande arvode kan täcka sökordsarbete, annonser, optimering och rapportering. Be om separata belopp för startarbete, månadsarvode och pengar som går till Google. Då kan du jämföra totalkostnaden för samma tidsperiod.' },
      { q: 'Är Google AdWords och Google Ads samma tjänst?', a: 'Ja. Google AdWords är det tidigare namnet på Google Ads. Har ni redan ett annonskonto kan byrån börja med att gå igenom dess historik tillsammans med er.' },
      { q: 'Hur jämför vi två byråer med olika prismodeller?', a: 'Ge båda samma annonsbudget och be om kostnaden för de första tre månaderna. Lägg till uppstart och mätning. Fråga hur arvodet ändras om ni höjer eller sänker budgeten.' },
      { q: 'Vem ska äga annonskontot om vi byter byrå?', a: 'Låt ert företag ha administratörsåtkomst och ge byrån den åtkomst uppdraget kräver. Skriv in i offerten hur annonser, spårning och rapporter lämnas över när samarbetet avslutas.' },
    ],
  },
  'malmo/digital-marknadsforing': {
    h1: 'Digital marknadsföringsbyrå i Malmö',
    intro: 'Malmö är Skånes digitala centrum och en av norra Europas tätaste byråmarknader. Här konkurrerar kreativa studios kring Media Evolution City med vassare performance-byråer om samma uppdrag – vilket pressar priserna till din fördel. En digital marknadsföringsbyrå i Malmö kostar dessutom ofta 15–25 procent mindre än motsvarande byrå i Stockholm, utan att kompetensen är sämre.',
    sections: [
      {
        heading: 'Så ser marknaden ut i Malmö',
        paragraphs: [
          'Malmös näringsliv präglas av Öresundsregionens dynamik: spelbolag, e-handlare, mat- och livsmedelsföretag och ett tätt startup-ekosystem. Det har skapat en byråmarknad med två tydliga läger. Dels de kreativa fullservicebyråerna med stark varumärkeskompetens, dels renodlade specialistbyråer inom SEO, Google Ads och sociala medier som arbetar datadrivet mot mätbara mål.',
          'Närheten till Köpenhamn gör att flera Malmöbyråer också arbetar gränsöverskridande – praktiskt om du säljer i både Sverige och Danmark. Samtidigt är den lokala konkurrensen hård, så byråerna är vana vid att pitcha. Utnyttja det: begär alltid in flera offerter innan du bestämmer dig.',
        ],
      },
      {
        heading: 'Vad kostar en marknadsföringsbyrå i Malmö?',
        paragraphs: [
          'Priserna varierar kraftigt beroende på omfattning. Löpande SEO-arbete ligger typiskt på 8 000–20 000 kr i månaden för ett mindre eller medelstort företag. Förvaltning av Google Ads kostar ofta 3 000–8 000 kr i månaden utöver själva annonsbudgeten, och ett sociala medier-upplägg brukar landa på 5 000–15 000 kr i månaden. Timpriser för seniora specialister i Malmö ligger runt 900–1 300 kr.',
          'Var skeptisk mot byråer som inte kan specificera vad som ingår. En seriös offert bryter ner kostnaden per aktivitet och visar vilken effekt du kan förvänta dig.',
        ],
      },
      {
        heading: 'Så väljer du rätt byrå i Malmö',
        paragraphs: [
          'Be om case från din bransch – inte bara snygga logotyper utan siffror: vad hände med trafiken, försäljningen eller kostnaden per kund? Fråga vem som faktiskt gör arbetet. På större byråer säljer seniorerna och juniorenheterna levererar; på mindre byråer får du ofta specialisten hela vägen.',
          'Säkerställ slutligen att du äger dina egna annonskonton och din spårning. Om förhållandet tar slut ska all historik och all data finnas kvar hos dig – inte hos byrån.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en digital marknadsföringsbyrå i Malmö?', a: 'För löpande arbete ligger de flesta upplägg på 8 000–25 000 kr i månaden beroende på kanalmix. Enskilda insatser som en SEO-genomlysning eller en kampanjstart kostar ofta 10 000–30 000 kr. Malmö ligger generellt 15–25 procent under Stockholmspriserna. Jämför minst tre offerter för att se var din nivå hamnar.' },
      { q: 'Ska jag satsa på SEO eller annonsering först?', a: 'Annonsering ger trafik direkt men slutar fungera den dag du slutar betala. SEO tar tre till sex månader att bygga men ger sedan trafik utan kostnad per klick. De flesta Malmöföretag med begränsad budget börjar med annonsering för omedelbara kunder och bygger SEO parallellt.' },
      { q: 'Måste byrån ligga i Malmö?', a: 'Nej. Digital marknadsföring levereras lika bra på distans – det som spelar roll är kompetens, uppföljning och kommunikation. Många Malmöföretag arbetar med byråer i Lund, Helsingborg eller helt utanför Skåne. Välj lokalt om du värdesätter fysiska möten, annars öppna upp för hela landet.' },
      { q: 'Hur snabbt ser man resultat av digital marknadsföring?', a: 'Betald annonsering kan ge effekt inom dagar. Räkna med en till två månader innan kampanjerna är optimerade. SEO och content tar normalt tre till sex månader innan du ser tydlig effekt på trafik och leads. En byrå som lovar topplaceringar på några veckor bör du undvika.' },
    ],
  },

  'norrkoping/digital-marknadsforing': {
    title: 'Digital marknadsföring i Norrköping – jämför byråer',
    h1: 'Digital marknadsföring i Norrköping',
    metaDesc: 'Jämför byråer för digital marknadsföring i Norrköping. Se pris för SEO, Google Ads och sociala medier och vad du bör fråga före offert.',
    intro: 'Norrköping har på tjugo år förvandlats från industristad till kunskapsstad, med Campus Norrköping och ett starkt kluster inom visualisering och medieteknik. Här ser du vad varje kanal kostar, vad som bör ingå och vilka byråer som finns i stan.',
    sections: [
      {
        heading: 'Marknaden för digital marknadsföring i Norrköping',
        paragraphs: [
          'Norrköpings byråscen är präglad av stadens teknikarv. Med Visualiseringscenter C, Norrköping Science Park och Linköpings universitets campus i stan finns en ovanlig täthet av kompetens inom data, visualisering och digital kommunikation. Det märks i byråutbudet: många mindre och medelstora byråer med teknisk spets, ofta grundade av personer med bakgrund från universitetet eller stadens teknikbolag.',
          'Näringslivet domineras av handel, tillverkning och logistik – branscher där digital marknadsföring ofta handlar om att synas lokalt i Google och att bygga stabila flöden av förfrågningar. En byrå i Norrköping förstår den verkligheten bättre än en Stockholmsbyrå som mest arbetar med konsumentvarumärken.',
        ],
      },
      {
        heading: 'Pris per kanal: byråarvode och annonsbudget',
        paragraphs: [
          '| Kanal | Byråarvode per månad | Annonsbudget |\n|---|---|---|\n| SEO | 8 000–30 000 kr | Ingen |\n| Google Ads | 6 000–25 000 kr | Tillkommer |\n| Sociala medier | 8 000–35 000 kr | Tillkommer om ni annonserar |',
          'Beloppen gäller små till medelstora svenska uppdrag och kommer från Updros prisguider för [SEO](/seo/pris), [Google Ads](/priser/google-ads) och [sociala medier](/priser/sociala-medier). Be varje byrå skriva arvode och annonsbudget på var sin rad. Annars går det inte att jämföra offerterna.',
        ],
      },
      {
        heading: 'Vad ingår i digital marknadsföring i Norrköping?',
        paragraphs: [
          '- SEO: teknisk genomgång, texter till de sidor som säljer och uppföljning i Search Console.\n- Google Ads: konto i ert namn, sökord, annonser, negativa sökord och mätning av förfrågningar.\n- Sociala medier: plan för inlägg, bild och text, och annonser om ni vill nå fler.\n- Rapport: en gång i månaden, med antal förfrågningar och vad varje förfrågan kostade.',
          'Ni behöver sällan allt på en gång. Välj den kanal där era kunder redan letar och lägg till nästa när den första ger förfrågningar.',
        ],
      },
      {
        heading: 'Vanliga misstag när företag i Norrköping anlitar byrå',
        paragraphs: [
          'Det vanligaste misstaget är att köpa enbart på pris utan att fråga hur byrån mäter effekt. Den näst vanligaste är att teckna långa löpande avtal utan tydliga delmål. Be i stället om en pilotperiod på tre månader med konkreta nyckeltal: kostnad per lead, organisk trafikutveckling eller försäljning per annonskrona.',
          'Fråga också alltid vem som ska arbeta med ditt konto och hur ofta ni ses. I en mindre stad är det fullt rimligt att kräva fysiska avstämningsmöten – det är en av fördelarna med en lokal byrå.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar digital marknadsföring i Norrköping?', a: 'Räkna med 6 000–12 000 kr i månaden i arvode för ett litet uppdrag i en kanal. Sköter byrån flera kanaler är Updros budgetexempel 12 000–60 000 kr i månaden. Annonsbudgeten tillkommer.' },
      { q: 'Finns det bra marknadsföringsbyråer i Norrköping?', a: 'Ja. Staden har ett ovanligt starkt kluster inom visualisering, medieteknik och data tack vare Campus Norrköping och stadens teknikhistoria. Utbudet är mindre än i storstäderna men kompetensen per byrå är hög.' },
      { q: 'Bör jag välja en byrå i Norrköping eller Linköping?', a: 'Städerna ligger en halvtimme från varandra och byråerna konkurrerar om samma kunder, så öppna gärna upp för båda. Det ger dig fler offerter att jämföra och ett bättre prisläge. Via Updro kan du få offerter från byråer i hela Östergötland.' },
      { q: 'Hur lång uppstartssträcka ska jag räkna med?', a: 'En seriös byrå behöver två till fyra veckor på att sätta strategi, spårning och kampanjstruktur innan det löpande arbetet drar igång. Betald annonsering kan ge kunder från dag ett, medan SEO tar tre till sex månader att visa effekt.' },
    ],
  },

  'orebro/digital-marknadsforing': {
    title: 'SEM-byrå i Örebro – Google Ads, SEO och priser',
    h1: 'SEM-byrå och digital marknadsföring i Örebro',
    metaDesc: 'Jämför SEM-byråer i Örebro. Se vilka som sköter annonser på Google och Bing, vad arvodet kostar per månad och vad du bör fråga före offert.',
    intro: 'Välj utifrån det arbete som ska göras. Sökannonsering, webbanalys och produktion av budskap kräver olika kompetenser.',
    sections: [
      { heading: 'SEM-byrå i Örebro: vad ingår och vad kostar det?', paragraphs: [
        'En SEM-byrå sköter era annonser i sökmotorer, oftast Google Ads och ibland Microsoft Ads, som visar annonser i Bing. I ett löpande uppdrag bör det här ingå:',
        '- Konto i ert namn, så att ni kan byta byrå utan att börja om.\n- Sökord, annonstexter och negativa sökord som stoppar fel besökare.\n- Bud och budget, och råd om sidan som annonsen leder till.\n- Mätning av samtal och förfrågningar, med rapport varje månad.',
        '| Kostnad | Vad ni betalar för | Budgetexempel |\n|---|---|---|\n| Byråarvode | Byråns arbete | 6 000–25 000 kr/mån |\n| Annonsbudget | Klicken, betalas till Google eller Microsoft | Ni bestämmer |',
        'Arvodet kommer från [Updros prisguide för Google Ads](/priser/google-ads). Bland byråerna med kontor i Örebro sköter Avantime annonser på både Google och Bing. Se alla under [Google Ads-byrå i Örebro](/byraer/orebro/google-ads).',
      ] },
      { heading: 'När ska du anlita en SEM-byrå?', paragraphs: ['Om kunderna redan söker efter er tjänst kan en SEM-byrå testa annonser på ett avgränsat område. Be om separata budgetar för annonsköp och optimering. Följ upp vilka söktermer som faktiskt ger offertförfrågningar och vad varje ny kund kostar.'] },
      { heading: 'Vad gör en kommunikationsbyrå i Örebro?', paragraphs: ['En kommunikationsbyrå kan hjälpa er formulera erbjudandet och ta fram text, bild och kampanjmaterial. Be att få se ett exempel där samma budskap har fungerat både på en landningssida och i annonser. Fråga vilka originalfiler ni får och vem som ansvarar för nästa kampanj.'] },
    ],
    faq: [
      { q: 'Vad skiljer SEO, SEM och kommunikation åt?', a: 'SEO gäller de organiska sökresultaten. I en annonsoffert brukar SEM avse köpt synlighet i sökmotorer. Kommunikation handlar om vilket budskap kunden möter och vilket material som ska produceras.' },
      { q: 'Hur jämför jag digitalbyråer i Örebro?', a: 'Skicka samma beskrivning av målgrupp, budget och önskat resultat till varje byrå. Be om namn på de personer som ska göra arbetet och ett relevant genomfört uppdrag.' },
      { q: 'Ingår annonsbudgeten i byråarvodet?', a: 'Be om separata belopp för produktion, byråns arbete och köpt media. Ange även vem som betalar Google eller Meta direkt så att samma kostnad bara räknas en gång.' },
      { q: 'Vilka resultat ska vi följa?', a: 'Utgå från vad ni säljer. Ett lokalt tjänsteföretag kan följa bokningar från Örebro medan en B2B-leverantör kan följa hur många förfrågningar som leder till ett säljmöte.' },
    ],
  },

  'helsingborg/digital-marknadsforing': {
    h1: 'Digital marknadsföring i Helsingborg',
    intro: 'Helsingborg kombinerar en av landets starkaste handels- och logistiktraditioner med närheten till både Malmö och Danmark. Byråmarknaden är kreativ, entreprenöriell och prispressad – och med Campus Helsingborg i stan tillkommer ständigt ny kompetens. Ett bra ställe att köpa digital marknadsföring på.',
    sections: [
      {
        heading: 'Så ser byråscenen ut i Helsingborg',
        paragraphs: [
          'Helsingborgs näringsliv vilar på handel, logistik och livsmedel, och det har gett en byråmarknad med stark kompetens inom e-handel, retail-marknadsföring och varumärkesarbete. Runt Oceanhamnen och Campus Helsingborg – en del av Lunds universitet – växer nya digitala byråer fram, ofta med unga specialister inom sociala medier och content.',
          'Många Helsingborgsbyråer arbetar också gränsöverskridande mot Danmark, vilket är värdefullt om du säljer utanför Sverige. Samtidigt gör närheten till Malmö och Lund att du kan räkna hela Skåne som din byråmarknad – konkurrensen om ditt uppdrag är stor.',
        ],
      },
      {
        heading: 'Vad kostar det i Helsingborg?',
        paragraphs: [
          'Löpande SEO-arbete ligger typiskt på 7 000–18 000 kr i månaden, Google Ads-förvaltning på 3 000–7 000 kr i månaden utöver annonsbudget, och sociala medier-upplägg på 5 000–15 000 kr i månaden. Timpriserna rör sig kring 850–1 200 kr för seniora specialister.',
          'Helsingborg ligger generellt 10–20 procent under Stockholm i pris. Eftersom byråtätheten är hög i Skåne lönar det sig alltid att låta flera byråer konkurrera om samma uppdrag innan du väljer.',
        ],
      },
      {
        heading: 'Tre frågor att ställa innan du väljer byrå',
        paragraphs: [
          'Fråga ett: kan ni visa ett case med siffror från ett företag som liknar mitt? Ni ska få höra vad som hände med trafik, leads eller försäljning – inte bara se snygga presentationer.',
          'Fråga två: vem arbetar med mitt konto efter att ni vunnit uppdraget? Fråga tre: hur avslutar vi samarbetet om det inte fungerar – vad händer med konton, material och data? En seriös Helsingborgsbyrå har tydliga svar på alla tre.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar digital marknadsföring i Helsingborg?', a: 'Räkna med 7 000–18 000 kr i månaden för ett löpande upplägg beroende på kanaler och ambition. Helsingborg ligger 10–20 procent under Stockholmspriserna. Jämför minst tre offerter – byråtätheten i Skåne gör att spannet ofta är stort.' },
      { q: 'Ska jag välja en byrå i Helsingborg, Malmö eller Lund?', a: 'Öppna upp för hela Skåne. Avstånden är korta, byråerna arbetar ofta över stadsgränserna och du får fler offerter att jämföra. Välj bara lokalt om du värdesätter frekventa fysiska möten högt.' },
      { q: 'Kan en Helsingborgsbyrå hjälpa mig mot den danska marknaden?', a: 'Ja, flera byråer i Helsingborg arbetar regelbundet mot Danmark och kan hantera danskspråkigt innehåll och danska annonsplattformar. Fråga specifikt om deras danska erfarenhet och be om referenser.' },
      { q: 'Hur snabbt får jag effekt av insatsen?', a: 'Betald annonsering kan ge kunder från första veckan men behöver en till två månaders optimering. SEO och content tar tre till sex månader innan effekten syns tydligt. Se upp med byråer som lovar snabba SEO-resultat – det finns inga genvägar.' },
    ],
  },

  'boras/digital-marknadsforing': {
    h1: 'Digital marknadsföringsbyrå i Borås',
    intro: 'Borås är Sveriges e-handelshuvudstad. Här växte Ellos-gruppen, Nelly och flera av landets största textil- och modehandlar fram, och Textilhögskolan fyller ständigt på med ny kompetens. Få svenska städer har en så koncentrerad kunskap om digital försäljning – det märks i byråutbudet.',
    sections: [
      {
        heading: 'Marknaden i Borås – e-handel i ryggmärgen',
        paragraphs: [
          'Borås byråscen är unik i Sverige eftersom den vuxit fram ur e-handeln snarare än ur reklambranschen. Många av stadens byråer och konsulter har sin bakgrund direkt från de stora e-handelsbolagen, vilket ger en praktisk, försäljningsnära kompetens: produktflöden, Google Shopping, konverteringsoptimering, e-postautomation och lagerstyrd annonsering.',
          'För dig som driver webbutik är Borås därför ett av landets bästa ställen att leta byrå på. För dig i en annan bransch finns samtidigt ett gott utbud av byråer med bredare kompetens – och priserna ligger klart under Göteborgs, bara 45 minuter bort.',
        ],
      },
      {
        heading: 'Prisnivåer i Borås',
        paragraphs: [
          'Löpande SEO-arbete kostar typiskt 7 000–16 000 kr i månaden. Google Ads-förvaltning ligger på 3 000–7 000 kr i månaden utöver annonsbudgeten, och e-handelsfokuserade upplägg med flöden och feedoptimering börjar ofta runt 10 000 kr i månaden. Timpriser för seniora specialister: 850–1 150 kr.',
          'Räkna med att Borås ligger 15–25 procent under Göteborg i pris – och en hel del under Stockholm. Det gör att många företag i hela Västsverige väljer Boråsbyråer för e-handelsarbete.',
        ],
      },
      {
        heading: 'Så väljer du rätt e-handelsbyrå i Borås',
        paragraphs: [
          'Be byrån beskriva hur de arbetar med produktflöden och Shopping-annonser – det är grundbulten i e-handelsmarknadsföring och skiljer specialisten från generalisten. Fråga också hur de förhåller sig till marginaler: en duktig e-handelsmarknadsförare pratar om lönsamhet per order, inte bara klickpriser.',
          'Kontrollera slutligen att byrån har erfarenhet av din plattform – Shopify, WooCommerce, Centra eller något annat. Plattformskunskap sparar både tid och pengar i uppstarten.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en digital marknadsföringsbyrå i Borås?', a: 'För löpande arbete ligger de flesta upplägg på 7 000–18 000 kr i månaden. E-handelsupplägg med flödeshantering och Shopping-annonsering börjar ofta runt 10 000 kr i månaden. Borås ligger generellt 15–25 procent under Göteborgspriserna.' },
      { q: 'Är Borås verkligen bättre på e-handel än andra städer?', a: 'Kompetensen är ovanligt koncentrerad: stadens textil- och e-handelshistoria innebär att många byråer och konsulter har drivit digital försäljning i stor skala. För e-handlare är utbudet i Borås därför starkare än i många större städer.' },
      { q: 'Hjälper byråer i Borås även företag utanför modebranschen?', a: 'Ja. E-handelskompetensen i Borås har breddats till många branscher – hem och trädgård, fritid, B2B-handel och mer. Fråga om branschspecifika case, men utgå från att grundkompetensen i digital försäljning är hög oavsett sektor.' },
      { q: 'Behöver jag träffa byrån fysiskt?', a: 'Nej, men närheten är en bonus. Borås ligger 45 minuter från Göteborg och byråerna är vana vid distansarbete med kunder i hela landet. Kombinera gärna ett fysiskt uppstartsmöte med digitala avstämningar därefter.' },
    ],
  },

  'lund/digital-marknadsforing': {
    h1: 'Digital marknadsföringsbyrå i Lund',
    intro: 'Lund är en av Sveriges mest kunskapstäta städer. Med Lunds universitet, Ideon Science Park och forskningsanläggningarna MAX IV och ESS finns här ett ovanligt stort utbud av tekniknära byråer – ofta med spets inom B2B, deep tech och internationell marknadsföring.',
    sections: [
      {
        heading: 'Byråmarknaden i Lund',
        paragraphs: [
          'Lunds näringsliv domineras av forskning, life science och teknik – bolag som Axis Communications och en lång rad universitetsspinoffs har skapat efterfrågan på marknadsföring som klarar komplexa budskap och långa säljcykler. Det har format byråerna: analytiska, innehållsdrivna och vana vid krävande kunder.',
          'Samtidigt ligger Lund mitt i den skånska byråtriangeln med Malmö och Helsingborg, vilket håller konkurrensen hög och priserna rimliga. Många Lundsbyråer har kunder i hela Öresundsregionen, inklusive Köpenhamn.',
        ],
      },
      {
        heading: 'Prisnivåer i Lund',
        paragraphs: [
          'Löpande SEO-arbete kostar typiskt 8 000–18 000 kr i månaden. Google Ads-förvaltning ligger på 3 000–8 000 kr i månaden utöver annonsbudgeten, och content- eller leadsgenereringsupplägg för B2B börjar ofta runt 15 000 kr i månaden. Seniora timpriser: 900–1 300 kr.',
          'Lund ligger något under Malmö och tydligt under Stockholm i pris. Byråer med spets inom life science och teknik kan dock ta högre arvoden – kompetensen inom dessa nischer är efterfrågad.',
        ],
      },
      {
        heading: 'Välja byrå i Lund – det här avgör',
        paragraphs: [
          'Om du säljer något komplext – teknik, forskningsnära tjänster, B2B – prioritera byråer som visar att de kan ämnet. Be dem förklara din produkt tillbaka till dig efter första mötet. Om de inte förstår vad du säljer kommer marknadsföringen aldrig att träffa.',
          'Säljer du däremot till konsumenter eller driver lokal handel finns billigare och lika duktiga alternativ både i Lund och i resten av Skåne. Matcha byråns spets mot din verklighet, inte mot deras snyggaste case.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en digital marknadsföringsbyrå i Lund?', a: 'Räkna med 8 000–20 000 kr i månaden för löpande arbete. B2B- och teknikspecialister kan ligga högre, medan bredare konsumentinriktade byråer ofta är billigare. Lund ligger något under Malmö och klart under Stockholm i pris.' },
      { q: 'Finns byråer i Lund som kan B2B och teknik?', a: 'Ja, det är Lunds starkaste kort. Universitetet, Ideon och stadens teknikbolag har skapat en byråmarknad med ovanligt god förståelse för komplexa produkter, långa beslutsprocesser och internationella marknader.' },
      { q: 'Kan en Lundsbyrå hjälpa mig internationellt?', a: 'Många kan. Öresundsregionens byråer arbetar ofta på engelska och ibland danska, och flera har erfarenhet av att driva kampanjer i hela Norden och Europa. Fråga specifikt om vilka marknader de arbetat mot tidigare.' },
      { q: 'Hur lång är en normal uppstart?', a: 'Räkna med två till fyra veckor för strategi, spårning och kampanjuppsättning. Betald annonsering kan ge effekt direkt efteråt, medan SEO och innehållsarbete tar tre till sex månader att ge tydliga resultat.' },
    ],
  },

  'kalmar/digital-marknadsforing': {
    h1: 'Digital marknadsföring i Kalmar',
    intro: 'Kalmar är en liten men slagkraftig byråmarknad. Staden har fostrat flera framgångsrika e-handelsbolag, Linnéuniversitetet levererar ny kompetens varje år, och närheten till Öland ger ett starkt inslag av turismnäring. Konkurrensen om de lokala uppdragen är begränsad – vilket gör det extra viktigt att jämföra innan du väljer.',
    sections: [
      {
        heading: 'Marknaden i Kalmar',
        paragraphs: [
          'Kalmars byråscen består till största delen av mindre och medelstora byråer med bred kompetens snarare än smal spets. Det passar stadens näringsliv väl: lokala handlare, tillverkande småföretag, turismaktörer och ett växande antal e-handlare som säljer till hela landet.',
          'För lokal synlighet – Google Maps, lokala sökord, recensioner – räcker ofta en mindre insats långt i en stad av Kalmars storlek. Konkurrensen i sökresultaten är betydligt svagare än i storstäderna, så väl genomfört arbete syns snabbt.',
        ],
      },
      {
        heading: 'Prisnivåer i Kalmar',
        paragraphs: [
          'Kalmar har några av landets mest fördelaktiga priser på digital marknadsföring. Löpande SEO-arbete kostar typiskt 6 000–14 000 kr i månaden, Google Ads-förvaltning 2 500–6 000 kr i månaden utöver annonsbudgeten, och timpriser för seniora specialister ligger runt 800–1 100 kr.',
          'Eftersom utbudet av byråer i stan är begränsat kan det löna sig att även ta in offerter från byråer i Växjö, Karlskrona eller på distans. Via Updro kan högst tre byråer lämna offert på samma uppdrag. Jämför de svar som kommer in utifrån omfattning och ansvar.',
        ],
      },
      {
        heading: 'Tips för dig som anlitar byrå i Kalmar',
        paragraphs: [
          'I en mindre stad är rykte allt – be om referenser från andra lokala företag och ring dem. Det är det snabbaste sättet att skilja seriösa aktörer från pratglada säljare.',
          'Fundera också på vad du faktiskt behöver. Många Kalmarföretag klarar sig långt på lokal SEO, en fungerande Google Business-profil och riktad annonsering i regionen – för en bråkdel av vad en stor Stockholmsbyrå skulle ta betalt för samma sak.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar digital marknadsföring i Kalmar?', a: 'Kalmar är en av de billigaste byråmarknaderna i landet. Räkna med 6 000–14 000 kr i månaden för löpande arbete och 2 500–6 000 kr i månaden för Ads-förvaltning utöver annonsbudgeten. Jämför gärna mot byråer i Växjö och Karlskrona för att pressa priset ytterligare.' },
      { q: 'Finns det tillräckligt många byråer att välja mellan i Kalmar?', a: 'Utbudet är mindre än i storstäderna men tillräckligt för att du ska kunna jämföra – särskilt om du även tar in byråer från resten av Småland och Kronoberg. För lokala tjänster som SEO och annonsering spelar distansarbete dessutom ingen roll.' },
      { q: 'Vad ger mest effekt för ett lokalt företag i Kalmar?', a: 'Lokal SEO och en välskött Google Business-profil ger oftast snabbast avkastning – konkurrensen i lokala sökresultat är svag och väl genomfört arbete syns inom några månader. Komplettera med riktade annonser mot Kalmarregionen vid säsongstoppar.' },
      { q: 'Kan en Kalmarbyrå hjälpa min e-handel som säljer i hela Sverige?', a: 'Ja. Kalmar har en stark e-handelstradition och flera byråer med erfarenhet av rikstäckande försäljning. Be om case med siffror – trafik, konverteringsgrad och intäkt per annonskrona – innan du väljer.' },
    ],
  },

  'jonkoping/digital-marknadsforing': {
    h1: 'Digital marknadsföringsbyrå i Jönköping',
    intro: 'Jönköping är entreprenörsstaden mitt i Småland – med ett av landets starkaste logistiklägen, internationellt kända mässor på Elmia och en företagartradition som genomsyrar hela regionen. Byråmarknaden är praktisk, prismedveten och van vid tillverkande företag som vill se konkreta resultat.',
    sections: [
      {
        heading: 'Marknaden i Jönköping',
        paragraphs: [
          'Jönköpings näringsliv präglas av logistik, handel och tillverkning – många av landets största e-handelslager ligger här tack vare läget där E4:an möter riksvägarna mot hela södra Sverige. Det har gett en byråscen med stark kompetens inom e-handelsmarknadsföring, B2B-leadsgenerering och mässrelaterade kampanjer.',
          'Jönköping International Business School fyller ständigt på med ung kompetens, vilket håller byråerna på tårna och priserna konkurrenskraftiga. Räkna med 15–25 procent lägre priser än i Stockholm för motsvarande arbete.',
        ],
      },
      {
        heading: 'Prisnivåer i Jönköping',
        paragraphs: [
          'Löpande SEO-arbete kostar typiskt 7 000–15 000 kr i månaden för små och medelstora företag. Google Ads-förvaltning ligger på 3 000–6 000 kr i månaden utöver annonsbudgeten, och timpriser för seniora specialister rör sig kring 850–1 150 kr.',
          'Många Jönköpingsbyråer arbetar med kunder i hela Småland och Västra Götaland, så konkurrensen om uppdragen är stor – till din fördel som köpare.',
        ],
      },
      {
        heading: 'Så väljer du rätt i Jönköping',
        paragraphs: [
          'Småländsk företagsamhet betyder ofta att budgetdisciplinen är hög – se till att byrån matchar den. Be om ett upplägg med tydliga delmål per kvartal och möjlighet att pausa utan långa uppsägningstider.',
          'Fråga också om erfarenhet från din bransch. En byrå som drivit leads åt tillverkande B2B-bolag har en helt annan verktygslåda än en som jobbar med konsumentkampanjer i sociala medier. Båda finns i Jönköping – välj medvetet.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en marknadsföringsbyrå i Jönköping?', a: 'Räkna med 7 000–16 000 kr i månaden för löpande arbete beroende på kanalmix och ambition. Jönköping ligger 15–25 procent under Stockholmspriserna. Jämför minst tre offerter – spannet mellan byråerna är ofta stort.' },
      { q: 'Vilken marknadsföring fungerar bäst för tillverkande företag?', a: 'För B2B-tillverkare i Jönköpingsregionen ger sökannonsering mot specifika yrkesroller och branschtermer ofta bäst kostnad per lead, kombinerat med innehåll som bygger förtroende under långa beslutsprocesser. LinkedIn är värt att testa för nischade tjänster.' },
      { q: 'Behöver jag en byrå som kan mässmarknadsföring?', a: 'Om du ställer ut på Elmia eller andra mässor – ja, välj en byrå med dokumenterad erfarenhet av kampanjer före, under och efter mässor. Det är en egen disciplin där timing och uppföljning avgör mer än budget.' },
      { q: 'Kan jag anlita en byrå utanför Jönköping?', a: 'Absolut. Digital marknadsföring levereras lika bra på distans, och många byråer i Göteborg, Stockholm och Malmö har kunder i Jönköping. Öppna upp för fler städer om du vill maximera urvalet – välj lokalt om du värdesätter fysiska möten.' },
    ],
  },

  'boras/seo': {
    h1: 'SEO-byrå i Borås',
    intro: 'I e-handelsstaden Borås är SEO inte en teknisk detalj – det är kärnverksamhet. Stadens textil- och e-handelsarv har skapat en ovanligt stark kompetens inom just e-handels-SEO: kategorisidor, produktflöden och struktur som rankar. För dig som säljer online är Borås ett av landets bästa ställen att leta SEO-byrå på.',
    sections: [
      {
        heading: 'SEO-marknaden i Borås',
        paragraphs: [
          'Borås byråer har vuxit fram tillsammans med några av Sveriges största e-handlare. Det betyder att SEO-kompetensen här ofta är djupt praktisk: teknisk SEO för stora produktkataloger, sökmotoroptimering av kategori- och filtersidor, och innehållsstrategier som driver försäljning – inte bara trafik.',
          'Även för dig utanför e-handeln finns goda alternativ. Lokala tjänsteföretag i Borås har relativt svag konkurrens i sökresultaten, så väl genomförd lokal SEO ger snabb effekt här jämfört med Göteborg eller Stockholm.',
        ],
      },
      {
        heading: 'Vad kostar SEO i Borås?',
        paragraphs: [
          'Löpande SEO-arbete kostar typiskt 7 000–16 000 kr i månaden beroende på omfattning. En teknisk genomlysning av en webbutik ligger ofta på 15 000–35 000 kr som engångskostnad. Timpriser för seniora SEO-specialister: 850–1 200 kr.',
          'Borås ligger generellt 15–25 procent under Göteborg i pris, och flera av stadens byråer tar kunder i hela Västsverige. Jämför alltid minst tre offerter – uppläggen skiljer sig mer än du tror.',
        ],
      },
      {
        heading: 'Tre frågor till SEO-byrån innan du väljer',
        paragraphs: [
          'Fråga ett: vad gör ni månad ett, två och tre – konkret? Ett seriöst svar innehåller teknisk genomlysning, sökordsanalys och en innehållsplan, inte bara "optimering". Fråga två: hur rapporterar ni? Du ska få se placeringar, trafik och konverteringar – inte bara aktiviteter.',
          'Fråga tre: vad händer om vi avslutar samarbetet? Allt material, alla texter och all åtkomst ska vara din. Undvik byråer som bygger ditt innehåll på deras plattformar eller vägrar lämna ut inloggningar.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en SEO-byrå i Borås?', a: 'Räkna med 7 000–16 000 kr i månaden för löpande arbete och 15 000–35 000 kr för en teknisk genomlysning som engångsinsats. Borås är generellt 15–25 procent billigare än Göteborg för samma kompetens.' },
      { q: 'Hur lång tid tar det innan SEO ger resultat?', a: 'Räkna med tre till sex månader för tydlig effekt på trafik och placeringar. I Borås, där konkurrensen i många lokala sök är svag, kan det gå snabbare. En byrå som lovar resultat på några veckor använder antagligen metoder som kan skada dig långsiktigt.' },
      { q: 'Är Boråsbyråer verkligen bättre på e-handels-SEO?', a: 'Kompetensen är ovanligt koncentrerad här eftersom byråerna vuxit fram tillsammans med stadens stora e-handlare. Om du driver webbutik – särskilt med många produkter – är Borås en av landets starkaste marknader för e-handels-SEO.' },
      { q: 'Vad ingår i ett normalt SEO-upplägg?', a: 'En seriös start innehåller teknisk genomlysning, sökordsanalys, åtgärdslista prioriterad efter effekt, samt löpande arbete med innehåll och länkar. Du ska få en månadsrapport som visar placeringar, trafik och vad som gjorts.' },
    ],
  },

  'karlstad/seo': {
    h1: 'SEO-byrå i Karlstad',
    intro: 'Karlstad är Värmlands centrum med ett näringsliv som spänner från pappers- och förpackningsindustri till turism och tjänsteföretag. Konkurrensen i de lokala sökresultaten är fortfarande låg – vilket gör SEO till en av de mest kostnadseffektiva investeringarna för ett Karlstadsföretag just nu.',
    sections: [
      {
        heading: 'SEO-marknaden i Karlstad',
        paragraphs: [
          'Karlstads byråscen är liten men kompetent, med rötter i Karlstads universitet och stadens starka serviceforskning. Byråerna här är vana vid blandade uppdrag: lokala tjänsteföretag som behöver synas i Maps, B2B-bolag kopplade till industriklustren, och turismaktörer med säsongstoppar.',
          'Det som gör Karlstad intressant ur SEO-perspektiv är den svaga konkurrensen. I många lokala sökningar rankar gamla, dåligt optimerade sidor högt – vilket betyder att ett strukturerat SEO-arbete kan ge toppplaceringar inom några månader snarare än år.',
        ],
      },
      {
        heading: 'Prisnivåer i Karlstad',
        paragraphs: [
          'Löpande SEO-arbete i Karlstad kostar typiskt 6 000–14 000 kr i månaden för små och medelstora företag. En teknisk genomlysning som engångsinsats ligger ofta på 10 000–25 000 kr. Seniora timpriser rör sig kring 800–1 100 kr.',
          'Karlstad hör till de prisvänligare byråmarknaderna i landet. Överväg att även ta in offerter från distansbyråer – skillnaden i pris kan vara liten men skillnaden i spetskompetens stor, beroende på din nisch.',
        ],
      },
      {
        heading: 'Så får du mest ut av SEO i en mindre stad',
        paragraphs: [
          'Prioritera rätt: börja med Google Business-profilen, lokala sökord och recensioner innan du satsar på större innehållssatsningar. I Karlstad räcker de grundläggande insatserna ovanligt långt eftersom få konkurrenter gjort dem ordentligt.',
          'Be byrån visa exempel på lokala sökord de redan tagit till topp tre. I en marknad som Karlstad ska en kompetent byrå kunna demonstrera konkreta resultat relativt snabbt – annars är det varningsklockan som ringer.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en SEO-byrå i Karlstad?', a: 'Räkna med 6 000–14 000 kr i månaden för löpande arbete och 10 000–25 000 kr för en teknisk genomlysning. Karlstad är en av landets mer prisvänliga byråmarknader – men jämför alltid flera offerter, uppläggen skiljer sig åt.' },
      { q: 'Hur snabbt syns SEO-resultat i Karlstad?', a: 'Snabbare än i storstäderna. Konkurrensen i lokala sökresultat är svag, så lokala företag som gör grunderna rätt – teknisk ordning, lokala sökord, recensioner – ser ofta effekt inom två till fyra månader.' },
      { q: 'Räcker det med en lokal byrå eller behöver jag en större?', a: 'För de flesta Karlstadsföretag räcker en lokal eller regional byrå utmärkt. Har du rikstäckande e-handel eller mycket specifika tekniska behov kan det vara värt att ta in en specialistbyrå på distans i jämförelsen.' },
      { q: 'Vad är viktigast att börja med?', a: 'Google Business-profilen och lokal synlighet. Fullständig information, rätt kategorier, regelbundna inlgg och ett aktivt arbete med kundrecensioner ger oftast snabbast avkastning av alla SEO-insatser i en stad som Karlstad.' },
    ],
  },

  'jonkoping/grafisk-design': {
    h1: 'Designbyrå i Jönköping',
    intro: 'Jönköpings designscen bärs av stadens entreprenörsanda: här finns massor av tillverkande företag, e-handlare och mässutställare som ständigt behöver förpackningar, profiler och kampanjmaterial. Det har skapat designbyråer som är vana vid deadlines, produktion och konkret nytta – inte bara snygga presentationer.',
    sections: [
      {
        heading: 'Designmarknaden i Jönköping',
        paragraphs: [
          'Jönköpings näringsliv – logistik, handel, tillverkning och Elmiadriven mässverksamhet – ställer praktiska krav på designen. Byråerna i stan är därför ofta starka på det kommersiella: förpackningsdesign, säljmaterial, mässmontrar och varumärkesprofiler som ska fungera i produktion, inte bara på skärmen.',
          'Samtidigt har Jönköping University och regionens många tillväxtbolag gett upphov till yngre studios med modern digital designkompetens. Utbudet spänner alltså från traditionella reklambyråer till nischade digitala designers.',
        ],
      },
      {
        heading: 'Vad kostar en designbyrå i Jönköping?',
        paragraphs: [
          'En professionell logotyp kostar typiskt 15 000–40 000 kr, en komplett grafisk profil 25 000–70 000 kr och löpande designarbete 800–1 100 kr i timmen. Mässrelaterad produktion offereras oftast som projekt.',
          'Jönköping ligger klart under Stockholm och Göteborg i pris – ofta 15–25 procent. Förpacknings- och produktionsvana är dessutom vanligare här än i storstäderna, vilket kan spara dyra produktionsfel.',
        ],
      },
      {
        heading: 'Så väljer du rätt designbyrå',
        paragraphs: [
          'Titta på byråns portfölj med dina kunders ögon, inte dina egna. Fråga: vilka av dessa jobb liknar det vi behöver? Be sedan höra om processen bakom – hur många skisser, hur många korrekturvändor och vad som händer om ni inte gillar första förslaget.',
          'Kläm slutligen fast vem som gör arbetet. I mindre byråer är det ofta grundaren själv – en styrka. I större kan ditt jobb hamna hos den juniora designern medan seniorerna säljer. Båda uppläggen fungerar, men du ska veta vilket du betalar för.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en designbyrå i Jönköping?', a: 'En logotyp kostar typiskt 15 000–40 000 kr och en komplett grafisk profil 25 000–70 000 kr. Timpriser ligger runt 800–1 100 kr. Jönköping är generellt 15–25 procent billigare än Stockholm för motsvarande kvalitet.' },
      { q: 'Vad ingår i en grafisk profil?', a: 'En komplett profil innehåller logotyp i alla format, färger med exakta koder, typsnitt, bildstil, mallar för vanliga dokument och presentationer samt en manual som beskriver hur allt används. Se till att originalfilerna ingår och att du äger dem.' },
      { q: 'Kan en Jönköpingsbyrå hjälpa till inför mässor?', a: 'Ja, mässdesign är ett av Jönköpings specialområden tack vare Elmia. Flera byråer har lång erfarenhet av monterdesign, mässmaterial och kampanjer kopplade till mässor. Hör av dig i god tid – högsäsongen bokas upp tidigt.' },
      { q: 'Hur lång tid tar ett designprojekt?', a: 'En logotyp tar normalt två till fyra veckor, en komplett grafisk profil fyra till åtta veckor beroende på omfattning och antal korrekturvändor. Var tydlig med deadlines från start och bygg in tid för minst två ändringsrundor.' },
    ],
  },

  'linkoping/grafisk-design': {
    h1: 'Designbyrå i Linköping',
    intro: 'Linköping är en av Sveriges starkaste teknikstäder – och det märks i designutbudet. Här finns byråer som är specialiserade på att göra komplex teknik begriplig: infografik, produktvisualisering, UX-nära grafisk design och varumärken för B2B-bolag som säljer svårförklarade saker.',
    sections: [
      {
        heading: 'Designmarknaden i Linköping',
        paragraphs: [
          'Med Saab, Ericsson, Linköpings universitet och Mjärdevi Science Park i stan har Linköpings designbyråer utvecklat en sällsynt förmåga: att översätta avancerad teknik till tydlig visuell kommunikation. Om din produkt kräver förklaring – mjukvara, industri, forskningsnära tjänster – finns få bättre städer att leta design på.',
          'Det finns också en livlig kreativ scen med yngre studios, ofta med rötter vid universitetets design- och kommunikationsprogram. Priserna ligger generellt 15–25 procent under Stockholm.',
        ],
      },
      {
        heading: 'Prisnivåer i Linköping',
        paragraphs: [
          'En professionell logotyp kostar typiskt 15 000–45 000 kr, en grafisk profil 25 000–75 000 kr och teknisk illustration eller infografik offereras oftast per projekt från cirka 10 000 kr. Timpriser: 850–1 200 kr för seniora designers.',
          'Linköping konkurrerar direkt med Norrköping om designtjänsterna i Östergötland, vilket håller priserna nere. Ta in offerter från båda städerna – spannet kan vara förvånansvärt stort för samma uppdrag.',
        ],
      },
      {
        heading: 'Det här ska du fråga om',
        paragraphs: [
          'Om du säljer något tekniskt: be byrån visa ett exempel där de gjort en komplex produkt begriplig. Det är en helt annan disciplin än att göra något vackert – och det är här Linköpingsbyråerna är som starkast.',
          'Fråga också om filhantering: du ska få ut originalfiler (inte bara PDF:er), rättigheterna ska vara dina, och profilmanualen ska vara så tydlig att nästa byrå kan ta över utan att något går förlorat.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en designbyrå i Linköping?', a: 'Räkna med 15 000–45 000 kr för en logotyp, 25 000–75 000 kr för en komplett grafisk profil och 850–1 200 kr i timmen för löpande arbete. Linköping ligger 15–25 procent under Stockholmspriserna.' },
      { q: 'Hittar jag byråer som kan teknisk visualisering i Linköping?', a: 'Ja, det är stadens specialitet. Närheten till Saab, universitetet och Mjärdevi har skapat byråer med lång erfarenhet av infografik, produktvisualisering och design som förklarar komplex teknik.' },
      { q: 'Vad ingår när jag köper en logotyp?', a: 'Minst: logotypen i vektorformat, färgversioner för ljust och mörkt underlag, svartvit variant samt favicon och sociala medier-format. Se till att originalfilerna och fulla rättigheter ingår i priset – annars betalar du igen vid nästa behov.' },
      { q: 'Hur många designförslag ska jag förvänta mig?', a: 'De flesta seriösa byråer presenterar två till tre skisser i första rundan, följt av ett avtalat antal ändringsvändor – oftast två eller tre. Obegränsade ändringsrundor låter lockande men leder ofta till otydliga processer. Skriftliggör upplägget innan start.' },
    ],
  },

  'gavle/webbutveckling': {
    h1: 'Webbdesign i Gävle',
    intro: 'Gävle ligger en timme från Stockholm men prissätts som en helt annan marknad. Stadens byråer levererar webbdesign och webbutveckling till hamn- och logistikbolag, industri och lokal handel – ofta till priser 20–30 procent under huvudstaden, med kortare ledtider som bonus.',
    sections: [
      {
        heading: 'Webbmarknaden i Gävle',
        paragraphs: [
          'Gävles näringsliv präglas av hamnen, logistik och tillverkande industri, men också av närheten till Stockholm – många Gävlebyråer har kunder i hela Mälardalen. Det har skapat en pragmatisk byråkultur: fokus på webbplatser som genererar förfrågningar och säljer, snarare än på designpriser.',
          'Utbudet i stan är lagom stort – ett tiotal seriösa webbyråer och ett större antal frilansare. För dig som köpare betyder det att jämförelsen är extra viktig: kvaliteten varierar mer än priset.',
        ],
      },
      {
        heading: 'Vad kostar webbdesign i Gävle?',
        paragraphs: [
          'En företagshemsida med fem till tio sidor kostar typiskt 20 000–60 000 kr i Gävle, en enklare landningssida 8 000–20 000 kr och en webbutik från cirka 40 000 kr. Timpriser för webbutveckling ligger runt 800–1 100 kr.',
          'Räkna med att samma uppdrag i Stockholm kostar 20–30 procent mer. Många Gävleföretag utnyttjar också omvänt-läget: de anlitar byråer på distans och får Gävlepriser på Stockholmskompetens – eller tvärtom.',
        ],
      },
      {
        heading: 'Fem krav att ställa på webbyrån',
        paragraphs: [
          'Kräv en tydlig offert med fast pris eller takpris, en projektplan med delleveranser och beskrivning av vad som ingår efter lansering. Fråga vilket publiceringsverktyg som används och om du själv kan uppdatera innehållet – att vara låst till byrån för varje textändring blir dyrt med tiden.',
          'Säkerställ slutligen att du äger domänen, hostingkontot och all källkod. Det låter självklart men är den vanligaste konflikten mellan företag och webbyråer. En seriös Gävlebyrå svarar ja på alla tre punkter utan att blinka.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en hemsida i Gävle?', a: 'En företagshemsida kostar typiskt 20 000–60 000 kr beroende på omfattning, en enklare landningssida 8 000–20 000 kr och en webbutik från cirka 40 000 kr. Gävle ligger 20–30 procent under Stockholmspriserna.' },
      { q: 'Hur lång tid tar det att bygga en hemsida?', a: 'En enkel företagssida tar normalt tre till sex veckor från start till lansering, en större sajt eller webbutik åtta till sexton veckor. Största flaskhalsen brukar vara innehållet – ha texter och bilder klara innan projektet startar så går det fortare.' },
      { q: 'WordPress, Webflow eller något annat?', a: 'WordPress passar de flesta företag: billigt, flexibelt och lätt att hitta hjälp med. Webflow ger snyggare design med mindre underhåll men färre integrationsmöjligheter. Custom-byggt passar bara om du har mycket specifika behov. En bra byrå rekommenderar utifrån ditt behov – inte det de själva gillar bäst.' },
      { q: 'Behöver jag en byrå i Gävle eller räcker det med distans?', a: 'Webbprojekt fungerar utmärkt på distans – det viktiga är struktur och kommunikation, inte plats. Många Gävleföretag anlitar byråer i andra städer, och Gävlebyråer har kunder i hela landet. Välj det som ger bäst kombination av pris och kompetens.' },
    ],
  },

  'stockholm/webbutveckling': {
    h1: 'Webbyrå i Stockholm',
    intro: 'Stockholm har Sveriges djupaste utvecklarmarknad och samtidigt landets högsta timpriser. Här samsas techkonsultbolag med hundratals anställda, produktnära designstudios i Södermalms- och Hammarby-kvarteren och en lång svans av små specialistteam. Det gör att samma kravspec kan generera offerter som skiljer sig med en faktor tre – därför är jämförelsen viktigare i Stockholm än någon annanstans i landet.',
    sections: [
      {
        heading: 'Prisnivå för webbutveckling i Stockholm',
        paragraphs: [
          'Timpriser för seniora frontend- och backendutvecklare i Stockholm ligger normalt runt 1 100–1 700 kr, och konsultbolag med förvaltningsåtagande hamnar ofta i det övre spannet. En företagswebb med egen design landar vanligtvis på 60 000–250 000 kr, medan en integrationstung plattform eller kundportal snabbt passerar en halv miljon. Det som styr priset är antalet unika mallar, mängden integrationer mot affärssystem och hur mycket innehåll som ska migreras.',
          'Be alltid om ett takpris eller en prisbild per delleverans. Löpande räkning utan tak är vanligt i Stockholm och är den enskilt vanligaste orsaken till att budgeten spricker.',
        ],
      },
      {
        heading: 'Vilka typer av webbyråer finns i Stockholm',
        paragraphs: [
          'Grovt sett finns tre kategorier: större digitalbyråer och konsulthus som tar hela ansvaret men prissätter därefter, medelstora specialistbyråer på tio till trettio personer som ofta ger bäst balans mellan pris och kontinuitet, samt små team och enskilda utvecklare som är prisvärda men sårbara vid semester och sjukdom.',
          'Fråga vilka personer som är inbokade på ditt projekt och hur mycket tid de har. Be om namnen på dem som gör arbetet, inte bara på dem som säljer det.',
        ],
      },
      {
        heading: 'Så skiljer sig Stockholm från övriga landet',
        paragraphs: [
          'Utbudet är det största i Sverige, vilket ger dig fler alternativ men också fler byråer som är fullbokade. Räkna med längre startsträcka: två till sex veckor innan ett team är ledigt är normalt under högsäsong.',
          'Prismässigt ligger Stockholm högst i landet, ofta 20–30 procent över Göteborg och Malmö för motsvarande kompetens. Om projektet inte kräver täta fysiska möten kan du därför få mer utvecklingstid för samma budget genom att också ta in offerter från byråer utanför regionen.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en webbyrå i Stockholm?', a: 'Räkna med 1 100–1 700 kr i timmen för seniora utvecklare. En företagssajt hamnar oftast mellan 60 000 och 250 000 kr, och en plattform med inloggning och integrationer betydligt högre. Storleken på spannet beror på antal sidmallar, integrationer och hur mycket innehåll som ska flyttas – be om en nedbrytning per delleverans så blir offerterna jämförbara.' },
      { q: 'Hur snabbt kan en Stockholmsbyrå starta?', a: 'De mest efterfrågade byråerna har ofta två till sex veckors startsträcka. Om du har en deadline bör du fråga om starttid redan i första kontakten – annars riskerar du att välja byrå och sedan vänta en månad på att arbetet faktiskt börjar.' },
      { q: 'Är det värt att betala Stockholmspris?', a: 'Det beror på projektet. Kräver arbetet täta workshops med flera interna avdelningar är närheten värdefull. Handlar det om ren utveckling mot en färdig kravspec får du normalt samma kvalitet till lägre pris utanför regionen.' },
      { q: 'Hur undviker jag att bli inlåst hos byrån?', a: 'Skriv in i avtalet att du äger källkod, domän och hostingkonto, och att koden ligger i ett repository du har åtkomst till. Välj också en teknik som andra utvecklare kan ta över. Utan det blir varje framtida ändring en förhandling.' },
    ],
  },

  'stockholm/seo': {
    h1: 'SEO-byrå i Stockholm',
    intro: 'Stockholm är den svåraste SEO-marknaden i Sverige, helt enkelt för att nästan alla nationella aktörer sitter här och slåss om samma sökord. En SEO-byrå i Stockholm arbetar därför sällan med enkla lokala sökord utan med bredare konkurrensutsatta termer, vilket kräver längre horisont och mer innehållsarbete än i mindre städer.',
    sections: [
      {
        heading: 'Prisnivå för SEO i Stockholm',
        paragraphs: [
          'Löpande SEO-arbete i Stockholm ligger vanligtvis på 12 000–40 000 kr i månaden för små och medelstora företag, och betydligt högre för e-handel med stora sortiment. En engångsanalys eller teknisk genomlysning kostar oftast 20 000–60 000 kr. Prisspannet styrs framför allt av hur mycket innehåll som ska produceras och om byrån även gör tekniska åtgärder i koden eller bara levererar rekommendationer.',
          'Var noga med att skilja på strategi och produktion. Många avtal innehåller bara analys och uppföljning, medan textproduktion och utvecklingsinsatser faktureras separat – det gör att den faktiska månadskostnaden ofta blir högre än offertens grundpris.',
        ],
      },
      {
        heading: 'Vilken typ av SEO-byrå passar er?',
        paragraphs: [
          'Marknaden består av fullservicebyråer som lägger SEO som en av flera kanaler, renodlade sökspecialister med tekniska team, och performance-byråer som kombinerar SEO med annonsering. Till detta kommer ett stort antal frilansare som ofta är starka på teknisk SEO men har begränsad kapacitet för innehåll.',
          'Be om att få se rapporter från befintliga kunder, avidentifierade om det behövs. En byrå som bara visar positionslistor utan trafik och konvertering mäter fel saker.',
        ],
      },
      {
        heading: 'Så skiljer sig SEO i Stockholm från mindre orter',
        paragraphs: [
          'Konkurrensen gör att tidshorisonten är längre. Där ett företag i en mindre stad kan se effekt på tre månader bör du i Stockholm räkna med sex till tolv månader innan bredare sökord rör sig, särskilt inom juridik, ekonomi, bygg och rekrytering.',
          'Å andra sidan är sökvolymerna högre, vilket gör att även små positionsförflyttningar kan ge tydlig effekt på antalet leads. Fokusera hellre på nischade sökord med köpintention än på de bredaste termerna.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en SEO-byrå i Stockholm?', a: 'De flesta löpande upplägg ligger på 12 000–40 000 kr i månaden, och en teknisk genomlysning som engångsinsats på 20 000–60 000 kr. Kontrollera om textproduktion och utvecklingstimmar ingår eller faktureras vid sidan av – det är den vanligaste orsaken till att kostnaden överstiger offerten.' },
      { q: 'Hur lång tid tar SEO i Stockholm?', a: 'På konkurrensutsatta nationella sökord bör du räkna med sex till tolv månader innan effekten är tydlig. Nischade sökord med tydlig köpintention kan röra sig snabbare, ofta inom tre till fyra månader. En byrå som utlovar förstaplats inom några veckor bör du avfärda.' },
      { q: 'Bindningstid eller löpande månad?', a: 'Många Stockholmsbyråer vill ha sex till tolv månaders bindning eftersom arbetet tar tid att ge utslag. Det är rimligt, men kräv då tydliga delmål och rätt att avsluta i förtid om leveransen uteblir. Undvik avtal där varken omfattning eller uppföljning är specificerad.' },
      { q: 'Vad ska ingå i uppföljningen?', a: 'Minst organisk trafik, synlighet på prioriterade sökord, antal leads eller köp från organisk trafik samt en logg över vilka åtgärder som faktiskt genomförts under perioden. Utan åtgärdsloggen går det inte att avgöra vad du betalar för.' },
    ],
  },

  'stockholm/digital-marknadsforing': {
    h1: 'Digital marknadsföringsbyrå i Stockholm',
    intro: 'I Stockholm finns landets största koncentration av performance-byråer, och de flesta arbetar mot bolag som redan har en etablerad annonsbudget. Det märks i upplägget: du möts ofta av team med separata specialister för annonsering, analys och innehåll i stället för en generalist som gör allt. För mindre företag kan det bli onödigt tungt – för bolag med spend över några hundra tusen om året är det tvärtom förutsättningen för att pengarna ska arbeta.',
    sections: [
      {
        heading: 'Prisnivå för digital marknadsföring i Stockholm',
        paragraphs: [
          'Förvaltningsarvoden ligger typiskt på 10 000–35 000 kr i månaden utöver mediebudgeten, och en del byråer tar i stället en procentsats av annonsbudgeten, ofta i intervallet 10–15 procent. Kampanjproduktion med rörligt material prissätts separat och varierar kraftigt beroende på ambitionsnivå.',
          'Räkna om alltid procentmodellen till kronor innan du jämför. En procentbaserad modell blir dyr när budgeten växer, medan ett fast arvode kan bli oproportionerligt högt vid liten spend.',
        ],
      },
      {
        heading: 'Vilken typ av byrå passar er?',
        paragraphs: [
          'Marknaden rymmer stora mediebyråer med inköpsstyrka, renodlade performance-byråer inriktade på Google och Meta, kreativa produktionsbolag som gör materialet men inte köpet, samt hybridbyråer som täcker båda delarna. Många kombinationer fungerar, men se till att någon har ansvaret för mätningen.',
          'Kontrollera vem som äger annonskontona. Står de på byrån blir det svårt att byta.',
        ],
      },
      {
        heading: 'Så skiljer sig Stockholmsmarknaden',
        paragraphs: [
          'Klickpriserna är högre än i övriga landet inom de flesta branscher, eftersom fler annonsörer konkurrerar om samma målgrupp. Det innebär att marginalen för slarvig målgruppsstyrning är mindre – samma budget räcker helt enkelt kortare.',
          'Samtidigt finns här störst tillgång på specialistkompetens inom mätning, serverside-spårning och attribution, vilket är avgörande nu när cookiebaserad uppföljning fungerar sämre. Fråga hur byrån mäter effekt utan tredjepartscookies.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar digital marknadsföring i Stockholm?', a: 'Förvaltning kostar oftast 10 000–35 000 kr i månaden utöver mediebudgeten, alternativt 10–15 procent av annonsbudgeten. Lägg till produktion av annonsmaterial som normalt faktureras separat. Be om båda modellerna omräknade i kronor för din faktiska budget innan du väljer.' },
      { q: 'Hur stor annonsbudget behövs för att det ska löna sig?', a: 'Om förvaltningsarvodet äter upp en stor del av totalen får du för lite kvar till exponering. Som tumregel bör mediebudgeten vara klart större än arvodet, annars är det bättre att börja med en enklare uppsättning och skala upp när kanalen bevisat sig.' },
      { q: 'Vem ska äga annonskontona?', a: 'Du. Skapa egna konton i Google Ads och Meta Business Manager och bjud in byrån som användare. Då behåller du historik, målgrupper och konverteringsdata den dag samarbetet tar slut – det är data som är värd mycket mer än den känns när allt fungerar.' },
      { q: 'Hur mäts resultatet när cookies blockeras?', a: 'Genom en kombination av serverside-spårning, samtyckesbaserad mätning, modellerade konverteringar och egna nyckeltal som inkommande förfrågningar och offertvärde. Fråga byrån hur de kopplar annonskostnad till faktiska affärer, inte bara till klick.' },
    ],
  },

  'kalmar/webbutveckling': {
    title: 'Webbyrå i Kalmar – jämför byråer och priser',
    metaDesc: 'Jämför webbyråer i Kalmar. Se vad en hemsida kostar, hur lång tid bygget tar, hur ett webbprojekt går till och vad du bör fråga före offert.',
    h1: 'Webbyrå i Kalmar',
    intro: 'MVSolutions bygger hemsidor och AI-lösningar. Webready bygger även interna system och appar. Wilson Creative arbetar med UX, webb och e-handel. Börja därför med vad ni ska köpa: en hemsida, en butik eller ett system.',
    sections: [
      { heading: 'Vilken webbyrå i Kalmar passar uppdraget?', paragraphs: ['Be varje byrå visa ett arbete som liknar ert och fråga vem som gjorde det. Fråga också vem ni ringer när något slutar fungera ett halvår efter lanseringen.'] },
      { heading: 'Så går ett webbprojekt till', paragraphs: [
        '- Krav: ni skriver ned vad besökaren ska kunna göra och vilka sidor som behövs.\n- Design: byrån visar hur startsidan och en undersida ser ut i mobilen.\n- Bygge: sidorna byggs och ni lägger in text och bild.\n- Test: ni provar formulär, telefonlänkar och sidor i mobil och dator.\n- Lansering: gamla adresser leds om till de nya.\n- Drift: någon uppdaterar, tar säkerhetskopior och svarar på frågor.',
        'En enkel hemsida tar ofta 2–3 veckor att bygga och en större 4–6 veckor. Det som brukar dra ut på tiden är texter och bilder, så börja med dem.',
      ] },
    ],
    faq: [
      { q: 'Vad kostar en hemsida i Kalmar?', a: 'Updros budgetexempel är 25 000–45 000 kr för en enkel hemsida och 45 000–90 000 kr för en med egen design och 10–20 sidor. Be om en offert där bygge och löpande kostnader står var för sig.' },
      { q: 'Vad kostar hemsidan efter lansering?', a: 'Fråga efter årskostnaden för domän, webbhotell, licenser, uppdateringar och support. Be också om timpriset för ändringar.' },
      { q: 'Måste webbyrån ligga i Kalmar?', a: 'Nej. En byrå på plats är bra om ni vill ses under arbetet. Annars kan ni ta in offerter från hela landet och hålla mötena på distans.' },
      { q: 'Hur får vi offerter från flera webbyråer?', a: 'Beskriv uppdraget gratis på Updro. Vi granskar förfrågan och högst tre byråer kan lämna offert. Du väljer själv om du vill gå vidare.' },
    ],
  },

  'goteborg/webbutveckling': {
    title: 'Webbyrå Göteborg – jämför offerter gratis | Updro',
    metaDesc: 'Jämför webbyråer i Göteborg. Se lokala byråer, läs om pris för en webbplats och jämför offerter för design, webbutveckling och förvaltning.',
    h1: 'Webbyrå i Göteborg',
    intro: 'I Göteborg arbetar exempelvis AV Group med produktdata och konfiguratorer, medan Solvd fokuserar på WooCommerce. Ska en besökare läsa om en tjänst, beräkna ett pris eller slutföra ett köp? Svaret avgör vilka tidigare arbeten som är relevanta att titta på.',
    sections: [
      { heading: 'Vilken webbyrå passar en företagssajt med produktkatalog?', paragraphs: ['Ta med en produkt som finns i flera utföranden och visa var priser, lagerstatus och bilder lagras. Be byrån skissa hur en ändring i affärssystemet når webbplatsen. En sådan genomgång ger ett bättre offertunderlag än en uppräkning av önskade sidor.'] },
      { heading: 'Behöver ni webbdesign eller webbutveckling i Göteborg?', paragraphs: ['Webbdesign gäller hur sidan ser ut och hur besökaren hittar rätt. Webbutveckling är själva bygget. Många byråer säljer båda, så be om ett pris för varje del. Då kan ni köpa ny design till en sajt som redan fungerar, eller låta en annan byrå bygga.', 'Grebban arbetar med design och utveckling av webbutiker. Mild arbetar med både webb och design. Be dem visa skisserna till ett tidigare uppdrag och berätta vad kunden ändrade innan bygget började.'] },
      { heading: 'Vad ska ni kunna göra själva efter lansering?', paragraphs: ['Be en redaktör hos er prova att lägga till en tjänst, ersätta en bild och publicera en ny språkversion. Ta med de momenten i leveranstestet. Fråga vilken hjälp som ingår första månaden och vad som händer om formuläret eller orderflödet slutar fungera.'] },
    ],
    faq: [
      { q: 'Vad kostar en ny hemsida i Göteborg?', a: 'Använd prisexemplen ovan för att planera. Be om pris på just era sidmallar, integrationer och innehållsflytt samt ett separat pris för drift och förvaltning.' },
      { q: 'Vad behöver byrån för att ge fast pris?', a: 'Beskriv vad en besökare ska kunna göra och vilka system webbplatsen ska prata med. Skicka en innehållsförteckning och ett exempel på data som ska flyttas.' },
      { q: 'Hur kan vi jämföra två webbyråer i Göteborg?', a: 'Be båda visa ett projekt med liknande funktioner. Fråga vem som utvecklade lösningen, vem som förvaltar den i dag och hur kunden själv kan uppdatera innehållet.' },
      { q: 'Kan vi behålla våra adresser vid ett byte?', a: 'Ja. Inventera adresser med trafik och länkar före lanseringen. Behåll dem där det går och skriv in test av permanenta omdirigeringar i beställningen.' },
    ],
  },

  'goteborg/digital-marknadsforing': {
    h1: 'Digital marknadsföringsbyrå i Göteborg',
    intro: 'Göteborg har en marknadsföringsmarknad där B2B väger tyngre än i resten av landet. Industri, logistik och teknikbolag i regionen köper sällan impulsköp – de köper långa säljprocesser med flera beslutsfattare. Byråerna här är därför ofta duktiga på leadgenerering, LinkedIn och innehåll som ska hålla i månader, snarare än på snabba kampanjer mot konsument.',
    sections: [
      {
        heading: 'Prisnivå för digital marknadsföring i Göteborg',
        paragraphs: [
          'Löpande upplägg ligger typiskt på 8 000–25 000 kr i månaden utöver mediebudget, beroende på hur många kanaler som ingår och om innehållsproduktion räknas in. Enskilda insatser som kampanjstart eller kanalanalys hamnar ofta på 15 000–40 000 kr.',
          'För B2B-bolag är den viktigaste kostnadsfrågan inte klickpriset utan hur många kvalificerade leads som faktiskt når säljarna. Be byrån offerera uppföljning hela vägen till affär, inte bara till formulärinskick.',
        ],
      },
      {
        heading: 'Vilken typ av byrå passar er?',
        paragraphs: [
          'Regionen har fullservicebyråer med både varumärke och performance, specialistbyråer inom Google Ads och sociala medier, och ett antal B2B-inriktade byråer som arbetar tätt med kundens säljorganisation.',
          'Fråga hur byrån samarbetar med säljavdelningen. I längre B2B-processer avgörs resultatet ofta av uppföljningen efter leadet, inte av annonsen.',
        ],
      },
      {
        heading: 'Så skiljer sig Göteborg från Stockholm',
        paragraphs: [
          'Arvodena är generellt lägre, ofta 15–25 procent under Stockholm, och byråerna är i snitt mindre. Det innebär att du oftare får arbeta direkt med den som utför jobbet i stället för via projektledare.',
          'Konkurrensen i annonsauktionerna är också lägre inom många regionala segment, vilket gör att en begränsad budget räcker längre för lokalt inriktade kampanjer.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en marknadsföringsbyrå i Göteborg?', a: 'Löpande arbete ligger vanligtvis på 8 000–25 000 kr i månaden utöver mediebudget, och enskilda insatser på 15 000–40 000 kr. Vad som driver priset är antalet kanaler och om byrån producerar innehållet eller bara annonserar med material du levererar.' },
      { q: 'Fungerar digital marknadsföring för B2B-bolag?', a: 'Ja, men mätningen ser annorlunda ut. Med långa säljcykler är antalet ifyllda formulär ett svagt mått. Följ i stället upp antalet kvalificerade möten och offertvärde, och acceptera att effekten syns över kvartal snarare än veckor.' },
      { q: 'LinkedIn eller Google Ads först?', a: 'Google fångar dem som redan söker en lösning och ger snabbast effekt när efterfrågan finns. LinkedIn används för att nå rätt roller innan de börjat söka och kräver längre uthållighet och mer innehåll. Har du begränsad budget: börja där efterfrågan redan finns.' },
      { q: 'Hur ofta ska vi ha uppföljningsmöten?', a: 'Månadsvis är standard för löpande arbete, med en djupare genomgång per kvartal. Kräv att mötet utgår från affärsnyckeltal och en åtgärdslogg – inte från en exporterad kanalrapport utan kommentarer.' },
    ],
  },

  'uppsala/webbutveckling': {
    h1: 'Webbyrå i Uppsala',
    intro: 'Har ni krav på tillgänglighet, flera språk eller innehåll som flera personer ska granska? Skriv det i förfrågan från början. Det påverkar både priset och vilka byråer som passar.',
    sections: [
      {
        heading: 'Prisnivå för webbutveckling i Uppsala',
        paragraphs: [
          'Timpriser ligger normalt på 850–1 300 kr, något under Stockholm trots kort pendlingsavstånd. En företagssajt kostar oftast 40 000–150 000 kr, medan sajter med tillgänglighetskrav enligt lagen om digital offentlig service hamnar högre eftersom både utveckling och granskning tar mer tid.',
          'Har du tillgänglighetskrav: be om att revisionen prissätts som en egen post. Att bygga rätt från början är billigare än att åtgärda i efterhand, men det ska synas i offerten vad som faktiskt ingår.',
        ],
      },
      {
        heading: 'Lokal byrå eller byrå från Stockholm?',
        paragraphs: [
          'Resan till Stockholm är kort. Ni kan därför jämföra offerter från båda städerna i samma omgång.',
        ],
      },
      {
        heading: 'Så skiljer sig Uppsala från Stockholm',
        paragraphs: [
          'Prisnivån är lägre, men skillnaden är mindre än geografin antyder eftersom flera Uppsalabyråer konkurrerar om samma kunder som huvudstadsbyråerna. Räkna med en måttlig rabatt snarare än ett halverat pris.',
          'Tillgången på specialistkompetens inom exempelvis komplexa e-handelsplattformar är däremot tunnare. För sådana projekt bör du bredda sökningen och ta in offerter även utanför Uppsala.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en webbyrå i Uppsala?', a: 'Seniora utvecklare ligger typiskt på 850–1 300 kr i timmen och en företagssajt på 40 000–150 000 kr. Krav på tillgänglighet, flerspråkighet eller integrationer höjer nivån eftersom både utveckling och test tar längre tid.' },
      { q: 'Vad innebär tillgänglighetskraven för min sajt?', a: 'Offentliga aktörer omfattas av lagen om digital offentlig service och ska följa WCAG. Privata företag omfattas i varierande grad beroende på verksamhet, men kraven skärps generellt. Be byrån beskriva hur de testar – manuell granskning behövs utöver automatiska verktyg.' },
      { q: 'Ska jag anlita en Uppsalabyrå eller en Stockholmsbyrå?', a: 'Närheten gör att båda är praktiskt möjliga. Uppsala ger oftast lägre pris och mer direktkontakt, Stockholm bredare specialistkompetens. Ta in offerter från båda och jämför vad du får per krona snarare än att välja på ort.' },
      { q: 'Hur lång tid tar ett webbprojekt?', a: 'En avgränsad företagssajt tar normalt fyra till åtta veckor, en större sajt med flera språk och granskningsflöden betydligt längre. Den vanligaste förseningsorsaken är att innehållet inte är klart – börja med texterna parallellt med designen.' },
    ],
  },

  'vasteras/digital-marknadsforing': {
    h1: 'Digital marknadsföringsbyrå i Västerås',
    intro: 'Västerås näringsliv domineras av industri, energi och automation, med ett stort antal underleverantörer runt de större bolagen. Många av dem har byggt sin försäljning på relationer och mässor och är först nu på väg in i digitala kanaler. Det präglar byråmarknaden: uppdragen handlar oftare om att bygga upp en grundstruktur för leadgenerering än om att optimera en redan mogen kanalmix.',
    sections: [
      {
        heading: 'Prisnivå för digital marknadsföring i Västerås',
        paragraphs: [
          'Löpande arbete ligger typiskt på 6 000–18 000 kr i månaden utöver mediebudget. Mindre uppdrag med en enda kanal kan hamna lägre, medan upplägg som inkluderar innehållsproduktion och nyhetsbrev ligger i det övre spannet.',
          'För industribolag med få men stora affärer är det ofta mer lönsamt att lägga budgeten på ett fåtal välriktade kampanjer och bra landningssidor än att sprida den tunt över många kanaler.',
        ],
      },
      {
        heading: 'Vad händer om någon blir sjuk?',
        paragraphs: [
          'Är teamet litet bör du fråga vad som händer vid sjukdom eller semester. En ensam konsult kan vara utmärkt, men se till att du har åtkomst till alla konton själv.',
        ],
      },
      {
        heading: 'Så skiljer sig Västerås från Stockholm',
        paragraphs: [
          'Arvodena är märkbart lägre, och konkurrensen i annonsauktionerna för regionala sökord är betydligt mildare än i huvudstaden. En blygsam budget kan därför ge god synlighet lokalt.',
          'Nackdelen är tunnare tillgång till specialister inom exempelvis avancerad mätning och marketing automation. Behöver du det kan en kombination fungera: lokal byrå för löpande arbete och en specialist för uppsättningen.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar digital marknadsföring i Västerås?', a: 'De flesta löpande upplägg ligger på 6 000–18 000 kr i månaden utöver annonsbudgeten. Priset styrs främst av antalet kanaler och om byrån även producerar text och bild eller enbart hanterar annonseringen.' },
      { q: 'Fungerar digitala kanaler för industriföretag?', a: 'Ja, men förvänta dig färre och tyngre leads. Ett fåtal förfrågningar i månaden kan vara ett mycket bra utfall när ordervärdet är högt. Mät därför på offertvärde och antal möten, inte på klick eller räckvidd.' },
      { q: 'Ska vi välja en lokal byrå eller en i Stockholm?', a: 'För löpande arbete räcker en lokal byrå gott och är billigare. För en engångsinsats som kräver spetskompetens, exempelvis serverside-mätning eller ett större automationsflöde, kan det vara värt att ta in en specialist utifrån.' },
      { q: 'Hur snabbt ser vi effekt?', a: 'Annonsering ger trafik direkt, men räkna med en till två månader innan kampanjerna är intrimmade. Innehålls- och sökarbete tar längre tid – tre till sex månader är en realistisk horisont innan effekten är tydlig i statistiken.' },
    ],
  },

  'stockholm/ehandel': {
    title: 'E-handelsbyrå i Stockholm – Shopify och WooCommerce',
    h1: 'E-handelsbyrå i Stockholm',
    metaDesc: 'Jämför e-handelsbyråer i Stockholm. Se vilken byrå som bygger i Shopify eller WooCommerce, vad en webbutik kostar och hur lång tid den tar.',
    intro: 'Ta med antal produkter, affärssystem och vilken plattform ni använder i dag när ni ber om offert.',
    sections: [
      { heading: 'Vilken byrå bygger vad?', paragraphs: [
        '| Byrå | Plattform som byrån nämner | Drift eller förvaltning |\n|---|---|---|\n| Awave | Nämns inte på startsidan | Ja |\n| Camido | WooCommerce | Ja |\n| Grebban | Shopify, Centra och Norce | Nämns inte |\n| Mild | Nämns inte på startsidan | Ja |\n| Oxys | Shopify | Ja |\n| Wilson Creative | Norce | Hosting och support |',
        'Uppgifterna kommer från byråernas egna webbplatser. För Wilson Creative kommer plattformen från [Norces partnerlista](https://www.norce.io/partners/solution-partners/wilsoncreative). Vi läste sidorna den 27 och 28 december 2026. En byrå kan bygga i fler system än den skriver om, så fråga innan ni väljer bort någon.',
      ] },
      { heading: 'Så går ett e-handelsprojekt till', paragraphs: [
        '- Krav: ni listar produkter, betalsätt, frakt och de system som butiken ska kopplas till.\n- Design och bygge: byrån visar en testbutik med era egna produkter.\n- Kopplingar och test: ni lägger order, gör returer och kontrollerar att lagret stämmer.\n- Lansering: gamla adresser leds om och byrån följer de första orderna med er.',
        'Räkna med 4–6 veckor för en enkel butik, 6–10 veckor för en anpassad och 10–16 veckor när den ska kopplas till affärssystem eller säljas i flera länder. Priserna för samma tre nivåer står i tabellen högre upp.',
      ] },
      { heading: 'Shopify', paragraphs: ['Be byrån visa hur ert sortiment ser ut i en testbutik. Gå igenom vad som går att ändra i temat, vilka appar som krävs och vilka månadsavgifter som följer med. Testa en vanlig order och en retur tillsammans.'] },
      { heading: 'WooCommerce', paragraphs: ['Har ni redan en WordPress-webbplats kan WooCommerce låta butik och innehåll dela samma redaktörsmiljö. Be om en plan för drift, säkerhetskopior och test av tillägg före uppdateringar.'] },
      { heading: 'Magento och Adobe Commerce', paragraphs: ['Har ni flera butiker, separata prislistor eller företagskunder med egna avtal? Be om en demonstration med ert eget orderflöde. Jämför kostnaderna för licens, integrationer och löpande förvaltning innan ni väljer plattform.'] },
      { heading: 'Vilken e-handelsbyrå i Stockholm passar vår butik?', paragraphs: ['Oxys bygger och förvaltar webbplatser och e-handel. Camido arbetar med WordPress och Wilson Creative kombinerar UX och utveckling. Be de team ni vill träffa visa en butik med samma prislistor, betalsätt eller lagersystem som ni använder. Fråga vem som tar ansvar om lagerstatus eller betalning slutar fungera under en kampanj. Be den som ska förvalta butiken delta i offertmötet.'] },
      { heading: 'Vilken förvaltning kan vi avtala om med SLA?', paragraphs: ['Be om ett serviceavtal som skiljer mellan svarstid och tid till åtgärd. Skriv in kontaktväg, bemannade tider, pris för beredskap och hur en utebliven order skiljs från ett fel som stoppar alla köp.'] },
    ],
    faq: [
      { q: 'Kan en webbyrå i Stockholm bygga en e-handel?', a: 'Ja. Se byrålistan och be om ett exempel som använder samma betalsätt, frakt och lagersystem som ni. Be gärna om att få tala med butikens förvaltare.' },
      { q: 'Vad blir butikens löpande kostnad?', a: 'Räkna med plattform eller drift, eventuella appar, support och avgifter vid försäljning. Be om en separat kalkyl för ett normalår och en månad med hög trafik.' },
      { q: 'Vad behöver flyttas vid ett plattformsbyte?', a: 'Inventera produkter, bilder, kunder, orderhistorik och gamla webbadresser. Bestäm vad som ska följa med och gör testorder innan domänen flyttas.' },
      { q: 'Hur jämför vi offerterna?', a: 'Ge alla byråer samma lista över integrationer och köpflöden. Jämför därefter vem som testar, vad lanseringen omfattar och vilken hjälp som ingår efteråt.' },
    ],
  },

  'goteborg/seo': {
    h1: 'SEO-byrå i Göteborg',
    intro: 'SEO i Göteborg handlar för många bolag om två parallella spår: lokala sökningar i Västsverige och nationella branschtermer där konkurrensen kommer från Stockholm. Regionens tyngdpunkt inom industri och handel gör att en stor del av arbetet läggs på produkt- och kategorisidor snarare än på bloggartiklar.',
    sections: [
      {
        heading: 'Prisnivå för SEO i Göteborg',
        paragraphs: [
          'Löpande SEO ligger typiskt på 8 000–25 000 kr i månaden, och en teknisk genomlysning som engångsinsats på 15 000–45 000 kr. Innehållsproduktion tillkommer ofta per text eller som ett paket med ett bestämt antal sidor per månad.',
          'Kontrollera vad som händer med tekniska rekommendationer. Om din webbyrå ska implementera dem tillkommer utvecklingstimmar som inte syns i SEO-offerten – räkna in dem i totalkostnaden.',
        ],
      },
      {
        heading: 'Vilken typ av SEO-byrå passar er?',
        paragraphs: [
          'Regionen har renodlade sökbyråer, fullservicebyråer där SEO är en del av ett bredare uppdrag, och tekniska konsulter som framför allt arbetar med prestanda, struktur och indexering på större sajter.',
          'För e-handel och sajter med tusentals sidor är den tekniska kompetensen avgörande. Be byrån beskriva hur de hanterar intern länkning, kategoristruktur och dubblettinnehåll – det är där de stora vinsterna finns.',
        ],
      },
      {
        heading: 'Så skiljer sig Göteborg från Stockholm',
        paragraphs: [
          'Arvodena är lägre, ofta 15–25 procent under huvudstaden. Konkurrensen på rent lokala sökord är också mildare, vilket gör att lokala företag kan nå topplaceringar snabbare än motsvarande bolag i Stockholm.',
          'På nationella termer är läget detsamma oavsett var byrån sitter – då avgörs resultatet av innehåll och teknik, inte av geografi.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en SEO-byrå i Göteborg?', a: 'Löpande arbete ligger vanligtvis på 8 000–25 000 kr i månaden och en teknisk analys på 15 000–45 000 kr. Kontrollera om textproduktion ingår, och om implementeringen av tekniska åtgärder ska göras av byrån eller av din webbleverantör.' },
      { q: 'Hur snabbt kan vi ranka lokalt i Göteborg?', a: 'På lokala sökord med måttlig konkurrens kan tydliga förflyttningar synas inom två till fyra månader, förutsatt att sajten är tekniskt sund och företagsprofilen på Google är komplett. Nationella termer tar väsentligt längre tid.' },
      { q: 'Behöver vi både SEO och Google Ads?', a: 'De löser olika saker. Annonser ger trafik omedelbart och passar för att testa vilka sökord som faktiskt leder till affär. SEO bygger trafik som inte försvinner när budgeten stängs av. Många kombinerar och använder annonsdatan för att prioritera SEO-arbetet.' },
      { q: 'Vad ska ingå i en teknisk genomlysning?', a: 'Indexering, sidstruktur, intern länkning, laddtider, mobilanpassning, strukturerad data och dubblettinnehåll – med en prioriterad åtgärdslista som anger uppskattad effekt och arbetsinsats. Utan prioritering blir rapporten svår att omsätta.' },
    ],
  },

  'linkoping/webbutveckling': {
    h1: 'Webbyrå i Linköping',
    intro: 'Behöver ni inloggning, kopplingar till andra system eller en egen databas? Skriv det först i förfrågan. Då ser ni snabbt vilka byråer som bygger sådant själva.',
    sections: [
      {
        heading: 'Prisnivå för webbutveckling i Linköping',
        paragraphs: [
          'Timpriser ligger normalt på 800–1 250 kr och en företagssajt på 35 000–140 000 kr. Applikationsnära projekt med inloggning och egen datamodell prissätts oftast löpande, eftersom omfattningen sällan går att låsa i förväg.',
          'Vill du undvika öppen löpande räkning kan du be om ett fast pris för en första avgränsad version och sedan utvärdera. Det ger dig ett fungerande underlag innan du binder upp större belopp.',
        ],
      },
      {
        heading: 'Har byrån kompetensen själv?',
        paragraphs: [
          'Om du främst behöver stark design och innehåll bör du kontrollera att byrån har den kompetensen internt – annars kan resultatet bli tekniskt gediget men visuellt medelmåttigt.',
        ],
      },
      {
        heading: 'Så skiljer sig Linköping från Stockholm',
        paragraphs: [
          'Prisnivån ligger tydligt under huvudstaden, ofta 20–30 procent, och tillgängligheten är bättre – kortare startsträcka och närmare kontakt med utvecklarna.',
          'Utbudet av renodlade specialister inom exempelvis konverteringsoptimering och avancerad e-handel är däremot begränsat. För sådana delmoment kan det löna sig att komplettera med en extern specialist och låta den lokala byrån ansvara för bygget.',
        ],
      },
    ],
    faq: [
      { q: 'Vad kostar en webbyrå i Linköping?', a: 'Timpriset ligger normalt på 800–1 250 kr och en företagssajt på 35 000–140 000 kr. Projekt med inloggning, egen datamodell eller integrationer prissätts oftast löpande eftersom omfattningen är svår att låsa innan arbetet påbörjats.' },
      { q: 'Fast pris eller löpande räkning?', a: 'Fast pris fungerar bra när kraven är tydliga, exempelvis en företagssajt med bestämt antal mallar. Är projektet utforskande blir fast pris antingen dyrt eller snålt räknat – då är löpande räkning med takpris och avstämning per delleverans en bättre modell.' },
      { q: 'Får jag tillgång till källkoden?', a: 'Det ska stå i avtalet. Kräv eget repository, egen domän och eget hostingkonto redan från start. Det är standard hos seriösa byråer och avgörande för att du ska kunna byta leverantör utan att bygga om allt.' },
      { q: 'Kan en Linköpingsbyrå ta ett nationellt projekt?', a: 'Ja. Flera av regionens byråer har kunder i hela landet och arbetar distribuerat till vardags. Bedöm dem på referenser och teknisk kompetens snarare än på hur nära de sitter ditt kontor.' },
    ],
  },
}

export const getCityCategoryDeep = (citySlug: string, categorySlug: string): CityCategoryDeepContent | undefined =>
  CITY_CATEGORY_DEEP[`${citySlug}/${categorySlug}`]
