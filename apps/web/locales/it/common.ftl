# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: common. Source: ../en/common.ftl

# -- Generic actions ---------------------------------------------------------
common-ok = OK
common-cancel = Annulla
common-close = Chiudi
common-save = Salva
common-delete = Elimina
common-remove = Rimuovi
common-edit = Modifica
common-add = Aggiungi
common-back = Indietro
common-next = Avanti
common-done = Fatto
common-apply = Applica
common-confirm = Conferma
common-retry = Riprova
common-contact-administrator = Se il problema persiste, contattare l'amministratore.
common-shell-not-configured = Questa app non è stata configurata per un server. Contattare l'amministratore.
common-copy = Copia
common-search = Cerca
common-more = Altro
common-yes = Sì
common-no = No

# -- Generic states ----------------------------------------------------------
common-loading = Caricamento…
common-saving = Salvataggio…
common-empty = Ancora nessun elemento
common-error = Si è verificato un errore
common-error-network = Impossibile raggiungere il server. Verificare la connessione e riprovare.
common-offline = Offline

# -- Connection banner (realtime/ConnectionToast.tsx). Shown for a signed-in
common-conn-connecting = Connessione…
common-conn-degraded = Aggiornamenti in tempo reale sospesi — riconnessione in corso
common-conn-offline = Offline — le modifiche verranno sincronizzate alla riconnessione
common-conn-auth-expired = Sessione scaduta — accedere di nuovo
common-conn-reconnect = Riconnetti
common-conn-sign-in-again = Accedi di nuovo
common-conn-reconnected = Riconnesso

# -- New-mail notification (App.tsx). The native desktop or mobile notification
common-notify-new-message = Nuovo messaggio
common-notify-no-subject = (nessun oggetto)

# -- Generic labels ----------------------------------------------------------
common-required = Obbligatorio
common-optional = Facoltativo

# -- Narrow-viewport shell (the top bar renders with the entry bundle, before
common-nav-open = Apri cartelle e app
common-nav-close = Chiudi cartelle e app

# -- Attachments (global, cross-account view; rides the entry bundle so the
common-attach-title = Allegati
common-attach-search = Cerca allegati
common-attach-search-placeholder = nome del file:tipo di rapporto:pdf più grande:1mb da:alice
common-attach-filter-type = Filtra per tipo
common-attach-loading = Caricamento degli allegati…
common-attach-empty = Nessun allegato corrispondente.
common-attach-cat-all = tutti
common-attach-cat-image = immagine
common-attach-cat-pdf = pdf
common-attach-cat-text = testo
common-attach-cat-audio = audio
common-attach-cat-video = video
common-attach-cat-other = altro

# -- Password fields (components/PasswordInput.tsx): the button at the end of
common-password-show = Mostra password
common-password-hide = Nascondi password

# -- App modules: the nav-rail names of the modules beside mail (shell/modules.ts)
common-module-mail = Posta
common-module-calendar = Calendario
common-module-tasks = Attività
common-module-notes = Note
common-module-contacts = Contatti
common-module-keys = Chiavi

# -- Attachment viewers (viewers/): the in-app preview of one attachment and the
common-viewer-loading = Caricamento del visualizzatore…
common-viewer-loading-audio = Caricamento dell'audio…
common-viewer-loading-image = Caricamento dell'immagine…
common-viewer-loading-video = Caricamento del video…
common-viewer-rendering-pdf = Rendering del PDF…
common-viewer-pdf-failed = Impossibile visualizzare questo PDF.
common-viewer-no-preview = Nessuna anteprima disponibile per questo tipo di file.
common-viewer-unknown-type = tipo sconosciuto
common-viewer-download = Scarica
common-viewer-attachments = Allegati

