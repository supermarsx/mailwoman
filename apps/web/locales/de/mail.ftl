# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: mail. Source: ../en/mail.ftl

# -- Mailbox shell -----------------------------------------------------------
mail-brand = Mailwoman
mail-nav-settings = Einstellungen
mail-compose = Verfassen
mail-nav-mailboxes = Postfächer
mail-nav-attachments = Anhänge
mail-nav-outbox = Postausgang
mail-nav-sharing = Ordner teilen
mail-nav-apps = Apps
mail-logout = Abmelden
mail-offline = Offline
mail-module-loading = { $module } wird geladen…

# -- Search ------------------------------------------------------------------
mail-search = Suchen
mail-search-label = E-Mails durchsuchen
mail-search-placeholder = E-Mails durchsuchen — from:alice subject:invoice larger:1mb
mail-search-clear = Leeren

# -- Message list ------------------------------------------------------------
mail-list-label = Nachrichten
mail-loading = Nachrichten werden geladen…
mail-empty = Keine Nachrichten
mail-unknown-sender = (unbekannter Absender)
mail-no-subject = (kein Betreff)
mail-pinned = Angeheftet
mail-has-attachment = Mit Anhang
mail-answered = Beantwortet
mail-forwarded = Weitergeleitet
mail-unread = Ungelesen
mail-flagged = Markiert
mail-selected = Ausgewählt
mail-row-position = Nachricht { $pos } von { $total }

# -- Conversation threading (W2) ---------------------------------------------
mail-thread-count = { $count ->
    [one] { $count } Nachricht
   *[other] { $count } Nachrichten
}
mail-thread-expand = Unterhaltung aufklappen, { $count ->
    [one] { $count } Nachricht
   *[other] { $count } Nachrichten
}
mail-thread-collapse = Unterhaltung zuklappen, { $count ->
    [one] { $count } Nachricht
   *[other] { $count } Nachrichten
}

# -- View options / reading pane (W3) ----------------------------------------
mail-view-options = Ansichtsoptionen
mail-reading-pane = Lesebereich
mail-reading-pane-right = Rechts
mail-reading-pane-bottom = Unten
mail-reading-pane-off = Aus

# -- Selection and bulk actions (the list toolbar while messages are selected) --
mail-bulk-label = Ausgewählte Nachrichten
mail-bulk-count = { $count } ausgewählt
mail-mark-read = Als gelesen markieren
mail-mark-unread = Als ungelesen markieren
mail-flag-message = Markieren
mail-unflag-message = Markierung entfernen
mail-move-to = In Ordner verschieben
mail-move-to-placeholder = Verschieben nach…
mail-select-all = Alle auswählen
mail-clear-selection = Auswahl aufheben

# -- Inbox tabs --------------------------------------------------------------
mail-inbox-filter = Posteingangsfilter
mail-inbox-focused = Relevant
mail-inbox-other = Sonstige

# -- Sub-tab strip -----------------------------------------------------------
mail-subtabs-label = Geöffnete Tabs
mail-subtab-pin = { $title } anheften
mail-subtab-unpin = { $title } lösen
mail-subtab-tearoff = { $title } in neuem Fenster öffnen
mail-subtab-close = { $title } schließen

# -- Per-row actions ---------------------------------------------------------
mail-pin = Anheften
mail-unpin = Lösen
mail-snooze = Zurückstellen
mail-snooze-menu = Zurückstellen bis
mail-snooze-later = Später heute
mail-snooze-tomorrow = Morgen
mail-snooze-next-week = Nächste Woche
mail-unsnooze = Nicht mehr zurückstellen
mail-label = Label
mail-labels-menu = Labels
mail-flag = Zur Nachverfolgung markieren
mail-clear-flag = Nachverfolgung entfernen
mail-archive = Archivieren
mail-delete = Löschen
mail-more-actions = Weitere Aktionen

# -- Reader ------------------------------------------------------------------
mail-reader-label = Nachricht
mail-reader-empty = Wählen Sie eine Nachricht zum Lesen aus
mail-back = Zurück
mail-reader-from = Von: { $addr }
mail-reader-to = An: { $addr }
mail-reader-cc = Cc: { $addr }
mail-reader-actions = Nachrichtenaktionen
mail-reply = Antworten
mail-reply-all = Allen antworten
mail-forward = Weiterleiten
mail-reply-failed = Die Nachricht konnte nicht vorbereitet werden. Versuchen Sie es erneut.
mail-reply-unthreaded = Die ID der ursprünglichen Nachricht konnte nicht gelesen werden. Diese Antwort wird nicht mit ihr in einer Unterhaltung verknüpft.
mail-spam = Spam
mail-export = Exportieren
mail-sweep-sender = Absender aufräumen
mail-message-body = Nachrichtentext
mail-no-content = Kein Inhalt
mail-sanitizing = Wird bereinigt…
mail-attachments = Anhänge
mail-attachment-unnamed = (unbenannt)
mail-attachment-open = Anhang { $name }
mail-attachment-close = Anhang schließen
mail-attachment-loading = Anhang wird geladen…

# -- Reader: decrypt ---------------------------------------------------------
mail-encrypted-region = Verschlüsselte Nachricht
mail-encrypted-note = Diese Nachricht ist Ende-zu-Ende-verschlüsselt. Entsperren Sie sie auf diesem Gerät, um sie zu lesen.
mail-key-passphrase = Schlüssel-Passphrase
mail-decrypt = Entschlüsseln
mail-decrypting = Wird entschlüsselt…
mail-decrypt-no-key = Es ist kein privater Schlüssel zum Entschlüsseln dieser Nachricht verfügbar.
mail-decrypt-failed = Entschlüsselung fehlgeschlagen

# -- Reply and forward: text written into the outgoing message --------------
mail-quote-attribution = Am { $date } schrieb { $name }:
mail-quote-attribution-undated = { $name } schrieb:
mail-quote-gmail-attribution = Am { $date } um { $time } schrieb { $name }:
mail-quote-apple-mail-attribution = Am { $date }, um { $time } Uhr, schrieb { $name }:
mail-quote-thunderbird-attribution = { $name } schrieb am { $date } um { $time }:
mail-forward-heading = ---------- Weitergeleitete Nachricht ----------
mail-forward-apple-mail-heading = Anfang der weitergeleiteten Nachricht:
mail-forward-from = Von: { $addr }
mail-forward-date = Datum: { $date }
mail-forward-subject = Betreff: { $subject }
mail-forward-to = An: { $addr }
mail-forward-cc = Cc: { $addr }

# -- Composer ----------------------------------------------------------------
mail-compose-label = Nachricht verfassen
mail-compose-title = Neue Nachricht
mail-compose-title-reply = Antworten
mail-compose-title-reply-all = Allen antworten
mail-compose-title-forward = Weiterleiten
mail-compose-close = Schließen
mail-compose-from = Von
mail-compose-from-default = Standard
mail-compose-to = An
mail-compose-to-placeholder = Einfach auf Example.org
mail-compose-contact-suggestions = Kontaktvorschläge
mail-compose-cc = Cc
mail-compose-bcc = Bcc
mail-compose-show-cc-bcc = Cc oder Bcc hinzufügen
mail-compose-bcc-encrypted = Eine verschlüsselte Nachricht enthält den Schlüssel jedes Empfängers, daher wäre ein Bcc-Empfänger für die anderen sichtbar. Entfernen Sie die Bcc-Empfänger oder schalten Sie die Verschlüsselung aus.
mail-compose-plaintext-confirm-title = Entschlüsselten Text unverschlüsselt senden?
mail-compose-plaintext-confirm-body = Diese Nachricht zitiert Text aus einer verschlüsselten Nachricht. Sie ist nicht zur Verschlüsselung eingestellt, daher würde der zitierte Text ungeschützt gesendet.
mail-compose-plaintext-confirm-send = Unverschlüsselt senden
mail-compose-plaintext-confirm-cancel = Zurück
mail-compose-subject = Betreff
mail-compose-body = Text
mail-compose-attachments = Anhänge
mail-compose-remove-attachment = { $name } entfernen
mail-compose-attach-nextcloud = Aus Nextcloud anhängen
mail-compose-close-nextcloud = Nextcloud schließen
mail-compose-attach-file = Datei anhängen
mail-compose-uploading = Wird hochgeladen…
mail-compose-upload-unavailable = Das Hochladen von Dateien ist derzeit nicht verfügbar.
mail-compose-upload-failed = { $name } konnte nicht hochgeladen werden.
mail-compose-upload-too-large = { $name } ist { $size } MB groß. Die maximale Upload-Größe beträgt { $max } MB.
mail-compose-send-later = Später senden
mail-compose-cancel = Abbrechen
mail-compose-send = Senden
mail-compose-schedule = Planen
mail-compose-sending = Wird gesendet…
mail-compose-encrypted-subject = Verschlüsselte Nachricht
mail-compose-dlp-blocked = Das Senden wird durch eine Regel zur Verhinderung von Datenverlust blockiert (siehe Warnung oben).
mail-compose-send-failed = Senden fehlgeschlagen
mail-compose-send-later-past = Wählen Sie einen Sendezeitpunkt in der Zukunft oder leeren Sie das Feld, um sofort zu senden.
mail-compose-options = Sendeoptionen
mail-compose-request-receipt = Lesebestätigung anfordern
mail-compose-request-receipt-hint = Das Mailprogramm des Empfängers fragt möglicherweise nach, sendet ohne Nachfrage eine Bestätigung oder ignoriert die Anforderung.
mail-compose-track-opens = Erfassen, wann diese Nachricht geöffnet wird
mail-compose-track-opens-hint = Der Nachricht wird ein 1×1-Bild hinzugefügt, das von diesem Server geladen wird. Viele Mailprogramme blockieren Bilder oder laden sie vorab, daher beweist eine erfasste Öffnung nicht, dass die Nachricht gelesen wurde, und das Fehlen einer Erfassung beweist nicht, dass sie ungelesen ist. Der Empfänger wird nicht darüber informiert.
mail-compose-image-type = { $name } kann nicht in den Text eingefügt werden. Verwenden Sie ein PNG-, JPEG-, GIF- oder WebP-Bild.
mail-send-not-signed-in = Sie sind nicht angemeldet.
mail-send-no-draft-folder = Dieses Konto hat keinen Ordner für den Entwurf.
mail-send-no-recipient = Fügen Sie mindestens einen Empfänger hinzu.
mail-send-bad-recipient = { $count ->
    [one] Dies ist keine E-Mail-Adresse: { $addresses }
   *[other] Dies sind keine E-Mail-Adressen: { $addresses }
}
mail-send-later-past = Der Sendezeitpunkt liegt nicht in der Zukunft. Es wurde nichts gesendet.
mail-send-tracking-failed = Öffnungen können derzeit nicht erfasst werden, daher wurde nichts gesendet. Deaktivieren Sie „Erfassen, wann diese Nachricht geöffnet wird“, um ohne diese Funktion zu senden.
mail-send-draft-refused = Der Server hat diese Nachricht abgelehnt: { $reason }. Es wurde nichts gesendet.
mail-send-submission-refused = Der Server hat das Senden dieser Nachricht abgelehnt: { $reason }. Es wurde nichts gesendet.
mail-compose-sign-unlock-title = Signaturschlüssel entsperren
mail-compose-sign-unlock-note = Geben Sie Ihre Schlüssel-Passphrase ein, um diese Nachricht zu signieren. Der Schlüssel bleibt nur für dieses Verfassen-Fenster entsperrt.
mail-compose-sign-unlock = Entsperren
mail-compose-sign-unlocking = Wird entsperrt…
mail-compose-sign-no-key = Auf diesem Gerät ist kein Signaturschlüssel verfügbar.
mail-compose-sign-unlock-failed = Der Signaturschlüssel konnte nicht entsperrt werden.
mail-compose-sign-unlock-required = Entsperren Sie Ihren Signaturschlüssel, um diese signierte Nachricht zu senden.

mail-compose-format-plain = Nur Text
mail-compose-format-rich = Formatierter Text
mail-compose-rt-toolbar = Formatierung
mail-compose-rt-bold = Fett
mail-compose-rt-italic = Kursiv
mail-compose-rt-underline = Unterstrichen
mail-compose-rt-strike = Durchgestrichen
mail-compose-rt-bullet = Aufzählung
mail-compose-rt-ordered = Nummerierte Liste
mail-compose-rt-quote = Zitat
mail-compose-rt-link = Link
mail-compose-rt-link-placeholder = https://example.org
mail-compose-rt-link-apply = Übernehmen
mail-compose-rt-image = Bild einfügen

mail-compose-signature = Signatur
mail-compose-signature-none = Signatur hinzufügen…

mail-compose-recall = Zurückrufen
mail-compose-recall-action = Zurückrufen
mail-compose-recall-holding = Zurückgehalten, wartet auf Versand
mail-compose-recall-scheduled = Geplant für { $when }

mail-compose-drafts = Entwürfe
mail-compose-drafts-empty = Keine gespeicherten Entwürfe
mail-compose-drafts-delete = Entwurf löschen
mail-compose-drafts-no-recipient = (kein Empfänger)

# -- Outbox ------------------------------------------------------------------
mail-outbox-label = Postausgang
mail-outbox-refresh = Aktualisieren
mail-outbox-empty = Nichts wartet auf Versand
mail-outbox-send-now = Jetzt senden
mail-outbox-cancel = Abbrechen
mail-outbox-scheduled = Geplant
mail-outbox-holding = Wird bald gesendet
mail-outbox-sent = Gesendet
mail-outbox-canceled = Abgebrochen
mail-outbox-held = Zurückgehalten
mail-outbox-failed = Nicht gesendet
mail-outbox-release = Freigeben
mail-outbox-discard = Verwerfen
mail-outbox-held-note = Zurückgehalten. Wird erst nach Freigabe gesendet.
mail-outbox-held-note-api-key = Zurückgehalten — erstellt durch API-Schlüssel { $name }. Wird erst nach Freigabe gesendet.
mail-outbox-held-note-oauth = Zurückgehalten — erstellt durch die verbundene App { $name }. Wird erst nach Freigabe gesendet.
mail-outbox-origin-api-key = Erstellt durch API-Schlüssel { $name }
mail-outbox-origin-oauth = Erstellt durch die verbundene App { $name }
mail-outbox-to = An { $recipients }
mail-outbox-no-subject = (kein Betreff)
mail-outbox-attempts = { $count }-mal versucht. Letzter Fehler: { $error }
mail-outbox-error = Fehler: { $error }
mail-outbox-toast-canceled = Senden abgebrochen
mail-outbox-toast-discarded = Verworfen. Die Nachricht wurde nicht gesendet.
mail-outbox-toast-sent = Gesendet
mail-outbox-toast-retrying = Noch nicht gesendet: { $error }. Es wird erneut versucht.
mail-outbox-toast-failed = Nicht gesendet: { $error }
mail-outbox-toast-not-released = Senden nicht möglich: { $error }
mail-outbox-toast-not-canceled = Abbrechen nicht möglich: { $error }

