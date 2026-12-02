# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = KI-Assistent
assist-admin-intro = Der KI-Assistent sendet E-Mail-Inhalte an den hier konfigurierten KI-Endpunkt, wenn ein Benutzer eines seiner Werkzeuge verwendet: den Entwurf bei den Schreibwerkzeugen, Betreff und Vorschau der geöffneten Nachricht beim Chat und bei der semantischen Suche den Suchtext sowie Betreff und Text einiger Ergebnisse. Solange Auto-Tagging gewährt ist, werden Betreff und Vorschau jeder Nachricht, die ein Benutzer öffnet, bei jedem Öffnen gesendet, ohne dass der Benutzer darum bittet. Er kann keine E-Mails senden, löschen oder annehmen. Ende-zu-Ende-verschlüsselte Inhalte und Anhänge werden zurückgehalten, sofern Sie sie unten nicht zulassen.
assist-admin-load-unreadable = Die gespeicherte Konfiguration des KI-Assistenten kann nicht gelesen werden: Ihr API-Schlüssel lässt sich mit dem Schlüssel dieses Servers (MW_SERVER_KEY) nicht öffnen. Sie wurde unter einem anderen Schlüssel gespeichert oder wurde verändert. Der KI-Assistent ist aus. Füllen Sie das Formular einschließlich des API-Schlüssels aus und speichern Sie, um sie zu ersetzen.
assist-admin-load-error = Die Konfiguration des KI-Assistenten konnte nicht geladen werden. Speichern ist deaktiviert, damit die gespeicherte Konfiguration nicht überschrieben wird.
assist-admin-status-running = Der KI-Assistent läuft. Anfragen gehen an { $host }.
assist-admin-status-running-pending = Der KI-Assistent läuft mit der Konfiguration, mit der der Server gestartet wurde. Gespeicherte Änderungen gelten nach dem Neustart des Servers.
assist-admin-status-off = Der KI-Assistent ist aus. Jede Anfrage an den KI-Assistenten wird abgewiesen.
assist-admin-status-pending = Der KI-Assistent läuft nicht. Die gespeicherte Konfiguration gilt nach dem Neustart des Servers.
assist-admin-status-local-program-not-allowed = Der KI-Assistent läuft nicht. Das konfigurierte Programm { $program } ist auf dem Server nicht in MW_ASSIST_LOCAL_PROGRAMS aufgeführt, daher hat der Server es nicht gestartet.
assist-admin-status-no-endpoint = Der KI-Assistent ist eingeschaltet, läuft aber nicht, weil kein nutzbarer Endpunkt konfiguriert ist.
assist-admin-stop = KI-Assistent jetzt stoppen
assist-admin-stop-note = Das Stoppen gilt sofort für alle Benutzer und bleibt über Neustarts hinweg erhalten.
assist-admin-resume = KI-Assistent einschalten
assist-admin-resume-note = Wurde der Server mit ausgeschaltetem KI-Assistenten gestartet, gilt das Einschalten nach dem Neustart des Servers.
assist-admin-kill-error = Es konnte nicht geändert werden, ob der KI-Assistent eingeschaltet ist.
assist-admin-endpoint = Endpunkt
assist-admin-endpoint-note = Der Server kontaktiert diesen Endpunkt; Browser tun das nie. Änderungen gelten nach dem Neustart des Servers.
assist-admin-kind = Endpunkttyp
assist-admin-kind-none = Keiner
assist-admin-kind-open-ai-compatible = OpenAI-kompatibel
assist-admin-kind-anthropic = Anthropic
assist-admin-kind-local-process = Lokales Programm
assist-admin-local-program-enable = Damit der KI-Assistent ein Programm auf diesem Server ausführt, setzen Sie MW_ASSIST_LOCAL_PROGRAMS dort, wo der Server gestartet wird, auf den absoluten Pfad des Programms (mehrere Pfade durch Kommas trennen), und starten Sie dann den Server neu.
assist-admin-local-program-note = Der Server startet dieses Programm für jede Anfrage an den KI-Assistenten und übergibt ihm die Anfrage über die Standardeingabe, einschließlich des vom Benutzer ausgewählten Nachrichtentexts. Die Antwort liest er aus der Standardausgabe des Programms. Nur Programme, die auf dem Server in MW_ASSIST_LOCAL_PROGRAMS aufgeführt sind, können gewählt werden.
assist-admin-local-program = Programm
assist-admin-local-program-unlisted = { $program } (nicht aufgeführt)
assist-admin-local-program-unlisted-note = Dieses Programm ist nicht in MW_ASSIST_LOCAL_PROGRAMS aufgeführt, daher führt der Server es nicht aus und nimmt es beim Speichern nicht an. Wählen Sie ein aufgeführtes Programm oder einen anderen Endpunkttyp.
assist-admin-local-program-required = Wählen Sie das auszuführende Programm.
assist-admin-local-args = Argumente, eines pro Zeile
assist-admin-local-args-note = Jede Zeile wird dem Programm als ein Argument übergeben. Es wird keine Shell verwendet.
assist-admin-base-url = Basis-URL
assist-admin-base-url-required = Geben Sie die Basis-URL des Endpunkts ein, beginnend mit http:// oder https://.
assist-admin-api-key = API-Schlüssel
assist-admin-api-key-stored = Ein Schlüssel ist gespeichert. Der Server zeigt ihn nicht erneut an.
assist-admin-api-key-replace = API-Schlüssel ersetzen
assist-admin-api-key-replace-placeholder = Leer lassen, um den gespeicherten Schlüssel zu behalten
assist-admin-api-key-remove = Gespeicherten Schlüssel entfernen
assist-admin-api-key-keep = Gespeicherten Schlüssel behalten
assist-admin-api-key-remove-pending = Der gespeicherte Schlüssel wird beim Speichern entfernt.
assist-admin-chat-model = Chat-Modell
assist-admin-embed-model = Embedding-Modell
assist-admin-stt-model = Sprache-zu-Text-Modell
assist-admin-model = Modell
assist-admin-anthropic-version = API-Version
assist-admin-max-tokens = Maximale Antwort-Tokens
assist-admin-default-placeholder = Server-Standard
assist-admin-grants = Funktionen
assist-admin-grants-note = Nur die hier angekreuzten Funktionen können verwendet werden.
assist-admin-cap-summarize = Zusammenfassen
assist-admin-cap-draft = Entwerfen und umschreiben
assist-admin-cap-grammar = Grammatik
assist-admin-cap-dictation = Diktat
assist-admin-cap-search-semantic = Semantische Suche
assist-admin-cap-auto-tag = Automatische Labels
assist-admin-cap-recap = Rückblick
assist-admin-cap-assistant = Chat mit dem KI-Assistenten
assist-admin-ceilings = Datengrenzen
assist-admin-ceilings-note = Diese Grenzen gelten für jede Anfrage, unabhängig von der Funktion.
assist-admin-accounts = Konto-IDs, deren E-Mails gesendet werden dürfen, eine pro Zeile
assist-admin-accounts-note = Ist kein Konto aufgeführt, wird kein E-Mail-Inhalt an den Endpunkt gesendet.
assist-admin-folders = Ordner-IDs, auf die das Senden beschränkt wird, eine pro Zeile
assist-admin-folders-note = Ist kein Ordner aufgeführt, ist jeder Ordner der aufgeführten Konten erlaubt.
assist-admin-allow-e2ee = Senden Ende-zu-Ende-verschlüsselter Inhalte erlauben
assist-admin-allow-attachments = Senden von Anhängen erlauben
assist-admin-save = Konfiguration speichern
assist-admin-saved = Gespeichert.
assist-admin-saved-pending = Gespeichert. Die Änderung gilt nach dem Neustart des Servers.
assist-admin-save-error = Die Konfiguration wurde nicht gespeichert.
assist-admin-save-not-allowed = Die Konfiguration wurde nicht gespeichert, weil der Server dieses Programm nicht erlaubt. Nur Programme, die in MW_ASSIST_LOCAL_PROGRAMS aufgeführt sind, können verwendet werden.

