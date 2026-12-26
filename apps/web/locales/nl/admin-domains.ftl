# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Configureer per maildomein hoe gebruikers verbinden en zich aanmelden.
domain-editor-create = Aanmaken en configureren
domain-editor-host = Host
domain-editor-port = Poort
domain-editor-tls = Verbindingsbeveiliging
domain-editor-implicit = TLS vanaf het begin van de verbinding
domain-editor-no-tls = Geen versleuteling
domain-editor-plaintext-warning = Deze verbinding verzendt referenties en e-mail zonder transportversleuteling.
domain-editor-auth = Authenticatie
domain-editor-password = Wachtwoord (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — nog niet ondersteund
domain-editor-private = Privénetwerkadressen toestaan voor { $protocol }
domain-editor-enabled = Ingeschakeld
domain-editor-disabled = Uitgeschakeld
domain-editor-preferred = Voorkeur
domain-editor-mode = Servermodus: { $mode } (ingesteld voor de hele server)
domain-editor-reload = Serverversie opnieuw laden
domain-editor-enable = Domein inschakelen
domain-editor-disable = Domein uitschakelen
domain-editor-clear-preferred = Voorkeursdomein wissen
domain-editor-set-preferred = Voorkeursdomein instellen
domain-editor-configure = { $name } configureren
domain-editor-upstream = Verbindingsinstellingen
domain-editor-jmap = JMAP-sessie-URL
domain-editor-mail-protocol = Protocol voor inkomende e-mail
domain-editor-default = Serverstandaard gebruiken
domain-editor-caldav-url = CalDAV-URL
domain-editor-carddav-url = CardDAV-URL
domain-editor-use-protocol = { $protocol } configureren
domain-editor-detect = Verbindingsinstellingen detecteren
domain-editor-proposal = Gevonden instellingen van { $source }. Controleer ze voordat u ze toepast.
domain-editor-oauth-warning = Deze provider vereist OAuth, dat bij deze verbindingsconfiguratie niet wordt ondersteund. Dit voorstel kan niet worden toegepast.
domain-editor-apply-proposal = Voorstel in de editor gebruiken
domain-editor-discovery = Detectiebeleid
domain-editor-discovery-off = Uit
domain-editor-discovery-request = Detecteren op verzoek van de beheerder
domain-editor-signin = Aanmeldbeleid
domain-editor-policy-help = Voer één adrespatroon per regel in. Regels uit de blokkeerlijst hebben voorrang.
domain-editor-allowlist = Toegestaanlijst
domain-editor-blocklist = Blokkeerlijst
domain-editor-preview = Wijzigingen controleren
domain-editor-preview-error = De server heeft geen voorbeeld van de wijzigingen geleverd. Er is niets opgeslagen.
domain-editor-saved = Domein bijgewerkt.
domain-editor-aliases = Domeinaliassen
domain-editor-aliases-help = Aliassen delen de configuratie van dit domein. Gebruikersnamen worden zoals ingevoerd naar de upstream-server gestuurd.
domain-editor-hosts = Toewijzingen van aanmeldhosts
domain-editor-hosts-help = Gebruikersnamen zonder domein op deze aanmeldhosts worden uitgebreid met dit maildomein.
domain-editor-add-aliases = Nieuwe domeinalias
domain-editor-add-hosts = Nieuwe aanmeldhost
domain-editor-remove-mapping = { $value } verwijderen
domain-editor-remove = Verwijderen
domain-editor-add = Toevoegen
domain-editor-review = Domeinwijzigingen toepassen?
domain-editor-review-help = De volgende instellingen voor { $name } worden gewijzigd. Bestaande serverinstellingen blijven van kracht totdat u ze toepast.
domain-editor-apply = Wijzigingen toepassen
domain-editor-change-upstream = Verbindingsinstellingen
domain-editor-change-settings = Detectiebeleid
domain-editor-change-allowlist = Toegestaanlijst voor aanmelden
domain-editor-change-blocklist = Blokkeerlijst voor aanmelden
domain-editor-confirm-delete = { $name } verwijderen?
domain-editor-confirm-disable = { $name } uitschakelen?
domain-editor-confirm-switch = Niet-opgeslagen wijzigingen negeren en een ander domein openen?
domain-editor-confirm-reload = Niet-opgeslagen wijzigingen negeren en opnieuw laden?
domain-editor-continue = Doorgaan
domain-editor-delete-help = Bij verwijderen worden de configuratie en toewijzingen van dit domein verwijderd. Domeinen die in gebruik zijn of als voorkeur zijn gemarkeerd, worden beschermd, tenzij u verwijderen expliciet afdwingt.
domain-editor-force = Verwijderen afdwingen, ook als dit domein de voorkeur heeft of aangemelde accounts bevat
domain-editor-stale = Dit domein is op de server gewijzigd. Uw concept blijft bewaard. Laad de serverversie opnieuw voordat u het nog eens probeert.
domain-editor-none = Geen
domain-editor-private-summary = privéadressen toegestaan
domain-editor-before = Voor
domain-editor-after = Na
domain-editor-diagnostics = Verbindings- en DNS-controles
domain-editor-probe-help = Tests gebruiken de opgeslagen verbindingsinstellingen. Er worden geen aanmeldreferenties of e-mail verzonden. Er zijn maximaal zes controles per minuut toegestaan.
domain-editor-save-before-probe = Pas uw concept toe of verwerp het voordat u de opgeslagen instellingen test.
domain-editor-test-connection = Opgeslagen verbindingen testen
domain-editor-test-dns = DNS controleren
domain-editor-probe-ran = Laatste verbindingscontrole: { $time }
domain-editor-no-endpoints = Er zijn geen domeinspecifieke eindpunten geconfigureerd. Deze controle test de serverstandaard niet.
domain-editor-reachable = Verbindingscontrole geslaagd
domain-editor-unreachable = Verbindingscontrole mislukt
domain-editor-tls-unavailable = TLS-details van de peer niet beschikbaar
domain-editor-cert-expiry = Certificaat verloopt op { $date } (nog { $days } dagen).
domain-editor-capabilities = Gemelde mogelijkheden
domain-editor-dns-absent = Er zijn geen overeenkomende DNS-records gevonden.
domain-editor-srv-order = prioriteit { $priority }, gewicht { $weight }
domain-editor-blocked-title = Accounts geblokkeerd door ontbrekende verbindingsinstellingen
domain-editor-blocked-count = Voor { $count } accounts is een domeinconfiguratie nodig voordat ze zich kunnen aanmelden.
domain-editor-blocked-domain-count = { $count } betrokken accounts
domain-editor-import-host = Eerder gebruikte server: { $host }
domain-editor-upstream-choices = Eerder geconfigureerde JMAP-oorsprongen
domain-editor-choose-upstream = Kies een oorsprong om te controleren
domain-editor-back-list = Terug naar domeinen
domain-editor-pages = Pagina's voor domeinconfiguratie
domain-page-overview = Overzicht
domain-page-connections = Verbindingen en detectie
domain-page-policy = Aanmeldbeleid
domain-page-aliases = Domeinaliassen
domain-page-hosts = Aanmeldhostnamen
domain-page-diagnostics = Diagnostiek
domain-editor-overview-help = Open een configuratiepagina om verbindingen, authenticatie, toegangsregels of domeintoewijzingen te wijzigen. Elke verbinding heeft een eigen editor.
domain-list-edit = Bewerken
domain-list-clone = Klonen
domain-clone-help = Kopieer verbindingen, detectie-instellingen en aanmeldregels naar een nieuw, uitgeschakeld domein. Domeinaliassen, aanmeldhostnamen en de toewijzing als voorkeursdomein blijven bij het origineel. Controleer het nieuwe domein voordat u het inschakelt.
domain-list-quick-add = Snel toevoegen
domain-list-guided-add = Begeleid toevoegen
domain-list-search = Een domein zoeken
domain-list-no-match = Geen domeinen komen overeen met deze zoekopdracht.
domain-list-status = Status
domain-list-connections = Verbindingen
domain-list-actions = Acties
domain-list-connections-enabled = Ingeschakelde verbindingen ({ $active } van { $total })
domain-list-actions-for = Acties voor { $name }
domain-policy-how-title = Hoe deze regels de toegang bepalen
domain-policy-how = Deze regels bepalen het aanmelden bij mailboxen voor dit domein. De mailservice moet de referenties eerst accepteren. Een uitgeschakeld domein weigert aanmelden; anders wint elke overeenkomende regel uit de blokkeerlijst, ook als een regel uit de toegestaanlijst eveneens overeenkomt.
domain-policy-pattern-title = Adrespatronen en voorbeelden
domain-policy-patterns = Voer één e-mailadres of patroon per regel in. Bij het vergelijken wordt hoofdlettergebruik genegeerd. Gebruik * voor elke reeks tekens: alice@example.com komt overeen met één adres, *@example.com met dat domein en sales*@example.com met adressen die met sales beginnen. Dit zijn eenvoudige jokertekenpatronen, geen reguliere expressies; ? heeft geen speciale betekenis.
domain-policy-empty-title = Wat lege lijsten betekenen
domain-policy-empty = Een lege toegestaanlijst voegt geen adresbeperking toe. Zodra er een regel in staat, moet een adres overeenkomen met minstens één regel uit de toegestaanlijst. Een lege blokkeerlijst blokkeert geen extra adressen. Deze lijsten omzeilen nooit uitgeschakelde accounts of andere aanmeldbeveiligingen.
domain-policy-alias-title = Aliassen en gebruikersnamen zonder domein
domain-policy-alias = Aliasadressen worden vergeleken via hun bovenliggende domein: alice@alias.example wordt gecontroleerd als alice@parent.example. Gebruikersnamen zonder domein worden uitgebreid met de geconfigureerde toewijzing van aanmeldhosts of het voorkeursdomein. Deze beleidscontroles wijzigen de notatie van de authenticatienaam voor de mailbackend niet.
domain-policy-limits-title = Bereik, opslaan en probleemoplossing
domain-policy-limits = Dit zijn adresregels, geen toegestaanlijsten voor IP's of hostnamen, en ze verlenen geen beheerderstoegang. Controleer en pas wijzigingen toe om ze op te slaan. Een weigering kan nog steeds als ongeldige referenties verschijnen wanneer gedetailleerde weigeringsmeldingen zijn uitgeschakeld. Gebruik de aanmeldlogboeken om beleidsafwijzing te onderscheiden van fouten bij provider, netwerk of authenticatie. Landenbeleid, beperkingen op bron-IP, vertraging bij nieuwe pogingen en aanvullende authenticatie blijven aparte controles.
domain-alias-new = Alias toevoegen
domain-alias-edit = Alias bewerken
domain-alias-clone = Alias klonen
domain-alias-name = Aliasdomein
domain-alias-editor-help = Aliassen erven de configuratie van het bovenliggende domein. Voer de volledige aliasdomeinnaam in. Bij bewerken wordt de alias atomair hernoemd; bij klonen wordt een extra alias voor hetzelfde bovenliggende domein gemaakt.
domain-alias-forbidden = U hebt geen toestemming om domeinaliassen te wijzigen.

domain-overview-accounts = Verbonden accounts

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Bijlage-instellingen openen

domain-attachments-scope = Test de opgeslagen server- en domeinkoppelingsregels voor { $domain }. Afzonderlijke postvakoverschrijvingen vallen buiten deze preview.

domain-login-test-address = Postbus adres

domain-login-test-address-invalid = Voer een volledig mailboxadres in dit domein of een van de geconfigureerde aliassen in.

domain-login-test-checking = Inloggen testen...

domain-login-test-egress = Uitgaande verbindingen

domain-login-test-ews-grants = Controleer of bridge-ews is goedgekeurd, ingeschakeld en toegang heeft tot zowel het net als de account-backend.

domain-login-test-ews-missing = De EWS-bridge is niet geregistreerd. Een beheerder moet bridge-ews registreren, goedkeuren en netwerk- en account-backend-toegang verlenen voordat deze wordt ingeschakeld.

domain-login-test-ews-policy = EWS-beleid herzien

domain-login-test-ews-register = EWS-bridge registreren

domain-login-test-ews-review = Controleer de EWS-bridge, machtigingen voor de mailboxfunctie en uitgaande toegang tot Exchange. Vraag een beheerder als u geen toegang heeft.

domain-login-test-failed = De { $protocol }-server heeft de authenticatiecontrole niet voltooid.

domain-login-test-features = Functiemachtigingen

domain-login-test-help = Controleer een wachtwoord met behulp van de opgeslagen upstream voor dit domein. Hiermee wordt de gecodeerde IMAP, POP3, JMAP of EWS-authenticatie getest. De controle maakt geen Mailwoman-account of sessie aan en slaat geen wachtwoord op.

domain-login-test-password = Upstream-wachtwoord

domain-login-test-policy = { $protocol } authenticatie is geweigerd door het huidige beleid.

domain-login-test-rejected = De { $protocol }-server heeft de inloggegevens afgewezen.

domain-login-test-run = Inloggen testen

domain-login-test-success = De { $protocol }-server accepteerde de inloggegevens in { $ms } ms.

domain-login-test-timeout = De { $protocol }-server reageerde niet op tijd.

domain-login-test-title = Test een accountaanmelding

domain-login-test-tls = { $protocol } kan geen vertrouwde TLS-verbinding tot stand brengen.

domain-login-test-unavailable = Bewaar een ondersteunde e-mailbackend voor dit domein en schakel deze in voordat u de aanmelding ervan test.

domain-login-test-unsupported = Deze { $protocol }-configuratie ondersteunt geen beveiligde wachtwoordcontrole.