# -- Network status and the offline queue ------------------------------------
mail-net-lost = Verbindung unterbrochen — neuer Versuch…
mail-net-back = Wieder online
mail-queue-sent = { $count ->
    [one] { $count } ausstehende Änderung gesendet
   *[other] { $count } ausstehende Änderungen gesendet
}
mail-queue-failed = { $count ->
    [one] { $count } ausstehende Änderung fehlgeschlagen
   *[other] { $count } ausstehende Änderungen fehlgeschlagen
}
mail-queue-notice-label = Änderungen, die nicht übernommen werden konnten
mail-queue-notice-title = { $count ->
    [one] { $count } offline vorgenommene Änderung konnte nicht übernommen werden
   *[other] { $count } offline vorgenommene Änderungen konnten nicht übernommen werden
}
mail-queue-kind-send = „{ $subject }“ senden
mail-queue-kind-send-untitled = Nachricht ohne Betreff senden
mail-queue-kind-move = Nachricht verschieben
mail-queue-kind-flag = Label oder Markierung ändern
mail-queue-kind-draft = Entwurf speichern
mail-queue-kind-pim = Änderung an Kalender, Aufgabe, Notiz oder Kontakt
mail-queue-reason = Grund: { $reason }
mail-queue-reason-unknown = Der Server hat keinen Grund genannt.
mail-queue-retry = Erneut versuchen
mail-queue-discard = Verwerfen
mail-queue-retry-item = Erneut versuchen: { $what }
mail-queue-discard-item = Verwerfen: { $what }
mail-queue-discarded = Verworfen. Die Änderung wurde nicht übernommen.

# -- Sweep dialog ------------------------------------------------------------
mail-sweep-label = Nachrichten aufräumen
mail-sweep-title = { $sender } aufräumen
mail-sweep-all = Alle von diesem Absender löschen
mail-sweep-keep-latest = Neueste behalten, Rest löschen
mail-sweep-older-than = Älter als N Tage löschen
mail-sweep-block = Alle löschen und Absender blockieren
mail-sweep-days = Tage
mail-sweep-count = { $count ->
    [one] { $count } Nachricht wird in den Papierkorb verschoben
   *[other] { $count } Nachrichten werden in den Papierkorb verschoben
}
mail-sweep-cancel = Abbrechen
mail-sweep-run = { $count } aufräumen
mail-sweeping = Wird aufgeräumt…

# -- Undo toast --------------------------------------------------------------
mail-undo-dismiss = Schließen
mail-undo-action = Rückgängig
mail-undo-send-cancel = Abbrechen
mail-undo-failed = Rückgängigmachen nicht möglich

# -- Toasts raised by mail actions (state/slices/mail.ts) ----------------------
mail-toast-label-added = Label hinzugefügt
mail-toast-label-removed = Label entfernt
mail-toast-pinned = Nachricht „{ $target }“ angeheftet
mail-toast-unpinned = Nachricht „{ $target }“ gelöst
mail-toast-snoozed = Zurückgestellt
mail-toast-follow-up-set = Nachverfolgung gesetzt
mail-toast-follow-up-cleared = Nachverfolgung entfernt
mail-toast-archived = Archiviert
mail-toast-trashed = In den Papierkorb verschoben
mail-toast-marked-spam = Als Spam markiert
mail-toast-moved-to = Nach { $folder } verschoben
mail-toast-moved = In Ordner verschoben
mail-toast-archived-count = { $count } Nachrichten archiviert
mail-toast-trashed-count = { $count } Nachrichten in den Papierkorb verschoben
mail-toast-marked-spam-count = { $count } Nachrichten als Spam markiert
mail-toast-moved-count = { $count } Nachrichten verschoben
mail-toast-moved-to-count = { $count } Nachrichten nach { $folder } verschoben
mail-toast-marked-read = { $count ->
    [one] Als gelesen markiert
   *[other] { $count } Nachrichten als gelesen markiert
}
mail-toast-marked-unread = { $count ->
    [one] Als ungelesen markiert
   *[other] { $count } Nachrichten als ungelesen markiert
}
mail-toast-flagged = { $count ->
    [one] Markiert
   *[other] { $count } Nachrichten markiert
}
mail-toast-unflagged = { $count ->
    [one] Markierung entfernt
   *[other] Markierung von { $count } Nachrichten entfernt
}
mail-toast-move-failed = Die Nachrichten konnten nicht verschoben werden. Es wurde nichts verschoben.
mail-toast-update-failed = Die Nachrichten konnten nicht geändert werden. Es wurde nichts geändert.
mail-toast-update-refused = { $count ->
    [one] Der Server hat die Änderung für eine Nachricht abgelehnt
   *[other] Der Server hat die Änderung für { $count } Nachrichten abgelehnt
}
mail-toast-no-archive-folder = Kein Archivordner
mail-toast-no-trash-folder = Kein Papierkorb
mail-toast-no-spam-folder = Kein Spam-Ordner
mail-toast-sweep-nothing = Nichts aufzuräumen
mail-toast-swept = { $count ->
    [one] { $count } Nachricht aufgeräumt
   *[other] { $count } Nachrichten aufgeräumt
}
mail-toast-load-more-failed = Weitere Nachrichten konnten nicht geladen werden
mail-toast-export-nothing = Nichts zu exportieren
mail-toast-exported = .eml exportiert
mail-toast-export-failed = Export fehlgeschlagen
mail-toast-send-queued = In Warteschlange — wird gesendet, sobald Sie wieder online sind
mail-toast-tracking-not-bound = Die Nachricht wurde gesendet, aber ihre Öffnungen werden nicht erfasst.
mail-toast-send-scheduled = Versand geplant
mail-toast-sent = Nachricht gesendet
mail-toast-send-canceled = Senden abgebrochen

# -- Ribbon (Outlook-style layout preset) ------------------------------------
mail-ribbon-label = Menüband
mail-ribbon-tab-home = Start
mail-ribbon-tab-view = Ansicht
mail-ribbon-tab-folder = Ordner
mail-ribbon-expand = Aufklappen
mail-ribbon-collapse = Zuklappen
mail-ribbon-group-new = Neu
mail-ribbon-compose = Verfassen
mail-ribbon-group-session = Sitzung
mail-ribbon-logout = Abmelden
mail-ribbon-group-theme = Design
mail-ribbon-group-density = Dichte
mail-ribbon-group-settings = Einstellungen
mail-ribbon-more = Mehr…
mail-ribbon-group-folders = Ordner
mail-density-compact = kompakt
mail-density-cozy = normal
mail-density-relaxed = großzügig

# -- Message security level: the three-position switch in the reader toolbar
mail-maxsec-label = Sicherheitsstufe der Nachricht
mail-maxsec-full = Vollständig
mail-maxsec-full-hint = Bereinigtes HTML mit Bildern und Formatierung.
mail-maxsec-no-media = Ohne Medien
mail-maxsec-no-media-hint = Bereinigtes HTML, alle Bilder und Medien entfernt.
mail-maxsec-plain-text = Nur Text
mail-maxsec-plain-text-hint = Kein HTML dargestellt — Nachricht wird nur als Text angezeigt.
mail-feature-off = Durch Ihre Einstellungen oder Ihren Administrator ausgeschaltet
mail-send-disabled = Das Senden ist durch Ihre Einstellungen oder Ihren Administrator ausgeschaltet. Sie können weiterhin einen Entwurf speichern.

# -- Machine translation (2026-11): added to match en ---------------------
mail-nav-events = Termine
mail-events-upcoming = Nur anstehende
mail-events-filter = Terminfilter
mail-loading-more = Ältere Nachrichten werden geladen …
mail-event-state-invitation = Einladung
mail-event-state-updated = Aktualisiert
mail-event-state-cancelled = Abgesagt
mail-event-state-reply = Antwort
mail-event-state-counter = Neue Zeit vorgeschlagen
mail-event-state-event = Termin
mail-event-hint = { $state }, { $when }
mail-row-actions-expand = Weitere Aktionen anzeigen
mail-remote-moved = Diese Nachricht wurde von einem anderen Gerät oder einer anderen App nach { $folder } verschoben. Sie lesen weiterhin die Kopie, die Sie geöffnet haben.
mail-remote-moved-unknown = Diese Nachricht wurde von einem anderen Gerät oder einer anderen App verschoben. Sie lesen weiterhin die Kopie, die Sie geöffnet haben.
mail-remote-deleted = Diese Nachricht wurde von einem anderen Gerät oder einer anderen App gelöscht. Sie können diese Kopie weiterlesen, bis Sie sie schließen.
mail-remote-dismiss = Schließen
mail-reply-draft = Antwort in Bearbeitung
mail-reply-draft-open = Entwurf öffnen
mail-draft-load-failed = Der Entwurf konnte nicht geöffnet werden. Versuchen Sie es erneut.
mail-reply-images-omitted =
    { $count ->
        [one] Ein Bild konnte nicht in die Antwort aufgenommen werden.
       *[other] { $count } Bilder konnten nicht in die Antwort aufgenommen werden.
    }
