# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: settings. Source: ../en/settings.ftl

settings-title = Instellingen
settings-appearance = Weergave
settings-close = Instellingen sluiten

settings-theme = Thema
settings-density = Dichtheid
settings-accent = Accentkleur
settings-font = Lettertype van de interface
settings-layout = Indeling

# Density options
settings-density-compact = Compact
settings-density-cozy = Comfortabel
settings-density-relaxed = Ruim

# Interface-font options
settings-font-default = Standaard
settings-font-system = Systeem
settings-font-serif = Serif
settings-font-mono = Mono

# Layout options
settings-layout-default = Focus
settings-layout-ribbon = Command Ribbon

## Account settings surface (t16 e15) — 2FA, sessions, signatures, identities,
## notification rules, saved searches, device preferences. Shared action labels
## first, then one block per screen.

settings-cancel = Annuleren
settings-edit = Bewerken
settings-delete = Verwijderen
settings-save = Opslaan
settings-saved = Opgeslagen

# Two-factor authentication (S1)
settings-2fa-title = Tweestapsverificatie
settings-2fa-intro = Voeg een tweede factor toe, zodat bij het inloggen meer dan een wachtwoord nodig is.
settings-2fa-policy-required = Uw organisatie vereist een tweede factor voor dit account.
settings-2fa-enabled = Ingeschakeld
settings-2fa-recovery-title = Herstelcodes
settings-2fa-recovery-once = Bewaar deze nu. Ze worden één keer getoond en kunnen niet opnieuw worden opgevraagd. Elke code werkt één keer.
settings-2fa-recovery-ack = Ik heb deze codes bewaard
settings-2fa-totp-title = Authenticator-app
settings-2fa-totp-enrol = Een authenticator-app instellen
settings-2fa-totp-scan = Voeg dit geheim toe aan uw authenticator-app en voer daarna de code in die de app toont.
settings-2fa-totp-uri-link = Openen in een authenticator-app
settings-2fa-totp-code-label = Authenticatorcode
settings-2fa-totp-confirm = Bevestigen
settings-2fa-totp-disable = Authenticator verwijderen
settings-2fa-passkey-title = Passkeys
settings-2fa-passkey-remove = Verwijderen
settings-2fa-passkey-unsupported = Deze browser ondersteunt geen passkeys.
settings-2fa-passkey-label-placeholder = Naam van passkey (optioneel)
settings-2fa-passkey-add = Passkey toevoegen
settings-2fa-recovery-remaining = Nog { $count } { $count ->
        [one] herstelcode
       *[other] herstelcodes
    } over
settings-2fa-recovery-regenerate = Nieuwe herstelcodes aanmaken
settings-2fa-recovery-code-label = Herstelcode
settings-2fa-error-generic = Dat is niet gelukt. Probeer het opnieuw.
settings-2fa-error-code = Die code kon niet worden geverifieerd.
settings-2fa-error-passkey = De passkey kon niet worden geregistreerd.

# Two-factor challenge at sign-in (S1 web half)
settings-2fa-challenge-title = Tweestapsverificatie
settings-2fa-challenge-intro = Bevestig uw tweede factor om het inloggen te voltooien.
settings-2fa-challenge-failed = Verificatie mislukt. Probeer het opnieuw.
settings-2fa-challenge-use-passkey = Passkey gebruiken
settings-2fa-challenge-method = Kies een methode
settings-2fa-challenge-totp-tab = Authenticatorcode
settings-2fa-challenge-recovery-tab = Herstelcode
settings-2fa-challenge-verify = Verifiëren

# Active sessions (S11)
settings-sessions-title = Actieve sessies
settings-sessions-intro = Sessies die momenteel op dit account zijn ingelogd.
settings-sessions-last-seen = Laatst actief { $when }
settings-sessions-revoke = Uitloggen
settings-sessions-current = Deze sessie
settings-sessions-revoke-others = { $count } { $count ->
        [one] andere sessie
       *[other] andere sessies
    } uitloggen
settings-sessions-error = De sessie kon niet worden gewijzigd.

# Signatures (W12)
settings-sig-title = Handtekeningen
settings-sig-intro = Tekst die wordt toegevoegd aan berichten die u verstuurt. Eén handtekening kan de standaard zijn.
settings-sig-default = Standaard
settings-sig-new = Nieuwe handtekening
settings-sig-name-label = Naam
settings-sig-body-label = Handtekening
settings-sig-default-label = Als standaard gebruiken
settings-sig-error-name = Geef de handtekening een naam.
settings-sig-error-generic = De handtekening kon niet worden opgeslagen.

# Identities
settings-ident-title = Identiteiten
settings-ident-virtual-reply = Afleveradres gebruiken voor antwoorden
settings-ident-virtual-reply-help = Gebruik het oorspronkelijke afleveradres als er geen opgeslagen identiteit overeenkomt en het mailsysteem bevestigt dat het adres beschikbaar is.
settings-ident-intro = De naam en het adres waarmee u verzendt. Elke identiteit kan een eigen handtekening gebruiken.
settings-ident-new = Nieuwe identiteit
settings-ident-name-label = Weergavenaam
settings-ident-email-label = E-mailadres
settings-ident-replyto-label = Antwoordadres (optioneel)
settings-ident-signature-label = Standaardhandtekening
settings-ident-signature-none = Geen
settings-ident-error-fields = Voer een naam en een geldig e-mailadres in.
settings-ident-error-generic = De identiteit kon niet worden opgeslagen.

# Notification rules + quiet hours (W15)
settings-notif-title = Meldingen
settings-notif-intro = Kies over welke nieuwe berichten u een melding krijgt, en wanneer het stil moet blijven.
settings-notif-enabled-label = Meldingen tonen voor nieuwe mail
settings-notif-quiet-title = Stille uren
settings-notif-quiet-enabled-label = Meldingen dempen tijdens een ingestelde periode
settings-notif-quiet-start = Van
settings-notif-quiet-end = Tot
settings-notif-rules-title = Regels
settings-notif-rule-match-placeholder = Afzender, map of onderwerp bevat…
settings-notif-rule-action-label = Actie
settings-notif-rule-notify = Melden
settings-notif-rule-mute = Dempen
settings-notif-rule-add = Regel toevoegen
settings-notif-error = De meldingsinstellingen konden niet worden opgeslagen.

# Saved searches → search folders (W13)
settings-search-title = Opgeslagen zoekopdrachten
settings-search-intro = Toon een opgeslagen zoekopdracht als map in uw mappenlijst.
settings-search-empty = U hebt nog geen opgeslagen zoekopdrachten.
settings-search-as-folder = { $name } als map tonen
settings-search-as-folder-label = Als map tonen
settings-search-error = De opgeslagen zoekopdracht kon niet worden gewijzigd.

# Keyboard shortcuts (W14)
settings-kbd-title = Sneltoetsen
settings-kbd-intro = Kies een set sneltoetsen. Wijzigingen gelden op dit apparaat.
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail
settings-kbd-outlook = Outlook
settings-kbd-vim = Vim
settings-kbd-off = Uit (geen sneltoetsen)
settings-kbd-action-compose = Opstellen
settings-kbd-action-archive = Archiveren
settings-kbd-action-reply = Beantwoorden
settings-kbd-action-next = Volgend bericht
settings-kbd-action-previous = Vorig bericht
settings-kbd-action-search = Zoeken

# Offline cache (W16)
settings-offline-title = Offline cache
settings-offline-intro = Hoeveel mail er op dit apparaat wordt bewaard voor offline gebruik, en hoe ruimte wordt vrijgemaakt.
settings-offline-budget-label = Cachelimiet (MB)
settings-offline-retention-label = Bewaren gedurende (dagen)
settings-offline-strategy-label = Wanneer de limiet is bereikt
settings-offline-lru = Minst recent gebruikte verwijderen
settings-offline-oldest = Oudste eerst verwijderen
settings-offline-manual = Alleen als ik de cache leegmaak
settings-offline-purge = Offline cache nu leegmaken

# Interface direction (W20)
settings-dir-title = Tekstrichting van de interface
settings-dir-intro = Volg de taal, of stel een richting vast. Van rechts naar links spiegelt de indeling.
settings-dir-auto = Automatisch
settings-dir-ltr = Van links naar rechts
settings-dir-rtl = Van rechts naar links
settings-dir-preview-title = Voorbeeld
settings-dir-preview-body = Deze tekst wordt gespiegeld als de richting van rechts naar links is.
settings-mail-features = E-mailfuncties
settings-mail-feature-allowSend = Berichten verzenden toestaan
settings-mail-feature-allowSend-help = Als dit uit staat, zijn Verzenden en de sneltoets uitgeschakeld. Concepten kunnen nog steeds worden opgeslagen.
settings-mail-feature-allowReply = Beantwoorden en Allen beantwoorden toestaan
settings-mail-feature-allowReply-help = Als dit uit staat, worden de acties Beantwoorden en Allen beantwoorden en hun sneltoetsen niet aangeboden.
settings-mail-feature-allowForward = Doorsturen toestaan
settings-mail-feature-allowForward-help = Als dit uit staat, worden de acties Doorsturen en de sneltoets niet aangeboden.
settings-mail-feature-allowDownload = Berichten en bijlagen downloaden toestaan
settings-mail-feature-allowDownload-help = Als dit uit staat, worden downloads van berichten en bijlagen niet aangeboden.
settings-mail-feature-allowPrint = Afdrukken toestaan
settings-mail-feature-allowPrint-help = Als dit uit staat, wordt de actie Afdrukken niet aangeboden.
settings-mail-feature-showSpam = De map Spam tonen
settings-mail-feature-showSpam-help = Als dit uit staat, zijn de map Spam en berichten die als spam zijn gemarkeerd verborgen in de maplijst en in zoekresultaten. Er wordt niets verwijderd.
settings-mail-feature-showAuthStatus = Verificatieresultaten van de afzender tonen
settings-mail-feature-showAuthStatus-help = Toont de SPF-, DKIM- en DMARC-resultaten van een bericht in de leesweergave.
settings-mail-feature-closeOnDelete = Een bericht sluiten wanneer het wordt verwijderd
settings-mail-feature-closeOnDelete-help = Sluit het geopende bericht, tabblad of venster wanneer dat bericht wordt verwijderd of naar de prullenbak wordt verplaatst.