assist-admin-unavailable = dieser Server bietet die Einstellungen des KI-Assistenten nicht an.
assist-admin-off = Aus
assist-admin-kind-help = Wohin der Server Anfragen des KI-Assistenten sendet; „Keiner“ schaltet den Endpunkt ab, ohne den Assistenten zu stoppen.
assist-admin-kind-help-no-local = Wohin der Server Anfragen des KI-Assistenten sendet. Ein lokales Programm kann gewählt werden, sobald MW_ASSIST_LOCAL_PROGRAMS beim Start des Servers eines auflistet.
assist-admin-base-url-help = Die Adresse der API des Endpunkts; für einen OpenAI-kompatiblen Endpunkt erforderlich, für Anthropic optional.
assist-admin-api-key-help = Nur schreibbar: Der Server speichert ihn versiegelt und zeigt ihn nie wieder an; eine Änderung von Typ oder Basis-URL verwirft einen gespeicherten Schlüssel.
assist-admin-chat-model-help = Das Modell für Zusammenfassungen, Entwürfe und Chat; leer verwendet den Standard des Servers.
assist-admin-embed-model-help = Das Modell für die semantische Suche; leer verwendet den Standard des Servers.
assist-admin-stt-model-help = Das Modell für das Diktat; leer verwendet den Standard des Servers.
assist-admin-model-help = Das Anthropic-Modell; leer verwendet den Standard des Servers.
assist-admin-anthropic-version-help = Der Header anthropic-version, der mit jeder Anfrage gesendet wird; leer verwendet den Standard des Servers.
assist-admin-max-tokens-help = Die längste angeforderte Antwort; leer verwendet den Standard des Servers.
assist-admin-local-args-label = Argumente
assist-admin-accounts-label = Konto-IDs, deren E-Mails gesendet werden dürfen
assist-admin-accounts-none = Kein Konto: Es wird kein E-Mail-Inhalt gesendet.
assist-admin-folders-label = Ordner-IDs, auf die das Senden beschränkt wird
assist-admin-folders-none = Kein Ordner: jeder Ordner der aufgeführten Konten.
assist-admin-allow-e2ee-help = Aus hält Ende-zu-Ende-verschlüsselte Inhalte aus jeder Anfrage heraus.
assist-admin-allow-attachments-help = Aus hält Anhänge aus jeder Anfrage heraus.
assist-admin-rate-heading = Ratenbegrenzung
assist-admin-rate-group-help = Anfragen pro Minute, die jedes Konto an den Endpunkt des KI-Assistenten senden darf; eine semantische Suche kann bis zu 33 Anfragen zählen. Der Server liest diesen Wert beim Start; ist MW_ASSIST_RATE_LIMIT_PER_MIN gesetzt, hat diese Variable Vorrang.
assist-admin-rate-unavailable = Dieser Server bietet die Ratenbegrenzung in der Konsole noch nicht an; sie wird mit MW_ASSIST_RATE_LIMIT_PER_MIN beim Start des Servers festgelegt.
assist-admin-rate-limit = Anfragen pro Minute
assist-admin-rate-limit-help = 0 bedeutet keine Begrenzung. Höchstens 10000.
assist-admin-rate-none = 0 (keine Begrenzung)
assist-admin-stop-title = KI-Assistenten für alle stoppen?
assist-admin-stop-body = Jede Anfrage an den KI-Assistenten wird ab jetzt für alle Nutzer abgelehnt, bis er wieder eingeschaltet wird. Die Konfiguration bleibt erhalten.
assist-admin-stopped-done = Der KI-Assistent ist gestoppt.
assist-admin-resumed-done = Der KI-Assistent ist eingeschaltet.
assist-profiles-title = Anbieterprofile
assist-profiles-intro = Ein Profil besteht aus einem KI-Anbieter-Endpunkt, einem Modell, einem API-Schlüssel und Anfrageoptionen. Weisen Sie ein Profil der gesamten Bereitstellung, einer Domain oder einem einzelnen Nutzer zu. Ohne zugewiesenes Profil wird der Endpunkt oben verwendet. Jede Profilanfrage durchläuft die Prüfungen für ausgehende Adressen: Ein Profil kann keine private oder lokale Adresse erreichen, sofern sie nicht unten freigegeben ist.
assist-profiles-loading = Profile werden geladen…
assist-profiles-empty = Noch keine Profile.
assist-profiles-col-name = Name
assist-profiles-col-provider = Anbieter
assist-profiles-col-endpoint = Endpunkt
assist-profiles-col-model = Modell
assist-profiles-col-key = API-Schlüssel
assist-profiles-col-egress = Adresszugriff
assist-profiles-col-actions = Aktionen
assist-profiles-key-stored = Gespeichert
assist-profiles-key-none = Keiner
assist-profiles-egress-granted = Lokale Adresse freigegeben
assist-profiles-egress-public = Nur öffentliche Adressen
assist-profiles-test = Profil testen
assist-profiles-test-running = Test läuft…
assist-profiles-test-ok-in = Antwort nach { $duration }.
assist-profiles-test-failed-after = Fehlgeschlagen nach { $duration }: { $reason } { $detail }
assist-profiles-edit = Bearbeiten
assist-profiles-delete = Löschen
assist-profiles-delete-confirm = { $name } löschen? Nutzer, denen es zugewiesen ist, verlieren den KI-Assistenten, bis ihnen ein anderes Profil zugewiesen wird.
assist-profiles-cancel = Abbrechen
assist-profiles-add = Profil hinzufügen
assist-profiles-new-title = Neues Profil
assist-profiles-edit-title = { $name } bearbeiten
assist-profiles-preset = Voreinstellung
assist-profiles-verified-mock = Gegen eine lokale Attrappe dieses Anfrageformats getestet, nicht gegen den Live-Dienst des Anbieters.
assist-profiles-unverified = Nicht getestet. Prüfen Sie Endpunkt und Modellnamen beim Anbieter und verwenden Sie dann „Profil testen“.
assist-profiles-name = Name
assist-profiles-endpoint = Endpunkt-URL
assist-profiles-needs-grant = Dieser Endpunkt befindet sich auf diesem Rechner oder im lokalen Netzwerk. Anfragen an { $destination } werden abgelehnt, bis er unter „Lokale Endpunkte“ freigegeben wird.
assist-profiles-model = Modell
assist-profiles-api-key = API-Schlüssel
assist-profiles-key-stored-help = Ein Schlüssel ist gespeichert. Lassen Sie das Feld leer, um ihn zu behalten, oder geben Sie einen neuen Schlüssel ein, um ihn zu ersetzen. Der gespeicherte Schlüssel wird nie angezeigt.
assist-profiles-remove-key = Gespeicherten Schlüssel entfernen
assist-profiles-options = Anfrageoptionen
assist-profiles-options-help = Lassen Sie ein Feld leer, um den Standard des Anbieters zu verwenden. Das Zeitlimit gilt für die gesamte Anfrage, vom Verbindungsaufbau bis zum letzten Wort der Antwort; der Standard ist 60000 ms.
assist-profiles-max-tokens = Maximale Antwort-Tokens
assist-profiles-temperature = Temperatur (0 bis 2)
assist-profiles-timeout = Zeitlimit (ms)
assist-profiles-save = Profil speichern
assist-profiles-assign-title = Wer welches Profil nutzt
assist-profiles-assign-help = Ein Wert für einen Nutzer hat Vorrang vor einem Wert für dessen Domain, und dieser vor dem Standard der Bereitstellung, es sei denn, ein weiter gefasster Wert ist gesperrt. Ein Nutzer, dem ein nicht mehr vorhandenes Profil zugewiesen ist, hat keinen KI-Assistenten; seine Anfragen werden nirgendwo anders hin gesendet.
assist-profiles-assign-unavailable = Dieser Server bietet die Profilzuweisung noch nicht an.
assist-profiles-default = Standard der Bereitstellung
assist-profiles-default-none = Keiner (Endpunkt oben verwenden)
assist-profiles-default-lock = Gesperrt: Domains und Nutzer können kein anderes Profil verwenden
assist-profiles-default-save = Standard speichern
assist-profiles-default-saved = Der Standard der Bereitstellung ist gespeichert.
assist-profiles-assign-ids = Profil-IDs für die folgenden Tabellen: { $ids }
assist-profiles-assign-label = KI-Anbieterprofil
assist-profiles-by-domain = Nach Domain
assist-profiles-by-user = Nach Nutzer
assist-profiles-grants-title = Lokale Endpunkte
assist-profiles-grants-help = Ein Profil darf eine Loopback- oder Adresse im lokalen Netzwerk (Ollama, LM Studio, vLLM) nur erreichen, wenn genau dieser Host mit Port hier aufgeführt ist. Link-Local- und Cloud-Metadaten-Adressen können nie freigegeben werden. Beim Hinzufügen oder Entfernen werden Sie aufgefordert zu bestätigen, dass Sie es sind.
assist-profiles-grants-empty = Es sind keine lokalen Endpunkte freigegeben.
assist-profiles-grant-destination = Host und Port
assist-profiles-grant-note = Notiz
assist-profiles-grant-add = Freigeben
assist-profiles-grant-remove = { $destination } entfernen
assist-profiles-error-egress-refused = die Adresse ist nicht erlaubt (geben Sie sie unter „Lokale Endpunkte“ frei, wenn sie Ihnen gehört)
assist-profiles-error-timeout = das Zeitlimit wurde überschritten
assist-profiles-error-connect = es konnte keine Verbindung hergestellt werden
assist-profiles-error-unauthorized = der Anbieter hat den API-Schlüssel abgelehnt
assist-profiles-error-not-found = Endpunkt oder Modell wurden nicht gefunden
assist-profiles-error-rate-limited = das Ratenlimit des Anbieters wurde erreicht
assist-profiles-error-rejected = der Anbieter hat die Anfrage abgelehnt
assist-profiles-error-upstream = der Anbieter hat einen Fehler gemeldet
assist-profiles-error-bad-response = die Antwort hatte nicht das erwartete Format
assist-profiles-error-declined = der Anbieter hat die Antwort verweigert
assist-profiles-error-unsupported = dieses Profil kann das nicht

