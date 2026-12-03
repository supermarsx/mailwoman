# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = AI-assistent
assist-heading = AI-assistent
assist-transcript-label = Gesprek met de AI-assistent
assist-proposed-action = Voorgestelde actie
assist-outbox-note = Hiermee wordt een bericht in uw Outbox geplaatst. Er wordt niets verzonden totdat u het daar bevestigt.
assist-review-outbox = Bekijken in Outbox
assist-review = Bekijken
assist-empty = Vraag de AI-assistent om samen te vatten, op te stellen of dingen te zoeken. De assistent kan acties voorstellen, maar u bevestigt ze altijd zelf.
assist-error = De AI-assistent kon nu niet reageren.
assist-input-label = Bericht aan de AI-assistent
assist-input-placeholder = Vraag het de AI-assistent…
assist-thinking = Bezig met nadenken…
assist-ask = Vragen

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Schrijfhulp
assist-proofread-subject = Onderwerp nakijken
assist-apply-subject = Op onderwerp toepassen
assist-composer-toolbar = Schrijftools
assist-tool-grammar = Grammatica verbeteren
assist-tool-rewrite = Herschrijven
assist-tool-tone = Toon aanpassen
assist-tool-translate = Vertalen
assist-toolarg-tone = Toon
assist-toolarg-translate = Taal
assist-tone-neutral = Neutraal
assist-tone-friendly = Vriendelijk
assist-tone-formal = Formeel
assist-tone-concise = Beknopt
assist-tone-assertive = Stellig
assist-busy = { $label }…
assist-composer-empty-error = Schrijf eerst iets.
assist-composer-error = De AI-assistent kon dat nu niet voltooien.
assist-composer-decrypted-withheld = Niet naar de AI-assistent verzonden: dit concept kan tekst uit een versleuteld bericht bevatten, en ontsleutelde inhoud mag niet worden verzonden.
assist-suggested-edit = Voorgestelde wijziging
assist-apply-draft = Toepassen op concept
assist-discard = Negeren

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Voorgestelde labels
assist-apply-auto = Automatisch toepassen
assist-apply-label = { $label } toepassen
assist-remove-label = { $label } verwijderen
assist-apply = Toepassen
assist-undo = Ongedaan maken

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Ingedrukt houden om te dicteren
assist-dictate-stop = Dicteren stoppen
assist-dictate-hold-text = Ingedrukt houden om te dicteren
assist-dictate-listening = ● Luisteren…
assist-dictate-endpoint-note = Audio wordt omgezet naar tekst door het endpoint van uw AI-assistent.
assist-dictate-err = Fout bij dicteren.
assist-transcribe-err = De audio kon niet worden omgezet naar tekst.
assist-mic-err = Microfoon niet beschikbaar.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Semantisch zoeken
assist-semantic-note = De zoektekst wordt naar het endpoint van uw AI-assistent gestuurd om op betekenis te rangschikken.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Wat dit apparaat kan verlaten
assist-left-1 = de geselecteerde berichttekst (onderwerp + inhoud) voor de gekozen functie
assist-left-2 = de endpointhost waarnaar die is verzonden
assist-left-3 = nooit: end-to-end versleutelde inhoud (standaard uitgesloten)
assist-left-4 = nooit: bijlagen (standaard uitgesloten)
assist-left-5 = nooit: uw inloggegevens of andere accounts
assist-disclosure-off = De AI-assistent staat uit. Er verlaat geen berichtinhoud dit apparaat.
assist-disclosure-sentence = Wanneer u een tool van de AI-assistent gebruikt, wordt de geselecteerde berichttekst via de server doorgestuurd naar { $host }. { $excl } Verzenden gebeurt nooit automatisch — u bevestigt altijd voordat er iets uw Outbox verlaat.
assist-disclosure-excl-one = Er wordt nooit { $a } verzonden.
assist-disclosure-excl-two = Er wordt nooit { $a } of { $b } verzonden.
assist-disclosure-admin-allowed = Uw beheerder heeft toegestaan dat versleutelde inhoud en bijlagen worden verzonden.
assist-disclosure-autotag = Automatisch labelen staat aan: telkens wanneer u een bericht opent, worden het onderwerp en de voorvertoning naar { $host } verzonden om labels voor te stellen, zonder dat u iets selecteert.
assist-excluded-e2ee = end-to-end versleutelde inhoud
assist-excluded-attachments = bijlagen

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = AI-assistent

