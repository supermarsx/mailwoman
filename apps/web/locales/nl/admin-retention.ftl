# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-title = Bewaartermijnen en logrotatie
admin-retention-intro = Hoelang elk archief persoonlijke en gedragsgegevens bewaart en hoe serverlogbestanden roteren. Een dagelijkse opschoning verwijdert rijen die ouder zijn dan de onderstaande limieten. Dit zijn instelbare controles; ze maken een installatie op zichzelf niet conform een wet.
admin-retention-docs = Elk archief, wat het bevat en wat het verwijdert, staat in docs/admin/retention.md.
admin-retention-loading = Bewaartermijnen laden…
admin-retention-unavailable = Bewaartermijnen zijn niet beschikbaar op deze server.
admin-retention-stats = Opschoner
admin-retention-tile-last = Laatste opschoning
admin-retention-tile-next = Volgende opschoning
admin-retention-tile-removed = Rijen verwijderd bij laatste opschoning
admin-retention-tile-state = Status
admin-retention-state-on = Aan
admin-retention-state-off = Uit
admin-retention-state-running = Actief
admin-retention-never = Nooit
admin-retention-none = Niet gepland
admin-retention-run-heading = De opschoning uitvoeren
admin-retention-dry-run = Voorbeeld (proefrun)
admin-retention-dry-running = Tellen…
admin-retention-dry-result = Rijen die zouden worden verwijderd of verkleind: { $total }
admin-retention-dry-none = Niets is ouder dan de limiet.
admin-retention-run-confirm = Nu uitvoeren
admin-retention-run-started = De opschoning is gestart. De tellingen worden bijgewerkt wanneer ze klaar is.
admin-retention-run-refresh = Vernieuwen
admin-retention-held = { $count } account(s) staan onder juridische bewaarplicht en worden overgeslagen.
admin-retention-stores = Archieven
admin-retention-col-store = Archief
admin-retention-col-data = Bevat
admin-retention-col-limit = Bewaartermijn
admin-retention-col-rows = Rijen
admin-retention-col-size = Grootte
admin-retention-col-last = Laatste opschoning
admin-retention-col-purged = Totaal verwijderd
admin-retention-col-owner = Verwijderd door
admin-retention-owner-sweeper = Opschoning van bewaartermijnen
admin-retention-owner-existing = Eigen taak
admin-retention-limit-days = { $days } dagen
admin-retention-limit-grace = { $days } dagen na verlopen
admin-retention-limit-ip = Verkleind na { $days } dagen
admin-retention-limit-forever = Voor altijd bewaard
admin-retention-limit-fixed = { $days } dagen (vast)
admin-retention-limit-policy = Volgens beleid
admin-retention-forever-warning = Een limiet van 0 bewaart deze gegevens totdat ze met de hand worden verwijderd.
admin-retention-edit = Bewerken
admin-retention-error = De laatste opschoning is mislukt voor dit archief: { $error }
admin-retention-limits = Limieten
admin-retention-limits-note = Wijzigingen worden per instelling opgeslagen. De volgende opschoning gebruikt ze.
admin-retention-charts = Grafieken
admin-retention-chart-rows = Rijen per archief
admin-retention-chart-size = Grootte per archief
admin-retention-chart-purged = Totaal verwijderde rijen
admin-retention-chart-empty = Er is nog niets om te tonen.
admin-retention-logs = Logrotatie
admin-retention-logs-intro = Serverlogs gaan naar standaarduitvoer, die een containerplatform verzamelt en roteert; stel de limieten daar in. De optionele bestanden hieronder worden door de server geroteerd. Afscherming en niveaus gelden voor beide.
admin-retention-logs-status = Logmap { $directory }: huidig bestand { $current }, { $files } geroteerd(e) bestand(en), { $rotated }.
admin-retention-logs-off = Bestandslogging staat uit; de server schrijft alleen naar standaarduitvoer.
admin-retention-logs-files = Logbestanden
admin-retention-logs-redaction = Afscherming
admin-retention-logs-levels = Niveaus
admin-retention-store-passwordChangeAudit = Wachtwoordwijzigingen
admin-retention-data-passwordChangeAudit = Account, methode, resultaat, tijd
admin-retention-store-ssoLoginAudit = Aanmeldingen via single sign-on
admin-retention-data-ssoLoginAudit = Aanbieder, gehasht onderwerp, resultaat, tijd
admin-retention-store-dlpAudit = Treffers van preventie van gegevenslekken
admin-retention-data-dlpAudit = Account, regel, actie, tijd
admin-retention-store-assistAudit = Toegang van de assistent
admin-retention-data-assistAudit = Actor, mogelijkheid, samenvatting van bereik, tijd
admin-retention-store-alertEvents = Afgegane waarschuwingen
admin-retention-data-alertEvents = Samenvatting van de waarschuwing en afleverdoelen
admin-retention-store-jobRuns = Geschiedenis van achtergrondtaken
admin-retention-data-jobRuns = Wie een run startte, samenvatting
admin-retention-store-outbox = Verzendrecords
admin-retention-data-outbox = Account, bericht-id, identiteit, tijd, laatste fout
admin-retention-store-sessions = Browsersessies
admin-retention-data-sessions = Account, user agent, IP-adres, apparaat, laatste gebruik
admin-retention-store-nativeSessions = Sessies van native clients
admin-retention-data-nativeSessions = Account, clienttype, laatste gebruik
admin-retention-store-rememberedDevices = Onthouden apparaten
admin-retention-data-rememberedDevices = Account, apparaatlabel, tokenhash, vervaldatum
admin-retention-store-signinChallenges = Aanmeldingsuitdagingen
admin-retention-data-signinChallenges = Gehashte peersleutel, nonce, vervaldatum
admin-retention-store-oidcTokens = Tokens van aanmeldaanbieder
admin-retention-data-oidcTokens = Tokenhash, grant, vervaldatum
admin-retention-store-oidcCodes = Codes van aanmeldaanbieder
admin-retention-data-oidcCodes = Codehash, omleidingsadres, vervaldatum
admin-retention-store-oauthTokens = OAuth-tokens
admin-retention-data-oauthTokens = Tokenhash, client, account, scopes
admin-retention-store-webhookNonces = Webhook-nonces
admin-retention-data-webhookNonces = Webhook-id, nonce, tijd
admin-retention-store-sourceFailures = Mislukte pogingen per bronadres
admin-retention-data-sourceFailures = IP-adres van de bron, tijden van mislukkingen, vervaldatum van de blokkade
admin-retention-store-imageHandles = Handvatten van afbeeldingslinks
admin-retention-data-imageHandles = Claims voor één via de proxy geleverde afbeelding
admin-retention-store-authHistoryIp = IP in de authenticatiegeschiedenis
admin-retention-data-authHistoryIp = IP-adres bij elke authenticatiegebeurtenis
admin-retention-store-auditLogIp = IP in auditvermeldingen
admin-retention-data-auditLogIp = IP-adres bij elke auditvermelding
admin-retention-store-auditLog = Auditlogboek
admin-retention-data-auditLog = Beheer- en beveiligingsacties, actoren, IP-adres
admin-retention-store-authHistory = Authenticatiegeschiedenis
admin-retention-data-authHistory = Geprobeerde gebruikersnaam, resultaat, IP-adres, user agent, land
admin-retention-store-requestMetrics = Verzoekmetingen
admin-retention-data-requestMetrics = Latentiehistogrammen per routeklasse
admin-retention-store-clientTiming = Laadtijden van de browser
admin-retention-data-clientTiming = Anonieme histogrammen van laadtijden
admin-retention-store-protectionEvents = Beslissingen van verzoekbeveiliging
admin-retention-data-protectionEvents = Beslissingen per gehashte client
admin-retention-store-protectionSubjects = Tellers van verzoekbeveiliging
admin-retention-data-protectionSubjects = Tellers per gehashte client, account of beheerder
admin-retention-store-sessionWatch = Sessiebewaking
admin-retention-data-sessionWatch = Sessievingerafdrukken voor het opsporen van diefstal
admin-retention-store-dsrRequests = Gegevensverzoeken
admin-retention-data-dsrRequests = Verzoeken en hun verloop
admin-retention-store-openTracking = Bijhouden van openingen
admin-retention-data-openTracking = Trackingtokens en openingsgebeurtenissen
admin-retention-store-diagnostics = Diagnostische runs
admin-retention-data-diagnostics = Diagnostische resultaten
admin-retention-store-securityNotices = Beveiligingsmeldingen
admin-retention-data-securityNotices = Meldingen in de app per account
admin-retention-store-usageCounters = Gebruikstellers
admin-retention-data-usageCounters = Tellers per account
admin-retention-store-accountGeo = Aanmeldlanden
admin-retention-data-accountGeo = Landen waarvandaan een account zich aanmeldde
admin-retention-store-uploads = Niet-gekoppelde uploads
admin-retention-data-uploads = Geüploade bestanden die nog niet zijn gekoppeld
admin-retention-store-logFiles = Serverlogbestanden
admin-retention-data-logFiles = Logregels die door de server zijn geschreven
admin-retention-classes = Bewaarklassen
admin-retention-classes-intro = Elk archief behoort tot een klasse. Een klasse stelt een plafond in dagen in; als de klasselimiet is ingeschakeld, wordt de eigen limiet van een archief daartoe beperkt. Lang mag niet onder gemiddeld liggen, en gemiddeld niet onder kort.
admin-retention-class-short = Kort: operationele gegevens
admin-retention-class-medium = Gemiddeld: beveiligings- en aanmeldgeschiedenis
admin-retention-class-long = Lang: auditrecords en records van verzoeken
admin-retention-class-short-about = Sessies, tokens, snelheidslimieten, taakgeschiedenis en metingen.
admin-retention-class-medium-about = Aanmeldgeschiedenis, geschiedenis van verzoekbeveiliging, beveiligingsmeldingen en gebruikstellers.
admin-retention-class-long-about = Beveiligingsaudit, beheerdersacties, gegevensverzoeken, toestemmingsrecords en grafstenen. Kan naar het verzegelde archief worden verplaatst.
admin-retention-class-days = Plafond: { $days } dagen.
admin-retention-class-days-forever = Voor altijd bewaard.
admin-retention-class-enforce-on = De klasselimiet staat aan: de eigen limiet van elk archief wordt beperkt tot het plafond van zijn klasse, en 0 geldt als het plafond.
admin-retention-class-enforce-off = De klasselimiet staat uit: elk archief houdt de voor dat archief ingestelde limiet aan. De plafonds worden ter vergelijking getoond.
admin-retention-exceeds-class = de eigen limiet ligt boven het plafond van de klasse
admin-retention-archivable = kan worden gearchiveerd
admin-retention-warn-mediumBelowShort = De klasse gemiddeld is lager ingesteld dan de klasse kort. Ze wordt verhoogd om overeen te komen.
admin-retention-warn-longBelowMedium = De klasse lang is lager ingesteld dan de klasse gemiddeld. Ze wordt verhoogd om overeen te komen.
admin-retention-warn-longForever = De klasse lang wordt voor altijd bewaard. Rijen worden nooit uit het archief verwijderd.
admin-retention-age-charts = Leeftijd van opgeslagen rijen
admin-retention-age-chart = { $class }
admin-retention-age-under = Jonger dan { $days } dagen
admin-retention-age-between = { $from } tot { $to } dagen
admin-retention-age-over = Ouder dan { $days } dagen
admin-retention-archive = Langetermijnarchief
admin-retention-archive-intro = Als het archief aanstaat, worden rijen van de klasse lang die de limiet van hun archief overschrijden naar gecomprimeerde, verzegelde bestanden verplaatst in plaats van verwijderd. Elk bestand is gekoppeld aan het vorige, zodat een gewijzigd of ontbrekend bestand bij een controle wordt gevonden. Bestanden worden verwijderd zodra ze de limiet van de klasse lang overschrijden, tenzij het archief onder juridische bewaarplicht staat.
admin-retention-archive-stats = Archief
admin-retention-archive-state = Archief
admin-retention-archive-segments = Bestanden
admin-retention-archive-rows = Rijen
admin-retention-archive-size = Grootte
admin-retention-archive-verified = Laatste controle
admin-retention-archive-failing = Bestanden die de controle niet doorstaan
admin-retention-archive-dir-invalid = De archiefmap is ongeldig. Ze mag geen segmenten van bovenliggende mappen bevatten.
admin-retention-archive-hold = Het archief staat onder juridische bewaarplicht. Er wordt geen bestand verwijderd.
admin-retention-archive-key = Nieuwe bestanden worden verzegeld met sleutelgeneratie { $generation } en geschreven naar { $directory }. Verhoog de generatie om de sleutel te roteren; eerdere bestanden worden nog tegen hun eigen generatie gecontroleerd.
admin-retention-archive-verify = Het archief nu controleren
admin-retention-verify-ok = Alle { $count } bestand(en) hebben de controle doorstaan.
admin-retention-verify-failed = { $failed } van { $count } bestand(en) hebben de controle niet doorstaan.
admin-retention-archive-search = Gearchiveerde rijen opzoeken
admin-retention-archive-store = Archief
admin-retention-archive-row-key = Rij-id
admin-retention-archive-account = Account-id
admin-retention-archive-find = Zoeken
admin-retention-archive-nohits = Geen gearchiveerde rij komt overeen.
admin-retention-archive-restore = Het bestand herstellen
admin-retention-restored = { $count } rij(en) teruggezet.
admin-retention-archive-seq = Nr.
admin-retention-archive-range = Datumbereik
admin-retention-archive-check = Controle
admin-retention-archive-ok = Geslaagd
admin-retention-archive-purged = Verwijderd
admin-retention-archive-export = Downloaden
admin-retention-userrules = Regels ingesteld door gebruikers
admin-retention-userrules-intro = Gebruikers kunnen bewaarregels instellen voor hun eigen mappen en e-mail. Deze limieten gelden voor elke regel; de regels van de gebruiker draaien als dagelijkse taak via de mailengine.
admin-retention-userrules-state = Gebruikersregels
admin-retention-userrules-users = Gebruikers met regels
admin-retention-userrules-rules = Actieve regels
admin-retention-userrules-changed = Gewijzigde berichten, laatste 30 dagen
admin-retention-userrules-lastjob = Laatste taak