# -- Machine translation (2026-11): added to match en ---------------------
settings-breadcrumb = Pad in de instellingen
settings-crumb-loading = Naam laden
settings-crumb-new = Nieuw
settings-crumb-edit = Bewerken
settings-badge-color = Kleur van de ongelezen-badge
settings-badge-color-accent = Zelfde als accentkleur
settings-badge-color-accent-lighter = Lichtere accentkleur
settings-badge-color-accent-darker = Donkerdere accentkleur
settings-badge-color-option = { $color } badges
settings-appearance-theme-card = Thema en wisselen
settings-appearance-theme-card-help = Kies een thema en of het het systeem of het tijdstip van de dag volgt.
settings-appearance-colours-card = Kleuren
settings-appearance-colours-card-help = De accentkleur voor acties en selectie, en de kleur van de ongelezen-tellers.
settings-appearance-text-card = Tekst en indeling
settings-appearance-text-card-help = Hoe compact de interface is, welk lettertype wordt gebruikt en hoe mail wordt weergegeven.
settings-sig-create-variant = Variant maken
settings-sig-error-existing = Er bestaat al een handtekening met deze naam. Kies een andere naam.
settings-sig-save-failed = De handtekening kon niet worden opgeslagen. { $reason }
settings-ident-signature-new = Nieuwe berichten
settings-ident-signature-account = Accounthandtekening gebruiken
settings-ident-signature-replies = Antwoorden
settings-ident-signature-inherit = Handtekening voor nieuwe berichten gebruiken
settings-ident-signature-unavailable = Handtekening niet beschikbaar: { $name }
settings-ident-signature-help = Maak handtekeningvarianten bij Handtekeningen en wijs er hier een toe. Dezelfde variant kan voor beide worden gebruikt.
settings-ident-save-failed = De identiteit kon niet worden opgeslagen. { $reason }
settings-search-save-failed = De opgeslagen zoekopdracht kon niet worden opgeslagen. { $reason }
settings-kbd-preset-title = Sneltoetsenset
settings-editor-discard-title = Niet-opgeslagen wijzigingen negeren?
settings-editor-discard-detail = Uw wijzigingen zijn niet opgeslagen. Blijf bewerken of negeer dit concept om de editor te verlaten.
settings-editor-keep = Blijven bewerken
settings-editor-discard = Wijzigingen negeren
settings-editor-missing = Dit item bestaat niet meer. Ga terug naar de lijst en kies een ander item.
settings-editor-back = Terug naar de lijst
settings-sig-edit-title = Handtekening bewerken
settings-ident-edit-title = Identiteit bewerken
settings-sections = Instellingenonderdelen
settings-category-account = Account
settings-category-mail = Mail
settings-category-interface = Interface
settings-category-integrations = Integraties
settings-category-about = Over
settings-nav-preferences = Toetsenbord en weergave
settings-nav-rules = Mailregels
settings-nav-access = API-toegang
settings-nav-metadata = Serverinformatie
settings-folders-title = Mappen en zijbalk
settings-folders-help = Zet mappen boven de andere vast, kies een pictogram en sleep of gebruik de verplaatsknoppen om mappen binnen elke groep te ordenen. Deze keuzes worden met dit account gesynchroniseerd en verplaatsen geen berichten en hernoemen geen mappen.
settings-folders-pin = { $name } vastzetten
settings-folders-icon = Pictogram voor { $name }
settings-folders-automatic = Automatische maprol
settings-folders-drag = Sleep { $name } om te herschikken
settings-folders-up = { $name } omhoog verplaatsen
settings-folders-down = { $name } omlaag verplaatsen
settings-folders-sync-idle = Log in om de mapvoorkeuren te synchroniseren.
settings-folders-sync-loading = Accountvoorkeuren laden…
settings-folders-sync-saving = Accountvoorkeuren opslaan…
settings-folders-sync-synced = Voorkeuren gesynchroniseerd met dit account.
settings-folders-sync-error = De voorkeuren konden niet worden gesynchroniseerd. Uw wijzigingen blijven in deze sessie en worden opnieuw geprobeerd zodra de verbinding terug is.
settings-folder-icon-folder = Map
settings-folder-icon-star = Ster
settings-folder-icon-flag = Vlag
settings-folder-icon-tag = Label
settings-folder-icon-clock = Klok
settings-folder-icon-calendar = Agenda
settings-folder-icon-file = Document
settings-folder-icon-image = Afbeelding
settings-folder-icon-lock = Slot
settings-folder-icon-users = Mensen
settings-folder-icon-archive = Archief
settings-folder-icon-mail = Envelop
settings-folder-icon-attachment = Bijlage
settings-folder-icon-check = Vinkje
settings-folder-icon-alert = Waarschuwing
settings-search-new = Nieuwe zoekmap
settings-search-editor = Zoekmap
settings-search-editor-help = Berichten moeten aan alle voorwaarden voldoen. Laat een voorwaarde leeg om die te negeren. Zoekmappen tonen overeenkomende berichten zonder ze te verplaatsen of te kopiëren.
settings-search-name = Mapnaam
settings-search-name-required = Voer een naam in voor deze zoekmap.
settings-search-invalid = Deze opgeslagen zoekopdracht heeft een ongeldig filter. Ze kan niet veilig worden bewerkt.
settings-search-saved = Zoekmap “{ $name }” opgeslagen.
settings-search-field-text = Alle berichttekst doorzoeken
settings-search-field-from = Afzender bevat
settings-search-field-to = Ontvanger bevat
settings-search-field-subject = Onderwerp bevat
settings-search-field-body = Berichttekst bevat
settings-search-field-filename = Bestandsnaam van bijlage bevat
settings-search-field-inMailbox = Beperken tot mailbox-identificatie (optioneel)
settings-search-field-after = Ontvangen na (UTC-datum en -tijd)
settings-search-field-before = Ontvangen voor (UTC-datum en -tijd)
settings-search-attachment = Bijlagen
settings-search-any = Elk bericht
settings-search-with-attachments = Met bijlagen
settings-search-without-attachments = Zonder bijlagen
settings-search-unread = Alleen ongelezen berichten
settings-search-flagged = Alleen berichten met vlag
settings-sessions-search = Account, apparaat of IP zoeken
settings-sessions-account = Account
settings-sessions-device = Apparaat en client
settings-sessions-location = IP en laatst bekende land
settings-sessions-location-unavailable = Land niet beschikbaar
settings-sessions-activity = Activiteit
settings-sessions-actions = Acties
settings-sessions-revoke-device = { $device } afmelden
settings-font-inter = Inter
settings-font-manrope = Manrope
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = Roboto
settings-font-open-sans = Open Sans
settings-font-jost = Jost
settings-compose-title = Opstellen en antwoorden
settings-quote-style = Kopstijl voor antwoorden en doorsturen
settings-quote-classic = Klassiek geciteerd antwoord
settings-quote-outlook = Kop in Outlook-stijl
settings-quote-gmail = Koptekst in Gmail-stijl
settings-quote-apple-mail = Koptekst in Apple Mail-stijl
settings-quote-thunderbird = Koptekst in Thunderbird-stijl
settings-quote-help = Kies hoe het oorspronkelijke bericht wordt ingeleid in nieuwe antwoorden en doorgestuurde berichten. Bestaande concepten behouden hun tekst.
settings-external-warning = Waarschuwingen voor externe ontvangers
settings-external-off = Uit
settings-external-warn = Een waarschuwing tonen
settings-external-confirm = Bevestiging vereisen vóór het verzenden
settings-external-help = Vergelijkt Aan, Cc en Bcc met het domein van de geselecteerde identiteit en de lijst met vertrouwde domeinen. Dit beschermt verzendingen vanuit deze editor; het is geen afleverregel van de server.
settings-trusted-domains = Vertrouwde ontvangersdomeinen
settings-trusted-domains-help = Voer maximaal 100 exacte domeinen in, één per regel. Subdomeinen moeten apart worden vermeld. Het eigen domein van de verzendende identiteit is altijd vertrouwd. URL's, e-mailadressen en jokertekens worden niet geaccepteerd.
settings-trusted-domains-invalid = Voer maximaal 100 geldige domeinnamen in, zonder URL's, e-mailadressen of jokertekens.
settings-trusted-domains-save = Vertrouwde domeinen opslaan
settings-shortcuts-enabled = Toepassingssneltoetsen inschakelen
settings-shortcuts-action = Actie
settings-shortcuts-binding = Toewijzing
settings-shortcuts-edit = Sneltoets bewerken
settings-shortcuts-edit-action = Sneltoets voor { $action } bewerken
settings-shortcuts-help = Gebruik inherit voor de geselecteerde set, disabled voor geen sneltoets, of een combinatie zoals Ctrl+Shift+K. Ctrl betekent Cmd op macOS. Conflicterende toewijzingen zijn inactief. Invoervelden en dialogen behouden hun gebruikelijke toetsen; door de browser gereserveerde combinaties zijn mogelijk niet beschikbaar.
settings-shortcuts-invalid = Voer inherit, disabled of een geldige enkele toets in, met optioneel de modifiers Ctrl, Alt en Shift.
settings-shortcuts-conflict = Twee acties gebruiken dezelfde sneltoets. Wijzig een van beide toewijzingen; conflicterende sneltoetsen worden niet uitgevoerd.
settings-shortcuts-discard = De niet-opgeslagen sneltoetswijziging negeren?
settings-shortcuts-save = Sneltoets opslaan
settings-shortcuts-back = Terug naar sneltoetsen
settings-shortcuts-off = De set Uit schakelt alle sneltoetsen uit, ook aangepaste toewijzingen. Kies een andere set in Voorkeuren om deze toewijzingen te gebruiken.
settings-kbd-action-replyAll = Allen beantwoorden
settings-kbd-action-forward = Doorsturen
settings-kbd-action-refresh = Berichten vernieuwen
settings-kbd-action-settings = Instellingen openen
settings-kbd-action-trash = Naar de prullenbak verplaatsen
settings-kbd-action-markRead = Als gelezen markeren

