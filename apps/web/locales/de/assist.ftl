# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = KI-Assistent
assist-heading = KI-Assistent
assist-transcript-label = Unterhaltung mit dem KI-Assistenten
assist-proposed-action = Vorgeschlagene Aktion
assist-outbox-note = Dadurch würde eine Nachricht in Ihren Postausgang gelegt. Es wird nichts gesendet, bis Sie es dort bestätigen.
assist-review-outbox = Im Postausgang prüfen
assist-review = Prüfen
assist-empty = Bitten Sie den KI-Assistenten, etwas zusammenzufassen, zu entwerfen oder zu finden. Er kann Aktionen vorschlagen, aber Sie bestätigen sie immer selbst.
assist-error = Der KI-Assistent konnte gerade nicht antworten.
assist-input-label = Nachricht an den KI-Assistenten
assist-input-placeholder = Den KI-Assistenten fragen…
assist-thinking = Denkt nach…
assist-ask = Fragen

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Schreibhilfe
assist-proofread-subject = Betreff prüfen
assist-apply-subject = Auf Betreff anwenden
assist-composer-toolbar = Editor-Werkzeuge
assist-tool-grammar = Grammatik korrigieren
assist-tool-rewrite = Umschreiben
assist-tool-tone = Ton anpassen
assist-tool-translate = Übersetzen
assist-toolarg-tone = Ton
assist-toolarg-translate = Sprache
assist-tone-neutral = Neutral
assist-tone-friendly = Freundlich
assist-tone-formal = Förmlich
assist-tone-concise = Knapp
assist-tone-assertive = Bestimmt
assist-busy = { $label }…
assist-composer-empty-error = Schreiben Sie zuerst etwas.
assist-composer-error = Der KI-Assistent konnte das gerade nicht erledigen.
assist-composer-decrypted-withheld = Nicht an den KI-Assistenten gesendet: Dieser Entwurf kann Text aus einer verschlüsselten Nachricht enthalten, und entschlüsselte Inhalte dürfen nicht gesendet werden.
assist-suggested-edit = Vorgeschlagene Änderung
assist-apply-draft = In Entwurf übernehmen
assist-discard = Verwerfen

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Vorgeschlagene Labels
assist-apply-auto = Automatisch anwenden
assist-apply-label = { $label } anwenden
assist-remove-label = { $label } entfernen
assist-apply = Anwenden
assist-undo = Rückgängig

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Zum Diktieren gedrückt halten
assist-dictate-stop = Diktat beenden
assist-dictate-hold-text = Zum Diktieren gedrückt halten
assist-dictate-listening = ● Hört zu…
assist-dictate-endpoint-note = Audio wird von Ihrem KI-Assistenten-Endpunkt transkribiert.
assist-dictate-err = Diktierfehler.
assist-transcribe-err = Audio konnte nicht transkribiert werden.
assist-mic-err = Mikrofon nicht verfügbar.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Semantische Suche
assist-semantic-note = Der Suchtext wird an Ihren KI-Assistenten-Endpunkt gesendet, um nach Bedeutung zu sortieren.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Was dieses Gerät verlassen kann
assist-left-1 = der ausgewählte Nachrichtentext (Betreff + Inhalt) für die gewählte Funktion
assist-left-2 = der Endpunkt-Host, an den er gesendet wurde
assist-left-3 = nie: Ende-zu-Ende-verschlüsselte Inhalte (standardmäßig ausgeschlossen)
assist-left-4 = nie: Anhänge (standardmäßig ausgeschlossen)
assist-left-5 = nie: Ihre Zugangsdaten oder andere Konten
assist-disclosure-off = Der KI-Assistent ist aus. Kein Nachrichteninhalt verlässt dieses Gerät.
assist-disclosure-sentence = Wenn Sie ein Werkzeug des KI-Assistenten verwenden, wird der ausgewählte Nachrichtentext über einen Proxy an { $host } weitergeleitet. { $excl } Senden ist nie automatisiert — Sie bestätigen immer, bevor etwas Ihren Postausgang verlässt.
assist-disclosure-excl-one = Er sendet nie { $a }.
assist-disclosure-excl-two = Er sendet nie { $a } oder { $b }.
assist-disclosure-admin-allowed = Ihr Admin hat erlaubt, dass verschlüsselte Inhalte und Anhänge gesendet werden.
assist-disclosure-autotag = Auto-Tagging ist eingeschaltet: Jedes Mal, wenn Sie eine Nachricht öffnen, werden ihr Betreff und ihre Vorschau an { $host } gesendet, um Labels vorzuschlagen, ohne dass Sie etwas auswählen.
assist-excluded-e2ee = Ende-zu-Ende-verschlüsselte Inhalte
assist-excluded-attachments = Anhänge

# -- Admin → AI assistant (deployment configuration) ------------------------------
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = KI-Assistent

assist-settings-help = Wählen Sie aus, was der Assistant zugreifen kann und vorschlagen. Alle Aktionen erfordern eine Überprüfung. Administrator-Schlüssel und Lock-Anwendungen. Provider-Profile und Daten-Geteil-Tipps werden von Ihrem Administrator verwaltet.

