# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-title = Conservazione e rotazione dei log
admin-retention-intro = Per quanto tempo ogni archivio conserva dati personali e comportamentali e come ruotano i file di log del server. Una pulizia giornaliera elimina le righe più vecchie dei limiti indicati sotto. Sono controlli configurabili; di per sé non rendono un'installazione conforme a una legge.
admin-retention-docs = Ogni archivio, cosa contiene e cosa lo svuota sono elencati in docs/admin/retention.md.
admin-retention-loading = Caricamento della conservazione…
admin-retention-unavailable = La conservazione non è disponibile su questo server.
admin-retention-stats = Pulizia
admin-retention-tile-last = Ultima pulizia
admin-retention-tile-next = Prossima pulizia
admin-retention-tile-removed = Righe rimosse nell'ultima pulizia
admin-retention-tile-state = Stato
admin-retention-state-on = Attiva
admin-retention-state-off = Disattivata
admin-retention-state-running = In esecuzione
admin-retention-never = Mai
admin-retention-none = Non pianificata
admin-retention-run-heading = Esegui la pulizia
admin-retention-dry-run = Anteprima (prova)
admin-retention-dry-running = Conteggio…
admin-retention-dry-result = Righe che verrebbero rimosse o ridotte: { $total }
admin-retention-dry-none = Nulla è più vecchio del proprio limite.
admin-retention-run-confirm = Esegui ora
admin-retention-run-started = La pulizia è iniziata. I conteggi si aggiornano al termine.
admin-retention-run-refresh = Aggiorna
admin-retention-held = { $count } account sono sotto conservazione legale e vengono saltati.
admin-retention-stores = Archivi
admin-retention-col-store = Archivio
admin-retention-col-data = Contiene
admin-retention-col-limit = Conservazione
admin-retention-col-rows = Righe
admin-retention-col-size = Dimensione
admin-retention-col-last = Ultima pulizia
admin-retention-col-purged = Totale rimosso
admin-retention-col-owner = Rimosso da
admin-retention-owner-sweeper = Pulizia della conservazione
admin-retention-owner-existing = Attività propria
admin-retention-limit-days = { $days } giorni
admin-retention-limit-grace = { $days } giorni dopo la scadenza
admin-retention-limit-ip = Ridotto dopo { $days } giorni
admin-retention-limit-forever = Conservato per sempre
admin-retention-limit-fixed = { $days } giorni (fisso)
admin-retention-limit-policy = Secondo la policy
admin-retention-forever-warning = Un limite pari a 0 conserva questi dati finché non vengono eliminati a mano.
admin-retention-edit = Modifica
admin-retention-error = L'ultima pulizia non è riuscita per questo archivio: { $error }
admin-retention-limits = Limiti
admin-retention-limits-note = Le modifiche si salvano per singola impostazione. La prossima pulizia le usa.
admin-retention-charts = Grafici
admin-retention-chart-rows = Righe per archivio
admin-retention-chart-size = Dimensione per archivio
admin-retention-chart-purged = Totale righe rimosse
admin-retention-chart-empty = Ancora nulla da mostrare.
admin-retention-logs = Rotazione dei log
admin-retention-logs-intro = I log del server vanno sullo standard output, che una piattaforma di container raccoglie e ruota; imposti lì i limiti. I file facoltativi qui sotto sono ruotati dal server. Oscuramento e livelli si applicano a entrambi.
admin-retention-logs-status = Cartella dei log { $directory }: file corrente { $current }, { $files } file ruotati, { $rotated }.
admin-retention-logs-off = La registrazione su file è disattivata; il server scrive solo sullo standard output.
admin-retention-logs-files = File di log
admin-retention-logs-redaction = Oscuramento
admin-retention-logs-levels = Livelli
admin-retention-store-passwordChangeAudit = Cambi di password
admin-retention-data-passwordChangeAudit = Account, metodo, esito, ora
admin-retention-store-ssoLoginAudit = Accessi con single sign-on
admin-retention-data-ssoLoginAudit = Fornitore, soggetto con hash, esito, ora
admin-retention-store-dlpAudit = Corrispondenze di prevenzione della perdita di dati
admin-retention-data-dlpAudit = Account, regola, azione, ora
admin-retention-store-assistAudit = Accessi dell'assistente
admin-retention-data-assistAudit = Attore, funzionalità, riepilogo dell'ambito, ora
admin-retention-store-alertEvents = Avvisi attivati
admin-retention-data-alertEvents = Riepilogo dell'avviso e destinazioni di consegna
admin-retention-store-jobRuns = Cronologia dei job in background
admin-retention-data-jobRuns = Chi ha avviato un'esecuzione, riepilogo
admin-retention-store-outbox = Registri di invio
admin-retention-data-outbox = Account, id del messaggio, identità, ora, ultimo errore
admin-retention-store-sessions = Sessioni del browser
admin-retention-data-sessions = Account, user agent, indirizzo IP, dispositivo, ultimo utilizzo
admin-retention-store-nativeSessions = Sessioni dei client nativi
admin-retention-data-nativeSessions = Account, tipo di client, ultimo utilizzo
admin-retention-store-rememberedDevices = Dispositivi ricordati
admin-retention-data-rememberedDevices = Account, etichetta del dispositivo, hash del token, scadenza
admin-retention-store-signinChallenges = Sfide di accesso
admin-retention-data-signinChallenges = Chiave del peer con hash, nonce, scadenza
admin-retention-store-oidcTokens = Token del fornitore di accesso
admin-retention-data-oidcTokens = Hash del token, grant, scadenza
admin-retention-store-oidcCodes = Codici del fornitore di accesso
admin-retention-data-oidcCodes = Hash del codice, indirizzo di reindirizzamento, scadenza
admin-retention-store-oauthTokens = Token OAuth
admin-retention-data-oauthTokens = Hash del token, client, account, ambiti
admin-retention-store-webhookNonces = Nonce dei webhook
admin-retention-data-webhookNonces = Id del webhook, nonce, ora
admin-retention-store-sourceFailures = Errori per indirizzo di origine
admin-retention-data-sourceFailures = Indirizzo IP di origine, orari degli errori, scadenza del blocco
admin-retention-store-imageHandles = Handle dei collegamenti alle immagini
admin-retention-data-imageHandles = Dichiarazioni per una singola immagine passata dal proxy
admin-retention-store-authHistoryIp = IP nella cronologia di autenticazione
admin-retention-data-authHistoryIp = Indirizzo IP di ogni evento di autenticazione
admin-retention-store-auditLogIp = IP nelle voci di audit
admin-retention-data-auditLogIp = Indirizzo IP di ogni voce di audit
admin-retention-store-auditLog = Registro di audit
admin-retention-data-auditLog = Azioni di amministrazione e sicurezza, attori, indirizzo IP
admin-retention-store-authHistory = Cronologia di autenticazione
admin-retention-data-authHistory = Nome utente tentato, esito, indirizzo IP, user agent, paese
admin-retention-store-requestMetrics = Metriche delle richieste
admin-retention-data-requestMetrics = Istogrammi di latenza per classe di percorso
admin-retention-store-clientTiming = Tempi di caricamento del browser
admin-retention-data-clientTiming = Istogrammi anonimi dei tempi di caricamento
admin-retention-store-protectionEvents = Decisioni di protezione delle richieste
admin-retention-data-protectionEvents = Decisioni per client con hash
admin-retention-store-protectionSubjects = Contatori di protezione delle richieste
admin-retention-data-protectionSubjects = Contatori per client con hash, account o amministratore
admin-retention-store-sessionWatch = Sorveglianza delle sessioni
admin-retention-data-sessionWatch = Impronte delle sessioni per il rilevamento dei furti
admin-retention-store-dsrRequests = Richieste sui dati
admin-retention-data-dsrRequests = Richieste e relativo percorso
admin-retention-store-openTracking = Tracciamento delle aperture
admin-retention-data-openTracking = Token di tracciamento ed eventi di apertura
admin-retention-store-diagnostics = Esecuzioni diagnostiche
admin-retention-data-diagnostics = Risultati diagnostici
admin-retention-store-securityNotices = Avvisi di sicurezza
admin-retention-data-securityNotices = Avvisi nell'app per account
admin-retention-store-usageCounters = Contatori di utilizzo
admin-retention-data-usageCounters = Contatori per account
admin-retention-store-accountGeo = Paesi di accesso
admin-retention-data-accountGeo = Paesi da cui un account ha effettuato l'accesso
admin-retention-store-uploads = Upload non associati
admin-retention-data-uploads = File caricati non ancora associati
admin-retention-store-logFiles = File di log del server
admin-retention-data-logFiles = Righe di log scritte dal server
admin-retention-classes = Classi di conservazione
admin-retention-classes-intro = Ogni archivio appartiene a una classe. Una classe fissa un tetto in giorni; con il limite di classe attivo, il limite proprio di un archivio vi resta vincolato. Lunga non deve essere inferiore a media, e media non inferiore a breve.
admin-retention-class-short = Breve: dati operativi
admin-retention-class-medium = Media: cronologia di sicurezza e di accesso
admin-retention-class-long = Lunga: registri di audit e registri delle richieste
admin-retention-class-short-about = Sessioni, token, limiti di frequenza, cronologia dei job e metriche.
admin-retention-class-medium-about = Cronologia degli accessi, cronologia della protezione delle richieste, avvisi di sicurezza e contatori di utilizzo.
admin-retention-class-long-about = Audit di sicurezza, azioni degli amministratori, richieste sui dati, registri dei consensi e lapidi. Può essere spostata nell'archivio sigillato.
admin-retention-class-days = Tetto: { $days } giorni.
admin-retention-class-days-forever = Conservata per sempre.
admin-retention-class-enforce-on = Il limite di classe è attivo: il limite proprio di ogni archivio è vincolato al tetto della sua classe, e 0 conta come tetto.
admin-retention-class-enforce-off = Il limite di classe è disattivato: ogni archivio mantiene il limite impostato per esso. I tetti sono mostrati per confronto.
admin-retention-exceeds-class = il limite proprio supera il tetto della classe
admin-retention-archivable = può essere archiviato
admin-retention-warn-mediumBelowShort = La classe media è impostata al di sotto della classe breve. Viene alzata per allinearla.
admin-retention-warn-longBelowMedium = La classe lunga è impostata al di sotto della classe media. Viene alzata per allinearla.
admin-retention-warn-longForever = La classe lunga è conservata per sempre. Le righe non vengono mai rimosse dall'archivio.
admin-retention-age-charts = Età delle righe memorizzate
admin-retention-age-chart = { $class }
admin-retention-age-under = Meno di { $days } giorni
admin-retention-age-between = Da { $from } a { $to } giorni
admin-retention-age-over = Oltre { $days } giorni
admin-retention-archive = Archivio a lungo termine
admin-retention-archive-intro = Con l'archivio attivo, le righe della classe lunga che superano il limite del proprio archivio vengono spostate in file compressi e sigillati invece di essere eliminate. Ogni file è concatenato al precedente, quindi un file modificato o mancante viene individuato da un controllo. I file vengono rimossi quando superano il limite della classe lunga, a meno che l'archivio sia sotto conservazione legale.
admin-retention-archive-stats = Archivio
admin-retention-archive-state = Archivio
admin-retention-archive-segments = File
admin-retention-archive-rows = Righe
admin-retention-archive-size = Dimensione
admin-retention-archive-verified = Ultimo controllo
admin-retention-archive-failing = File che non superano il controllo
admin-retention-archive-dir-invalid = La cartella dell'archivio non è valida. Non può contenere segmenti di cartella superiore.
admin-retention-archive-hold = L'archivio è sotto conservazione legale. Nessun file viene rimosso.
admin-retention-archive-key = I nuovi file sono sigillati con la generazione di chiave { $generation } e scritti in { $directory }. Aumenti la generazione per ruotare la chiave; i file precedenti vengono ancora controllati con la propria generazione.
admin-retention-archive-verify = Controlla l'archivio ora
admin-retention-verify-ok = Tutti i { $count } file hanno superato il controllo.
admin-retention-verify-failed = { $failed } file su { $count } non hanno superato il controllo.
admin-retention-archive-search = Cerca righe archiviate
admin-retention-archive-store = Archivio
admin-retention-archive-row-key = Id riga
admin-retention-archive-account = Id account
admin-retention-archive-find = Trova
admin-retention-archive-nohits = Nessuna riga archiviata corrisponde.
admin-retention-archive-restore = Ripristina il file
admin-retention-restored = { $count } righe rimesse a posto.
admin-retention-archive-seq = N.
admin-retention-archive-range = Intervallo di date
admin-retention-archive-check = Controllo
admin-retention-archive-ok = Superato
admin-retention-archive-purged = Rimosso
admin-retention-archive-export = Scarica
admin-retention-userrules = Regole impostate dagli utenti
admin-retention-userrules-intro = Gli utenti possono impostare regole di conservazione per le proprie cartelle e la propria posta. Questi limiti si applicano a ogni regola; le regole dell'utente vengono eseguite come job giornaliero tramite il motore di posta.
admin-retention-userrules-state = Regole degli utenti
admin-retention-userrules-users = Utenti con regole
admin-retention-userrules-rules = Regole attive
admin-retention-userrules-changed = Messaggi modificati, ultimi 30 giorni
admin-retention-userrules-lastjob = Ultimo job

