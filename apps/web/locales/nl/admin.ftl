# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: admin. Source: ../en/admin.ftl

# -- Shell / nav -------------------------------------------------------------
admin-brand = Mailwoman-beheer
admin-nav = Beheeronderdelen
admin-sign-out = Uitloggen
admin-nav-domains = Domeinen
admin-nav-users = Gebruikers
admin-nav-integrations = Integraties
admin-nav-observability = Monitoring
admin-nav-plugins = Plug-ins
admin-nav-assist = AI-assistent
admin-nav-sso = Eenvoudig sign-on
admin-nav-servermeta = Servermetadata
admin-nav-rethread = Onderhoud
admin-nav-2fa = Tweestapsverificatie vereisen

# Shared admin actions / states
admin-delete = Verwijderen
admin-revoke = Intrekken
admin-remove = Verwijderen
admin-saved = Opgeslagen.

# -- Sign-in gate (separate admin session) -----------------------------------
admin-login-form = Inloggen als beheerder
admin-login-session-ended = Uw beheersessie is beëindigd. Log opnieuw in.
admin-login-username = Gebruikersnaam beheerder
admin-login-password = Wachtwoord
admin-login-sign-in = Inloggen
admin-login-signing-in = Inloggen…
admin-login-invalid = Ongeldige inloggegevens voor beheerder
admin-login-unreachable = Kan de server niet bereiken

# -- Domains -----------------------------------------------------------------
admin-domains-title = Domeinen
admin-domains-load-error = Kan de domeinen niet laden
admin-domains-save-error = Kan het domein niet opslaan
admin-domains-delete-error = Kan het domein niet verwijderen
admin-domains-add = Domein toevoegen
admin-domains-name = Domeinnaam
admin-domains-name-placeholder = example.com
admin-domains-note = Een domein wordt op naam geregistreerd. Geregistreerde namen worden aangeboden op het scherm Tweestapsverificatie vereisen wanneer een regel voor één domein geldt. Het registreren van een domein stuurt geen mail door en filtert geen mail.
admin-domains-save = Domein opslaan
admin-domains-empty = Nog geen domeinen.
admin-domains-delete-for = { $name } verwijderen

# -- Users -------------------------------------------------------------------
admin-users-title = Gebruikers
admin-users-load-error = Kan de gebruikers niet laden
admin-users-provision-error = Kan de gebruiker niet inrichten
admin-users-flag-error = Kan de markering niet bijwerken
admin-users-revoke-error = Kan de sessies niet intrekken
admin-users-provision = Gebruiker inrichten
admin-users-username = Gebruikersnaam
admin-users-domain = Domein
admin-users-domain-placeholder = example.com
admin-users-quota-bytes = Quotum in bytes (0 = onbeperkt)
admin-users-quota-msgs = Quotum in berichten (0 = onbeperkt)
admin-users-empty = Nog geen gebruikers.
admin-users-col-account = Account
admin-users-col-quota = Quotum (bytes/berichten)
admin-users-col-zeroaccess = Zero-access
admin-users-col-flags = Markeringen
admin-users-col-sessions = Sessies
admin-users-zeroaccess-for = Zero-access voor { $account }
admin-users-zeroaccess-help = Alleen een registratie. Zero-access-opslag wordt door de gebruiker zelf aan- en uitgezet, in de eigen instellingen, met de eigen sleutel. Dit vakje aanvinken versleutelt de opgeslagen mail van het account niet, en het uitvinken ontsleutelt die niet.
admin-users-disable-for = { $account } uitschakelen
admin-users-disabled = uitgeschakeld
admin-users-disabled-help = Blokkeert het inloggen en beëindigt elke open sessie van dit account. De API-sleutels en tokens ervan worden geweigerd. Dit schakelt de mailbox op de mailserver niet uit: andere mailprogramma's kunnen er nog bij totdat u hem daar ook uitschakelt.
admin-users-force-change-for = Wachtwoordwijziging afdwingen voor { $account }
admin-users-force-change = wijziging afdwingen
admin-users-force-change-help = De gebruiker wordt vastgehouden op een scherm om het wachtwoord te wijzigen, bij de volgende keer inloggen en in sessies die al open zijn, en kan pas bij de mail als de wijziging lukt. Hiervoor is een werkende backend voor wachtwoordwijziging nodig (MW_PASSWD_BACKEND). Zonder backend kan de wijziging niet lukken en blijft de gebruiker op dat scherm totdat u dit vakje uitvinkt.
admin-users-revoke-for = Sessies intrekken voor { $account }

# -- Integrations ------------------------------------------------------------
admin-integrations-title = Integraties
admin-integrations-load-error = Kan de integraties niet laden
admin-integrations-revoke-error = Kan de sleutel niet intrekken
admin-integrations-ldap = LDAP-/GAL-directory
admin-integrations-nextcloud = Nextcloud-koppeling
admin-integrations-active = Actief
admin-integrations-configured = Geconfigureerd
admin-integrations-not-configured = Niet geconfigureerd
admin-integrations-unknown = Status onbekend
admin-integrations-config-note = “Geconfigureerd” betekent dat deze installatie instellingen voor de integratie heeft: een ingeschakelde LDAP-directoryvermelding in de database, of de drie omgevingsvariabelen MW_NEXTCLOUD_*. Beide worden gelezen wanneer de server start. Het betekent niet dat er contact met de externe dienst is gemaakt of dat die bereikbaar is.
admin-integrations-webhooks = Webhooks
admin-integrations-webhooks-empty = Geen webhooks geregistreerd.
admin-integrations-keys = API- en MCP-sleutels
admin-integrations-keys-empty = Geen sleutels uitgegeven.
admin-integrations-col-prefix = Prefix
admin-integrations-col-account = Account
admin-integrations-col-scopes = Reikwijdte
admin-integrations-col-status = Status
admin-integrations-status-revoked = ingetrokken
admin-integrations-status-active = actief
admin-integrations-revoke-key = Sleutel { $prefix } intrekken
admin-integrations-col-unattended = Onbeheerd verzenden
admin-integrations-unattended-not-requested = Niet aangevraagd
admin-integrations-unattended-requested = Aangevraagd, niet goedgekeurd
admin-integrations-unattended-approved = Goedgekeurd
admin-integrations-unattended-approve = Goedkeuren
admin-integrations-unattended-withdraw = Intrekken
admin-integrations-unattended-approve-key = Onbeheerd verzenden goedkeuren voor sleutel { $prefix }
admin-integrations-unattended-withdraw-key = Goedkeuring van onbeheerd verzenden intrekken voor sleutel { $prefix }
admin-integrations-unattended-approve-title = Onbeheerd verzenden goedkeuren voor deze sleutel?
admin-integrations-unattended-withdraw-title = De goedkeuring voor deze sleutel intrekken?
admin-integrations-unattended-owner = Eigenaar: { $account }
admin-integrations-unattended-key = Sleutel: { $prefix }
admin-integrations-unattended-scope = Rechten: { $permissions }. MCP-tools: { $tools }.
admin-integrations-unattended-scope-unreadable = De reikwijdte van deze sleutel kon niet worden gelezen.
admin-integrations-scope-read = lezen
admin-integrations-scope-send = verzenden
admin-integrations-scope-delete = verwijderen
admin-integrations-scope-mail = mail
admin-integrations-scope-pim = agenda, taken, notities en contacten
admin-integrations-scope-none = geen
admin-integrations-unattended-approve-meaning = Berichten die met deze sleutel via MCP worden verzonden, worden verstuurd zonder dat een persoon ze vrijgeeft.
admin-integrations-unattended-withdraw-meaning = Een verzending met deze sleutel via MCP wordt geweigerd totdat de sleutel opnieuw is goedgekeurd. Het bericht wordt niet verstuurd en niet in de Outbox van de eigenaar geplaatst.
admin-integrations-unattended-approve-effect = De goedkeuring geldt direct, vanaf de volgende verzending met de sleutel. Een herstart is niet nodig.
admin-integrations-unattended-withdraw-effect = De intrekking geldt direct: vanaf de volgende verzending verzendt de sleutel niet meer onbeheerd. Een herstart is niet nodig.
admin-integrations-unattended-cancel = Annuleren
admin-integrations-unattended-saving = Opslaan…
admin-integrations-unattended-approved-done = Onbeheerd verzenden goedgekeurd voor sleutel { $prefix }. Dit geldt nu.
admin-integrations-unattended-withdrawn-done = Goedkeuring ingetrokken voor sleutel { $prefix }. Deze sleutel verzendt niet meer onbeheerd.
admin-integrations-unattended-error-gone = Sleutel { $prefix } bestaat niet meer of is ingetrokken. Er is niets gewijzigd.
admin-integrations-unattended-error-conflict = Sleutel { $prefix } is ingetrokken of de eigenaar heeft geen onbeheerd verzenden aangevraagd. Er is niets goedgekeurd.
admin-integrations-unattended-error = Kan de goedkeuring voor sleutel { $prefix } niet wijzigen.

# -- Observability -----------------------------------------------------------
admin-obs-title = Monitoring
admin-obs-load-error = Kan de monitoringgegevens niet laden
admin-obs-export-error = Kan het auditlogboek niet exporteren
admin-obs-ban-add-error = Kan de blokkade niet toevoegen
admin-obs-unban-error = Kan de blokkade niet verwijderen
admin-obs-telemetry-note = Logging en telemetrie worden hier niet ingesteld. Het logfilter (MW_LOG), de OTLP-collector (MW_OTLP_ENDPOINT) en het metrics-endpoint (MW_METRICS_TOKEN) worden bij het starten uit de omgeving van de server gelezen.
admin-obs-audit = Auditlogboek
admin-obs-export = JSONL exporteren
admin-obs-audit-empty = Geen auditvermeldingen.
admin-obs-col-time = Tijd
admin-obs-col-actor = Uitvoerder
admin-obs-col-action = Actie
admin-obs-col-target = Doel
admin-obs-bans = Inlogmonitor / blokkeerlijst
admin-obs-bans-note = Deze lijst is een registratie. Mailwoman weigert geen verbindingen van de adressen erop, en een vermelding heeft geen effect op het inloggen. Elke mislukte beheerders-inlogpoging schrijft een regel naar het serverlogboek waarop een fail2ban-jail kan reageren, en vijf mislukte pogingen vanaf één adres voegen dat adres hier toe. Het blokkeren gebeurt door die jail of door uw firewall.
admin-obs-ban-add = Blokkade toevoegen
admin-obs-ban-ip = IP-adres
admin-obs-ban-reason = Reden
admin-obs-ban-btn = IP blokkeren
admin-obs-bans-empty = Geen actieve blokkades.
admin-obs-unban-for = Blokkade van { $ip } opheffen
admin-obs-unban-btn = Blokkade opheffen

# -- Plugins (§22) -----------------------------------------------------------
# NB: the unsigned-plugin banner copy is a FROZEN, exported const (UNSIGNED_BANNER
# in Plugins/index.tsx) referenced by tests and the security model — not localised.
admin-plugins-title = Plug-ins
admin-plugins-intro = Engine-plug-ins draaien in een WebAssembly-sandbox met rechtencontrole. Keur een plug-in goed voordat hij kan worden ingeschakeld, en geef alleen de rechten die hij nodig heeft.
admin-plugins-empty = Er zijn geen plug-ins geregistreerd.
admin-plugins-signed = Ondertekend
admin-plugins-unsigned = Niet ondertekend
admin-plugins-approved = Goedgekeurd
admin-plugins-enabled = Ingeschakeld
admin-plugins-approve = Goedkeuren
admin-plugins-enable = Inschakelen
admin-plugins-disable = Uitschakelen
admin-plugins-net = net: { $hosts }
admin-plugins-limits = limieten: { $memory } MiB · { $deadline } ms
admin-plugins-limits-fuel = limieten: { $memory } MiB · { $deadline } ms · { $fuel } fuel
admin-plugins-allow-unsigned-for = Niet-ondertekende plug-in { $name } toestaan
admin-plugins-allow-unsigned = Deze niet-ondertekende plug-in laten draaien
admin-plugins-version = v{ $version }

