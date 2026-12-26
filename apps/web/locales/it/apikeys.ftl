# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Chiavi API
apikeys-heading = Chiavi API
apikeys-intro = Creare chiavi con ambito limitato per script e integrazioni. Ogni chiave è archiviata come hash, mostrata una sola volta e revocabile singolarmente. Concedere l'ambito minimo necessario.

apikeys-label = Etichetta
apikeys-label-aria = Etichetta della chiave
apikeys-label-placeholder = es. script di backup

apikeys-create = Crea chiave
apikeys-saved = L'ho salvata

apikeys-reveal-warning = Copiare subito questo segreto — viene mostrato una sola volta e non può essere recuperato.
apikeys-copy = Copia
apikeys-copy-aria = Copia il segreto negli appunti
apikeys-copied = Copiato negli appunti

apikeys-error-need-label = assegnare un'etichetta alla chiave per riconoscerla in seguito
apikeys-error-create = impossibile creare la chiave
apikeys-error-revoke = impossibile revocare la chiave

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Chiavi esistenti
apikeys-existing = Chiavi esistenti
apikeys-none = Ancora nessuna chiave.
apikeys-created = creata il { $date }
apikeys-last-used = ultimo uso { $date }
apikeys-never-used = mai usata
apikeys-revoked-at = revocata il { $date }
apikeys-revoke = Revoca
apikeys-status-active = Attiva
apikeys-status-revoked = Revocata

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Ambito
apikeys-capabilities = Permessi
apikeys-cap-read = Lettura
apikeys-cap-send = Invio
apikeys-cap-delete = Eliminazione
apikeys-surface = Area
apikeys-surface-mail-label = Posta
apikeys-surface-pim-label = PIM (calendario / attività / note / contatti)
apikeys-accounts = Account
apikeys-all-accounts = Tutti gli account
apikeys-folders = Cartelle
apikeys-all-folders = Tutte le cartelle
apikeys-folder-ids = ID delle cartelle (separati da virgole)
apikeys-folder-subset-aria = Sottoinsieme di cartelle
apikeys-constraints = Vincoli
apikeys-expiry = Durata (giorni)
apikeys-expiry-recommended = Scegli una durata breve per limitare il tempo di utilizzo di una chiave rubata.
apikeys-expiry-policy = L’amministratore richiede una scadenza. Il numero massimo di giorni è { $days }.
apikeys-expiry-never = Senza scadenza (sconsigliato)
apikeys-expiry-invalid = Inserisci un numero intero positivo di giorni.
apikeys-expiry-too-long = Inserisci un numero intero di giorni tra 1 e { $days }.
apikeys-rate-limit = Limite di frequenza (richieste/min, vuoto = illimitato)
apikeys-rate-limit-aria = Limite di frequenza
apikeys-ip-allowlist = IP consentiti (CIDR/IP, separati da virgole; vuoto = qualsiasi)
apikeys-ip-allowlist-aria = IP consentiti
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = lettura
apikeys-verb-send = invio
apikeys-verb-delete = eliminazione
apikeys-summary-mail = posta
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = nessuna operazione
apikeys-summary-nothing = niente
apikeys-summary-none = nessuno
apikeys-summary-verbs-on = { $verbs } su { $surfaces }
apikeys-summary-all-accounts = tutti gli account
apikeys-summary-accounts = account: { $ids }
apikeys-summary-all-folders = tutte le cartelle
apikeys-summary-folders = cartelle: { $ids }
apikeys-summary-expires = scade il { $date }
apikeys-summary-rate = { $n } rich./min
apikeys-summary-ips = IP: { $ips }
apikeys-summary-mcp-tools = Strumenti MCP: { $tools }
apikeys-summary-unattended = Invio NON PRESIDIATO

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Chiavi MCP
apikeys-mcp-heading = Chiavi MCP
apikeys-mcp-intro = Concedere a un agente IA (tramite il Model Context Protocol) esattamente gli strumenti scelti. Il corpo dei messaggi restituito all'agente è etichettato come input non attendibile. Ogni strumento viene concesso singolarmente.
apikeys-mcp-label-aria = Etichetta della chiave MCP
apikeys-mcp-label-placeholder = es. agente assistente
apikeys-mcp-create = Crea chiave MCP
apikeys-mcp-reveal-warning = Copiare subito questo segreto — viene mostrato una sola volta.
apikeys-mcp-error-need-label = assegnare un'etichetta alla chiave MCP
apikeys-mcp-error-need-tool = concedere almeno uno strumento
apikeys-mcp-error-create = impossibile creare la chiave MCP