assist-profiles-tab-profiles = Anbieterprofile

assist-profiles-tab-assignments = Benutzer- und Domain-Aufgaben

assist-profiles-tab-limits = Benutzerrichtlinien und Grenzen

assist-profiles-tab-egress = Lokale Endpunkte

assist-user-profiles-title = Verbinden Sie Benutzer mit Providers Profilen

assist-user-profiles-help = Wählen Sie ein Benutzer und ein benanntes Provider-Profil. Deployment und Domain Lock gelten immer noch. Entfernen Sie eine Aufgabe, um die Deployment oder Domain-Wahl zu erben.

assist-user-limits-title = Anfrage pro Benutzer und Tokengrenze

assist-user-limits-help = Setze individuelle Nutzungsbedingungen für einen Benutzer. Beide diese Grenzen und die gemeinsamen Provider-Profilgrenze gelten. Deployment und Domain Lock bleiben autorisativ.

assist-user-directory-unavailable = Das Benutzerdirektiv ist mit Ihren aktuellen Erlaubnissen nicht verfügbar. Geben Sie die genaue Konto-ID ein, wenn Sie die Befugnisse verwalten können.

assist-policy-user = Benutzerkonto

assist-policy-profile = Providers Profil

assist-policy-locked = Ein Entfernung oder Domain-Lock kontrolliert diese Benutzerrichtlinie. Änderung dieser Richtlinie, bevor ein Benutzer überlängt.