# -- Machine translation (2026-11): added to match en ---------------------
common-retrying = Nuovo tentativo…
common-waiting-online = In attesa di una connessione…
common-failure-offline = Risulta offline. Riconnettiti e riprova.
common-failure-network = Impossibile raggiungere il server.
common-failure-server = Il server non ha risposto in tempo.
common-failure-rate = Troppe richieste in poco tempo. Attendi un momento e riprova.
common-failure-conflict = Questo elemento è stato modificato altrove nello stesso momento. Ricarica e riprova.
common-failure-account = L'account con cui ha effettuato l'accesso è cambiato. Ricarica la pagina.
common-failure-linked = Non disponibile mentre è aperta una casella collegata.
common-failure-refused = Il server ha rifiutato la modifica.
common-new-version = È disponibile una nuova versione di Mailwoman. Chiudendo questo avviso, verrà ricordato di nuovo tra un'ora.
common-new-version-reload = Ricarica ora
common-toast-close = Chiudi notifica
common-toast-seconds = { $seconds } s
common-attach-refresh = Aggiorna allegati
common-attach-open-message = Apri il messaggio che contiene questo allegato
common-attach-page-filter-note = I filtri si applicano a questa pagina. Usa Avanti per sfogliare i messaggi più vecchi con allegati.
common-attach-pages = Pagine degli allegati
common-attach-previous = Precedente
common-attach-next = Avanti
common-attach-page = Pagina { $page }
common-attach-column-name = File
common-attach-column-type = Tipo
common-attach-column-size = Dimensione
common-attach-column-sender = Mittente
common-attach-column-subject = Oggetto
common-attach-column-date = Ricevuto
common-pdf-preview = Anteprima PDF
common-pdf-link-title = Aprire il link di questo PDF?
common-pdf-link-help = La destinazione verrà aperta in una nuova scheda, fuori da Mailwoman.
common-pdf-link-open = Apri link
common-open-event = Apri evento
common-message-preview-too-large = Le anteprime degli allegati dei messaggi sono limitate a 4 MiB. Può comunque scaricare l'allegato originale.
common-message-preview-failed = Non è stato possibile mostrare l'anteprima di questo allegato. Il file potrebbe non essere supportato o essere danneggiato, oppure il servizio di anteprima non è disponibile. Può comunque scaricare l'originale.
common-message-preview-attachments = File contenuti in questo messaggio
common-message-preview-download = Scarica file
common-message-preview-size-bytes = { $count } byte
common-attach-cat-message = Messaggi / allegati Outlook
common-error-retry-help = Questa sezione non è temporaneamente disponibile. Riprova per ricaricarla.
common-error-network-help = Controlla la connessione e riprova. Il server potrebbe essere temporaneamente non disponibile.
common-error-page = Impossibile caricare questa pagina
common-error-page-help = Non è stato possibile scaricare una risorsa della pagina. Riprova. Se il problema persiste, ricarica l'applicazione per ottenere l'ultima versione.
common-reload-app = Ricarica applicazione
common-new-version-reloading = È disponibile una nuova versione, ricaricamento in corso…
common-attach-account-changed = L'account è cambiato durante il caricamento degli allegati. Riapri Allegati per l'account corrente.
common-attach-search-account = Cerca in tutto l'account
common-attach-scanning =
    Searching all attachments… { $count ->
        [one] 1 file trovati
       *[other] { $count } file trovati
    }
common-attach-scan-cancelled =
    Search cancelled · { $count ->
        [one] 1 file trovato. i risultati sono incompleti.
       *[other] { $count } I file sono stati trovati. i risultati sono incompleti.
    }
common-attach-scan-incomplete = Ricerca interrotta · { $count } file trovati. Riprova per cercare in tutto l'account.
common-attach-scan-limited = Vengono mostrati i primi 1.000 file corrispondenti. Restringi i filtri per trovare file più specifici.
common-attach-scan-complete =
    Search complete · { $count ->
        [one] 1 file trovati
       *[other] { $count } file trovati
    }
common-attach-browse-pages = Sfoglia pagine
common-attach-cancel-search = Annulla ricerca
multiselect-selected = Selezionato: { $label }
multiselect-remove = Rimuovi { $label }
multiselect-no-match = Nessuna opzione corrispondente
common-notification-permission-title = Consentire le notifiche?
common-notification-permission-help = Ricevi notifiche sui nuovi messaggi su questo dispositivo. Può modificarlo in Impostazioni.
common-notification-permission-allow = Consenti notifiche
common-notification-permission-later = Non ora
common-notification-permission-error = Non è stato possibile attivare le notifiche. Controlla i permessi e le impostazioni delle notifiche, quindi riprova.
common-notifications-enabled = Notifiche attivate su questo dispositivo.

# -- Machine translation (2026-11): added to match en ---------------------
multiselect-count = { $count ->
    [one] 1 selezionato
   *[other] { $count } selezionati
}

# -- Machine translation (2026-11): added to match en ---------------------
common-rate-limited = Il server è occupato. Attendere qualche secondo e riprovare.

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
combobox-empty = Nessuna corrispondenza

combobox-toggle = Mostra opzioni per { $label }

common-attach-cat-archive = Archivi

common-attach-cat-document = Documenti

common-attach-cat-spreadsheet = Fogli di calcolo

common-conn-reconnecting = Riconnessione…

common-viewer-pdf-details = Dettagli tecnici

common-viewer-pdf-details-help = Includi queste righe quando segnali il problema. Non contengono alcun contenuto di documenti.