admin-retention-store-complianceMail = Notifiche email
admin-retention-data-complianceMail = Notifiche email

admin-retention-store-operationalIncidents = Incidenti operativi
admin-retention-data-operationalIncidents = Incidenti operativi

# Scheduled retention jobs.
admin-retention-jobs = Attività di conservazione pianificate
admin-retention-jobs-intro = Il server pianifica da solo queste tre attività. Su un server che aveva già account al momento dell'aggiornamento, ogni attività viene eseguita prima per 7 giorni come anteprima che non modifica nulla e registra cosa modificherebbe. Un'attività disattivata resta disattivata dopo un riavvio.
admin-retention-jobs-col-job = Attività
admin-retention-jobs-col-state = Stato
admin-retention-jobs-col-next = Prossima esecuzione
admin-retention-jobs-col-preview = Ultima anteprima
admin-retention-jobs-starts = Solo anteprima; inizia a eliminare il { $date }
admin-retention-jobs-no-preview = Nessuna anteprima
admin-retention-jobs-would = Modificherebbe { $count } (anteprima del { $date })
admin-retention-job-user_retention = Regole di conservazione delle persone
admin-retention-job-user_retention-what = Esegue le regole di ciascuna persona per posta, calendario e note e le regole di posta dell'intera organizzazione.
admin-retention-job-retention_archive = Controllo dell'archivio
admin-retention-job-retention_archive-what = Controlla i file dell'archivio e rimuove quelli più vecchi della classe di conservazione lunga.
admin-retention-job-gc_uploads = Pulizia dei caricamenti
admin-retention-job-gc_uploads-what = Rimuove i file caricati da più di 30 giorni a cui non fa riferimento alcuna bozza salvata, foto di contatto o invio.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Creare un caso di prova