apikeys-tools = Strumenti
apikeys-tools-group = Strumenti MCP
apikeys-outbox-suffix = (soggetto a Posta in uscita)

apikeys-unattended-aria = Invio non presidiato
apikeys-unattended-allow = Consenti l'invio non presidiato (salta la Posta in uscita — richiede la controfirma di un amministratore)
apikeys-unattended-pending = L'invio non presidiato resta inattivo finché un amministratore non controfirma questa chiave.
apikeys-unattended-disclosure = Per impostazione predefinita, un invio concesso finisce nella Posta in uscita e attende la conferma nell'app — l'automazione non può inviare da sola. L'invio non presidiato RIMUOVE questo passaggio di controllo umano, così questa chiave può inviare posta senza conferma. Richiede inoltre che un amministratore controfirmi la chiave. Concederlo solo ad automazioni di cui ci si fida pienamente; una chiave con invio non presidiato compromessa può inviare posta a proprio nome senza alcuna richiesta di conferma.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Cerca nella posta
apikeys-tool-mail-search-desc = Cerca messaggi. I risultati sono etichettati come input non attendibile.
apikeys-tool-mail-read-label = Leggi posta
apikeys-tool-mail-read-desc = Legge il corpo di un messaggio. I corpi sono etichettati come input non attendibile.
apikeys-tool-folders-list-label = Elenca cartelle
apikeys-tool-folders-list-desc = Elenca le cartelle della casella.
apikeys-tool-drafts-create-label = Crea bozze
apikeys-tool-drafts-create-desc = Crea una bozza (mai inviata automaticamente).
apikeys-tool-mail-send-label = Invia posta
apikeys-tool-mail-send-desc = Mette un messaggio in coda nella Posta in uscita per la conferma nell'app.
apikeys-tool-calendar-read-label = Leggi calendario
apikeys-tool-calendar-read-desc = Legge gli eventi del calendario.
apikeys-tool-calendar-propose-label = Proponi eventi
apikeys-tool-calendar-propose-desc = Propone (senza confermare) eventi del calendario.
apikeys-tool-tasks-read-label = Leggi attività
apikeys-tool-tasks-read-desc = Legge le attività.
apikeys-tool-tasks-write-label = Scrivi attività
apikeys-tool-tasks-write-desc = Crea o aggiorna attività.
apikeys-tool-contacts-read-label = Leggi contatti
apikeys-tool-contacts-read-desc = Legge i contatti.
apikeys-surface-scripts-label = Gestisci script Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = Tasti API e MCP

apikeys-access-intro = Gestisci le credenziali per script, integrazioni e client MCP.

apikeys-api-tools = API autorizzazioni dello strumento

apikeys-api-tools-help = Scopri gli strumenti concessi con GET /api/v1/tools e chiamali con POST /api/v1/tools/ seguito dal nome dello strumento. Le concessioni degli strumenti richiedono l'accesso a tutte le cartelle.

apikeys-clear-filters = Cancella filtri

apikeys-column-expires = Scade

apikeys-column-identity = Chiave

apikeys-column-last-used = Ultimo usato

apikeys-column-permissions = Autorizzazioni

apikeys-column-status = Stato

apikeys-date-unknown = Sconosciuto

apikeys-empty-help = Crea una chiave API per uno script o un'integrazione o una chiave MCP per un client che utilizza strumenti.

apikeys-filter-all = Tutte le chiavi

apikeys-filter-all-statuses = Tutti gli stati

apikeys-filter-api = Tasti API

apikeys-filter-mcp = Tasti MCP

apikeys-filter-status = Stato chiave

