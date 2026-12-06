# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Anhänge
compose-attachments-summary-label = Übersicht der Anhänge
compose-attachments-summary =
    { $count ->
        [one] { $count } Datei
       *[other] { $count } Dateien
    } · { $size } von { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } Datei
       *[other] { $count } Dateien
    } · mindestens { $size } von { $limit }
compose-attachments-summary-inline = Bilder im Text: { $count } ({ $size })
compose-attachments-limit-near = Nahe an der Nachrichtengrenze von { $limit }.
compose-attachments-limit-over = Über der Nachrichtengrenze von { $limit }; das Senden wird abgelehnt.
compose-attachments-row-over = Allein schon größer als die Nachrichtengrenze von { $limit }.
compose-attachments-size-unknown = Größe unbekannt
compose-attachments-selected = Ausgewählt: { $count } · { $size }
compose-attachments-clear-selection = Auswahl aufheben
compose-attachments-view-chips = Kompakte Ansicht
compose-attachments-view-list = Listenansicht

# Row controls.
compose-attachments-select-row = { $name } auswählen
compose-attachments-remove-row = { $name } entfernen
compose-attachments-row-menu = Aktionen für { $name }
compose-attachments-list-menu = Aktionen für die Anhangsliste
compose-attachments-menu-label = Aktionen für Anhänge

# Menu items.
compose-attachments-menu-open = Öffnen
compose-attachments-menu-download = Herunterladen
compose-attachments-menu-archive = Alle als Archiv herunterladen
compose-attachments-menu-archive-cancel = Download abbrechen
compose-attachments-menu-download-selected = Auswahl als Archiv herunterladen
compose-attachments-menu-rename = Umbenennen…
compose-attachments-menu-replace = Datei ersetzen…
compose-attachments-menu-copy-name = Namen kopieren
compose-attachments-menu-copy-names = Namen kopieren
compose-attachments-menu-move = Verschieben
compose-attachments-menu-move-selection = Auswahl verschieben
compose-attachments-menu-move-earlier = Eine Position nach vorn
compose-attachments-menu-move-later = Eine Position nach hinten
compose-attachments-menu-move-first = An den Anfang
compose-attachments-menu-move-last = Ans Ende
compose-attachments-menu-sort = Alle sortieren
compose-attachments-menu-sort-selection = Auswahl sortieren
compose-attachments-menu-sort-name-asc = Name, A bis Z
compose-attachments-menu-sort-name-desc = Name, Z bis A
compose-attachments-menu-sort-size-asc = Größe, kleinste zuerst
compose-attachments-menu-sort-size-desc = Größe, größte zuerst
compose-attachments-menu-sort-type-asc = Typ, A bis Z
compose-attachments-menu-sort-type-desc = Typ, Z bis A
compose-attachments-menu-sort-added = Reihenfolge des Hinzufügens
compose-attachments-menu-sort-added-unavailable = Nicht für jede Datei ist festgehalten, wann sie hinzugefügt wurde.
compose-attachments-menu-sort-reverse = Reihenfolge umkehren
compose-attachments-menu-view = Ansicht
compose-attachments-menu-attach = Dateien anhängen…
compose-attachments-menu-select = Auswählen
compose-attachments-menu-select-all = Alle auswählen
compose-attachments-menu-remove = Entfernen
compose-attachments-menu-remove-all = Alle entfernen
compose-attachments-menu-remove-selected = Auswahl entfernen
compose-attachments-menu-properties = Eigenschaften…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Steht bereits am Anfang.
compose-attachments-reason-at-end = Steht bereits am Ende.
compose-attachments-reason-single = Es gibt nur eine Datei.
compose-attachments-reason-all-selected = Alle Dateien sind ausgewählt.
compose-attachments-reason-unavailable = Für diese Datei derzeit nicht verfügbar.
compose-attachments-reason-download-off = Downloads sind durch eine Richtlinie deaktiviert.
compose-attachments-reason-nothing-to-archive = Keine Datei darf heruntergeladen werden.

# Rename.
compose-attachments-rename-label = Neuer Name für { $name }
compose-attachments-rename-refused-empty = Geben Sie einen Namen ein.
compose-attachments-rename-refused-control = Der Name enthält ein Steuerzeichen.
compose-attachments-rename-refused-separator = Der Name darf weder / noch \ enthalten.
compose-attachments-rename-refused-reserved = Der Name darf diese Zeichen nicht enthalten: : * ? " < > |
compose-attachments-rename-refused-bidi = Der Name enthält ein Textrichtungszeichen, das die tatsächliche Erweiterung verbergen kann.
compose-attachments-rename-refused-long = Der Name ist länger als { $max } Byte.
compose-attachments-rename-refused-blocked = Dieser Name ist nach der Anhangsrichtlinie nicht zulässig.
compose-attachments-rename-extension-warning = Das Ändern der Erweiterung wandelt die Datei nicht um. Der Typ bleibt { $type }.
compose-attachments-rename-extension-keep = { $extension } beibehalten
compose-attachments-rename-extension-change = In { $extension } ändern
compose-attachments-rename-extension-remove = Erweiterung entfernen

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } wurde in { $new } umbenannt.
compose-attachments-renamed-duplicate = Eine andere Datei in der Liste hat diesen Namen.
compose-attachments-renamed-flagged = Die Anhangsrichtlinie markiert diesen Namen.
compose-attachments-stale = Die Liste hat sich geändert; es wurde nichts ausgeführt.
compose-attachments-moved = { $name } auf Position { $position } von { $total } verschoben.
compose-attachments-moved-block = Auswahl auf die Positionen { $from } bis { $to } von { $total } verschoben.
compose-attachments-sorted = Sortiert: { $order }.
compose-attachments-sorted-selection = Auswahl sortiert: { $order }.
compose-attachments-reversed = Reihenfolge umgekehrt.
compose-attachments-removed = { $name } entfernt.
compose-attachments-removed-count = Entfernte Dateien: { $count }.
compose-attachments-selected-count = Ausgewählt: { $count }.
compose-attachments-selection-cleared = Auswahl aufgehoben.
compose-attachments-undo = Rückgängig
compose-attachments-undone = Rückgängig gemacht.
compose-attachments-undo-stale = Die Liste hat sich geändert; es wurde nichts rückgängig gemacht.
compose-attachments-copied = Kopiert.
compose-attachments-copy-failed = Kopieren in die Zwischenablage nicht möglich.
compose-attachments-replaced = { $old } durch { $new } ersetzt.
compose-attachments-replace-failed = { $name } konnte nicht hochgeladen werden; die Datei bleibt erhalten.
compose-attachments-replace-refused-empty = { $name } ist leer.
compose-attachments-replace-refused-size = { $name } ist größer als { $limit }.
compose-attachments-replace-refused-blocked = { $name } ist nach der Anhangsrichtlinie nicht zulässig.