# -- Machine translation (2026-11): added to match en ---------------------
settings-kbd-action-markUnread = Als ongelezen markeren
settings-kbd-action-spam = Als spam markeren
settings-kbd-action-zoomIn = Bericht inzoomen
settings-kbd-action-zoomOut = Bericht uitzoomen
settings-kbd-action-zoomReset = Berichtzoom herstellen
settings-kbd-action-renameFolder = Map hernoemen
settings-kbd-action-openInTab = Bericht in een eigen tabblad openen
settings-notif-device-title = Toestemming op dit apparaat
settings-notif-device-help = Uw meldingsvoorkeuren volgen uw account. De toestemming van de browser hoort bij dit apparaat; Mailwoman vraagt er alleen om wanneer u ervoor kiest die toe te staan.
settings-notif-ask-permission = Toestemming voor meldingen aanbieden op nieuwe apparaten
settings-notif-ask-permission-help = Toon een toestemmingsvraag wanneer dit apparaat meldingen nog niet heeft toegestaan of geblokkeerd. Standaard ingeschakeld; deze voorkeur wordt direct opgeslagen.
settings-notif-permission-default = Er is nog geen browsertoestemming gevraagd.
settings-notif-permission-granted = Browsermeldingen zijn toegestaan op dit apparaat.
settings-notif-permission-denied = Meldingen zijn geblokkeerd. Wijzig de toestemming van deze site in uw browserinstellingen om ze toe te staan.
settings-notif-permission-unsupported = Deze browser ondersteunt hier geen systeemmeldingen.
settings-notif-permission-request = Meldingen toestaan op dit apparaat
settings-notif-permission-error = De browser kon geen toestemming voor meldingen vragen.
settings-notif-timezone = Tijdzone voor stille uren (IANA)
settings-notif-timezone-device = De tijdzone van dit apparaat gebruiken
settings-permissions-background-title = Achtergrondmeldingen in deze browser
settings-permissions-background-help = Schakel meldingen voor nieuwe e-mail in en registreer deze browser. Mogelijk wordt om toestemming gevraagd.
settings-permissions-push-unsupported = Web Push op de achtergrond is niet beschikbaar in deze browser.
settings-permissions-push-registered = Deze browser is geregistreerd voor achtergrondmeldingen van dit account.
settings-permissions-push-unregistered = Deze browser heeft geen pushabonnement.
settings-permissions-push-register = Achtergrondmeldingen registreren
settings-permissions-push-remove = Voor dit account verwijderen
settings-permissions-push-policy = Uw beheerder staat geen pushmeldingen op de achtergrond toe.
settings-permissions-storage-title = Browseropslag
settings-permissions-storage-help = Permanente opslag beschermt de lokale gegevens van deze site tegen automatische verwijdering wanneer de browser dit toekent. Dit geldt alleen voor dit apparaat en wijzigt de bewaartermijn op de server niet. U kunt sitegegevens wissen in de browserinstellingen; niet-verzonden offline wijzigingen kunnen verloren gaan.
settings-permissions-storage-unsupported = Verzoeken om permanente opslag zijn niet beschikbaar in deze browser.
settings-permissions-storage-persistent = De browser heeft permanente opslag voor deze site toegekend.
settings-permissions-storage-evictable = De browser kan de lokale gegevens van deze site automatisch verwijderen.
settings-permissions-storage-usage = Huidige opslag van de site: { $mib } MiB.
settings-permissions-storage-request = Permanente opslag aanvragen
settings-permissions-storage-policy = Uw beheerder staat geen verzoeken om permanente opslag toe.
settings-permissions-error = De browseractie kon niet worden voltooid. Controleer de opgeslagen accountinstellingen en de browsertoestemmingen van deze site.
settings-notif-background-rules = Inhoudsregels worden beoordeeld terwijl Mailwoman open is. Systeemmeldingen op de achtergrond worden onderdrukt zolang er inhoudsregels zijn ingesteld, omdat een ondoorzichtige achtergrondwake geen berichtdetails bevat.
settings-nav-regional = Regionale instellingen
settings-time-title = Tijdzones
settings-time-help = Kies hoe berichttijden worden weergegeven en eventueel een vergelijkingstijdzone voor het plannen. Locaties worden nooit afgeleid uit e-mailadressen.
settings-time-displayZone = Weergavetijdzone
settings-time-displayZone-help = Gebruik local voor dit apparaat, of een IANA-naam zoals Europe/Lisbon.
settings-time-comparisonZone = Vergelijkingstijdzone
settings-time-comparisonZone-help = Voer een IANA-naam in zoals America/New_York, of laat dit leeg om vergelijkingen te verbergen.
settings-time-helpers = Tijdzonehulpen tonen
settings-time-save = Tijdzone opslaan
settings-time-invalid = Voer een geldige IANA-tijdzone in. Gebruik local alleen voor de weergavetijdzone, of laat de vergelijkingstijdzone leeg.
settings-time-discard = Niet-opgeslagen tijdzonewijzigingen negeren?
settings-folders-name = Map
settings-folders-actions = Acties
settings-folders-edit = Weergave van { $name } bewerken
settings-folders-icon-help = Kies een van vijftig thematische pictogrammen, of laat de automatische keuze op basis van het doel van de map staan. Dit volgt uw account en hernoemt de mailbox niet.
settings-folders-save = Mapweergave opslaan
settings-folders-back = Terug naar mappen
settings-folders-discard = Niet-opgeslagen wijzigingen aan de mapweergave negeren?
settings-folder-labels = Maplabels
settings-folder-labels-help = Orden deze map met maximaal 32 accountlabels. Dit labelt of verplaatst de berichten erin niet. Beheer labelnamen en -kleuren bij Labels.
settings-folders-leave-pending = Deze wijzigingen staan nog in de wachtrij voor synchronisatie. Deze editor verlaten?
settings-folders-retry = Opnieuw proberen op te slaan
settings-folder-role-title = Speciale mappen
settings-folder-role-help = Kies de echte map die voor elke mailrol wordt gebruikt. Automatisch gebruikt serverdetectie. Beheerderstandaard gebruiken verwijdert uw overschrijving. Conflicterende of ontbrekende bestemmingen schakelen die rol uit in plaats van een andere map te kiezen.
settings-folder-role-auto = Automatische detectie
settings-folder-role-inherit = Beheerderstandaard gebruiken
settings-folder-role-path = Ingesteld pad: { $path }
settings-folder-role-missing = De ingestelde map is niet beschikbaar
settings-folder-role-conflict = Deze bestemming ontbreekt of botst met een andere rol. Die rol is niet beschikbaar totdat de toewijzing is hersteld.
settings-folder-role-refresh-error = Opgeslagen, maar de maplijst kon niet worden vernieuwd. Vernieuw de mappen voordat u de nieuwe toewijzing gebruikt.
settings-folder-role-unsupported = Deze overschrijvingen vereisen eigen mailmappen. Upstream JMAP-accounts behouden de maprollen van hun server.
settings-folder-role-inbox = Inbox
settings-folder-role-drafts = Concepten
settings-folder-role-sent = Verzonden mail
settings-folder-role-trash = Prullenbak
settings-folder-role-junk = Ongewenste mail en spam
settings-folder-role-archive = Archief
settings-sessions-select = Selecteren
settings-sessions-select-device = Sessie voor { $device } selecteren
settings-sessions-select-visible = Alle andere zichtbare sessies selecteren
settings-sessions-current-protected = Deze sessie blijft ingelogd en kan hier niet worden geselecteerd. Gebruik Uitloggen om haar te beëindigen.
settings-sessions-selected-title = Geselecteerde sessies afmelden ({ $count })
settings-sessions-selected-confirm = Beëindigt alleen de geselecteerde andere sessies. Deze sessie blijft ingelogd. Mislukte of overgeslagen verzoeken worden gemeld, zonder automatische nieuwe pogingen.
settings-sessions-selected-action = Geselecteerde sessies afmelden
settings-sessions-cancel = Annuleren
settings-sessions-selected-result = Afgemeld: { $revoked }. Al beëindigd: { $unchanged }. Kon niet worden bevestigd: { $failed }. Niet geprobeerd: { $skipped }.
settings-sessions-refresh-failed = De sessielijst kon niet worden vernieuwd. Laad haar opnieuw voordat u meer sessies selecteert.
settings-sig-format = Handtekeningindeling
settings-sig-format-plain = Platte tekst
settings-sig-format-html = Opgemaakte tekst (HTML)
settings-sig-html-help = HTML is beperkt tot 2 MiB en wordt gezuiverd vóór het opslaan en verzenden. Externe afbeeldingen en actieve inhoud worden verwijderd.
settings-sig-html-source = HTML-broncode bewerken
settings-sig-editor-loading = Handtekeningeditor laden…
settings-sig-rich-body = Opgemaakte handtekening
settings-sig-plain-alternative = Alternatief in platte tekst
settings-sig-plain-help = Berichten in platte tekst gebruiken deze tekst. Bewerkingen in opgemaakte tekst werken hem bij totdat u hem aanpast; bewerkingen van de HTML-broncode laten uw alternatief ongemoeid.
settings-sig-account-changed = Het account waarmee u bent ingelogd is gewijzigd. Open deze handtekening opnieuw in het juiste account.
settings-sig-image-type = { $name } is geen PNG-, JPEG-, GIF- of WebP-afbeelding.
settings-sig-image-size = { $name } past niet: de HTML van een handtekening, afbeeldingen inbegrepen, is beperkt tot 2 MiB.
settings-sig-too-large = Deze handtekening is meer dan 2 MiB aan HTML. Verwijder een afbeelding of een deel van de opmaak.
settings-sig-images-help = Afbeeldingen worden in de handtekening opgeslagen en als inlineafbeeldingen met elk bericht meegestuurd.
settings-folder-icon-inbox = Inbox
settings-folder-icon-sent = Verzonden
settings-folder-icon-edit = Bewerken
settings-folder-icon-delete = Verwijderen
settings-folder-icon-spam = Spam
settings-folder-icon-search = Zoeken
settings-folder-icon-pin = Speld
settings-folder-icon-link = Link
settings-folder-icon-shield = Schild
settings-folder-icon-unlock = Open slot
settings-folder-icon-fileAudio = Audio
settings-folder-icon-fileVideo = Video
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = Code
settings-folder-icon-print = Afdrukken
settings-folder-icon-download = Download
settings-folder-icon-preferences = Voorkeuren
settings-folder-icon-dashboard = Dashboard
settings-folder-icon-analytics = Analyses
settings-folder-icon-nextcloud = Cloudbestanden
settings-folder-icon-domains = Domeinen
settings-folder-icon-twofactor = Authenticatie
settings-folder-icon-assistant = Assistent
settings-folder-icon-integrations = Integraties
settings-folder-icon-logs = Logboeken
settings-folder-icon-home = Start
settings-folder-icon-briefcase = Aktetas
settings-folder-icon-heart = Hart
settings-folder-icon-shopping = Winkelen
settings-folder-icon-education = Onderwijs
settings-folder-icon-travel = Reizen
settings-folder-icon-coffee = Koffie
settings-folder-icon-gift = Cadeau
settings-folder-icon-bank = Bank
settings-folder-icon-book = Boek
settings-nav-keyboard-display = Toetsenbord en weergave
settings-2fa-passkey-policy-disabled = Uw beheerder heeft inloggen en registreren met passkeys voor dit account uitgeschakeld. Bestaande inloggegevens blijven vermeld, zodat u ze kunt beheren of verwijderen.
settings-mail-interactions = Berichten selecteren en verplaatsen
settings-mail-modifier-selection = Berichten selecteren met modifiertoetsen
settings-mail-modifier-selection-help = Ctrl of Command schakelt afzonderlijke berichten om. Shift selecteert een bereik en Shift met de pijltoetsen breidt het uit. De zichtbare selectieknop blijft beschikbaar wanneer dit uit staat.
settings-mail-drag-folder = Berichten naar mappen slepen
settings-mail-drag-folder-help = Sleep een geselecteerd bericht om de selectie te verplaatsen, of een niet-geselecteerd bericht om alleen dat bericht te verplaatsen. Alleen mappen in dit account worden geaccepteerd. Gebruikers van touch of toetsenbord kunnen de selectiewerkbalk gebruiken.
settings-search-sections = Instellingen doorzoeken
settings-search-results = Zoekresultaten
settings-search-no-results = Geen overeenkomende instellingen.
settings-search-result-count = { $count ->
    [one] { $count } resultaat
   *[other] { $count } resultaten
    }
settings-search-back = Terug naar instellingen
settings-time-local = Lokale tijdzone van het apparaat
settings-time-none = Geen vergelijkingstijdzone
settings-folder-counts = Maptellers
settings-folder-counts-none = Tellers verbergen
settings-folder-counts-unread = Ongelezen berichten
settings-folder-counts-total = Totaal aantal berichten
settings-folder-counts-both = Ongelezen en totaal aantal berichten
settings-folder-counts-unreadIfAny = Ongelezen berichten, alleen als die er zijn
settings-folder-count-scope = Mappen met tellers
settings-folder-count-scope-all = Alle mappen
settings-folder-count-scope-main = Alleen hoofdmappen
settings-folder-count-scope-help = Hoofdmappen zijn Inbox, Concepten, Verzonden, Archief, Ongewenste mail, Prullenbak, Postvak UIT en andere mappen voor speciaal gebruik. Aangepaste mappen en hun submappen tonen geen teller.
settings-account-unread-badge = Aantal ongelezen berichten naast de mailboxnaam tonen
settings-folder-counts-compact = Kleinere badges buiten de Inbox
settings-focused-inbox = Gerichte inbox
settings-focused-inbox-help = Splits de Inbox in de tabbladen Gericht en Overig boven de lijst. Berichten van nieuwsbrieven en geautomatiseerde afzenders gaan naar Overig. Andere mappen en zoekresultaten tonen alle berichten.
settings-focused-senders-title = Afzenders voor Gericht beheren
settings-focused-senders-help = Afzenders die u altijd naar Gericht of Overig wilde laten verplaatsen. Verwijder er een om de automatische sortering weer te laten beslissen.
settings-focused-senders-empty = Nog geen afzenders. Gebruik Altijd naar Gericht verplaatsen of Altijd naar Overig verplaatsen bij een bericht.