apikeys-filter-type = Tipo di chiave

apikeys-list-error = Impossibile caricare le chiavi.

apikeys-no-expiry = Nessuna scadenza

apikeys-no-matches = Nessuna chiave corrisponde ai tuoi filtri.

apikeys-release-disclosure = Il rilascio della posta in uscita richiede l'invio automatico e l'approvazione di un amministratore. Può trasmettere posta in attesa di revisione.

apikeys-results = Visualizzazione di { $shown } di chiavi { $total } · { $active } attive

apikeys-revoke-detail = Questa chiave smetterà di funzionare immediatamente. Qualsiasi client che lo utilizza avrà bisogno di una chiave sostitutiva.

apikeys-revoke-key = Revoca: { $name }

apikeys-revoke-success = Chiave revocata.

apikeys-revoke-title = Revoca { $name }?

apikeys-search = Chiavi di ricerca

apikeys-status-expired = Scaduto

apikeys-status-inactive = Inattivo

apikeys-tool-attachments-download-desc = Leggere un allegato fino a 512 KiB in base al criterio degli allegati della casella di posta.

apikeys-tool-attachments-download-label = Scarica un allegato

apikeys-tool-attachments-forward-desc = Inoltra un allegato approvato dalle norme per la revisione nella Posta in uscita.

apikeys-tool-attachments-forward-label = Accoda un allegato in avanti

apikeys-tool-attachments-list-desc = Elenca i nomi degli allegati, i tipi MIME e le dimensioni di un messaggio.

apikeys-tool-attachments-list-label = Elenca gli allegati

apikeys-tool-calendar-list-desc = Elenca i calendari dell'account.

apikeys-tool-calendar-list-label = Elenca i calendari

apikeys-tool-contacts-books-desc = Elenca le rubriche dell'account.

apikeys-tool-contacts-books-label = Elenca le rubriche

apikeys-tool-contacts-delete-desc = Elimina un contatto per ID.

apikeys-tool-contacts-delete-label = Elimina contatto

apikeys-tool-contacts-export-desc = Esporta i contatti nominati come vCard o CSV.

apikeys-tool-contacts-export-label = Esporta i contatti selezionati

apikeys-tool-contacts-write-desc = Crea o aggiorna un contatto. Fornire un ID contatto da aggiornare.

apikeys-tool-contacts-write-label = Salva contatto

apikeys-tool-count = { $count ->
        [one] { $count } strumento
        [many] { $count } strumenti
       *[other] { $count } strumenti
    }

apikeys-tool-drafts-discard-desc = Sposta una bozza non inviata nel Cestino.

apikeys-tool-drafts-discard-label = Elimina bozza

apikeys-tool-drafts-list-desc = Elenca i messaggi nella cartella Bozze.

apikeys-tool-drafts-list-label = Elenco bozze

apikeys-tool-drafts-queue-desc = Invia una bozza a Posta in uscita per la revisione.

apikeys-tool-drafts-queue-label = Metti in coda la bozza esistente

apikeys-tool-events-delete-desc = Elimina un evento del calendario o una serie ricorrente.

apikeys-tool-events-delete-label = Elimina evento

apikeys-tool-events-write-desc = Salva un evento del calendario senza inviare inviti.

apikeys-tool-events-write-label = Crea o modifica un evento

apikeys-tool-folders-create-desc = Crea una cartella utente. Fornisci un ID genitore per annidarlo.

apikeys-tool-folders-create-label = Crea cartella

apikeys-tool-folders-delete-desc = Elimina una cartella utente e facoltativamente rimuovi i suoi messaggi.

apikeys-tool-folders-delete-label = Elimina la cartella utente

apikeys-tool-folders-rename-desc = Rinominare una cartella utente.

apikeys-tool-folders-rename-label = Rinomina cartella

apikeys-tool-group-attachments = Allegati

apikeys-tool-group-calendar = Calendario

apikeys-tool-group-contacts = Contatti

apikeys-tool-group-drafts = Bozze

apikeys-tool-group-events = Eventi

apikeys-tool-group-folders = Cartelle utente

