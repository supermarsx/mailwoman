# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Allegati
compose-attachments-summary-label = Riepilogo degli allegati
compose-attachments-summary =
    { $count ->
        [one] { $count } file
       *[other] { $count } file
    } · { $size } di { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } file
       *[other] { $count } file
    } · almeno { $size } di { $limit }
compose-attachments-summary-inline = Immagini nel corpo: { $count } ({ $size })
compose-attachments-limit-near = Vicino al limite di { $limit } per messaggio.
compose-attachments-limit-over = Oltre il limite di { $limit } per messaggio; l’invio verrà rifiutato.
compose-attachments-row-over = Da solo supera il limite di { $limit } per messaggio.
compose-attachments-size-unknown = dimensione sconosciuta
compose-attachments-selected = Selezionati: { $count } · { $size }
compose-attachments-clear-selection = Annulla selezione
compose-attachments-view-chips = Vista compatta
compose-attachments-view-list = Vista elenco

# Row controls.
compose-attachments-select-row = Seleziona { $name }
compose-attachments-remove-row = Rimuovi { $name }
compose-attachments-row-menu = Azioni per { $name }
compose-attachments-list-menu = Azioni dell’elenco allegati
compose-attachments-menu-label = Azioni sugli allegati

# Menu items.
compose-attachments-menu-open = Apri
compose-attachments-menu-download = Scarica
compose-attachments-menu-archive = Scarica tutto come archivio
compose-attachments-menu-archive-cancel = Annulla il download
compose-attachments-menu-download-selected = Scarica la selezione come archivio
compose-attachments-menu-rename = Rinomina…
compose-attachments-menu-replace = Sostituisci file…
compose-attachments-menu-copy-name = Copia nome
compose-attachments-menu-copy-names = Copia nomi
compose-attachments-menu-move = Sposta
compose-attachments-menu-move-selection = Sposta la selezione
compose-attachments-menu-move-earlier = Di un posto prima
compose-attachments-menu-move-later = Di un posto dopo
compose-attachments-menu-move-first = All’inizio
compose-attachments-menu-move-last = Alla fine
compose-attachments-menu-sort = Ordina tutto
compose-attachments-menu-sort-selection = Ordina la selezione
compose-attachments-menu-sort-name-asc = Nome, dalla A alla Z
compose-attachments-menu-sort-name-desc = Nome, dalla Z alla A
compose-attachments-menu-sort-size-asc = Dimensione, prima i più piccoli
compose-attachments-menu-sort-size-desc = Dimensione, prima i più grandi
compose-attachments-menu-sort-type-asc = Tipo, dalla A alla Z
compose-attachments-menu-sort-type-desc = Tipo, dalla Z alla A
compose-attachments-menu-sort-added = Ordine di aggiunta
compose-attachments-menu-sort-added-unavailable = Non per tutti i file è registrato quando sono stati aggiunti.
compose-attachments-menu-sort-reverse = Inverti l’ordine
compose-attachments-menu-view = Vista
compose-attachments-menu-attach = Allega file…
compose-attachments-menu-select = Seleziona
compose-attachments-menu-select-all = Seleziona tutto
compose-attachments-menu-remove = Rimuovi
compose-attachments-menu-remove-all = Rimuovi tutto
compose-attachments-menu-remove-selected = Rimuovi la selezione
compose-attachments-menu-properties = Proprietà…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = È già all’inizio.
compose-attachments-reason-at-end = È già alla fine.
compose-attachments-reason-single = C’è un solo file.
compose-attachments-reason-all-selected = Tutti i file sono selezionati.
compose-attachments-reason-unavailable = Al momento non disponibile per questo file.
compose-attachments-reason-download-off = I download sono disattivati dai criteri.
compose-attachments-reason-nothing-to-archive = Nessun file può essere scaricato.