assist-setting-instructions = Assistenten Anweisungen

assist-setting-instructions-help = Ihre Vorlieben für Ton, Workflow und Antworten. Up zu 8,000 die Charaktere . Diese Anweisungen werden an Ihren konfigurierten Anbieter gesendet.

assist-setting-includeMessageContext = Teilen Sie ausgewählte Nachrichtenvorhersagen

assist-setting-includeMessageContext-help = Erlaubt, dass ausgewählte Betreffzeilen, Absender und Vorschauen an den konfigurierten Anbieter übermittelt werden. Nachrichtentexte und Anhänge sind in dieser Ansicht ausgeschlossen.

assist-setting-contextLimit = Nachrichten per Anfrage

assist-setting-contextLimit-help = Begrenzen Sie die Anzahl der Nachrichtenvorhersagen, die per Anfrage gesendet werden, von 1 bis 50.

assist-setting-historyLimit = Vorherige Austausch per Antwort

assist-setting-historyLimit-help = Inkludieren Sie bis zu 30 vorherige Drehungen innerhalb des gleichen Kontos und Ordnergrenz. Zero deaktiviert die Geschichte. Clear chat entfernt die Geschichte dieser Sitzung.

assist-setting-allowSearch = Nachrichten finden und öffnen

assist-setting-allowSearch-help = Angebote Nachrichtensuche, Öffnen von Nachrichten und Listefolgen. Suchergebnisse bleiben in Ihrer Mailbox, bis Sie sie ausdrücklich als Kontext auswählen.

assist-setting-allowArchive = Anweisungen, wo man Nachrichten archivieren kann

assist-setting-allowArchive-help = Erlaubt überprüfte Archiv-Aktionen und die AI-Kontextstrategie in Smart Archive. Deaktiviert durch Standard. AI-Destinationen benötigen immer Bestätigung.

assist-setting-allowSettings = Vorschläge für Änderungen in meinen Einstellungen

assist-setting-allowSettings-help = Erlaubt überprüfte Änderungen zu einem begrenzten Set von Lesen, Aussehen und Smart Archive-Vorlieferungen. Der Assistant kann sich nicht erlauben oder die Sicherheitskontrolle ändern.

assist-setting-allowIndexing = Mailbox-Suche zu reparieren

assist-setting-allowIndexing-help = Erlaubt eine bestätigte Wiederherstellung des lokalen Suchindex dieses Mailboxes in Motor-Modus. Dies kann Zeit nehmen; es hochgeladen nicht Mail an einen AI-Anbieter oder Wiederherstellung von indexen anderer Benutzer.

assist-setting-allowTriggers = Automatisierung Regeln

assist-setting-allowTriggers-help = Laden Sie die Aktivierung von Schnellregeln manuell oder auf Eingangspost, während der Assistenten-Worksplatz geöffnet ist. Ergebnisse sind Vorschläge; Auslöser werden niemals automatisch Aktionen anwenden.

assist-setting-archiveInstructions = Archivierung Anweisungen

assist-setting-archiveInstructions-help = Erklären Sie, wie Sie die Mail organisieren. Die AI-Kontextstrategie kombiniert diese Anweisungen mit den entsprechenden Sender-Regeln und damit verbundenen Nachrichtenvorhersagen.

assist-setting-archiveRules = Sender und Domain Regeln

assist-setting-archiveRules-help = Fügen Sie Anweisungen für alle Sender, einen genauen Sender oder einen genauen Domain hinzu. Matching-befugte Regeln gelten in Liste-Betrieb nach den allgemeinen Anweisungen.

assist-setting-triggers = Automatisierungsregeln

assist-setting-triggers-help = Jeder Startschalter beginnt mit einer Behinderung. Incoming-Mail-Regeln funktionieren nur, während dieser Arbeitsplatz geöffnet ist, zum größten Teil einmal pro Cooldown. Wenn mehrere eine Ankunft treffen, funktioniert die erste verfügbare Regel. Incoming-Regeln Pause, während eine Antwort in Fortschritt ist.

assist-archive-rule = Archivierung Regeln

assist-rule-enabled = Aktiviert

assist-rule-match = Match

assist-match-all = Alle Sendern

assist-match-sender = Richtige Sendungsadresse

assist-match-domain = Richtige Sendung Domain

assist-rule-pattern = Sender Adresse oder Domain

assist-rule-prompt = Anweisungen

assist-remove-rule = Regeln entfernen

assist-add-archive-rule = Archivierung Regeln hinzufügen

assist-rule-default-prompt = Vorzugsweise die Folder, die für die verwandten Nachrichten verwendet wird.

assist-trigger-name = Name der Regel

assist-trigger-event = Lauf, wenn

assist-trigger-manual = Manual runnen

assist-trigger-incoming = Neue Mail kommt

assist-trigger-cooldown = Warten zwischen den Rennen (Minute)

assist-add-trigger = Einfache Trigger hinzufügen

assist-trigger-default-name = Neue Automatisierungsregelung