# -- Third-party plugin allowlist (§7.2 / t15 26.15) -------------------------
# The trust surface for loading non-first-party components. An operator drops a
# <id>.wasm into the third-party plugin directory; the server computes its SHA-256
# and shows it here. An admin approves that exact digest to let it load — nothing
# else does. Copy is factual: this is a security action, neither alarmist nor
# reassuring-marketing.
admin-allowlist-title = Toegangslijst voor plug-ins van derden
admin-allowlist-intro = Een component van derden (niet van het project zelf) wordt pas geladen nadat een beheerder de exacte SHA-256-digest ervan heeft goedgekeurd. De digest hieronder berekent de server over de bytes van de component op schijf; goedkeuren legt precies die bytes vast. Eigen componenten zijn in de build vastgelegd en worden hier niet beheerd.
admin-allowlist-load-error = Kan de toegangslijst voor plug-ins niet laden.
admin-allowlist-present-heading = Componenten op schijf
admin-allowlist-present-empty = Er zijn geen componenten van derden aanwezig. Plaats een component in de map voor plug-ins van derden zodat hij hier verschijnt.
admin-allowlist-digest-label = Berekende SHA-256
admin-allowlist-status-approved = Goedgekeurd
admin-allowlist-status-pending = Niet goedgekeurd
admin-allowlist-status-firstparty = Eigen component
# A component approved by digest without a signature is expected — a neutral note,
# not a warning. The digest pin is what authorizes loading.
admin-allowlist-unsigned-note = Toegelaten via vastgelegde digest. Deze component heeft geen handtekening; de goedkeuring vertrouwt precies de bytes waarvan de digest wordt getoond, wat de verwachte situatie is voor een component die op deze manier is goedgekeurd.
# High-power capabilities are refused to third-party plugins at grant time by the
# server, regardless of admin action. Surfaced so an admin is not surprised by a
# rejected grant.
admin-allowlist-highpower-note = Krachtige rechten ({ $caps }) kunnen niet aan een plug-in van derden worden toegekend. De server weigert ze ongeacht de goedkeuring; ze zijn alleen beschikbaar voor eigen componenten.
admin-allowlist-firstparty-note = Deze id komt overeen met een eigen component. De vastlegging van de eigen component gaat altijd voor, dus deze id kan niet als component van derden worden goedgekeurd.
admin-allowlist-approve = Digest goedkeuren
admin-allowlist-approve-for = Digest goedkeuren voor { $id }
admin-allowlist-revoke = Intrekken
admin-allowlist-revoke-for = Vastlegging intrekken voor { $id }
admin-allowlist-uninstall = Verwijderen
admin-allowlist-uninstall-for = { $id } verwijderen
admin-allowlist-pins-heading = Goedgekeurde en ingetrokken vastleggingen
admin-allowlist-pins-empty = Geen vastleggingen geregistreerd.
admin-allowlist-pin-approved-by = Goedgekeurd door { $by } op { $at }
admin-allowlist-pin-revoked = Ingetrokken
admin-allowlist-cancel = Annuleren

# Approve confirmation (shows the exact digest being trusted).
admin-allowlist-approve-title = Deze component goedkeuren om te laden?
admin-allowlist-approve-detail = Goedkeuren legt precies de bytes vast waarvan de SHA-256 hieronder wordt getoond. Na goedkeuring worden voor deze id alleen bytes geladen die met deze digest overeenkomen; elke wijziging aan de component levert een andere digest op en wordt pas weer geladen na een nieuwe goedkeuring. Goedkeuring kent op zichzelf geen rechten toe.
admin-allowlist-approve-confirm = Digest goedkeuren

# Revoke confirmation.
admin-allowlist-revoke-title = Deze vastlegging intrekken?
admin-allowlist-revoke-detail = Intrekken verwijdert de goedkeuring voor deze digest en schakelt de plug-in uit. Dit geldt bij de volgende keer laden; een instantie die al draait, wordt tot dan niet gestopt.
admin-allowlist-revoke-confirm = Vastlegging intrekken

# Uninstall confirmation (clear about what it deletes).
admin-allowlist-uninstall-title = Deze plug-in verwijderen?
admin-allowlist-uninstall-detail = Verwijderen wist de opgeslagen sleutel/waarde-gegevens van de plug-in voor elk account, verwijdert de vastleggingen in de toegangslijst en schakelt de plug-in uit. Het componentbestand op schijf wordt niet gewist; het kan later opnieuw worden goedgekeurd.
admin-allowlist-uninstall-confirm = Plug-in verwijderen

# -- Single sign-on: OIDC + SAML login backends (t9, §18.3) -------------------
admin-sso-title = Eenvoudig sign-on
admin-sso-intro = Configureer OIDC- en SAML 2.0-inlogbackends. Ingeschakelde backends verschijnen als knoppen “Inloggen met…” op het inlogscherm van de mailbox, voor de hele installatie of voor één domein.
admin-sso-add = Een inlogbackend toevoegen
admin-sso-edit = Bewerken
admin-sso-create = Backend toevoegen
admin-sso-update = Wijzigingen opslaan
admin-sso-cancel = Annuleren
admin-sso-empty = Geen SSO-backends geconfigureerd.
admin-sso-load-error = Kan de SSO-backends niet laden.
admin-sso-save-error = Kan de backend niet opslaan.
admin-sso-delete-error = Kan de backend niet verwijderen.

# Common fields
admin-sso-id = Backend-id
admin-sso-id-placeholder = corp-oidc
admin-sso-display-name = Weergavenaam
admin-sso-display-name-placeholder = Inloggen met Acme SSO
admin-sso-kind = Protocol
admin-sso-kind-oidc = OIDC
admin-sso-kind-saml = SAML 2.0
admin-sso-scope = Bereik
admin-sso-scope-deployment = Hele installatie
admin-sso-scope-domain = Eén domein
admin-sso-domain = Domein
admin-sso-domain-placeholder = example.org
admin-sso-enabled = Ingeschakeld
admin-sso-first-login = Beleid bij eerste keer inloggen
admin-sso-policy-allowlist = Toegangslijst (onbekende gebruikers weigeren)
admin-sso-policy-autocreate = Accounts automatisch aanmaken bij eerste keer inloggen

# OIDC fields
admin-sso-issuer = Issuer-URL
admin-sso-issuer-placeholder = https://idp.example.org/realms/acme
admin-sso-client-id = Client-id
admin-sso-client-secret = Clientgeheim
admin-sso-secret-unchanged = Leeg laten om het opgeslagen geheim te behouden
admin-sso-redirect = Redirect-URL
admin-sso-scopes = Scopes
admin-sso-metadata = SP-metadata

# SAML fields
admin-sso-sp-entity-id = SP-entity-id
admin-sso-acs-url = ACS-URL
admin-sso-idp-metadata-url = URL van IdP-metadata
admin-sso-idp-metadata-url-placeholder = https://idp.example.org/saml/metadata
admin-sso-idp-metadata-xml = XML van IdP-metadata
admin-sso-idp-metadata-xml-placeholder = Plak de XML van de IdP-metadata, of gebruik de URL hierboven
admin-sso-idp-sso-url = SSO-URL van de IdP
admin-sso-idp-slo-url = Uitlog-URL (SLO) van de IdP
admin-sso-idp-certs = Ondertekeningscertificaten van de IdP (PEM)
admin-sso-idp-certs-placeholder = Eén PEM-certificaat per blok, gescheiden door een lege regel
admin-sso-nameid-format = NameID-indeling
admin-sso-want-signed = Ondertekende assertions vereisen
admin-sso-want-encrypted = Versleutelde assertions vereisen

# Claim map
admin-sso-claims = Claimtoewijzing
admin-sso-claim-email = E-mailclaim
admin-sso-claim-username = Gebruikersnaamclaim
admin-sso-claim-display = Weergavenaamclaim
admin-sso-claim-groups = Groepenclaim

# List row
admin-sso-badge-enabled = Ingeschakeld
admin-sso-badge-disabled = Uitgeschakeld
admin-sso-enable = Inschakelen
admin-sso-disable = Uitschakelen
admin-sso-delete = Verwijderen
# `name` is the backend's admin-set display name.
admin-sso-enable-for = { $name } inschakelen
admin-sso-disable-for = { $name } uitschakelen
admin-sso-delete-for = { $name } verwijderen

# -- Server metadata editor (t14, RFC 5464 annotations under /admin) ----------
# The editor body (entry list, add form) reuses the servermeta.ftl catalog; these
# ids cover only the admin wrapper (account picker + framing).
admin-servermeta-title = Servermetadata
admin-servermeta-intro = Bekijk en bewerk RFC 5464-serverannotaties voor een ingericht account. Wijzigingen worden rechtstreeks naar de mailserver geschreven, die bepaalt of het account ze mag instellen.
admin-servermeta-account = Account
admin-servermeta-select-option = Selecteer een account…
admin-servermeta-select-prompt = Selecteer een account om de serverannotaties ervan te bekijken en te bewerken.
admin-servermeta-load-error = Kan de lijst met accounts niet laden.
admin-servermeta-no-accounts = Er zijn geen accounts ingericht.

# -- Re-thread mailbox: one-shot JWZ backfill (t14, admin opt-in) --------------
# Keys are disjoint from admin-servermeta-* (E4) — additive. This drives the
# admin-gated POST /admin/maintenance/rethread; the action is non-destructive by
# default and never fires without the explicit confirmation below.
admin-rethread-title = Gesprekken in mailbox opnieuw groeperen
admin-rethread-intro = Voert de gespreksgroepering (JWZ) opnieuw uit over de opgeslagen mail van een ingericht account en bepaalt de groepering van gesprekken opnieuw. Dit is een eenmalige onderhoudsactie, niet iets dat automatisch draait.
admin-rethread-account = Account
admin-rethread-select-option = Selecteer een account…
admin-rethread-no-accounts = Er zijn geen accounts ingericht.
admin-rethread-load-error = Kan de lijst met accounts niet laden.
admin-rethread-run = Gesprekken opnieuw groeperen
admin-rethread-confirm-title = Gesprekken in deze mailbox opnieuw groeperen?
admin-rethread-confirm-warning = Opnieuw groeperen bepaalt de gespreksgroepering voor dit account opnieuw. Bestaande gesprekken kunnen worden samengevoegd of gesplitst, en gebruikers kunnen gesprekken anders gegroepeerd zien.
admin-rethread-confirm-detail = Dit is een eenmalige onderhoudsactie. Ze wordt nu één keer uitgevoerd; opnieuw uitvoeren is veilig en er wordt geen mail verwijderd.
admin-rethread-confirm = Gesprekken opnieuw groeperen
admin-rethread-running = Opnieuw groeperen…
admin-rethread-cancel = Annuleren
admin-rethread-summary = { $messages } bericht(en) opnieuw gegroepeerd in { $threads } gesprek(ken) over { $accounts } account(s); { $reassigned } bericht(en) naar een ander gesprek verplaatst.
admin-rethread-error = Het opnieuw groeperen is mislukt. Als de server het verzoek heeft geweigerd, is er geen gespreksgroepering gewijzigd; controleer de serverlogboeken en probeer het opnieuw.

# -- Search index: status and rebuild (t28-e13) --------------------------------
# GET /admin/maintenance/search-index and POST /admin/maintenance/reindex.
admin-searchindex-title = Zoekindex
admin-searchindex-intro = Zoeken gebruikt een index die uit de opgeslagen mail is opgebouwd. De server bouwt die bij het starten opnieuw op als ze niet overeenkomt met de opgeslagen mail. Mail van zero-access-accounts wordt niet geïndexeerd, dus zoeken vindt niets voor die accounts.
admin-searchindex-count = { $documents } van { $messages } opgeslagen bericht(en) zijn geïndexeerd.
admin-searchindex-on-disk = De index wordt op schijf bewaard.
admin-searchindex-in-memory = De index wordt in het geheugen bewaard en bij elke start van de server opnieuw opgebouwd.
admin-searchindex-progress = Er loopt een herbouw: { $done } van { $total } bericht(en) klaar.
admin-searchindex-run = Zoekindex opnieuw opbouwen
admin-searchindex-running = Opnieuw opbouwen…
admin-searchindex-summary = { $messages } opgeslagen bericht(en) gelezen in { $accounts } account(s): { $indexed } geïndexeerd, { $removed } uit de index verwijderd, { $failed } konden niet worden gelezen. { $zeroAccess } zero-access-account(s) niet geïndexeerd.
admin-searchindex-busy = Er loopt al een herbouw. Wacht tot die klaar is.
admin-searchindex-error = De herbouw is mislukt. De index behoudt wat erin stond; controleer de serverlogboeken en probeer het opnieuw.
admin-searchindex-status-error = Kan de status van de zoekindex niet lezen.
admin-searchindex-unavailable = Deze server draait in proxymodus en heeft geen zoekindex.

# -- Require two-factor policy (DQ2, t16 26.16) ------------------------------
# The require-2FA policy (global / per-domain). Any user may enrol a factor on
# their own; this panel governs where a second factor is REQUIRED. A required but
# not-yet-enrolled account is prompted to enrol on its next sign-in.
admin-2fa-title = Tweestapsverificatie vereisen
admin-2fa-intro = Vereis een tweede factor (passkey of authenticator-app) bij het inloggen. Elke gebruiker kan zelf een factor instellen; als u het hier vereist, moeten accounts binnen het bereik bij de volgende keer inloggen een factor instellen.
admin-2fa-load-error = Kan het beleid voor tweestapsverificatie niet laden.
admin-2fa-save-error = Kan het beleid voor tweestapsverificatie niet opslaan.
admin-2fa-global = Tweestapsverificatie vereisen voor de hele installatie
admin-2fa-global-label = Tweestapsverificatie vereisen voor de hele installatie
admin-2fa-global-note = Als dit aan staat, moet elk account een tweede factor hebben. Met een regel per domein hieronder kunt u het ook voor één domein vereisen zonder het overal te vereisen.
admin-2fa-domains-heading = Vereisten per domein
admin-2fa-domains-empty = Geen vereisten per domein ingesteld.
admin-2fa-col-domain = Domein
admin-2fa-col-require = Vereist
admin-2fa-require-for = Tweestapsverificatie vereisen voor { $domain }
admin-2fa-add-domain = Domein
admin-2fa-add-domain-placeholder = example.com
admin-2fa-add-require = Tweestapsverificatie vereisen voor dit domein
admin-2fa-add-require-label = Tweestapsverificatie vereisen voor dit domein
admin-2fa-add-save = Domeinregel toevoegen