assist-profile-missing = Unerreichbares Profil ({ $id })

assist-profile-selection-invalid = Wählen Sie ein verfügbare Profil oder das Ausführungsendpunkt aus.

assist-user-policy-saved = Die Politik wurde für { $user }.

assist-user-policy-removed = Entfernen Sie die Überrunde für { $user }.

assist-user-policy-save = Nutzerpolitik zu speichern

assist-user-policy-remove = Überride entfernen

assist-user-policy-remove-title = Entfernen Sie die Überrunde für { $user }?

assist-user-policy-remove-help = Der Benutzer wird die Verlegung oder Domain-Politik vererbt. Ihre Mailbox-Daten sind unverändert.

assist-user-policy-empty = Keine individuelle Benutzerüberträge werden gespeichert.

assist-user-limits-summary = Individuelle Anfrage und Tokenpolitik

assist-profile-include-usage = Streaming Token Gebrauch

assist-profile-include-usage-help = Erlaubt nur, wenn dieser Anbieter OpenAI stream_options.include_usage unterstützt. Anbieter-berichte Zahlen ersetzen geschätzte Reservierungen nach einer vollständigen Antwort.

assist-profile-discover-models = Entdecken Sie Modelle

assist-profile-discover-models-help = Lesen Sie die Modell-IDs mit diesem gespeicherten Profil endpoint und gespeicherten Schlüssel. Speichern Sie Endpoint-Veränderungen zuerst. Sie können immer ein Modell manuell eingeben.

assist-profile-capabilities = Vorbereitung der Kapazitäten: { $capabilities }

assist-profile-documentation = Dokumentation des Anbieters

assist-profile-transcription-model = Diktationsmodell (optional)

assist-profile-transcription-help = Setzen Sie nur, wenn der Anbieter OpenAI-kompatible Audio/Transcriptions unterstützt. Die Anthropic Messages API bietet keine Diktation.

assist-profile-api-version = Azure API Version (optional)

assist-profile-anthropic-version = Anthropic API Version (optional)

assist-profile-auth-mode = Authentifizierung und Rechnung

assist-profile-auth-api = API-Schlüssel / lokales Endpoint

assist-profile-subscription-help = Benutzt einen unänderten offiziellen Client, der vom Administrator genehmigt wird. Jeder Profil ist an ein Konto mit isolierten Bestätigungen gebunden; dass der Benutzer seine eigene Abonnement in AI-Einstellungen verbindet. Keine API-Buchungsabgabe wird verwendet.

assist-profile-subscription-program = Autorisierter Client executable (absolute Path)

assist-profile-subscription-home = Private Credential Base Directory (Absolute Path)

assist-profile-subscription-owner = Abonnement Eigentümer-Konto ID

assist-profiles-tab-statistics = Statistiken