# -- Machine translation (2026-11): added to match en ---------------------
settings-focused-senders-to-focused = Altijd Gericht
settings-focused-senders-to-other = Altijd Overig
settings-focused-senders-remove = Verwijderen
settings-focused-senders-remove-label = { $sender } verwijderen
settings-focused-senders-remove-failed = De afzender kon niet worden verwijderd. Probeer het opnieuw.
settings-folder-counts-reset = Maptellers overnemen
settings-folder-counts-reset-size = Badgegrootte overnemen
settings-mail-resume-tabs = Mijn geopende tabbladen hervatten
settings-mail-resume-tabs-help = Herstelt de tabbladverwijzingen van het account nadat Mailwoman opnieuw is geopend. Berichtteksten en URL's van bijlagen worden niet opgeslagen in het werkruimtebestand.
settings-row-actions-mode = Snelle acties in de berichtenlijst
settings-row-actions-mode-open = Altijd geopend
settings-row-actions-mode-hover = Tonen bij aanwijzen
settings-row-actions-mode-click = Tonen bij klikken
settings-row-actions-mode-off = Uit
settings-row-actions-mode-help = Hoe de snelle acties op elke berichtrij verschijnen. Bij aanwijzen ziet u drie knoppen en een knop Meer; bij klikken ziet u één knop die ze opent; op touchscreens werkt aanwijzen als klikken. Uit verwijdert ze uit de rijen (het contextmenu en de werkbalk hebben nog steeds alle acties).
settings-mail-feature-showGoToTop = Een knop Naar boven tonen in de berichtenlijst
settings-mail-feature-showGoToTop-help = Voegt een knop toe die de berichtenlijst terug naar het eerste bericht scrolt. Standaard uit.
settings-mail-feature-showCreateFolderButton = Een knop Map maken tonen naast Opstellen
settings-mail-feature-showCreateFolderButton-help = Voegt in de zijbalk een knop met alleen een pictogram toe waarmee een map wordt gemaakt. Standaard uit.
settings-mail-feature-showRibbonCompose = Opstellen weergeven op het lint
settings-mail-feature-showRibbonCompose-help = Voegt de knop Opstellen toe aan het tabblad Start van het lint.
settings-draft-save = Accountconcepten
settings-draft-save-help = Sla op in de map Concepten van uw account om ze op een ander apparaat te openen. Opslaan gebeurt stil; alleen fouten tonen een melding. Niet-ondersteunde accounts en beschermde ontsleutelde inhoud worden nooit stilzwijgend geüpload.
settings-draft-save-mode = Automatisch opslaan
settings-draft-save-empty = Lege concepten opslaan
settings-draft-save-empty-help = Bewaar automatisch lege concepten en concepten met alleen een handtekening.
settings-draft-realtime = Na een pauze in het typen
settings-draft-periodic = Met regelmatige tussenpozen
settings-draft-manual = Alleen wanneer ik Opslaan kies
settings-draft-debounce = Typpauze (milliseconden)
settings-draft-interval = Opslaginterval (seconden)
settings-permissions-push-other-registration = Dit browserabonnement hoort bij een andere accountgroep. Stel de meldingsmachtiging opnieuw in via de site-instellingen van de browser en registreer opnieuw.
settings-show-from = Van tonen bij het opstellen
settings-show-from-help = Begin met het veld Van zichtbaar. U kunt het ook voor één bericht tonen via het lint. Alleen geautoriseerde verzendadressen worden geaccepteerd.
settings-sessions-table = Tabel met actieve sessies
settings-folders-table = Maplijst
settings-kbd-reference = Toewijzingen van de set bekijken
settings-kbd-reference-help = Alleen de referentie van de set. Aangepaste toewijzingen en het beheerdersbeleid kunnen de actieve sneltoetsen wijzigen.
settings-sessions-client-details = Clientgegevens
settings-2fa-passkey-rules = Uw organisatie accepteert alleen passkeys die:
settings-2fa-passkey-rule-platform = op dit apparaat zijn opgeslagen (Windows Hello, Touch ID, schermvergrendeling van Android)
settings-2fa-passkey-rule-cross-platform = op een beveiligingssleutel of een telefoon staan
settings-2fa-passkey-rule-user-verification = uw pincode, vingerafdruk of gezicht controleren
settings-2fa-passkey-rule-resident-key = op de authenticator zijn opgeslagen (vindbaar)
settings-2fa-passkey-gap-allowed = Toegevoegd vóór het huidige beleid en voldoet er niet aan. Werkt nog steeds; voeg een nieuwe passkey toe en verwijder deze.
settings-2fa-passkey-gap-refused = Voldoet niet aan het huidige beleid en wordt niet meer geaccepteerd om in te loggen. Voeg een nieuwe passkey toe en verwijder deze.
settings-2fa-passkey-browser-refused-policy = Uw browser vond geen authenticator die voldoet aan het passkeybeleid van uw organisatie, of het verzoek is geannuleerd.
settings-2fa-policy-user-verification = Uw organisatie vereist een passkey die uw pincode, vingerafdruk of gezicht controleert. Deze authenticator heeft u niet geverifieerd.
settings-2fa-policy-platform = Uw organisatie accepteert alleen passkeys die op dit apparaat zijn opgeslagen (zoals Windows Hello, Touch ID of schermvergrendeling van Android). Beveiligingssleutels en telefoons worden niet geaccepteerd.
settings-2fa-policy-cross-platform = Uw organisatie accepteert alleen beveiligingssleutels of passkeys op een telefoon. Passkeys die op dit apparaat zijn opgeslagen, worden niet geaccepteerd.
settings-2fa-policy-attachment-unknown = Uw browser heeft niet aangegeven wat voor soort authenticator dit is, dus die kan niet worden getoetst aan het passkeybeleid van uw organisatie. Probeer een andere browser.
settings-2fa-policy-resident-key = Uw organisatie vereist een passkey die op de authenticator is opgeslagen. Deze authenticator heeft er geen opgeslagen.
settings-2fa-policy-legacy = Deze passkey is toegevoegd vóór het huidige passkeybeleid van uw organisatie en voldoet er niet meer aan. Log in met een andere factor of een herstelcode en voeg daarna een nieuwe passkey toe.
settings-2fa-policy-last-factor-blocked = Uw organisatie staat niet toe dat u uw laatste tweede factor verwijdert. Voeg eerst een andere inlogmethode toe.
settings-2fa-policy-last-factor-required = Uw organisatie vereist tweefactorauthenticatie. Voeg een andere inlogmethode toe voordat u deze verwijdert.
settings-2fa-last-factor-hint = Voeg eerst een andere inlogmethode toe.
settings-2fa-last-factor-tooltip = Voeg eerst een andere inlogmethode toe. Uw organisatie vereist ten minste één passkey of authenticator-app op uw account.
settings-2fa-challenge-passkey-not-used = De passkey is niet gebruikt: het verzoek is geannuleerd of verlopen, of deze authenticator kan niet doen wat uw organisatie vereist (zoals een controle van pincode, vingerafdruk of gezicht). Probeer het opnieuw of gebruik een andere methode.
settings-folders-hidden-help = Verborgen mappen en hun submappen blijven buiten de zijbalk. Ze worden niet verwijderd en de toegang wordt niet beperkt. Toon hier een submap om ook de verborgen bovenliggende mappen te tonen. De Inbox blijft altijd beschikbaar.
settings-folders-collapse-user = Gebruikersmappen in de zijbalk samenvouwen
settings-folders-collapse-user-help = Mappen die u hebt gemaakt blijven samengevouwen onder de kop ‘Gebruikersmappen’ totdat u die opent.
settings-folders-show = { $name } in de zijbalk tonen
settings-folders-hide = { $name } in de zijbalk verbergen
settings-folders-show-short = Tonen
settings-folders-hide-short = Verbergen
settings-folders-search = Mappen zoeken
settings-folders-select = Map selecteren: { $name }
settings-folders-selected = Geselecteerde mappen: { $count }
settings-folders-select-visible = Zichtbare selecteren
settings-folders-select-all = Alle mappen selecteren
settings-folders-clear = Selectie wissen
settings-folders-pin-selected = Geselecteerde vastzetten
settings-folders-unpin-selected = Geselecteerde losmaken
settings-folders-show-selected = Geselecteerde tonen
settings-folders-hide-selected = Geselecteerde verbergen
settings-folders-visible = Getoond
settings-folders-hidden = Verborgen
settings-folders-pinned = Vastgezet
settings-folders-location = Locatie
settings-folders-counts = { $unread } ongelezen / { $total } totaal
settings-folders-more = Meer acties voor { $name }
settings-folders-empty = Geen mappen komen overeen met uw zoekopdracht.
settings-folders-root = Hoogste niveau
settings-folders-order-help = Sleep mappen om ze in de zijbalk te herschikken. Vastgezette mappen blijven bij elkaar.
cache-title = Mailcache en vooraf laden
cache-help = Bewaar recent bezochte mappen en berichten in het geheugen van dit tabblad. Gecachte inhoud wordt op de achtergrond vernieuwd. Het tabblad sluiten of uitloggen wist de cache. Vooraf laden markeert mail nooit als gelezen en laadt geen externe afbeeldingen.
cache-enabled = Sessiecache inschakelen
cache-mailboxes = Berichtenlijsten van mappen cachen
cache-messages = Geopende berichten cachen
cache-freshSeconds = Versheidsinterval (seconden)
cache-maxAgeSeconds = Maximale leeftijd in de cache (seconden)
cache-maxEntries = Maximaal aantal items in de cache
cache-maxBytes = Geheugenbudget (bytes)
cache-prefetchEnabled = Speculatief vooraf laden inschakelen
cache-hoverEnabled = Vooraf laden bij het aanwijzen van een map
cache-focusEnabled = Vooraf laden wanneer een map toetsenbordfocus krijgt
cache-dwellMs = Vertraging voor aanwijzer en focus (milliseconden)
cache-idleEnabled = Mappen vooraf laden bij inactiviteit
cache-idleDelayMs = Vertraging bij inactiviteit (milliseconden)
cache-maxConcurrency = Maximaal aantal gelijktijdige voorlaadacties
cache-maxQueued = Maximaal aantal voorlaadacties in de wachtrij
cache-preloadMessages = Speculatieve berichtteksten toestaan
cache-excludedFolders = Mappen die zijn uitgesloten van vooraf laden
cache-exclusions-help = Eén regel per regel: role:trash, role:junk, role:inbox, role:drafts, role:sent, role:archive, of id: gevolgd door een exact map-ID.
cache-refreshOnOpen = Gecachte inhoud vernieuwen bij het openen
cache-clear = Gecachte mail nu wissen
settings-compose-window = Nieuwe berichten openen in
settings-compose-window-tab = Een werkruimtetabblad
settings-compose-window-new = Een nieuw venster
settings-compose-window-help = Als uw browser een nieuw venster blokkeert, wordt de editor geopend in een werkruimtetabblad.
settings-compose-read-receipt = Altijd leesbevestigingen aanvragen
settings-compose-delivery-receipt = Altijd afleverbevestigingen aanvragen
settings-compose-reply-copy = Een kopie van antwoorden in de oorspronkelijke map opslaan
settings-compose-receipts-help = Bevestigingen zijn verzoeken. De ontvanger of diens mailserver kan ze weigeren of negeren.
settings-compose-forward = Standaardindeling voor doorsturen
settings-compose-forward-inline = Berichttekst in het bericht
settings-compose-forward-attachment = Oorspronkelijk bericht als .eml-bijlage
settings-compose-saving = Opstelvoorkeur opslaan…
settings-compose-saved = Opstelvoorkeur opgeslagen
settings-ident-organization = Organisatie
settings-ident-auto-bcc = Automatisch Bcc
settings-ident-auto-bcc-help = Voeg maximaal 20 adressen toe aan Bcc bij het verzenden vanuit deze identiteit. Scheid adressen met komma's.
settings-ident-pgp-key = OpenPGP-sleutel
settings-ident-pgp-none = De standaardsleutel gebruiken
settings-ident-pgp-unavailable = Opgeslagen sleutel niet beschikbaar — kies een andere sleutel
settings-ident-pgp-help = Kies een van uw bestaande OpenPGP-ondertekeningssleutels. Het privésleutelmateriaal blijft in uw sleutelkluis.
settings-ident-error-optional = Controleer de adressen voor Antwoorden naar en automatisch Bcc, de organisatie en de geselecteerde sleutel.
settings-compose-open-tracking = Het openen van berichten standaard registreren
settings-compose-open-tracking-help = Voegt een trackingafbeelding toe aan in aanmerking komende opgemaakte berichten. Openen hangt ervan af of de ontvanger afbeeldingen laadt en bewijst niet dat het bericht is gelezen. Uw beheerder kan tracking uitschakelen of deze standaard vergrendelen.
settings-compose-open-tracking-inherit = Overgenomen trackingstandaard gebruiken
settings-reply-images = Afbeeldingen in antwoorden en doorgestuurde berichten
settings-reply-images-ask = Elke keer vragen
settings-reply-images-allow = Altijd opnemen
settings-reply-images-trusted = Opnemen voor vertrouwde afzenderdomeinen, anders vragen
settings-reply-images-deny = Nooit opnemen
settings-reply-images-help = Kies of een antwoord of doorgestuurd bericht de afbeeldingen van het oorspronkelijke bericht meeneemt. Opgenomen afbeeldingen worden als bijlagen in het concept gekopieerd.
settings-reply-image-domains = Vertrouwde afzenderdomeinen voor afbeeldingen
settings-reply-image-domains-help = Voer maximaal 200 exacte afzenderdomeinen in, één per regel. Wordt gebruikt wanneer de keuze hierboven vertrouwde domeinen is.
settings-reply-image-domains-save = Vertrouwde afbeeldingsdomeinen opslaan
settings-ident-group-basics = Basis
settings-ident-group-replies = Afhandeling van antwoorden
settings-ident-group-signature = Handtekening
settings-ident-group-sending = Verzendopties
settings-ident-name-required = Voer een weergavenaam in.
settings-ident-email-invalid = Voer een geldig e-mailadres in, zoals naam@voorbeeld.nl.
settings-ident-email-duplicate = U hebt al een identiteit met dit adres.
settings-ident-replyto-invalid = Voer een geldig e-mailadres in of laat dit leeg.
settings-ident-replyto-help = Antwoorden op berichten die vanuit deze identiteit zijn verzonden, gaan naar dit adres in plaats van naar het adres van de afzender.
settings-ident-bcc-invalid = Controleer de Bcc-lijst: gebruik geldige adressen gescheiden door komma's, maximaal 20.
settings-ident-delete-title = De identiteit { $email } verwijderen?
settings-ident-delete-body = U kunt dan niet meer vanuit deze identiteit verzenden. Concepten en verzonden berichten blijven ongewijzigd.
settings-ident-empty = U hebt nog geen identiteiten. Voeg er een toe om bij het schrijven de naam, het adres en de handtekening te kiezen.
settings-sig-delete-title = De handtekening { $name } verwijderen?
settings-sig-delete-body = Identiteiten die haar gebruiken, vallen terug op de accounthandtekening. Reeds verzonden berichten blijven ongewijzigd.
settings-sig-deleted = Handtekening verwijderd.
settings-reply-from = Antwoorden vanaf
settings-reply-from-match = Het adres waarnaar het bericht is verzonden
settings-reply-from-default = Altijd mijn standaardidentiteit
settings-reply-from-ask = Mij vragen wanneer meerdere identiteiten overeenkomen
settings-reply-from-keep = De al geselecteerde identiteit behouden
settings-reply-from-help = Kies bij het beantwoorden of doorsturen welke identiteit wordt gebruikt. Als geen enkele identiteit overeenkomt met het adres waarnaar het bericht is verzonden, wordt uw standaardidentiteit gebruikt. Plusadressen zoals naam+tag@voorbeeld.nl komen overeen met naam@voorbeeld.nl.
settings-ident-default-badge = Standaard
settings-ident-make-default = Standaard maken
settings-ident-default-set = { $email } is nu uw standaardidentiteit.
settings-ident-create-variant = Variant maken