# -- Egress proxy routes (26.20 t22-e16) -------------------------------------
admin-nav-egress = Uitgaand verkeer
admin-egress-heading = Uitgaande proxyroutes
admin-egress-intro = Leidt de uitgaande opvragingen van de server via een HTTP CONNECT- of SOCKS5-proxy. Mailwoman past nog steeds zijn eigen adresbeleid toe: het lost elke naam zelf op, controleert elk adres en geeft de proxy alleen het adres. Een socks5h-route is de uitzondering: die geeft de proxy de naam om op te lossen, waardoor de adressen niet gecontroleerd kunnen worden, en opslaan vereist een uitdrukkelijke bevestiging.
admin-egress-empty = Geen routes geconfigureerd. Uitgaande verzoeken gaan rechtstreeks.
admin-egress-none-active = Er is geen route in gebruik. Uitgaande verzoeken gaan rechtstreeks. Een opgeslagen route draagt pas verkeer nadat uw “Deze route gebruiken” kiest.
admin-egress-in-use = Uitgaande verzoeken gebruiken de route “{ $id }”.
admin-egress-deactivate = Geen proxy meer gebruiken
admin-egress-activate = Deze route gebruiken
admin-egress-activate-for = Route { $id } gebruiken
admin-egress-activate-error = Kan niet overschakelen naar de route
admin-egress-deactivate-error = Kan het gebruik van de route niet stoppen
admin-egress-col-state = Status
admin-egress-state-active = In gebruik
admin-egress-state-inactive = Niet in gebruik
admin-egress-test-scope = Alleen de route die in gebruik is, kan worden getest. Een test haalt één vaste URL op via de route en meldt hoe ver die kwam; er wordt niets gewijzigd.
admin-egress-probe-url = Opgehaald: { $url }
admin-egress-load-error = Kan de uitgaande routes niet laden
admin-egress-save-error = Kan de route niet opslaan
admin-egress-delete-error = Kan de route niet verwijderen
admin-egress-invalid = Een id, een host en een poort groter dan nul zijn verplicht.
admin-egress-username-required = Een wachtwoord vereist een gebruikersnaam; zonder gebruikersnaam zou de route zich als niemand aanmelden.
admin-egress-col-id = Id
admin-egress-col-route = Route
admin-egress-col-username = Gebruikersnaam
admin-egress-col-credentials = Wachtwoord
admin-egress-col-plaintext = Onversleuteld
admin-egress-col-actions = Acties
admin-egress-cred-set = Ingesteld
admin-egress-cred-none = Geen
admin-egress-plaintext-on = Toegestaan
admin-egress-plaintext-off = Geweigerd
admin-egress-add-heading = Een route toevoegen
admin-egress-edit-heading = Route bewerken
admin-egress-id = Id
admin-egress-scheme = Schema
admin-egress-host = Host
admin-egress-port = Poort
admin-egress-username = Gebruikersnaam
admin-egress-password = Wachtwoord
admin-egress-password-unchanged = Leeg laten om het opgeslagen wachtwoord te behouden
admin-egress-allow-plaintext = Onversleutelde http-bestemmingen via deze route toestaan
admin-egress-allow-plaintext-note = Standaard uit. Een https-bestemming zorgt ervoor dat een proxy het verkeer dat hij doorgeeft niet kan lezen; als u http toestaat, ziet de proxy het wel.
admin-egress-test = Testen
admin-egress-testing = Testen…
admin-egress-test-failed = De test kon niet worden uitgevoerd, dus over deze route is niets bekend.
admin-egress-outcome-connected = Verbonden
admin-egress-outcome-auth-rejected = Aanmelding geweigerd
admin-egress-outcome-refused-by-policy = Geweigerd door beleid
admin-egress-outcome-dns-failed = Naam kon niet worden omgezet
admin-egress-outcome-unreachable = Onbereikbaar
admin-egress-outcome-origin-tls-failed = TLS naar bestemming mislukt
admin-egress-outcome-route-invalid = Route is niet geldig
admin-egress-outcome-unknown = Onbekend resultaat
admin-egress-stage-dns = gestopt bij het omzetten van de naam
admin-egress-stage-connect = gestopt bij het verbinden met de proxy
admin-egress-stage-tunnel = gestopt bij het openen van de tunnel
admin-egress-stage-origin = gestopt bij de bestemming
admin-egress-stage-unknown = gestopt in een onbekende fase
admin-egress-proxied-yes = Via de proxy gegaan
admin-egress-proxied-no = Niet via de proxy gegaan

# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-data-requests = Gegevensverzoeken
admin-nav-security-policy = Beveiligingsbeleid
admin-nav-oauth-clients = OAuth-clients
admin-obs-overview = Overzicht
admin-obs-telemetry-open = Operationele telemetrie configureren
admin-allowlist-col-component = Onderdeel
admin-allowlist-col-state = Status
admin-allowlist-col-approved = Goedgekeurd
admin-allowlist-approve-done = De digest van { $id } is goedgekeurd.
admin-allowlist-revoke-done = De pin van { $id } is ingetrokken en de plug-in is uitgeschakeld.
admin-allowlist-uninstall-done = { $id } is verwijderd.
admin-sso-col-name = Naam
admin-sso-col-state = Status
admin-sso-search = Providers zoeken
admin-sso-no-match = Geen enkele provider komt overeen met de zoekopdracht.
admin-sso-scope-for-domain = Domein { $domain }
admin-sso-config-unreadable = Onleesbare configuratie
admin-sso-config-unreadable-note = De opgeslagen configuratie van deze provider kon niet worden gelezen. Vul het formulier in en sla op om haar te vervangen.
admin-sso-not-found = Er bestaat geen aanmeldprovider met het id { $id }.
admin-sso-edit-title = Aanmeldprovider bewerken
admin-sso-enabled-done = { $name } staat aan.
admin-sso-disabled-done = { $name } staat uit.
admin-sso-deleted-done = { $name } is verwijderd.
admin-sso-disable-title = { $name } uitschakelen?
admin-sso-disable-body = De knop verdwijnt van de aanmeldpagina en niemand kan er nog mee aanmelden totdat hij weer wordt ingeschakeld. Accounts blijven behouden.
admin-sso-delete-title = { $name } verwijderen?
admin-sso-delete-body = De provider en het opgeslagen geheim worden verwijderd en niemand kan er nog mee aanmelden. Accounts die hiermee zijn gemaakt, blijven behouden.
admin-sso-err-required = { $field } is verplicht.
admin-sso-on = Aan
admin-sso-group-basics = Provider
admin-sso-id-help = Een kort id met kleine letters, cijfers en koppeltekens; het wordt onderdeel van de adressen van deze server voor de provider.
admin-sso-id-fixed = Het id kan niet veranderen omdat de provider de adressen van deze server erop baseert; verwijder de provider en voeg hem opnieuw toe om een ander id te gebruiken.
admin-sso-id-pattern = Gebruik kleine letters, cijfers en koppeltekens, beginnend met een letter of cijfer.
admin-sso-id-taken = Een andere provider gebruikt het id { $id } al.
admin-sso-display-name-help = De tekst van de knop op de aanmeldpagina.
admin-sso-kind-help = OpenID Connect voor providers zoals Keycloak, Entra ID of Google; SAML 2.0 voor providers die SAML-metadata publiceren.
admin-sso-scope-help = Hele implementatie toont de knop aan iedereen; één domein toont hem alleen voor adressen in dat domein.
admin-sso-domain-help = Het maildomein waarvan de aanmeldpagina deze provider toont.
admin-sso-domain-choose = Kies een domein
admin-sso-domain-invalid = Voer een domeinnaam in zoals example.org.
admin-sso-first-login-help = Wat er gebeurt wanneer iemand zich voor het eerst aanmeldt: geweigerd tenzij het account bestaat, of er wordt een account voor de persoon gemaakt.
admin-sso-enabled-help = Uit behoudt de instellingen maar haalt de knop van de aanmeldpagina.
admin-sso-authentik-saml = Stel in Authentik de ACS-URL in, gebruik de SP-entiteits-ID als Audience, kies POST en onderteken de assertions. Download de IdP-metadata via de onderstaande URL en importeer hier het XML-bestand. De URL wordt alleen ter referentie opgeslagen.
admin-sso-authentik-help = Pas toe voordat je het clientgeheim invoert. Stelt de uitgever en standaardscopes in en vereist een geverifieerd e-mailadres.
admin-sso-authentik-guide = Maak in Authentik een vertrouwelijke OAuth2/OIDC-provider aan. Selecteer een ondertekeningssleutel en de uitgeversmodus per provider. Registreer de onderstaande omleidings-URL met exacte overeenkomst.
admin-sso-authentik-address = Basis-URL van Authentik
admin-sso-authentik-slug = Slug van de toepassing
admin-sso-authentik-invalid = Voer de HTTPS-basis-URL in en een slug met alleen letters, cijfers, koppeltekens of onderstrepingstekens.
admin-sso-authentik-email = Vanaf Authentik 2025.10 is email_verified standaard false. Koppel deze claim aan de werkelijke verificatiestatus van de gebruiker.
admin-sso-authentik-apply = Authentik gebruiken
admin-sso-group-oidc = OpenID verbinding
admin-sso-issuer-help = Het issueradres van de provider; deze server leest daar het discovery-document.
admin-sso-client-id-help = Het client-id waarmee deze server bij de provider is geregistreerd.
admin-sso-client-secret-help = Het clientgeheim van de provider; het wordt verzegeld opgeslagen en nooit meer getoond.
admin-sso-redirect-help = Laat leeg om het adres van deze server /api/sso/<id>/callback te gebruiken; registreer hetzelfde adres bij de provider.
admin-sso-scopes-help = De scopes die bij het aanmelden worden gevraagd; openid is vereist.
admin-sso-scopes-openid = De scopes moeten openid bevatten.
admin-sso-scopes-invalid = Een scope is één woord zonder spaties of aanhalingstekens.
admin-sso-group-saml-idp = Identiteitsprovider (SAML)
admin-sso-group-saml-idp-help = Lees het metadatabestand van de provider om deze velden in te vullen, of voer ze handmatig in.
admin-sso-meta = Providermetadata
admin-sso-meta-help = Upload of plak de metadata van de provider om te zien wat ze bevat en de onderstaande velden ermee in te vullen.
admin-sso-meta-none-stored = Bij deze provider zijn geen metadata opgeslagen.
admin-sso-meta-stored = Metadata van { $entity } zijn bij deze provider opgeslagen.
admin-sso-meta-stored-unnamed = Er zijn metadata bij deze provider opgeslagen.
admin-sso-meta-file = Metadatabestand
admin-sso-meta-paste = Of plak de metadata
admin-sso-meta-not-xml = Dit is geen XML-document.
admin-sso-meta-no-idp = Deze metadata beschrijven geen identiteitsprovider (geen IDPSSODescriptor).
admin-sso-meta-preview = Wat de metadata zeggen
admin-sso-meta-entity = Entiteits-id van de provider
admin-sso-meta-missing = Niet in de metadata
admin-sso-meta-sso-binding = Alleen vermeld voor een andere binding dan HTTP-Redirect, die deze server gebruikt
admin-sso-meta-no-certs = Geen ondertekeningscertificaat in de metadata
admin-sso-meta-use = Deze waarden gebruiken
admin-sso-meta-used = Het aanmeldadres, het afmeldadres en de certificaten zijn ingevuld uit de metadata. Sla op om ze te behouden.
admin-sso-idp-sso-url-help = Waar mensen naartoe worden gestuurd om aan te melden (HTTP-Redirect-binding).
admin-sso-idp-slo-url-help = Waar mensen naartoe worden gestuurd om af te melden; laat leeg als de provider er geen heeft.
admin-sso-idp-certs-help = De certificaten waarmee de provider ondertekent; een antwoord dat met een ander certificaat is ondertekend, wordt geweigerd.
admin-sso-cert-required = Voeg ten minste één ondertekeningscertificaat toe.
admin-sso-idp-metadata-url-help = Alleen ter referentie bewaard: deze server haalt er geen metadata van op.
admin-sso-cert-valid = Geldig tot { $date }
admin-sso-cert-expiring =
    { $days ->
        [0] Verloopt vandaag
        [one] Verloopt over 1 dag
       *[other] Verloopt over { $days } dagen
    }
