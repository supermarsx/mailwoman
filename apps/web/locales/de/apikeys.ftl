# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = API-Schlüssel
apikeys-heading = API-Schlüssel
apikeys-intro = Erstellen Sie eingeschränkte Schlüssel für Skripte und Integrationen. Jeder Schlüssel wird gehasht gespeichert, nur einmal angezeigt und kann einzeln widerrufen werden. Vergeben Sie den kleinsten Umfang, der ausreicht.

apikeys-label = Bezeichnung
apikeys-label-aria = Schlüsselbezeichnung
apikeys-label-placeholder = z. B. Backup-Skript

apikeys-create = Schlüssel erstellen
apikeys-saved = Ich habe ihn gespeichert

apikeys-reveal-warning = Kopieren Sie dieses Geheimnis jetzt — es wird nur einmal angezeigt und kann nicht erneut abgerufen werden.
apikeys-copy = Kopieren
apikeys-copy-aria = Geheimnis in die Zwischenablage kopieren
apikeys-copied = In die Zwischenablage kopiert

apikeys-error-need-label = Geben Sie dem Schlüssel eine Bezeichnung, damit Sie ihn später wiedererkennen
apikeys-error-create = Der Schlüssel konnte nicht erstellt werden
apikeys-error-revoke = Der Schlüssel konnte nicht widerrufen werden

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Vorhandene Schlüssel
apikeys-existing = Vorhandene Schlüssel
apikeys-none = Noch keine Schlüssel.
apikeys-created = erstellt am { $date }
apikeys-last-used = zuletzt verwendet am { $date }
apikeys-never-used = nie verwendet
apikeys-revoked-at = widerrufen am { $date }
apikeys-revoke = Widerrufen
apikeys-status-active = Aktiv
apikeys-status-revoked = Widerrufen

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Umfang
apikeys-capabilities = Berechtigungen
apikeys-cap-read = Lesen
apikeys-cap-send = Senden
apikeys-cap-delete = Löschen
apikeys-surface = Bereich
apikeys-surface-mail-label = E-Mail
apikeys-surface-pim-label = PIM (Kalender / Aufgaben / Notizen / Kontakte)
apikeys-accounts = Konten
apikeys-all-accounts = Alle Konten
apikeys-folders = Ordner
apikeys-all-folders = Alle Ordner
apikeys-folder-ids = Ordner-IDs (durch Kommas getrennt)
apikeys-folder-subset-aria = Ordnerauswahl
apikeys-constraints = Einschränkungen
apikeys-expiry = Gültigkeitsdauer (Tage)
apikeys-expiry-recommended = Wählen Sie eine kurze Laufzeit, damit ein gestohlener Schlüssel nur begrenzt genutzt werden kann.
apikeys-expiry-policy = Ihre Administration verlangt ein Ablaufdatum. Die Höchstdauer in Tagen beträgt { $days }.
apikeys-expiry-never = Ohne Ablaufdatum (nicht empfohlen)
apikeys-expiry-invalid = Geben Sie eine positive ganze Zahl von Tagen ein.
apikeys-expiry-too-long = Geben Sie eine ganze Zahl zwischen 1 und { $days } ein.
apikeys-rate-limit = Ratenbegrenzung (Anfragen/Min., leer = unbegrenzt)
apikeys-rate-limit-aria = Ratenbegrenzung
apikeys-ip-allowlist = IP-Zulassungsliste (CIDR/IP, durch Kommas getrennt; leer = alle)
apikeys-ip-allowlist-aria = IP-Zulassungsliste
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = lesen
apikeys-verb-send = senden
apikeys-verb-delete = löschen
apikeys-summary-mail = E-Mail
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = keine Aktionen
apikeys-summary-nothing = nichts
apikeys-summary-none = keine
apikeys-summary-verbs-on = { $verbs } für { $surfaces }
apikeys-summary-all-accounts = alle Konten
apikeys-summary-accounts = Konten: { $ids }
apikeys-summary-all-folders = alle Ordner
apikeys-summary-folders = Ordner: { $ids }
apikeys-summary-expires = läuft ab am { $date }
apikeys-summary-rate = { $n } Anfr./Min.
apikeys-summary-ips = IPs: { $ips }
apikeys-summary-mcp-tools = MCP-Werkzeuge: { $tools }
apikeys-summary-unattended = UNBEAUFSICHTIGTES Senden

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = MCP-Schlüssel
apikeys-mcp-heading = MCP-Schlüssel
apikeys-mcp-intro = Gewähren Sie einem KI-Agenten (über das Model Context Protocol) genau die Werkzeuge, die Sie auswählen. An den Agenten zurückgegebene E-Mail-Texte werden als nicht vertrauenswürdige Eingabe gekennzeichnet. Jedes Werkzeug wird einzeln gewährt.
apikeys-mcp-label-aria = Bezeichnung des MCP-Schlüssels
apikeys-mcp-label-placeholder = z. B. Assistenz-Agent
apikeys-mcp-create = MCP-Schlüssel erstellen
apikeys-mcp-reveal-warning = Kopieren Sie dieses Geheimnis jetzt — es wird nur einmal angezeigt.
apikeys-mcp-error-need-label = Geben Sie dem MCP-Schlüssel eine Bezeichnung
apikeys-mcp-error-need-tool = Gewähren Sie mindestens ein Werkzeug
apikeys-mcp-error-create = Der MCP-Schlüssel konnte nicht erstellt werden

