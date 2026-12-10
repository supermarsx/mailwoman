# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Postfachkonto
linked-accounts-primary = Anmeldekonto
linked-accounts-unavailable = Nicht verfügbar
linked-accounts-title = Verknüpfte Postfächer
linked-accounts-description = Greifen Sie auf ein weiteres Postfach zu und behalten Sie dabei Ihre Hauptanmeldung bei. Jedes Postfach behält seine eigenen Einstellungen, Identitäten, Signaturen, Ordner und Entwürfe.
linked-accounts-add = Postfach verknüpfen
linked-accounts-address = Benutzername oder E-Mail-Adresse
linked-accounts-password = Passwort
linked-accounts-name = Anzeigename (optional)
linked-accounts-verify-help = Prüfen Sie die Zugangsdaten des Postfachs. Verlangt dieses Konto einen zweiten Faktor, schließen Sie ihn im nächsten Schritt ab. Ihre Hauptanmeldung bleibt unverändert.
linked-accounts-fields-required = Geben Sie einen Benutzernamen und ein Passwort ein. Der optionale Anzeigename darf höchstens 128 Zeichen haben.
linked-accounts-submit = Prüfen und verknüpfen
linked-accounts-cancel = Abbrechen
linked-accounts-disabled = Das Verknüpfen von Postfächern ist durch Ihre Kontorichtlinie deaktiviert.
linked-accounts-limit = Sie haben die von der Richtlinie erlaubte Höchstzahl verknüpfter Postfächer erreicht.
linked-accounts-reauth = Der Zugriff auf dieses Postfach ist abgelaufen. Erneuern Sie den Zugriff, um es weiter zu nutzen.
linked-accounts-unlink = Postfach trennen
linked-accounts-unlink-confirm = Trennen bestätigen
linked-accounts-open = Postfach öffnen
linked-accounts-unlink-help = Dadurch wird der Zugriff über Ihr Hauptkonto entfernt. Das Postfach und seine Nachrichten werden nicht gelöscht.
linked-accounts-switch-failed = Das Postfach konnte nicht geöffnet werden. Ihr vorheriges Postfach wurde nicht stillschweigend ersetzt.
linked-accounts-changed = Ihre Anmeldung hat sich geändert. Öffnen Sie die verknüpften Postfächer erneut, bevor Sie fortfahren.
linked-accounts-factor-title = Dieses Postfach prüfen
linked-accounts-factor-help = Schließen Sie den zweiten Faktor des verknüpften Postfachs ab. Ihre Hauptanmeldung ändert sich dadurch nicht.
linked-accounts-error = Die Postfachanfrage konnte nicht abgeschlossen werden. Prüfen Sie Ihr Konto und Ihre Verbindung und versuchen Sie es erneut.
linked-accounts-failed-reason = Die Postfachanfrage wurde nicht abgeschlossen. { $reason }
linked-accounts-switch-failed-reason = Das Postfach konnte nicht geöffnet werden. { $reason }
linked-accounts-unlink-failed = Das Postfach konnte nicht getrennt werden. { $reason }
linked-accounts-renew-gone = Dieses Postfach ist nicht mehr verknüpft.
linked-accounts-enrollment-required = Richten Sie den erforderlichen zweiten Faktor ein, indem Sie sich separat an diesem Postfach anmelden, und versuchen Sie dann erneut, es zu verknüpfen.
linked-accounts-password-change-required = Ändern Sie das Passwort dieses Postfachs über dessen eigene Anmeldung und versuchen Sie dann erneut, es zu verknüpfen.
linked-accounts-challenge-expired = Die Bestätigung ist abgelaufen. Beginnen Sie die Verknüpfung des Postfachs erneut.
linked-accounts-use = Verknüpfte Postfächer verwenden
linked-accounts-use-help = Erlaubt den Zugriff auf Ihre verknüpften Postfächer, sofern Ihre Administration dies gestattet. Das Ausschalten löscht weder die Verknüpfungen noch die Postfächer.
linked-accounts-primary-preference = Wechseln Sie zu Ihrem Hauptkonto, um diese Einstellung zu ändern.
linked-accounts-backend-unsupported = Verknüpfte Postfächer unterstützen derzeit geprüfte native IMAP-, POP3- und EWS-Konten. Proxy- und SSO-Konten werden nicht unterstützt.
linked-accounts-verification-required = Schließen Sie die Anmeldebestätigung ab und versuchen Sie es dann erneut.
linked-accounts-retry = Erneut versuchen
linked-accounts-first = Hauptkonto
linked-accounts-first-help = Wird nach der Anmeldung zuerst geöffnet
linked-accounts-set-first = { $address } als Hauptkonto festlegen
linked-accounts-set-first-short = Als Hauptkonto festlegen
linked-accounts-unread = { $count ->
    [one] { $count } ungelesene Nachricht
   *[other] { $count } ungelesene Nachrichten
}
linked-accounts-first-fallback = Ihr Haupt-Postfach ist nicht mehr verfügbar, daher wurde stattdessen Ihr Anmeldekonto geöffnet.
linked-accounts-restore-fallback = Das vor dem Neuladen der Seite geöffnete Postfach ist nicht mehr verknüpft oder ausgeschaltet, daher wurde stattdessen Ihr Anmeldekonto geöffnet.
linked-accounts-moved = { $name } wurde an Position { $position } von { $total } verschoben.
linked-accounts-drag = Zum Umsortieren ziehen
linked-accounts-reorder-help = Ziehen Sie ein Postfach am Griff, um die Reihenfolge zu ändern. Die Reihenfolge ist auf allen Geräten gleich.
linked-accounts-move-handle = { $name } umsortieren
linked-accounts-reorder-keys = Drücken Sie Alt und die Pfeiltaste nach oben oder unten, um dieses Postfach zu verschieben.
linked-accounts-rename = { $address } umbenennen
linked-accounts-rename-short = Umbenennen…
linked-accounts-nickname = Spitzname (nur für Sie sichtbar)
linked-accounts-nickname-for = Spitzname für { $address }
linked-accounts-nickname-invalid = Verwenden Sie höchstens { $max } Zeichen, ohne Steuerzeichen oder Zeichen zur Textrichtung.
linked-accounts-nickname-failed = Der Spitzname konnte nicht gespeichert werden. Versuchen Sie es erneut.
linked-accounts-primary-mailbox = Haupt-Postfach
linked-accounts-primary-mailbox-for = { $address } ist Ihr Haupt-Postfach
linked-accounts-expired = Zugriff abgelaufen
linked-accounts-renew = Zugriff erneuern
linked-accounts-renew-tooltip = Zugriff abgelaufen – erneuern
linked-accounts-renew-for = Der Zugriff auf { $address } ist abgelaufen. Zugriff erneuern
linked-accounts-renew-title = Zugriff auf { $name } erneuern
linked-accounts-renew-help = Melden Sie sich erneut an diesem Postfach an. Die Verknüpfung bleibt unverändert: gleicher Spitzname, gleiche Reihenfolge und gleiche Hauptkonto-Wahl.
linked-accounts-renew-submit = Zugriff erneuern
linked-accounts-renew-done = Der Zugriff auf { $name } wurde erneuert.
linked-accounts-renew-mismatch = Diese Anmeldung gehört zu einem anderen Postfach. Melden Sie sich als das Postfach an, für das diese Verknüpfung erstellt wurde.
linked-accounts-renew-password-rejected = Das Passwort wurde nicht akzeptiert. Prüfen Sie es und versuchen Sie es erneut.
linked-accounts-renew-password-only = Geben Sie das Passwort für { $address } ein. Die Verknüpfung bleibt unverändert: gleicher Spitzname, gleiche Reihenfolge und gleiche Hauptkonto-Wahl.
linked-accounts-renew-other-name = Mit einem anderen Namen anmelden
linked-accounts-renew-unreachable = Der Server des Postfachs war nicht erreichbar, daher wurde das Passwort nicht geprüft. Versuchen Sie es später erneut.
linked-accounts-renew-limit = Zu viele Versuche, dieses Postfach zu erneuern. Warten Sie einige Minuten und versuchen Sie es erneut.
linked-accounts-renew-credential-rejected = Der Server des Postfachs akzeptiert das gespeicherte Passwort nicht mehr. Es wurde möglicherweise geändert.
linked-accounts-renew-factor = Dieses Postfach verwendet die Zwei-Schritt-Verifizierung, daher kann sich sein Zugriff nicht selbst erneuern. Erneuern Sie ihn hier, wenn er endet.
linked-accounts-renew-zero-access = Der Zero-Access-Modus ist aktiv, daher speichert der Server das Passwort dieses Postfachs nicht. Erneuern Sie den Zugriff hier, wenn er endet.
linked-accounts-renew-policy = Ihre Administration erlaubt keine gespeicherten Postfachpasswörter. Erneuern Sie den Zugriff hier, wenn er endet.
linked-accounts-renew-unsupported = Diese Art von Postfach kann ihren Zugriff nicht selbst erneuern. Erneuern Sie ihn hier, wenn er endet.
linked-accounts-store-help = Das Postfachpasswort wird verschlüsselt auf diesem Server aufbewahrt, sodass sich der Zugriff selbst erneuert und Neustarts übersteht. Es wird nie wieder angezeigt oder an Ihren Browser gesendet. Postfächer mit Zwei-Schritt-Verifizierung werden durch erneute Anmeldung erneuert, wenn der Zugriff endet.
linked-accounts-store-zero-access = Der Zero-Access-Modus ist aktiv, daher speichert dieser Server das Postfachpasswort nicht. Erneuern Sie den Zugriff, wenn er endet.
linked-accounts-store-policy = Ihre Administration erlaubt keine gespeicherten Postfachpasswörter. Erneuern Sie den Zugriff, wenn er endet.
linked-accounts-open-for = { $address } öffnen
linked-accounts-unlink-for = { $address } trennen
linked-accounts-unlink-title = { $address } trennen?
linked-accounts-renew-revoked = Die Sitzungen dieses Postfachs wurden abgemeldet, daher erneuert sich sein Zugriff nicht mehr selbst, bis Sie sich hier erneut anmelden.
linked-accounts-empty = Noch keine verknüpften Postfächer. Verknüpfen Sie eines, um es aus der Postfachauswahl zu öffnen, ohne sich abzumelden.
linked-accounts-avatar-change = Avatar ändern
linked-accounts-avatar-change-for = Avatar für { $name } ändern
linked-accounts-avatar-title = Avatar
linked-accounts-avatar-kind = Avatar-Typ
linked-accounts-avatar-letter = Buchstabe
linked-accounts-avatar-icon = Symbol
linked-accounts-avatar-letter-label = Buchstabe
linked-accounts-avatar-letter-help = Ein bis { $max } Zeichen. Lassen Sie das Feld leer, um die Initialen anzuzeigen.
linked-accounts-avatar-letter-invalid = Verwenden Sie höchstens { $max } Zeichen, ohne Leerzeichen oder versteckte Zeichen.
linked-accounts-avatar-icon-choose = Symbol
linked-accounts-avatar-background = Hintergrund
linked-accounts-avatar-background-lower = den Hintergrund
linked-accounts-avatar-letter-colour = Buchstabenfarbe
linked-accounts-avatar-icon-colour = Symbolfarbe
linked-accounts-avatar-default = Standard
linked-accounts-avatar-auto = Automatisch
linked-accounts-avatar-auto-note = Automatische Farbe: { $ratio }:1 gegenüber dem Hintergrund, was WCAG AA erfüllt.
linked-accounts-avatar-contrast-ok = Kontrast { $ratio }:1 gegenüber dem Hintergrund, was WCAG AA erfüllt.
linked-accounts-avatar-contrast-low = Geringer Kontrast: { $ratio }:1 gegenüber dem Hintergrund. WCAG AA erfordert 4,5:1.
linked-accounts-avatar-use-auto = Automatisch verwenden
linked-accounts-avatar-reset = Zurücksetzen
linked-accounts-avatar-save = Speichern
linked-accounts-avatar-failed = Der Avatar konnte nicht gespeichert werden. Versuchen Sie es erneut.
linked-accounts-avatar-icon-briefcase = Aktentasche
linked-accounts-avatar-icon-office = Bürogebäude
linked-accounts-avatar-icon-laptop = Laptop
linked-accounts-avatar-icon-team = Team
linked-accounts-avatar-icon-store = Geschäft
linked-accounts-avatar-icon-chart = Diagramm
linked-accounts-avatar-icon-house = Haus
linked-accounts-avatar-icon-heart-home = Haus mit Herz
linked-accounts-avatar-icon-family = Familie
linked-accounts-avatar-icon-person = Person
linked-accounts-avatar-icon-smile = Lächeln
linked-accounts-avatar-icon-star = Stern
linked-accounts-avatar-icon-lock = Schloss
linked-accounts-avatar-icon-shield = Schild
linked-accounts-avatar-icon-eye-off = Durchgestrichenes Auge
linked-accounts-avatar-icon-key = Schlüssel
linked-accounts-avatar-icon-gear = Zahnrad
linked-accounts-avatar-icon-crown = Krone
linked-accounts-avatar-icon-wrench = Schraubenschlüssel
linked-accounts-avatar-icon-bolt = Blitz
linked-accounts-avatar-icon-inbox = Posteingang
linked-accounts-avatar-icon-receipt = Beleg
linked-accounts-avatar-icon-bell = Glocke
linked-accounts-avatar-icon-cart = Einkaufswagen
linked-accounts-avatar-icon-plane = Flugzeug
linked-accounts-avatar-icon-school = Schule
linked-accounts-go-to = Zum Konto wechseln: { $address }
linked-accounts-go-to-short = Zum Konto wechseln