assist-settings-help = Kies wat de assistent kan bereiken en voorstellen.Alle acties vereisen een beoordeling.Administrator-default en locks gelden.Profielen van de provider en gegevensverdelingsgordels worden beheerd door uw administrator.

assist-setting-instructions = Assistente instructies

assist-setting-instructions-help = Uw voorkeuren voor tone, werkstromen en antwoorden. tot 8.000 tekens. Deze instructies worden naar uw geconfigureerde provider verzonden.

assist-setting-includeMessageContext = Deel geselecteerde berichten vooruitzichten

assist-setting-includeMessageContext-help = Laat onderwerpen, verzenden en vooruitzichten die u kiest bereiken naar de geconfigureerde provider. Bodies en bijlagen zijn uitgesloten van deze interface.

assist-setting-contextLimit = Vervolgens bericht voorblijven per verzoek

assist-setting-contextLimit-help = Het aantal berichten voorwaarde per verzoek te beperken, van 1 tot 50.

assist-setting-historyLimit = Vorige uitwisseling per antwoord

assist-setting-historyLimit-help = Inclusie tot 30 eerdere omdrachten binnen hetzelfde account en map grenzen. Zero de geschiedenis ontbreekt. Clear chat verwijdert de geschiedenis van deze sessie.

assist-setting-allowSearch = Vind en open berichten

assist-setting-allowSearch-help = Geef boodschappen zoeken, open berichten en lijst mappen. zoekresultaten blijven in uw mailbox totdat u ze uitdrukkelijk selecteert als context.

assist-setting-allowArchive = Geef aan waar je berichten moet archiveren

assist-setting-allowArchive-help = Toegeeft beoordeelde archiefacties en de AI contextstrategie in Smart Archive. De standaardfunctie. AI bestemmingen vereisen altijd bevestiging.

assist-setting-allowSettings = Wijzigingen aan mijn instellingen

assist-setting-allowSettings-help = Toegeeft beoordeelde wijzigingen aan een beperkt set van lees-, uiterlijk- en Smart Archive-voorkeuren.De assistent kan zichzelf geen toestemming of beveiligingscontroles niet aanpassen.

assist-setting-allowIndexing = Reparatie mailbox zoekopdracht

assist-setting-allowIndexing-help = Een bevestigde herbouw van de lokale zoekindex van deze mailbox in motormodus. dit kan tijd nemen; het uploadert geen mail naar een AI-aanbieder of herbouwt de index van andere gebruikers.

assist-setting-allowTriggers = De automatisering regels

assist-setting-allowTriggers-help = Voer de snelregels handmatig of op de inkomende mail uit terwijl de werkruimte van de assistent is geopend. Resultaten zijn voorstellen; triggers nooit automatisch acties toepassen.

assist-setting-archiveInstructions = Archief instructies

assist-setting-archiveInstructions-help = Verduidelijken hoe u mail organiseren. de AI context strategie combineert deze instructies met matching sender regels en gerelateerde boodschappen voorbeelden. standaard maps zijn nooit ingedeelde bestemmingen.

assist-setting-archiveRules = Sender en domeinregels

assist-setting-archiveRules-help = Voeg instructies toe voor alle zenders, één exacte zenders of één exacte domein. Matching-toegepaste regels zijn van toepassing in lijstorde, na de algemene instructies.

assist-setting-triggers = Automatische regels

assist-setting-triggers-help = Elke trigger begint met een handicap. Incoming-mail-regels lopen alleen terwijl deze werkruimte is geopend, meestal eenmaal per cooldown. Als meerdere match een aankomst, de eerste beschikbare regel loopt. Incoming-regels pauze terwijl een reactie is in de vooruitgang. Acties altijd moeten worden herzien.

assist-archive-rule = Archief regels

assist-rule-enabled = Ingeschakeld

assist-rule-match = Match

assist-match-all = Alle zenders

assist-match-sender = Exacte adres van de zenders

assist-match-domain = Exacte verzenddominiën

assist-rule-pattern = Adres of domein verzenden

assist-rule-prompt = Instructies

assist-remove-rule = Verwijder de regel

assist-add-archive-rule = Archief regels toevoegen

assist-rule-default-prompt = De map die wordt gebruikt voor gerelateerde berichten.

assist-trigger-name = Naam van regel

assist-trigger-event = Rennen wanneer

assist-trigger-manual = Rennen handmatig

assist-trigger-incoming = Nieuwe mail komt