admin-sso-cert-expired = Verlopen op { $date }
admin-sso-cert-not-yet = Geldig vanaf { $date }
admin-sso-cert-unreadable = Onleesbaar certificaat
admin-sso-cert-none-found = Geen PEM-certificaat gevonden. Een certificaat begint met -----BEGIN CERTIFICATE-----.
admin-sso-cert-empty = Nog geen certificaat.
admin-sso-cert-no-subject = Certificaat zonder naam
admin-sso-cert-remove = Het certificaat { $subject } verwijderen
admin-sso-cert-file = Toevoegen uit een bestand
admin-sso-cert-paste = Of plak een certificaat
admin-sso-cert-add = Certificaat toevoegen
admin-sso-group-saml-sp = Deze server (SAML)
admin-sso-sp-entity-id-help = De naam die deze server tegenover de provider gebruikt; laat leeg om het metadata-adres /api/sso/<id>/metadata te gebruiken.
admin-sso-acs-url-help = Waar de provider zijn antwoord naartoe post; laat leeg om /api/sso/<id>/acs op deze server te gebruiken.
admin-sso-nameid-format-help = Het soort gebruikers-id dat bij de provider wordt gevraagd.
admin-sso-want-signed-help = Weiger assertions die niet zijn ondertekend door een van de bovenstaande certificaten.
admin-sso-want-encrypted-help = Gebruik dit met een identiteitsprovider die de assertion versleutelt en het volledige antwoord ondertekent.
admin-sso-sp-key = Privésleutel van de serviceprovider
admin-sso-sp-key-help = Gebruik een persoonlijke RSA PKCS#8-sleutel in PEM-formaat. Mailwoman bewaart die versleuteld en toont de sleutel na het opslaan niet meer.
admin-sso-sp-encryption-cert = Versleutelingscertificaat van de serviceprovider
admin-sso-sp-encryption-cert-help = Optioneel openbaar X.509-certificaat in PEM-formaat voor de metadata. Het moet bij de privésleutel horen.
admin-sso-claims-help = Welke claim of welk attribuut uit het antwoord van de provider elk onderdeel van het account invult.
admin-sso-claim-email-help = Het e-mailadres van de persoon.
admin-sso-claim-username-help = De naam waarmee het account wordt gekoppeld of gemaakt.
admin-sso-claim-display-help = Nog niet toegepast: bij het aanmelden wordt de weergavenaam niet van de provider gelezen.
admin-sso-federated-logout = Afmelden bij de identiteitsprovider
admin-sso-federated-logout-help = Open na lokale afmelding de HTTPS-afmeldpagina van de provider. Deze kan om bevestiging vragen of andere sessies beëindigen.
admin-sso-scim = SCIM-inrichting
admin-sso-scim-help = Stel deze URL en een Bearer-token in Authentik in. Elk token beheert accounts in één domein. Houd het token geheim.
admin-sso-scim-url = SCIM-basis-URL
admin-sso-scim-permission = Tokens maken vereist de globale rechten sso.write, users.write en users.flags.
admin-sso-scim-create = Token maken
admin-sso-scim-once = Kopieer dit token nu. Het wordt maar één keer getoond.
admin-sso-scim-token = Bearer-token
admin-sso-scim-copy-failed = Selecteer het token en kopieer het handmatig.
admin-sso-scim-used = Laatst gebruikt
admin-sso-scim-empty = Geen SCIM-tokens.
admin-sso-scim-revoke = { $name } intrekken?
admin-sso-scim-revoke-help = Inrichting met dit token stopt direct. Bestaande accounts blijven behouden.
admin-sso-console = Aanmelden als beheerder
admin-sso-console-help = Dwing MFA af in Authentik. Koppel elke stabiele OIDC-identificatie (sub) aan een bestaande beheerder. Sla deze instellingen opnieuw op na wijzigingen aan de provider.
admin-sso-console-limits = Exacte groepsovereenkomsten verlenen alleen al toegewezen rollen. Domeinbeperkingen en weigeringen blijven gelden. Lokale uitzonderingen die toegang verlenen en superbeheerders zijn uitgesloten.
admin-sso-console-enable = Aanmelden als beheerder toestaan
admin-sso-console-required = Sla eerst de provider op met een groepsclaim en verplichte e-mailverificatie.
admin-sso-console-links = Gekoppelde beheerders
admin-sso-console-link = Beheerder koppelen
admin-sso-console-mappings = Groepen en rollen
admin-sso-console-group = Exacte groepsnaam
admin-sso-console-role = Rol
admin-sso-console-map = Groep koppelen
admin-sso-console-save = Beheerderstoegang opslaan
admin-sso-claim-groups-help = Bij OIDC-aanmelding van beheerders koppelt deze claim groepen aan rollen.
admin-sso-require-verified-email = Geverifieerd e-mailadres vereisen
admin-sso-require-verified-email-help = Weiger aanmelden wanneer de provider het e-mailadres niet als geverifieerd markeert. Zet dit alleen uit voor een provider die elk adres zelf controleert en geen email_verified stuurt (bijvoorbeeld Microsoft Entra ID).
admin-sso-require-verified-email-off = Als dit uit staat, kan iedereen die bij de provider een willekeurig e-mailadres kan instellen, zich aanmelden als het Mailwoman-account met dat adres.
admin-sso-badge-problems = Vraagt aandacht
admin-sso-badge-not-offered = Niet aangeboden bij aanmelden
admin-sso-problems-title = De server meldt deze problemen met deze provider:
admin-sso-not-offered-note = Niet aangeboden bij aanmelden: de server gebruikt deze provider pas als de configuratie volledig en veilig is. Herstel de velden hieronder en sla op.
admin-sso-err-issuer-query = Een issuer-adres heeft geen query (?) of fragment (#).
admin-sso-err-unsigned = Moet aan staan: deze server accepteert geen niet-ondertekende SAML-assertions.
admin-sso-problem = { $field }: { $message }
admin-servermeta-add-user = Een gebruiker toevoegen
admin-servermeta-account-help = De annotaties worden gelezen en geschreven op de mailserver van dit account, die bepaalt wat het account mag instellen.
admin-nav-sessions = Sessies
admin-sessions-domain = Domeinfilter
admin-sessions-account = Filter op account-ID
admin-sessions-client = Filter op clienttype
admin-sessions-preview = Voorbeeld van sessie-intrekking
admin-sessions-count = Geselecteerde sessies: { $count }
admin-sessions-confirm = Deze sessies intrekken
admin-sessions-truncated = Er worden hooguit 1.000 sessies getoond. Verfijn de filters om meer sessies te bekijken.
admin-security-center-title = Beveiligingscentrum
admin-security-center-policy-help = Stel authenticatie- en sessiebeleid globaal of per domein, groep, profiel of account in. Limieten voor de time-out van de implementatie blijven gelden.
admin-security-center-posture = Beveiligingschecklist
admin-security-center-coverage = Accounts met een authenticatiefactor: { $enrolled } van { $total } bekende accounts
admin-security-center-admins = Beheerders zonder tweede factor: { $count }
admin-security-center-keys = Actieve applicatiesleutels die al meer dan 90 dagen ongebruikt zijn: { $count }
admin-security-center-allowlist-on = Er is een upstream-toelatingslijst of -standaard ingesteld
admin-security-center-allowlist-off = Er is geen upstream-toelatingslijst of -standaard ingesteld
admin-security-center-env-on = Aanmelden als omgevingsbeheerder is ingeschakeld
admin-security-center-env-off = Aanmelden als omgevingsbeheerder is uitgeschakeld
admin-users-back = Terug naar gebruikers
admin-users-identity = Gebruikersidentiteit
admin-users-id = Account-id
admin-users-last-signin = Laatste aanmelding
admin-sso-filter-scope = Filteren op bereik
admin-sso-all-scopes = Alle bereiken
admin-sso-back = Terug naar aanmeldproviders

# -- Machine translation (2026-11): added to match en ---------------------
admin-sso-editor-intro = Configureer deze aanmeldprovider en sla daarna op of annuleer om terug te keren naar de providertabel.
admin-session-mailbox-title = Mailboxsessies
admin-session-console-title = Beheersessies
admin-session-empty = Geen sessies komen overeen met deze filters.
admin-session-search = Account, apparaat of IP zoeken
admin-session-account = Account
admin-session-device = Apparaat en client
admin-session-ip = IP-adres
admin-session-activity = Laatste activiteit
admin-session-created = Aangemaakt
admin-session-expiry = Verloopt
admin-session-status = Status
admin-session-active = Actief
admin-session-idle-expiry = Verlopen bij inactiviteit
admin-session-revoke-account = Sessie van { $account } intrekken
admin-session-revoke-help = Hiermee eindigt deze sessie. Het account kan weer aanmelden.
admin-session-console-metadata = Apparaat-, IP- en locatiegegevens van beheerders worden voor deze sessies niet vastgelegd.
admin-session-current = Deze sessie
admin-session-revoke = Sessie intrekken
admin-egress-scope = Routebereik
admin-egress-scope-help = Gebruik global of domain:example.org voor een bestaand ingesteld domein. Domeinaliassen gebruiken hun canonieke domein. Alleen geselecteerde verkeersklassen gebruiken deze route.
admin-egress-classes = Verkeer dat deze route draagt
admin-egress-classes-help = Selecteer ten minste één klasse. Andere klassen behouden hun eigen routebeslissing. Push blijft alleen HTTPS en openbare adressen; een proxy selecteren staat nooit privé-pushdoelen toe.
admin-egress-class-remote_content = Externe afbeeldingen en bestanden van berichten
admin-egress-class-ics_feeds = Abonnementsfeeds van agenda's
admin-egress-class-keyservers = Openbare sleutelservers
admin-egress-class-webhooks = Uitgaande webhooks
admin-egress-class-admin_detect = Ontdekking en verkenning door beheerders
admin-egress-class-pki = Certificaatinfrastructuur
admin-egress-class-dns_auth = DNS-verzoeken voor e-mailauthenticatie
admin-egress-class-unsubscribe = Verzoeken om uitschrijving van lijsten
admin-egress-class-siem = Verzamelaars van beveiligingsgebeurtenissen
admin-egress-class-analytics = Optionele gebruiksanalyse
admin-egress-class-nextcloud = Nextcloud-bestanden en DAV-verzoeken
admin-egress-class-oauth = Verzoeken aan OAuth-providers
admin-egress-class-update_check = Updatecontroles
admin-egress-class-geoip = Downloads van de landendatabase
admin-egress-class-sieve = ManageSieve-regeltransport
admin-egress-class-push = Bezorging van browserpush
admin-obs-ban-expiry = Verloopt (lokale tijd van dit apparaat)
admin-obs-ban-expiry-help = Laat leeg voor een permanente blokkade. De vervaldatum moet in de toekomst liggen. Statuscontroles blijven beschikbaar, maar hiermee kunt u uw eigen actieve sessie blokkeren.
admin-obs-ban-expired = Verlopen
admin-obs-ban-until = Actief tot
admin-obs-ban-permanent = Actief totdat verwijderd
admin-obs-ban-save = IP-blokkade opslaan
admin-obs-ban-cancel = Annuleren
admin-obs-ban-invalid-expiry = Kies een toekomstige vervaldatum of laat leeg.
admin-obs-ban-status = Status en vervaldatum
admin-obs-ban-search = IP-blokkades zoeken
admin-obs-ban-active-only = Alleen actieve blokkades
admin-egress-class-package_tracking = Optionele provider voor pakketvolging
admin-obs-locks-title = Tijdelijke aanmeldvergrendelingen
admin-obs-locks-note = Mislukte inloggegevens kunnen het aanmelden vanaf één bron-IP tijdelijk vergrendelen. De tellers voor beheerder en mailbox staan los van elkaar. Deze vergrendelingen verlopen automatisch; herhaalde pogingen verlengen ze niet. Handmatige globale IP-blokkades worden apart beheerd.
admin-obs-locks-back = Terug naar observeerbaarheid
admin-obs-locks-refresh = Vergrendelingen vernieuwen
admin-obs-locks-configure = Aanmeldlimieten configureren
admin-obs-lock-surface = Aanmeldonderdeel
admin-obs-lock-surface-all = Alle aanmeldonderdelen
admin-obs-lock-surface-admin = Beheerder
admin-obs-lock-surface-webmail = Mailbox
admin-obs-lock-failures = Geweigerde inloggegevens
admin-obs-lock-until = Vergrendeld tot
admin-obs-locks-empty = Geen tijdelijke aanmeldvergrendelingen.
admin-obs-locks-search = Tijdelijke aanmeldvergrendelingen zoeken
admin-obs-lock-unlock = Ontgrendelen
admin-obs-lock-unlock-target = Aanmelden van { $surface } ontgrendelen voor { $ip }
admin-obs-lock-confirm = Zet de teller van mislukte inloggegevens terug en sta voor deze bron nog een aanmeldpoging toe. Handmatige globale IP-blokkades blijven gelden. Een nieuwe beveiligingscontrole is vereist.
admin-obs-lock-unlocked = Aanmelden van { $surface } ontgrendeld voor { $ip }.
admin-obs-geo-title = Landbeleid voor aanmelden
admin-obs-geo-note = Deze diagnose beoordeelt uw vertrouwde bronadres. Het landbeleid geldt alleen voor nieuwe aanmeldingen; bestaande sessies worden niet ingetrokken. Controleer het resultaat voordat u een beleid inschakelt, inclusief de beslissing over aanmelden als beheerder.
admin-obs-geo-unavailable = De lokale landendatabase ontbreekt of is onleesbaar. Actieve landbeleidsregels weigeren in deze toestand het aanmelden, zelfs als niet-toegewezen adressen zijn toegestaan. Download of upload een database op de pagina Landendatabase; die werkt zonder herstart. Als MW_GEOIP_DB is ingesteld, herstel of vervang dan het bestand dat daarin wordt genoemd.
admin-obs-geo-refresh = Diagnose vernieuwen
admin-obs-geo-configure = Landbeleid configureren
admin-obs-geo-field = Beleidsdetail
admin-obs-geo-value = Huidige waarde
admin-obs-geo-empty = Geen diagnose beschikbaar.
admin-obs-geo-field-source = Vertrouwd bron-IP
admin-obs-geo-field-country = Bepaald land
admin-obs-geo-field-database = Lokale landendatabase
admin-obs-geo-field-scope = Aanmeldbereik
admin-obs-geo-field-mode = Modus van de landenlijst
admin-obs-geo-field-countries = Landcodes
admin-obs-geo-field-unknown = Beleid voor niet-toegewezen adressen
admin-obs-geo-field-admin = Uw beslissing voor aanmelden als beheerder
admin-obs-geo-field-mailbox = Uw beslissing voor aanmelden bij de mailbox
admin-obs-geo-value-off = Uit
admin-obs-geo-value-allow = Toestaan
admin-obs-geo-value-deny = Weigeren
admin-obs-geo-value-unavailable = Niet beschikbaar — actieve beleidsregels weigeren aanmelden
admin-obs-geo-value-ready = Gereed
admin-obs-geo-value-unknown = Onbekend
admin-obs-geo-value-empty = Lege lijst
admin-obs-geo-value-admin = Aanmelden als beheerder
admin-obs-geo-value-mailbox = Aanmelden bij de mailbox
admin-obs-geo-value-all = Alle aanmeldingen
admin-obs-geo-field-sessions = Bestaande geverifieerde verzoeken
admin-obs-geo-sessions-on = Landcontroles ingeschakeld
admin-obs-geo-sessions-off = Alleen aanmeldcontroles
admin-obs-geo-session-note = Het ingestelde landbeleid controleert ook geverifieerde verzoeken, native bearer-toegang en ondertekende lezerinhoud. Geblokkeerde clients kunnen afmelden. Dit wist geen sessies en beëindigt geen reeds geopende streams; streams worden opnieuw gecontroleerd wanneer ze opnieuw verbinden. Controleer uw beheerdersbeslissing voordat u dit inschakelt.
admin-obs-geo-configure-sessions = Controles van bestaande sessies configureren
admin-egress-class-plugins = Goedgekeurde verzoeken van plug-ins en providers
admin-egress-destinations-title = Machtigingen voor interne bestemmingen
admin-egress-destinations-help = Sta één verkeersklasse toe contact te maken met een goedgekeurde privéservice. Routeselectie en hostnaammachtigingen van plug-ins blijven gelden. Andere verkeersklassen krijgen geen toegang.
admin-egress-destinations-back = Terug naar uitgaande routes
admin-egress-destinations-add = Bestemmingsmachtiging toevoegen
admin-egress-destinations-empty = Er zijn geen machtigingen voor privébestemmingen ingesteld.
admin-egress-destination-class = Verkeersklasse
admin-egress-destination-choose = Kies een verkeersklasse
admin-egress-destination-class-help = Selecteer de enige service die deze machtiging mag gebruiken. Analysemachtigingen geven nooit toestemming voor plug-ins of mailinhoud.
admin-egress-destination-target = Bestemming
admin-egress-destination-target-help = Voer een exacte hostnaam of exact IP-adres in, eventueel met poort (ews.example.test:443), of een begrensd privénetwerk zoals 10.20.0.0/16. URL's, metadata, loopback- en link-local-adressen worden geweigerd.
admin-egress-destination-note = Beheernotitie
admin-egress-destination-actions = Acties
admin-egress-destination-revoke = Machtiging intrekken
admin-egress-destination-confirm = Nieuwe verzoeken naar deze privébestemming worden geweigerd, tenzij een andere expliciete machtiging ze dekt.
admin-egress-destination-confirm-button = Intrekking bevestigen
admin-deployment-title = Beveiligingsbeoordeling van de implementatie
admin-deployment-back = Terug naar diagnostiek
admin-deployment-refresh = Beoordeling vernieuwen
admin-deployment-help = Alleen-lezen waarnemingen van dit serverproces en dit verzoek. Deze controles certificeren de implementatie niet en nemen geen contact op met externe diensten.

# -- Machine translation (2026-11): added to match en ---------------------
admin-deployment-search = Een controle zoeken
admin-deployment-status = Status
admin-deployment-status-all = Alle controles
admin-deployment-status-pass = Aanwezig
admin-deployment-status-warning = Beoordeling nodig
admin-deployment-status-info = Informatie
admin-deployment-empty = Geen controles komen overeen met uw filters.
admin-deployment-check = Controle
admin-deployment-observed = Waargenomen waarde
admin-deployment-settings = Configuratie
admin-deployment-limits = Wat deze beoordeling niet test
admin-deployment-snapshot = Momentopname gemaakt om { $time }.
admin-deployment-yes = Ja
admin-deployment-no = Nee
admin-deployment-check-https = HTTPS-verzoek
admin-deployment-check-secureCookies = Beveiligde cookies
admin-deployment-check-hsts = Strikte transportveiligheid
admin-deployment-check-csrf = Strikte CSRF-bescherming
admin-deployment-check-adminSessions = Sessielimieten voor beheerders
admin-deployment-ignore = Negeren
admin-deployment-restore = Herstellen
admin-deployment-status-ignored = Genegeerd
admin-deployment-ignored-count = { $count } genegeerd
admin-deployment-ignore-check = { $name } negeren
admin-deployment-restore-check = { $name } herstellen
admin-deployment-check-adminSecureCookies = Beheerderssessiecookies gebruiken Secure
admin-deployment-check-apiKeyExpiryPolicy = Vervaldatum van API- en MCP-sleutels
admin-deployment-value-apiKeyExpiryPolicy = De algemene standaardlimiet is { $maxLifetimeDays } dagen. Nul staat sleutels zonder vervaldatum toe. Van de onderzochte niet-ingetrokken sleutels hebben er { $recordsWithoutExpiry } geen vervaldatum en konden er { $unknownRecords } niet worden gecontroleerd. Steekproef begrensd: { $countLimited }.
admin-deployment-check-forwardingTrust = Vertrouwen in doorgestuurde clientadressen
admin-deployment-value-forwardingTrust = Configuratie geldig { $configurationValid } · Opstartwaarschuwingen { $warnings } · Genegeerde doorstuurheaders aangetroffen { $ignoredHeadersObserved }.
admin-deployment-check-adminStepUpProof = Geldigheidsduur van beheerdersbevestiging (seconden)
admin-deployment-check-adminFactors = Ingeschakelde beheerders zonder tweede factor
admin-deployment-check-mailboxFactors = Registratie van factoren voor mailboxen
admin-deployment-check-signinPacing = Wachttijd voor nieuwe aanmeldpoging (seconden)
admin-deployment-check-credentialLocks = Tijdelijke vergrendelingen bij mislukte inloggegevens
admin-deployment-check-geography = Landbeleid
admin-deployment-check-renderIsolation = Isolatie van documentvoorbeelden
admin-deployment-check-encryptionAtRest = Versleuteling in rust
admin-deployment-value-https = Effectief HTTPS: { $effectiveRequestHttps }; ingesteld extern HTTPS: { $configuredHttps }.
admin-deployment-value-adminSessions = Inactiviteitslimiet: { $idleSeconds } seconden; absolute limiet: { $absoluteSeconds } seconden.
admin-deployment-value-mailboxFactors = { $enrolled } van { $knownAccounts } bekende accounts hebben een factor.
admin-deployment-value-credentialLocks = Limiet voor beheerders: { $administratorLimit }; limiet voor mailboxen: { $mailboxLimit }; venster: { $windowSeconds } seconden; vergrendeling: { $lockSeconds } seconden.
admin-deployment-value-geography = Bereik: { $scope }; controles van bestaande verzoeken: { $existingRequests }; lokale database gereed: { $localDatabaseReady }.
admin-deployment-value-renderIsolation = Geïsoleerde renderer vereist: { $jailRequired }; worker ingesteld: { $workerConfigured }.
admin-deployment-value-encryptionAtRest = Database: { $database }; openstaande bevindingen: { $warnings }. Details staan onder Naleving, Versleuteling.
admin-deployment-limit-no-external-tls-or-firewall-probe = Openbare TLS-certificaten, reverse-proxyconfiguratie en firewallblootstelling worden niet getest.
admin-deployment-limit-no-upstream-authentication = Upstreamauthenticatie en mailboxtoegang worden niet getest.
admin-deployment-limit-configured-worker-not-executed = De ingestelde documentworker wordt door deze beoordeling niet uitgevoerd.
admin-deployment-limit-not-a-security-certification = Een gemelde instelling is bewijs van configuratie, geen garantie voor volledige bescherming.
admin-egress-destination-note-help = Beschrijf waarom deze privéservice is goedgekeurd. Deze notitie is voor beheerders en wordt nooit upstream verstuurd.
admin-session-select = Selecteren
admin-session-select-account = Sessie van { $account } selecteren
admin-session-select-visible = Alle zichtbare sessies selecteren
admin-session-revoke-selected = Geselecteerde sessies intrekken ({ $count })
admin-session-batch-confirm = Alleen de geselecteerde sessies intrekken. Mislukte of overgeslagen sessies worden gemeld.
admin-session-batch-current = Uw huidige beheersessie is geselecteerd. Ze wordt als laatste ingetrokken, waardoor u wordt afgemeld, en alleen als de andere geselecteerde sessies met succes zijn afgehandeld. Als een ander verzoek mislukt, blijft deze sessie behouden zodat u het resultaat kunt bekijken.
admin-session-batch-confirm-button = Geselecteerde intrekkingen bevestigen
admin-session-batch-result = Ingetrokken: { $revoked }. Al beëindigd: { $unchanged }. Niet te bevestigen: { $failed }. Niet geprobeerd: { $skipped }.
admin-session-refresh-failed = De sessielijst kon niet worden vernieuwd. Laad haar opnieuw voordat u meer sessies selecteert.
admin-deployment-check-connectionNegotiation = Limieten voor onderhandeling over inkomende verbindingen
admin-deployment-value-connectionNegotiation = Opstartconfiguratie van de ingebouwde listener: TLS-deadline { $tlsTimeoutMs } ms, maximaal { $tlsMaximum } handshakes; PROXY-headerdeadline { $proxyTimeoutMs } ms, maximaal { $proxyMaximum } onderhandelingen. Wijzigingen vereisen een herstart. Limieten van externe proxy's worden hier niet gemeten.
admin-deployment-check-httpAdmission = HTTP-toelating en verzoeklimieten
admin-deployment-value-httpAdmission = Opstartconfiguratie van de ingebouwde listener: { $connections } verbindingen, { $requests } verzoeken tot het voltooien van het antwoord, { $headerBytes } headerbytes en { $headers } headers. HTTP-opening en HTTP/1-headerdeadline { $headerTimeoutMs } ms; deadline voor de verzoekbody { $bodyTimeoutMs } ms; { $http2Streams } HTTP/2-streams per verbinding; nette afbouw { $shutdownTimeoutMs } ms. Headerlimieten en time-outs vereisen een herstart; verbindings-, verzoek- en streamlimieten zijn te wijzigen in Instellingen → Onderhoud. Antwoordstreams vallen niet onder de deadline voor de verzoekbody.
admin-personal-dashboard-keep-checklist = De voltooide installatiechecklist prominent houden
admin-personal-dashboard-keep-checklist-help = Anders klapt de checklist na het voltooien van elk item in onder de andere dashboardwidgets. Een onvoltooid item herstelt de gebruikelijke positie.
admin-protection-title = Geaggregeerde en adaptieve bescherming
admin-protection-back = Terug naar observeerbaarheid
admin-protection-refresh = Vernieuwen
admin-protection-explanation = Optionele, deterministische bescherming vergelijkt getypeerde ongebruikelijke verzoeken met gewone verzoeken over korte en lange vensters. Onafhankelijke afwijkingstellingen zijn bestand tegen verdunning door normaal verkeer. Beide modi staan standaard uit; de protocolveiligheidslimieten blijven actief.
admin-protection-current-policy = Huidig beleid
admin-protection-modes = Verzoekbudgetten: { $rate }. Adaptieve bescherming: { $adaptive }.
admin-protection-mode-off = Uit
admin-protection-mode-observe = Alleen waarnemen
admin-protection-mode-enforce = Afdwingen
admin-protection-retention = Maximaal { $subjects } onderwerprecords en { $events } beslissingen; beslissingen verlopen na { $days } dagen. Wijzigingen bereiken andere replica's binnen { $seconds } seconden.
admin-protection-coverage = Clienttellers gebruiken het vertrouwde bronadres. Accounttellers vereisen een geverifieerde sessie, een native accountsleutel of een ondertekende inhoudsautoriteit. Proxyaccounts worden gescheiden per servicerealm; oudere proxysleutels zonder dat realm kunnen de afdwinging op accountniveau niet passeren. Eerdere weigeringen door de HTTP-parser en de verbindingscapaciteit zijn aparte veiligheidslimieten, geen adaptieve waarnemingen. Bestaande streams worden bij hun volgende verzoek gecontroleerd.
admin-protection-subjects = Huidige onderwerpstatus
admin-protection-subject = Vingerafdruk van het onderwerp
admin-protection-kind-client = Clientadres
admin-protection-kind-account = Mailboxaccount
admin-protection-kind-admin = Beheerder
admin-protection-short = Kort: ongebruikelijk / normaal
admin-protection-long = Lang: ongebruikelijk / normaal
admin-protection-action-until = Deadline van de huidige actie
admin-protection-monitoring = Geen actieve deadline
admin-protection-observed-at = Laatst waargenomen
admin-protection-counts-note = Tellingen tonen ongebruikelijke / normale waarnemingen op het vermelde waarnemingstijdstip. Vingerafdrukken zijn doelgebonden hashes; ruwe adressen en account-id's worden niet in deze geschiedenis opgeslagen. Een vaste deadline schuift niet op wanneer geblokkeerde verzoeken zich herhalen.
admin-protection-empty = Er wordt momenteel geen onderwerpstatus bewaard.
admin-protection-next = Volgende pagina
admin-protection-history = Beschermingsbeslissingen
admin-protection-history-empty = Er worden geen beschermingsbeslissingen bewaard.
admin-protection-tabs = Onderdelen van verzoekbescherming
admin-protection-tab-overview = Overzicht
admin-protection-tab-aggregate = Geaggregeerd
admin-protection-tab-adaptive = Adaptief
admin-protection-tab-state = Objectstatus
admin-protection-tab-decisions = Beslissingen
admin-protection-aggregate-help = Geaggregeerde bescherming beperkt hoeveel verzoeken elke client, elk account en elke beheerder in een tijdvenster mogen doen, en hoe elke user-agentcategorie wordt behandeld.
admin-protection-adaptive-help = Adaptieve bescherming reageert op ongebruikelijke verzoeken: welke signalen tellen, het korte en het lange venster, wat er gebeurt wanneer een limiet wordt overschreden, en de uitzonderingen.
admin-protection-newest-first = Nieuwste eerst.
admin-protection-page-size = Rijen per pagina
admin-protection-page-status = Pagina { $page } van { $pages } · { $total } in totaal
admin-protection-reason = Trigger
admin-protection-action = Beslissing
admin-protection-evidence = Bewijs
admin-protection-evidence-counts = Kort venster: { $shortBad } ongebruikelijk, { $shortNormal } normaal. Lang venster: { $longBad } ongebruikelijk, { $longNormal } normaal.
admin-protection-evidence-thresholds = Toegepast kort venster: { $shortSecs } seconden, absoluut { $shortAbsolute }, verhouding { $shortRatio }% na { $shortMinimum } steekproeven. Toegepast lang venster: { $longSecs } seconden, absoluut { $longAbsolute }, verhouding { $longRatio }% na { $longMinimum } steekproeven. Elke ingeschakelde drempel kan triggeren.
admin-protection-no-signal = Geen afwijkingssignaal
admin-protection-reason-request-rate = Geaggregeerd verzoekbudget
admin-protection-reason-short-absolute = Aantal afwijkingen in het korte venster
admin-protection-reason-short-ratio = Aandeel ongebruikelijke verzoeken in het korte venster
admin-protection-reason-long-absolute = Aantal afwijkingen in het lange venster
admin-protection-reason-long-ratio = Aandeel ongebruikelijke verzoeken in het lange venster
admin-protection-reason-manual-clear = Status gewist door een beheerder
admin-protection-action-throttle = Tijdelijke vertraging
admin-protection-action-block = Tijdelijke blokkade
admin-protection-action-cleared = Status gewist
admin-protection-enforced = Afgedwongen
admin-protection-observed = Alleen waargenomen
admin-protection-clear = Status wissen
admin-protection-clear-target = Beschermingsstatus van { $subject } wissen
admin-protection-clear-body = Wis de tellers en de tijdelijke actie van dit onderwerp nadat u uw identiteit hebt bevestigd. Dit wijzigt het beleid niet en verwijdert geen handmatige blokkades. Nieuwe waarnemingen kunnen de bescherming opnieuw activeren. Als de status eerst verandert, vernieuw dan voordat u het opnieuw probeert.
admin-protection-cleared = Beschermingsstatus van { $subject } gewist.
admin-accounts-last-super-protected = Dit is de laatste ingeschakelde Super admin. Acties die deze toegang verwijderen zijn uitgeschakeld. Geef eerst een ander account onbeperkte Super admin-toegang.
admin-accounts-last-super-allowed = Dit is de laatste ingeschakelde Super admin. Het expliciete implementatiebeleid staat toe dat deze toegang verloren gaat; lokaal implementatiebeheer is dan nodig om te herstellen.
admin-accounts-last-super-confirm = Deze actie kan de implementatie zonder enige Super admin-toegang achterlaten. Herstel vereist lokaal implementatiebeheer. Bevestig alleen als u deze toegang wilt verliezen.
admin-history-title = Verzoekgeschiedenis
admin-history-period = Periode
admin-history-default = Standaard van de beheerder
admin-history-custom = Aangepaste periode
admin-history-period-3600 = Laatste 60 minuten
admin-history-period-21600 = Laatste 6 uur
admin-history-period-86400 = Laatste 24 uur
admin-history-period-604800 = Laatste 7 dagen
admin-history-period-2592000 = Laatste 30 dagen
admin-history-from = Van (lokale tijd)
admin-history-to = Tot (lokale tijd)

# -- Machine translation (2026-11): added to match en ---------------------
admin-history-help = De tellingen omvatten verzoeken die door deze server zijn afgehandeld. Latentie meet het moment waarop het antwoord gereed is, niet wanneer een gestreamde download eindigt. Hiaten betekenen dat er geen geschiedenis is vastgelegd; gedeeltelijke vakken omvatten alleen waargenomen verkeer.
admin-history-range = { $from } tot { $to } · { $seconds } seconden per vak
admin-history-partial = De geschiedenis dekt { $observed } van de { $requested } gevraagde minuten. Ontbrekende perioden worden niet als nul geteld.
admin-history-requests = Verzoeken per vak
admin-history-load-error = De verzoekgeschiedenis kon niet worden geladen. Vernieuw om het opnieuw te proberen.
admin-history-error-invalid = Voer geldige begin- en einddatums in.
admin-history-error-order = Het einde moet later zijn dan het begin.
admin-history-error-future = De periode mag niet in de toekomst eindigen.
admin-history-error-limit = Deze periode overschrijdt de ingestelde limiet van de beheerder.
admin-history-refresh = Verzoekgeschiedenis vernieuwen
admin-history-errors = Serverfouten (5xx) per vak
admin-users-legacy-alias = Dit account meldt aan via een domeinalias. Bestaand beheerrecord: { $address }. De instellingen en geschiedenis blijven behouden; de records zijn niet samengevoegd of hernoemd.
admin-history-latency-resolution = Samples onder een milliseconde behouden microseconden wanneer beschikbaar; oudere momentopnamen behouden hun oorspronkelijke precisie. Tijden van 1 ms tot 1 seconde gebruiken gehele milliseconden en tragere tijden gebruiken bredere begrensde klassen. Percentielen beschrijven de tijd tot het antwoord gereed is, niet de volledige overdracht.
admin-history-latency-legacy = Dit bereik bevat oudere of gemengde grove latentieschattingen. Hun oorspronkelijke meetprecisie kan niet worden hersteld.
admin-users-access-title = Toegang tot Mailwoman
admin-users-access-help = Deze besturingselementen gelden alleen voor lokaal aanmelden. Upstream e-mail, instellingen en geschiedenis blijven behouden. Andere beperkingen van beleid of accountvlaggen blijven gelden.
admin-users-block-for = Aanmelden voor { $account } blokkeren
admin-users-unblock-for = Aanmelden voor { $account } deblokkeren
admin-users-delete-for = Mailwoman-toegang van { $account } verwijderen
admin-users-block-help = Blokkeer nieuwe aanmeldingen en trek de huidige Mailwoman-sessies in.
admin-users-unblock-help = Verwijder deze directorytoegangsblokkade. Andere beperkingen blijven gelden.
admin-users-delete-help = Verwijder lokale toegang en behoud de upstream-mailbox en de lokale geschiedenis.
admin-users-deleted = Lokale toegang verwijderd
admin-users-lifecycle-block-title = Aanmelden bij Mailwoman blokkeren
admin-users-lifecycle-unblock-title = Aanmelden bij Mailwoman deblokkeren
admin-users-lifecycle-delete-title = Lokale Mailwoman-toegang verwijderen
admin-users-lifecycle-block-body = Dit wijzigt de aanmeldblokkade van de directory. Blokkeren trekt huidige sessies in. Het wijzigt de upstream-mailbox niet en heft andere accountbeperkingen niet op.
admin-users-lifecycle-delete-body = Hierbij wordt een record van verwijderde toegang bewaard om automatische herinschrijving te voorkomen. Mailwoman-instellingen, geschiedenis en de upstream-mailbox blijven opgeslagen. Deze actie kan vanaf deze pagina niet ongedaan worden gemaakt.
admin-users-lifecycle-block-confirm = Aanmelden blokkeren
admin-users-lifecycle-unblock-confirm = Aanmelden deblokkeren
admin-users-lifecycle-delete-confirm = Lokale toegang verwijderen
admin-users-lifecycle-unblock-body = Verwijder de lokale aanmeldblokkade van de directory. Andere beveiligingsbeperkingen blijven gelden; dit herstelt geen verwijderde toegang.
admin-users-legacy-clear = Oude aanmeldblokkade wissen
admin-users-legacy-block-help = Een oude aanmeldvlag blokkeert deze gebruiker ook. Wis die expliciet voordat u de directoryblokkade wijzigt. Andere vlaggen en beveiligingsbeperkingen blijven van kracht.
admin-users-lifecycle-legacy-title = Oude aanmeldblokkade wissen?
admin-users-lifecycle-legacy-body = Wis alleen de oude vlag voor uitgeschakeld. Behoud alle andere vlaggen en de toegangsstatus van de directory. Dit alleen garandeert niet dat aanmelden is toegestaan.
admin-users-lifecycle-legacy-confirm = Oude blokkade wissen
admin-transfer-title = Configuratie en back-ups
admin-transfer-scope = Draagbare bestanden bevatten waarden en vergrendelingen van geregistreerde globale instellingen. Ze sluiten domeinen, gebruikersgegevens, inloggegevens, omgevingsvariabelen en de configuratie van speciale integraties uit. Volledige herstelback-ups zijn apart.
admin-transfer-export = Instellingen exporteren
admin-transfer-import = Instellingen importeren
admin-transfer-backups = Back-upbestemmingen
admin-transfer-export-help = Download de opgeslagen globale beleidsregels als een JSON-bestand met versie. Niet-ingestelde beleidsregels blijven niet ingesteld; specifieke beveiligingsbevestigingen worden uitgesloten.
admin-transfer-download = Instellingen downloaden
admin-transfer-exported = { $count } beleidsregels geëxporteerd; { $excluded } specifieke beleidsregels zijn uitgesloten.
admin-transfer-import-help = Kies een instellingenbestand om elk item te valideren en wijzigingen te bekijken voordat u ze toepast. Ontbrekende sleutels blijven ongewijzigd. Wijzigingen gebruiken individuele revisiecontroles; een gelijktijdige wijziging kan de import stoppen nadat eerdere items zijn toegepast.
admin-transfer-file = JSON-bestand met instellingen
admin-transfer-too-large = Kies een instellingenbestand kleiner dan 2 MiB.
admin-transfer-review = Instellingswijzigingen bekijken
admin-transfer-key = Instelling
admin-transfer-before = Huidig beleid
admin-transfer-after = Geïmporteerd beleid
admin-transfer-apply = Bekeken wijzigingen toepassen
admin-transfer-confirm = De bekeken beleidsregels toepassen? Dit kan standaardwaarden en vergrendelingen voor gebruikers wijzigen. Opnieuw authenticeren is vereist. Als een gelijktijdige wijziging de import stopt, geeft het resultaat aan hoeveel eerdere beleidsregels zijn toegepast.
admin-transfer-imported = { $count } beleidsregels toegepast.
admin-transfer-partial = { $count } beleidsregels toegepast en daarna gestopt bij { $key } (HTTP { $status }). Laad het bestand opnieuw en bekijk het opnieuw voordat u verdergaat.
admin-transfer-uncertain = { $count } eerdere beleidswijzigingen bevestigd. Het resultaat voor { $key } is onzeker na een serverfout (HTTP { $status }); het kan al zijn opgeslagen. Laad de huidige instellingen opnieuw en bekijk een nieuw voorbeeld voordat u het opnieuw probeert.
admin-transfer-backup-help = Volledige implementatiemomentopnamen omvatten de database, uploads, configuratie en serversleutel. Kopieën op bestemmingen vereisen archiefversleuteling en checksumverificatie. Stel bestemmingen in op de implementatiehost; de webserver krijgt geen bestandssysteem- of Docker-rechten van de host.
admin-transfer-destinations = Ondersteunde back-upbestemmingen
admin-transfer-method = Methode
admin-transfer-setup = Installatie
admin-transfer-method-local = Lokale map
admin-transfer-method-s3 = S3-compatibele objectopslag
admin-transfer-method-sftp = SFTP / SSH-tunnel
admin-transfer-method-webdav = WebDAV
admin-transfer-method-smb = SMB / CIFS
admin-transfer-method-nfs = NFS
admin-transfer-setup-local = Bestaande absolute map op de implementatiehost.
admin-transfer-setup-s3 = Benoemde S3-rclone-remote met bucket/pad en door de host beheerde inloggegevens.
admin-transfer-setup-sftp = Benoemde SFTP-remote met vastgezette hostsleutels; een door de operator beheerde SSH-tunnel kan de verbinding leveren.
admin-transfer-setup-webdav = Benoemde HTTPS-WebDAV-remote. Gebruik voor Nextcloud de Nextcloud-methode.
admin-transfer-setup-smb = Benoemde SMB-remote met een share/pad en door de host beheerde inloggegevens.
admin-transfer-setup-nfs = Bestaande NFS-koppeling. Een ontbrekende koppeling wordt geweigerd in plaats van naar de lokale schijf te schrijven.
admin-transfer-backup-template = Bestemmingssjabloon downloaden
admin-transfer-backup-host = Schakel bestemmingen in en configureer ze in het sjabloon en stel daarna BACKUP_TARGETS_FILE en BACKUP_RECIPIENT in in deploy.env. Het bestaande back-upcommando van deploy.sh en de systemd-timer gebruiken ze. Alle bestemmingen in het sjabloon staan standaard uit; het downloaden van het sjabloon wijzigt een draaiende implementatie niet.
admin-transfer-method-nextcloud = Nextcloud
admin-transfer-setup-nextcloud = HTTPS-URL van de Nextcloud-server, gebruikersnaam, een app-wachtwoordbestand dat alleen door het implementatieaccount leesbaar is, en een doelmap. Gebruikt de WebDAV-route met uploads in delen en maakt de map aan als die ontbreekt.
admin-transfer-full-backups = Volledige implementatieback-ups
admin-ncbackup-title = Instellingenback-ups naar Nextcloud
admin-ncbackup-help = Deze server uploadt de instellingenexport (geregistreerde globale beleidsregels, geen inloggegevens) naar een Nextcloud-map die u bezit, controleert elke kopie door die opnieuw te downloaden en verwijdert oudere kopieën boven de onderstaande bewaartermijn. Het gebruikt een eigen app-wachtwoord, los van de Nextcloud-accounts die gebruikers koppelen.
admin-ncbackup-no-permission = Voor het verzenden van instellingenback-ups is de machtiging voor configuratie-export nodig.
admin-ncbackup-url = URL van de Nextcloud-server
admin-ncbackup-url-help = Alleen HTTPS, bijvoorbeeld https://cloud.example.com of https://example.com/nextcloud. Het WebDAV-pad wordt automatisch toegevoegd.
admin-ncbackup-username = Nextcloud-gebruikersnaam
admin-ncbackup-password = App-wachtwoord
admin-ncbackup-password-help = Maak een app-wachtwoord in Nextcloud onder Persoonlijke instellingen → Beveiliging → Apparaten en sessies. Gebruik niet het aanmeldwachtwoord van het account.
admin-ncbackup-password-stored = Er is een app-wachtwoord opgeslagen dat niet kan worden getoond. Voer alleen een nieuw in om het te vervangen.
admin-ncbackup-password-docs = Hoe maakt u een app-wachtwoord
admin-ncbackup-folder = Doelmap
admin-ncbackup-folder-help = Een map in de bestanden van deze gebruiker, bijvoorbeeld Backups/Mailwoman. Ontbrekende mappen worden aangemaakt.
admin-ncbackup-keep = Te bewaren kopieën
admin-ncbackup-keep-days = Dagen bewaren (optioneel)
admin-ncbackup-keep-help = Zoals BACKUP_KEEP en BACKUP_KEEP_DAYS: een kopie buiten de nieuwste wordt alleen verwijderd als ze ook ouder is dan dit aantal dagen. Alleen bestanden met de naam mailwoman-settings-<tijd>.json worden verwijderd.
admin-ncbackup-ca = Privécertificeringsinstantie
admin-ncbackup-ca-label = Aanvullende CA-certificaten (PEM)
admin-ncbackup-ca-help = Alleen voor een server waarvan het certificaat door een privé-CA is ondertekend. Laat leeg voor openbaar vertrouwde certificaten.
admin-ncbackup-webdav = WebDAV-map:
admin-ncbackup-save = Bestemming opslaan
admin-ncbackup-test = Verbinding testen
admin-ncbackup-run = Nu back-uppen
admin-ncbackup-remove = Bestemming verwijderen
admin-ncbackup-saved = Nextcloud-bestemming opgeslagen.
admin-ncbackup-removed = Nextcloud-bestemming verwijderd.
admin-ncbackup-test-ok = De verbinding werkt: aangemeld, de map is bereikbaar en een testbestand is geschreven, teruggelezen en verwijderd.
admin-ncbackup-test-ok-created = De verbinding werkt: aangemeld, de map is aangemaakt en een testbestand is geschreven, teruggelezen en verwijderd.
admin-ncbackup-run-ok = { $file } ({ $bytes } bytes) geüpload en geverifieerd in { $folder }. Verwijderde oudere kopieën: { $removed }.
admin-ncbackup-last-ok = Laatste back-up: { $file }, { $at }.
admin-ncbackup-last-failed = De laatste back-up is mislukt, { $at }: { $reason }
admin-ncbackup-step-failed = { $step } mislukt: { $reason }
admin-ncbackup-step-config = Configuratie
admin-ncbackup-step-auth = Aanmelden
admin-ncbackup-step-folder = Maptoegang
admin-ncbackup-step-write = Uploaden
admin-ncbackup-step-verify = Verificatie
admin-ncbackup-step-delete = Verwijderen
admin-ncbackup-step-prune = Bewaartermijn
admin-ncbackup-error-authRejected = Nextcloud heeft de gebruikersnaam of het app-wachtwoord geweigerd. Maak een nieuw app-wachtwoord en sla het op.
admin-ncbackup-error-userNotFound = Nextcloud heeft geen bestanden voor deze gebruikersnaam. Controleer de server-URL en de gebruikersnaam.
admin-ncbackup-error-folderIsFile = Het doelpad is een bestand, geen map.
admin-ncbackup-error-folderCreateDenied = De map ontbreekt en dit account mag haar niet aanmaken (HTTP { $status }). Maak haar aan in Nextcloud of kies een andere map.

# -- Machine translation (2026-11): added to match en ---------------------
admin-ncbackup-error-writeDenied = Dit account mag niet in de map schrijven (HTTP { $status }).
admin-ncbackup-error-fileExists = Er bestaat al een bestand met dezelfde naam; er is niets overschreven.
admin-ncbackup-error-quotaExceeded = Het Nextcloud-account heeft geen opslagruimte meer.
admin-ncbackup-error-verifyMismatch = De uit Nextcloud teruggelezen kopie verschilt van wat is verzonden.
admin-ncbackup-error-deleteDenied = Nextcloud weigerde het bestand te verwijderen (HTTP { $status }).
admin-ncbackup-error-redirected = Nextcloud heeft het verzoek doorgestuurd (HTTP { $status }). Voer de definitieve HTTPS-server-URL in.
admin-ncbackup-error-refused = Nextcloud antwoordde met HTTP { $status }.
admin-ncbackup-error-egressBlocked = Het beleid voor uitgaande verbindingen blokkeert dit adres. Een server op een privénetwerk heeft een uitgaande proxyroute nodig voor Nextcloud-verkeer.
admin-ncbackup-error-timeout = Nextcloud antwoordde niet op tijd.
admin-ncbackup-error-tooLarge = Het antwoord of bestand overschrijdt de limiet van 8 MiB.
admin-ncbackup-error-invalidRequest = Het verzoek kon niet worden opgebouwd uit deze configuratie.
admin-ncbackup-error-unreachable = Kon geen verbinding maken, of het certificaat kon niet worden geverifieerd. Controleer de URL en, voor een privé-CA, de CA-certificaten.
admin-ncbackup-error-noAppPassword = Er is geen app-wachtwoord opgeslagen.
admin-ncbackup-error-credentialUnreadable = Het opgeslagen app-wachtwoord kan niet met deze serversleutel worden geopend. Voer het opnieuw in.
admin-ncbackup-error-invalidCa = De opgeslagen CA-certificaten zijn ongeldig.
admin-ncbackup-error-invalidListing = Nextcloud gaf een maplijst terug die niet kon worden gelezen.
admin-protocol-title = HTTP-protocolbewaking
admin-protocol-note = Misvormde of dubbelzinnige HTTP-verzoeken, per klasse. Tellingen worden in het geheugen bewaard sinds de server startte; elk gedetecteerd of geweigerd verzoek voedt ook de adaptieve bescherming en, eenmaal per minuut per klasse en bron, het auditlogboek.
admin-protocol-class = Klasse
admin-protocol-mode = Modus
admin-protocol-detected = Gedetecteerd
admin-protocol-enforced = Geweigerd
admin-protocol-last-seen = Laatst gezien
admin-protocol-never = Nooit
admin-protocol-mode-off = Uit
admin-protocol-mode-detect = Detecteren
admin-protocol-mode-enforce = Afdwingen
admin-protection-tab-protocol-guard = Protocolbewaking
admin-protocol-action = Geldende actie
admin-protocol-mode-mixed = Gemengd
admin-protocol-tile-detected = Gedetecteerd, toegestaan
admin-protocol-tile-detected-help = Verzoeken die overeenkwamen met een klasse die op Detecteren staat. Ze zijn gelogd en geteld en toch bediend.
admin-protocol-tile-refused = Geweigerd
admin-protocol-tile-refused-help = Verzoeken die zijn geweigerd omdat een klasse op Afdwingen ze trof.
admin-protocol-tile-enforcing = Afdwingende klassen
admin-protocol-tile-enforcing-value = { $on } van { $total }
admin-protocol-tile-would = Afdwingen zou weigeren
admin-protocol-tile-would-help = Detecties in klassen die alleen detecteren. Het afdwingen van die klassen zou zoveel verzoeken hebben geweigerd.
admin-protocol-since-start = Tellingen sinds de laatste start van de server; ze worden bij een herstart gewist.
admin-protocol-hide-zero = Rijen met nul verbergen
admin-protocol-show-all = Alle rijen tonen
admin-protocol-edit-policies = Beleid bewerken
admin-protocol-empty = Nog geen tellers van de protocolbewaking.
admin-protocol-group-framing = Framing en smuggling
admin-protocol-group-host = Host en verzoekdoel
admin-protocol-group-headers = Headers
admin-protocol-group-limits = Limieten
admin-protocol-group-methods = Methoden en uitzonderingen
admin-protocol-group-help-framing = Hoe een verzoek aangeeft waar zijn body eindigt. Dubbelzinnigheid hier is de basis van request smuggling.
admin-protocol-group-help-host = Welke host een verzoek noemt en welk pad het opvraagt.
admin-protocol-group-help-headers = Herhaalde, te grote of niet-vertrouwde headers.
admin-protocol-group-help-limits = Hoe lang een pad, query, header of body mag zijn voordat het wordt gemeld.
admin-protocol-group-help-methods = Welke HTTP-methoden worden geaccepteerd en welke routes de heuristische klassen overslaan.
admin-protocol-group-total = { $detected } gedetecteerd, { $refused } geweigerd
admin-protocol-group-quiet = Niets gedetecteerd in deze groep.
admin-protocol-class-framing = Verzoekframing
admin-protocol-class-body = Bodyframing
admin-protocol-class-host = Host-syntaxis
admin-protocol-class-hostPinning = Host vastzetten
admin-protocol-class-pathControl = Stuurtekens in pad
admin-protocol-class-target = Trucs met het verzoekdoel
admin-protocol-class-pathLength = Lengte van pad en query
admin-protocol-class-method = HTTP-methoden
admin-protocol-class-duplicateHeaders = Herhaalde headers
admin-protocol-class-forwarded = Doorstuurheaders
admin-protocol-class-headerHygiene = Headerhygiëne
admin-protocol-class-help-framing = Content-Length met Transfer-Encoding, of tegenstrijdige lengtes. Blokkeren kan alleen clients breken die ongeldige verzoeken sturen.
admin-protocol-class-help-body = Een body bij GET of HEAD, een aangegeven lengte boven de limiet of een ongeldige Expect-header.
admin-protocol-class-help-host = Ontbrekende, lege, herhaalde of misvormde Host-header.
admin-protocol-class-help-hostPinning = Host die niet de openbare naam is. Een proxy of gezondheidscontrole met een interne naam zou bij afdwingen worden geweigerd.
admin-protocol-class-help-pathControl = NUL, stuurtekens of gecodeerde regeleinden in het pad.
admin-protocol-class-help-target = Dubbele codering, puntsegmenten, lege segmenten en backslashes in het pad.
admin-protocol-class-help-pathLength = Een pad of query die langer is dan de ingestelde limieten.
admin-protocol-class-help-method = Een methode buiten de toegestane lijst, zoals TRACE of CONNECT.
admin-protocol-class-help-duplicateHeaders = Een header die maar één keer hoort voor te komen maar meerdere keren voorkomt.
admin-protocol-class-help-forwarded = Forwarded- of X-Forwarded-*-headers van een peer die geen vertrouwde proxy is. Ze worden hoe dan ook nooit vertrouwd.
admin-protocol-class-help-headerHygiene = Te veel headers, te grote waarden of cookies, niet-ASCII-bytes of een upgrade buiten de WebSocket-route.
admin-protocol-panel-title = Beleid van de HTTP-protocolbewaking
admin-protocol-panel-help = Elke klasse is Uit, Detecteren (tellen en loggen, toch bedienen) of Afdwingen (weigeren). Wijzigingen gelden zonder herstart voor nieuwe verzoeken. Elke rij toont de standaardwaarde, de bron en de live tellers.
admin-protocol-panel-denied = Voor het lezen van instellingen is de machtiging settings.read nodig.
admin-protocol-panel-unavailable = De instellingen van de protocolbewaking konden niet worden geladen.
admin-protocol-overall = Algemene modus
admin-protocol-overall-help = Zet elke klasse hieronder op dezelfde modus. Stel een afzonderlijke klasse in op haar eigen rij.
admin-protocol-overall-now = Nu:
admin-protocol-would-hint = Sinds de server startte, hebben klassen die alleen detecteren { $count } verzoeken gezien die afdwingen zou weigeren. Tellingen gelden sinds de start, niet voor een venster van 24 uur.
admin-protocol-mode-applied = { $count } klassen ingesteld op { $mode }.
admin-protocol-enforce-title = Elke klasse van de protocolbewaking afdwingen?
admin-protocol-enforce-body = Afdwingen weigert verzoeken die met een klasse overeenkomen, ook heuristische die kunnen overeenkomen met proxy's, gezondheidscontroles of uploads. Detectie heeft { $count } van zulke verzoeken gezien sinds de server startte. Vergrendelde of door de omgeving vastgezette klassen behouden hun waarde.
admin-protocol-enforce-confirm = Alles afdwingen
admin-protocol-stat-line = { $detected } gedetecteerd, { $refused } geweigerd sinds de start.
admin-protection-tab-admin-probe = Verkenning
admin-probe-mode = Schakelaar voor bescherming tegen verkenning
admin-probe-mode-on = Aan
admin-probe-mode-off = Uit
admin-probe-mode-help = Aan: een bron die blijft vragen naar de beheerconsole, scannerpaden of mislukte beheeraanmeldingen veroorzaakt, wordt vertraagd en daarna geblokkeerd. Uit: er wordt niets geteld of geblokkeerd. Een blokkade weigert ook de mailapp vanaf dat adres, dus houd gedeelde bedrijfsnetwerken in de lijst van nooit geblokkeerde netwerken.
admin-probe-enable-title = Bescherming tegen verkenning inschakelen?
admin-probe-enable-body = Bronnen die blijven zoeken naar de beheerconsole worden vertraagd en daarna geblokkeerd, en een blokkade weigert elk verzoek van dat adres, de mailapp inbegrepen. Voeg eerst gedeelde bedrijfsnetwerken toe aan de lijst van nooit geblokkeerde netwerken.
admin-probe-enable-confirm = Inschakelen
admin-probe-stats-title = Verkenningsactiviteit
admin-probe-last-seen = Laatste verkenning gezien
admin-probe-evidence-title = Bewijs per soort
admin-probe-settings-unavailable = De instellingen voor landblokkade konden niet worden geladen.
admin-probe-edit-policies = Beleid bewerken
admin-probe-summary-loading = Verkenningsoverzicht laden.
admin-probe-summary-unavailable = Het verkenningsoverzicht kon niet worden geladen.
admin-probe-group-detection = Detectie en bewijs
admin-probe-group-help-detection = Welke verzoeken als verkenning tellen, welke paden scanners bekend zijn te vragen, en hoeveel missers worden vergeven voordat een bron wordt vertraagd.
admin-probe-group-responses = Antwoorden en blokkades
admin-probe-group-help-responses = Hoe een bron wordt vertraagd, hoe lang ze wordt geblokkeerd, hoe herhaalde blokkades groeien en welke status een geblokkeerd verzoek krijgt.
admin-probe-group-countries = Landen en vertrouwensniveaus
admin-probe-group-help-countries = Blokkeert een bron die de beheerconsole verkent vanuit een land waar geen recente aanmelding is geslaagd. Vereist een landendatabase; zonder wordt niets geblokkeerd. Bekende bronnen en beheerders worden nooit geteld.
admin-probe-group-exemptions = Uitzonderingen en toelatingslijsten
admin-probe-group-help-exemptions = Netwerken en landen die nooit worden geteld of geblokkeerd. Voeg het kantoornetwerk toe en de landen waarvandaan beheerders aanmelden.
admin-probe-group-logging = Audit en logging
admin-probe-group-help-logging = Wat het auditlogboek en de fail2ban-regel vastleggen over een geblokkeerde bron.
admin-insights-range = Bereik
admin-insights-range-15m = Laatste 15 minuten
admin-insights-range-1h = Laatste uur
admin-insights-range-6h = Laatste 6 uur
admin-insights-range-24h = Laatste 24 uur
admin-insights-unsupported = Deze server meldt nog geen geschiedenis van verzoekbescherming.
admin-insights-error = De geschiedenis van de verzoekbescherming kon niet worden geladen.
admin-insights-scope = Geteld op deze server sinds { $from }, in stappen van { $step } min. Alleen tellingen, in het geheugen bewaard: ze beginnen opnieuw wanneer de server herstart en worden niet tussen replica's gedeeld.
admin-insights-aggregate = Activiteit van geaggregeerde bescherming
admin-insights-adaptive = Activiteit van adaptieve bescherming
admin-insights-summary = Activiteit
admin-insights-evaluated = Beoordeelde verzoeken
admin-insights-allowed = Toegestaan
admin-insights-throttled = Vertraagd
admin-insights-blocked = Geblokkeerd

# -- Machine translation (2026-11): added to match en ---------------------
admin-insights-limited = Vertraagd of geblokkeerd
admin-insights-limited-share = Beperkt aandeel
admin-insights-limited-share-help = Vertraagde of geblokkeerde verzoeken als aandeel van de beoordeelde. Een budget is geen meter: het telt per adres, account of klasse, dus er bestaat geen enkel vulniveau.
admin-insights-top-budget = Meest beperkte budget
admin-insights-top-class = Meest beperkte user-agentklasse
admin-insights-none = Geen
admin-insights-limited-count = { $count } beperkt
admin-insights-class-other = Overige klassen
admin-insights-over-time = Verzoeken in de tijd
admin-insights-per-step = Verzoeken per { $minutes } min
admin-insights-over-time-summary = In dit bereik zijn { $allowed } verzoeken toegestaan, { $throttled } vertraagd en { $blocked } geblokkeerd.
admin-insights-time = Tijd
admin-insights-budgets = Beperkt aandeel per budget
admin-insights-budgets-unit = Percentage van de verzoeken van elk budget
admin-insights-budgets-summary = Hoe vaak elk budget in dit bereik een verzoek beperkte. De tabel toont de tellingen.
admin-insights-budget = Budget
admin-insights-classes = Verzoeken per geclaimde user-agentklasse
admin-insights-classes-unit = Verzoeken, anonieme routes met een user-agentregel
admin-insights-classes-summary = Klassen worden geclaimd via de User-Agent-header, die elke client kan vervalsen. Alleen klassen met een verzoek in dit bereik verschijnen.
admin-insights-class = Klasse
admin-insights-empty = In dit bereik zijn geen verzoeken geteld.
admin-insights-empty-classes = In dit bereik is geen user-agentklasse geteld.
admin-insights-budget-client = Per adres
admin-insights-budget-account = Per account
admin-insights-budget-admin = Per beheerder
admin-insights-budget-userAgent = User-agentklassen
admin-insights-simulation = Laatste simulatie
admin-insights-simulation-none = De simulator is in deze sessie niet uitgevoerd.
admin-insights-mode = Adaptieve modus
admin-insights-objects = Gevolgde objecten
admin-insights-objects-unavailable = Niet beschikbaar
admin-insights-objects-capacity = Capaciteit { $capacity }
admin-insights-restrictions = Toegepaste beperkingen
admin-insights-restrictions-help = Verzoeken die door een adaptieve regel in de modus Afdwingen zijn vertraagd of geblokkeerd.
admin-insights-observed = Zouden zijn beperkt
admin-insights-observed-help = Adaptieve acties vastgelegd in de modus alleen waarnemen; er is niets geweigerd.
admin-insights-top-rule = Meest geactiveerde regel
admin-insights-times = { $count } keer
admin-insights-tier-requests = Verzoeken: { $tier }
admin-insights-no-deescalation = De server telt de-escalaties en uitzonderingstreffers nog niet, dus ze worden niet getoond.
admin-insights-actions-time = Adaptieve acties in de tijd
admin-insights-throttles = Vertragingen
admin-insights-blocks = Blokkades
admin-insights-actions-summary = { $throttles } vertragingen en { $blocks } blokkades zijn besloten; { $enforced } ervan zijn afgedwongen.
admin-insights-empty-actions = In dit bereik is geen adaptieve actie besloten.
admin-insights-tiers = Verzoeken per vertrouwensniveau
admin-insights-tiers-unit = Verzoeken per niveau
admin-insights-tiers-summary = Onbekende bronnen, bekende bronnen (een recente geslaagde aanmelding) en aangemelde verzoeken. Alleen de hoeveelheid van anonieme bronnen schaalt mee met het niveau.
admin-insights-tier = Niveau
admin-insights-requests = Verzoeken
admin-insights-share = Aandeel
admin-insights-rules = Meest geactiveerde regels
admin-insights-rules-unit = Aantal keren dat een regel een vertraging of blokkade besloot
admin-insights-rules-summary = Gerangschikt naar hoe vaak elke adaptieve regel in dit bereik afging.
admin-insights-rule = Regel
admin-insights-times-col = Keren
admin-insights-empty-rules = In dit bereik is geen adaptieve regel afgegaan.
admin-insights-share-of = { $share } van de verzoeken
admin-nav-encryption = Versleuteling
admin-nav-retention = Bewaartermijnen

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
admin-obs-client-errors = Fouten van klanten

admin-session-linked-device = Origin-sessie: { $device }

admin-session-linked-line = Toegang tot gekoppelde mailbox · vanaf { $origin }

admin-session-linked-line-hidden = Gekoppelde mailboxtoegang

admin-session-linked-open = Open een origin-account

admin-session-linked-removed = Toegang tot gekoppelde mailbox · oorsprongsaccount verwijderd

admin-session-linked-restricted = Toegang tot gekoppelde mailbox · herkomst niet getoond (geen toegang tot dat account)

admin-egress-class-system_mail = E-mail inschakelen (SMTP)

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-session-block-account-body = Hiermee worden de actieve Mailwoman-sessies van het account beëindigd en worden toekomstige aanmeldingen geblokkeerd totdat een beheerder de blokkering opheft.

admin-session-block-account-done = Aanmeldingen van mailwoman geblokkeerd voor { $account }.

admin-session-block-account-title = Aanmeldingen voor { $account } blokkeren?

admin-session-block-account-unavailable = Dit account is al geblokkeerd of niet langer actief.

admin-session-block-ip = Blokkeer IP { $ip }

admin-session-block-ip-body = Hierdoor worden applicatieverzoeken van dit adres voor alle domeinen geblokkeerd, inclusief verzoeken van actieve sessies. Iedereen die dit adres deelt, kan de toegang kwijtraken, ook jij.

admin-session-block-ip-day = 1 dag

admin-session-block-ip-done = IP { $ip } geblokkeerd.

admin-session-block-ip-duration = Blokduur

admin-session-block-ip-hour = 1 uur

admin-session-block-ip-quarter-hour = 15 minuten

admin-session-block-ip-title = IP { $ip } blokkeren?

admin-session-block-ip-week = 7 dagen

admin-sso-authentik-copy = Kopieer { $field }

admin-sso-authentik-copy-error = Selecteer het adres en kopieer het handmatig.

admin-sso-authentik-discovery = OpenID-configuratie URL

admin-sso-authentik-launch = Applicatie starten URL

admin-sso-authentik-paste = U kunt ook de OIDC-uitgever van de toepassing, ontdekking URL of SAML metagegevens URL voor het geselecteerde protocol plakken.

admin-sso-authentik-scim = SCIM basis URL

admin-sso-mailbox-access = Vereisten voor inloggen op postbus

admin-sso-mailbox-access-help = Beide lijsten zijn van toepassing bij het inloggen, ook voor ingerichte gebruikers. Lege lijsten voegen geen beperkingen toe. Deze regels verlenen nooit beheerderstoegang.

admin-sso-mailbox-all = Lid van elke groep

admin-sso-mailbox-any = Lid van minimaal één groep

admin-sso-mailbox-email = Een toegewezen mailbox-e-mail vereisen

admin-sso-mailbox-email-help = Weiger aanmelding als de e-mailclaim ontbreekt of onvolledig is. Dit voorkomt terugvallen op de gebruikersnaam, het onderwerp of de NameID.

admin-sso-mailbox-groups-help = Voer één exacte, hoofdlettergevoelige groepsnaam tegelijk in. Verzend meerdere groepen als afzonderlijke waarden in de toegewezen claim.

admin-sso-mailbox-groups-invalid = Gebruik maximaal 64 namen van elk 1–256 tekens, zonder controletekens.