# Rename.
compose-attachments-rename-label = Nuovo nome per { $name }
compose-attachments-rename-refused-empty = Inserisci un nome.
compose-attachments-rename-refused-control = Il nome contiene un carattere di controllo.
compose-attachments-rename-refused-separator = Il nome non può contenere / né \.
compose-attachments-rename-refused-reserved = Il nome non può contenere : * ? " < > |
compose-attachments-rename-refused-bidi = Il nome contiene un carattere di direzione del testo che può nascondere la vera estensione.
compose-attachments-rename-refused-long = Il nome supera i { $max } byte.
compose-attachments-rename-refused-blocked = Questo nome non è consentito dai criteri sugli allegati.
compose-attachments-rename-extension-warning = Cambiare l’estensione non converte il file. Il tipo resta { $type }.
compose-attachments-rename-extension-keep = Mantieni { $extension }
compose-attachments-rename-extension-change = Cambia in { $extension }
compose-attachments-rename-extension-remove = Rimuovi l’estensione

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } rinominato in { $new }.
compose-attachments-renamed-duplicate = Un altro file dell’elenco ha questo nome.
compose-attachments-renamed-flagged = I criteri sugli allegati segnalano questo nome.
compose-attachments-stale = L’elenco è cambiato; non è stato fatto nulla.
compose-attachments-moved = { $name } spostato alla posizione { $position } di { $total }.
compose-attachments-moved-block = Selezione spostata alle posizioni da { $from } a { $to } di { $total }.
compose-attachments-sorted = Ordinato: { $order }.
compose-attachments-sorted-selection = Selezione ordinata: { $order }.
compose-attachments-reversed = Ordine invertito.
compose-attachments-removed = { $name } rimosso.
compose-attachments-removed-count = File rimossi: { $count }.
compose-attachments-selected-count = Selezionati: { $count }.
compose-attachments-selection-cleared = Selezione annullata.
compose-attachments-undo = Annulla
compose-attachments-undone = Azione annullata.
compose-attachments-undo-stale = L’elenco è cambiato; non è stato annullato nulla.
compose-attachments-copied = Copiato.
compose-attachments-copy-failed = Impossibile copiare negli appunti.
compose-attachments-replaced = { $old } sostituito con { $new }.
compose-attachments-replace-failed = Impossibile caricare { $name }; il file è stato mantenuto.
compose-attachments-replace-refused-empty = { $name } è vuoto.
compose-attachments-replace-refused-size = { $name } supera { $limit }.
compose-attachments-replace-refused-blocked = { $name } non è consentito dai criteri sugli allegati.

# Archive download.
compose-attachments-archive-busy = Preparazione del download…
compose-attachments-archive-done = File salvati in { $name }: { $count }.
compose-attachments-archive-single = { $name } salvato.
compose-attachments-archive-left-out = Esclusi dai criteri sugli allegati: { $count }.
compose-attachments-archive-refused-files = Più di { $max } file; non è stato scaricato nulla.
compose-attachments-archive-refused-bytes = Più di { $size } in totale; non è stato scaricato nulla.
compose-attachments-archive-refused-none = Nessun file può essere scaricato; non è stato salvato nulla.
compose-attachments-archive-failed-file = Impossibile leggere { $name }; non è stato salvato nulla.
compose-attachments-archive-failed = Il download non è riuscito; non è stato salvato nulla.
compose-attachments-archive-cancelled = Download annullato.

# Properties dialog.
compose-attachments-props-title = Proprietà dell’allegato
compose-attachments-props-title-selection = Proprietà della selezione ({ $count })
compose-attachments-props-name = Nome
compose-attachments-props-size = Dimensione
compose-attachments-props-size-value = { $size } ({ $bytes } byte)
compose-attachments-props-size-at-least = almeno { $size }
compose-attachments-props-encoded = Dimensione nel messaggio
compose-attachments-props-encoded-value = circa { $size } (stima)
compose-attachments-props-type = Tipo dichiarato
compose-attachments-props-types = Tipi
compose-attachments-props-kind = Categoria
compose-attachments-props-kind-attachment = Allegato
compose-attachments-props-position = Posizione
compose-attachments-props-position-value = { $position } di { $total }
compose-attachments-props-storage = Archiviazione
compose-attachments-props-storage-local = In attesa su questo dispositivo fino alla connessione
compose-attachments-props-storage-server = Archiviato sul server
compose-attachments-props-policy = Criteri sugli allegati
compose-attachments-props-policy-allowed = Consentito
compose-attachments-props-policy-flagged = Segnalato
compose-attachments-props-policy-blocked = Bloccato
compose-attachments-props-policy-unknown = Non disponibile
compose-attachments-props-source = Origine
compose-attachments-props-source-upload = Caricato da questo dispositivo
compose-attachments-props-source-drop = Trascinato e rilasciato
compose-attachments-props-source-paste = Incollato
compose-attachments-props-source-forward = Inoltrato da { $subject }
compose-attachments-props-source-forward-plain = Inoltrato da un messaggio
compose-attachments-props-source-message = Dal messaggio { $subject }
compose-attachments-props-source-message-plain = Da un messaggio
compose-attachments-props-source-missing = un messaggio non più disponibile
compose-attachments-props-source-cloud = Da Nextcloud
compose-attachments-props-source-replace = File sostituito
compose-attachments-props-source-import = Bozza importata
compose-attachments-props-source-none = Non registrata
compose-attachments-props-source-open = Apri quel messaggio
compose-attachments-props-added = Aggiunto
compose-attachments-props-detected = Tipo rilevato
compose-attachments-props-detected-none = Non riconosciuto
compose-attachments-props-detected-zip = Archivio ZIP o documento Office
compose-attachments-props-detected-exe = Programma o libreria di Windows
compose-attachments-props-mismatch = Il contenuto non corrisponde all’estensione { $extension }.
compose-attachments-props-dimensions = Dimensioni
compose-attachments-props-dimensions-value = { $width } × { $height } pixel
compose-attachments-props-show-details = Mostra dettagli
compose-attachments-props-details-loading = Lettura del file…
compose-attachments-props-details-failed = Impossibile leggere il file.
compose-attachments-props-count = Numero di file
compose-attachments-props-files = File
compose-attachments-props-close = Chiudi
