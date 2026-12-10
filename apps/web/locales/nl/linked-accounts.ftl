# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Mailboxaccount
linked-accounts-primary = Inlogaccount
linked-accounts-unavailable = Niet beschikbaar
linked-accounts-title = Gekoppelde mailboxen
linked-accounts-description = Open een andere mailbox terwijl u uw primaire login behoudt. Elke mailbox houdt zijn eigen voorkeuren, identiteiten, handtekeningen, mappen en concepten.
linked-accounts-add = Mailbox koppelen
linked-accounts-address = Gebruikersnaam of e-mailadres
linked-accounts-password = Wachtwoord
linked-accounts-name = Weergavenaam (optioneel)
linked-accounts-verify-help = Controleer de inloggegevens van de mailbox. Als dit account een tweede factor vereist, voltooit u die in de volgende stap. Uw primaire login blijft ongewijzigd.
linked-accounts-fields-required = Voer een gebruikersnaam en wachtwoord in. Houd de optionele weergavenaam onder de 129 tekens.
linked-accounts-submit = Controleren en koppelen
linked-accounts-cancel = Annuleren
linked-accounts-disabled = Het koppelen van mailboxen is uitgeschakeld door het beleid van uw account.
linked-accounts-limit = U hebt het maximale aantal gekoppelde mailboxen bereikt dat het beleid toestaat.
linked-accounts-reauth = De toegang tot deze mailbox is verlopen. Vernieuw de toegang om hem te blijven gebruiken.
linked-accounts-unlink = Mailbox ontkoppelen
linked-accounts-unlink-confirm = Ontkoppelen bevestigen
linked-accounts-open = Mailbox openen
linked-accounts-unlink-help = Hiermee verdwijnt de toegang via uw primaire account. De mailbox en de berichten erin worden niet verwijderd.
linked-accounts-switch-failed = De mailbox kon niet worden geopend. Uw vorige mailbox is niet stilzwijgend vervangen.
linked-accounts-changed = Uw login is gewijzigd. Open de gekoppelde mailboxen opnieuw voordat u verdergaat.
linked-accounts-factor-title = Deze mailbox verifiëren
linked-accounts-factor-help = Voltooi de tweede factor van de gekoppelde mailbox. Dit wijzigt uw primaire login niet.
linked-accounts-error = Het mailboxverzoek kon niet worden voltooid. Probeer het opnieuw nadat u uw account en verbinding hebt gecontroleerd.
linked-accounts-failed-reason = Het mailboxverzoek is niet voltooid. { $reason }
linked-accounts-switch-failed-reason = De mailbox kon niet worden geopend. { $reason }
linked-accounts-unlink-failed = De mailbox kon niet worden ontkoppeld. { $reason }
linked-accounts-renew-gone = Deze mailbox is niet meer gekoppeld.
linked-accounts-enrollment-required = Stel de vereiste tweede factor in door apart in te loggen op die mailbox en probeer de koppeling daarna opnieuw.
linked-accounts-password-change-required = Wijzig het wachtwoord van deze mailbox via de eigen login en probeer de koppeling daarna opnieuw.
linked-accounts-challenge-expired = De verificatie is verlopen. Begin opnieuw met het koppelen van de mailbox.
linked-accounts-use = Gekoppelde mailboxen gebruiken
linked-accounts-use-help = Sta toegang tot uw gekoppelde mailboxen toe als uw beheerder dat toestaat. Als u dit uitschakelt, worden de koppelingen en hun mailboxen niet verwijderd.
linked-accounts-primary-preference = Schakel over naar uw primaire account om deze voorkeur te wijzigen.
linked-accounts-backend-unsupported = Gekoppelde mailboxen ondersteunen momenteel geverifieerde native IMAP-, POP3- en EWS-accounts. Proxy- en SSO-accounts worden niet ondersteund.
linked-accounts-verification-required = Voltooi de loginverificatie en probeer het opnieuw.
linked-accounts-retry = Opnieuw proberen
linked-accounts-first = Primair
linked-accounts-first-help = Wordt als eerste geopend na het inloggen
linked-accounts-set-first = { $address } als primair instellen
linked-accounts-set-first-short = Als primair instellen
linked-accounts-unread = { $count ->
    [one] { $count } ongelezen bericht
   *[other] { $count } ongelezen berichten
}
linked-accounts-first-fallback = Uw primaire mailbox is niet meer beschikbaar, daarom is uw inlogaccount geopend.
linked-accounts-restore-fallback = De mailbox die open was voordat de pagina opnieuw werd geladen, is niet meer gekoppeld of is uitgeschakeld, daarom is uw inlogaccount geopend.
linked-accounts-moved = { $name } is verplaatst naar positie { $position } van { $total }.
linked-accounts-drag = Sleep om te herschikken
linked-accounts-reorder-help = Sleep een mailbox aan de greep om de volgorde te wijzigen. De volgorde is op elk apparaat hetzelfde.
linked-accounts-move-handle = { $name } herschikken
linked-accounts-reorder-keys = Druk op Alt en de pijl omhoog of omlaag om deze mailbox te verplaatsen.
linked-accounts-rename = { $address } hernoemen
linked-accounts-rename-short = Hernoemen…
linked-accounts-nickname = Bijnaam (alleen u ziet die)
linked-accounts-nickname-for = Bijnaam voor { $address }
linked-accounts-nickname-invalid = Gebruik maximaal { $max } tekens, zonder besturingstekens of tekens voor tekstrichting.
linked-accounts-nickname-failed = De bijnaam kon niet worden opgeslagen. Probeer het opnieuw.
linked-accounts-primary-mailbox = Primaire mailbox
linked-accounts-primary-mailbox-for = { $address } is uw primaire mailbox
linked-accounts-expired = Toegang verlopen
linked-accounts-renew = Toegang vernieuwen
linked-accounts-renew-tooltip = Toegang verlopen — vernieuwen
linked-accounts-renew-for = De toegang tot { $address } is verlopen. Toegang vernieuwen
linked-accounts-renew-title = Toegang tot { $name } vernieuwen
linked-accounts-renew-help = Log opnieuw in op deze mailbox. De koppeling blijft zoals ze is: dezelfde bijnaam, volgorde en primaire keuze.
linked-accounts-renew-submit = Toegang vernieuwen
linked-accounts-renew-done = Toegang tot { $name } vernieuwd.
linked-accounts-renew-mismatch = Die login hoort bij een andere mailbox. Log in als de mailbox waarvoor deze koppeling is gemaakt.
linked-accounts-renew-password-rejected = Het wachtwoord is niet geaccepteerd. Controleer het en probeer het opnieuw.
linked-accounts-renew-password-only = Voer het wachtwoord voor { $address } in. De koppeling blijft zoals ze is: dezelfde bijnaam, volgorde en primaire keuze.
linked-accounts-renew-other-name = Met een andere naam inloggen
linked-accounts-renew-unreachable = De server van de mailbox was niet bereikbaar, dus het wachtwoord is niet gecontroleerd. Probeer het later opnieuw.
linked-accounts-renew-limit = Te veel pogingen om deze mailbox te vernieuwen. Wacht een paar minuten en probeer het opnieuw.
linked-accounts-renew-credential-rejected = De server van de mailbox accepteert het opgeslagen wachtwoord niet meer. Mogelijk is het gewijzigd.
linked-accounts-renew-factor = Deze mailbox gebruikt tweestapsverificatie, dus de toegang kan niet vanzelf worden vernieuwd. Vernieuw hem hier wanneer die afloopt.
linked-accounts-renew-zero-access = De zero-accessmodus staat aan, dus de server bewaart het wachtwoord van deze mailbox niet. Vernieuw de toegang hier wanneer die afloopt.
linked-accounts-renew-policy = Uw beheerder staat geen opgeslagen mailboxwachtwoorden toe, dus vernieuw de toegang hier wanneer die afloopt.
linked-accounts-renew-unsupported = Dit type mailbox kan zijn toegang niet vanzelf vernieuwen. Vernieuw hem hier wanneer die afloopt.
linked-accounts-store-help = Het wachtwoord van de mailbox wordt versleuteld op deze server bewaard, zodat de toegang vanzelf wordt vernieuwd en herstarts overleeft. Het wordt nooit meer getoond of naar uw browser gestuurd. Mailboxen met tweestapsverificatie worden vernieuwd door opnieuw in te loggen wanneer de toegang afloopt.
linked-accounts-store-zero-access = De zero-accessmodus staat aan, dus deze server bewaart het mailboxwachtwoord niet. Vernieuw de toegang wanneer die afloopt.
linked-accounts-store-policy = Uw beheerder staat geen opgeslagen mailboxwachtwoorden toe. Vernieuw de toegang wanneer die afloopt.
linked-accounts-open-for = { $address } openen
linked-accounts-unlink-for = { $address } ontkoppelen
linked-accounts-unlink-title = { $address } ontkoppelen?
linked-accounts-renew-revoked = De sessies van deze mailbox zijn uitgelogd, dus de toegang wordt niet meer vanzelf vernieuwd totdat u hier opnieuw inlogt.
linked-accounts-empty = Nog geen gekoppelde mailboxen. Koppel er een om die vanuit de mailboxkiezer te openen zonder uit te loggen.
linked-accounts-avatar-change = Avatar wijzigen
linked-accounts-avatar-change-for = De avatar van { $name } wijzigen
linked-accounts-avatar-title = Avatar
linked-accounts-avatar-kind = Type avatar
linked-accounts-avatar-letter = Letter
linked-accounts-avatar-icon = Pictogram
linked-accounts-avatar-letter-label = Letter
linked-accounts-avatar-letter-help = Eén of maximaal { $max } tekens. Laat leeg om de initialen te tonen.
linked-accounts-avatar-letter-invalid = Gebruik maximaal { $max } tekens, zonder spaties of verborgen tekens.
linked-accounts-avatar-icon-choose = Pictogram
linked-accounts-avatar-background = Achtergrond
linked-accounts-avatar-background-lower = de achtergrond
linked-accounts-avatar-letter-colour = Letterkleur
linked-accounts-avatar-icon-colour = Pictogramkleur
linked-accounts-avatar-default = Standaard
linked-accounts-avatar-auto = Automatisch
linked-accounts-avatar-auto-note = Automatische kleur: { $ratio }:1 ten opzichte van de achtergrond, wat voldoet aan WCAG AA.
linked-accounts-avatar-contrast-ok = Contrast { $ratio }:1 ten opzichte van de achtergrond, wat voldoet aan WCAG AA.
linked-accounts-avatar-contrast-low = Laag contrast: { $ratio }:1 ten opzichte van de achtergrond. WCAG AA vereist 4,5:1.
linked-accounts-avatar-use-auto = Automatisch gebruiken
linked-accounts-avatar-reset = Herstellen
linked-accounts-avatar-save = Opslaan
linked-accounts-avatar-failed = De avatar kon niet worden opgeslagen. Probeer het opnieuw.
linked-accounts-avatar-icon-briefcase = Aktetas
linked-accounts-avatar-icon-office = Kantoorgebouw
linked-accounts-avatar-icon-laptop = Laptop
linked-accounts-avatar-icon-team = Team
linked-accounts-avatar-icon-store = Winkel
linked-accounts-avatar-icon-chart = Grafiek
linked-accounts-avatar-icon-house = Huis
linked-accounts-avatar-icon-heart-home = Huis met een hart
linked-accounts-avatar-icon-family = Gezin
linked-accounts-avatar-icon-person = Persoon
linked-accounts-avatar-icon-smile = Smiley
linked-accounts-avatar-icon-star = Ster
linked-accounts-avatar-icon-lock = Slot
linked-accounts-avatar-icon-shield = Schild
linked-accounts-avatar-icon-eye-off = Doorgestreept oog
linked-accounts-avatar-icon-key = Sleutel
linked-accounts-avatar-icon-gear = Tandwiel
linked-accounts-avatar-icon-crown = Kroon
linked-accounts-avatar-icon-wrench = Moersleutel
linked-accounts-avatar-icon-bolt = Bliksemschicht
linked-accounts-avatar-icon-inbox = Postvak IN
linked-accounts-avatar-icon-receipt = Bon
linked-accounts-avatar-icon-bell = Bel
linked-accounts-avatar-icon-cart = Winkelwagen
linked-accounts-avatar-icon-plane = Vliegtuig
linked-accounts-avatar-icon-school = School
linked-accounts-go-to = Ga naar account: { $address }
linked-accounts-go-to-short = Ga naar account