# -- Machine translation (2026-11): added to match en ---------------------
settings-ident-variant-count = { $count } { $count ->
        [one] variant
       *[other] varianten
}
settings-ident-inherits = Gebruikt { $base } voor: { $fields }
settings-ident-field-replyTo = antwoordadres
settings-ident-field-autoBcc = automatische Bcc
settings-ident-field-organization = organisatie
settings-ident-field-pgpKeyId = OpenPGP-sleutel
settings-ident-field-signatureName = handtekening
settings-ident-delete-default-body = Dit is uw standaardidentiteit. Uw oudste overgebleven identiteit wordt de standaard. U kunt dan niet meer vanuit deze identiteit verzenden. Concepten en verzonden berichten blijven ongewijzigd.
settings-ident-variants-choice-title = { $email } verwijderen?
settings-ident-variants-choice-body = Deze identiteit heeft { $count } { $count ->
        [one] variant
       *[other] varianten
}. Verwijder { $count ->
        [one] die
       *[other] die
} ook, of bewaar { $count ->
        [one] die
       *[other] die
} als afzonderlijke identiteiten. Een bewaarde variant kopieert de instellingen die zij van deze identiteit had overgenomen.
settings-ident-delete-with-variants = Identiteit en varianten verwijderen
settings-ident-delete-keep-variants = Identiteit verwijderen, varianten bewaren
settings-ident-new-variant = Nieuwe variant
settings-ident-edit-variant-title = Variant bewerken
settings-ident-variant-intro = Een variant van { $base }. Laat een veld leeg om de waarde van die identiteit te gebruiken.
settings-ident-label-label = Variantlabel
settings-ident-label-required = Voer een label in voor deze variant, zoals Nieuwsbrieven.
settings-ident-inherit-hint = Leeg: gebruikt { $value } van de basisidentiteit.
settings-ident-inherit-none = niets
settings-check-policy-allow = Verzenden zonder te vragen
settings-check-policy-warn = Elke keer vragen
settings-check-policy-warn-remember = Vragen, en mij laten stoppen met vragen
settings-check-policy-deny = Verzenden blokkeren
settings-check-invalid = Ongeldige ontvangersadressen
settings-check-attachment = Bijlage genoemd maar ontbreekt
settings-check-subject = Leeg onderwerp
settings-check-help = Wat te doen wanneer de controle een probleem vindt. Vragen biedt altijd Toch verzenden aan; alleen Verzenden blokkeren houdt een bericht tegen.
settings-external-warn-remember = Vragen, en mij laten stoppen met vragen
settings-external-deny = Verzenden blokkeren
settings-auto-chip = Een ontvanger voltooien wanneer ik een spatie, komma of puntkomma typ
settings-auto-chip-help = Een geldig adres wordt een voltooide ontvanger en het scheidingsteken wordt automatisch toegevoegd.
settings-recipient-separator = Scheidingsteken voor ontvangers
settings-recipient-separator-comma = Komma
settings-recipient-separator-semicolon = Puntkomma
settings-header-collapse = Berichtkop (Aan, Cc, Onderwerp)
settings-header-collapse-expanded = Altijd tonen
settings-header-collapse-collapsed = Samenvouwen tot een samenvattende regel
settings-header-collapse-auto = Samenvouwen terwijl ik de berichttekst schrijf
settings-header-collapse-help = Samengevouwen toont de kop één regel zoals Aan: Ana +2 en wordt geopend wanneer u erop klikt of een veld aandacht nodig heeft.
settings-retention-title = Bewaartermijn
settings-folder-icon-camera = Camera
settings-folder-icon-music = Muziek
settings-folder-icon-film = Film
settings-folder-icon-lightbulb = Idee
settings-folder-icon-rocket = Raket
settings-folder-icon-trophy = Trofee
settings-folder-icon-leaf = Blad
settings-folder-icon-globe = Wereldbol
settings-folder-icon-cloud = Wolk
settings-folder-icon-bookmark = Bladwijzer
settings-folder-icon-wallet = Portemonnee
settings-folder-icon-medical = Medisch
settings-folder-icon-bell = Bel
settings-folder-icon-key = Sleutel
settings-folder-icon-receipt = Bon
settings-folder-icon-cart = Winkelwagen
settings-folder-icon-package = Pakket
settings-folder-icon-wrench = Gereedschap
settings-folder-icon-chart = Grafiek
settings-folder-icon-team = Team
settings-folder-icon-store = Winkel
settings-folder-icon-office = Kantoor

# -- Machine translation (2026-11): added to match en ---------------------
settings-folder-icon-laptop = Laptop
settings-folder-icon-crown = Kroon
settings-folder-icon-family = Familie
settings-folder-icon-group-general = Algemeen
settings-folder-icon-group-mail = Mail
settings-folder-icon-group-work = Werk en bedrijven
settings-folder-icon-group-finance = Financiën en bankzaken
settings-folder-icon-group-travel = Reizen en thuis
settings-folder-icon-group-personal = Persoonlijk en plezier
settings-folder-icon-group-tech = Techniek en gereedschap
settings-folder-icon-search-label = Pictogrammen zoeken
settings-folder-icon-no-match = Geen pictogrammen gevonden

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
settings-badge-auth = Authenticatie (DMARC)

settings-badge-auth-help = Het DMARC resultaat; het opent de volledige beveiligingsdetails.

settings-badge-density = Badge-grootte

settings-badge-density-comfortable = Comfortabel

settings-badge-density-compact = Compact

settings-badge-density-help = Compacte of comfortabele hoogte en afstand voor elke badge.

settings-badge-folder = Map

settings-badge-folder-help = Waar het bericht wordt opgeslagen. Alleen als het opmerkelijk is, wordt het weergegeven voor Junk en Trash.

settings-badge-labels = Badge-etiketten

settings-badge-labels-help = Pictogram met tekst, of het pictogram alleen (de volledige tekst blijft in de tooltip en voor schermlezers).

settings-badge-labels-icon = Alleen icoon

settings-badge-labels-text = Icoon en tekst

settings-badge-list = Mailinglijst

settings-badge-list-help = De mailinglijst waar het bericht vandaan kwam; het opent de abonnementsgegevens en acties. Alleen wanneer opmerkelijk wordt weergegeven wanneer er e-mail blijft aankomen nadat u zich heeft afgemeld.

settings-badge-mode-always = Altijd

settings-badge-mode-never = Nooit

settings-badge-mode-notable = Alleen als het opmerkelijk is

settings-badge-sanitized = Gezuiverd HTML

settings-badge-sanitized-help = Wat het HTML-ontsmettingsmiddel met de boodschap deed. Alleen wanneer opmerkelijk wordt aangegeven wanneer er iets is geblokkeerd.

settings-badge-spam = Spamscore

settings-badge-spam-help = De score die de ontvangende server in de berichtkoppen heeft geschreven.

settings-folders-hide-empty = Verberg lege mappen in de zijbalk

settings-folders-hide-empty-help = Mappen verschijnen opnieuw wanneer ze berichten bevatten. Inbox, zoekmappen, mappen met onbekende aantallen en bovenliggende mappen van zichtbare mappen blijven zichtbaar. Overschrijf individuele mappen onder Eigenschappen, Weergave; elke map blijft in deze lijst staan.

settings-folders-list-card = Mappenlijst en volgorde

settings-header-auto-collapse = Vouw de koptekst na het schrijven (seconden)

settings-header-auto-collapse-help = Wanneer de hoofdtekst zoveel seconden focus heeft gehad en de koptekst een ontvanger en een onderwerp bevat, vouwt deze naar de samenvattingsregel. 0 schakelt dit uit.

settings-message-badges = Berichtbadges

settings-message-badges-help = Kies welke badges in de koptekst van een geopend bericht verschijnen. Prioriteitsmarkeringen worden ingesteld onder Mappen en zijbalk. U kunt ook met de rechtermuisknop op een badge klikken om deze te verbergen.

settings-reply-from-headers = Headers die de identiteit kiezen

settings-reply-from-headers-help = Eén headernaam per regel, geprobeerd in deze volgorde: afgeleverd-aan, X-origineel-aan, envelop-aan, X-doorgestuurd-naar, opnieuw verzonden-aan, aan, cc. Een weggelaten header wordt niet gelezen.

settings-reply-from-headers-invalid = Gebruik alleen deze namen, één per regel: Bezorgd aan, X-Origineel-aan, Envelop-aan, X-doorgestuurd naar, Opnieuw verzonden naar, Aan, Cc.

settings-reply-from-headers-save = Kopvolgorde opslaan

settings-sessions-linked-created = Koppeling gemaakt

settings-sessions-linked-details = Linkdetails

settings-sessions-linked-kind = Linktype

settings-sessions-linked-kind-linked = Gekoppelde mailbox

settings-sessions-linked-last-used = Laatst gebruikt

settings-sessions-linked-line = Toegang tot gekoppelde mailbox · vanaf { $origin }

settings-sessions-linked-line-hidden = Gekoppelde mailboxtoegang

settings-sessions-linked-origin = Komt uit

settings-sessions-linked-removed = Onbekend (account verwijderd)

settings-sessions-linked-revoke = Linktoegang intrekken

settings-sessions-linked-revoke-label = Linktoegang intrekken voor { $mailbox }

settings-sessions-linked-target = Brievenbus geopend

settings-sessions-origin-full = Volledig adres

settings-sessions-origin-help = Bepaalt hoe deze tabel het account noemt waar een gekoppelde mailboxsessie vandaan komt. Alleen jij ziet het, in je eigen sessies.

settings-sessions-origin-hidden = Verborgen

settings-sessions-origin-masked-local-part = Adres met het eerste deel gemaskeerd

settings-sessions-origin-setting = Laat zien waar gekoppelde mailboxtoegang vandaan komt

settings-shortcuts-search = Zoek snelkoppelingen

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
cache-help-durable = Houd recent bezochte mappen en berichten gereed om te openen. Kopieën blijven standaard in het geheugen van dit tabblad. Schakel opslag voor onbepaalde tijd in om versleutelde kopieën te bewaren tijdens herlaadbeurten. Als u vooraf laadt, wordt e-mail nooit als gelezen gemarkeerd en worden externe afbeeldingen niet geladen.

cache-keepIndefinitely = Bewaar e-mail in de cache voor onbepaalde tijd