apikeys-tools = Werkzeuge
apikeys-tools-group = MCP-Werkzeuge
apikeys-outbox-suffix = (über den Postausgang)

apikeys-unattended-aria = Unbeaufsichtigtes Senden
apikeys-unattended-allow = Unbeaufsichtigtes Senden erlauben (umgeht den Postausgang — erfordert Gegenzeichnung durch einen Administrator)
apikeys-unattended-pending = Unbeaufsichtigtes Senden bleibt inaktiv, bis ein Administrator diesen Schlüssel gegenzeichnet.
apikeys-unattended-disclosure = Standardmäßig landet ein gewährter Sendevorgang in Ihrem Postausgang und wartet, bis Sie ihn in der App bestätigen — eine Automatisierung kann nicht selbstständig senden. Unbeaufsichtigtes Senden ENTFERNT diesen Schritt der menschlichen Kontrolle, sodass dieser Schlüssel E-Mails ohne Bestätigung senden kann. Zusätzlich muss ein Administrator den Schlüssel gegenzeichnen. Gewähren Sie es nur einer Automatisierung, der Sie voll vertrauen; ein kompromittierter Schlüssel mit unbeaufsichtigtem Senden kann ohne Rückfrage E-Mails in Ihrem Namen senden.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = E-Mails durchsuchen
apikeys-tool-mail-search-desc = Nachrichten durchsuchen. Ergebnisse werden als nicht vertrauenswürdige Eingabe gekennzeichnet.
apikeys-tool-mail-read-label = E-Mails lesen
apikeys-tool-mail-read-desc = Einen Nachrichtentext lesen. Texte werden als nicht vertrauenswürdige Eingabe gekennzeichnet.
apikeys-tool-folders-list-label = Ordner auflisten
apikeys-tool-folders-list-desc = Postfachordner auflisten.
apikeys-tool-drafts-create-label = Entwürfe erstellen
apikeys-tool-drafts-create-desc = Einen Nachrichtenentwurf erstellen (wird nie automatisch gesendet).
apikeys-tool-mail-send-label = E-Mails senden
apikeys-tool-mail-send-desc = Eine Nachricht zur Bestätigung in der App in den Postausgang stellen.
apikeys-tool-calendar-read-label = Kalender lesen
apikeys-tool-calendar-read-desc = Kalendertermine lesen.
apikeys-tool-calendar-propose-label = Termine vorschlagen
apikeys-tool-calendar-propose-desc = Kalendertermine vorschlagen (nicht festlegen).
apikeys-tool-tasks-read-label = Aufgaben lesen
apikeys-tool-tasks-read-desc = Aufgaben lesen.
apikeys-tool-tasks-write-label = Aufgaben schreiben
apikeys-tool-tasks-write-desc = Aufgaben erstellen oder aktualisieren.
apikeys-tool-contacts-read-label = Kontakte lesen
apikeys-tool-contacts-read-desc = Kontakte lesen.
apikeys-surface-scripts-label = Sieve-Skripte verwalten

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API und MCP-Tasten