admin-retention-store-complianceMail = E-mailmeldingen
admin-retention-data-complianceMail = E-mailmeldingen

admin-retention-store-operationalIncidents = Operationele incidenten
admin-retention-data-operationalIncidents = Operationele incidenten

# Scheduled retention jobs.
admin-retention-jobs = Geplande bewaartaken
admin-retention-jobs-intro = De server plant deze drie taken zelf. Op een server die bij de upgrade al accounts had, draait elke taak eerst 7 dagen als voorbeeld dat niets wijzigt en vastlegt wat het zou wijzigen. Een uitgeschakelde taak blijft uit na een herstart.
admin-retention-jobs-col-job = Taak
admin-retention-jobs-col-state = Status
admin-retention-jobs-col-next = Volgende run
admin-retention-jobs-col-preview = Laatste voorbeeld
admin-retention-jobs-starts = Alleen voorbeeld; begint met verwijderen op { $date }
admin-retention-jobs-no-preview = Nog geen voorbeeld
admin-retention-jobs-would = Zou { $count } wijzigen (voorbeeld van { $date })
admin-retention-job-user_retention = Bewaarregels van personen
admin-retention-job-user_retention-what = Voert de eigen regels van elke persoon voor e-mail, agenda en notities uit, en de e-mailregels voor de hele organisatie.
admin-retention-job-retention_archive = Archiefcontrole
admin-retention-job-retention_archive-what = Controleert de archiefbestanden en verwijdert bestanden die ouder zijn dan de lange bewaarklasse.
admin-retention-job-gc_uploads = Uploads opschonen
admin-retention-job-gc_uploads-what = Verwijdert geüploade bestanden ouder dan 30 dagen waarnaar geen opgeslagen concept, contactfoto of verzending verwijst.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Bewijszaak creëren