cache-keepIndefinitely-help = Standaard uitgeschakeld. Bewaar gecodeerde kopieën in deze browser tijdens herlaadbeurten zonder dat de leeftijd verstrijkt. Online berichten worden nog steeds vernieuwd. De invoer- en bytelimieten zijn nog steeds van toepassing. Als u dit uitschakelt of in de cache opgeslagen e-mail wist, worden opgeslagen kopieën verwijderd. Het wissen van browsergegevens kan ze ook verwijderen. Bijlagen worden niet gedownload voor offline gebruik.

settings-notif-view-enabled = Meldingenweergave inschakelen
settings-notif-view-sidebar = Meldingen in de zijbalk tonen
settings-notif-view-help = Beheert het meldingencentrum. Beveiligingsmeldingen, e-mailmeldingen en browsermeldingen behouden hun eigen instellingen.

settings-badge-importance = Urgentie
settings-badge-importance-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-follow-up = Opvolgen
settings-badge-follow-up-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-snooze = Snoozen
settings-badge-snooze-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-receipts = Leesbevestigingen
settings-badge-receipts-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-delivery = Bezorgstatus
settings-badge-delivery-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-dates = Berichtdatums
settings-badge-dates-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-sensitivity = Vertrouwelijkheid
settings-badge-sensitivity-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-reply-by = Antwoordtermijn
settings-badge-reply-by-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-expires = Vervaldatum
settings-badge-expires-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.
settings-badge-supersedes = Vervangen berichten
settings-badge-supersedes-help = Kies altijd, alleen indien relevant of nooit. Markeert ongebruikelijke waarden, actieve herinneringen, bevestigingen, bezorgingen of naderende termijnen. Berichtgegevens blijven bewaard.

settings-shortcuts-activation-toast = Meldingen voor sneltoetsen tonen
settings-shortcuts-activation-toast-help = Toont kort de actie en gebruikte toetsen. Bevestigt de activering, niet de voltooiing. Typen, menuklikken en ingedrukte toetsen geven geen melding. Standaard uitgeschakeld.
settings-shortcut-activated = Sneltoets: { $action } ({ $keys })

settings-permissions-push-worker-error = De achtergrondservice kon niet starten. Herlaad de app en probeer opnieuw.
settings-permissions-push-server-error = De server kon achtergrondmeldingen niet registreren. Controleer de accountinstellingen en probeer opnieuw.
settings-permissions-push-browser-error = De browser kon geen pushabonnement maken. Controleer sitemachtigingen, browserondersteuning en netwerktoegang.
settings-permissions-push-unlinked = Deze browser heeft een pushabonnement dat nog niet aan dit account is gekoppeld.

cache-prefetchEnabled-help = Volgende mappen voorbereiden voordat u ze opent. Standaard ingeschakeld; vereist de sessiecache.
cache-hoverEnabled-help = Laadt een map vooraf na de ingestelde aanwijzerwachttijd. Vereist vooraf laden.
cache-focusEnabled-help = Laadt een map vooraf na de ingestelde toetsenbordfocuswachttijd. Vereist vooraf laden.
cache-dwellMs-help = Wachttijd voor aanwijzer of toetsenbordfocus voordat vooraf laden begint.
cache-idleEnabled-help = Laadt nabije mappen tijdens inactiviteit vooraf. Vereist vooraf laden.
cache-idleDelayMs-help = Wachttijd na de laatste interactie voordat vooraf laden bij inactiviteit begint.
cache-maxConcurrency-help = Maximaal gelijktijdige achtergrondverzoeken. Lagere waarden besparen bandbreedte en servercapaciteit.
cache-maxQueued-help = Maximaal wachtende laadopdrachten. Extra opdrachten vervallen; lopende gaan door.
cache-preloadMessages-help = Laadt ook berichtinhoud vooraf. Standaard aan; gebruikt meer data en cache. Uitsluitingen en limieten blijven gelden.

settings-badge-auth-sent = Authenticatie bij verzonden berichten
settings-badge-spam-sent = Spamscores bij verzonden berichten
settings-badge-sent-help = Verzonden berichten hebben meestal geen authenticatie- of spamresultaten van de ontvanger. Kies de zichtbaarheid in Verzonden.

settings-offline-enabled = Offline toegang
settings-offline-enabled-help = Bewaar versleutelde kopieën van gecachte e-mail, agenda’s, taken, notities en contacten op dit apparaat. Alleen opgeslagen inhoud is offline beschikbaar; wijzigingen wachten op een gecontroleerde verbinding.

settings-offline-usage = In cache: { $size } in { $count } items · Beschermd: { $protected }
settings-offline-storage-error = De versleutelde opslag is niet toegankelijk. Controleer de opslagmachtigingen van de browser.

settings-sync-headers-window = Periode voor offline kopteksten
settings-sync-headers-window-help = Synchroniseert recente kopteksten binnen de versleutelde opslaglimiet. Oudere e-mail blijft online beschikbaar.
settings-sync-bodies = Berichtinhoud
settings-sync-bodies-help = Laad inhoud bij het openen of vooraf om offline te lezen.
settings-sync-attachments = Bijlagen
settings-sync-attachments-help = Bewaar geopende bestanden of laad ingesloten afbeeldingen of toegestane bijlagen tot 10 MiB per stuk vooraf. Waarschuwingen worden nooit automatisch geaccepteerd.
settings-sync-option-30 = 30 dagen
settings-sync-option-90 = 90 dagen
settings-sync-option-365 = 365 dagen
settings-sync-option-all = Alle beschikbare e-mail
settings-sync-option-on-demand = Bij openen
settings-sync-option-prefetch = Vooraf laden voor offline gebruik
settings-sync-option-inline = Ingesloten afbeeldingen
settings-sync-option-all-attachments = Alle toegestane bijlagen

settings-row-actions-custom-title = Indeling van snelle acties
settings-row-actions-custom-help = Kies en orden snelle acties of plaats ze onder Meer. Verborgen acties blijven beschikbaar in het contextmenu van het bericht.
settings-row-action-up = { $name } omhoog verplaatsen
settings-row-action-down = { $name } omlaag verplaatsen

settings-permissions-push-account-help = Kies de mailbox. De browsertoestemming wordt gedeeld, maar registratie en verwijdering gelden alleen voor het geselecteerde account.

cache-preloadHeaders = Berichtkoppen vooraf laden
cache-preloadHeaders-help = Ontvangers, bezorgadressen, datums en antwoordkoppen met berichtenlijsten laden.

settings-folder-icon-stethoscope = Stethoscoop
settings-folder-icon-pill = Medicijnen
settings-folder-icon-hospital = Ziekenhuis
settings-folder-icon-heartbeat = Hartslag
settings-folder-icon-firstAid = Eerste hulp
settings-folder-icon-tooth = Tandzorg
settings-folder-icon-clipboard = Klembord
settings-folder-icon-presentation = Presentaties
settings-folder-icon-hardHat = Bouw
settings-folder-icon-handshake = Partnerschappen
settings-folder-icon-gamepad = Videospellen
settings-folder-icon-bicycle = Fietsen
settings-folder-icon-dumbbell = Fitness
settings-folder-icon-guitar = Gitaar
settings-folder-icon-scissors = Handwerken en naaien
settings-folder-icon-ball = Sport
settings-folder-icon-microscope = Onderzoek
settings-folder-icon-flask = Laboratorium
settings-folder-icon-atom = Natuurkunde
settings-folder-icon-ruler = Ontwerp en afmetingen
settings-folder-icon-creditCard = Bankpassen
settings-folder-icon-coins = Sparen en betalingen
settings-folder-icon-piggyBank = Sparen
settings-folder-icon-calculator = Boekhouding
settings-folder-icon-basket = Boodschappen
settings-folder-icon-barcode = Bestellingen en voorraad
settings-folder-icon-truck = Leveringen
settings-folder-icon-coupon = Aanbiedingen en kortingsbonnen
settings-folder-icon-scales = Juridische zaken
settings-folder-icon-stamp = Officiële documenten
settings-folder-icon-certificate = Certificaten
settings-folder-icon-ballot = Overheidsdiensten en stemmen
settings-folder-icon-passport = Paspoorten en visa
settings-folder-icon-paw = Huisdieren
settings-folder-icon-cat = Katten
settings-folder-icon-dog = Honden
settings-folder-icon-flower = Tuinieren
settings-folder-icon-tree = Natuur
settings-folder-icon-tent = Kamperen
settings-folder-icon-planet = Ruimte
settings-folder-icon-dice = Bordspellen
settings-folder-icon-puzzle = Puzzels
settings-folder-icon-car = Autorijden
settings-folder-icon-boat = Zeilen
settings-folder-icon-terminal = Terminal
settings-folder-icon-database = Database
settings-folder-icon-code = Programmeren
settings-folder-icon-chip = Elektronica
settings-folder-icon-network = Netwerken
settings-folder-icon-usb = Opslag en USB
settings-folder-icon-bug = Fouten en testen
settings-folder-icon-phone = Telefoon
settings-folder-icon-smartphone = Mobiele diensten
settings-folder-icon-antenna = Telecommunicatie
settings-folder-icon-satellite = Satellietdiensten
settings-folder-icon-router = Internet en breedband
settings-folder-icon-headset = Klantenservice
settings-folder-icon-kanban = Projecten en planning
settings-folder-icon-target = Doelen
settings-folder-icon-milestone = Mijlpalen
settings-folder-icon-shapes = Vormen
settings-folder-icon-personAdd = Nieuw contact
settings-folder-icon-teamAdd = Nieuw team
settings-folder-icon-idCard = Identificatie
settings-folder-icon-policy = Beleid
settings-folder-icon-audit = Audit
settings-folder-icon-compliance = Naleving
settings-folder-icon-privacy = Privacy
settings-folder-icon-roles = Rollen
settings-folder-icon-admins = Beheerders
settings-folder-icon-palette = Kunst en schilderen
settings-folder-icon-person = Personen
settings-folder-icon-heartHome = Huis en gezin
settings-folder-icon-keyboard = Toetsenbord
settings-folder-icon-serverMetadata = Servers
settings-folder-icon-diagnostics = Diagnostiek
settings-folder-icon-bolt = Energie
settings-folder-icon-smile = Plezier
settings-folder-icon-apple = Apple
settings-folder-icon-linux = Linux
settings-folder-icon-windows = Windows
settings-folder-icon-android = Android
settings-folder-icon-docker = Docker
settings-folder-icon-github = GitHub
settings-folder-icon-group-projects = Projecten en doelen
settings-folder-icon-group-partners = Partners en contacten
settings-folder-icon-group-administration = Overheid en administratie
settings-folder-icon-group-shopping = Winkelen en leveringen
settings-folder-icon-group-health = Gezondheid en medisch
settings-folder-icon-group-education = Onderwijs en onderzoek
settings-folder-icon-group-hobbies = Hobby’s en sport
settings-folder-icon-group-family = Familie en huisdieren
settings-folder-icon-group-platforms = Platforms
settings-folder-icon-group-telecom = Telecommunicatie en ondersteuning

settings-signature-position = Positie van handtekening
settings-signature-position-help = Plaatst de handtekening standaard na je tekst en vóór geciteerde berichten. Bij nieuwe berichten staat deze aan het einde.
settings-signature-position-own = Na mijn tekst, vóór geciteerde berichten
settings-signature-position-end = Einde van het volledige bericht