apikeys-access-intro = Verwalten Sie Anmeldeinformationen für Skripte, Integrationen und MCP-Clients.

apikeys-api-tools = API Werkzeugberechtigungen

apikeys-api-tools-help = Entdecken Sie gewährte Tools mit GET /api/v1/tools und rufen Sie sie mit POST /api/v1/tools/ gefolgt vom Toolnamen auf. Tool-Gewährungen erfordern Zugriff auf alle Ordner.

apikeys-clear-filters = Filter löschen

apikeys-column-expires = Läuft ab

apikeys-column-identity = Schlüssel

apikeys-column-last-used = Zuletzt verwendet

apikeys-column-permissions = Berechtigungen

apikeys-column-status = Status

apikeys-date-unknown = Unbekannt

apikeys-empty-help = Erstellen Sie einen API-Schlüssel für ein Skript oder eine Integration oder einen MCP-Schlüssel für einen Client, der Tools verwendet.

apikeys-filter-all = Alle Schlüssel

apikeys-filter-all-statuses = Alle Status

apikeys-filter-api = API-Tasten

apikeys-filter-mcp = MCP-Schlüssel

apikeys-filter-status = Schlüsselstatus

apikeys-filter-type = Schlüsseltyp

apikeys-list-error = Ihre Schlüssel konnten nicht geladen werden.

apikeys-no-expiry = Kein Ablauf

apikeys-no-matches = Keine Schlüssel entsprechen Ihren Filtern.

apikeys-release-disclosure = Die Freigabe des Postausgangs erfordert einen unbeaufsichtigten Versand und die Genehmigung eines Administrators. Es kann E-Mails übertragen, die auf Überprüfung warten.

apikeys-results = Zeigt { $shown } von { $total } Tasten · { $active } aktiv

apikeys-revoke-detail = Dieser Schlüssel funktioniert sofort nicht mehr. Jeder Kunde, der es nutzt, benötigt einen Ersatzschlüssel.

apikeys-revoke-key = Widerrufen: { $name }

apikeys-revoke-success = Schlüssel widerrufen.

apikeys-revoke-title = { $name } widerrufen?

apikeys-search = Suchschlüssel

apikeys-status-expired = Abgelaufen

apikeys-status-inactive = Inaktiv

apikeys-tool-attachments-download-desc = Lesen Sie einen Anhang von bis zu 512 KiB gemäß der Richtlinie für Postfachanhänge.

apikeys-tool-attachments-download-label = Laden Sie einen Anhang herunter

apikeys-tool-attachments-forward-desc = Leiten Sie einen von der Richtlinie genehmigten Anhang zur Überprüfung im Postausgang weiter.

apikeys-tool-attachments-forward-label = Einen Anhang weiterleiten in die Warteschlange stellen

apikeys-tool-attachments-list-desc = Listen Sie Anhangsnamen, MIME-Typen und -Größen für eine Nachricht auf.

apikeys-tool-attachments-list-label = Anhänge auflisten

apikeys-tool-calendar-list-desc = Listen Sie die Kalender des Kontos auf.

apikeys-tool-calendar-list-label = Kalender auflisten

apikeys-tool-contacts-books-desc = Listen Sie die Adressbücher des Kontos auf.

apikeys-tool-contacts-books-label = Adressbücher auflisten

apikeys-tool-contacts-delete-desc = Einen Kontakt nach ID löschen.

apikeys-tool-contacts-delete-label = Kontakt löschen