linked-settings-inheritance-title = Voorkeuren van hoofdaccount overnemen
linked-settings-inheritance-help = Geselecteerde groepen gebruiken standaardwaarden van het hoofdaccount zonder lokale overschrijving. Lokale keuzes en beheerbeleid gaan voor. Thema’s, handtekeningen, inloggegevens en map-ID’s worden niet overgenomen.
linked-settings-inherited = Overgenomen van hoofdaccount
linked-settings-primary-title = Beheerd door het aanmeldaccount
linked-settings-primary-help = Dit onderdeel beheert het aanmeldaccount. Schakel naar het hoofdaccount om het in te stellen. Postvakvoorkeuren blijven apart.
linked-settings-primary-open = Instellingen van hoofdaccount openen

linked-login-title = Rechtstreeks aanmelden
linked-login-inherit = Beheerdersstandaard gebruiken
linked-login-allow = Rechtstreeks aanmelden toestaan
linked-login-block = Alleen gekoppelde toegang
linked-login-enforced = Beheerd door de beheerder

linked-accounts-preload = Gekoppelde postvakken vooraf laden
linked-accounts-preload-help = Bewaart mappen en recente berichten van gekoppelde postvakken tijdens de sessie om sneller te wisselen. De e-mailcache moet ook ingeschakeld zijn.