assist-trigger-cooldown = Wacht tussen rennen (minuten)

assist-add-trigger = Voeg snel trigger toe

assist-trigger-default-name = Nieuwe automatiseringsregel

assist-trigger-default-prompt = Recopereer deze berichten en stel nodige volgende stappen voor.

assist-save-rules = Save de regels

assist-invalid-rules = Controleer regelveld, unieke ID's en grenzen voordat u bespaart.

assist-action-unavailable = Deze actie is niet beschikbaar, is door beleid ontworpen of heeft ongeldig parameter.

assist-action-completed = Verzoeken verwerkt door uw mailbox. Check de boodschappelijst voor wijzigingen. Afgeronde archiefacties hebben een Undo-controle.

assist-search-opened = Zoekresultaten zijn klaar in uw mailbox. Selecteer berichten in de context picker voordat u ze met de assistent deelt.

assist-index-completed = De index is afgerond: { $indexed } De indexerde berichten, { $failed } mislukt .

assist-run-trigger = Rennen { $name }

assist-dismiss-result = Dismissies resultaat

assist-review-action-title = Review Assistant actie

assist-review-action-help = Controleer het gereedschap en de nauwkeurige parameters hieronder. Confirming uitvoert deze actie met behulp van uw mailbox-vergunningen. E-mailinhoud kan suggesties beïnvloeden; controleer de bestemming en getroffen berichten.

assist-confirm-action = bevestigen actie

assist-action-failed = De actie kon niet worden voltooid.Het kan niet beschikbaar zijn, gesloten zijn of behoort tot een mailbox die is veranderd.

assist-include-context = Inclusief de geselecteerde context ({ $count })

assist-clear-chat = Een duidelijke gesprek

assist-stop = Stop met reactie

assist-context-picker = De context van de boodschap ({ $count } gekozen )

assist-context-picker-help = Kies onderwerpen en voorbeelden uit de huidige mailboxlijst of zoekresultaten. Alleen geselecteerde items worden gedeeld. Bodies en aanhangingen zijn uitgesloten.

assist-tools-title = Beschikbare tools en vergunningen

assist-tool-enabled = Toegestaan met beoordeling

assist-tool-disabled = Behinderde in de instellingen

assist-setting-enabled = De AI Assistant

assist-setting-enabled-help = Draai de Assistant op of uit voor uw mailbox. u kunt het opnieuw draaien vanuit Appearance.

assist-enable-section = AI assistent

assist-enable-help = Draai de Assistant terug om het te gebruiken en zie de instellingen ervan.

assist-index-status = De zoekindex: { $documents } documenten / { $messages } Indicatieve berichten { $busy }

assist-index-busy = Een herbouw loopt.

assist-index-idle = Geen herbouw gaat door.

assist-tool-drafts-create = Een ontwerp voor beoordeling maken

assist-tool-mail-search = Zoekberichten

assist-tool-mail-read = Open een bericht

assist-tool-folders-list = Lijst mijn mappen

assist-tool-mail-archive = Archiefberichten

assist-tool-mail-smartArchive = Smart archief berichten

assist-tool-settings-list = Getoond ondersteunde voorkeuren

assist-tool-settings-set = Een voorkeur wijzigen

assist-tool-index-status = Bekijk mijn zoekindex

assist-tool-index-rebuild = Herstel mijn zoekindex

assist-tool-triggers-list = Zie mijn snelle triggers

assist-tool-triggers-run = Een snelle trigger uit

assist-review-messages = De aangetaste berichten: { $count }

assist-review-current-value = De huidige waarde: { $value }

assist-review-new-value = Nieuwe waarde : { $value }

assist-review-draft-help = Dit opent een ontwerp in de composer. Review de ontvangers en inhoud voordat u het verzendt.

assist-review-parameters = Precieze actieparameters

assist-share-result = Ga door met deze resultaten

assist-share-result-help = Continue share these results with your configured provider. zoek- en boodschappenresultaten omvatten beperkte onderwerpen, zenders en voorbeelden. Geen verdere actie loopt zonder beoordeling.

assist-trigger-wait = Deze trigger wacht op het minimuminterval of op de huidige reactie om te beëindigen.

assist-turn-context = Context items geselecteerd voor deze omloop: { $count }

assist-turn-disclosure = Wat werd gedeeld voor deze reactie

assist-turn-withheld = Gevangen door de gateway

assist-tab-general = Chat en privacy

assist-tab-permissions = Wat het kan doen

assist-tab-archive = Archief