apikeys-tool-contacts-export-desc = Benannte Kontakte als vCard oder CSV exportieren.

apikeys-tool-contacts-export-label = Ausgewählte Kontakte exportieren

apikeys-tool-contacts-write-desc = Erstellen oder aktualisieren Sie einen Kontakt. Geben Sie eine Kontakt-ID zum Aktualisieren an.

apikeys-tool-contacts-write-label = Kontakt speichern

apikeys-tool-count = { $count ->
        [one] { $count } Werkzeug
       *[other] { $count } Werkzeuge
    }

apikeys-tool-drafts-discard-desc = Verschieben Sie einen nicht gesendeten Entwurf in den Papierkorb.

apikeys-tool-drafts-discard-label = Entwurf verwerfen

apikeys-tool-drafts-list-desc = Listen Sie Nachrichten im Ordner „Entwürfe“ auf.

apikeys-tool-drafts-list-label = Listen Sie Entwürfe auf

apikeys-tool-drafts-queue-desc = Senden Sie einen Entwurf zur Überprüfung an den Postausgang.

apikeys-tool-drafts-queue-label = Vorhandenen Entwurf in die Warteschlange stellen

apikeys-tool-events-delete-desc = Löschen Sie ein Kalenderereignis oder eine wiederkehrende Serie.

apikeys-tool-events-delete-label = Veranstaltung löschen

apikeys-tool-events-write-desc = Speichern Sie ein Kalenderereignis, ohne Einladungen zu senden.

apikeys-tool-events-write-label = Ereignis erstellen oder bearbeiten

apikeys-tool-folders-create-desc = Erstellen Sie einen Benutzerordner. Geben Sie eine übergeordnete ID an, um es zu verschachteln.

apikeys-tool-folders-create-label = Ordner erstellen

apikeys-tool-folders-delete-desc = Löschen Sie einen Benutzerordner und entfernen Sie optional seine Nachrichten.

apikeys-tool-folders-delete-label = Benutzerordner löschen

apikeys-tool-folders-rename-desc = Benennen Sie einen Benutzerordner um.

apikeys-tool-folders-rename-label = Ordner umbenennen

apikeys-tool-group-attachments = Anhänge

apikeys-tool-group-calendar = Kalender

apikeys-tool-group-contacts = Kontakte

apikeys-tool-group-drafts = Entwürfe

apikeys-tool-group-events = Veranstaltungen

apikeys-tool-group-folders = Benutzerordner

apikeys-tool-group-keys = Schlüssel

apikeys-tool-group-messages = Nachrichten

apikeys-tool-group-notes = Notizen

apikeys-tool-group-notifications = Benachrichtigungen

apikeys-tool-group-outbox = Postausgang

apikeys-tool-group-sent = Gesendet

apikeys-tool-group-settings = Postfacheinstellungen

apikeys-tool-group-spam = Spam

apikeys-tool-group-tasks = Aufgaben

apikeys-tool-group-templates = Vorlagen

apikeys-tool-group-trash = Müll

apikeys-tool-keys-list-desc = Listen Sie die API- und MCP-Schlüsselbezeichnungen, öffentlichen Präfixe und Statusmetadaten des Kontos auf.

apikeys-tool-keys-list-label = Listen Sie wichtige Metadaten auf

apikeys-tool-keys-public-list-desc = Listen Sie Fingerabdrücke und Identitätsmetadaten der kryptografischen Schlüssel des Kontos auf.

apikeys-tool-keys-public-list-label = Listen Sie Public-Key-Identitäten auf

apikeys-tool-mail-archive-desc = Eine Nachricht ins Archiv verschieben.

apikeys-tool-mail-archive-label = Nachricht archivieren

apikeys-tool-mail-delete-desc = Löschen Sie eine Nachricht anhand ihrer ID und entfernen Sie sie aus allen Ordnern.

apikeys-tool-mail-delete-label = E-Mail dauerhaft löschen

apikeys-tool-mail-flag-desc = Setzen Sie die Markierung auf eine Nachricht.