mail-export-forbidden = Ihre Administration hat den Nachrichtenexport für dieses Konto deaktiviert.
mail-export-open-failed = Die Exportoptionen konnten nicht geöffnet werden. Schließen Sie einen Arbeitsbereich-Tab und versuchen Sie es erneut.
mail-headers-title = Rohe Nachrichtenkopfzeilen
mail-headers-action-help = Die ursprünglichen Kopfzeilen der Nachricht anzeigen, einschließlich Zustellungs- und Authentifizierungsdetails.
mail-headers-help = Ursprüngliche Kopfzeilen der Nachricht. Umbrüche bleiben erhalten; hier werden nur Kopfzeilen angezeigt.
mail-headers-loading = Nachrichtenkopfzeilen werden geladen …
mail-headers-failed = Die Nachrichtenkopfzeilen konnten nicht geladen werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.
mail-headers-copy = Kopfzeilen kopieren
mail-headers-copied = Kopfzeilen kopiert.
mail-headers-copy-failed = Die Kopfzeilen konnten nicht kopiert werden. Markieren Sie den Text, um ihn manuell zu kopieren.
mail-attachment-failed = Dieser Anhang konnte nicht heruntergeladen werden. Versuchen Sie es erneut, sobald eine Verbindung besteht.
mail-native-file-read-failed = Mindestens eine Datei aus der anderen App konnte nicht gelesen werden.
mail-compose-rt-rule = Horizontale Linie
mail-compose-signature-new = Neue Nachrichten
mail-compose-signature-replies = Antworten
mail-editor-body-size = { $size } KiB
mail-editor-body-size-label = Textgröße
mail-editor-body-size-help = Größe des aktuellen Nachrichtentexts als UTF-8, einschließlich HTML-Markup und eingebetteter Bilder. Kopfzeilen und separate Anhänge sind nicht enthalten.
mail-outbox-load-failed = Der Postausgang konnte nicht geprüft werden. Prüfen Sie Ihre Verbindung und wählen Sie dann Aktualisieren.
mail-outbox-unavailable = Postausgang nicht verfügbar. Wählen Sie Aktualisieren, um es erneut zu versuchen.
mail-maxsec-view = Ansicht: { $mode }
mail-maxsec-menu = Ansichtsmodus
mail-toast-tab-pinned = Tab „{ $target }“ angeheftet
mail-toast-tab-unpinned = Tab „{ $target }“ gelöst
mail-workspace-message = Nachricht
mail-opened-announcement = Geöffnet: { $subject }
mail-workspace-layout = Arbeitsbereich-Layout
mail-workspace-tabs = Tabs
mail-workspace-side-by-side = Nebeneinander
mail-workspace-stack = Untereinander
mail-workspace-refresh = Nach neuen Nachrichten suchen
mail-workspace-load-error = Diese Nachricht konnte nicht geladen werden. Schließen Sie den Tab und versuchen Sie es erneut.
mail-resize-folders = Größe der Ordnerleiste ändern
mail-resize-list = Größe der Nachrichtenliste ändern
mail-resize-tiles = Größe der Arbeitsbereichsbereiche ändern
mail-show-folders = Ordnerleiste anzeigen
mail-hide-folders = Ordnerleiste ausblenden
mail-compact-folders = Kompakte Ordnersymbole
mail-toggle-list = Nachrichtenliste ein- oder ausblenden
mail-toggle-reader = Lesebereich ein- oder ausblenden
mail-folder-counts = { $unread } ungelesen, { $total } Nachrichten
mail-print = Drucken / Als PDF speichern
mail-go-to-top = Nach oben
mail-print-help = Drucken Sie diese Nachricht oder wählen Sie im Druckdialog „Als PDF speichern“. Externe Bilder bleiben blockiert.
mail-file-details = Dateidetails und Fingerabdruck
mail-file-type = Dateityp
mail-file-extension = Erweiterung
mail-file-detected = Erkannte Signatur
mail-file-unknown = Keine erkannte Signatur
mail-file-size = Größe
mail-file-size-bytes = { $count } Bytes
mail-file-hash-unavailable = Fingerabdruck nicht verfügbar (erfordert einen sicheren Browser und eine Datei bis 64 MiB).
mail-file-fingerprint-help = Ein Fingerabdruck identifiziert genau diese Bytes. Er beweist weder, dass die Datei sicher ist, noch wer sie erstellt hat.
mail-file-warning-executable = Diese Datei kann Programme ausführen oder Systemeinstellungen ändern. Laden Sie sie nur herunter, wenn Sie der Quelle vertrauen.
mail-file-warning-macro = Dieses Dokument kann Makros enthalten. Aktivieren Sie Makros nur, wenn Sie Absender und Zweck geprüft haben.
mail-file-warning-disguisedName = Der Dateiname könnte die tatsächliche Erweiterung verschleiern. Prüfen Sie die Dateidetails, bevor Sie sie herunterladen.
mail-file-warning-typeMismatch = Die erkannte Dateisignatur stimmt nicht mit dem angegebenen Typ überein. Die automatische Vorschau wurde blockiert.
mail-file-warning-activeDocument = Dieses Format kann aktive Inhalte enthalten. Die Vorschau ist isoliert; eine heruntergeladene Kopie kann sich beim Öffnen anders verhalten.
mail-file-preview-blocked = Die automatische Vorschau ist für diesen Dateityp oder bei abweichendem Typ deaktiviert.
mail-quote-header-from = Von:
mail-quote-header-sent = Gesendet:
mail-quote-header-to = An:
mail-quote-header-cc = Cc:
mail-quote-header-subject = Betreff:
mail-spam-score = Spam-Analyse
mail-spam-score-loading = Spam-Kopfzeilen werden geprüft …
mail-spam-score-unavailable = Spam-Bewertung nicht verfügbar
mail-spam-score-unverified = Laut Nachrichtenkopfzeilen gemeldet, nicht unabhängig überprüft. Vom Absender gelieferte Kopfzeilen können gefälscht sein.
mail-spam-score-positive = Die Kopfzeile meldet Spam.
mail-spam-score-negative = Die Kopfzeile meldet kein Spam.
mail-spam-score-unknown = Zu dieser Bewertung wurde kein Urteil mitgeliefert.
mail-external-recipients = Externe Empfänger
mail-external-count = { $count } Empfänger außerhalb vertrauenswürdiger Domains
mail-external-help = Prüfen Sie die Empfänger in An, Cc und Bcc, bevor Sie vertrauliche Informationen senden. Das Vertrauen richtet sich nach der gewählten Absenderidentität und Ihrer wirksamen Domainrichtlinie.
mail-external-reviewed = Ich habe diese externen Empfänger geprüft.
mail-external-confirm-required = Prüfen und bestätigen Sie die externen Empfänger vor dem Senden.
mail-quick-reply = Schnellantwort
mail-quick-reply-help = Einen kompakten Antwort-Tab mit bereits ausgefüllten Empfängern anbieten. Standardmäßig aus. Die üblichen Sicherheitsprüfungen und Sendeoptionen gelten weiterhin.
mail-quick-reply-expand = Empfänger und Betreff bearbeiten
mail-attachment-policy-loading = Anhangsrichtlinie wird geprüft …
mail-attachment-policy-unavailable = Die Anhangsrichtlinie konnte nicht geprüft werden. Versuchen Sie es erneut, bevor Sie diese Datei öffnen.
mail-attachment-policy-blocked = Ihre Administration hat diesen Anhang oder seinen Originaldownload blockiert.
mail-attachment-policy-warning = Ihre Administration empfiehlt Vorsicht bei diesem Anhang. Fahren Sie nur fort, wenn Sie der Quelle vertrauen.
mail-attachment-policy-acknowledge = Verstanden – fortfahren
mail-attachment-policy-no-preview = Anhangsvorschauen sind von Ihrer Administration deaktiviert. Originaldownloads sind möglicherweise weiterhin verfügbar.
mail-time-sent = Gesendet
mail-time-received = Empfangen
mail-time-unknown = Nicht angegeben
mail-time-comparison = Zeit in { $zone }
mail-time-privacy = Die Vergleichszeitzone ist Ihre Auswahl. Zeitstempel von Nachrichten geben keinen Aufschluss über den Standort von Personen.
mail-time-event-comparison = Terminzeit im Vergleich
mail-time-ambiguous = Diese Ortszeit tritt bei der Zeitumstellung zweimal auf. Beide möglichen Zeitpunkte werden angezeigt; prüfen Sie den vorgesehenen Offset des Termins, bevor Sie speichern.
mail-bulk-add-label = Label hinzufügen
mail-select-messages = Nachrichten auswählen
mail-bulk-remove-label = Label entfernen
mail-mark-spam = Als Spam markieren
mail-bulk-forward = Ausgewählte Nachrichten als Anhänge weiterleiten
mail-bulk-download = Ausgewählte Nachrichten als mbox herunterladen
mail-bulk-forward-subject = Weitergeleitete Nachrichten ({ $count })
mail-bulk-transfer-failed = Die ausgewählten Nachrichten konnten nicht vorbereitet werden. Wählen Sie bis zu 100 Nachrichten mit insgesamt höchstens 32 MiB und prüfen Sie die Exportberechtigungen Ihres Kontos.
mail-toast-labels-added = Label { $label } zu { $count } Nachrichten hinzugefügt
mail-toast-labels-removed = Label { $label } von { $count } Nachrichten entfernt
mail-action-help-reply = Dem Absender in einem neuen Verfassen-Tab antworten.
mail-action-help-reply-all = Dem Absender und den anderen Empfängern in einem neuen Verfassen-Tab antworten.
mail-action-help-forward = Diese Nachricht prüfen und an Empfänger Ihrer Wahl weiterleiten.
mail-action-help-pin = Diese Nachricht für schnellen Zugriff anheften oder die Anheftung aufheben.
mail-action-help-read = Ändern, ob diese Nachricht als gelesen markiert ist. Sie können die Änderung rückgängig machen.
mail-action-help-flag = Die Markierung zur Nachverfolgung setzen oder entfernen.
mail-action-help-archive = Diese Nachricht in den konfigurierten Archivordner verschieben.
mail-action-help-delete = Diese Nachricht in den Papierkorb verschieben. Sie können das Verschieben rückgängig machen.
mail-action-help-spam = Diese Nachricht als Junk markieren und in den konfigurierten Spam-Ordner verschieben.
mail-action-help-export = Die Exportseite öffnen, um diese Nachricht in einem Format Ihrer Wahl herunterzuladen.
mail-action-help-sweep = Prüfen Sie die übrigen Nachrichten dieses Absenders und wählen Sie, was aufgeräumt wird (alle löschen, die neueste behalten, ältere löschen oder den Absender blockieren), bevor etwas angewendet wird.
mail-empty-trash = Papierkorb leeren
mail-trash-help = Nachrichten im Papierkorb prüfen und endgültig löschen. Dies kann nicht rückgängig gemacht werden.
mail-trash-preparing = Eine Momentaufnahme der Nachrichten im Papierkorb wird vorbereitet …
mail-trash-prepare-failed = Die Papierkorb-Vorschau konnte nicht vorbereitet werden. Prüfen Sie Ihre Verbindung und öffnen Sie sie erneut. Es wurden keine Nachrichten gelöscht.
mail-trash-confirm = { $count } Nachrichten endgültig aus dem Papierkorb löschen? Dies kann nicht rückgängig gemacht werden. Nach dieser Vorschau eingehende Nachrichten sind ausgeschlossen; aus dem Papierkorb verschobene Nachrichten werden übersprungen.
mail-trash-limit = Dieser Vorgang umfasst bis zu { $count } Nachrichten. Weitere verbleiben im Papierkorb; prüfen Sie anschließend einen weiteren Vorgang, um sie zu entfernen.
mail-trash-permanent = Endgültig löschen
mail-trash-stop = Nach der aktuellen Anfrage anhalten
mail-trash-progress = { $deleted } gelöscht; { $skipped } Nachrichten übersprungen, die nicht mehr im Papierkorb sind; { $remaining } noch in dieser Vorschau.
mail-trash-stopped = Löschen angehalten. Bestätigt gelöscht: { $deleted }; übersprungen: { $skipped }; verbleibend: { $remaining }; Ergebnis unbekannt: { $uncertain }. Prüfen Sie den Papierkorb, bevor Sie einen weiteren Vorgang starten.
mail-links-title = Nachrichtenlinks
mail-links-review = Links prüfen ({ $count })
mail-links-help = Nachrichtenlinks werden erst geöffnet, nachdem Sie ihr Ziel hier geprüft haben. Es wird kein Ziel automatisch abgerufen.
mail-links-inert = Verwenden Sie „Links prüfen“ oberhalb der Nachricht, um dieses Ziel zu untersuchen und zu öffnen.
mail-links-limit = Die ersten 100 verschiedenen unterstützten Ziele werden aufgelistet. Weitere Links bleiben in der Nachricht inaktiv.
mail-links-destination = Zu öffnendes Ziel
mail-links-external = Dieses Ziel stammt vom Absender der Nachricht. Beim Öffnen verlassen Sie Mailwoman; prüfen Sie die Adresse, bevor Sie fortfahren.
mail-links-open = In neuem Tab öffnen
mail-links-compose = Neue Nachricht prüfen
mail-links-warning-http = Diese Adresse verwendet unverschlüsseltes HTTP.
mail-links-warning-address = Dieses Ziel verwendet eine IP-Adresse statt eines Domainnamens.
mail-links-warning-international = Diese Domain enthält einen internationalisierten Namen. Prüfen Sie die ASCII-Schreibweise sorgfältig.
mail-links-warning-mismatch = Die sichtbare Webadresse nennt einen anderen Host als das tatsächliche Ziel.
mail-links-warning-direction = Der Linktext enthält Zeichen zur Richtungsänderung, die seine Adresse verschleiern können.
mail-outbox-uncertain = Zustellstatus unbekannt
mail-outbox-uncertain-note = Der Versand wurde begonnen, die Zustellung konnte aber nicht bestätigt werden. Diese Nachricht wird nicht automatisch erneut gesendet. Prüfen Sie „Gesendet“ oder fragen Sie beim Empfänger nach, bevor Sie erneut senden.
mail-conversation-title = Unterhaltung anzeigen
mail-conversation-help = Verfügbare Nachrichten dieser Unterhaltung in diesem Konto über alle Ordner hinweg durchsuchen. Das Öffnen einer Nachricht ändert Ihre Ordnerauswahl nicht.
mail-conversation-count = { $loaded } von { $total } Nachrichten der Unterhaltung werden angezeigt.
mail-conversation-other-folder = Anderer Ordner
mail-conversation-loading = Unterhaltung wird geladen …
mail-conversation-missing = { $count } Nachricht(en) nicht mehr verfügbar.
mail-conversation-error = Die Unterhaltung konnte nicht geladen werden. Versuchen Sie es erneut.
mail-conversation-more = Weitere Nachrichten laden

