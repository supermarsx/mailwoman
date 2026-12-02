# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = AI-assistent
assist-admin-intro = De AI-assistent stuurt mailinhoud naar het hier ingestelde AI-eindpunt wanneer een gebruiker een van de hulpmiddelen gebruikt: het concept bij de schrijfhulpmiddelen, het onderwerp en de voorvertoning van het geopende bericht bij de chat, en bij semantisch zoeken de zoektekst en het onderwerp en de tekst van enkele resultaten. Zolang automatisch labelen is toegestaan, worden het onderwerp en de voorvertoning van elk bericht dat een gebruiker opent bij elke opening verzonden, zonder dat de gebruiker erom vraagt. Hij kan geen mail verzenden, verwijderen of accepteren. End-to-end-versleutelde inhoud en bijlagen worden achtergehouden, tenzij u ze hieronder toestaat.
assist-admin-load-unreadable = De opgeslagen configuratie van de AI-assistent kan niet worden gelezen: de API-sleutel ervan opent niet met de sleutel van deze server (MW_SERVER_KEY). Ze is onder een andere sleutel opgeslagen of is gewijzigd. De AI-assistent staat uit. Vul het formulier in, inclusief de API-sleutel, en sla op om haar te vervangen.
assist-admin-load-error = De configuratie van de AI-assistent kon niet worden geladen. Opslaan is uitgeschakeld zodat de opgeslagen configuratie niet wordt overschreven.
assist-admin-status-running = De AI-assistent draait. Verzoeken gaan naar { $host }.
assist-admin-status-running-pending = De AI-assistent draait met de configuratie waarmee de server is gestart. Opgeslagen wijzigingen worden actief wanneer de server opnieuw start.
assist-admin-status-off = De AI-assistent staat uit. Elk verzoek aan de AI-assistent wordt geweigerd.
assist-admin-status-pending = De AI-assistent draait niet. De opgeslagen configuratie wordt actief wanneer de server opnieuw start.
assist-admin-status-local-program-not-allowed = De AI-assistent draait niet. Het ingestelde programma { $program } staat niet in MW_ASSIST_LOCAL_PROGRAMS op de server, dus de server heeft het niet gestart.
assist-admin-status-no-endpoint = De AI-assistent staat aan maar draait niet, omdat er geen bruikbaar endpoint is ingesteld.
assist-admin-stop = De AI-assistent nu stoppen
assist-admin-stop-note = Stoppen geldt direct voor elke gebruiker en blijft behouden na een herstart.
assist-admin-resume = De AI-assistent inschakelen
assist-admin-resume-note = Als de server is gestart met de AI-assistent uitgeschakeld, wordt inschakelen actief wanneer de server opnieuw start.
assist-admin-kill-error = Kan niet wijzigen of de AI-assistent aan staat.
assist-admin-endpoint = Endpoint
assist-admin-endpoint-note = De server maakt contact met dit endpoint; browsers nooit. Wijzigingen worden actief wanneer de server opnieuw start.
assist-admin-kind = Type endpoint
assist-admin-kind-none = Geen
assist-admin-kind-open-ai-compatible = OpenAI-compatibel
assist-admin-kind-anthropic = Anthropic
assist-admin-kind-local-process = Lokaal programma
assist-admin-local-program-enable = Wilt u dat de AI-assistent een programma op deze server uitvoert, stel dan MW_ASSIST_LOCAL_PROGRAMS in op het absolute pad van het programma in de omgeving waar de server wordt gestart (scheid meerdere paden met komma's) en start de server opnieuw.
assist-admin-local-program-note = De server start dit programma voor elk verzoek aan de AI-assistent en geeft het verzoek door via standaardinvoer, inclusief de berichttekst die de gebruiker heeft geselecteerd. Het antwoord wordt gelezen uit de standaarduitvoer van het programma. Alleen programma's die in MW_ASSIST_LOCAL_PROGRAMS op de server staan, kunnen worden gekozen.
assist-admin-local-program = Programma
assist-admin-local-program-unlisted = { $program } (niet vermeld)
assist-admin-local-program-unlisted-note = Dit programma staat niet in MW_ASSIST_LOCAL_PROGRAMS, dus de server voert het niet uit en accepteert het niet bij het opslaan. Kies een vermeld programma of een ander type endpoint.
assist-admin-local-program-required = Kies het programma dat moet worden uitgevoerd.
assist-admin-local-args = Argumenten, één per regel
assist-admin-local-args-note = Elke regel wordt als één argument aan het programma doorgegeven. Er komt geen shell aan te pas.
assist-admin-base-url = Basis-URL
assist-admin-base-url-required = Voer de basis-URL van het endpoint in, beginnend met http:// of https://.
assist-admin-api-key = API-sleutel
assist-admin-api-key-stored = Er is een sleutel opgeslagen. De server toont hem niet opnieuw.
assist-admin-api-key-replace = De API-sleutel vervangen
assist-admin-api-key-replace-placeholder = Leeg laten om de opgeslagen sleutel te behouden
assist-admin-api-key-remove = De opgeslagen sleutel verwijderen
assist-admin-api-key-keep = De opgeslagen sleutel behouden
assist-admin-api-key-remove-pending = De opgeslagen sleutel wordt verwijderd wanneer u opslaat.
assist-admin-chat-model = Chatmodel
assist-admin-embed-model = Embeddingmodel
assist-admin-stt-model = Spraak-naar-tekstmodel
assist-admin-model = Model
assist-admin-anthropic-version = API-versie
assist-admin-max-tokens = Maximum aantal tokens per antwoord
assist-admin-default-placeholder = Standaard van de server
assist-admin-grants = Functies
assist-admin-grants-note = Alleen de hier aangevinkte functies kunnen worden gebruikt.
assist-admin-cap-summarize = Samenvatten
assist-admin-cap-draft = Opstellen en herschrijven
assist-admin-cap-grammar = Grammatica
assist-admin-cap-dictation = Dicteren
assist-admin-cap-search-semantic = Semantisch zoeken
assist-admin-cap-auto-tag = Automatisch labelen
assist-admin-cap-recap = Overzicht
assist-admin-cap-assistant = Chat met de AI-assistent
assist-admin-ceilings = Gegevenslimieten
assist-admin-ceilings-note = Deze limieten gelden voor elk verzoek, ongeacht de functie.
assist-admin-accounts = Account-id's waarvan mail mag worden verzonden, één per regel
assist-admin-accounts-note = Als er geen account is vermeld, wordt er geen mailinhoud naar het endpoint gestuurd.
assist-admin-folders = Map-id's waartoe het verzenden wordt beperkt, één per regel
assist-admin-folders-note = Als er geen map is vermeld, zijn alle mappen van de vermelde accounts toegestaan.
assist-admin-allow-e2ee = Verzenden van end-to-end versleutelde inhoud toestaan
assist-admin-allow-attachments = Verzenden van bijlagen toestaan
assist-admin-save = Configuratie opslaan
assist-admin-saved = Opgeslagen.
assist-admin-saved-pending = Opgeslagen. De wijziging wordt actief wanneer de server opnieuw start.
assist-admin-save-error = De configuratie is niet opgeslagen.
assist-admin-save-not-allowed = De configuratie is niet opgeslagen omdat de server dit programma niet toestaat. Alleen programma's die in MW_ASSIST_LOCAL_PROGRAMS staan, kunnen worden gebruikt.

assist-admin-unavailable = deze server biedt de instellingen van de AI-assistent niet aan.
assist-admin-off = Uit
assist-admin-kind-help = Waarheen de server verzoeken aan de AI-assistent stuurt; Geen schakelt het endpoint uit zonder de assistent te stoppen.
assist-admin-kind-help-no-local = Waarheen de server verzoeken aan de AI-assistent stuurt. Een lokaal programma kan worden gekozen zodra MW_ASSIST_LOCAL_PROGRAMS er een vermeldt waar de server start.
assist-admin-base-url-help = Het adres van de API van het endpoint; vereist voor een OpenAI-compatibel endpoint, optioneel voor Anthropic.
assist-admin-api-key-help = Alleen schrijven: de server slaat de sleutel verzegeld op en toont hem nooit meer; het wijzigen van het type of de basis-URL verwijdert een opgeslagen sleutel.
assist-admin-chat-model-help = Het model voor samenvattingen, concepten en chat; leeg gebruikt de standaard van de server.
assist-admin-embed-model-help = Het model voor semantisch zoeken; leeg gebruikt de standaard van de server.
assist-admin-stt-model-help = Het model voor dicteren; leeg gebruikt de standaard van de server.
assist-admin-model-help = Het Anthropic-model; leeg gebruikt de standaard van de server.
assist-admin-anthropic-version-help = De anthropic-version-header die met elk verzoek wordt meegestuurd; leeg gebruikt de standaard van de server.
assist-admin-max-tokens-help = Het langste gevraagde antwoord; leeg gebruikt de standaard van de server.
assist-admin-local-args-label = Argumenten
assist-admin-accounts-label = Account-id's waarvan mail mag worden verstuurd
assist-admin-accounts-none = Geen account: er wordt geen mailinhoud verstuurd.
assist-admin-folders-label = Map-id's waartoe het versturen wordt beperkt
assist-admin-folders-none = Geen map: elke map van de vermelde accounts.
assist-admin-allow-e2ee-help = Uit houdt end-to-end versleutelde inhoud bij elk verzoek achter.
assist-admin-allow-attachments-help = Uit houdt bijlagen bij elk verzoek achter.
assist-admin-rate-heading = Snelheidslimiet
assist-admin-rate-group-help = Verzoeken per minuut die elk account naar het eindpunt van de AI-assistent mag sturen; een semantische zoekopdracht kan als maximaal 33 verzoeken tellen. De server leest deze waarde bij het starten; als MW_ASSIST_RATE_LIMIT_PER_MIN is ingesteld, gaat die voor.
assist-admin-rate-unavailable = Deze server biedt de snelheidslimiet nog niet aan in de console; die wordt ingesteld met MW_ASSIST_RATE_LIMIT_PER_MIN waar de server start.
assist-admin-rate-limit = Verzoeken per minuut
assist-admin-rate-limit-help = 0 betekent geen limiet. Maximaal 10000.
assist-admin-rate-none = 0 (geen limiet)
assist-admin-stop-title = De AI-assistent voor iedereen stoppen?
assist-admin-stop-body = Elk verzoek aan de AI-assistent wordt vanaf nu geweigerd, voor elke gebruiker, totdat hij weer wordt ingeschakeld. De configuratie blijft behouden.
assist-admin-stopped-done = De AI-assistent is gestopt.
assist-admin-resumed-done = De AI-assistent is ingeschakeld.
assist-profiles-title = Providerprofielen
assist-profiles-intro = Een profiel is één AI-provider-endpoint met model, API-sleutel en verzoekopties. Wijs een profiel toe aan de hele installatie, aan een domein of aan één gebruiker. Zonder toegewezen profiel wordt het endpoint hierboven gebruikt. Elk profielverzoek doorloopt de controles op uitgaande adressen: een profiel kan geen privé- of lokaal adres bereiken, tenzij dat adres hieronder is toegekend.
assist-profiles-loading = Profielen laden…
assist-profiles-empty = Nog geen profielen.
assist-profiles-col-name = Naam
assist-profiles-col-provider = Provider
assist-profiles-col-endpoint = Endpoint
assist-profiles-col-model = Model
assist-profiles-col-key = API-sleutel
assist-profiles-col-egress = Adrestoegang
assist-profiles-col-actions = Acties
assist-profiles-key-stored = Opgeslagen
assist-profiles-key-none = Geen
assist-profiles-egress-granted = Lokaal adres toegekend
assist-profiles-egress-public = Alleen openbare adressen
assist-profiles-test = Profiel testen
assist-profiles-test-running = Testen…
assist-profiles-test-ok-in = Antwoord binnen { $duration }.
assist-profiles-test-failed-after = Mislukt na { $duration }: { $reason } { $detail }
assist-profiles-edit = Bewerken
assist-profiles-delete = Verwijderen
assist-profiles-delete-confirm = { $name } verwijderen? Gebruikers die eraan zijn toegewezen, verliezen de AI-assistent totdat ze een ander profiel krijgen.
assist-profiles-cancel = Annuleren
assist-profiles-add = Profiel toevoegen
assist-profiles-new-title = Nieuw profiel
assist-profiles-edit-title = { $name } bewerken
assist-profiles-preset = Voorinstelling
assist-profiles-verified-mock = Getest tegen een lokale nabootsing van dit verzoekformaat, niet tegen de live dienst van de provider.
assist-profiles-unverified = Niet getest. Controleer het endpoint en de modelnaam bij de provider en gebruik daarna Profiel testen.
assist-profiles-name = Naam
assist-profiles-endpoint = Endpoint-URL
assist-profiles-needs-grant = Dit endpoint staat op deze machine of in het lokale netwerk. Verzoeken aan { $destination } worden geweigerd totdat het onder Lokale endpoints is toegekend.
assist-profiles-model = Model
assist-profiles-api-key = API-sleutel
assist-profiles-key-stored-help = Er is een sleutel opgeslagen. Laat het veld leeg om hem te behouden, of typ een nieuwe sleutel om hem te vervangen. De opgeslagen sleutel wordt nooit getoond.
assist-profiles-remove-key = De opgeslagen sleutel verwijderen
assist-profiles-options = Verzoekopties
assist-profiles-options-help = Laat een veld leeg om de standaard van de provider te gebruiken. De tijdslimiet geldt voor het hele verzoek, van het verbinden tot het laatste woord van het antwoord; de standaard is 60000 ms.
assist-profiles-max-tokens = Maximaal aantal tokens in het antwoord
assist-profiles-temperature = Temperatuur (0 tot 2)
assist-profiles-timeout = Tijdslimiet (ms)
assist-profiles-save = Profiel opslaan
assist-profiles-assign-title = Wie welk profiel gebruikt
assist-profiles-assign-help = Een waarde voor een gebruiker gaat voor een waarde voor zijn domein, die weer voorgaat op de standaard van de installatie, tenzij een bredere waarde is vergrendeld. Een gebruiker met een profiel dat niet meer bestaat, heeft geen AI-assistent; zijn verzoeken worden nergens anders heen gestuurd.
assist-profiles-assign-unavailable = Deze server biedt profieltoewijzing nog niet aan.
assist-profiles-default = Standaard van de installatie
assist-profiles-default-none = Geen (het endpoint hierboven gebruiken)
assist-profiles-default-lock = Vergrendeld: domeinen en gebruikers kunnen geen ander profiel gebruiken
assist-profiles-default-save = Standaard opslaan
assist-profiles-default-saved = De standaard van de installatie is opgeslagen.
assist-profiles-assign-ids = Profiel-id's voor de tabellen hieronder: { $ids }
assist-profiles-assign-label = Profiel van de AI-provider
assist-profiles-by-domain = Per domein
assist-profiles-by-user = Per gebruiker
assist-profiles-grants-title = Lokale endpoints
assist-profiles-grants-help = Een profiel mag een loopback- of lokaal netwerkadres (Ollama, LM Studio, vLLM) alleen bereiken als de exacte host en poort hier staan. Link-local- en cloudmetadata-adressen kunnen nooit worden toegekend. Bij het toevoegen of verwijderen moet u bevestigen dat u het bent.
assist-profiles-grants-empty = Er zijn geen lokale endpoints toegekend.
assist-profiles-grant-destination = Host en poort
assist-profiles-grant-note = Notitie
assist-profiles-grant-add = Toekennen
assist-profiles-grant-remove = { $destination } verwijderen
assist-profiles-error-egress-refused = het adres is niet toegestaan (ken het toe onder Lokale endpoints als het van u is)
assist-profiles-error-timeout = de tijdslimiet is verstreken
assist-profiles-error-connect = er kon geen verbinding worden gemaakt
assist-profiles-error-unauthorized = de provider heeft de API-sleutel geweigerd
assist-profiles-error-not-found = het endpoint of model is niet gevonden
assist-profiles-error-rate-limited = de snelheidslimiet van de provider is bereikt
assist-profiles-error-rejected = de provider heeft het verzoek geweigerd
assist-profiles-error-upstream = de provider meldde een fout
assist-profiles-error-bad-response = het antwoord had niet het verwachte formaat
assist-profiles-error-declined = de provider weigerde te antwoorden
assist-profiles-error-unsupported = dit profiel kan dat niet

assist-profiles-tab-profiles = Providerprofielen

assist-profiles-tab-assignments = Gebruiker en domeinnaam

assist-profiles-tab-limits = Gebruikersbeleid en grenzen

assist-profiles-tab-egress = Lokale endpoints

assist-user-profiles-title = Gebruikers associeren met leverancierprofielen

assist-user-profiles-help = Kies een gebruiker en een aangeduid provider profiel. Deployment en domein locks blijven van toepassing. Verwijder een opdracht om de deployment of domein keuze te erven.

assist-user-limits-title = Per-gebruiker verzoek en token beperkingen

assist-user-limits-help = Stel een individuele gebruiksbeleid voor een gebruiker. Beide deze grenzen en de gedeelde provider profielgrens gelden. De implementatie en domeinlocks blijven autoritair.

assist-user-directory-unavailable = De gebruikersdirectie is niet beschikbaar met uw huidige toestemmingen. Voer het exacte account-ID in als u bevoegd bent om de instellingen te beheren.

assist-policy-user = Gebruikersaccount

assist-policy-profile = Providers profiel

assist-policy-locked = Een deployment of domeinlocker controleert dit gebruikers beleid. Verander dat beleid voordat een gebruiker overlapping wordt opgeslagen.

assist-profile-missing = Ontoegankelijk profiel ({ $id })

assist-profile-selection-invalid = Kies een beschikbare profiel of het eindpunt van de implementatie.

assist-user-policy-saved = Het beleid is gered voor { $user }.

assist-user-policy-removed = Verwijder de override voor { $user }.

assist-user-policy-save = Gebruikersbeleid Save

assist-user-policy-remove = Verwijder override

assist-user-policy-remove-title = Verwijder de override voor { $user }?

assist-user-policy-remove-help = De gebruiker zal de implementatie- of domeinbeleid erven. hun mailboxgegevens zijn onveranderd.

assist-user-policy-empty = Geen individuele gebruikersoverrides worden opgeslagen.

assist-user-limits-summary = Individual verzoek en tokenbeleid

assist-profile-include-usage = Streaming token gebruik

assist-profile-include-usage-help = Alleen wanneer deze provider ondersteunt OpenAI stream_options.include_usage. Provider-rapporteerde rekeningen vervangen geschatte reserveringen na een volledige reactie.

assist-profile-discover-models = Ontdek modellen

assist-profile-discover-models-help = Lees de model-ID's met behulp van deze bewaard profiel eindpunt en bewaard sleutel. bewaard eindpunt veranderingen eerst. u kunt altijd een model handmatig invoeren.

assist-profile-capabilities = Preset capaciteiten : { $capabilities }

assist-profile-documentation = Documentatie van de leverancier

assist-profile-transcription-model = De diktatie (optional)

assist-profile-transcription-help = Set alleen als de provider ondersteunt OpenAI-compatible audio/transcripties.De Anthropic Messages API biedt geen dictatie.

assist-profile-api-version = Azure API versie (optional)

assist-profile-anthropic-version = Antropische API versie (optional)

assist-profile-auth-mode = Authentificatie en facturering

assist-profile-auth-api = API-toets / lokale eindpunt

assist-profile-subscription-help = Gebruik een onmodifieerde officiële client goedgekeurd door de administrator. elk profiel is verbonden met één account met geïsoleerde credentials; dat gebruiker verbindt zijn eigen abonnement in AI-instellingen.

assist-profile-subscription-program = Gecertificeerde client executable (absolute route)

assist-profile-subscription-home = Privé-credentiële basisdirectie (absolute route)

assist-profile-subscription-owner = Aankondiging eigenaar account ID

assist-profiles-tab-statistics = Statistieken