assist-trigger-default-prompt = Geben Sie diese Nachrichten zurück und stellen Sie alle nützlichen nächsten Schritte vor.

assist-save-rules = Regeln zu speichern

assist-invalid-rules = Überprüfen Sie Regelnfelder, einzigartige IDs und Grenzen, bevor Sie sparen.

assist-action-unavailable = Diese Aktion ist nicht verfügbar, von der Politik gestoppt oder hat nicht gültige Parameter.

assist-action-completed = Anfragen, die von Ihrer Mailbox verarbeitet werden. Überprüfen Sie die Nachrichtliste für Änderungen. Beendete Archiv-Aktionen haben einen Undo-Kontroll.

assist-search-opened = Suchergebnisse sind in Ihrer Mailbox bereit. Wählen Sie Nachrichten im Kontext-Pikern aus, bevor Sie sie mit dem Assistenten teilen.

assist-index-completed = Der Index ist fertig: { $indexed } die indizierten Nachrichten, { $failed } Scheitern ist.

assist-run-trigger = Rennen { $name }

assist-dismiss-result = Das Ergebnis des Dismiss

assist-review-action-title = Bewertung Assistant Aktion

assist-review-action-help = Überprüfen Sie das Tool und die genauen Parameter unten. Bestätigung führt diese Aktion mit Hilfe Ihrer Mailbox-Erlaubnisse durch. E-Mail-Inhalte können Vorschläge beeinflussen; überprüfen Sie den Ziel und die betroffenen Nachrichten.

assist-confirm-action = Bestätigen Sie Aktionen

assist-action-failed = Die Aktion konnte nicht abgeschlossen werden. Es kann nicht verfügbar sein, geschlossen oder an eine Mailbox gehört, die sich geändert hat.

assist-include-context = Die ausgewählten Kontext ({ $count })

assist-clear-chat = Klares Gespräch

assist-stop = Stoppen Sie die Antwort

assist-context-picker = Die Nachricht ({ $count } ausgewählt)

assist-context-picker-help = Wählen Sie Themen und Vorabsichten aus der aktuellen Mailbox-Liste oder Suchergebnisse aus. Allein ausgewählte Elemente werden geteilt.

assist-tools-title = Verfügbare Tools und Genehmigungen

assist-tool-enabled = Erlaubt mit der Überprüfung

assist-tool-disabled = Behinderte in Einrichtungen

assist-setting-enabled = Erlaubt AI Assistant

assist-setting-enabled-help = Stalten Sie den Assistant für Ihre Mailbox auf oder aus. Sie können ihn aus Appearance wieder aufrufen.

assist-enable-section = AI Assistenten

assist-enable-help = Drehen Sie den Assistant zurück, um ihn zu verwenden und sehen Sie seine Einstellungen.

assist-index-status = Suchindex zu finden: { $documents } Dokumente / { $messages } Indeksebares Nachrichten { $busy }

assist-index-busy = Eine Rekonstruktion läuft.

assist-index-idle = Keine Wiederherstellung läuft.

assist-tool-drafts-create = Erstellen eines Entwurfs für die Überprüfung

assist-tool-mail-search = Nachrichten suchen

assist-tool-mail-read = Öffnen Sie eine Nachricht

assist-tool-folders-list = Liste meine Folder

assist-tool-mail-archive = Archiv Message

assist-tool-mail-smartArchive = Smart Archive Nachrichten

assist-tool-settings-list = Angezeigt unterstützte Präferenzen

assist-tool-settings-set = Ändern Sie eine Präferenz

assist-tool-index-status = Überprüfen Sie meinen Suchindex

assist-tool-index-rebuild = Erstellen Sie meinen Suchindex

assist-tool-triggers-list = Zeigen Sie meine schnellen Trigger

assist-tool-triggers-run = Ein schnelles Trigger ausführen

assist-review-messages = Nachrichten betroffen: { $count }

assist-review-current-value = Aktuelle Wertung : { $value }

assist-review-new-value = Neue Wertschätzung: { $value }

assist-review-draft-help = Dies öffnet ein Entwurf im Komponist. Überprüfen Sie die Empfänger und Inhalt vor der Sendung.

assist-review-parameters = Richtige Aktionsparameter

assist-share-result = Folgen Sie mit diesen Ergebnissen

assist-share-result-help = Fortsetzen Sie diese Ergebnisse mit Ihrem konfigurierten Anbieter teilen. Such- und Nachrichtenergebnisse umfassen begrenzte Themen, Sendern und Vorabschnitte. Keine weitere Aktion läuft ohne Überprüfung.

assist-trigger-wait = Dieser Auslöser wartet auf sein Mindestintervall oder auf die aktuelle Antwort, um zu beenden. versuchen Sie später wieder.

assist-turn-context = Kontext-Elemente, die für diesen Runde ausgewählt wurden: { $count }

assist-turn-disclosure = Was wurde für diesen Antrag geteilt

assist-turn-withheld = durch die Gateway abgesetzt

assist-tab-general = Chat und Privatsphäre

assist-tab-permissions = Was es tun kann

assist-tab-archive = Archiver

