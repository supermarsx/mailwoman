# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = API-sleutels
apikeys-heading = API-sleutels
apikeys-intro = Maak sleutels met een beperkte reikwijdte voor scripts en integraties. Elke sleutel wordt gehasht opgeslagen, één keer getoond en kan afzonderlijk worden ingetrokken. Geef niet meer rechten dan nodig.

apikeys-label = Label
apikeys-label-aria = Label van de sleutel
apikeys-label-placeholder = bijv. back-upscript

apikeys-create = Sleutel maken
apikeys-saved = Ik heb hem bewaard

apikeys-reveal-warning = Kopieer dit geheim nu — het wordt één keer getoond en kan later niet meer worden opgevraagd.
apikeys-copy = Kopiëren
apikeys-copy-aria = Geheim naar het klembord kopiëren
apikeys-copied = Gekopieerd naar het klembord

apikeys-error-need-label = geef de sleutel een label zodat u hem later herkent
apikeys-error-create = de sleutel kon niet worden gemaakt
apikeys-error-revoke = de sleutel kon niet worden ingetrokken

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Bestaande sleutels
apikeys-existing = Bestaande sleutels
apikeys-none = Nog geen sleutels.
apikeys-created = gemaakt op { $date }
apikeys-last-used = laatst gebruikt op { $date }
apikeys-never-used = nooit gebruikt
apikeys-revoked-at = ingetrokken op { $date }
apikeys-revoke = Intrekken
apikeys-status-active = Actief
apikeys-status-revoked = Ingetrokken

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Reikwijdte
apikeys-capabilities = Rechten
apikeys-cap-read = Lezen
apikeys-cap-send = Verzenden
apikeys-cap-delete = Verwijderen
apikeys-surface = Onderdeel
apikeys-surface-mail-label = Mail
apikeys-surface-pim-label = PIM (agenda / taken / notities / contacten)
apikeys-accounts = Accounts
apikeys-all-accounts = Alle accounts
apikeys-folders = Mappen
apikeys-all-folders = Alle mappen
apikeys-folder-ids = Map-id's (kommagescheiden)
apikeys-folder-subset-aria = Selectie van mappen
apikeys-constraints = Beperkingen
apikeys-expiry = Geldigheidsduur (dagen)
apikeys-expiry-recommended = Kies een korte looptijd om te beperken hoe lang een gestolen sleutel gebruikt kan worden.
apikeys-expiry-policy = Je beheerder vereist een vervaldatum. Het maximale aantal dagen is { $days }.
apikeys-expiry-never = Geen vervaldatum (afgeraden)
apikeys-expiry-invalid = Voer een positief geheel aantal dagen in.
apikeys-expiry-too-long = Voer een geheel aantal dagen tussen 1 en { $days } in.
apikeys-rate-limit = Snelheidslimiet (verzoeken/min, leeg = onbeperkt)
apikeys-rate-limit-aria = Snelheidslimiet
apikeys-ip-allowlist = Toegestane IP-adressen (CIDR/IP, kommagescheiden; leeg = alle)
apikeys-ip-allowlist-aria = Toegestane IP-adressen
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = lezen
apikeys-verb-send = verzenden
apikeys-verb-delete = verwijderen
apikeys-summary-mail = mail
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = geen acties
apikeys-summary-nothing = niets
apikeys-summary-none = geen
apikeys-summary-verbs-on = { $verbs } op { $surfaces }
apikeys-summary-all-accounts = alle accounts
apikeys-summary-accounts = accounts: { $ids }
apikeys-summary-all-folders = alle mappen
apikeys-summary-folders = mappen: { $ids }
apikeys-summary-expires = verloopt op { $date }
apikeys-summary-rate = { $n } verz./min
apikeys-summary-ips = IP's: { $ips }
apikeys-summary-mcp-tools = MCP-tools: { $tools }
apikeys-summary-unattended = ONBEHEERD verzenden

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = MCP-sleutels
apikeys-mcp-heading = MCP-sleutels
apikeys-mcp-intro = Geef een AI-agent (via het Model Context Protocol) precies de tools die u kiest. Berichtteksten die naar de agent gaan, worden gemarkeerd als niet-vertrouwde invoer. Elke tool wordt afzonderlijk toegekend.
apikeys-mcp-label-aria = Label van de MCP-sleutel
apikeys-mcp-label-placeholder = bijv. assistent-agent
apikeys-mcp-create = MCP-sleutel maken
apikeys-mcp-reveal-warning = Kopieer dit geheim nu — het wordt één keer getoond.
apikeys-mcp-error-need-label = geef de MCP-sleutel een label
apikeys-mcp-error-need-tool = ken minstens één tool toe
apikeys-mcp-error-create = de MCP-sleutel kon niet worden gemaakt