# Archive download.
compose-attachments-archive-busy = Download wird vorbereitet…
compose-attachments-archive-done = In { $name } gespeicherte Dateien: { $count }.
compose-attachments-archive-single = { $name } gespeichert.
compose-attachments-archive-left-out = Durch die Anhangsrichtlinie ausgelassen: { $count }.
compose-attachments-archive-refused-files = Mehr als { $max } Dateien; es wurde nichts heruntergeladen.
compose-attachments-archive-refused-bytes = Insgesamt mehr als { $size }; es wurde nichts heruntergeladen.
compose-attachments-archive-refused-none = Keine Datei darf heruntergeladen werden; es wurde nichts gespeichert.
compose-attachments-archive-failed-file = { $name } konnte nicht gelesen werden; es wurde nichts gespeichert.
compose-attachments-archive-failed = Der Download ist fehlgeschlagen; es wurde nichts gespeichert.
compose-attachments-archive-cancelled = Download abgebrochen.

# Properties dialog.
compose-attachments-props-title = Eigenschaften des Anhangs
compose-attachments-props-title-selection = Eigenschaften der Auswahl ({ $count })
compose-attachments-props-name = Name
compose-attachments-props-size = Größe
compose-attachments-props-size-value = { $size } ({ $bytes } Byte)
compose-attachments-props-size-at-least = mindestens { $size }
compose-attachments-props-encoded = Größe in der Nachricht
compose-attachments-props-encoded-value = etwa { $size } (Schätzung)
compose-attachments-props-type = Angegebener Typ
compose-attachments-props-types = Typen
compose-attachments-props-kind = Art
compose-attachments-props-kind-attachment = Anhang
compose-attachments-props-position = Position
compose-attachments-props-position-value = { $position } von { $total }
compose-attachments-props-storage = Speicherort
compose-attachments-props-storage-local = Bis zur Verbindung auf diesem Gerät vorgehalten
compose-attachments-props-storage-server = Auf dem Server gespeichert
compose-attachments-props-policy = Anhangsrichtlinie
compose-attachments-props-policy-allowed = Zulässig
compose-attachments-props-policy-flagged = Markiert
compose-attachments-props-policy-blocked = Blockiert
compose-attachments-props-policy-unknown = Nicht verfügbar
compose-attachments-props-source = Herkunft
compose-attachments-props-source-upload = Von diesem Gerät hochgeladen
compose-attachments-props-source-drop = Per Ziehen und Ablegen
compose-attachments-props-source-paste = Eingefügt
compose-attachments-props-source-forward = Weitergeleitet aus { $subject }
compose-attachments-props-source-forward-plain = Aus einer Nachricht weitergeleitet
compose-attachments-props-source-message = Aus der Nachricht { $subject }
compose-attachments-props-source-message-plain = Aus einer Nachricht
compose-attachments-props-source-missing = einer Nachricht, die nicht mehr verfügbar ist
compose-attachments-props-source-cloud = Aus Nextcloud
compose-attachments-props-source-replace = Ersetzte Datei
compose-attachments-props-source-import = Importierter Entwurf
compose-attachments-props-source-none = Nicht festgehalten
compose-attachments-props-source-open = Diese Nachricht öffnen
compose-attachments-props-added = Hinzugefügt
compose-attachments-props-detected = Erkannter Typ
compose-attachments-props-detected-none = Nicht erkannt
compose-attachments-props-detected-zip = ZIP-Archiv oder Office-Dokument
compose-attachments-props-detected-exe = Windows-Programm oder -Bibliothek
compose-attachments-props-mismatch = Der Inhalt passt nicht zur Erweiterung { $extension }.
compose-attachments-props-dimensions = Abmessungen
compose-attachments-props-dimensions-value = { $width } × { $height } Pixel
compose-attachments-props-show-details = Details anzeigen
compose-attachments-props-details-loading = Datei wird gelesen…
compose-attachments-props-details-failed = Die Datei konnte nicht gelesen werden.
compose-attachments-props-count = Anzahl der Dateien
compose-attachments-props-files = Dateien
compose-attachments-props-close = Schließen