# -- Machine translation (2026-11): added to match en ---------------------
mail-conversation-limit = Diese Ansicht ist auf { $count } Nachrichten begrenzt.
mail-compose-request-delivery = Zustellbenachrichtigungen anfordern
mail-compose-request-delivery-hint = Empfangende Mailserver bitten, Zustellung, Fehler oder Verzögerung zu melden. Dies fordert nicht an und belegt nicht, dass jemand die Nachricht gelesen hat. Zurückgesendete Berichte enthalten Kopfzeilen, nicht den vollständigen Text.
mail-compose-delivery-unavailable = Zustellbenachrichtigungen sind für dieses Konto nicht verfügbar oder von Ihrer Administration deaktiviert. Eine ausdrücklich angeforderte Benachrichtigung wird nicht stillschweigend entfernt.
mail-compose-account-changed = Dieser Entwurf gehört zu einer anderen Anmeldung. Melden Sie sich beim richtigen Konto an und öffnen Sie den Entwurf erneut.
mail-context-open-message = Nachricht öffnen
mail-context-open-folder = Ordner öffnen
mail-context-download = Nachricht herunterladen
mail-context-refresh = Ordner aktualisieren
mail-context-folder-settings = Ordnereinstellungen
mail-context-failed = Die Aktion konnte nicht abgeschlossen werden. Versuchen Sie es erneut.
mail-sharing-unavailable = Die Ordnerfreigabe ist nicht verfügbar oder Sie haben keine Berechtigung mehr, sie zu verwalten.
mail-trash-cancelling = Anhalten nach der aktuellen Anfrage. Bestätigt gelöscht: { $deleted }; übersprungen: { $skipped }; verbleibend: { $remaining }. Bereits akzeptierte Löschungen können nicht rückgängig gemacht werden.
mail-trash-already-running = Das Löschen des Papierkorbs läuft bereits. Verwenden Sie die Fortschrittsmeldung, um weitere Stapel zu stoppen.
mail-context-search-sender = Nach diesem Absender suchen
mail-context-search-subject = Nach demselben Betreff suchen
mail-drag-too-many = Ziehen Sie höchstens { $count } Nachrichten gleichzeitig. Wählen Sie vor dem Verschieben eine kleinere Gruppe aus.
mail-subtab-reorder-help = Ziehen Sie Tabs, um sie neu anzuordnen, oder drücken Sie Strg+Umschalt+Links bzw. Rechts auf dem aktiven Tab.
mail-compose-ribbon = Editor-Menüband
mail-compose-ribbon-message = Nachricht
mail-compose-labels-empty = Für dieses Konto sind keine Labels verfügbar.
mail-compose-ribbon-format = Text formatieren
mail-compose-ribbon-insert = Einfügen
mail-compose-font = Schriftart
mail-compose-font-size = Schriftgröße
mail-compose-font-inherit = Standard
mail-compose-undo = Rückgängig
mail-compose-redo = Wiederholen
mail-compose-undo-tip = Rückgängig ({ $shortcut })
mail-compose-redo-tip = Wiederholen ({ $shortcut })
mail-workspace-limit = Schließen Sie einen Tab, bevor Sie einen weiteren öffnen. Es können bis zu 32 Tabs geöffnet bleiben.
mail-compose-private-storage-unavailable = Die lokale Entwurfswiederherstellung ist für diese Sitzung nicht verfügbar. Lassen Sie diesen Editor geöffnet, bis Sie Ihre Nachricht senden oder kopieren.
mail-offline-storage-unavailable = Offline-Änderungen sind erst verfügbar, wenn diese Sitzung die Speicherberechtigung überprüft hat. Verbinden Sie sich erneut und melden Sie sich erneut an.
mail-draft-status-idle = Noch nicht im Konto gespeichert
mail-draft-status-pending = Nicht gespeicherte Änderungen
mail-draft-status-saving = Speichern in Entwürfen …
mail-draft-status-saved = In den Entwürfen des Kontos gespeichert
mail-draft-status-error = Der Entwurf wurde nicht gespeichert. Ihre lokale Wiederherstellungskopie bleibt verfügbar.
mail-draft-status-uncertain = Warte auf Serverbestätigung; der Speichervorgang wird automatisch sicher wiederholt.
mail-draft-status-conflict = Der Serverentwurf wird vor dem erneuten Speichern Ihrer Änderungen geprüft.
mail-draft-status-unsupported = Dieses Konto kann das Speichern in seinem Entwurfsordner derzeit nicht bestätigen.
mail-draft-protected = Verschlüsselte oder entschlüsselte zitierte Inhalte werden nicht als Klartext gespeichert. Ein früherer Kontoentwurf bleibt bestehen, bis Sie ihn ausdrücklich verwerfen.
mail-draft-save-now = In Entwürfen speichern
mail-draft-save-failed = Dieser Entwurf konnte nicht in Ihrem Konto gespeichert werden. Prüfen Sie den Editor, bevor Sie ihn schließen.
mail-draft-uncertain = Die Bestätigung fehlt. Mailwoman prüft den Status und versucht es erneut.
mail-draft-conflict = Ein anderes Gerät hat diesen Entwurf geändert. Ihre Änderungen haben dessen Kopie nicht überschrieben.
mail-draft-cleanup-pending = Der neue Entwurf wurde gespeichert, aber seine vorherige Kopie konnte nicht entfernt werden. Prüfen Sie die Entwürfe, bevor Sie erneut speichern.
mail-draft-account-list = Kontoentwürfe
mail-draft-loading = Kontoentwürfe werden geladen …
mail-draft-close-recovery = Schließen und nur lokale Wiederherstellung behalten
mail-draft-discard-account = Verwerfen
mail-draft-discard-pending = Das Entfernen des Entwurfs konnte nicht bestätigt werden. Sein Kontoeintrag bleibt bestehen; wiederholen Sie Verwerfen, nachdem Sie den Entwurfsordner geprüft haben.
mail-draft-limit = Dieses Konto hat bereits 100 gespeicherte Entwürfe. Verwerfen Sie einen nicht benötigten Kontoentwurf, bevor Sie einen neuen speichern.
mail-draft-quota-help = Es werden bis zu 100 Kontoentwürfe aufbewahrt. Verwerfen entfernt die bestätigte Kopie auf dem Server, bevor der Platz freigegeben wird.
mail-draft-discard-confirm = Entfernen des Entwurfs bestätigen
mail-draft-discard-confirm-detail = „{ $subject }“ endgültig aus den Kontoentwürfen entfernen? Wenn Sie stattdessen den Editor schließen, bleibt der Entwurf erhalten.
mail-draft-discard-confirm-detail-untitled = Diesen Entwurf endgültig aus den Kontoentwürfen entfernen? Wenn Sie stattdessen den Editor schließen, bleibt der Entwurf erhalten.
mail-draft-discard-title = Diesen Entwurf verwerfen?
mail-draft-keep-editing = Weiter bearbeiten
mail-draft-discard-action = Verwerfen
mail-draft-close-title = Nicht gespeicherte Änderungen verwerfen?
mail-draft-close-protected = Diese Nachricht enthält verschlüsselte oder entschlüsselte Inhalte und wird daher nicht als Entwurf gespeichert. Beim Schließen werden diese Änderungen verworfen. Ein früherer Kontoentwurf, falls vorhanden, bleibt in den Entwürfen.
mail-draft-close-unstored = In dieser Sitzung können keine Entwürfe gespeichert werden; beim Schließen wird diese Nachricht daher verworfen.
mail-workspace-view-mode = Ansichtsanordnung
mail-workspace-tabs-help = Eine aktive Ansicht anzeigen und die anderen Tabs geöffnet lassen.
mail-workspace-side-by-side-help = Zwei ausgewählte Ansichten nebeneinander anzeigen. Ziehen Sie einen Tab auf eine Ansicht, um sie zu ersetzen.
mail-workspace-stack-help = Zwei ausgewählte Ansichten übereinander anzeigen. Ziehen Sie einen Tab auf eine Ansicht, um sie zu ersetzen.
mail-workspace-masonry-side-by-side = Mauerwerk nebeneinander
mail-workspace-masonry-side-by-side-help = Alle geöffneten Ansichten in versetzten Spalten anordnen. Auf kleinen Bildschirmen wird der aktive Tab angezeigt.
mail-workspace-masonry-stack = Mauerwerk untereinander
mail-workspace-masonry-stack-help = Alle geöffneten Ansichten in versetzten Zeilen anordnen. Auf kleinen Bildschirmen wird der aktive Tab angezeigt.
mail-workspace-view-first = Erste Ansicht
mail-workspace-view-second = Zweite Ansicht
mail-workspace-view-empty = Ziehen Sie einen geöffneten Tab hierher, um diese Ansicht festzulegen.
mail-popup-blocked = Erlauben Sie Pop-up-Fenster für Mailwoman, um diesen Tab zu lösen. Ihr Tab bleibt hier.
mail-popup-unavailable = Das abgelöste Fenster konnte nicht geladen werden. Ihr Tab und nicht gespeicherte Änderungen bleiben im Hauptfenster. Versuchen Sie es nach dem Aktualisieren der App erneut.
mail-popup-reattach = Wieder im Hauptfenster anzeigen
mail-popup-action-reattached = Zum Abschluss dieser Aktion ins Hauptfenster zurückgekehrt.
mail-popup-detached = Dieser Tab ist in einem separaten Fenster geöffnet. Wenn Sie das Fenster schließen, kehrt er hierher zurück.
mail-compose-from-custom = Andere autorisierte Adresse …
mail-compose-from-alias = Absenderadresse für diese Nachricht
mail-compose-from-alias-help = Verwenden Sie einen Alias, mit dem Sie senden dürfen. Dies ändert nur diesen Entwurf; die Berechtigung wird vor dem Senden geprüft.
mail-compose-from-refused = Diese Adresse ist für das Senden von diesem Konto nicht autorisiert.
mail-compose-from-unavailable = Diese Absenderadresse konnte nicht vorbereitet werden. Ihre Nachricht wurde nicht gesendet.
mail-compose-from-invalid = Geben Sie eine gültige E-Mail-Adresse für den Absender ein.
mail-compose-from-toggle = Absender für diese Nachricht ein- oder ausblenden
mail-compose-ribbon-security = Sicherheit
mail-compose-ribbon-delivery = Zustellung
mail-compose-ribbon-recipients = Empfänger
mail-compose-ribbon-message-type = Nachrichtentyp
mail-compose-recall-help = Nachrichten abbrechen, die noch für Rückgängig oder zeitgesteuerte Zustellung zurückgehalten werden. Bereits zugestellte Nachrichten können nicht zurückgerufen werden.
mail-compose-recall-loading = Nachrichten in der Warteschlange werden geprüft …
mail-compose-recall-empty = Es sind keine Nachrichten in der Warteschlange zum Abbrechen verfügbar.
mail-compose-recall-failed = Der Status der Warteschlange konnte nicht bestätigt werden. Schließen Sie diesen Bereich und öffnen Sie ihn erneut, um ihn zu aktualisieren, bevor Sie eine weitere Aktion ausführen.
mail-compose-importance = Wichtigkeit
mail-compose-importance-high = Hoch
mail-compose-importance-normal = Normal
mail-compose-importance-low = Niedrig
mail-insert-account-title = Kontoelement einfügen
mail-insert-account-help = Einen Kalenderexport, eine Visitenkarte oder eine Originalnachricht aus diesem Konto anhängen.
mail-insert-account-close = Auswahl für Kontoelemente schließen
mail-insert-account-kind = Elementtyp
mail-insert-account-event = Kalendertermin (.ics)
mail-insert-account-calendar = Kalender (.ics)
mail-insert-account-contact = Kontakt-Visitenkarte (.vcf)
mail-insert-account-message = Originalnachricht (.eml)
mail-insert-account-search = Aufgelistete Elemente filtern
mail-insert-account-selection = Element auswählen
mail-insert-account-scope = Es werden nur Elemente des aktuellen Kontos aufgelistet. Originalnachrichten unterliegen der Exportrichtlinie des Servers.
mail-insert-account-limited = Es werden bis zu 100 Elemente angezeigt. Das Filtern durchsucht nur diese Liste.
mail-insert-account-unavailable = Keine unterstützten Kontoexporte verfügbar.
mail-insert-account-empty = Keine passenden Elemente.
mail-insert-account-attach = Ausgewähltes Element anhängen
mail-insert-account-loading = Kontoelement wird geladen …
mail-insert-account-error = Das Element konnte nicht angehängt werden. Prüfen Sie Ihren Zugriff und die Exportrichtlinie und versuchen Sie es erneut. Große Kalender erfordern möglicherweise Exporte einzelner Termine.
mail-compose-html-source = HTML-Quelltext
mail-editor-clear-format = Formatierung entfernen
mail-compose-format-html = HTML
mail-compose-html-visual = Visueller Editor
mail-compose-html-help = HTML direkt bearbeiten. Es wird nur unterstützte E-Mail-Formatierung gespeichert und gesendet; Skripte, externe Bilder und unsicheres Markup werden entfernt.
mail-compose-html-processing = Sicheres HTML wird vorbereitet …
mail-compose-html-failed = Das HTML konnte nicht vorbereitet werden. Bearbeiten Sie es oder versuchen Sie es erneut, bevor Sie speichern oder senden.
mail-compose-check-names = Namen prüfen
mail-compose-check-names-help = Exakte Namen aus Ihren geladenen Kontakten auflösen und das Adressformat prüfen. Die Zustellung an das Postfach wird dadurch nicht überprüft.
mail-compose-names-unresolved = Wählen Sie für diese nicht aufgelösten oder mehrdeutigen Namen eine vollständige E-Mail-Adresse: { $names }
mail-compose-names-checked = Empfängerformat geprüft; { $count } Kontaktname(n) aufgelöst. Die Zustellung an das Postfach wurde nicht überprüft.
mail-compose-ribbon-table = Tabelle
mail-compose-group-clipboard = Zwischenablage
mail-compose-group-paragraph = Absatz
mail-compose-group-editing = Bearbeiten
mail-compose-group-view = Ansicht
mail-compose-dark-background = Dunkler Hintergrund
mail-compose-dark-background-help = Die Nachricht während des Schreibens auf dunklem Hintergrund anzeigen. Nur Ihre Anzeige ändert sich: Die Nachricht wird ohne Hintergrundfarbe gesendet.
mail-compose-group-assist = Schreibassistent
mail-editor-counts = Editor-Statistik
mail-editor-words = { $count ->
    [one] { $count } Wort
   *[other] { $count } Wörter
}
mail-editor-paragraphs = { $count ->
    [one] { $count } Absatz
   *[other] { $count } Absätze
}
mail-editor-characters = { $count ->
    [one] { $count } Zeichen
   *[other] { $count } Zeichen
}
mail-editor-selection-required = Wählen Sie geeigneten Text oder Tabellenzellen aus, bevor Sie diese Aktion verwenden.
mail-editor-clipboard-unavailable = Der Zugriff auf die Zwischenablage war nicht möglich. Verwenden Sie die Tastenkürzel Ihres Browsers zum Kopieren, Ausschneiden oder Einfügen.
mail-editor-selection-changed = Die Auswahl hat sich geändert. Wählen Sie den gewünschten Text aus und versuchen Sie es erneut.
mail-editor-clipboard = Zwischenablage und Formatierung
mail-editor-copy = Kopieren
mail-editor-cut = Ausschneiden

