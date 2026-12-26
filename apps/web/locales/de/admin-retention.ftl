# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-title = Aufbewahrung des Auditprotokolls
admin-retention-intro = Wie lange Auditeinträge pro Kategorie aufbewahrt werden. Eine Kategorie ohne eigenen Wert folgt dem Standard; ohne Standard werden alle Einträge behalten. Eine Rechtssperre stoppt die Bereinigung ihrer Kategorie, und eine Sperre auf dem Standard stoppt sie für alle. Änderungen und Bereinigungen werden im Auditprotokoll erfasst.
admin-retention-loading = Aufbewahrungsrichtlinie wird geladen…
admin-retention-unavailable = Die Aufbewahrung des Auditprotokolls ist auf diesem Server nicht verfügbar.
admin-retention-never = Es wurden noch keine Einträge bereinigt.

# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = Jeder Speicher, was er enthält und was ihn bereinigt, ist in docs/admin/retention.md aufgeführt.
admin-retention-stats = Bereinigung
admin-retention-tile-last = Letzte Bereinigung
admin-retention-tile-next = Nächste Bereinigung
admin-retention-tile-removed = Bei der letzten Bereinigung entfernte Zeilen
admin-retention-tile-state = Zustand
admin-retention-state-on = An
admin-retention-state-off = Aus
admin-retention-state-running = Läuft
admin-retention-none = Nicht geplant
admin-retention-run-heading = Bereinigung ausführen
admin-retention-dry-run = Vorschau (Probelauf)
admin-retention-dry-running = Wird gezählt…
admin-retention-dry-result = Zeilen, die entfernt oder reduziert würden: { $total }
admin-retention-dry-none = Nichts ist älter als sein Limit.
admin-retention-run-confirm = Jetzt ausführen
admin-retention-run-started = Die Bereinigung wurde gestartet. Die Zahlen werden nach ihrem Ende aktualisiert.
admin-retention-run-refresh = Aktualisieren
admin-retention-held = { $count } Konto/Konten stehen unter Rechtssperre und werden übersprungen.
admin-retention-stores = Speicher
admin-retention-col-store = Speicher
admin-retention-col-data = Enthält
admin-retention-col-limit = Aufbewahrung
admin-retention-col-rows = Zeilen
admin-retention-col-size = Größe
admin-retention-col-last = Letzte Bereinigung
admin-retention-col-purged = Insgesamt entfernt
admin-retention-col-owner = Entfernt durch
admin-retention-owner-sweeper = Aufbewahrungsbereinigung
admin-retention-owner-existing = Eigener Job
admin-retention-limit-days = { $days } Tage
admin-retention-limit-grace = { $days } Tage nach Ablauf
admin-retention-limit-ip = Reduziert nach { $days } Tagen
admin-retention-limit-forever = Dauerhaft aufbewahrt
admin-retention-limit-fixed = { $days } Tage (fest)
admin-retention-limit-policy = Gemäß Richtlinie
admin-retention-forever-warning = Ein Limit von 0 behält diese Daten, bis sie von Hand gelöscht werden.
admin-retention-edit = Bearbeiten
admin-retention-error = Die letzte Bereinigung dieses Speichers ist fehlgeschlagen: { $error }
admin-retention-limits = Limits
admin-retention-limits-note = Änderungen werden pro Einstellung gespeichert. Die nächste Bereinigung verwendet sie.
admin-retention-charts = Diagramme
admin-retention-chart-rows = Zeilen pro Speicher
admin-retention-chart-size = Größe pro Speicher
admin-retention-chart-purged = Insgesamt entfernte Zeilen
admin-retention-chart-empty = Noch nichts anzuzeigen.
admin-retention-logs = Protokollrotation
admin-retention-logs-intro = Serverprotokolle gehen an die Standardausgabe, die eine Container-Plattform sammelt und rotiert; legen Sie dort die Limits fest. Die optionalen Dateien unten werden vom Server rotiert. Unkenntlichmachung und Stufen gelten für beide.
admin-retention-logs-status = Protokollverzeichnis { $directory }: aktuelle Datei { $current }, { $files } rotierte Datei(en), { $rotated }.
admin-retention-logs-off = Die Dateiprotokollierung ist aus; der Server schreibt nur in die Standardausgabe.
admin-retention-logs-files = Protokolldateien
admin-retention-logs-redaction = Unkenntlichmachung
admin-retention-logs-levels = Stufen
admin-retention-store-passwordChangeAudit = Passwortänderungen
admin-retention-data-passwordChangeAudit = Konto, Methode, Ergebnis, Zeit
admin-retention-store-ssoLoginAudit = Single-Sign-on-Anmeldungen
admin-retention-data-ssoLoginAudit = Anbieter, gehashtes Subjekt, Ergebnis, Zeit
admin-retention-store-dlpAudit = Treffer der Datenverlustprävention
admin-retention-data-dlpAudit = Konto, Regel, Aktion, Zeit
admin-retention-store-assistAudit = Assistentenzugriff
admin-retention-data-assistAudit = Akteur, Fähigkeit, Zusammenfassung des Geltungsbereichs, Zeit
admin-retention-store-alertEvents = Ausgelöste Warnungen
admin-retention-data-alertEvents = Zusammenfassung der Warnung und Zustellziele
admin-retention-store-jobRuns = Verlauf der Hintergrundjobs
admin-retention-data-jobRuns = Wer einen Lauf ausgelöst hat, Zusammenfassung
admin-retention-store-outbox = Sendeprotokolle
admin-retention-data-outbox = Konto, Nachrichten-ID, Identität, Zeit, letzter Fehler
admin-retention-store-sessions = Browsersitzungen
admin-retention-data-sessions = Konto, User-Agent, IP-Adresse, Gerät, letzte Nutzung
admin-retention-store-nativeSessions = Sitzungen nativer Clients
admin-retention-data-nativeSessions = Konto, Clienttyp, letzte Nutzung
admin-retention-store-rememberedDevices = Gemerkte Geräte
admin-retention-data-rememberedDevices = Konto, Gerätebezeichnung, Token-Hash, Ablauf
admin-retention-store-signinChallenges = Anmelde-Challenges
admin-retention-data-signinChallenges = Gehashter Peer-Schlüssel, Nonce, Ablauf
admin-retention-store-oidcTokens = Token des Anmeldeanbieters
admin-retention-data-oidcTokens = Token-Hash, Grant, Ablauf
admin-retention-store-oidcCodes = Codes des Anmeldeanbieters
admin-retention-data-oidcCodes = Code-Hash, Weiterleitungsadresse, Ablauf
admin-retention-store-oauthTokens = OAuth-Token
admin-retention-data-oauthTokens = Token-Hash, Client, Konto, Scopes
admin-retention-store-webhookNonces = Webhook-Nonces
admin-retention-data-webhookNonces = Webhook-ID, Nonce, Zeit
admin-retention-store-sourceFailures = Fehlschläge pro Quelladresse
admin-retention-data-sourceFailures = Quell-IP-Adresse, Zeitpunkte der Fehlschläge, Ablauf der Sperre
admin-retention-store-imageHandles = Handles für Bildlinks
admin-retention-data-imageHandles = Ansprüche für ein einzelnes über Proxy geladenes Bild
admin-retention-store-authHistoryIp = IP im Authentifizierungsverlauf
admin-retention-data-authHistoryIp = IP-Adresse bei jedem Authentifizierungsereignis
admin-retention-store-auditLogIp = IP in Auditeinträgen
admin-retention-data-auditLogIp = IP-Adresse bei jedem Auditeintrag
admin-retention-store-auditLog = Auditprotokoll
admin-retention-data-auditLog = Administrator- und Sicherheitsaktionen, Akteure, IP-Adresse
admin-retention-store-authHistory = Authentifizierungsverlauf
admin-retention-data-authHistory = Versuchter Benutzername, Ergebnis, IP-Adresse, User-Agent, Land
admin-retention-store-requestMetrics = Anfragemetriken
admin-retention-data-requestMetrics = Latenzhistogramme pro Routenklasse
admin-retention-store-clientTiming = Ladezeiten im Browser
admin-retention-data-clientTiming = Anonyme Ladezeit-Histogramme
admin-retention-store-protectionEvents = Entscheidungen des Anfrageschutzes
admin-retention-data-protectionEvents = Entscheidungen pro gehashtem Client
admin-retention-store-protectionSubjects = Zähler des Anfrageschutzes
admin-retention-data-protectionSubjects = Zähler pro gehashtem Client, Konto oder Admin
admin-retention-store-sessionWatch = Sitzungsüberwachung
admin-retention-data-sessionWatch = Sitzungs-Fingerabdrücke zur Diebstahlerkennung
admin-retention-store-dsrRequests = Datenanfragen
admin-retention-data-dsrRequests = Anfragen und ihr Verlauf
admin-retention-store-openTracking = Öffnungsverfolgung
admin-retention-data-openTracking = Tracking-Token und Öffnungsereignisse
admin-retention-store-diagnostics = Diagnoseläufe
admin-retention-data-diagnostics = Diagnoseergebnisse
admin-retention-store-securityNotices = Sicherheitshinweise
admin-retention-data-securityNotices = In-App-Hinweise pro Konto
admin-retention-store-usageCounters = Nutzungszähler
admin-retention-data-usageCounters = Zähler pro Konto
admin-retention-store-accountGeo = Anmeldeländer
admin-retention-data-accountGeo = Länder, aus denen sich ein Konto angemeldet hat
admin-retention-store-uploads = Nicht angehängte Uploads
admin-retention-data-uploads = Hochgeladene Dateien, die noch nicht angehängt sind
admin-retention-store-logFiles = Server-Protokolldateien
admin-retention-data-logFiles = Vom Server geschriebene Protokollzeilen
admin-retention-classes = Aufbewahrungsklassen
admin-retention-classes-intro = Jeder Speicher gehört zu einer Klasse. Eine Klasse legt eine Obergrenze in Tagen fest; ist das Klassenlimit eingeschaltet, wird das eigene Limit eines Speichers darauf begrenzt. Lang darf nicht unter mittel liegen und mittel nicht unter kurz.
admin-retention-class-short = Kurz: Betriebsdaten
admin-retention-class-medium = Mittel: Sicherheits- und Anmeldeverlauf
admin-retention-class-long = Lang: Auditdatensätze und Anfragedatensätze
admin-retention-class-short-about = Sitzungen, Token, Ratenbegrenzungen, Jobverlauf und Metriken.
admin-retention-class-medium-about = Anmeldeverlauf, Verlauf des Anfrageschutzes, Sicherheitshinweise und Nutzungszähler.
admin-retention-class-long-about = Sicherheitsaudit, Administratoraktionen, Datenanfragen, Einwilligungsdatensätze und Löschvermerke. Kann in das versiegelte Archiv verschoben werden.
admin-retention-class-days = Obergrenze: { $days } Tage.
admin-retention-class-days-forever = Dauerhaft aufbewahrt.
admin-retention-class-enforce-on = Das Klassenlimit ist an: Das eigene Limit jedes Speichers wird auf die Obergrenze seiner Klasse begrenzt, und 0 zählt als Obergrenze.
admin-retention-class-enforce-off = Das Klassenlimit ist aus: Jeder Speicher behält das für ihn festgelegte Limit. Die Obergrenzen werden zum Vergleich angezeigt.
admin-retention-exceeds-class = sein eigenes Limit liegt über der Obergrenze der Klasse
admin-retention-archivable = kann archiviert werden
admin-retention-warn-mediumBelowShort = Die Klasse „mittel“ liegt unter der Klasse „kurz“. Sie wird entsprechend angehoben.
admin-retention-warn-longBelowMedium = Die Klasse „lang“ liegt unter der Klasse „mittel“. Sie wird entsprechend angehoben.
admin-retention-warn-longForever = Die Klasse „lang“ wird dauerhaft aufbewahrt. Zeilen werden nie aus dem Archiv entfernt.
admin-retention-age-charts = Alter der gespeicherten Zeilen
admin-retention-age-chart = { $class }
admin-retention-age-under = Unter { $days } Tagen
admin-retention-age-between = { $from } bis { $to } Tage
admin-retention-age-over = Über { $days } Tage
admin-retention-archive = Langzeitarchiv
admin-retention-archive-intro = Ist das Archiv an, werden Zeilen der Klasse „lang“, die das Limit ihres Speichers überschreiten, in komprimierte, versiegelte Dateien verschoben, statt gelöscht zu werden. Jede Datei ist mit der vorherigen verkettet, sodass eine geänderte oder fehlende Datei durch eine Prüfung erkannt wird. Dateien werden entfernt, sobald sie das Limit der Klasse „lang“ überschreiten, sofern das Archiv nicht unter Rechtssperre steht.
admin-retention-archive-stats = Archiv
admin-retention-archive-state = Archiv
admin-retention-archive-segments = Dateien
admin-retention-archive-rows = Zeilen
admin-retention-archive-size = Größe
admin-retention-archive-verified = Letzte Prüfung
admin-retention-archive-failing = Dateien, die die Prüfung nicht bestehen
admin-retention-archive-dir-invalid = Das Archivverzeichnis ist ungültig. Es darf keine Segmente des übergeordneten Verzeichnisses enthalten.
admin-retention-archive-hold = Das Archiv steht unter Rechtssperre. Es wird keine Datei entfernt.
admin-retention-archive-key = Neue Dateien werden mit der Schlüsselgeneration { $generation } versiegelt und nach { $directory } geschrieben. Erhöhen Sie die Generation, um den Schlüssel zu rotieren; frühere Dateien werden weiterhin gegen ihre eigene Generation geprüft.
admin-retention-archive-verify = Archiv jetzt prüfen
admin-retention-verify-ok = Alle { $count } Datei(en) haben die Prüfung bestanden.
admin-retention-verify-failed = { $failed } von { $count } Datei(en) haben die Prüfung nicht bestanden.
admin-retention-archive-search = Archivierte Zeilen nachschlagen
admin-retention-archive-store = Speicher
admin-retention-archive-row-key = Zeilen-ID
admin-retention-archive-account = Konto-ID
admin-retention-archive-find = Suchen
admin-retention-archive-nohits = Keine archivierte Zeile passt.
admin-retention-archive-restore = Datei wiederherstellen
admin-retention-restored = { $count } Zeile(n) zurückgeschrieben.
admin-retention-archive-seq = Nr.
admin-retention-archive-range = Zeitraum
admin-retention-archive-check = Prüfung
admin-retention-archive-ok = Bestanden
admin-retention-archive-purged = Entfernt
admin-retention-archive-export = Herunterladen
admin-retention-userrules = Von Benutzern festgelegte Regeln
admin-retention-userrules-intro = Benutzer können Aufbewahrungsregeln für ihre eigenen Ordner und E-Mails festlegen. Diese Limits gelten für jede Regel; die Regeln des Benutzers laufen als täglicher Job über die Mail-Engine.
admin-retention-userrules-state = Benutzerregeln
admin-retention-userrules-users = Benutzer mit Regeln
admin-retention-userrules-rules = Aktive Regeln
admin-retention-userrules-changed = Geänderte Nachrichten, letzte 30 Tage
admin-retention-userrules-lastjob = Letzter Job

