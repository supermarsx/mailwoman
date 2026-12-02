# Translation is awaiting native review.

admin-cache-title = Cache-Wartung
admin-cache-help = Zwischengespeicherte E-Mail-Inhalte verfallen standardmäßig nach 60 Tagen ohne Nutzung. Beim Öffnen einer abgelaufenen Nachricht wird ihr Inhalt erneut heruntergeladen. Originalnachrichten, Entwürfe und geschützte lokale Inhalte bleiben erhalten.
admin-cache-expiry = Lebensdauer zwischengespeicherter Nachrichten
admin-cache-orphans = Nicht referenzierte Bodies und Speicherfreigabe
admin-cache-advanced = Batch-Grenzen und Zeitplanung
admin-cache-settings-help = Änderungen unterliegen den üblichen Richtlinien, Prüfungen und Audit-Protokollen der Administratoreinstellungen.
admin-cache-expiry-enabled = Zwischengespeicherte Nachrichteninhalte automatisch verfallen lassen
admin-cache-retention-days = Tage ohne Nutzung bis zum Ablauf
admin-cache-expiry-status = Ablauf zwischengespeicherter Bodies
admin-cache-expiry-result = Geprüft: { $scanned } · Gelöste Cache-Verweise: { $detached } · Geschützt: { $protected }
admin-cache-expiry-help = Nur Bodies, deren Wiederherstellung aus einem vorgelagerten Postfach bestätigt wurde, sind berechtigt. Scans und Kopfzeilenaktualisierungen verlängern die Inaktivitätsfrist nicht.
admin-cache-inspect = Cache-Speicher prüfen
admin-cache-inspect-help = Öffnen Sie die Datenbankübersicht, um zwischengespeicherte Nutzdaten, referenzierte Bodies und verwaiste Kopien zu messen.
admin-cache-no-status = In diesem Serverprozess wurde noch kein Ablauf-Batch abgeschlossen.
admin-cache-settings-unavailable = Die Cache-Einstellungen konnten nicht geladen werden.
admin-cache-change-log = Synchronisierungsverlauf
admin-cache-change-log-help = Alte Änderungsdatensätze verfallen standardmäßig nach 60 Tagen. Clients mit älteren Synchronisierungstokens erhalten eine Antwort zur vollständigen Neusynchronisierung.
admin-cache-no-sources = Für kein verbundenes Postfach ist derzeit ein erneuter Abruf bestätigt. Geschützte Inhalte bleiben erhalten.
admin-cache-wal-recycled = Zugewiesener WAL-Speicher wurde wiederverwendbar gemacht; die Bereinigung kann fortgesetzt werden.
admin-cache-wal-recovery = Die Bereinigung wartet auf WAL-Wiederherstellung oder Checkpointing. Ausstehende Journal-Daten bleiben erhalten.

admin-cache-removed-payload = Entfernter Cache-Inhalt
admin-cache-oversized = Bereinigung großer Nachrichtentexte verschoben
admin-cache-change-removed = Entfernte Einträge im Synchronisierungsverlauf

admin-cache-parsed-copies = Gelöschte Kopien verarbeiteter Nachrichteninhalte
admin-cache-parsed-bytes = Entfernte Daten verarbeiteter Nachrichteninhalte
admin-cache-change-chunked = In Teilmengen bereinigte Synchronisationsstände

# Public static representations only; process-local counters.
admin-cache-assets-title = RAM-Cache für öffentliche statische Dateien
admin-cache-assets-clear = Statischen Cache leeren
admin-cache-assets-help = Speichert nur öffentliche Dateien. Das Budget umfasst eigene residente Nutzdaten, keine laufenden Antworten und nicht den gesamten Prozessspeicher. Bereitgestellte Startseiten und Service Worker können bis zum Prüfintervall im Cache bleiben.
admin-cache-assets-clear-help = Leeren gibt gespeicherte Einträge frei; aktive Antworten laufen weiter. Aktives Vorladen kann den Cache erneut füllen. Die Zähler gelten für diesen Serverprozess.
admin-cache-assets-stale = Die Richtlinienaktualisierung ist fehlgeschlagen; die zuletzt angewendete Konfiguration bleibt aktiv.
admin-cache-assets-applied = Konfiguration angewendet: { $time }
admin-cache-assets-resident = Eigene Nutzdaten / Budget
admin-cache-assets-entries = Einträge / Grenze
admin-cache-assets-file = Effektive Grenze je eigener Datei
admin-cache-assets-loads = Aktiv / Grenze; wartend / Grenze
admin-cache-assets-hits = Treffer / angenommene Ladevorgänge / geteilte Wartevorgänge
admin-cache-assets-evictions = Verdrängt / abgelaufen / zu groß
admin-cache-assets-failures = Überlastungsablehnungen / fehlgeschlagene Aufgaben
admin-cache-assets-preload = Vorlademodus; gespeichert / übersprungen

admin-cache-assets-encoded = Komprimierte Nutzdaten / eigener Anteil
admin-cache-assets-encoding-loads = Geprüfte Begleitdateien / erzeugte Kodierungen
admin-cache-assets-encoding-help = Komprimierte öffentliche Dateien teilen sich das Cache-Budget. Begleitdateien werden mit den Rohdaten verglichen; angepasste Dateien werden bei einem begrenzten Cache-Fehlzugriff einmal kodiert. E-Mails, API-Daten und privates HTML sind ausgeschlossen.
admin-cache-prepared-title = Cache für vorbereitete E-Mail-Metadaten
admin-cache-prepared-help = Nur Metadaten; jede Antwort benötigt aktuelle Quellen- und Berechtigungsprüfungen.
admin-cache-prepared-enabled = Vorbereitete Metadaten aktivieren
admin-cache-prepared-budgetMiB = RAM-Budget (MiB)
admin-cache-prepared-maxEntries = Maximale Seiten im Cache
admin-cache-prepared-maxAccounts = Maximale Konten
admin-cache-prepared-idleSeconds = Aufbewahrung bei Inaktivität (Sekunden)
admin-cache-prepared-limits = Gehaltene und entfernte Ergebnisse bleiben angerechnet. Parser-, SQL- und RSS-Speicher sind separat. Die Standardwerte sind nicht für 10.000 Nutzer ausgelegt.
admin-cache-prepared-refresh = Gespeicherte Richtlinien gelten nach Veröffentlichung vor der nächsten geeigneten Vorbereitung. Deaktivieren macht alte Kandidaten ungültig; Status für diesen Prozess aktualisieren.
admin-cache-prepared-refresh-status = Status aktualisieren
admin-cache-prepared-memory = Angerechneter RAM / Budget
admin-cache-prepared-residents = Seiten / Grenze; Konten / Grenze
admin-cache-prepared-work = Zugelassen / 16; aktiv / 2; ausstehend
admin-cache-prepared-results = Treffer / Fehlschläge / Aufbauten / Verdrängungen
admin-cache-prepared-seeds = Initialisierungen / Zeilen; Invalidierungsfehler
admin-cache-prepared-unknown = Nicht beobachtet