# -- Machine translation (2026-11): added to match en ---------------------
mail-privacy-images-failed = { $loaded }/{ $total } Bilder angezeigt · { $failed } fehlgeschlagen
mail-privacy-images-loaded = { $loaded }/{ $total } Bilder angezeigt
mail-privacy-images-loading-failed = { $loaded }/{ $total } Bilder angezeigt · { $pending } werden geladen · { $failed } fehlgeschlagen
mail-reader-folder-title = Ordner: { $folder }
mail-reader-move-to = Verschieben nach …
mail-action-help-move = Diese Nachricht in einen anderen Ordner verschieben.
folder-ops-new-subfolder = Neuer Unterordner
folder-ops-mark-read = Alle als gelesen markieren
folder-ops-this-folder = Dieser Ordner
folder-ops-with-subfolders = Unterordner einbeziehen
folder-ops-no-unread = Keine ungelesenen Nachrichten.
folder-ops-read-unavailable = Sie können Nachrichten in diesem Ordner nicht ändern.
folder-ops-more = Mehr
folder-ops-system-folder = Ein Systemordner kann so nicht geändert werden.
folder-ops-sort-subfolders = Unterordner sortieren nach
folder-ops-sort-folders = Ordner sortieren nach
folder-ops-sort-name = Name
folder-ops-sort-unread = Anzahl ungelesener
folder-ops-sort-total = Gesamtanzahl
folder-ops-sort-date = Letzte Aktivität
folder-ops-sort-custom = Eigene Reihenfolge
folder-ops-sort-asc = Aufsteigend
folder-ops-sort-desc = Absteigend
folder-ops-delete-with-subfolders = Ordner und Unterordner löschen
folder-ops-delete-unavailable = Dieser Ordner kann nicht gelöscht werden.
folder-ops-delete-tree-body = Dadurch werden { $folders } Ordner und die darin enthaltenen { $count } Nachrichten endgültig gelöscht. Dies kann nicht rückgängig gemacht werden.
folder-ops-copy-all-menu = Alle Elemente kopieren nach …
folder-ops-move-all-menu = Alle Elemente verschieben nach …
folder-ops-move-folder-menu = Ordner verschieben nach …
folder-ops-move-up = Nach oben
folder-ops-move-down = Nach unten
folder-ops-move-unavailable = Sie können diesen Ordner oder seine Elemente nicht verschieben.
folder-ops-move-duplicate = Im Zielordner existiert bereits ein Ordner mit diesem Namen.
folder-ops-move-folder-title = { $name } verschieben
folder-ops-move-folder-body = Der Ordner wird mit seinen Unterordnern und Nachrichten verschoben. Wählen Sie den Ordner, in dem er liegen soll, oder die oberste Ebene.
folder-ops-move-here = Hierher verschieben
folder-ops-moved-folder = { $name } verschoben.
folder-ops-choose-folder = Wählen Sie einen Zielordner.
folder-ops-destination = Zielordner
folder-ops-include-subfolders = Nachrichten aus { $count } Unterordnern einbeziehen
folder-ops-copy-all-title = Alle Elemente von { $name } kopieren
folder-ops-move-all-title = Alle Elemente von { $name } verschieben
folder-ops-copy-all-body = Fügt { $count } Nachrichten zum Zielordner hinzu. Sie bleiben an ihrem Ort.
folder-ops-move-all-body = Verschiebt { $count } Nachrichten in den Zielordner. Sie können dies anschließend rückgängig machen.
folder-ops-copy-all = Elemente kopieren
folder-ops-move-all = Elemente verschieben
folder-ops-undo = Rückgängig
folder-ops-stop = Anhalten
folder-ops-marking = { $name } wird als gelesen markiert …
folder-ops-marking-progress = { $name } wird als gelesen markiert: { $done } von { $total }
folder-ops-marked = { $count } Nachrichten in { $name } als gelesen markiert.
folder-ops-copying = { $name } wird kopiert …
folder-ops-copying-progress = { $name } wird kopiert: { $done } von { $total }
folder-ops-copied = { $count } Nachrichten aus { $name } kopiert.
folder-ops-moving = { $name } wird verschoben …
folder-ops-moving-progress = { $name } wird verschoben: { $done } von { $total }
folder-ops-moved = { $count } Nachrichten aus { $name } verschoben.
folder-ops-stopped = { $name } nach { $count } von { $total } Nachrichten angehalten.
folder-ops-partial = { $count } von { $total } Nachrichten in { $name } wurden verarbeitet; { $refused } wurden abgelehnt.
folder-ops-failed = { $name } konnte nicht abgeschlossen werden. Aktualisieren Sie und versuchen Sie es erneut.
folder-ops-error-forbidden = Ihnen fehlen die Rechte für diese Änderung.
folder-ops-error-exists = Dort existiert bereits ein Ordner mit diesem Namen.
folder-ops-error-mailboxHasEmail = Der Ordner enthält noch Nachrichten.
folder-ops-error-notFound = Der Ordner existiert nicht mehr.
folder-ops-error-failed = Die Änderung konnte nicht durchgeführt werden. Aktualisieren Sie und versuchen Sie es erneut.
folder-ops-expand = Unterordner von { $name } anzeigen
folder-ops-collapse = Unterordner von { $name } ausblenden
mail-context-reply = Antworten
mail-context-reply-all = Allen antworten
mail-context-forward = Weiterleiten
mail-context-quick-print = Schnelldruck
mail-context-copy = Kopieren
mail-context-copy-to-folder = Nachricht in Ordner kopieren …
mail-context-copy-sender = Absenderadresse kopieren
mail-context-copy-subject = Betreff kopieren
mail-context-copy-link = Nachrichtenlink kopieren
mail-context-copied = Kopiert.
mail-context-copy-failed = Kopieren in die Zwischenablage nicht möglich.
mail-context-print-failed = Die Nachricht konnte nicht gedruckt werden.
mail-reply-images-title = Bilder der ursprünglichen Nachricht
mail-reply-images-ask = Bilder der ursprünglichen Nachricht in diese Antwort aufnehmen?
mail-reply-images-include = Bilder aufnehmen
mail-reply-images-not-now = Jetzt nicht
mail-reply-images-trust = { $domain } immer vertrauen
mail-reply-images-loading = Bilder werden hinzugefügt …
mail-reply-images-cancelled = Laden abgebrochen. Es wurden keine Bilder hinzugefügt.
mail-reply-images-failed = Die Bilder konnten nicht hinzugefügt werden.
mail-reply-images-retry = Erneut laden
mail-image-cancel = Abbrechen
mail-compose-from-why-match = Gesendet wird von { $identity }, weil die Nachricht an { $address } gesendet wurde.
mail-compose-from-why-match-plus = Gesendet wird von { $identity }, weil die Nachricht an { $address } gesendet wurde, eine Plus-Adresse davon.
mail-compose-from-why-ambiguous = Mehrere Identitäten passen zu { $address }. Gesendet wird von { $identity }; wählen Sie eine andere:
mail-compose-from-why-default = Gesendet wird von Ihrer Standardidentität { $identity }, da keine zu den ursprünglichen Empfängern passt.
mail-compose-from-why-forced-default = Gesendet wird von Ihrer Standardidentität { $identity }, wie in Ihren Einstellungen festgelegt.
mail-compose-from-why-keep = Gesendet wird von { $identity }.
mail-compose-from-change = Ändern
reader-attachments-reason-encrypted = Diese Nachricht ist verschlüsselt. Ihre Anhänge erscheinen, nachdem Sie sie entsperrt haben.
reader-attachments-reason-list-missing = Die Anhangsliste dieser Nachricht konnte nicht geladen werden, daher ist die Anhangsleiste ausgeblendet.
reader-attachments-reason-inline-only = Die Anhänge dieser Nachricht ({ $count }) sind Inline-Bilder, die in der Nachricht selbst angezeigt werden.
reader-attachments-reason-unavailable-parts = { $count ->
    [one] Ein Anhang dieser Nachricht hat keinen herunterladbaren Inhalt, daher ist die Anhangsleiste ausgeblendet.
   *[other] { $count } Anhänge dieser Nachricht haben keinen herunterladbaren Inhalt, daher ist die Anhangsleiste ausgeblendet.
  }
reader-attachments-reason-policy-blocked = Ihre Anhangsrichtlinie blockiert das Herunterladen { $count ->
    [one] dieses Anhangs.
   *[other] dieser Anhänge.
  }
reader-attachments-reason-policy-unavailable = Die Anhangsrichtlinie konnte nicht geprüft werden, daher können Anhänge noch nicht geöffnet werden.
mail-drafts-popup-count = { $count ->
    [one] 1 Entwurf
   *[other] { $count } Entwürfe
  }
mail-drafts-popup-search = Nach Betreff oder Empfänger suchen
mail-drafts-popup-tab-local = Lokale Entwürfe
mail-drafts-popup-local-hint = Lokale Entwürfe werden nur in diesem Browser aufbewahrt.
mail-drafts-popup-badge-account = Konto
mail-drafts-popup-badge-local = Lokal
mail-drafts-popup-current = Jetzt geöffnet
mail-drafts-popup-select = Auswählen
mail-drafts-popup-select-all = Alle auswählen
mail-drafts-popup-clear = Leeren
mail-drafts-popup-done = Fertig
mail-drafts-popup-selected = { $count } ausgewählt
mail-drafts-popup-select-row = { $subject } auswählen
mail-drafts-popup-open = Öffnen
mail-drafts-popup-discard = Verwerfen
mail-drafts-popup-discard-selected = Ausgewählte verwerfen
mail-drafts-popup-more = Weitere Aktionen für { $subject }
mail-drafts-popup-retry = Erneut versuchen
mail-drafts-popup-load-failed = Die Kontoentwürfe konnten nicht geladen werden.
mail-drafts-popup-empty-account = Keine Kontoentwürfe
mail-drafts-popup-no-match = Keine Entwürfe passen zu „{ $query }“
mail-drafts-popup-discarding = Wird verworfen …
mail-drafts-popup-row-failed = Konnte nicht verworfen werden. Die Kontokopie bleibt bestehen.
mail-drafts-popup-confirm-title = { $count ->
    [one] Diesen Entwurf verwerfen?
   *[other] { $count } Entwürfe verwerfen?
  }
mail-drafts-popup-confirm-account = Kontoentwürfe werden zuerst aus dem Entwurfsordner Ihres Kontos entfernt; ihr Platz wird erst freigegeben, wenn dieses Entfernen bestätigt ist.
mail-drafts-popup-confirm-local = Lokale Entwürfe werden aus diesem Browser entfernt.
mail-drafts-popup-announce-done = { $count ->
    [one] 1 Entwurf verworfen
   *[other] { $count } Entwürfe verworfen
  }
mail-drafts-popup-announce-failed = { $done } verworfen, { $failed } konnten nicht verworfen werden
mail-check-title = Vor dem Senden prüfen
mail-check-intro = Diese Punkte sollten Sie noch einmal ansehen:
mail-check-invalid = Einige Empfängeradressen sehen ungültig aus: { $list }
mail-check-subject = Der Betreff ist leer.
mail-check-attachment = Die Nachricht erwähnt einen Anhang, es ist aber nichts angehängt.

# -- Machine translation (2026-11): added to match en ---------------------
mail-editor-paste = Einfügen
mail-editor-copy-format = Formatierung kopieren
mail-editor-apply-format = Formatierung anwenden
mail-editor-style = Absatzformat
mail-editor-text-color = Schriftfarbe
mail-editor-clear-color = Standardfarbe
mail-editor-highlight = Hervorhebung
mail-editor-clear-highlight = Hervorhebung entfernen
mail-editor-paragraph = Absatzoptionen
mail-editor-alignment = Ausrichtung
mail-editor-line-height = Zeilenhöhe
mail-editor-space-before = Abstand davor
mail-editor-space-after = Abstand danach
mail-editor-indent = Einzug
mail-editor-shading = Absatzschattierung
mail-editor-clear-shading = Schattierung entfernen
mail-editor-case = Groß-/Kleinschreibung ändern
mail-editor-sort = Ausgewählte Absätze sortieren
mail-editor-sort-alpha = Alphabetisch
mail-editor-sort-numeric = Numerisch
mail-editor-table-rows = Tabellenzeilen
mail-editor-table-columns = Tabellenspalten
mail-editor-table-insert = Tabelle einfügen
mail-editor-table-limits = Bis zu 20 Zeilen, 10 Spalten und 200 Zellen pro Tabelle; höchstens 10 Tabellen. Verschachtelte Tabellen werden nicht unterstützt.
mail-editor-table-row-before = Zeile darüber
mail-editor-table-row-after = Zeile darunter
mail-editor-table-row-delete = Zeile löschen
mail-editor-table-column-before = Spalte davor
mail-editor-table-column-after = Spalte danach
mail-editor-table-column-delete = Spalte löschen
mail-editor-table-merge = Zellen verbinden
mail-editor-table-split = Zelle teilen
mail-editor-table-header = Kopfzeile umschalten
mail-editor-table-delete = Tabelle löschen
mail-editor-table-shading = Zellschattierung
mail-editor-find-replace = Suchen und Ersetzen
mail-editor-find = Text suchen
mail-editor-replacement = Ersetzen durch
mail-editor-match-case = Groß-/Kleinschreibung beachten
mail-editor-previous = Vorheriger Treffer
mail-editor-next = Nächster Treffer
mail-editor-replace = Ausgewählten Treffer ersetzen
mail-editor-replace-all = Alle Treffer ersetzen
mail-editor-matches = { $count } Treffer (bis zu 1.000)
mail-editor-select-all = Alles auswählen
mail-editor-clear-selection = Auswahl aufheben
mail-editor-history = Verlauf zum Rückgängigmachen
mail-editor-undo-groups = Letzte { $count } Änderungsgruppen rückgängig machen
mail-editor-zoom = Editor-Zoom
mail-editor-markers = Absatzmarken
mail-editor-style-normal = Normal
mail-editor-style-no-spacing = Kein Abstand
mail-editor-style-title = Titel
mail-editor-style-subtitle = Untertitel
mail-editor-style-heading1 = Überschrift 1
mail-editor-style-heading2 = Überschrift 2
mail-editor-style-heading3 = Überschrift 3
mail-editor-style-heading4 = Überschrift 4
mail-editor-style-heading5 = Überschrift 5
mail-editor-style-heading6 = Überschrift 6
mail-editor-align-left = Links
mail-editor-align-center = Zentriert
mail-editor-align-right = Rechts
mail-editor-align-justify = Blocksatz
mail-editor-case-lower = kleinbuchstaben
mail-editor-case-upper = GROSSBUCHSTABEN
mail-editor-case-title = Jedes Wort Groß
mail-editor-case-sentence = Satzanfang groß
mail-editor-action-history = Verlauf: { $action }
mail-editor-history-empty = Keine Aktionen verfügbar
mail-editor-redo-groups = { $count } Änderungen wiederholen
mail-compose-identities-failed = Die Absenderidentitäten konnten nicht geladen werden. Schließen Sie diesen Entwurf und öffnen Sie ihn erneut, um es noch einmal zu versuchen.
mail-folders-loading = Ordner werden geladen …
mail-initial-sync-error = Ihre Nachrichten konnten noch nicht synchronisiert werden.
mail-initial-sync-error-help = Die Verbindung zu Ihrem Mailserver wurde unterbrochen. Versuchen Sie es erneut oder bitten Sie Ihre Administration, die Verbindungsprotokolle zu prüfen, falls das Problem weiterbesteht.
mail-links-trusted = Vertrauenswürdige Domain: wird ohne Prüfung geöffnet
mail-links-trust-domain = { $domain } vertrauen
mail-links-trust-failed = Die vertrauenswürdige Domain konnte nicht gespeichert werden. Versuchen Sie es erneut.
mail-focus-always-focused = Immer in „Fokussiert“ verschieben
mail-focus-always-other = Immer in „Andere“ verschieben
mail-focus-moved-focused = Nachrichten von { $sender } landen jetzt in „Fokussiert“.
mail-focus-moved-other = Nachrichten von { $sender } landen jetzt in „Andere“.
mail-focus-save-failed = Die Auswahl für den Posteingang „Fokussiert“ konnte für diesen Absender nicht gespeichert werden. Versuchen Sie es erneut.
mail-context-search-domain = Nachrichten dieser Domain suchen
mail-loading-mailbox = { $name } wird geladen …
mail-user-folders = Benutzerordner
mail-context-hide-folder = In der Seitenleiste ausblenden
mail-folder-fallback = Ordner
mail-toast-moving = { $count ->
    [one] Eine Nachricht wird nach { $folder } verschoben …
   *[other] { $count } Nachrichten werden nach { $folder } verschoben …
    }
