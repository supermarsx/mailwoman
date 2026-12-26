# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Legen Sie fest, wie sich Benutzer für jede Mail-Domain verbinden und anmelden.
domain-editor-create = Erstellen und konfigurieren
domain-editor-host = Host
domain-editor-port = Port
domain-editor-tls = Verbindungssicherheit
domain-editor-implicit = TLS ab Verbindungsbeginn
domain-editor-no-tls = Keine Verschlüsselung
domain-editor-plaintext-warning = Diese Verbindung sendet Zugangsdaten und E-Mails ohne Transportverschlüsselung.
domain-editor-auth = Authentifizierung
domain-editor-password = Passwort (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth – noch nicht unterstützt
domain-editor-private = Private Netzwerkadressen für { $protocol } erlauben
domain-editor-enabled = Aktiviert
domain-editor-disabled = Deaktiviert
domain-editor-preferred = Bevorzugt
domain-editor-mode = Servermodus: { $mode } (für den gesamten Server festgelegt)
domain-editor-reload = Serverversion neu laden
domain-editor-enable = Domain aktivieren
domain-editor-disable = Domain deaktivieren
domain-editor-clear-preferred = Bevorzugte Domain aufheben
domain-editor-set-preferred = Als bevorzugte Domain festlegen
domain-editor-configure = { $name } konfigurieren
domain-editor-upstream = Verbindungseinstellungen
domain-editor-jmap = JMAP-Sitzungs-URL
domain-editor-mail-protocol = Protokoll für eingehende E-Mails
domain-editor-default = Serverstandard verwenden
domain-editor-caldav-url = CalDAV-URL
domain-editor-carddav-url = CardDAV-URL
domain-editor-use-protocol = { $protocol } konfigurieren
domain-editor-detect = Verbindungseinstellungen erkennen
domain-editor-proposal = Von { $source } erkannte Einstellungen. Vor dem Anwenden prüfen.
domain-editor-oauth-warning = Dieser Anbieter erfordert OAuth, das von dieser Verbindungseinrichtung nicht unterstützt wird. Dieser Vorschlag kann nicht angewendet werden.
domain-editor-apply-proposal = Vorschlag im Editor verwenden
domain-editor-discovery = Erkennungsrichtlinie
domain-editor-discovery-off = Aus
domain-editor-discovery-request = Auf Anforderung des Administrators erkennen
domain-editor-signin = Anmelderichtlinie
domain-editor-policy-help = Geben Sie ein Adressmuster pro Zeile ein. Regeln der Sperrliste haben Vorrang.
domain-editor-allowlist = Zulassungsliste
domain-editor-blocklist = Sperrliste
domain-editor-preview = Änderungen prüfen
domain-editor-preview-error = Der Server hat keine Vorschau der Änderungen geliefert. Es wurde nichts gespeichert.
domain-editor-saved = Domain aktualisiert.
domain-editor-aliases = Domain-Aliase
domain-editor-aliases-help = Aliase teilen die Konfiguration dieser Domain. Benutzernamen werden unverändert an den Upstream gesendet.
domain-editor-hosts = Zuordnung von Anmelde-Hosts
domain-editor-hosts-help = Einfache Benutzernamen an diesen Anmelde-Hosts werden zu dieser Mail-Domain erweitert.
domain-editor-add-aliases = Neuer Domain-Alias
domain-editor-add-hosts = Neuer Anmelde-Host
domain-editor-remove-mapping = { $value } entfernen
domain-editor-remove = Entfernen
domain-editor-add = Hinzufügen
domain-editor-review = Domain-Änderungen anwenden?
domain-editor-review-help = Die folgenden Einstellungen für { $name } werden geändert. Bestehende Servereinstellungen bleiben in Kraft, bis Sie sie anwenden.
domain-editor-apply = Änderungen anwenden
domain-editor-change-upstream = Verbindungseinstellungen
domain-editor-change-settings = Erkennungsrichtlinie
domain-editor-change-allowlist = Anmelde-Zulassungsliste
domain-editor-change-blocklist = Anmelde-Sperrliste
domain-editor-confirm-delete = { $name } löschen?
domain-editor-confirm-disable = { $name } deaktivieren?
domain-editor-confirm-switch = Nicht gespeicherte Änderungen verwerfen und eine andere Domain öffnen?
domain-editor-confirm-reload = Nicht gespeicherte Änderungen verwerfen und neu laden?
domain-editor-continue = Fortfahren
domain-editor-delete-help = Beim Löschen werden die Konfiguration und die Zuordnungen dieser Domain entfernt. Domains, die in Gebrauch oder als bevorzugt markiert sind, sind geschützt, sofern Sie das Löschen nicht ausdrücklich erzwingen.
domain-editor-force = Löschen erzwingen, auch wenn diese Domain bevorzugt ist oder angemeldete Konten hat
domain-editor-stale = Diese Domain wurde auf dem Server geändert. Ihr Entwurf bleibt erhalten. Laden Sie die Serverversion neu, bevor Sie es erneut versuchen.
domain-editor-none = Keine
domain-editor-private-summary = private Adressen erlaubt
domain-editor-before = Vorher
domain-editor-after = Nachher
domain-editor-diagnostics = Verbindungs- und DNS-Prüfungen
domain-editor-probe-help = Die Tests verwenden die gespeicherten Verbindungseinstellungen. Es werden weder Zugangsdaten noch E-Mails gesendet. Es sind höchstens sechs Prüfungen pro Minute erlaubt.
domain-editor-save-before-probe = Wenden Sie Ihren Entwurf an oder verwerfen Sie ihn, bevor Sie die gespeicherten Einstellungen testen.
domain-editor-test-connection = Gespeicherte Verbindungen testen
domain-editor-test-dns = DNS prüfen
domain-editor-probe-ran = Letzte Verbindungsprüfung: { $time }
domain-editor-no-endpoints = Es sind keine domainspezifischen Endpunkte konfiguriert. Diese Prüfung testet nicht den Serverstandard.
domain-editor-reachable = Verbindungsprüfung bestanden
domain-editor-unreachable = Verbindungsprüfung fehlgeschlagen
domain-editor-tls-unavailable = TLS-Details der Gegenstelle nicht verfügbar
domain-editor-cert-expiry = Zertifikat läuft am { $date } ab (noch { $days } Tage).
domain-editor-capabilities = Angekündigte Fähigkeiten
domain-editor-dns-absent = Es wurden keine passenden DNS-Einträge gefunden.
domain-editor-srv-order = Priorität { $priority }, Gewicht { $weight }
domain-editor-blocked-title = Durch fehlende Verbindungseinstellungen gesperrte Konten
domain-editor-blocked-count = { $count } Konten benötigen eine Domain-Konfiguration, bevor sie sich anmelden können.
domain-editor-blocked-domain-count = { $count } betroffene Konten
domain-editor-import-host = Zuvor verwendeter Server: { $host }
domain-editor-upstream-choices = Zuvor konfigurierte JMAP-Ursprünge
domain-editor-choose-upstream = Einen Ursprung zur Prüfung auswählen
domain-editor-back-list = Zurück zu den Domains
domain-editor-pages = Seiten der Domain-Konfiguration
domain-page-overview = Übersicht
domain-page-connections = Verbindungen und Erkennung
domain-page-policy = Anmelderichtlinie
domain-page-aliases = Domain-Aliase
domain-page-hosts = Anmelde-Hostnamen
domain-page-diagnostics = Diagnose
domain-editor-overview-help = Öffnen Sie eine Konfigurationsseite, um Verbindungen, Authentifizierung, Zugriffsregeln oder Domain-Zuordnungen zu ändern. Jede Verbindung hat einen eigenen Editor.
domain-list-edit = Bearbeiten
domain-list-clone = Klonen
domain-clone-help = Kopiert Verbindungen, Erkennungseinstellungen und Anmelderegeln in eine neue, deaktivierte Domain. Domain-Aliase, Anmelde-Hostnamen und die Zuweisung als bevorzugte Domain verbleiben beim Original. Prüfen Sie die neue Domain, bevor Sie sie aktivieren.
domain-list-quick-add = Schnell hinzufügen
domain-list-guided-add = Geführt hinzufügen
domain-list-search = Domain suchen
domain-list-no-match = Keine Domain entspricht dieser Suche.
domain-list-status = Status
domain-list-connections = Verbindungen
domain-list-actions = Aktionen
domain-list-connections-enabled = Aktive Verbindungen ({ $active } von { $total })
domain-list-actions-for = Aktionen für { $name }
domain-policy-how-title = Wie diese Regeln den Zugriff entscheiden
domain-policy-how = Diese Regeln steuern die Postfachanmeldung für diese Domain. Der Mail-Dienst muss die Zugangsdaten zuerst akzeptieren. Eine deaktivierte Domain lehnt die Anmeldung ab; ansonsten gewinnt jede passende Sperrlistenregel, auch wenn zugleich eine Zulassungsregel passt.
domain-policy-pattern-title = Adressmuster und Beispiele
domain-policy-patterns = Geben Sie eine E-Mail-Adresse oder ein Muster pro Zeile ein. Beim Abgleich wird die Groß-/Kleinschreibung ignoriert. Verwenden Sie * für eine beliebige Zeichenfolge: alice@example.com trifft eine Adresse, *@example.com trifft diese Domain, und sales*@example.com trifft Adressen, die mit sales beginnen. Dies sind einfache Platzhaltermuster, keine regulären Ausdrücke; ? hat keine besondere Bedeutung.
domain-policy-empty-title = Was leere Listen bedeuten
domain-policy-empty = Eine leere Zulassungsliste schränkt keine Adressen ein. Sobald sie eine Regel enthält, muss eine Adresse mindestens einer Zulassungsregel entsprechen. Eine leere Sperrliste sperrt keine zusätzlichen Adressen. Diese Listen umgehen nie deaktivierte Konten oder andere Anmeldeschutzmaßnahmen.
domain-policy-alias-title = Aliase und einfache Benutzernamen
domain-policy-alias = Alias-Adressen werden anhand ihrer übergeordneten Domain abgeglichen: alice@alias.example wird als alice@parent.example geprüft. Einfache Benutzernamen werden anhand der konfigurierten Anmelde-Host-Zuordnung oder der bevorzugten Domain erweitert. Diese Richtlinienprüfungen ändern nicht das für das Mail-Backend konfigurierte Format des Authentifizierungsnamens.
domain-policy-limits-title = Geltungsbereich, Speichern und Fehlersuche
domain-policy-limits = Dies sind Adressregeln, keine IP- oder Hostnamen-Zulassungslisten, und sie gewähren keinen Administratorzugriff. Prüfen und wenden Sie Änderungen an, um sie zu speichern. Eine Ablehnung kann weiterhin als ungültige Zugangsdaten erscheinen, wenn detaillierte Ablehnungsmeldungen deaktiviert sind. Nutzen Sie die Anmeldeprotokolle, um Richtlinienablehnungen von Anbieter-, Netzwerk- oder Authentifizierungsfehlern zu unterscheiden. Länderrichtlinie, Quell-IP-Beschränkungen, Wiederholungstakt und zusätzliche Authentifizierung bleiben getrennte Steuerungen.
domain-alias-new = Alias hinzufügen
domain-alias-edit = Alias bearbeiten
domain-alias-clone = Alias klonen
domain-alias-name = Alias-Domain
domain-alias-editor-help = Aliase erben die Konfiguration der übergeordneten Domain. Geben Sie den vollständigen Namen der Alias-Domain ein. Beim Bearbeiten wird der Alias atomar umbenannt; beim Klonen entsteht ein weiterer Alias für dieselbe übergeordnete Domain.
domain-alias-forbidden = Sie haben keine Berechtigung, Domain-Aliase zu ändern.

domain-overview-accounts = Verbundene Konten

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Anhangeinstellungen öffnen

domain-attachments-scope = Testet die gespeicherten Server- und Domänenanhangsregeln für { $domain }. Einzelne Postfachüberschreibungen liegen nicht in dieser Vorschau.

domain-login-test-address = Postfachadresse

domain-login-test-address-invalid = Geben Sie eine vollständige Postfachadresse in dieser Domäne oder einen ihrer konfigurierten Aliase ein.

domain-login-test-checking = Login wird getestet…

domain-login-test-egress = Ausgehende Verbindungen

domain-login-test-ews-grants = Überprüfen Sie, ob Bridge-ews genehmigt und aktiviert ist und sowohl Netz- als auch Konto-Backend-Zugriff gewährt wird.

domain-login-test-ews-missing = Die EWS-Brücke ist nicht registriert. Ein Administrator muss Bridge-ews registrieren, es genehmigen und Netzwerk- und Konto-Backend-Zugriff gewähren, bevor es aktiviert wird.

domain-login-test-ews-policy = Überprüfen Sie die EWS-Richtlinie

domain-login-test-ews-register = Registrieren Sie die EWS-Brücke

domain-login-test-ews-review = Überprüfen Sie die EWS-Brücke, die Postfachfunktionsberechtigungen und den ausgehenden Zugriff auf Exchange. Fragen Sie einen Administrator, wenn Sie keinen Zugriff haben.

domain-login-test-failed = Der { $protocol }-Server hat die Authentifizierungsprüfung nicht abgeschlossen.

domain-login-test-features = Funktionsberechtigungen

domain-login-test-help = Überprüfen Sie ein Passwort mithilfe des gespeicherten Upstreams für diese Domain. Dies testet die verschlüsselte IMAP-, POP3-, JMAP- oder EWS-Authentifizierung. Die Prüfung erstellt kein Mailwoman-Konto oder keine Mailwoman-Sitzung und speichert kein Passwort.

domain-login-test-password = Upstream-Passwort

domain-login-test-policy = Die { $protocol }-Authentifizierung wurde von der aktuellen Richtlinie abgelehnt.

domain-login-test-rejected = Der { $protocol }-Server hat die Anmeldeinformationen abgelehnt.

domain-login-test-run = Testen Sie die Anmeldung

domain-login-test-success = Der { $protocol }-Server akzeptierte die Anmeldeinformationen in { $ms } ms.

domain-login-test-timeout = Der { $protocol }-Server hat nicht rechtzeitig geantwortet.

domain-login-test-title = Testen Sie eine Kontoanmeldung

domain-login-test-tls = { $protocol } konnte keine vertrauenswürdige TLS-Verbindung herstellen.

domain-login-test-unavailable = Speichern und aktivieren Sie ein unterstütztes E-Mail-Backend für diese Domain, bevor Sie die Anmeldung testen.

domain-login-test-unsupported = Diese { $protocol }-Konfiguration unterstützt keine geschützte Passwortprüfung.