assist-tab-admin-policy = Ausführungspolitik

assist-tab-profiles = Anbieter, Aufgaben und Grenzen

assist-limits-title = Anfrage und Token-Haushalt

assist-limits-help = Zero bedeutet unbegrenzt. Fünf-Stunden-Wendern verwenden fixierte UTC-Buchets; Wochen wieder auf Montag um 00:00 UTC. Beide Profil und Benutzergrenze gelten. Tokens beinhalten Eingang und Ausgang. Anfragen reservieren geschätzte Eingang plus die geplante Antwort-Anzahlung; fehlende Anbieter-Nutzung oder verlassene Streams behalten diese Reservierung. Offizielle Abonnements-Clients nicht die Antwort-Cape anwenden: ⁇  Übermäßigkeit wird später geladen und kann einen Budget überschreiten. Diese Budgets sind von Anbieter-Abonnement-Anzahlung-Anzahlungen getrennt.

assist-limits-invalid = Überprüfen Sie die Gesamtforschung und Tokengrenze und die positive Ausgangsgrenze.

assist-limit-requestsPerMinute = Anfragen pro Minute

assist-limit-requestsPer5h = Anfragen für 5 Stunden

assist-limit-requestsPerWeek = Anfragen pro Woche

assist-limit-tokensPer5h = Chat-Token für 5 Stunden

assist-limit-tokensPerWeek = Chat-Token pro Woche

assist-limit-maxOutputTokens = Maximale Ausgangs-Token pro Antwort

assist-usage-title = Profil und Nutzung

assist-usage-refresh = Erfrischung der Verwendung

assist-usage-unavailable = Die Verwendung kann nicht für diese Mailbox geladen werden.

assist-usage-profile = Anschlüsselte Profile: { $profile }

assist-usage-deployment = Standard der Bereitstellung

assist-usage-unlimited = Unbegrenzt

assist-usage-assist-requests-minute = Bitte für diesen Moment: { $used } / { $limit }Wiederherstellung { $reset }.

assist-usage-assist-requests-fivehour = Diese 5 Stunden-Fenster ist erforderlich: { $used } / { $limit }Wiederherstellung { $reset }.

assist-usage-assist-requests-week = Anfragen in dieser Woche: { $used } / { $limit }Wiederherstellung { $reset }.

assist-usage-assist-tokens-fivehour = Tokens, die dieses fünfstündige Fenster verwendet oder reserviert haben: { $used } / { $limit }Wiederherstellung { $reset }.

assist-usage-assist-tokens-week = Tokens, die in dieser Woche verwendet oder reserviert wurden: { $used } / { $limit }Wiederherstellung { $reset }.

assist-streaming-toggle = Stream reagiert, wenn sie ankommen

assist-chat-new-title = Neues Chat

assist-chat-new = Neues Chat

assist-chat-float = Flut oder Reattach Chat

assist-chat-tabs = Assistenten Gespräche

assist-chat-rename = { $name } umbenennen

assist-chat-rename-short = Umbenennen

assist-chat-close = nahe { $name }

assist-chat-title = Gesprächs Titel

assist-chat-save-title = Titel zu retten

assist-chat-history = Private Chat Geschichte

assist-chat-reopen = Wieder öffnen

assist-chat-delete-history = Löschen Sie das gesparte Gespräch

assist-chat-history-help = Die Geschichte wird auf diesem Gerät verschlüsselt und in diese Mailbox verschlüsselt. Gespräche verlieren nach { $days } Tagen der Inaktivität. Die Schließung einer Tab bewahrt ihre gesicherte Gespräche.

assist-chat-loading-history = Öffnen Sie private Chat-Historie ...

assist-chat-tab-limit = Schließen Sie eine Gesprächsabschrift vor dem Öffnen einer anderen. Ihre Grenze ist { $count } Taps zu

assist-history-unavailable = Private Geschichte kann nicht gespeichert oder geöffnet werden. Diese Konversation bleibt in Erinnerung; keine Beschwerde-Kopie wird gespeichert.

assist-agent-settings-title = Aufgaben und Genehmigungen

assist-agent-admin-allows-bypass = Ihr Administrator erlaubt, die Bestätigung für die Aktionen, die Sie erlaubt haben, zu überwinden.

assist-agent-admin-forbids-bypass = Ihr Administrator benötigt Aktionsbekräfungen. Sie können diese Einschränkung nicht überschreiten.

assist-agent-admin-allows-destructive = Ihr Administrator ermöglicht es Ihnen, zerstörerische Assistenten-Tools zu aktivieren.

assist-agent-admin-forbids-destructive = Die Tools zum Löschen und den leeren Folder-Assistent werden von Ihrem Administrator deaktiviert.

assist-agent-active = Agent Modus zu: { $steps } von { $max } Aktivierungsmaßnahmen verwendet. Erlaubte Toolergebnisse können mit Ihrem konfigurierten Anbieter geteilt werden.

assist-agent-review-mode = Chat-Modus: Vorschläge warten auf Ihre Bewertung. Aktivieren Sie Agent-Modus in Settings für begrenzte, mehrsteckige Workflows.