apikeys-tool-mail-flag-label = Markieren oder Flag aufheben

apikeys-tool-mail-forward-desc = Leiten Sie den Nachrichtentext zur Überprüfung im Postausgang weiter. Auf Originalanhänge wird verzichtet.

apikeys-tool-mail-forward-label = Eine Nachricht weiterleiten in die Warteschlange stellen

apikeys-tool-mail-mark-read-desc = Legt den Lesestatus einer Nachricht fest.

apikeys-tool-mail-mark-read-label = Als gelesen oder ungelesen markieren

apikeys-tool-mail-move-desc = Verschieben Sie eine Nachricht anhand der Ordner-ID in ein Postfach.

apikeys-tool-mail-move-label = Nachricht verschieben

apikeys-tool-mail-smart-archive-desc = Verschieben Sie eine Nachricht an ein überprüftes Smart Archive-Ziel.

apikeys-tool-mail-smart-archive-label = Wenden Sie Smart Archive an

apikeys-tool-mail-smart-archive-preview-desc = Schlagen Sie Ziele aus der aktuellen Archivhistorie vor.

apikeys-tool-mail-smart-archive-preview-label = Vorschau des Smart Archive

apikeys-tool-mailbox-settings-list-desc = Lesen Sie die unterstützten Postfacheinstellungen, ihre Werttypen und ob sie geändert werden können.

apikeys-tool-mailbox-settings-list-label = Postfacheinstellungen lesen

apikeys-tool-mailbox-settings-write-desc = Aktualisieren Sie eine unterstützte Einstellung wie Nachrichtenvorschau, Zitatstil oder Smart Archive-Verhalten.

apikeys-tool-mailbox-settings-write-label = Postfacheinstellungen ändern

apikeys-tool-notes-list-desc = Lesen Sie die Notizen zum Konto.

apikeys-tool-notes-list-label = Notizen auflisten

apikeys-tool-notes-write-desc = Erstellen oder aktualisieren Sie eine Notiz. Geben Sie eine Notiz-ID zum Aktualisieren an.

apikeys-tool-notes-write-label = Notiz speichern

apikeys-tool-notifications-list-desc = Lesen Sie Benachrichtigungen aus dem Benachrichtigungscenter des Kontos.

apikeys-tool-notifications-list-label = Benachrichtigungen auflisten

apikeys-tool-notifications-mark-read-desc = Legen Sie den Lesestatus einer Benachrichtigung fest.

apikeys-tool-notifications-mark-read-label = Benachrichtigung als gelesen markieren

apikeys-tool-outbox-cancel-desc = Brechen Sie eine ausstehende Postausgangsübermittlung ab.

apikeys-tool-outbox-cancel-label = Ausstehende Übermittlung abbrechen

apikeys-tool-outbox-list-desc = Liste ausstehender Postausgangsübermittlungen, einschließlich zurückgehaltener E-Mails.

apikeys-tool-outbox-list-label = Liste ausstehender Einreichungen

apikeys-tool-outbox-release-desc = Geben Sie einen zur Überprüfung und Zustellung zurückgehaltenen Artikel frei.

apikeys-tool-outbox-release-label = Geben Sie zurückgehaltene E-Mails frei

apikeys-tool-sensitive = Empfindlich

apikeys-tool-sent-list-desc = Listen Sie Nachrichten im Ordner „Gesendet“ auf.

apikeys-tool-sent-list-label = Gesendete Nachrichten auflisten

apikeys-tool-spam-list-desc = Listen Sie Nachrichten im Junk-Ordner auf.

apikeys-tool-spam-list-label = Spam auflisten

apikeys-tool-spam-mark-desc = Markieren Sie eine Nachricht als Spam und verschieben Sie sie in den Junk-Ordner.

apikeys-tool-spam-mark-label = Als Spam markieren

apikeys-tool-spam-not-spam-desc = Löschen Sie die Spam-Markierung, markieren Sie eine Nachricht als kein Spam und verschieben Sie sie in den Posteingang.