assist-tab-admin-policy = De implementatiebeleid

assist-tab-profiles = Leveranciers, opdracht en grenzen

assist-limits-title = Request en token budgetten

assist-limits-help = Zero betekent onbeperkt. vijf uur windows gebruik vaste UTC buckets; weken hersteld maandag om 00:00 UTC. Beide profiel en gebruikersgrens gelden. Tokens omvatten input en output. Requests reserve geschatte input plus de geplande antwoordvergoeding; missing provider gebruik of verlaten stromen behoudt die reservering. Officiële abonnement cliënten niet de respons cap: ⁇  overtollig wordt later belast en kan een budget overschrijden. Deze begrotingen zijn gescheiden van provider abonnementvergoeding.

assist-limits-invalid = Controleer de volledige vraag en tokengrens en de positieve outputgrens.

assist-limit-requestsPerMinute = Verzoeken per minuut

assist-limit-requestsPer5h = Verzoeken voor 5 uur

assist-limit-requestsPerWeek = Verzoeken per week

assist-limit-tokensPer5h = Chat tokens per 5 uur

assist-limit-tokensPerWeek = Chat tokens per week

assist-limit-maxOutputTokens = Maximale uitkomst tokens per reactie

assist-usage-title = Profile en gebruik

assist-usage-refresh = Verfrissend gebruik

assist-usage-unavailable = Gebruik kan niet worden geladen voor deze mailbox.

assist-usage-profile = Gedeelde profiel : { $profile }

assist-usage-deployment = Standaard van de installatie

assist-usage-unlimited = Onbeperkt

assist-usage-assist-requests-minute = Vraag deze minuut: { $used } / { $limit }- herstel { $reset }.

assist-usage-assist-requests-fivehour = Deze vijf uur durende venster: { $used } / { $limit }- herstel { $reset }.

assist-usage-assist-requests-week = Verzoeken deze week: { $used } / { $limit }- herstel { $reset }.

assist-usage-assist-tokens-fivehour = Tokens die deze vijf uurige venster gebruiken of reserveerd hebben: { $used } / { $limit }- herstel { $reset }.

assist-usage-assist-tokens-week = Tokens die deze week worden gebruikt of gereserveerd: { $used } / { $limit }- herstel { $reset }.

assist-streaming-toggle = Stream reageert als ze aankomen

assist-chat-new-title = Nieuwe chat

assist-chat-new = Nieuwe chat

assist-chat-float = Float of reattach chat

assist-chat-tabs = Assistente gesprekken

assist-chat-rename = Hernoem { $name }

assist-chat-rename-short = Hernoemen

assist-chat-close = dichtbij { $name }

assist-chat-title = Conversatie titel

assist-chat-save-title = Save titel

assist-chat-history = Private chat geschiedenis

assist-chat-reopen = Heropenen

assist-chat-delete-history = Verwijder geselecteerde gesprekken

assist-chat-history-help = Geschiedenis wordt op dit apparaat gecodeerd en verspreid naar deze mailbox. { $days } dagen van inactiviteit. het sluiten van een tab behoudt zijn gespaarde gesprek.

assist-chat-loading-history = Opening van privé chat geschiedenis...

assist-chat-tab-limit = sluit een gesprekketen voordat u een andere opent. uw limiet is { $count } De TABS.

assist-history-unavailable = Privé-geschiedenis kan niet worden opgeslagen of geopend. deze gesprekken blijven in het geheugen; geen klacht-text-copie wordt opgeslagen.

assist-agent-settings-title = Taak en goedkeuring

assist-agent-admin-allows-bypass = Uw beheerder toestaat u te verlaten bevestiging voor acties die u heeft toegestaan.

assist-agent-admin-forbids-bypass = Uw beheerder vraagt actie bevestiging. u kunt deze beperking niet overschrijden.

assist-agent-admin-allows-destructive = Uw administrator stelt u in staat destructieve assistenten te activeren.

assist-agent-admin-forbids-destructive = De verwijderen en leegbestanden assistenten zijn door uw beheerder niet geactiveerd.

assist-agent-active = De agent mode: { $steps } van { $max } De toegestane resultaten van de tool kunnen worden gedeeld met uw geconfigureerde provider.

assist-agent-review-mode = Chat-modus: voorstellen wachten op uw beoordeling. De Agentsmodus in Settings wordt geactiveerd voor beperkte, multi-step workflows.

assist-agent-next-step = Continue agent workflow met toolresultaten