admin-retention-evidence-create-confirm = Registreer een casus voor de geselecteerde archiefsegmenten. De zaak en de controlesommen zullen zichtbaar zijn voor wereldwijde bewijsbeheerders.

admin-retention-evidence-download-confirm = Download bewijsmateriaal uit deze zaak. De download wordt vastgelegd in het auditlogboek.

admin-retention-evidence-empty = Geen bewijszaken

admin-retention-evidence-failed = Sommige segmenten konden niet worden geverifieerd.

admin-retention-evidence-intro = Selecteer archiefsegmenten om hun metagegevens en controlesommen vast te leggen in een bewijsmanifest. De bestaande archiefbewaring en wettelijke bewaarplichten zijn nog steeds van toepassing op de bestanden.

admin-retention-evidence-loading = Bewijszaken laden...

admin-retention-evidence-manifest = Manifest downloaden

admin-retention-evidence-match = Alle segmenten komen overeen met het manifest.

admin-retention-evidence-more = Laad meer cases

admin-retention-evidence-reference = Casusreferentie

admin-retention-evidence-select = Selecteer { $store } segment { $sequence } voor bewijs

admin-retention-evidence-selected = { $count } van 16 geselecteerde segmenten

admin-retention-evidence-status-changed = Checksum of metadata gewijzigd

admin-retention-evidence-status-match = Geverifieerd

admin-retention-evidence-status-unavailable = Niet beschikbaar of onleesbaar

admin-retention-evidence-title = Bewijszaken

admin-retention-evidence-verify = Bewijsmateriaal verifiëren