# Sign-in mail summary
settings-alert-loginSummary-title = E-mail sinds de laatste controle
settings-alert-notifications-login-summary-enabled = E-mailoverzicht bij aanmelden
settings-alert-help-notifications-login-summary-enabled = Toont nieuwe berichten sinds de laatste geslaagde controle. De eerste controle stelt stil een beginpunt in.
settings-alert-notifications-login-summary-inbox = Postvak IN opnemen
settings-alert-help-notifications-login-summary-inbox = Telt ontvangen berichten in Postvak IN sinds de vorige controle.
settings-alert-notifications-login-summary-spam = Spam opnemen
settings-alert-help-notifications-login-summary-spam = Toont een afzonderlijke spamtelling, los van livemeldingen.
settings-alert-notifications-login-summary-unread-only = Alleen ongelezen berichten tellen
settings-alert-help-notifications-login-summary-unread-only = Sluit reeds gelezen berichten uit.
settings-alert-notifications-login-summary-linked-accounts = Gekoppelde postvakken opnemen
settings-alert-help-notifications-login-summary-linked-accounts = Controleert ook gekoppelde postvakken met hun eigen voorkeuren en beleid.
settings-alert-notifications-login-summary-quiet-hours = Stille uren respecteren
settings-alert-help-notifications-login-summary-quiet-hours = Verbergt het overzicht tijdens stille uren; de controle wordt opgeslagen.
settings-alert-notifications-login-summary-show-empty = Leeg overzicht tonen
settings-alert-help-notifications-login-summary-show-empty = Toont het overzicht ook zonder nieuwe berichten.
settings-alert-notifications-login-summary-duration-seconds = Weergaveduur (seconden)
settings-alert-help-notifications-login-summary-duration-seconds = Aantal seconden; aanwijzen of focus pauzeert het sluiten.
settings-alert-notifications-login-summary-minimum-away-minutes = Minimale afwezigheid (minuten)
settings-alert-help-notifications-login-summary-minimum-away-minutes = Slaat kort herladen over. Nul staat elke terugkeer toe.
settings-alert-notifications-login-summary-lookback-days = Maximale terugblik (dagen)
settings-alert-help-notifications-login-summary-lookback-days = Maximaal aantal dagen na een lange afwezigheid.

settings-folders-user-section-collapsible = Inklappen van gebruikersmappen toestaan
settings-folders-user-section-collapsible-help = Als dit uitstaat, blijft de sectie geopend en wordt de knop verborgen.
settings-storage-pressure-request = De opslag is bijna vol. Vraag bescherming tegen automatische verwijdering en controleer de cache. Dit garandeert geen extra ruimte.
settings-storage-pressure-cleanup = De opslag is bijna vol. Controleer en wis de cache; de cachebediening bewaart niet-verzonden wijzigingen.
settings-storage-review = Opslag controleren

settings-sig-image-filenames = Inbedded beeld filenamen

settings-sig-image-filename = Filennaam voor beeld { $number }

smart-archive-title = Smart archief

smart-archive-help = Bestand berichten waar gerelateerde mail al is opgeslagen. gedeschakeld door standaard. Ordinary Archive blijft beschikbaar in contextmenu. Smart moves ondersteuning Undo; geen geplande regels worden gemaakt.

smart-archive-enabled = Smart archief mogelijk maken

smart-archive-enabled-help = Zie Smart Archive in contextmenussen en snelle acties. zijn submenu bevat alleen overeenkomende strategieën.

smart-archive-replaceArchive = Vervang de belangrijkste archiefactie

smart-archive-replaceArchive-help = Gebruik Smart Archive voor de archief shortcut, toolbar en bulk actie. Afschakelen door standaard. Context menu biedt nog steeds gewone archief. Dit toe te staan heeft geen effect totdat Smart Archive is ingeschakeld.

smart-archive-strategy = De voorkeur aan matching strategie

smart-archive-strategy-help = Kies hoe de Smart Archive snelle actie gerelateerde berichten vindt. Context menu biedt ook elke strategie individueel.

smart-archive-option-strategy-sender = Folder van de nieuwste e-mail van deze zender

smart-archive-option-strategy-domain = Folder van de nieuwste e-mails van deze verzender domein

smart-archive-option-strategy-conversation = Folder van de nieuwste e-mail in deze gesprek

smart-archive-option-strategy-sender-frequency = Folder die het meest gebruikt wordt voor deze zenders

smart-archive-multipleFolders = Wanneer meerdere mappen overeenkomen

smart-archive-multipleFolders-help = Vraag welke map te gebruiken, of selecteer automatisch de meest recente of meest gebruikte map.

smart-archive-option-multipleFolders-ask = Vraag me om te kiezen

smart-archive-option-multipleFolders-latest = Gebruik de nieuwste map

smart-archive-option-multipleFolders-most-used = Gebruik de meest gebruikte map

smart-archive-confirmation = Bevestigde popups

smart-archive-confirmation-help = Controle bestemming voorbeelden. vereiste mapkeuze vragen altijd, zelfs wanneer de bevestiging is uitgeschakeld. annuleren verplaatst niets.

smart-archive-option-confirmation-always = Altijd voorbeeldbestemmingen

smart-archive-option-confirmation-when-needed = Voorbeeld Fallbacks en meerdere bestemmingsgroepen

smart-archive-option-confirmation-never = Geen extra bevestiging

smart-archive-fallback = Wanneer geen gerelateerde ingediende berichten worden gevonden

smart-archive-fallback-help = Gebruik de gewone archiefmap, kies een andere kwalificerende map of ga het bericht over. De gescheiden berichten blijven waar ze zijn.

smart-archive-option-fallback-archive = Gebruik de archiefmap

smart-archive-option-fallback-choose = Vraag me om een map te kiezen

smart-archive-option-fallback-cancel = Sluit het bericht

smart-archive-historyLimit = Maximale geschiedenisberichten per map

smart-archive-historyLimit-help = Inspecteer tot 10-100.000 recente geschiedenis records in elke kwalificerende map, onafhankelijk. standaard: 1000 per map. Alleen metadata worden vastgehouden; onvolledige scans worden duidelijk geïdentificeerd.

smart-archive-includeSubdomains = Inclusief subdomains verzenden

smart-archive-includeSubdomains-help = Voor domeinnaam matching kan example.com ook matchers op team.example.com. Off door standaard; ongerelateerde domeinen nooit overeenkomen.

smart-archive-excludedFolders = Folders uitgesloten van suggesties

smart-archive-excludedFolders-help = Voeg uitsluiting toe als id:folder-id of role:name, één per lijn. Alle standaard mappen, inclusief Archive, zijn altijd uitgesloten van matching en map suggesties, samen met de huidige mappen van het bericht, zoekmappen en niet-schrijfbare mappen. Ordinary Archive is alleen beschikbaar als de afzonderlijk geconfigureerde fallback; role:archive sluit ook die fallback uit.

settings-folder-colour = Folder kleur

settings-folders-colour = De standaard kleur map

settings-folders-colour-help = Colors map iconen en namen. Edit een map om het eigen kleur te geven.

settings-alert-notifications-incoming-toast = Nieuw mail toast

settings-alert-help-notifications-incoming-toast = Zie een in-app waarschuwing wanneer de matching mail aankomt.

settings-alert-notifications-incoming-native = Native Nieuw-Mails Notificatie

settings-alert-help-notifications-incoming-native = Gebruik browser of operating-systeem-notificaties. browser toestemming is vereist.

settings-alert-notifications-incoming-tab = Browsertabblad laten knipperen

settings-alert-help-notifications-incoming-tab = De titel van het tabblad wisselt totdat je het tabblad activeert of de melding afloopt. Bij minder beweging blijft de indicator stilstaan.

settings-alert-notifications-incoming-highlight = De aankomst van berichten

settings-alert-help-notifications-incoming-highlight = Kort benadrukt de nieuw ontvangen rijen zonder wijziging van selectie.

settings-alert-notifications-incoming-foreground = Native notifications terwijl gericht

settings-alert-help-notifications-incoming-foreground = Ook tonen de inheemse waarschuwingen terwijl dit venster wordt gebruikt.

settings-alert-notifications-incoming-include-junk = Spam-folder waarschuwingen laten

settings-alert-help-notifications-incoming-include-junk = Spam is gemuttigd tenzij dit is ingeschakeld. Folder scope en mute regels blijven van toepassing.

settings-alert-notifications-incoming-duration-seconds = Nieuw-mail aandacht duur

settings-alert-help-notifications-incoming-duration-seconds = Seconds voor de tab aandacht en volg de hoogtepunten stop (2-120).

settings-alert-notifications-incoming-scope = Nieuw mail maps scope

settings-alert-help-notifications-incoming-scope = Kies alleen de Inbox, alle ontvangen mappen, of geselecteerde mappen. ontwerpen, verzenden en verwijderen triggeren nooit nieuwe e-mail waarschuwingen.

settings-alert-notifications-events-queued = Een bericht dat is gepland of gepland

settings-alert-help-notifications-events-queued = Kies waarschuwingen nadat een bericht met succes is geconfronteerd of gepland. u kunt nog steeds geconfronteerde e-mail uit de Outbox annuleren wanneer de waarschuwingen verborgen zijn.

settings-alert-notifications-events-sent = Een bericht die wordt geaccepteerd door de mail server

settings-alert-help-notifications-events-sent = Kies waarschuwingen na een succesvolle indiening. dit bewijst niet de ontvangende levering.

settings-alert-notifications-events-failed = Versand mislukte of onzeker

settings-alert-help-notifications-events-failed = Kies waarschuwingen voor het verzenden van fouten en onzeker resultaten; de Outbox behoudt de status.

settings-alert-notifications-events-security = Nieuwe veiligheidsbewijzen

settings-alert-help-notifications-events-security = Kies waarschuwingen voor nieuwe beveiligingscentra-records. records blijven beschikbaar wanneer de waarschuwingen worden gemut.

settings-alert-notifications-events-update = Nieuwe applicatieversie

settings-alert-help-notifications-events-update = Kies waarschuwingen wanneer een nieuwe applicatieversie beschikbaar wordt.

settings-alert-notifications-toasts-enabled = Tijdelijke meldingen weergeven

settings-alert-help-notifications-toasts-enabled = Toon tijdelijke meldingen in de app. Voortgangsindicatoren en opties om acties ongedaan te maken blijven beschikbaar.

settings-alert-notifications-toasts-success = Bevestigingen

settings-alert-help-notifications-toasts-success = Bevestig geslaagde acties.

settings-alert-notifications-toasts-info = Informatie

settings-alert-help-notifications-toasts-info = Toon informatieve meldingen.

settings-alert-notifications-toasts-warning = Waarschuwingen

settings-alert-help-notifications-toasts-warning = Toon tijdelijke waarschuwingen.

settings-alert-notifications-toasts-error = Fouten

settings-alert-help-notifications-toasts-error = Toon tijdelijke foutmeldingen. Fouten blijven zichtbaar in de bijbehorende schermen.

settings-alert-notifications-toasts-duration-seconds = Weergaveduur

settings-alert-help-notifications-toasts-duration-seconds = Standaardduur van gewone meldingen in seconden. Acties met een tijdslimiet behouden hun eigen termijn.

settings-alert-notifications-toasts-limit = Maximum aantal zichtbare meldingen

settings-alert-help-notifications-toasts-limit = Maximum aantal gewone meldingen dat tegelijk zichtbaar is (1–8).

settings-alert-notifications-toasts-swipe = Sweep naar afscheid

settings-alert-help-notifications-toasts-swipe = Sluit meldingen met een horizontale veegbeweging van vinger of pen.

settings-alert-offline-request-persistence = Aanbieden van persistente browser opslag

settings-alert-help-offline-request-persistence = Wanneer een versleutelde offline mail is ingeschakeld, biedt u een browser persistentie aanvraag om de cache te beschermen tegen automatische verwijdering.

settings-alert-notifications-incoming-folders = Selecteerde waarschuwingsmappen

settings-alert-help-notifications-incoming-folders = Folder-ID's zijn opgenomen wanneer de geselecteerde folder-gebied wordt gebruikt.

settings-alert-notifications-incoming-muted-folders = Mutatie van de folder

settings-alert-help-notifications-incoming-muted-folders = Vergeet nooit op de hoogte van berichten in deze mappen, ook wanneer een melding regels overeenkomen.

settings-alert-channels-title = Nieuw-mail kanalen

settings-alert-events-title = Andere melding gebeurtenissen

settings-alert-toasts-title = Toast verschijning en gedrag

settings-alert-folder-help = Mote mappen nemen prioriteit. voldoen aan mote regels onderdrukken alle nieuwe e-mailkanalen. Send, Drafts en Trash zijn altijd uitgesloten.

settings-alert-scope-received = Alle ontvangen mappen

settings-alert-scope-inbox = Inbox alleen

settings-alert-scope-selected = Kiesde mappen

settings-alert-mode-none = Geen waarschuwing

settings-alert-mode-toast = In-app toast

settings-alert-mode-native = Native kennisgeving

settings-alert-mode-both = Toast en inheemse kennisgeving

settings-alert-folders-title = Folder meldingen

settings-storage-offer = Bescherm de offline mailcache van deze apparaat tegen automatische browser-evictie?