apikeys-tools = Tools
apikeys-tools-group = MCP-tools
apikeys-outbox-suffix = (via Outbox)

apikeys-unattended-aria = Onbeheerd verzenden
apikeys-unattended-allow = Onbeheerd verzenden toestaan (Outbox overslaan — vereist medeondertekening door een beheerder)
apikeys-unattended-pending = Onbeheerd verzenden blijft inactief totdat een beheerder deze sleutel medeondertekent.
apikeys-unattended-disclosure = Standaard komt een toegestaan verzendverzoek in uw Outbox terecht en wacht het tot u het in de app bevestigt — automatisering kan niet zelfstandig verzenden. Onbeheerd verzenden VERWIJDERT die menselijke controlestap, zodat deze sleutel zonder bevestiging mail kan verzenden. Daarnaast moet een beheerder de sleutel medeondertekenen. Geef dit alleen aan automatisering die u volledig vertrouwt; met een gecompromitteerde sleutel voor onbeheerd verzenden kan zonder enige vraag mail namens u worden verzonden.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Mail doorzoeken
apikeys-tool-mail-search-desc = Berichten doorzoeken. Resultaten worden gemarkeerd als niet-vertrouwde invoer.
apikeys-tool-mail-read-label = Mail lezen
apikeys-tool-mail-read-desc = De tekst van een bericht lezen. Berichtteksten worden gemarkeerd als niet-vertrouwde invoer.
apikeys-tool-folders-list-label = Mappen weergeven
apikeys-tool-folders-list-desc = De mappen van de mailbox weergeven.
apikeys-tool-drafts-create-label = Concepten maken
apikeys-tool-drafts-create-desc = Een conceptbericht maken (wordt nooit automatisch verzonden).
apikeys-tool-mail-send-label = Mail verzenden
apikeys-tool-mail-send-desc = Een bericht in de Outbox plaatsen voor bevestiging in de app.
apikeys-tool-calendar-read-label = Agenda lezen
apikeys-tool-calendar-read-desc = Afspraken in de agenda lezen.
apikeys-tool-calendar-propose-label = Afspraken voorstellen
apikeys-tool-calendar-propose-desc = Afspraken voorstellen (niet vastleggen).
apikeys-tool-tasks-read-label = Taken lezen
apikeys-tool-tasks-read-desc = Taken lezen.
apikeys-tool-tasks-write-label = Taken schrijven
apikeys-tool-tasks-write-desc = Taken maken of bijwerken.
apikeys-tool-contacts-read-label = Contacten lezen
apikeys-tool-contacts-read-desc = Contacten lezen.
apikeys-surface-scripts-label = Sieve-scripts beheren

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API en MCP-sleutels

apikeys-access-intro = Beheer inloggegevens voor scripts, integraties en MCP-clients.

apikeys-api-tools = API gereedschapsrechten

apikeys-api-tools-help = Ontdek toegekende tools met GET /api/v1/tools en roep ze aan met POST /api/v1/tools/ gevolgd door de toolnaam. Voor gereedschapstoekenningen is toegang tot alle mappen vereist.

apikeys-clear-filters = Filters wissen

apikeys-column-expires = Verloopt

apikeys-column-identity = Sleutel

apikeys-column-last-used = Laatst gebruikt

apikeys-column-permissions = Machtigingen

apikeys-column-status = Status

apikeys-date-unknown = Onbekend

apikeys-empty-help = Maak een API-sleutel voor een script of integratie, of een MCP-sleutel voor een client die tools gebruikt.

apikeys-filter-all = Alle sleutels

apikeys-filter-all-statuses = Alle statussen

apikeys-filter-api = API-toetsen

apikeys-filter-mcp = MCP-sleutels

apikeys-filter-status = Sleutelstatus