linked-settings-inheritance-title = Einstellungen des Hauptkontos übernehmen
linked-settings-inheritance-help = Ausgewählte Gruppen übernehmen Standardwerte des Hauptkontos ohne lokale Überschreibung. Lokale Einstellungen und Administratorrichtlinien haben Vorrang. Designs, Signaturen, Zugangsdaten und Ordner-IDs werden nicht übernommen.
linked-settings-inherited = Vom Hauptkonto übernommen
linked-settings-primary-title = Vom Anmeldekonto verwaltet
linked-settings-primary-help = Dieser Bereich verwaltet das Anmeldekonto. Wechseln Sie zum Hauptkonto, um ihn zu konfigurieren. Postfacheinstellungen bleiben getrennt.
linked-settings-primary-open = Hauptkontoeinstellungen öffnen

linked-login-title = Direkte Anmeldung
linked-login-inherit = Administratorstandard verwenden
linked-login-allow = Direkte Anmeldung erlauben
linked-login-block = Nur verknüpfter Zugriff
linked-login-enforced = Vom Administrator vorgegeben

linked-accounts-preload = Verknüpfte Postfächer vorladen
linked-accounts-preload-help = Speichert Ordner und aktuelle Nachrichten verknüpfter Postfächer während der Sitzung für einen schnelleren Wechsel. Der E-Mail-Cache muss ebenfalls aktiviert sein.