admin-retention-store-complianceMail = E-Mail-Benachrichtigungen
admin-retention-data-complianceMail = E-Mail-Benachrichtigungen

admin-retention-store-operationalIncidents = Betriebsvorfälle
admin-retention-data-operationalIncidents = Betriebsvorfälle

# Scheduled retention jobs.
admin-retention-jobs = Geplante Aufbewahrungsjobs
admin-retention-jobs-intro = Der Server plant diese drei Jobs selbst. Auf einem Server, der beim Upgrade bereits Konten hatte, läuft jeder Job zuerst 7 Tage lang als Vorschau, die nichts ändert und festhält, was sie ändern würde. Ein ausgeschalteter Job bleibt auch nach einem Neustart aus.
admin-retention-jobs-col-job = Job
admin-retention-jobs-col-state = Status
admin-retention-jobs-col-next = Nächster Lauf
admin-retention-jobs-col-preview = Letzte Vorschau
admin-retention-jobs-starts = Nur Vorschau; löscht ab { $date }
admin-retention-jobs-no-preview = Noch keine Vorschau
admin-retention-jobs-would = Würde { $count } ändern (Vorschau vom { $date })
admin-retention-job-user_retention = Aufbewahrungsregeln der Personen
admin-retention-job-user_retention-what = Führt die eigenen Regeln jeder Person für E-Mail, Kalender und Notizen sowie die organisationsweiten E-Mail-Regeln aus.
admin-retention-job-retention_archive = Archivprüfung
admin-retention-job-retention_archive-what = Prüft die Archivdateien und entfernt die, die älter als die lange Aufbewahrungsklasse sind.
admin-retention-job-gc_uploads = Upload-Bereinigung
admin-retention-job-gc_uploads-what = Entfernt hochgeladene Dateien, die älter als 30 Tage sind und auf die kein gespeicherter Entwurf, kein Kontaktfoto und kein Versandauftrag verweist.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Beweisfall erstellen