apikeys-filter-type = Sleuteltype

apikeys-list-error = Kan uw sleutels niet laden.

apikeys-no-expiry = Geen vervaldatum

apikeys-no-matches = Er zijn geen sleutels die overeenkomen met uw filters.

apikeys-release-disclosure = Voor het vrijgeven van het Postvak IN is onbeheerd verzenden en goedkeuring van een beheerder vereist. Het kan e-mail verzenden die wacht op beoordeling.

apikeys-results = Toont { $shown } van { $total } sleutels · { $active } actief

apikeys-revoke-detail = Deze sleutel stopt onmiddellijk met werken. Elke klant die er gebruik van maakt, heeft een vervangende sleutel nodig.

apikeys-revoke-key = Intrekken: { $name }

apikeys-revoke-success = Sleutel ingetrokken.

apikeys-revoke-title = { $name } intrekken?

apikeys-search = Zoeksleutels

apikeys-status-expired = Verlopen

apikeys-status-inactive = Inactief

apikeys-tool-attachments-download-desc = Lees een bijlage van maximaal 512 KiB onder het beleid voor postvakbijlagen.

apikeys-tool-attachments-download-label = Download een bijlage

apikeys-tool-attachments-forward-desc = Stuur één door het beleid goedgekeurde bijlage ter beoordeling door in Outbox.

apikeys-tool-attachments-forward-label = Een bijlage in de wachtrij plaatsen

apikeys-tool-attachments-list-desc = Lijst met namen van bijlagen, MIME-typen en formaten voor een bericht.

apikeys-tool-attachments-list-label = Bijlagen vermelden

apikeys-tool-calendar-list-desc = Maak een lijst van de agenda's van het account.

apikeys-tool-calendar-list-label = Lijst kalenders

apikeys-tool-contacts-books-desc = Vermeld de adresboeken van het account.

apikeys-tool-contacts-books-label = Adresboeken vermelden

apikeys-tool-contacts-delete-desc = Eén contact verwijderen op basis van ID.

apikeys-tool-contacts-delete-label = Contactpersoon verwijderen

apikeys-tool-contacts-export-desc = Exporteer benoemde contacten als vCard of CSV.

apikeys-tool-contacts-export-label = Geselecteerde contacten exporteren

apikeys-tool-contacts-write-desc = Maak of update één contactpersoon. Geef een contact-ID op om bij te werken.

apikeys-tool-contacts-write-label = Contact opslaan

apikeys-tool-count = { $count ->
        [one] { $count } gereedschap
       *[other] { $count } gereedschap
    }

apikeys-tool-drafts-discard-desc = Verplaats een niet-verzonden concept naar de prullenbak.

apikeys-tool-drafts-discard-label = Gooi de tocht weg

apikeys-tool-drafts-list-desc = Geef berichten weer in de map Concepten.

apikeys-tool-drafts-list-label = Maak een lijst van concepten

apikeys-tool-drafts-queue-desc = Verzend een concept naar Outbox ter beoordeling.

apikeys-tool-drafts-queue-label = Bestaand concept in wachtrij plaatsen

apikeys-tool-events-delete-desc = Verwijder een agendagebeurtenis of terugkerende reeks.

apikeys-tool-events-delete-label = Evenement verwijderen

apikeys-tool-events-write-desc = Bewaar een agenda-evenement zonder uitnodigingen te verzenden.

apikeys-tool-events-write-label = Maak of bewerk een evenement

apikeys-tool-folders-create-desc = Maak een gebruikersmap. Geef een ouder-ID op om deze te nesten.

apikeys-tool-folders-create-label = Map maken

apikeys-tool-folders-delete-desc = Verwijder een gebruikersmap en verwijder optioneel de berichten ervan.

apikeys-tool-folders-delete-label = Gebruikersmap verwijderen

apikeys-tool-folders-rename-desc = Hernoem één gebruikersmap.

apikeys-tool-folders-rename-label = Hernoem map

apikeys-tool-group-attachments = Bijlagen

apikeys-tool-group-calendar = Kalender

apikeys-tool-group-contacts = Contacten

apikeys-tool-group-drafts = Concepten

apikeys-tool-group-events = Evenementen

apikeys-tool-group-folders = Gebruikersmappen