provider-oauth-title = Verbindung zum Anbieter
provider-oauth-help = Verbinden Sie dieses Postfach mit Microsoft Graph oder der Gmail API über Ihre eigene App-Registrierung. Ein Administrator muss zuerst die Brücke aktivieren. Genehmigen Sie dieselbe E-Mail-Adresse wie dieses Postfach.
provider-oauth-provider = Anbieter
provider-oauth-client-id = Client-ID der Anwendung
provider-oauth-tenant = Microsoft-Mandant (optional)
provider-oauth-connect = Sicher verbinden
provider-oauth-device = Gerätecode verwenden
provider-oauth-device-help = Öffnen Sie die Anbieterseite und geben Sie diesen Code ein. Diese Seite prüft die Genehmigung automatisch.
provider-oauth-connected = Anbieter verbunden. Neu laden, um die neue Verbindung zu nutzen.
provider-oauth-failed = Die Verbindung konnte nicht hergestellt werden. Prüfen Sie App-Registrierung, Brückenberechtigungen und Postfachidentität und versuchen Sie es erneut.
provider-oauth-migration = Dieses Postfach enthält bereits Nachrichten eines anderen Backends. Vor dem Anbieterwechsel ist eine Migration erforderlich. Nachrichten und Verbindung wurden beibehalten.

linked-accounts-connection-indicator = Verbindungssymbole für Postfächer anzeigen
linked-accounts-connection-indicator-help = Ein kleines Statussymbol neben Postfachnamen anzeigen. Der Verbindungsstatus ist immer in den Einstellungen für verknüpfte Postfächer verfügbar. Administratoren können diese Einstellung vorgeben oder sperren.
linked-accounts-connection-unknown = Noch nicht geprüft

linked-accounts-preferences-title = Postfacheinstellungen

linked-accounts-selector-visible = Show zu { $address } im Konto Selektor

linked-accounts-show-selector = Angezeigt in Account Selector

linked-accounts-hide-selector = Verstopfen von Account Selector

linked-accounts-hover-folder-counts = Show folder count auf mailbox hover

linked-accounts-hover-folder-counts-help = Pause über eine Mailbox im Account-Pikern, um unlesene und Gesamtzahlen für Inbox, Spam und Notification-Folders zu sehen.

linked-accounts-folder-inbox = Posteingang

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } Ungelesen { $total } Gesamt
linked-accounts-backend-unavailable = Der Mailserver konnte die Anmeldung nicht abschließen. Bitte die Administration, die Verbindungseinstellungen des Postfachs zu prüfen.