mail-toast-move-queueing = { $count ->
    [one] Eine Nachricht wird zum Verschieben nach { $folder } eingereiht …
   *[other] { $count } Nachrichten werden zum Verschieben nach { $folder } eingereiht …
    }
mail-toast-move-queued = { $count ->
    [one] Eine Nachricht zum Verschieben nach { $folder } eingereiht
   *[other] { $count } Nachrichten zum Verschieben nach { $folder } eingereiht
    }
mail-toast-move-partial = { $count } von { $total } Nachrichten nach { $folder } verschoben; { $failed } konnten nicht verschoben werden
mail-send-copy-folder-unavailable = Der ausgewählte Ordner für die Kopie gesendeter Nachrichten ist nicht verfügbar. Wählen Sie vor dem Senden einen anderen Ordner.
mail-send-copy-failed = Die Nachricht wurde angenommen, aber ihre gesendete Kopie konnte nicht abgelegt werden. Senden Sie sie nicht erneut.
mail-compose-attach-public-key = Meinen öffentlichen Schlüssel oder mein Zertifikat anhängen
mail-compose-include-hashes = SHA-256-Hashes der angehängten Dateien einschließen
mail-compose-hashes-pending = Anhangs-Hashes werden berechnet. Senden Sie, wenn sie bereit sind.
mail-compose-hashes-failed = Die Bytes der Anhänge konnten nicht überprüft werden. Schalten Sie die Hashes aus oder aktivieren Sie sie erneut, um es noch einmal zu versuchen.
mail-compose-crypto-pending = Die Verschlüsselung wird aktualisiert. Bitte warten Sie vor dem Senden.
mail-compose-public-key-unavailable = Kein aktueller öffentlicher Schlüssel und kein Zertifikat passt zur Absenderadresse.
mail-compose-sent-copy = Gesendete Nachricht speichern in
mail-compose-sent-copy-default = Kontostandard
folder-create = Ordner erstellen
folder-name = Ordnername
folder-parent = Übergeordneter Ordner
folder-top-level = Oberste Ebene
folder-created = Ordner erstellt.
folder-create-unavailable = Das Erstellen von Ordnern ist für dieses Konto oder diesen übergeordneten Ordner nicht verfügbar.
folder-create-invalid = Wählen Sie einen gültigen, eindeutigen Ordnernamen ohne Hierarchietrennzeichen oder Steuerzeichen.
folder-create-failed = Der Ordner konnte nicht erstellt werden. Aktualisieren Sie und versuchen Sie es erneut.
folder-cleanup = Ordner bereinigen …
folder-cleanup-title = { $name } bereinigen
folder-cleanup-help = Nachrichten finden, die älter als das gewählte Alter sind. Prüfen Sie die Anzahl, bevor Sie löschen. Unterordner sind ausgeschlossen.
folder-cleanup-age = Älter als
folder-age-days = Tage
folder-age-weeks = Wochen
folder-age-months = Monate
folder-age-years = Jahre
folder-cleanup-preview = Bereinigung in der Vorschau anzeigen
folder-cleanup-confirm = Passende Nachrichten löschen
folder-cleanup-permanent = { $count } passende Nachrichten endgültig löschen. Dies kann nicht rückgängig gemacht werden.
folder-cleanup-trash = { $count } passende Nachrichten in den Papierkorb verschieben.
folder-cleanup-before = Empfangen vor dem { $date }
folder-cleanup-done = { $count } Nachrichten bereinigt.
mail-from = Absender
mail-subject = Betreff
mail-date = Datum
mail-cancel = Abbrechen
mail-bulk-selected = { $count } Unterhaltungen ausgewählt
mail-bulk-select-folder = Alle in { $folder } auswählen
mail-list-order = Nachrichtenreihenfolge

# -- Machine translation (2026-11): added to match en ---------------------
mail-list-order-newest = Neueste zuerst
mail-list-order-oldest = Älteste zuerst
mail-list-order-sender = Absender
mail-list-order-subject = Betreff
mail-list-order-error = Die Nachrichtenreihenfolge konnte nicht gespeichert werden.
mail-bulk-selection-load-failed = Der gesamte Ordner konnte nicht ausgewählt werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.
mail-privacy-bar = Nachrichten-Datenschutz
mail-privacy-trackers-allow = Tracker für diese Nachricht zulassen
mail-privacy-trackers-block = Tracker wieder blockieren
mail-privacy-images-loading = { $loaded }/{ $total } Bilder angezeigt · { $pending } werden geladen
mail-check-external = Empfänger außerhalb vertrauenswürdiger Domains: { $list }
mail-check-send-anyway = Trotzdem senden
mail-check-review = Prüfen
mail-check-remember = Für diese nicht mehr nachfragen
mail-check-denied-invalid = Das Senden ist durch Ihre Einstellungen blockiert. Korrigieren Sie die ungültigen Empfängeradressen: { $list }
mail-check-denied-subject = Das Senden ist durch Ihre Einstellungen blockiert. Fügen Sie einen Betreff hinzu.
mail-check-denied-attachment = Das Senden ist durch Ihre Einstellungen blockiert. Hängen Sie die erwähnte Datei an oder formulieren Sie die Nachricht um.
mail-check-denied-external = Das Senden ist durch Ihre Einstellungen blockiert. Außerhalb vertrauenswürdiger Domains: { $list }
mail-alerts-label = Probleme mit der Nachricht
mail-alert-invalid = Ungültige Adresse: { $address }
mail-alert-subject = Kein Betreff
mail-recipient-chip-remove = { $address } entfernen
mail-recipient-chips = Empfänger in { $field }
mail-recipient-invalid-title = Keine gültige E-Mail-Adresse
mail-recipient-chip-name = { $name }, { $address }. Eingabetaste für Kontaktdetails, Rücktaste oder F2 zum Bearbeiten, Entf zum Entfernen
mail-recipient-chip-name-invalid = { $address }, keine gültige Adresse. Eingabetaste zum Bearbeiten, Entf zum Entfernen
mail-recipient-added = { $name } hinzugefügt
mail-recipient-removed = { $name } entfernt
mail-recipient-removed-many = { $count ->
    [one] { $count } Empfänger entfernt
   *[other] { $count } Empfänger entfernt
}
mail-recipient-editing = { $name } wird bearbeitet
mail-recipient-all-selected = { $count ->
    [one] { $count } Empfänger ausgewählt
   *[other] { $count } Empfänger ausgewählt
}
mail-external-line = { $count } außerhalb vertrauenswürdiger Domains: { $domains }
mail-external-dismiss = Schließen
mail-status-label = Status des Editors
mail-status-more = { $count } weitere Hinweise
mail-status-more-label = Weitere Hinweise
mail-status-no-recipients = Keine Empfänger
mail-status-no-attachment = Kein Anhang
mail-status-external = Extern: { $count }
mail-status-external-reviewed = Externe Empfänger geprüft
mail-status-external-review = Als geprüft markieren
mail-status-from-match = Von { $identity }
mail-status-from-match-plus = Von { $identity }
mail-status-from-ambiguous = Von { $identity } (mehrere passen)
mail-status-from-default = Von Standardidentität
mail-status-from-forced-default = Von Standardidentität
mail-status-from-keep = Von { $identity }
mail-status-held = { $count } in der Warteschlange
mail-status-storage = Keine lokale Wiederherstellung
mail-status-protected = Nicht als Klartext gespeichert
mail-status-saving = Speichern …
mail-status-saved = Gespeichert { $time }
mail-status-saved-full = In den Entwürfen des Kontos gespeichert · { $time }
mail-status-not-saved = Entwurf nicht gespeichert
mail-status-retry = Erneut versuchen
mail-status-conflict = Auf anderem Gerät geändert
mail-status-uncertain = Speichern nicht bestätigt
mail-status-close-recovery = Schließen, Wiederherstellung behalten
mail-status-unsupported = Entwurfsspeicherung unbestätigt
mail-compose-header = Nachrichtenkopf
mail-header-label = Nachrichtenkopf
mail-header-collapse = Nachrichtenkopf einklappen
mail-header-expand = Nachrichtenkopf ausklappen: { $summary }
mail-header-from-chip = Von { $address }. Absender ändern
mail-compose-group-timing = Sendezeitpunkt
mail-compose-group-priority = Priorität
mail-compose-group-receipts = Bestätigungen und Tracking
mail-compose-group-keys-files = Schlüssel und Dateien
mail-compose-group-sent-copy = Gesendete Kopie
mail-editor-style-quote = Zitat
mail-editor-style-code = Code
mail-compose-ribbon-table-layout = Tabellenlayout
mail-compose-ribbon-picture = Bild
mail-editor-table-group-rows = Zeilen
mail-editor-table-group-columns = Spalten
mail-editor-table-group-cells = Zellen
mail-editor-table-row-height = Zeilenhöhe
mail-editor-table-column-width = Spaltenbreite
mail-editor-table-size-auto = Automatisch
mail-editor-table-padding = Zellabstand
mail-editor-table-padding-compact = Kompakt
mail-editor-table-padding-normal = Normal
mail-editor-table-padding-roomy = Großzügig
mail-editor-table-align-left = Zelle linksbündig
mail-editor-table-align-center = Zelle zentrieren
mail-editor-table-align-right = Zelle rechtsbündig
mail-picture-group-size = Größe
mail-picture-group-arrange = Anordnen
mail-picture-group-text = Text
mail-picture-group-style = Stil
mail-picture-group-edit = Bearbeiten
mail-picture-width = Breite
mail-picture-height = Höhe
mail-picture-lock = Proportionen beibehalten
mail-picture-reset-size = Originalgröße
mail-picture-align-inline = In Zeile mit Text
mail-picture-align-left = Linksbündig
mail-picture-align-center = Zentriert
mail-picture-align-right = Rechtsbündig
mail-picture-alt = Alternativtext
mail-picture-title = Titel
mail-picture-border = Rahmen
mail-picture-radius = Ecken
mail-picture-none = Keine
mail-picture-round = Rund
mail-picture-rotate-ccw = Nach links drehen
mail-picture-rotate-cw = Nach rechts drehen
mail-picture-flip-h = Horizontal spiegeln
mail-picture-flip-v = Vertikal spiegeln
mail-picture-crop = Zuschneiden
mail-picture-crop-left = Links (%)
mail-picture-crop-top = Oben (%)
mail-picture-crop-right = Rechts (%)
mail-picture-crop-bottom = Unten (%)
mail-picture-crop-apply = Zuschneiden
mail-picture-replace = Ersetzen
mail-picture-remove = Entfernen
mail-picture-failed-no-image = Wählen Sie zuerst ein Bild aus.
mail-picture-failed-no-source = Dieses Bild hat keine lokale Kopie zum Bearbeiten. Ersetzen Sie es stattdessen.
mail-picture-failed-failed = Das Bild konnte nicht geändert werden.
mail-context-download-attachments = Anhänge herunterladen
mail-context-download-named = { $name } herunterladen
mail-context-download-all = Alle als ZIP herunterladen
mail-context-loading-attachments = Anhänge werden geladen …
mail-context-attachments-failed = Die Anhänge konnten nicht geladen werden.
mail-context-searching = Nachricht wird gesucht …
mail-context-go-reply = Zur Antwort
mail-context-go-forward = Zur Weiterleitung
mail-context-reply-not-found = Antwort nicht gefunden
mail-context-forward-not-found = Weiterleitung nicht gefunden
mail-no-recipients = (keine Empfänger)
mail-attachment-downloaded = { $name } heruntergeladen
mail-attachment-download-failed = Der Download ist fehlgeschlagen.
mail-attachments-zip-done = { $count } Anhänge als ZIP heruntergeladen.
mail-attachments-zip-capped = Das ZIP enthält die ersten { $count } Anhänge; das Limit liegt bei { $max } Dateien oder { $size }.
mail-focus-not-found = Nachricht in { $folder } nicht gefunden
mail-focus-go-to = Zu { $folder }
mail-nav-views-queues = Ansichten und Warteschlangen
mail-badge-unread = { $unread ->
    [one] { $unread } ungelesene Nachricht
   *[other] { $unread } ungelesene Nachrichten
  }
mail-badge-total = { $total ->
    [one] { $total } Nachricht in diesem Ordner
   *[other] { $total } Nachrichten in diesem Ordner
  }
mail-badge-both = { $unread ->
    [one] { $unread } ungelesene Nachricht
   *[other] { $unread } ungelesene Nachrichten
  } von { $total ->
    [one] { $total } in diesem Ordner
   *[other] { $total } in diesem Ordner
  }
mail-badge-drafts = { $total ->
    [one] Entwürfe: { $total } Nachricht
   *[other] Entwürfe: { $total } Nachrichten
  }
mail-badge-compact-hint = Andere Ordner als der Posteingang verwenden ein kleineres Zeichen. Ändern Sie dies unter Einstellungen, Ordner und Seitenleiste.
mail-badge-outbox = { $count ->
    [one] Postausgang: { $count } Nachricht wartet auf das Senden
   *[other] Postausgang: { $count } Nachrichten warten auf das Senden
  }

# -- Machine translation (2026-11): added to match en ---------------------
mail-color-menu = Nachrichtenfarben
mail-color-button = Nachrichtenfarben: { $mode }
mail-color-use-default = Meine Standardeinstellung verwenden ({ $mode })
mail-color-make-default = Als meine Standardeinstellung festlegen
mail-color-locked = Von Ihrer Administration gesperrt
mail-color-confirm-title = Ihre Standardfarben für Nachrichten ändern?
mail-color-confirm-body = Jede Nachricht verwendet „{ $mode }“, solange Sie es nicht für eine einzelne Nachricht ändern.
mail-color-confirm = Als Standard festlegen
mail-color-default-failed = Ihre Standardfarben für Nachrichten konnten nicht gespeichert werden.

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
mail-attachments-none = Die ausgewählten Nachrichten enthalten keine Anhänge zum Herunterladen.

mail-attachments-zip-all-blocked = Es wurde nichts heruntergeladen: Die Anhangsrichtlinie blockiert alle { $skipped } Dateien.

mail-attachments-zip-gathering = Sammeln der Anhänge von { $count } Nachrichten…

mail-attachments-zip-skipped = { $skipped ->
        [one] { $skipped } durch die Anhangsrichtlinie blockierte Datei wurde weggelassen.
       *[other] { $skipped } Dateien, die durch die Anhangsrichtlinie blockiert wurden, wurden ausgelassen.
    }