apikeys-tool-spam-not-spam-label = Als kein Spam markieren

apikeys-tool-templates-delete-desc = Löschen Sie eine persönliche Antwortvorlage nach ID.

apikeys-tool-templates-delete-label = Persönliche Vorlage löschen

apikeys-tool-templates-list-desc = Lesen Sie die für dieses Konto verfügbaren Antwortvorlagen.

apikeys-tool-templates-list-label = Listenvorlagen

apikeys-tool-templates-personal-list-desc = Lesen Sie Ihre persönlichen Antwortvorlagen.

apikeys-tool-templates-personal-list-label = Lesen Sie persönliche Vorlagen

apikeys-tool-templates-replace-personal-desc = Speichern Sie eine vollständige persönliche Vorlagensammlung. Eine leere Sammlung löscht es.

apikeys-tool-templates-replace-personal-label = Ersetzen Sie persönliche Vorlagen

apikeys-tool-templates-write-desc = Speichern Sie einen Titel und einen Text für eine persönliche Antwortvorlage.

apikeys-tool-templates-write-label = Persönliche Vorlage erstellen oder bearbeiten

apikeys-tool-trash-empty-desc = Löschen Sie bis zu 100 überprüfte Papierkorbnachrichten pro Anruf dauerhaft.

apikeys-tool-trash-empty-label = Leeren Sie den Papierkorb

apikeys-tool-trash-list-desc = Listen Sie Nachrichten im Papierkorb auf.

apikeys-tool-trash-list-label = Listen Sie gelöschte Nachrichten auf

apikeys-tool-trash-move-desc = Eine Nachricht in den Papierkorb verschieben.

apikeys-tool-trash-move-label = In den Papierkorb verschieben

apikeys-tool-trash-restore-desc = Verschieben Sie eine gelöschte Nachricht in den Posteingang.

apikeys-tool-trash-restore-label = Aus dem Papierkorb wiederherstellen

apikeys-tool-warning-archive = Verschiebt die Nachricht aus ihren aktuellen Ordnern. Bestätigen Sie das Ziel.

apikeys-tool-warning-calendar = Ändert Kalenderdetails. Bestätigen Sie zunächst die Veranstaltung und die Teilnehmer.

apikeys-tool-warning-delete-folder = Löscht einen Ordner dauerhaft und kann seine Nachrichten entfernen. Bestätigen Sie den Ordner und ob sein Inhalt entfernt werden soll.

apikeys-tool-warning-delete-mail = Löscht Nachrichten dauerhaft. Bestätigen Sie die genauen Nachrichten, bevor Sie dem Client erlauben, sie zu löschen.

apikeys-tool-warning-delete-record = Löscht einen Kontodatensatz. Bestätigen Sie zunächst den genauen Artikel.

apikeys-tool-warning-export = Gibt Kontaktdaten an diesen Kunden weiter. Bestätigen Sie, welche Kontakte exportiert werden sollen.

apikeys-tool-warning-release = Kann gehaltene E-Mails ohne weitere Überprüfung als Sie senden. Erfordert die Genehmigung des Administrators.

apikeys-tool-warning-settings = Ändert das Postfachverhalten. Bestätigen Sie die Präferenz und ihren neuen Wert.

apikeys-tool-warning-share = Stellt potenziell private Inhalte in die Warteschlange. Bestätigen Sie die Empfänger und was sie erhalten werden.

apikeys-tool-warning-template-edit = Kann eine persönliche Vorlage überschreiben. Bestätigen Sie zunächst die Vorlagen-ID und den Inhalt.

apikeys-tool-warning-templates = Ersetzt alle Ihre persönlichen Vorlagen. Bestätigen Sie die neue Sammlung vor dem Speichern.

apikeys-tools-no-matches = Zu Ihrer Suche passen keine Tools.

apikeys-tools-search = Finden Sie ein Werkzeug

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = Unbeaufsichtigter Versand genehmigt