assist-agent-limit = De agent bereikte zijn geconfigureerde actie-stap-limit. start een nieuwe aanvraag om verder te gaan.

assist-agent-stop = Stop de werkstromen van agent

assist-agent-stopped = Een actie die al in de loop van de tijd is, kan eindigen; geen verdere actie zal beginnen.

assist-selection-changed = Uitgeselecteerde berichten: { $count }

assist-empty-review-opened = De mapbevestiging van de mailbox is open. niets wordt gepetst totdat u het huidige aantal en het resultaat bevestigt.

assist-empty-completed = De native folder-vrije operatie is voltooid. Check de mailbox voor het eindresultaat.

assist-unsubscribe-one-click = De eenklik-aanvraag om te ontzeggen van de lijst is geslaagd.

assist-unsubscribe-draft = Een ontwerp van de ontwerp is geopend in de composer. herzien het en stuur het met behulp van de normale Outbox-controle.

assist-unsubscribe-reader = Deze lijst vereist bevestiging op de website. de berichtlezer is open; gebruik de Unsubscribe-controles om de link te bekijken.

assist-review-destructive = Dit kan berichten naar Trash verplaatsen of, wanneer bepaalde mappen worden ontbosseld, permanent verwijderen. Bekijk de getroffen berichten en native bevestiging zorgvuldig.

assist-review-unsubscribe = De niet-abonnement bestemming wordt gelezen uit de geauthenticated mailbox gegevens van de boodschap. een klik aanvragen gebruik maken van de proxy van de app. Een mail-gebaseerde niet-abonnement opent een ontwerp voor u om te sturen.

assist-tool-mail-related = Vind gerelateerde berichten van deze zender

assist-tool-mail-move = Verplaats berichten naar een map

assist-tool-mail-markRead = Mark bericht lezen of niet lezen

assist-tool-mail-delete = Verwijder berichten naar Trash

assist-tool-mail-unsubscribe = Onbeperk deze boodschap

assist-tool-selection-set = Selecteer specifieke berichten

assist-tool-selection-all = Selecteer alle berichten in de huidige uitzicht

assist-tool-selection-clear = Een duidelijke boodschap selectie

assist-tool-folders-empty = Een map met native confirmation leeg maken

assist-tool-outbox-list = Bekijk mijn outbox

assist-setting-streaming = Reageer op als ze komen

assist-setting-streaming-help = Sluit dit uit om elke reactie te tonen wanneer het voltooid is.

assist-setting-chatHistory = Houd een privé-chat geschiedenis

assist-setting-chatHistory-help = Speel voltooide gesprekken in de gecodeerde privé-apparaat vault. Door dit te vergrendelen, wordt de geschiedenis van deze mailbox gereserveerd. Er is geen klachttext opslagval.

assist-setting-chatHistoryDays = Houd de chat geschiedenis voor (dagen)

assist-setting-chatHistoryDays-help = Houd een gescheurde gesprek geschiedenis gedurende 1 tot 3650 dagen van inactiefheid.

assist-setting-maxChatTabs = Open chat tegelijk

assist-setting-maxChatTabs-help = Laat 1 tot 20 onafhankelijke gesprekken tabs. Het sluiten van een tab stopt zijn waarschijnlijke reactie en behoudt een geschiedenis opgeslagen wanneer het is ingeschakeld.

assist-setting-allowDictation = Chat berichten

assist-setting-allowDictation-help = Het is een push-to-talk dictatie. Servertranscription vereist nog steeds de dictatiefapactie van de toegewezen gateway; browser speech recognition volgt browser microphone toestemming.

assist-setting-allowFloating = Open chatten in een afzonderlijk raam

assist-setting-allowFloating-help = Gebruik het bestaande afgesloten werkruimtevenster van de app, met hetzelfde thema, account-grens en gesprekstatus.

assist-setting-agentMode = Werk door meerdere stappen

assist-setting-agentMode-help = Voer een beperkte werkstromen door met behulp van de toelaatbare toolresultaten. Resultaten kunnen automatisch worden gedeeld met uw geconfigureerde provider. Acties vereisen nog steeds bevestiging tenzij zowel de administrator als de gebruiker beleid uitdrukkelijk toelaat dat het wordt overgehaald.

assist-setting-skipConfirmations = Vrijst minder vragen om goedkeuring