mail-attachments-zip-unreadable = Die Anhänge von { $count } Nachrichten konnten nicht gelesen werden und wurden weggelassen.

mail-bulk-download-attachments = Anhänge als ZIP herunterladen

mail-compose-from-via = Es stimmte mit dem Header { $header } überein.

mail-compose-from-why-match-domain = Senden von { $identity }, da die Nachricht an { $address } zugestellt wurde, eine Adresse in derselben Domäne.

mail-compose-from-why-match-pattern = Senden von { $identity }, da die Nachricht an { $address } gesendet wurde, was dem Adressmuster dieser Identität entspricht.


mail-compose-ribbon-pin = Multifunktionsleiste immer anzeigen (Strg+F1)

mail-context-download-selected-attachments = { $count ->
        [one] Laden Sie Anhänge der ausgewählten Nachricht als ZIP herunter
       *[other] Laden Sie Anhänge von { $count } ausgewählten Nachrichten als ZIP herunter
    }

mail-context-download-thread-attachments = Laden Sie alle { $count } Anhänge des Gesprächs als ZIP herunter

mail-context-open-new-tab = In einem neuen Tab öffnen

mail-delete-sender-confirm = Verschieben Sie { $count } Nachrichten in den Papierkorb

mail-delete-sender-detail = { $count } Nachrichten von { $sender } in den Papierkorb verschieben? Nachrichten, die sich bereits im Papierkorb befinden, werden ausgeschlossen. Sie können diese Aktion rückgängig machen.

mail-delete-sender-empty = Außerhalb des Papierkorbs gibt es keine Nachrichten von diesem Absender.

mail-delete-sender-failed = Es konnten nicht jede übereinstimmende Nachricht und ihre Berechtigungen überprüft werden. Nichts wurde bewegt; versuchen Sie es erneut.

mail-delete-sender-help = Suchen Sie die Nachrichten dieses Absenders in allen Ordnern und verschieben Sie sie nach Bestätigung in den Papierkorb.

mail-delete-sender-title = Alle Nachrichten von diesem Absender löschen

mail-draft-continue = Bearbeiten Sie weiter
mail-draft-delete = Entwurf löschen

mail-draft-edit = Entwurf bearbeiten

mail-draft-edit-failed = Der Entwurf konnte nicht zur Bearbeitung geöffnet werden

mail-draft-edit-help = Öffnen Sie diesen Entwurf im Composer, um ihn weiter zu bearbeiten

mail-draft-notice = Dies ist ein Entwurf

mail-file-copied = In die Zwischenablage kopiert.

mail-file-copy-failed = Konnte nicht in die Zwischenablage kopieren.

mail-file-copy-fingerprint = Fingerabdruck kopieren

mail-file-copy-name = Dateinamen kopieren

mail-file-created = Erstellt

mail-file-creator = Erstellt mit

mail-file-details-button = Dateidetails

mail-file-details-tooltip = Dateidetails und Fingerabdruck anzeigen

mail-file-encryption = Passwortschutz

mail-file-encryption-none = Es wurde kein Passwort abgefragt

mail-file-encryption-password = Zum Öffnen war ein Passwort erforderlich

mail-file-fingerprint = Fingerabdruck

mail-file-name = Dateiname

mail-file-pages = Seiten

mail-file-pdf-version = PDF-Version

mail-file-producer = Produzent

mail-file-verify-help = Vergleichen Sie diese Gruppen mit einem Fingerabdruck, den der Absender Ihnen auf andere Weise gegeben hat, beispielsweise durch einen Anruf oder auf seiner Website. Wenn jede Gruppe übereinstimmt, haben Sie genau die gleichen Bytes.

mail-file-verify-title = Überprüfen Sie den Fingerabdruck

mail-follow-up-finished = Nachbereitung abgeschlossen

mail-group-by = Gruppieren nach

mail-header-attachments = { $count ->
        [one] { $count } Anhang
       *[other] { $count } Anhänge
    }

mail-header-expand-short = Nachrichtenkopf erweitern (Alt+H)

mail-list-group-date-unknown = Unbekanntes Datum

mail-list-group-importance = Bedeutung

mail-list-group-locked = Die Nachrichtengruppierung ist von Ihrem Administrator gesperrt.

mail-list-group-no-subject = (Kein Thema)

mail-list-group-none = Keine Gruppierung

mail-list-group-priority-high = Hohe Bedeutung

mail-list-group-priority-low = Geringe Bedeutung

mail-list-group-priority-normal = Normale Bedeutung

mail-list-group-received = Empfangsdatum

mail-list-group-sender = Von

mail-list-group-sent = Sendedatum

mail-list-group-size = Größe

mail-list-group-size-huge = 10 MB und mehr

mail-list-group-size-large = 1–10 MB

mail-list-group-size-medium = 100 KB–1 MB

mail-list-group-size-small = 25–100 KB

mail-list-group-size-tiny = Unter 25 KB

mail-list-group-subject = Betreff

mail-list-order-importance = Wichtigkeit, hoch zuerst

mail-list-order-importance-asc = Wichtigkeit, niedrig zuerst

mail-list-order-locked = Die Nachrichtenreihenfolge ist von Ihrem Administrator gesperrt.

mail-list-order-sender-desc = Absender, Z bis A

mail-list-order-sent-newest = Gesendet, das Neueste zuerst

mail-list-order-sent-oldest = Gesendet, Älteste zuerst

mail-list-order-size = Größe, größte zuerst

mail-list-order-size-asc = Größe, das Kleinste zuerst

mail-list-order-subject-desc = Betreff, Z bis A

mail-mark-answered = Als beantwortet markieren

mail-mark-as = Markieren als

mail-mark-finished = Als fertig markieren

mail-mark-forwarded = Als weitergeleitet markieren

mail-mark-not-forwarded = Als nicht weitergeleitet markieren

mail-mark-unanswered = Als unbeantwortet markieren

mail-mentions-me = Erwähnt mich

mail-mentions-me-help = Suchen Sie nach Nachrichten, in denen eine Ihrer E-Mail-Adressen erwähnt wird

mail-move-search = Ordner durchsuchen

mail-order-by = Bestellen nach

mail-reader-folder-go = Gespeichert in { $folder } · Gehe zum Ordner

mail-reply-draft-discard = Antwort verwerfen

mail-reply-draft-discard-detail = Diese Antwort dauerhaft entfernen? Wird gerade bearbeitet? Dies kann nicht rückgängig gemacht werden.

mail-reply-draft-discard-title = Diese Antwort verwerfen?

mail-status-from-match-domain = Von { $identity }

mail-status-from-match-pattern = Von { $identity }

mail-status-from-via = Antwort von { $identity }, weil es mit { $header } übereinstimmte

mail-toast-follow-up-finished = Nachverfolgung als abgeschlossen markiert

mail-toast-marked-answered = { $count ->
        [one] { $count } Nachricht als beantwortet markiert
       *[other] { $count } Nachrichten als beantwortet markiert
    }

mail-toast-marked-forwarded = { $count ->
        [one] { $count } Nachricht wurde als weitergeleitet markiert
       *[other] { $count } Nachrichten als weitergeleitet markiert
    }

mail-toast-marked-not-forwarded = { $count ->
        [one] { $count } Nachricht wurde als nicht weitergeleitet markiert
       *[other] { $count } Nachrichten, die als nicht weitergeleitet markiert sind
    }

mail-toast-marked-unanswered = { $count ->
        [one] { $count } Nachricht als unbeantwortet markiert
       *[other] { $count } Nachrichten als unbeantwortet markiert
    }

mail-toast-move-failed-reason = Die Nachrichten konnten nicht verschoben werden ({ $reason }). Es wurde nichts bewegt.

mail-toast-update-refused-reason = { $count ->
        [one] Der Server hat die Verschiebung für eine Nachricht abgelehnt: { $reason }
       *[other] Der Server hat die Verschiebung für { $count } Nachrichten abgelehnt: { $reason }
    }

reader-badge-hide = Verstecken Sie dieses Abzeichen

reader-badge-locked = Wird von Ihrem Administrator festgelegt

reader-badge-menu = Nachrichtenabzeichen

reader-badge-notable = Nur anzeigen, wenn es bemerkenswert ist

reader-sanitized-always = Aktive Inhalte wie Skripte bleiben deaktiviert.

reader-sanitized-clean = Nachricht HTML benötigte keine Änderungen

reader-sanitized-clean-detail = Aus der HTML dieser Nachricht wurde nichts entfernt oder blockiert.

reader-sanitized-counts = { $blocked } Remote-Artikel blockiert, { $trackers } Tracking-Artikel.

reader-sanitized-detail = Die Nachricht HTML wurde bereinigt, bevor sie angezeigt wurde. Remote-Inhalte unterliegen Ihren Datenschutzeinstellungen.

reader-sanitized-hosts = Remote-Hosts

reader-sanitized-remote = Remote-Inhalte blockiert

reader-sanitized-short = Desinfiziert HTML

reader-sanitized-short-blocked = HTML blockiert

reader-sanitized-short-clean = HTML sauber

reader-sanitized-trackers = Artikel verfolgen

mail-draft-view = Entwurf ansehen
mail-reply-draft-view = Antwort ansehen

mail-attachment-warning-title = Sicherheitswarnungen zu Anhängen
mail-attachment-warning-help = Diese Dateien können Code ausführen oder ihren Typ verschleiern. Prüfen Sie Absender und Dateinamen vor dem Öffnen.

mail-compose-encrypted-storage-unavailable = Die verschlüsselte lokale Wiederherstellung ist nicht verfügbar. Lass den Editor geöffnet oder speichere den Entwurf vor dem Schließen auf dem Server.

mail-folder-check-complete = Ordner auf neue Nachrichten geprüft.

mail-reader-close-message = Nachricht schließen

mail-draft-local-saved = In diesem Browser gespeichert

mail-send-schedule-unconfirmed = Der Server hat den geplanten Versand nicht bestätigt. Prüfen Sie den Postausgang, bevor Sie es erneut versuchen.

mail-outbox-cancel-scheduled = Abrufen der geplanten Sendung

mail-outbox-cancel-unconfirmed = Sie können die Stornierung nicht bestätigen. Überprüfen Sie die Nachricht in Outbox, bevor Sie es erneut versuchen.

mail-outbox-send-now-unconfirmed = Sie können nicht bestätigen Send jetzt. Check Outbox oder Send, bevor Sie es noch einmal versuchen.

mail-queue-scheduled-title = Auf diesem Gerät geplant

mail-queue-schedule-waiting = Warten Sie auf eine Verbindung, um diese Nachricht zu planen.

mail-queue-schedule-awaiting-confirmation = Warten Sie auf den Server, um diesen Zeitplan zu bestätigen.

mail-queue-schedule-expired = Die Sendezeit ist verstrichen, bevor dieses Gerät die Nachricht einplanen konnte. Wählen Sie eine neue Zeit.

mail-queue-schedule-unconfirmed = Die Sendezeit ist verstrichen und der Versand konnte nicht bestätigt werden. Prüfen Sie den Postausgang und den Ordner „Gesendet“, bevor Sie eine weitere Kopie einplanen.

mail-queue-schedule-time = Geplant für { $when }

mail-queue-schedule-edit = Sendezeit bearbeiten

mail-queue-schedule-cancel = - Lokale Zeitplan abgeschafft

mail-queue-schedule-dismiss = Schließen

mail-queue-schedule-dismiss-item = Dismiss Hinweis für { $what }

mail-queue-schedule-dismissed = Lokale Mitteilung entlassen. Überprüfen Sie die Outbox oder Send für den Lieferstatus.

mail-queue-schedule-changed = Dieser Zeitplan wurde während der Bearbeitung geändert. Überprüfen Sie seinen aktuellen Status und versuchen Sie erneut.

mail-toast-already-in-folder =
    { $count ->
        [one] Diese Botschaft ist bereits in { $folder }.
       *[other] { $count } Nachrichten sind bereits in { $folder }.
    }

mail-draft-download = Download von .eml

mail-draft-downloading = Die Vorbereitung .eml...

mail-draft-download-failed = Kann dieses Entwurf nicht als Nachricht herunterladen. überprüfen Sie die Verbindung und versuchen Sie es erneut.

mail-draft-import = .eml importieren

mail-draft-importing = .eml-Datei wird geöffnet …

mail-draft-import-failed = Diese .eml-Datei konnte nicht als Entwurf geöffnet werden.

mail-draft-import-too-large = Diese .eml-Datei übersteigt die Message-Import-Grenze.

mail-draft-attachment-open = Vorschau von { $name } in einem neuen Tab öffnen

mail-draft-discarding = Entfernung des Entwurfs...

mail-compose-clear-body = Klares Message Körper

mail-compose-body-cleared = Message Körper klar

mail-compose-body-clear-undo-changed = Der Körper hat sich seit der Entfernung geändert. Verwenden Sie die Undo des Redaktors, um Ihre neuesten Bearbeitungen zu bewahren.

mail-selecting-range = Die Auswahl von Nachrichten...

mail-select-range-failed = Sie können nicht das vollständige Range auswählen. Die Nachrichten oder ihre Bestellung haben sich geändert. Versuchen Sie, das Range wieder auszuwählen.

mail-toast-deleting =
    { $count ->
        [one] 1 Nachricht zu löschen...
       *[other] Löschen { $count } Nachrichten...
    }

mail-toast-archiving =
    { $count ->
        [one] 1 Nachricht archivieren...
       *[other] Archiver { $count } Nachrichten...
    }

mail-toast-marking-spam =
    { $count ->
        [one] 1 Nachricht als Spam markieren
       *[other] Marken { $count } Nachrichten als Spam...
    }

mail-undo-work-progress =
    { $total ->
        [one] Veränderungen in 1 Nachricht...
       *[other] Unter Veränderungen zu { $total } Nachrichten... { $done }/{ $total } Wiederherstellung
    }

mail-undo-working = Und ohne Veränderung...

mail-undo-work-done =
    { $count ->
        [one] Undid Änderungen zu 1 Nachricht
       *[other] Undid Änderungen zu { $count } Nachrichten
    }