provider-oauth-title = Providerverbinding
provider-oauth-help = Verbind dit postvak met Microsoft Graph of Gmail API via uw eigen appregistratie. Een beheerder moet de brug eerst inschakelen. Autoriseer hetzelfde e-mailadres als dit postvak.
provider-oauth-provider = Provider
provider-oauth-client-id = Client-ID van de toepassing
provider-oauth-tenant = Microsoft-tenant (optioneel)
provider-oauth-connect = Veilig verbinden
provider-oauth-device = Apparaatcode gebruiken
provider-oauth-device-help = Open de providerpagina en voer deze code in. Deze pagina controleert automatisch op goedkeuring.
provider-oauth-connected = Provider verbonden. Herlaad om de nieuwe verbinding te gebruiken.
provider-oauth-failed = De verbinding kon niet worden voltooid. Controleer de appregistratie, brugmachtigingen en postvakidentiteit en probeer opnieuw.
provider-oauth-migration = Dit postvak bevat al e-mail van een andere backend. Migratie is nodig voordat u van provider wisselt. Uw e-mail en verbinding zijn behouden.

linked-accounts-connection-indicator = Verbindingspictogrammen voor postvakken tonen
linked-accounts-connection-indicator-help = Toon een klein statuspictogram naast postvaknamen. De verbindingsstatus blijft beschikbaar in de instellingen voor gekoppelde postvakken. Beheerders kunnen deze voorkeur instellen of vergrendelen.
linked-accounts-connection-unknown = Nog niet gecontroleerd

linked-accounts-preferences-title = Postvakvoorkeuren

linked-accounts-selector-visible = Show uit { $address } In de account selector

linked-accounts-show-selector = Toon in account selector

linked-accounts-hide-selector = Verbergen van account selector

linked-accounts-hover-folder-counts = Show folder count op mailbox hover

linked-accounts-hover-folder-counts-help = Pauze over een mailbox in de account picker om onlees en totale rekeningen voor Inbox, Spam en meldingsmappen te zien.

linked-accounts-folder-inbox = Postvak IN

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } niet gelezen { $total } Totale
linked-accounts-backend-unavailable = De mailserver kon het aanmelden niet voltooien. Vraag je beheerder de verbindingsinstellingen van het postvak te controleren.