settings-storage-request = Permanente opslag aanvragen

settings-storage-granted = Permanente opslag toegekend voor deze site.

settings-storage-refused = De browser heeft geen duurzaamheid toegekend. verborgen mail kan worden verwijderd; u kunt terugtrekken in instellingen.

settings-storage-quota = Browser opslag: { $used } Gebruikt van { $quota } beschikbaar op deze site.

settings-storage-quota-help = De browser beheert de quota en kan persistentie geven zonder een dialoog te tonen. persistentie reserveert geen extra schijfruimte. cache-budgeten gelden voor dit apparaat; aangesloten mailboxes delen de opslag van de site.

settings-storage-budget-warning = De geconfigureerde cache budget overschrijdt de geschatte quota van de browser. de browser kan extra cache-gegevens weigeren.

settings-alert-new-update = Er is een nieuwe applicatieversie beschikbaar.

settings-alert-new-security = Een nieuwe veiligheidsbeoordeling heeft uw aandacht nodig.

settings-alert-tab-mail = Nieuwe mail

settings-alert-tab-events = Evenementen & Toast

settings-alert-tab-browser = Browsers & opslag

settings-alert-tab-quiet = Ruime uren en regels

settings-alert-manage-rules = Bestuuring van de kennisgevingsregels

settings-alert-back = Terug naar de meldingen

settings-alert-rule-intro = Match tekst in een verzender, onderwerp of mapnaam. Matching mute regels nemen prioriteit. Regels worden alleen na validatie opgeslagen.

settings-alert-rule-empty = Geen melding regels nog. Voeg een regel toe om de correspondentie mail te verwijzen of uitdrukkelijk toestaan binnen uw geselecteerde mappen.

settings-alert-rule-editor = Notificatie regels

settings-alert-rule-name = Regelsnaam (optional)

settings-alert-rule-invalid = Voer een overeenkomstige tekst (tot 256 tekens) en een naam van tot 128 tekens in.

settings-alert-rule-deleted = De meldingsregel is verwijderd.

settings-alert-background-scope = Folder-scoped of muted-folder-alarm worden geëvalueerd terwijl Mailwoman is geopend. Content-free background-systems-alarm worden gedrukt voor deze scops zodat ze uw voorkeuren niet kunnen overschrijden.

settings-alert-notifications-incoming-only-matching-rules = Alleen melding van overeenkomstige regels

settings-alert-help-notifications-incoming-only-matching-rules = Notificeer alleen mail die overeenkomt met een Notificeer regel. voldoen aan de mute regels, stilteuren en mute mappen nemen nog steeds de prioriteit.

smart-archive-option-strategy-ai-context = AI met boodschapcontext (verplicht assistentvergunning; altijd herzien)

smart-archive-historyDays = Geschiedenis in dagen

smart-archive-historyDays-help = Zoek alleen deze vele dagen van geschiedenis in elke geschikte map. Zero zoekt alle data. Maximum: 36,500 dagen.

smart-archive-history-per-folder = Maximale geschiedenisberichten per map

smart-archive-history-per-folder-help = Inspecteer tot 10-100.000 recente historische records onafhankelijk in elke kwalificerende map. De standaard: 1000 per map. Alleen metadata worden vastgehouden; kapideerde of niet-toegankelijke maps scans vereisen een beoordeling.

cache-persistLists = Behoud berichten lijsten in deze browser

cache-persistLists-help = Geactiveerd door standaard. Houd geencrypt map en zoeklijst metadata tussen bezoeken, binnen de cache-grootgrens. boodschappelijke organisaties gebruiken hun afzonderlijke opslaginstellingen. Het ontgrendelen van deze clears bewaard lijsten voor het huidige account.

cache-listRetentionSeconds = Verwijderingslijst (seconden)

cache-listRetentionSeconds-help = Bewaar gemonteerde lijsten voor 30 dagen op standaard. kies van een uur tot drie jaar. lijsten worden verfrissend wanneer ze worden geopend; uitgestelde snappjes worden verwijderd.

cache-deltaUpdates = Vernieuw lijsten met behulp van wijzigingen

cache-deltaUpdates-help = Opnieuw gebruik van bewaard vraag en bericht verandering staten en fetch veranderd header. Onbeheerde of uitgestelde verandering staten triggeren een volledige vernieuwing.

smart-archive-rules = De bewaard archiefregels

smart-archive-rules-help = Regels worden gecontroleerd in volgorde. Alle criteria moeten overeenkomen, het geval van de brief negeren. Regels gelden alleen voor de aangegeven mailbox en opslagbron. Body criteria gebruiken het volledige lichaam, nooit zijn voorbeeld, en kan een beoordeling vereisen.

smart-archive-rules-invalid = Voer een mailbox, opslagbron en ten minste één geldig matchingscriterium in. Skip regels kunnen geen bestemming hebben. Bij de meeste 100 Unieke regels zijn toegestaan.

smart-archive-rule-enabled = Ingeschakeld

smart-archive-rule-edit = Regel bewerken

smart-archive-rule-up = Verplaats de regels op

smart-archive-rule-down = Verplaats de regels naar beneden

smart-archive-rule-remove = Verwijder de regel

smart-archive-rule-add = Regel toevoegen

smart-archive-rule-accountId = Mailbox account ID

smart-archive-rule-storageAuthority = De opslagbron autoriteit

smart-archive-rule-sender = Exacte adres van de zenders

smart-archive-rule-senderDomain = Exacte verzenddominiën

smart-archive-rule-subjectContains = Onderwerp bevat

smart-archive-rule-bodyContains = De volledige boodschap bevat

smart-archive-rule-folderId = Destination folder ID (alleen archief)

smart-archive-rule-action = Actie

smart-archive-rule-archive = Archief naar folder

smart-archive-rule-skip = Skip archief

smart-archive-rule-save-help = Nieuwe regels worden eerst geplaatst. bewerken houdt de huidige prioriteit. lege criteria worden geïngreëerd. matching gebruikt letterlijk tekst, zonder regelmatige uitdrukkingen. mailbox en opslagbron blijven uitdrukkelijk bij bewerken.

smart-archive-rule-save = De regels eerst redden

smart-archive-rule-cancel = Annuleren van de editing

settings-mailing-lists-title = Vergeet mailing lijsten

settings-mailing-lists-help = Listen die worden gevonden in berichten die u hebt geopend. Bekijk de gespaarde stuurde commands voordat u actie neemt; dit is geen live abonnement directory.

settings-mailing-lists-private = Speel privaat in deze browser gecodeerde opslag wanneer beschikbaar; niet synchroniseerd met andere apparaten.

settings-mailing-lists-session = Voor deze sessie herinnerd. Privé browser opslag is momenteel niet beschikbaar.

settings-mailing-lists-search = Zoek naar herinnerde lijsten

settings-mailing-lists-empty = Geen herinnerde lijsten match.

settings-mailing-lists-manage = Beheren

settings-mailing-lists-forget = Vergeten

settings-mailing-lists-requested = Onabonnement verzocht; levering is onbeperkte

settings-mailing-lists-still-receiving = Mail ontvangen na de ontzegging verzoek

settings-mailing-lists-observed = Zie in uw mail; de abonnementssituatie is onbeschermd

settings-mailing-lists-kept = Koppels stuurde

settings-mailing-lists-subscribe = Subscribe (verzend door de verzender verstrekt link)

cache-help-browser-storage = Bewaar bezochte mappen en zoekopdrachten klaar om te openen. boodschappelijsten worden gecodeerd en bewaard in deze browser gedurende 30 dagen door standaard, binnen de in- en bytegrens. Open bodes blijven in seisseminner, tenzij onbepaalde opslag is ingeschakeld.

cache-retention-indefinite-help = Afgesloten door standaard. Houd open berichten bodes in een versleutelde browser opslag zonder een leeftijdsgrens. Save lists ook negeren hun retention timer terwijl hun afzonderlijke opslag switch is ingeschakeld. Door dit af te zetten verwijdert bewaarde bodes en herstelt de list retention limit. Clear cached mail removes both. Additives zijn niet gedownload voor offline gebruik.

smart-archive-rule-save-existing = Regel opslaan

settings-compose-writing-background = Schrijfachtergrond
settings-compose-writing-background-help = Kies de achtergrond tijdens het schrijven van een concept.
settings-compose-writing-background-theme = Thema volgen
settings-compose-writing-background-light = Licht
settings-compose-writing-background-dark = Donker

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
settings-compose-auto-pairs = Volledige gepaarde interpunctie

settings-compose-auto-pairs-help = Sluit automatisch aanhalingstekens, haakjes, haakjes en accolades terwijl u typt.

settings-compose-continue-lists = Ga verder met lijsten op Enter

settings-compose-continue-lists-help = Start het volgende lijstitem wanneer u op Enter drukt.

settings-compose-focus-on-typing = Concentreer u op het bericht terwijl u typt

settings-compose-focus-on-typing-help = Verberg de kopteksten van de componist en de besturingselementen van de werkruimte terwijl u schrijft. Scroll naar boven om ze terug te brengen.

settings-compose-formatting-context-menu = Opmaak weergeven bij rechtermuisknop

settings-compose-formatting-context-menu-help = Open tekstbewerkings- en opmaakacties vanuit het contextmenu van de componist.

settings-compose-letter-layout = Gebruik standaard de letterindeling

settings-compose-letter-layout-help = Centreer nieuwe RTF-berichten in een tabel die op kleinere schermen past. Platte tekst blijft ongewijzigd.

settings-compose-letter-width = Maximale letterbreedte (px)

settings-compose-letter-width-help = Kies een breedte van 320 tot 960 pixels. De standaardwaarde is 600.

settings-compose-office-shortcuts = Gebruik opmaaksnelkoppelingen in Office-stijl

settings-compose-office-shortcuts-help = Gebruik sneltoetsen zoals Ctrl+B, Ctrl+I en Ctrl+U in rich text.

settings-kbd-action-closeAllTabs = Sluit alle tabbladen van de werkruimte

settings-kbd-action-closeOtherTabs = Sluit andere werkruimtetabbladen

settings-kbd-action-closeTab = Sluit het huidige werkruimtetabblad

settings-reply-all-exclude-own = Sluit mijn adressen uit van Allen beantwoorden

settings-reply-all-exclude-own-help = Laat dit postbusadres, de opgeslagen verzendidentiteiten en hun plus-aliassen achterwege als u iedereen antwoordt.
settings-mail-feature-showRibbonSidebarCompose = ‘Opstellen’ in de zijbalk tonen bij de lintindeling
settings-mail-feature-showRibbonSidebarCompose-help = Voegt een knop toe aan de zijbalk zonder het lint te wijzigen.
settings-mail-feature-showRibbonSidebarCreateFolder = ‘Map maken’ in de zijbalk tonen bij de lintindeling
settings-mail-feature-showRibbonSidebarCreateFolder-help = Voegt een knop toe aan de zijbalk zonder het lint te wijzigen.
settings-mail-feature-showRibbonSidebarSettings = ‘Instellingen’ in de zijbalk tonen bij de lintindeling
settings-mail-feature-showRibbonSidebarSettings-help = Voegt een knop toe aan de zijbalk zonder het lint te wijzigen.
settings-mail-feature-showRibbonSidebarLogout = ‘Uitloggen’ in de zijbalk tonen bij de lintindeling
settings-mail-feature-showRibbonSidebarLogout-help = Voegt een knop toe aan de zijbalk zonder het lint te wijzigen.

settings-shortcuts-record = Sneltoets opnemen
settings-shortcuts-listening = Druk op de sneltoets. Druk op Escape om te annuleren.
settings-shortcuts-preset = Voorinstelling gebruiken
settings-shortcuts-disabled = Sneltoets uitschakelen
settings-shortcuts-unassigned = Niet toegewezen
settings-shortcuts-conflict-with = Ook gebruikt voor { $actions }.
settings-recipient-autocomplete = Ontvangers automatisch aanvullen
settings-recipient-autocomplete-help = Toon suggesties tijdens het typen in Aan, Cc en Bcc.
settings-suggest-sent-recipients = Recente ontvangers opnemen
settings-suggest-sent-recipients-help = Gebruik adressen uit Verzonden. Uitschakelen wist recente suggesties en behoudt opgeslagen contacten.