assist-agent-next-step = Weiteres Agent Workflow mit Werkzeugergebnissen

assist-agent-limit = Der Agent erreichte seine konfigurierte Aktions-Schritt-Grenze. Beginnen Sie eine neue Anfrage, um weiterzugehen.

assist-agent-stop = Stoppen Sie den Agent Workflow

assist-agent-stopped = Ein bereits vorangegangener Aktion kann beendet werden; keine weitere Aktion wird beginnen.

assist-selection-changed = ausgewählte Nachrichten: { $count }

assist-empty-review-opened = Die Bestätigung der Ordner der Mailbox ist offen. Nichts wird geschlossen, bis Sie die aktuelle Zahl und das Ergebnis bestätigen.

assist-empty-completed = Die native Folder-Funktion ist fertig. Überprüfen Sie die Mailbox für das Endergebnis.

assist-unsubscribe-one-click = Die ein-Klick-Unsubscribe-Anfrage der Liste gelang.

assist-unsubscribe-draft = Ein Abonnementsignal ist im Komponist geöffnet. Überprüfen Sie es und senden Sie es mit den normalen Outbox-Kontrollen.

assist-unsubscribe-reader = Diese Liste erfordert Bestätigung auf ihrer Website. Der Nachrichtleser ist offen; Verwenden Sie die Unabonnements-Kontrolle, um den Link zu überprüfen.

assist-review-destructive = Dadurch können Nachrichten in den Papierkorb verschoben oder beim Leeren bestimmter Ordner dauerhaft gelöscht werden. Prüfen Sie die betroffenen Nachrichten und die Bestätigungsabfrage sorgfältig.

assist-review-unsubscribe = Der Abonnementsort wird aus den authentischen Mailbox-Daten der Nachricht gelesen. Ein-Klick-Anfragen verwenden die App-Proxy. Ein Mail-basiertes Abonnements öffnet ein Entwurf für Sie, um zu senden.

assist-tool-mail-related = Finden Sie damit verbundene Nachrichten von diesem Sender

assist-tool-mail-move = Nachrichten in eine Folder zu verwandeln

assist-tool-mail-markRead = Markieren Sie Nachrichten lesen oder nicht lesen

assist-tool-mail-delete = Löschen Sie Nachrichten zu Trash

assist-tool-mail-unsubscribe = Abonnieren Sie sich mit diesem Nachricht

assist-tool-selection-set = Wählen Sie spezifische Nachrichten

assist-tool-selection-all = Wählen Sie alle Nachrichten in der aktuellen Aussicht aus

assist-tool-selection-clear = Klares Message Selektion

assist-tool-folders-empty = Entfernen Sie eine Ordnung mit native Bestätigung

assist-tool-outbox-list = Überprüfen Sie meine Outbox

assist-setting-streaming = Zeigen Sie Antworten, wenn sie ankommen

assist-setting-streaming-help = Stopp dies aus, um jede Antwort anzuzeigen, wenn sie abgeschlossen ist.

assist-setting-chatHistory = Private Chat Geschichte zu halten

assist-setting-chatHistory-help = Speichern Sie abgeschlossenen Gespräche in der verschlüsselten privaten Gerät-Vool. Das Abschalten des Schlüssels speichert die Geschichte für diese Mailbox. Es gibt keine Fallback der Plaintext-Speicher.

assist-setting-chatHistoryDays = Halten Sie die Chat-Historie für (Tages)

assist-setting-chatHistoryDays-help = Verfolgen Sie eine verschlüsselte Gesprächshistorie für 1 zu 3,650 Tage der Inaktivität.

assist-setting-maxChatTabs = Offene Chats gleichzeitig

assist-setting-maxChatTabs-help = Lassen Sie 1 bis 20 unabhängige Gesprächsabschnitte.Schließen Sie eine Tab stoppt die wartende Antwort und behält eine geschützte Geschichte, wenn sie aktiviert ist.

assist-setting-allowDictation = Chat-Nachrichten zu diktieren

assist-setting-allowDictation-help = Server-Transcription erfordert immer noch die Diktationsfähigkeit des angegebenen Portwerts; Browser-Spracherkennung folgt Browser-Microfon-Erlaubnis.

assist-setting-allowFloating = Öffnen von Chats in einem separaten Fenster

assist-setting-allowFloating-help = Verwenden Sie das vorhandene Entfernungshäuserfenster der App, mit demselben Thema, Kontoberein und Gesprächsstatus.

assist-setting-agentMode = Arbeiten durch mehrere Schritte

assist-setting-agentMode-help = Folgen Sie einen begrenzten Workflow mit den zulässigen Tool-Ergebnissen.Die Ergebnisse können automatisch mit Ihrem konfigurierten Anbieter geteilt werden.Die Aktionen benötigen immer noch Bestätigung, es sei denn, sowohl der Administrator als auch die Benutzerrichtlinien erlauben es ausdrücklich zu überwinden.

assist-setting-skipConfirmations = Finden Sie weniger oft die Genehmigung