mail-undo-work-partial = Undid Änderungen zu { $count } von { $total } Nachrichten zu { $failed } kann nicht unbeachtet werden

mail-undo-work-failed =
    { $count ->
        [one] kann diese Nachricht nicht abgeben
       *[other] Man kann diese nicht entgehen { $count } Nachrichten
    }

mail-mark-not-finished = Mark wie nicht fertig

mail-smart-archive = Smart Archive

mail-reader-loading = Laden Nachricht...

mail-smart-archive-strategy-sender = Folder der neuesten E-Mails von diesem Sender

mail-smart-archive-strategy-domain = Folder der neuesten E-Mails aus diesem Sender-Domain

mail-smart-archive-strategy-conversation = Folder der neuesten E-Mails in diesem Gespräch

mail-smart-archive-strategy-sender-frequency = Folder, die am häufigsten für diesen Sender verwendet wird

mail-smart-archive-default = Verwenden Sie die bevorzugte Matching-Strategie

mail-smart-archive-review = Überprüfen Sie die Zielschaffer, bevor Sie diese Nachrichten eingeben. Eine Folderwahl ist erforderlich, wenn mehrere Zielschaffer miteinander passen. Sie können den Schritt nachfolgend abschließen.

mail-smart-archive-group =
    { $count ->
        [one] { $sender } · 1 Nachricht
       *[other] { $sender } · { $count } Nachrichten
    }

mail-smart-archive-choose = Wählen Sie eine Zielschifffolder

mail-smart-archive-history =
    { $count ->
        [one] 1 Matching Nachricht, neueste { $date }
       *[other] { $count } Nachrichten, neueste Nachrichten { $date }
    }

mail-smart-archive-no-history = Keine matching eingereichten Nachrichten wurden innerhalb der konfigurierten Geschichte Grenze gefunden.

mail-smart-archive-settings = Smart Archive Einrichtung

mail-smart-archive-enable = Smart Archive in Einstellungen aktivieren

mail-smart-archive-disabled = Smart Archive ist deaktiviert. Erlauben Sie es in Settings, die Send-basierte Datei zu verwenden.

mail-smart-archive-no-destination = Keine qualifizierte Smart Archive-Destination gefunden wurde. Keine Nachrichten wurden bewegt.

mail-smart-archive-folder-changed = Ein Smart Archive-Destination ist nicht mehr verfügbar. Überprüfen Sie die Ordner und versuchen Sie es erneut.

mail-smart-archive-done =
    { $count ->
        [one] Smart archived 1 Nachricht zu { $folder }
       *[other] Smart Archiviert { $count } Nachrichten zu { $folder }
    }

mail-smart-archive-count =
    { $count ->
        [one] Smart archived 1 Nachricht
       *[other] Smart Archiviert { $count } Nachrichten
    }

mail-smart-archive-skipped =
    { $count ->
        [one] 1 Nachricht ohne qualifiziertes Smart Archive-Destination geschoben.
       *[other] Schiff { $count } Nachrichten ohne qualifiziertes Smart Archive-Destination.
    }

mail-smart-archive-strategy-ai-context = Anwendung von AI und Messaging Kontext ...

mail-smart-archive-ai-review = AI-Kontextstrategie: Prüfen Sie die vorgeschlagene Ordnung vor der Archivierung. Ihre gewöhnliche Archivbekräfungsvorwahl übertrifft diese Bewertung nicht.

mail-smart-archive-ai-failed = Überprüfen Sie die Verfügbarkeit von Assistenten, Archivierung Erlaubnis und Message-Kontext-Sprechung in Settings, dann versuchen Sie erneut.

settings-bulk-actions-title = Massive schnelle Aktionen

settings-bulk-actions-help = Wählen Sie die Bestellung und die Einstellung von Aktionen für ausgewählte Nachrichten in Ordner und Suchergebnisse. Vorträge für alle entsprechenden Nachrichten sind standardmäßig geöffnet. Sie gelten für jedes Ergebnis, einschließlich Nachrichten über die sichtbare Seite. Mailbox-Erlaubnisse und Administrator-Lock gelten immer noch.

settings-bulk-action-read = Mark lesen / nicht lesen

mail-bulk-all-archive = Archivieren Sie alle matching messages

mail-bulk-all-smart-archive = Smart Archive alle entsprechenden Nachrichten

mail-bulk-all-delete = Alle matching Nachrichten löschen

mail-bulk-all-download = Download alle matching Nachrichten

mail-bulk-all-read = Markieren Sie alle matching messages read

mail-bulk-all-unread = Markieren Sie alle matching messages unread

mail-bulk-all-spam = Markieren Sie alle entsprechenden Nachrichten als Spam

mail-bulk-matching-search = Alle Ergebnisse für »{ $query }”

mail-bulk-matching-folder = Alle Nachrichten in { $folder }

mail-bulk-all-prepare = Die Vorbereitung von entsprechenden Nachrichten... { $count } gefunden

mail-bulk-all-confirm-title = Anwendung auf jede entsprechende Nachricht?

mail-bulk-all-confirm-body = { $action } wird alle beeinflussen { $count } Nachrichten in { $scope }Ihre aktuelle Auswahl begrenzt diese Aktion nicht.

mail-bulk-all-confirm = Anwendung an alle { $count } Nachrichten

mail-bulk-all-running = { $action }: { $done } von { $total } Verarbeiterte Nachrichten

mail-bulk-all-cancel = Ablehnung der restlichen Arbeit

mail-bulk-all-cancelled = { $action } nach dem stoppen { $done } von { $total } Die vollständigen Änderungen behalten ihre normalen Undo-Aktion.

mail-bulk-all-result = { $action }: { $done } abgeschlossen ist; { $failed } Verzichtet oder abgelehnt.

mail-bulk-all-changed = Die Folder, Suche oder entsprechende Nachrichten ändert sich. keine Aktion begonnen wurde. versuchen Sie erneut.

mail-bulk-all-no-results = Es gibt keine matching Nachrichten.

mail-bulk-all-unavailable = Ich konnte nicht jede entsprechende Nachricht erfassen. keine Aktion begann.

mail-bulk-all-download-started = Download von allen { $count } Die Messungen mit Matching haben begonnen.

mail-bulk-all-download-failed = Die vollständige Matching-Message-Download konnte nicht vorbereitet werden. keine teilweise Download begann.

mail-bulk-select-matching = Wählen Sie alle matching Ergebnisse

mail-selecting-all = Die Auswahl aller entsprechenden Nachrichten ... { $count } gefunden

mail-select-all-failed = Sie können nicht jede entsprechende Nachricht auswählen. Ihre vorherige Auswahl wurde behalten.

settings-mail-select-all-title = Wählen Sie alle Verhaltensweisen

settings-mail-select-all-help = Wählen Sie aus, was Ctrl+A oder Command+A in der Mail ausgewählt. Einträge und Redakteure halten ihre normale Text-Serie-Verhalten.

settings-mail-select-all-mode = Wählen Sie alle Ziele

settings-mail-select-all-mode-help = Kontext-Auare wählt entsprechende Liste-Nachrichten oder den vollständigen offenen Nachrichtentext, je nach dem aktiven Panel.

settings-mail-select-all-context = Kontext Bewusstsein

settings-mail-select-all-list = Nachrichten in der Liste zu entsprechen

settings-mail-select-all-message = Öffnete Nachricht Text

settings-mail-select-all-native = Browser Default

settings-mail-select-all-hovered = Vorzugsweise die Panne unter dem Ausweis

settings-mail-select-all-hovered-help = In Kontext-Warn-Modus bevorzugen Sie die sichtbare Liste oder Nachricht unter dem Indikator. Andernfalls verwenden Sie das fokussierte Panel, dann die offene Nachricht oder Liste.

mail-bulk-all-download-native = Download alle matching messages ist nicht verfügbar in dieser desktop oder mobile app noch. Öffnen Sie diese mailbox in Ihrem browser.

mail-smart-archive-do-not-archive = nicht archivieren

mail-smart-archive-keep = Nachrichten halten

mail-smart-archive-include-messages = Nachrichten zu archivieren in dieser Gruppe

mail-smart-archive-message-number = Nachricht { $number }

mail-smart-archive-scan-limited = Die Geschichte-Scanner erreichten ihren Grenzwert in { $count } Folder. mehr matching history kann existieren. Überprüfen Sie diese option vor archivieren.

mail-smart-archive-scan-unavailable = Die Geschichte kann nicht überprüft werden { $count } Folders. keine vollständige No-match-Schluss kann geschrieben werden; wählen Sie einen Ziel oder halten Sie diese Nachrichten.

mail-smart-archive-scan-days = Diese Suche gilt als letzte { $days } Tage der Geschichte.

mail-smart-archive-rule-body-unavailable = Eine gesparte Regeln des Körper-Inhaltes konnte nicht beurteilt werden, weil der komplette Message-Inhalt nicht verfügbar war. Wählen Sie eine Ziele ausdrücklich oder halten Sie diese Nachricht.

mail-smart-archive-rule-destination-unavailable = Eine gesparte Regel ist nicht mehr berechtigt. Wählen Sie eine andere Zielstelle ausdrücklich oder halten Sie diese Nachricht.

mail-smart-archive-remember-sender = Denken Sie daran, diese Wahl für den Sender { $sender }

mail-smart-archive-remember-sender-help = Speichern Sie eine aktivierte Regel für diesen genauen Sender in diesem Mailbox nur. Es wird vor älteren Regeln überprüft. Dies ist optionale; keine Regel wird gelernt, es sei denn, Sie wählen es.

mail-smart-archive-remember-failed = Die Regel konnte nicht gespeichert werden. Keine Nachrichten wurden archiviert. Retry, oder clear Erinnern Sie sich an diese Wahl, ohne eine Regel zu speichern.

mail-file-type-document = { $format }-Dokument
mail-file-type-text = { $format }-Text
mail-file-type-workbook = { $format }-Arbeitsmappe
mail-file-type-spreadsheet = { $format }-Tabellendokument
mail-file-type-presentation = { $format }-Präsentation
mail-file-type-archive = { $format }-Archiv
mail-file-type-image = { $format }-Bild
mail-file-type-audio = { $format }-Audio
mail-file-type-video = { $format }-Video
mail-file-type-plain = Nur-Text
mail-file-type-csv = CSV-Tabelle
mail-file-type-tsv = Tabulatorgetrennte Tabelle
mail-file-type-json = JSON-Daten
mail-file-type-log = Protokolltext
mail-file-type-email = E-Mail-Nachricht
mail-file-type-outlook = Outlook-Nachricht
mail-file-type-data = Datendatei
mail-file-type-calendar = Kalendertermin
mail-file-type-contact = Kontaktkarte
mail-file-type-rich = Formatierter Text
mail-file-type-icon = Symbol
mail-file-type-bitmap = Bitmap-Bild
mail-file-type-ogg = Ogg-Medien
mail-file-type-executable = Ausführbare Datei oder Systemdatei
mail-file-type-macro = Dokument mit Makros
mail-drafts-dup-label = Doppelte Entwürfe
mail-drafts-dup-notice = Kopien anderer Entwürfe (gleicher Inhalt, keine Empfänger): { $count }
mail-drafts-dup-review = In den Papierkorb verschieben…
mail-drafts-dup-keep = Alle behalten
mail-drafts-dup-title = Kopien in den Papierkorb verschieben? ({ $count })
mail-drafts-dup-body = Von jedem Entwurf bleibt eine Kopie erhalten: die in Ihrem Konto gespeicherte, sonst die neueste. Die übrigen kommen in den Papierkorb, wo Sie sie wiederherstellen können. Ohne Ihre Bestätigung wird nichts verschoben.
mail-drafts-dup-confirm = In den Papierkorb verschieben
mail-drafts-dup-done = In den Papierkorb verschobene Kopien: { $count }
mail-drafts-dup-failed = Die Kopien konnten nicht in den Papierkorb verschoben werden. Sie sind weiterhin in den Entwürfen.
mail-draft-save-copy = Als Kopie speichern
mail-draft-save-copy-busy = Kopie wird gespeichert…
mail-draft-save-copy-done = Kopie gespeichert. Sie bearbeiten jetzt die Kopie; das Original behält seinen zuletzt gespeicherten Stand.
mail-draft-save-copy-failed = Die Kopie ist in diesem Browser gespeichert, konnte aber noch nicht in Ihrem Konto gespeichert werden. Der ursprüngliche Entwurf ist unverändert.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
mail-action-help-not-spam = Markieren Sie diese Nachricht als kein Spam und verschieben Sie sie in den Posteingang.

mail-compose-focus-show-controls = Composer-Steuerelemente anzeigen

mail-compose-html-preview-pane = HTML Vorschau

mail-compose-html-split-preview = Geteilte Vorschau

mail-draft-discard-save-unconfirmed = Mailwoman konnte die Entfernung aus den Kontoentwürfen nicht bestätigen. Ihre Wiederherstellungskopie ist weiterhin verfügbar.

mail-draft-forget-browser = Browserkopie entfernen

mail-draft-preview-recovery = Wiederherstellungskopie

mail-draft-removed = Dieser Entwurf wurde aus den Kontoentwürfen entfernt. Um die Bearbeitung fortzusetzen, speichern Sie es als neuen Entwurf.

mail-related-forwards = Verwandte Vorwärtsgänge

mail-related-messages-more = Diese Liste hat das Limit für gespeicherte Nachrichtenlinks erreicht.

mail-related-replies = Verwandte Antworten

mail-related-reply-drafts = Verwandte Antwortentwürfe

mail-reply-draft-activity = Aktivität

mail-show-list-chrome = Suche und Aktionen anzeigen

mail-show-related-forwards = Verwandte Weiterleitungen anzeigen

mail-show-related-replies = Verwandte Antworten anzeigen

mail-smart-archive-planning = Ablageverlauf für Smart Archive wird überprüft…

mail-toast-marked-not-spam = Als kein Spam markiert

mail-toast-marked-not-spam-count = { $count } Nachrichten, die als kein Spam markiert sind

mail-toast-no-spam-recovery-inbox = Um E-Mails als Nicht-Spam zu markieren, ist ein Posteingang erforderlich, der Nachrichten akzeptiert.
mail-compose-recent-recipient = Kürzlich
mail-compose-close-match = Ähnlicher Treffer