apikeys-tool-group-keys = Chiavi

apikeys-tool-group-messages = Messaggi

apikeys-tool-group-notes = Note

apikeys-tool-group-notifications = Notifiche

apikeys-tool-group-outbox = Posta in uscita

apikeys-tool-group-sent = Inviato

apikeys-tool-group-settings = Impostazioni della casella di posta

apikeys-tool-group-spam = Spam

apikeys-tool-group-tasks = Compiti

apikeys-tool-group-templates = Modelli

apikeys-tool-group-trash = Cestino

apikeys-tool-keys-list-desc = Elenca le etichette delle chiavi API e MCP, i prefissi pubblici e i metadati di stato dell'account.

apikeys-tool-keys-list-label = Elenca i metadati chiave

apikeys-tool-keys-public-list-desc = Elenca le impronte digitali e i metadati di identità delle chiavi crittografiche dell'account.

apikeys-tool-keys-public-list-label = Elenca le identità della chiave pubblica

apikeys-tool-mail-archive-desc = Sposta un messaggio nell'archivio.

apikeys-tool-mail-archive-label = Archivia il messaggio

apikeys-tool-mail-delete-desc = Elimina un messaggio per ID e rimuovilo da tutte le cartelle.

apikeys-tool-mail-delete-label = Elimina definitivamente l'e-mail

apikeys-tool-mail-flag-desc = Imposta il flag su un messaggio.

apikeys-tool-mail-flag-label = Contrassegna o deseleziona

apikeys-tool-mail-forward-desc = Inoltra il testo del messaggio per la revisione nella Posta in uscita. Gli allegati originali vengono omessi.

apikeys-tool-mail-forward-label = Accoda un messaggio in avanti

apikeys-tool-mail-mark-read-desc = Imposta lo stato di lettura di un messaggio.

apikeys-tool-mail-mark-read-label = Segna letto o non letto

apikeys-tool-mail-move-desc = Sposta un messaggio in una casella di posta in base all'ID cartella.

apikeys-tool-mail-move-label = Sposta messaggio

apikeys-tool-mail-smart-archive-desc = Sposta un messaggio in una destinazione di archivio intelligente revisionata.

apikeys-tool-mail-smart-archive-label = Applica Archivio intelligente

apikeys-tool-mail-smart-archive-preview-desc = Suggerire destinazioni dalla cronologia di archiviazione recente.

apikeys-tool-mail-smart-archive-preview-label = Anteprima dell'archivio intelligente

apikeys-tool-mailbox-settings-list-desc = Leggere le preferenze della casella di posta supportate, i relativi tipi di valore e se possono essere modificati.

apikeys-tool-mailbox-settings-list-label = Leggi le impostazioni della casella di posta

apikeys-tool-mailbox-settings-write-desc = Aggiorna una preferenza supportata come le anteprime dei messaggi, lo stile delle citazioni o il comportamento dell'archivio intelligente.

apikeys-tool-mailbox-settings-write-label = Modificare le impostazioni della casella di posta

apikeys-tool-notes-list-desc = Leggi le note del conto.

apikeys-tool-notes-list-label = Elenca le note

apikeys-tool-notes-write-desc = Crea o aggiorna una nota. Fornire un ID nota da aggiornare.

apikeys-tool-notes-write-label = Salva nota

apikeys-tool-notifications-list-desc = Leggi le notifiche dal centro notifiche dell'account.

apikeys-tool-notifications-list-label = Elenca notifiche

apikeys-tool-notifications-mark-read-desc = Imposta lo stato di lettura di una notifica.

apikeys-tool-notifications-mark-read-label = Contrassegna la notifica come letta

apikeys-tool-outbox-cancel-desc = Annulla un invio di posta in uscita in sospeso.

apikeys-tool-outbox-cancel-label = Annulla l'invio in sospeso

apikeys-tool-outbox-list-desc = Elenca gli invii in sospeso della posta in uscita, inclusa la posta trattenuta.

apikeys-tool-outbox-list-label = Elenca gli invii in sospeso

apikeys-tool-outbox-release-desc = Rilascia un elemento trattenuto per la revisione e tenta la consegna.