assist-setting-skipConfirmations-help = Es erfordert Administrator-Erlaubnis und Agent-Modus. Dies schlägt nur die Assistant-Überprüfung. Mailbox-Rechte, Administrator-Beschränkungen, Sendungskontrolle, Ordner-Funktion-Konfirmation und Abonnementsprüfung gelten immer noch.

assist-setting-allowDelete = Verwandeln von Nachrichten zu Trash und leeren Ordnern

assist-setting-allowDelete-help = Die Verwaltung erfordert die Erlaubnis für destruktive Assistant-Tools. Message Deletion verwendet Trash und normal Undo; die Entfernung einer Ordnung behält seine innere Zahl und permanente Deletion Bestätigung.

assist-setting-allowOrganize = Bewegung, Markierung und Auswahl von Nachrichten

assist-setting-allowOrganize-help = Erlauben Sie, überprüfte Bewegung, Zeichen lesen oder nicht lesen, auswählen spezifische Nachrichten, auswählt die aktuelle Aussicht und clearing Auswahl. Die Bulk-Tool Argumente sind verbunden mit 50 Ausdruck IDs.

assist-setting-allowUnsubscribe = Hilf uns abonnieren von Postlisten

assist-setting-allowUnsubscribe-help = Derive unsubscribe Destinations von den Liste-Header eines Nachrichten. Ein-Click geht durch die App-Proxy; Mail-basierte Methoden öffnen ein Entwurf, und Website-Methoden verwenden Leser-Link-Review.

assist-setting-allowDraft = E-Mail-Rücksichtspläne schreiben

assist-setting-allowDraft-help = Öffnen Sie den Text des Assistenten in der normalen Komponist. Der Assistenten stellt niemals ein Entwurf zur Sendung vor.

assist-setting-allowOutbox = Check Quad Messages

assist-setting-allowOutbox-help = Lesen Sie den Status und die Themen der begrenzten Einreichung. Dieses Tool kann nicht veröffentlichen, zurückziehen, annullieren oder schicken von den angekündigten Nachrichten.

assist-setting-allowReadBody = Lesen Sie die Nachricht Text mit Genehmigung

assist-setting-allowReadBody-help = Wenn Sie eine Read message-Aktion überprüfen, umfasst Sie bis zu 12,000 Zeichen von server-held klar Text in seinem Ergebnis. Selected-context sharing und gateway data ceilings gelten immer noch. Descripted Client-only Content wird nicht entführt.

assist-setting-agentMaxSteps = Aktionen auf Anfrage

assist-setting-agentMaxSteps-help = Stoppen Sie nach 1 bis 20 Werkzeug-Aktionsstapfen pro Anfrage.Eine neue explicite Anfrage beginnt mit einem frischen Grenz.

assist-subscription-title = Abonnementverbindung

assist-subscription-help = Verbinden Sie Ihre eigene Abonnement über den angegebenen offiziellen Client. Provider Plan Grenzen sind von Mailwoman Anwendung Budgets getrennt.

assist-subscription-codex = ChatGPT / Codex Abonnement

assist-subscription-claude = Unterschrift von Claude durch Claude Code

assist-subscription-own-account = Ihr authentisches Konto

assist-subscription-connected = verbunden als { $account }.

assist-subscription-disconnected = Keine authentische Abonnements sind verbunden.

assist-subscription-client-unavailable = Der offizielle Client ist nicht verfügbar oder nicht authentisch. Überprüfen Sie Ihr angegebenes Profil und genehmigt durchführbar mit Ihrem Administrator.

assist-subscription-failed = Die Abonnementsverbindung kann nicht aktualisiert werden. Überprüfen Sie das angegebenen Profil und den Client, dann aktualisieren.

assist-subscription-device-help = Öffnen Sie die offizielle Sign-in-Seite und geben Sie diesen Gerätcode ein. Die App überprüft für die Vollendung bis der Code ausläuft.

assist-subscription-open-login = Offizielle Offizielle Sign-in

assist-subscription-expires = Gerätcode abgelaufen { $date }.

assist-subscription-window = { $percent }% in der { $minutes }-minute provider window. resets { $reset }.

assist-subscription-claude-token-help = Laden Sie den Cloude Setup-Token in Ihrem eigenen authentischen Terminal aus, dann das resultierende Setup-Token festlegen. Es wird auf dem Server verschlüsselt, nie zurückgegeben und von diesem Eingang nach der Einreichung gelöscht.

assist-subscription-setup-token = Claude Setup Token

assist-subscription-connect = Verbindung Abonnement

assist-subscription-refresh = Erneuerung der Verbindung

assist-subscription-disconnect = Abschließen der Abonnement

assist-subscription-disconnect-title = Entfernen Sie diese Abonnements?

assist-subscription-disconnect-help = Erklärt nur diese Benutzer und die isolierten Kennzeichnungen des Profils und die langfristige Login. Der Benutzer kann sich später wieder anmelden.

assist-stats-title = AI Aktivität und Leistung

assist-stats-help = Inhalte-freie Forderungen Gesamt und Trends. Nachrichten-Inhalte, Anrufe und Antworten sind nie in diese Statistiken enthalten.