apikeys-tool-group-keys = Sleutels

apikeys-tool-group-messages = Berichten

apikeys-tool-group-notes = Opmerkingen

apikeys-tool-group-notifications = Meldingen

apikeys-tool-group-outbox = Postvak UIT

apikeys-tool-group-sent = Verzonden

apikeys-tool-group-settings = Postbusinstellingen

apikeys-tool-group-spam = Spam

apikeys-tool-group-tasks = Taken

apikeys-tool-group-templates = Sjablonen

apikeys-tool-group-trash = Prullenbak

apikeys-tool-keys-list-desc = Vermeld de API- en MCP-sleutellabels, openbare voorvoegsels en statusmetagegevens van het account.

apikeys-tool-keys-list-label = Maak een lijst van de belangrijkste metadata

apikeys-tool-keys-public-list-desc = Maak een lijst van vingerafdrukken en identiteitsmetagegevens van de cryptografische sleutels van het account.

apikeys-tool-keys-public-list-label = Maak een lijst van identiteiten met publieke sleutels

apikeys-tool-mail-archive-desc = Verplaats één bericht naar Archief.

apikeys-tool-mail-archive-label = Bericht archiveren

apikeys-tool-mail-delete-desc = Verwijder een bericht op ID en verwijder het uit alle mappen.

apikeys-tool-mail-delete-label = E-mail definitief verwijderen

apikeys-tool-mail-flag-desc = Zet de vlag op één bericht.

apikeys-tool-mail-flag-label = Markeren of demarkeren

apikeys-tool-mail-forward-desc = Berichttekst doorsturen ter beoordeling in Outbox. Originele bijlagen zijn weggelaten.

apikeys-tool-mail-forward-label = Een bericht doorsturen in de wachtrij

apikeys-tool-mail-mark-read-desc = Stel de leesstatus van één bericht in.

apikeys-tool-mail-mark-read-label = Markeer als gelezen of ongelezen

apikeys-tool-mail-move-desc = Verplaats één bericht naar een mailbox op map-ID.

apikeys-tool-mail-move-label = Bericht verplaatsen

apikeys-tool-mail-smart-archive-desc = Verplaats één bericht naar een beoordeelde Smart Archive-bestemming.

apikeys-tool-mail-smart-archive-label = Pas Slim Archief toe

apikeys-tool-mail-smart-archive-preview-desc = Stel bestemmingen voor uit de recente archiefgeschiedenis.

apikeys-tool-mail-smart-archive-preview-label = Bekijk een voorbeeld van slim archief

apikeys-tool-mailbox-settings-list-desc = Lees ondersteunde mailboxvoorkeuren, hun waardetypen en of ze kunnen worden gewijzigd.

apikeys-tool-mailbox-settings-list-label = Mailboxinstellingen lezen

apikeys-tool-mailbox-settings-write-desc = Update een ondersteunde voorkeur, zoals berichtvoorbeelden, citaatstijl of Smart Archive-gedrag.

apikeys-tool-mailbox-settings-write-label = Postbusinstellingen wijzigen

apikeys-tool-notes-list-desc = Lees de aantekeningen bij het account.

apikeys-tool-notes-list-label = Lijst notities

apikeys-tool-notes-write-desc = Maak of update één notitie. Geef een notitie-ID op om bij te werken.

apikeys-tool-notes-write-label = Bewaar notitie

apikeys-tool-notifications-list-desc = Lees meldingen van het meldingscentrum van het account.

apikeys-tool-notifications-list-label = Meldingen weergeven

apikeys-tool-notifications-mark-read-desc = Stel de leesstatus van één melding in.

apikeys-tool-notifications-mark-read-label = Melding markeren als gelezen

apikeys-tool-outbox-cancel-desc = Annuleer een in behandeling zijnde Outbox-inzending.

apikeys-tool-outbox-cancel-label = Annuleer lopende indiening

apikeys-tool-outbox-list-desc = Maak een lijst van in behandeling zijnde Outbox-inzendingen, inclusief vastgehouden e-mail.

apikeys-tool-outbox-list-label = Lijst openstaande inzendingen

apikeys-tool-outbox-release-desc = Geef een item vrij ter beoordeling en probeer het af te leveren.

apikeys-tool-outbox-release-label = Vastgehouden post vrijgeven