timezone-group-other = Altro

timezone-use-browser = Utilizza il fuso orario del browser ({ $zone })

common-context-actions = Azioni per { $name }
common-open = Apri
common-new = Nuovo elemento
common-refresh = Aggiorna
common-duplicate = Duplica
common-copy-fingerprint = Copia impronta digitale
common-export-public-key = Esporta chiave pubblica o certificato
common-context-show = Mostra
common-context-show-only = Mostra solo questo calendario
common-context-color = Colore
common-context-import = Importa
common-context-export = Esporta
common-context-pinned = Elementi fissati
common-context-unpin = Rimuovi fissaggio
common-context-my-day = Aggiungi a La mia giornata
common-context-remove-my-day = Rimuovi da La mia giornata
common-notify-new-count = Nuovi messaggi: { $count }
common-network-internal = Rete interna
common-module-notifications = Notifiche
common-actions = Azioni

attach-action-forward-files = Inoltra file
attach-action-forward-messages = Inoltra messaggi associati
attach-action-delete-messages = Elimina messaggi associati
attach-action-locate = Trova messaggio
attach-action-select = Seleziona allegati

workspace-view-properties = Proprietà delle viste
workspace-view-help = Scegli visibilità, nomi e contatori della barra laterale. Le restrizioni amministrative restano valide.
workspace-view-visibility = Visibilità
workspace-view-mode-visible = Mostra sempre
workspace-view-mode-hidden = Nascosta
workspace-view-mode-notable = Solo con contenuti rilevanti
workspace-view-name = Nome visualizzato
workspace-view-count = Mostra contatore
workspace-view-notable-notifications = Visibile con notifiche non lette.
workspace-view-notable-calendar = Visibile con eventi nei prossimi sette giorni.
workspace-view-notable-tasks = Visibile con attività incomplete.
workspace-view-notable-notes = Visibile con note salvate.
workspace-view-notable-contacts = Visibile con contatti.
workspace-view-notable-keys = Visibile con chiavi salvate.
workspace-view-notable-attachments = Visibile con allegati.
workspace-view-notable-outbox = Visibile con messaggi in uscita.
workspace-view-notable-templates = Visibile con modelli salvati.

common-conn-accounts = Connessioni delle caselle
common-conn-account-online = Aggiornato
common-conn-account-syncing = Sincronizzazione
common-conn-account-offline = Offline
common-conn-account-degraded = Temporaneamente non disponibile
common-conn-account-auth-expired = Accesso richiesto
common-conn-account-retry = Nuovo tentativo tra { $seconds } s
common-conn-account-recovered = { $account }: connessione ripristinata
common-conn-offline-queued = Offline — { $count } modifiche in coda
common-conn-account-problem = { $account }: { $status }

common-conn-background-unavailable = Tieni Mailwoman aperto per sincronizzare le modifiche in coda su questo dispositivo.

notification-center-action-success = { $action } · { $count }

common-loading-still = Questa pagina è ancora in caricamento. Attendi…

attach-action-open-split = Apri in vista divisa
attach-action-forward-new = Inoltra in una nuova email

common-conn-unstable = Connessione instabile — disconnessioni frequenti. In attesa di una connessione stabile.
common-conn-account-unstable = Connessione instabile
common-conn-account-instability = La connessione a { $account } è instabile e continua a riconnettersi.

# Error reporting controls must work even when a lazy page/catalog cannot load.
ce-copied = Copiato
ce-copy = Copia i dettagli
ce-ref = Riferimento all'errore
ce-status-failed = Rapporto non inviato
ce-status-off = La segnalazione è disattivata
ce-status-pending = Invio rapporto...
ce-status-reported = Segnalato
ce-send = Invia rapporto
ce-send-retry = Riprova invio
ce-report-help = Gli amministratori possono trovare i rapporti inviati in Osservabilità → Errori del client usando questo riferimento.
common-signed-out = Disconnessione riuscita

common-toast-expand = Ampliamento della notifica

common-toast-collapse = Avviso di fallimento

common-toast-count = { $count } notifiche

common-toast-dismiss-all = Ignora tutto

common-toast-dismiss-all-label = Rimuovere tutte le notifiche

common-module-assistant = Assistente IA

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
common-message-preview-back = Torna al messaggio

common-message-preview-date = Data

common-message-preview-file-failed = Impossibile aprire questo file nell'anteprima.

common-message-preview-from = Da

common-message-preview-open-file = Aperto { $name }

common-message-preview-save-file = Scarica { $name }

common-message-preview-show-formatted = Messaggio formattato

common-message-preview-show-text = Testo semplice

common-message-preview-to = A