assist-setting-skipConfirmations-help = Er is administratorvergunning en agentmodus vereist. Dit schrijft alleen de assistent review. Mailbox rechten, administrator beperkingen, verzendcontroles, map-vrije bevestiging en niet-abonnement review blijven van toepassing.

assist-setting-allowDelete = Verplaats berichten naar Trash en leegte mappen

assist-setting-allowDelete-help = Het verwijderen van berichten maakt gebruik van Trash en normale Undo; het loslaten van een map behoudt zijn inheemse tellen en permanente verwijdering bevestiging.

assist-setting-allowOrganize = Verplaats, markeren en selecteren van berichten

assist-setting-allowOrganize-help = Toegeeft beoordeelde beweging, markeren lezen of niet lezen, selecteren specifieke berichten, selecteren de huidige weergave en clearing selectie. Bulk tool argumenten zijn gebonden aan 50 Uitdrukkelijke ID’s

assist-setting-allowUnsubscribe = Help zich af te sluiten van mailing lists

assist-setting-allowUnsubscribe-help = Derive unsubscribe bestemmingen van de lijsthoofden van een bericht. een klik gaat door de app proxy; mail-based methods open a draft, en website methods use reader link review.

assist-setting-allowDraft = Schrijf e-mail ontwerpen

assist-setting-allowDraft-help = Open assistent-voorstel tekst in de normale composer.De assistent stuurt nooit een ontwerp voor verzending.

assist-setting-allowOutbox = Check de queded messages

assist-setting-allowOutbox-help = Lees de beperkte status van de indiening en onderwerpen. Dit gereedschap kan niet vrijgeven, terugtrekken, annuleren of verzenden van gekweekte berichten.

assist-setting-allowReadBody = Lees tekst met goedkeuring

assist-setting-allowReadBody-help = Wanneer u een Read message-actie beoordeelt, bevat u in het resultaat tot 12.000 tekens van serverbeheerd vlak tekst. Selected-context sharing en gateway data ceilings blijven van toepassing.

assist-setting-agentMaxSteps = Acties op verzoek

assist-setting-agentMaxSteps-help = Stop na 1 tot 20 tool-actie stappen per verzoek.Een nieuwe uitdrukkelijke verzoek begint met een nieuwe limiet.

assist-subscription-title = Subscription verbinding

assist-subscription-help = Verbinden van uw eigen abonnement via de toegewezen officiële klant. Leverancierplan limieten zijn gescheiden van de applicatiebudgeten van Mailwoman.

assist-subscription-codex = ChatGPT / Codex abonnement

assist-subscription-claude = Claude-abonnement via Claude Code

assist-subscription-own-account = Uw geauthenticated account

assist-subscription-connected = verbonden als { $account }.

assist-subscription-disconnected = Geen authentieke abonnement is verbonden.

assist-subscription-client-unavailable = De officiële klant is niet beschikbaar of niet geauthenticated. Check uw toegewezen profiel en goedgekeurd executable met uw administrator.

assist-subscription-failed = De abonnementverbinding kan niet worden bijgewerkt. Check de toegewezen profiel en de klant, dan herstellen.

assist-subscription-device-help = Open de officiële sign-in-pagina en voer deze apparaatcode in. De app controleert voor voltooiing totdat de code uitgaat.

assist-subscription-open-login = Officiële open sign-in

assist-subscription-expires = De code van de apparaat is uitgestorven { $date }.

assist-subscription-window = { $percent }% gebruikt in de { $minutes }-minute provider venster. reset { $reset }.

assist-subscription-claude-token-help = Voer de setup-token van de klacht in uw eigen geauthenticated terminal, dan de resulterende setup-token vast. Het wordt op de server gecodeerd, nooit teruggekeerd en verwijderd van deze invoer na de indiening.

assist-subscription-setup-token = Claude Setup Token

assist-subscription-connect = Connect abonnement

assist-subscription-refresh = Verfrissende verbinding

assist-subscription-disconnect = Afsluiten abonnement

assist-subscription-disconnect-title = Afsluiten deze abonnement?

assist-subscription-disconnect-help = Clears alleen deze gebruiker en de geïsoleerde credentials van het profiel en de wachtbare login.De gebruiker kan later opnieuw verbinding maken.

assist-stats-title = AI activiteit en prestaties

assist-stats-help = Inhoudvrije verzoeken totalen en trends. boodschap inhoud, prompt en antwoorden worden nooit opgenomen in deze statistieken.

assist-stats-loading = De statistieken van AI...

assist-stats-unavailable = AI-statische gegevens zijn niet beschikbaar. probeer te verfrisseren.