apikeys-tool-sensitive = Gevoelig

apikeys-tool-sent-list-desc = Geef berichten weer in de map Verzonden.

apikeys-tool-sent-list-label = Lijst met verzonden berichten

apikeys-tool-spam-list-desc = Geef berichten weer in de map Ongewenste berichten.

apikeys-tool-spam-list-label = Lijst met spam

apikeys-tool-spam-mark-desc = Markeer één bericht als spam en verplaats het naar Ongewenst.

apikeys-tool-spam-mark-label = Markeer als spam

apikeys-tool-spam-not-spam-desc = Wis de spammarkering, markeer één bericht als geen spam en verplaats het naar Inbox.

apikeys-tool-spam-not-spam-label = Markeer als geen spam

apikeys-tool-templates-delete-desc = Verwijder een persoonlijk antwoordsjabloon op ID.

apikeys-tool-templates-delete-label = Persoonlijke sjabloon verwijderen

apikeys-tool-templates-list-desc = Lees de antwoordsjablonen die beschikbaar zijn voor dit account.

apikeys-tool-templates-list-label = Lijstsjablonen

apikeys-tool-templates-personal-list-desc = Lees uw persoonlijke antwoordsjablonen.

apikeys-tool-templates-personal-list-label = Lees persoonlijke sjablonen

apikeys-tool-templates-replace-personal-desc = Bewaar een complete persoonlijke sjablooncollectie. Een lege verzameling ruimt het op.

apikeys-tool-templates-replace-personal-label = Vervang persoonlijke sjablonen

apikeys-tool-templates-write-desc = Bewaar een titel en hoofdtekst voor één persoonlijk antwoordsjabloon.

apikeys-tool-templates-write-label = Maak of bewerk een persoonlijk sjabloon

apikeys-tool-trash-empty-desc = Verwijder permanent maximaal 100 beoordeelde prullenbakberichten per oproep.

apikeys-tool-trash-empty-label = Prullenbak legen

apikeys-tool-trash-list-desc = Geef berichten weer in de map Prullenbak.

apikeys-tool-trash-list-label = Maak een lijst van verwijderde berichten

apikeys-tool-trash-move-desc = Verplaats één bericht naar de prullenbak.

apikeys-tool-trash-move-label = Verplaatsen naar prullenbak

apikeys-tool-trash-restore-desc = Verplaats één verwijderd bericht naar Inbox.

apikeys-tool-trash-restore-label = Herstellen uit de prullenbak

apikeys-tool-warning-archive = Verplaatst het bericht uit de huidige mappen. Bevestig de bestemming.

apikeys-tool-warning-calendar = Wijzigt agendagegevens. Bevestig eerst het evenement en de deelnemers.

apikeys-tool-warning-delete-folder = Verwijdert permanent een map en kan de berichten ervan verwijderen. Bevestig de map en of u de inhoud ervan wilt verwijderen.

apikeys-tool-warning-delete-mail = Verwijdert berichten permanent. Bevestig de exacte berichten voordat u de klant toestaat deze te verwijderen.

apikeys-tool-warning-delete-record = Verwijdert een accountrecord. Bevestig eerst het exacte item.

apikeys-tool-warning-export = Deelt contactgegevens met deze klant. Bevestig welke contacten u wilt exporteren.

apikeys-tool-warning-release = Kan vastgehouden e-mail naar u verzenden zonder verdere beoordeling. Vereist goedkeuring van de beheerder.

apikeys-tool-warning-settings = Verandert het gedrag van de mailbox. Bevestig de voorkeur en de nieuwe waarde ervan.

apikeys-tool-warning-share = Zet potentieel privé-inhoud in de wachtrij. Bevestig de ontvangers en wat ze zullen ontvangen.

apikeys-tool-warning-template-edit = Kan een persoonlijk sjabloon overschrijven. Bevestig eerst de sjabloon-ID en inhoud.

apikeys-tool-warning-templates = Vervangt al uw persoonlijke sjablonen. Bevestig de nieuwe collectie voordat u deze opslaat.

apikeys-tools-no-matches = Er zijn geen tools die overeenkomen met uw zoekopdracht.

apikeys-tools-search = Zoek een hulpmiddel

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = Onbeheerde verzending goedgekeurd