admin-retention-evidence-create-confirm = Registra un caso per i segmenti di archivio selezionati. Il caso e i checksum saranno visibili agli amministratori delle prove globali.

admin-retention-evidence-download-confirm = Scarica le prove di questo caso. Il download viene registrato nel registro di controllo.

admin-retention-evidence-empty = Nessun caso di prova

admin-retention-evidence-failed = Impossibile verificare alcuni segmenti.

admin-retention-evidence-intro = Seleziona i segmenti di archivio per registrarne i metadati e i checksum in un manifest delle prove. La conservazione dell'archivio esistente e le conservazioni legali continuano a disciplinare i file.

admin-retention-evidence-loading = Caricamento dei casi di prova...

admin-retention-evidence-manifest = Scarica manifesto

admin-retention-evidence-match = Tutti i segmenti corrispondono al manifest.

admin-retention-evidence-more = Carica più casi

admin-retention-evidence-reference = Riferimento al caso

admin-retention-evidence-select = Seleziona il segmento { $store } { $sequence } per la prova

admin-retention-evidence-selected = { $count } di 16 segmenti selezionati

admin-retention-evidence-status-changed = Checksum o metadati modificati

admin-retention-evidence-status-match = Verificato

admin-retention-evidence-status-unavailable = Non disponibile o illeggibile

admin-retention-evidence-title = Casi di prova

admin-retention-evidence-verify = Verificare le prove