apikeys-tool-outbox-release-label = Rilascia la posta trattenuta

apikeys-tool-sensitive = Sensibile

apikeys-tool-sent-list-desc = Elenca i messaggi nella cartella Inviati.

apikeys-tool-sent-list-label = Elenca i messaggi inviati

apikeys-tool-spam-list-desc = Elenca i messaggi nella cartella Posta indesiderata.

apikeys-tool-spam-list-label = Elenca lo spam

apikeys-tool-spam-mark-desc = Contrassegna un messaggio come spam e spostalo nella posta indesiderata.

apikeys-tool-spam-mark-label = Contrassegna come spam

apikeys-tool-spam-not-spam-desc = Cancella il contrassegno di spam, contrassegna un messaggio come non spam e spostalo nella Posta in arrivo.

apikeys-tool-spam-not-spam-label = Contrassegna come non spam

apikeys-tool-templates-delete-desc = Elimina un modello di risposta personale per ID.

apikeys-tool-templates-delete-label = Elimina modello personale

apikeys-tool-templates-list-desc = Leggi i modelli di risposta disponibili per questo account.

apikeys-tool-templates-list-label = Elenco modelli

apikeys-tool-templates-personal-list-desc = Leggi i tuoi modelli di risposta personali.

apikeys-tool-templates-personal-list-label = Leggi i modelli personali

apikeys-tool-templates-replace-personal-desc = Salva una raccolta completa di modelli personali. Una raccolta vuota la cancella.

apikeys-tool-templates-replace-personal-label = Sostituisci i modelli personali

apikeys-tool-templates-write-desc = Salva un titolo e un corpo per un modello di risposta personale.

apikeys-tool-templates-write-label = Crea o modifica un modello personale

apikeys-tool-trash-empty-desc = Elimina permanentemente fino a 100 messaggi nel Cestino esaminati per chiamata.

apikeys-tool-trash-empty-label = Svuota cestino

apikeys-tool-trash-list-desc = Elenca i messaggi nella cartella Cestino.

apikeys-tool-trash-list-label = Elenca i messaggi cestinati

apikeys-tool-trash-move-desc = Sposta un messaggio nel Cestino.

apikeys-tool-trash-move-label = Sposta nel cestino

apikeys-tool-trash-restore-desc = Sposta un messaggio nel cestino nella Posta in arrivo.

apikeys-tool-trash-restore-label = Ripristina dal cestino

apikeys-tool-warning-archive = Sposta il messaggio fuori dalle cartelle correnti. Conferma la destinazione.

apikeys-tool-warning-calendar = Modifica i dettagli del calendario. Conferma prima l'evento e i partecipanti.

apikeys-tool-warning-delete-folder = Elimina definitivamente una cartella e può rimuoverne i messaggi. Conferma la cartella e se rimuoverne il contenuto.

apikeys-tool-warning-delete-mail = Elimina definitivamente i messaggi. Conferma i messaggi esatti prima di consentire al client di eliminarli.

apikeys-tool-warning-delete-record = Elimina un record di account. Conferma prima l'articolo esatto.

apikeys-tool-warning-export = Condivide i dettagli di contatto con questo cliente. Conferma quali contatti esportare.

apikeys-tool-warning-release = Può inviare e-mail in attesa senza ulteriore revisione. Richiede l'approvazione dell'amministratore.

apikeys-tool-warning-settings = Modifica il comportamento della casella di posta. Conferma la preferenza e il suo nuovo valore.

apikeys-tool-warning-share = Mette in coda contenuti potenzialmente privati. Conferma i destinatari e cosa riceveranno.

apikeys-tool-warning-template-edit = Può sovrascrivere un modello personale. Conferma prima l'ID del modello e il contenuto.

apikeys-tool-warning-templates = Sostituisce tutti i tuoi modelli personali. Conferma la nuova raccolta prima di salvare.

apikeys-tools-no-matches = Nessuno strumento corrisponde alla tua ricerca.

apikeys-tools-search = Trova uno strumento

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = Invio automatico approvato