admin-retention-evidence-create-confirm = Erfassen Sie einen Fall für die ausgewählten Archivsegmente. Der Fall und die Prüfsummen sind für globale Beweisadministratoren sichtbar.

admin-retention-evidence-download-confirm = Laden Sie Beweise aus diesem Fall herunter. Der Download wird im Audit-Log aufgezeichnet.

admin-retention-evidence-empty = Keine Beweisfälle

admin-retention-evidence-failed = Einige Segmente konnten nicht überprüft werden.

admin-retention-evidence-intro = Wählen Sie Archivsegmente aus, um deren Metadaten und Prüfsummen in einem Beweismanifest aufzuzeichnen. Für die Dateien gelten weiterhin bestehende Aufbewahrungsfristen und gesetzliche Aufbewahrungspflichten.

admin-retention-evidence-loading = Beweisfälle werden geladen…

admin-retention-evidence-manifest = Laden Sie das Manifest herunter

admin-retention-evidence-match = Alle Segmente stimmen mit dem Manifest überein.

admin-retention-evidence-more = Laden Sie weitere Fälle

admin-retention-evidence-reference = Fallreferenz

admin-retention-evidence-select = Wählen Sie das Segment { $store } { $sequence } als Beweis aus

admin-retention-evidence-selected = { $count } von 16 ausgewählten Segmenten

admin-retention-evidence-status-changed = Prüfsumme oder Metadaten geändert

admin-retention-evidence-status-match = Verifiziert

admin-retention-evidence-status-unavailable = Nicht verfügbar oder nicht lesbar

admin-retention-evidence-title = Beweisfälle

admin-retention-evidence-verify = Beweise überprüfen