assist-stats-window = Laatste { $days } dagen · actieve verzoeken weerspiegelen deze serverproces alleen.

assist-stats-accounting = Token totalen gebruiken gemeld gebruik of geschatte reserveringen. geschatte verzoeken identificeren de latere. Latency percentages zijn de hystogram bucket bovenste limieten.

assist-stats-empty = Geen verzoeken in deze periode.

assist-stats-profiles = De meest actieve profielen

assist-stats-users = De meest actieve gebruikers

assist-stats-tokens = Totale tokens

assist-stats-requests = Verzoeken

assist-stats-completed = Voltooid

assist-stats-errors = Fouten

assist-stats-cancelled = Geannuleerd

assist-stats-blocked = Geblokkeerd

assist-stats-active = Actief in dit proces

assist-stats-inputTokens = Input tokens

assist-stats-outputTokens = Uitgangstoeken

assist-stats-estimatedRequests = Verwachte gebruiksaanvragen

assist-stats-latencyMeanMs = De latentie

assist-stats-latencyP50Ms = P50 latentie (opper gebonden)

assist-stats-latencyP95Ms = P95 latentie (opper gebonden)

assist-review-unsubscribe-target = De methoden van de review van de non-subscription: { $method }Als deze bestemming verandert, wordt de actie geweigerd.

assist-stats-latency-tail = Meer dan 10 minuten

assist-stats-profile = Profiel

assist-stats-user = Gebruiker

assist-goal-title = Doelen en taken

assist-goal-help = Blijf met uw bestaande toestemming beperkte actieschepen uitvoeren. Pauseerde of herstelde doelen vereisen een resume. Stop voorkomt latere stappen; een in-vlucht mailbox verandering kan worden afgerond.

assist-goal-objective = doelstellingen

assist-goal-start = Start doel

assist-goal-pause = Pauzeren

assist-goal-resume = Hervatten

assist-goal-cancel = Goed annuleren

assist-goal-progress = { $turns } Modellen omzetten { $steps } actie pogingen; { $retries } Retreet

assist-goal-tasks = Task keten

assist-goal-activity = Activiteit Summary

assist-goal-activity-help = Host-recorded acties en resultaten. Private model reasoning wordt hier nooit weergegeven of opgeslagen.

assist-goal-saved = Sparende doelen

assist-goal-storage-error = Geencrypt doelopslag is niet beschikbaar. Progress is alleen beschikbaar terwijl deze werkruimte open blijft.

assist-goal-source-error = Een gecontroleerde mailbox en opslagautoriteit zijn vereist om dit doel te redden.

assist-goal-retrying = Het herstel van de gestopt modelverzoek

assist-task-dependencies = Na het: { $tasks }

assist-config-title = Voorinstellingen

assist-tool-todo-list = Lijst doelpunten

assist-tool-todo-plan = Plan een taakketen

assist-tool-todo-update = Update een taak

assist-tool-goal-status = Lees Goel Progress

assist-setting-configurations = Een voorbeeld aanpassen

assist-setting-configurations-help = Kies hoe de Assistant reageert en welke toegestane acties hij kan gebruiken.

assist-setting-activeConfiguration = Preset in gebruik

assist-setting-activeConfiguration-help = Kies een ingebouwde voorset of een die je hebt aangepast.

assist-goal-status-running = Bezig

assist-goal-status-waiting-permission = Wacht op goedkeuring

assist-goal-status-paused = Gepauzeerd

assist-goal-status-blocked = Blokkerd; herzien of herzien vereist

assist-goal-status-completed = Voltooid

assist-goal-status-cancelled = Geannuleerd

assist-goal-status-limited = Limiet bereikt

assist-task-status-pending = Wachtend

assist-task-status-running = In behandeling

assist-task-status-completed = Voltooid

assist-task-status-blocked = Geblokkeerd

assist-goal-event-started = Goel begonnen of hervat

assist-goal-event-turn = Model Turn begint

assist-goal-event-review = Actie wacht op goedkeuring

assist-goal-event-tool = Actie geprobeerd

assist-goal-event-retry = Model verzoek retry

assist-goal-event-paused = Goal stopt

assist-goal-event-blocked = Doel blokkerd of afgebroken

assist-goal-event-completed = Goal voltooid

assist-goal-event-cancelled = Goal geannuleerd

assist-goal-event-limited = Configureerde limiet bereikt

assist-setting-agentGoals = Werk naar een doel