assist-stats-loading = Die Laden der Statistiken...

assist-stats-unavailable = Die Statistik ist nicht verfügbar. versuchen Sie, sich zu erfrischern.

assist-stats-window = letzte { $days } Aktives Anfragen spiegelt diesen Server-Prozess nur aus.

assist-stats-accounting = Token totals verwenden ⁇  Nutzung oder geschätzte Reservierungen. geschätzte Anfragen identifizieren die letzte. Latency Percentils sind histogram bucket obere Grenzen.

assist-stats-empty = Keine Anträge in dieser Zeit.

assist-stats-profiles = Die meisten aktiven Profile

assist-stats-users = Die meisten aktiven Nutzer

assist-stats-tokens = Total Token

assist-stats-requests = Anfragen

assist-stats-completed = Abgeschlossen

assist-stats-errors = Fehler

assist-stats-cancelled = Abgebrochen

assist-stats-blocked = Blockiert

assist-stats-active = Aktiv in diesem Prozess

assist-stats-inputTokens = Einführungs-Token

assist-stats-outputTokens = Ausgangs-Tokens

assist-stats-estimatedRequests = Bewertung der Anwendungsanfragen

assist-stats-latencyMeanMs = Lateenz mit

assist-stats-latencyP50Ms = P50 Lateenz (Oberbind)

assist-stats-latencyP95Ms = P95 Lateanz (Oberbind)

assist-review-unsubscribe-target = Die Abonnementsverfahren von unsubscribe: { $method }Wenn sich dieser Zielwechsel ändert, wird die Aktion abgelehnt.

assist-stats-latency-tail = Über 10 Minuten

assist-stats-profile = Profil

assist-stats-user = Benutzer

assist-goal-title = Ziele und Aufgaben

assist-goal-help = Laden Sie begrenzte Aktionsketten mit Ihren vorhandenen Erlaubnissen aus. Pause oder wiederhergestellt Ziele erfordert Resume. Stop verhindert spätere Schritte; eine in-Flug-Mailbox-Veränderung kann beendet werden.

assist-goal-objective = Ziel

assist-goal-start = Start Ziel

assist-goal-pause = Pausieren

assist-goal-resume = Fortsetzen

assist-goal-cancel = Ablehnung des Ziels

assist-goal-progress = { $turns } Modelle drehen { $steps } Aktionsversuche · { $retries } Rücktritt

assist-goal-tasks = Aufgabe Kette

assist-goal-activity = Aktivitätsresumatisierung

assist-goal-activity-help = Host-recorded Aktionen und Ergebnisse. Private Modell-Rezension wird hier nie angezeigt oder gespeichert.

assist-goal-saved = Sparende Ziele

assist-goal-storage-error = Verschlüsselte Ziellagerung ist nicht verfügbar. Progress ist nur verfügbar, während dieser Arbeitsplatz offen bleibt.

assist-goal-source-error = Eine verifizierte Mailbox und eine Speicherbehörde sind erforderlich, um dieses Ziel zu speichern.

assist-goal-retrying = Rückzug des unterbrochenen Modellsuchens

assist-task-dependencies = Nach dem: { $tasks }

assist-config-title = Voreinstellungen

assist-tool-todo-list = Zielplätze Liste

assist-tool-todo-plan = Planung einer Aufgabenkette

assist-tool-todo-update = Aktualisieren Sie eine Aufgabe

assist-tool-goal-status = Lesen Sie Ziele Fortschritt

assist-setting-configurations = Ein präzises Anpassungsstück

assist-setting-configurations-help = Wählen Sie aus, wie der Assistant reagiert und welche zulässigen Aktionen er verwenden kann.

assist-setting-activeConfiguration = Preset in Gebrauch

assist-setting-activeConfiguration-help = Wählen Sie eine eingebauten Vorlage oder eine, die Sie angepasst haben.

assist-goal-status-running = Läuft

assist-goal-status-waiting-permission = Wartet auf Genehmigung

assist-goal-status-paused = Pausiert

assist-goal-status-blocked = Blockiert; überprüft oder erneut erforderlich

assist-goal-status-completed = Abgeschlossen

assist-goal-status-cancelled = Abgebrochen

assist-goal-status-limited = Grenz erreicht

assist-task-status-pending = Ausstehend

assist-task-status-running = In Bearbeitung

assist-task-status-completed = Abgeschlossen

assist-task-status-blocked = Blockiert

assist-goal-event-started = Ziel begonnen oder wieder aufgenommen

assist-goal-event-turn = Modellstart beginnt

assist-goal-event-review = Aktion in Erwartung der Genehmigung

assist-goal-event-tool = Aktion versucht

assist-goal-event-retry = Modellantrag Retry

assist-goal-event-paused = Ziel Pause

assist-goal-event-blocked = Ziel blockiert oder abgeschafft

assist-goal-event-completed = Ziel abgeschlossen

assist-goal-event-cancelled = Ziel abgesagt

assist-goal-event-limited = Konfigurierte Grenze erreicht

assist-setting-agentGoals = Arbeiten nach einem Ziel

assist-setting-agentGoals-help = Kontinuieren Sie aktive Ziele, bis Sie vollständig, blockiert, stoppt oder ein konfiguriertes Limit erreicht werden.

assist-setting-agentPersistence = Sparen Sie Ziele, um später wiederzufinden

assist-setting-agentPersistence-help = Halten Sie die begrenzte Ziele und Aufgabenstatus in verschlüsselten Browser-Speicher. Wiederherstellte Ziele erfordern immer eine ausdrückliche Resume.

assist-setting-activitySummaries = Fortschritte zeigen und fertige Aktionen zeigen

assist-setting-activitySummaries-help = Zeigen Sie die Host-record-Aktionen und Ergebnisse, ohne private Modell-Rezultation.

assist-setting-allowTaskTools = Planung und Track-Task

assist-setting-allowTaskTools-help = Erlauben Sie überprüfte Aufgabenpläne, Abhängigkeitsketten, Aufgabenupdates und Fortschrittfragen. Dies erlaubt keine Mailbox-Erlaubnisse.

assist-setting-agentGoalMaxTurns = Anfragen nach Ziel

assist-setting-agentGoalMaxTurns-help = Erlauben 1 zu 100 Modellanfragen pro Ziel, einschließlich fehlenden Anforderungen. Default ist: 20.

assist-setting-agentGoalMaxRetries = Rückkehr nach Ziel

assist-setting-agentGoalMaxRetries-help = Erlauben 0 zu 3 Rücktritt von fehlenden Modellenanfragen. Mailbox-Mutationen werden nie automatisch zurückgezogen. Default ist: 1.

assist-setting-agentGoalRetentionDays = Erhalten Sie gesparte Ziele für (Tages)

assist-setting-agentGoalRetentionDays-help = Halten Sie verschlüsselte Ziele für 1 bis 3650 Tage. Standard: 30.

assist-config-help = Eine Vorstellung stellt den Antwortenstil und die Aktionen fest, die der Assistant innerhalb Ihrer Erlaubnisse verwenden kann.

assist-config-active = Preset in Gebrauch

assist-config-edit = Pressen zu edit

assist-config-copy = Kopieren und personalisieren

assist-config-copy-name = { $name } Kopie

assist-config-delete = Verpassen Sie Präset

assist-config-preset-help = Built-in Präsets sind nur gelesen. Kopieren Sie einen, um es anzupassen.

assist-config-name = Präset Name

assist-config-mode = Wie es funktioniert

assist-config-mode-chat = Chat und Prüfung jeder Aktion

assist-config-mode-agent = Arbeiten durch mehrere Schritte

assist-config-personality = Reagieren Sie auf Stil

assist-config-personality-balanced = Ausgewogen

assist-config-personality-concise = Knapp

assist-config-personality-friendly = Freundlich

assist-config-personality-analytical = Analytik

assist-config-personality-custom = Custom Anweisungen

assist-config-instructions = Anweisungen für diese Vorlage

assist-config-profile = Profilverzeichnis Providers

assist-config-profile-help = Diese Referenz ändert nicht Ihren Administrator-vertreter oder seinen Zugangsbegrenzungen.

assist-config-profile-unresolved = Die Profilreferenz wurde hier nicht überprüft.

assist-config-confirmation = Aktionsbekräftigung

assist-config-confirm-policy = Verwendung von default-Aufträgen

assist-config-confirm-always = Sie fragen immer nach Bestätigung

assist-config-tools = Erlaubte Aktionen

assist-config-tools-mail = Nachrichten und Entwürfe

assist-config-tools-folders = Folder und Auswahl

assist-config-tools-preferences = Einstellungen und Suchenthaltung

assist-config-tools-tasks = Aufgaben und Automatisierung

assist-config-tool-confirmation = Bitte um Genehmigung

assist-config-tool-confirmation-label = Genehmigung für { $tool }

assist-config-preset-chat = Chat

assist-config-preset-triage = Triage

assist-config-preset-drafting = Entwurf

assist-config-preset-research = Forschung

assist-config-preset-organizing = Organisieren

assist-translate-message = Nachricht mit KI übersetzen
assist-translate-message-share = Beim Übersetzen werden Betreff und Nachrichtentext an Ihren konfigurierten KI-Anbieter übermittelt.
assist-translate-message-unavailable = Der Nachrichtentext ist nicht verfügbar. Versuchen Sie es erneut, sobald die Nachricht geladen ist.
assist-translate-message-withheld = Nach der aktuellen Freigaberichtlinie konnte Ihr KI-Anbieter diese Nachricht nicht erhalten.

assist-automatic-translation = KI-Übersetzung
assist-setting-autoTranslateMessages = Geöffnete Nachrichten automatisch übersetzen
assist-setting-autoTranslateMessages-help = Aktivieren Sie diese Option, um geöffnete Nachrichten in die App-Sprache zu übersetzen. Wenn die Freigabe erlaubt ist, werden Betreff und Nachrichtentext an Ihren konfigurierten KI-Anbieter übermittelt.