assist-setting-agentGoals-help = Blijf actief totdat de doelstellingen zijn voltooid, geblokkeerd, gestopt of een geconfigureerde limiet is bereikt.

assist-setting-agentPersistence = Het behalen van doelen om later te herstellen

assist-setting-agentPersistence-help = Houd een beperkte doel en taak status in een versleutelde browseropslag. hersteldoelen vereisen altijd uitdrukkelijke Resume.

assist-setting-activitySummaries = Toon vooruitgang en voltooide acties

assist-setting-activitySummaries-help = Toon host-recorded acties en resultaten, zonder privé model redenering.

assist-setting-allowTaskTools = Plan en track taken

assist-setting-allowTaskTools-help = Toegeeft beoordeelde taakplannen, afhankelijkheidsketens, taak updates en vooruitgang vragen. Dit geeft geen mailbox-vergunningen.

assist-setting-agentGoalMaxTurns = Vragen per doel

assist-setting-agentGoalMaxTurns-help = Toegeeft 1 om 100 modelverzoeken per doel, inclusief mislukte verzoeken. De standaard: 20.

assist-setting-agentGoalMaxRetries = Retreaten per doel

assist-setting-agentGoalMaxRetries-help = Laat 0 tot 3 retries van mislukt modelverzoeken. Mailbox mutaties worden nooit automatisch retreated.

assist-setting-agentGoalRetentionDays = Houd de doelstellingen opgeslagen voor (dagen)

assist-setting-agentGoalRetentionDays-help = Houd geencrypteerde doelen gedurende 1 tot 3650 dagen. standaard: 30.

assist-config-help = Een voorinstelling stelt de reactiestil en de acties vast die de Assistant binnen uw toestemmingen kan gebruiken.

assist-config-active = Preset in gebruik

assist-config-edit = Preset om te editeren

assist-config-copy = Kopieer en aanpassen

assist-config-copy-name = { $name } Kopieer

assist-config-delete = Verwijder de voorraad

assist-config-preset-help = De inbouwde voorschriften zijn alleen te lezen. kopieer een om het aan te passen.

assist-config-name = Preset naam

assist-config-mode = Hoe het werkt

assist-config-mode-chat = Chat en beoordel elke actie

assist-config-mode-agent = Werk door meerdere stappen

assist-config-personality = Reageer op stijl

assist-config-personality-balanced = Gebalanceerd

assist-config-personality-concise = Beknopt

assist-config-personality-friendly = Vriendelijk

assist-config-personality-analytical = Analyseer

assist-config-personality-custom = Custom instructies

assist-config-instructions = Instructies voor deze preet

assist-config-profile = Profiel verwijzing

assist-config-profile-help = Deze verwijzing verandert niet uw door de beheerder aangewezen provider of de toegangsgrens.

assist-config-profile-unresolved = De profielreferentie is hier niet gecontroleerd.

assist-config-confirmation = Actie bevestiging

assist-config-confirm-policy = Gebruik default goedkeuring

assist-config-confirm-always = Altijd vragen om bevestiging

assist-config-tools = Toegestane acties

assist-config-tools-mail = boodschappen en ontwerpen

assist-config-tools-folders = Folder en selectie

assist-config-tools-preferences = Settings en zoek onderhoud

assist-config-tools-tasks = Taak en automatisering

assist-config-tool-confirmation = Vraag goedkeuring

assist-config-tool-confirmation-label = goedkeuring voor { $tool }

assist-config-preset-chat = Chat

assist-config-preset-triage = Triage

assist-config-preset-drafting = ontwerp

assist-config-preset-research = Onderzoek

assist-config-preset-organizing = Organiseren

assist-translate-message = Bericht vertalen met AI
assist-translate-message-share = Bij het vertalen worden het onderwerp en de berichttekst gedeeld met je ingestelde AI-provider.
assist-translate-message-unavailable = De berichttekst is niet beschikbaar. Probeer het opnieuw zodra het bericht is geladen.
assist-translate-message-withheld = Volgens het huidige deelbeleid kan je AI-provider dit bericht niet ontvangen.

assist-automatic-translation = AI-vertaling
assist-setting-autoTranslateMessages = Geopende berichten automatisch vertalen
assist-setting-autoTranslateMessages-help = Schakel dit in om geopende berichten te vertalen naar de taal van de app. Als delen is toegestaan, gaan het onderwerp en de berichttekst naar je ingestelde AI-provider.
