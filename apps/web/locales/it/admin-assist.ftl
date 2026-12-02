# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = Assistente IA
assist-admin-intro = L'assistente IA invia contenuti della posta all'endpoint IA configurato qui quando un utente usa uno dei suoi strumenti: la bozza per gli strumenti di scrittura, oggetto e anteprima del messaggio aperto per la chat e, per la ricerca semantica, il testo cercato e oggetto e corpo di alcuni risultati. Finché l'etichettatura automatica è concessa, oggetto e anteprima di ogni messaggio che un utente apre vengono inviati a ogni apertura, senza che l'utente lo chieda. Non può inviare, eliminare o accettare posta. I contenuti cifrati end-to-end e gli allegati vengono trattenuti a meno che tu non li consenta qui sotto.
assist-admin-load-unreadable = La configurazione memorizzata dell'assistente IA non può essere letta: la sua chiave API non si apre con la chiave di questo server (MW_SERVER_KEY). È stata salvata con un'altra chiave o è stata modificata. L'assistente IA è disattivato. Compilare il modulo, inclusa la chiave API, e salvare per sostituirla.
assist-admin-load-error = Impossibile caricare la configurazione dell'assistente IA. Il salvataggio è disattivato per non sovrascrivere la configurazione memorizzata.
assist-admin-status-running = L'assistente IA è in esecuzione. Le richieste vanno a { $host }.
assist-admin-status-running-pending = L'assistente IA è in esecuzione con la configurazione con cui è stato avviato il server. Le modifiche salvate hanno effetto al riavvio del server.
assist-admin-status-off = L'assistente IA è disattivato. Ogni richiesta all'assistente IA viene rifiutata.
assist-admin-status-pending = L'assistente IA non è in esecuzione. La configurazione salvata ha effetto al riavvio del server.
assist-admin-status-local-program-not-allowed = L'assistente IA non è in esecuzione. Il programma configurato { $program } non è elencato in MW_ASSIST_LOCAL_PROGRAMS sul server, quindi il server non lo ha avviato.
assist-admin-status-no-endpoint = L'assistente IA è attivo ma non in esecuzione perché non è configurato alcun endpoint utilizzabile.
assist-admin-stop = Ferma subito l'assistente IA
assist-admin-stop-note = L'arresto ha effetto immediato per tutti gli utenti e viene mantenuto dopo i riavvii.
assist-admin-resume = Attiva l'assistente IA
assist-admin-resume-note = Se il server è stato avviato con l'assistente IA disattivato, l'attivazione ha effetto al riavvio del server.
assist-admin-kill-error = Impossibile modificare l'attivazione dell'assistente IA.
assist-admin-endpoint = Endpoint
assist-admin-endpoint-note = È il server a contattare questo endpoint, mai i browser. Le modifiche hanno effetto al riavvio del server.
assist-admin-kind = Tipo di endpoint
assist-admin-kind-none = Nessuno
assist-admin-kind-open-ai-compatible = Compatibile con OpenAI
assist-admin-kind-anthropic = Anthropic
assist-admin-kind-local-process = Programma locale
assist-admin-local-program-enable = Perché l'assistente IA esegua un programma su questo server, impostare MW_ASSIST_LOCAL_PROGRAMS sul percorso assoluto del programma nell'ambiente in cui si avvia il server (separare più percorsi con virgole), quindi riavviare il server.
assist-admin-local-program-note = Il server avvia questo programma per ogni richiesta all'assistente IA e gli passa la richiesta sullo standard input, compreso il testo del messaggio selezionato dall'utente. Legge la risposta dallo standard output del programma. Si possono scegliere solo i programmi elencati in MW_ASSIST_LOCAL_PROGRAMS sul server.
assist-admin-local-program = Programma
assist-admin-local-program-unlisted = { $program } (non elencato)
assist-admin-local-program-unlisted-note = Questo programma non è elencato in MW_ASSIST_LOCAL_PROGRAMS, quindi il server non lo esegue e non lo accetterà al salvataggio. Scegliere un programma elencato o un altro tipo di endpoint.
assist-admin-local-program-required = Scegliere il programma da eseguire.
assist-admin-local-args = Argomenti, uno per riga
assist-admin-local-args-note = Ogni riga viene passata al programma come un argomento. Non viene usata alcuna shell.
assist-admin-base-url = URL di base
assist-admin-base-url-required = Inserire l'URL di base dell'endpoint, che inizi con http:// o https://.
assist-admin-api-key = Chiave API
assist-admin-api-key-stored = È memorizzata una chiave. Il server non la mostra di nuovo.
assist-admin-api-key-replace = Sostituisci la chiave API
assist-admin-api-key-replace-placeholder = Lasciare vuoto per mantenere la chiave memorizzata
assist-admin-api-key-remove = Rimuovi la chiave memorizzata
assist-admin-api-key-keep = Mantieni la chiave memorizzata
assist-admin-api-key-remove-pending = La chiave memorizzata verrà rimossa al salvataggio.
assist-admin-chat-model = Modello di chat
assist-admin-embed-model = Modello di embedding
assist-admin-stt-model = Modello di trascrizione vocale
assist-admin-model = Modello
assist-admin-anthropic-version = Versione API
assist-admin-max-tokens = Token massimi per risposta
assist-admin-default-placeholder = Predefinito del server
assist-admin-grants = Funzioni
assist-admin-grants-note = Si possono usare solo le funzioni selezionate qui.
assist-admin-cap-summarize = Riassunto
assist-admin-cap-draft = Bozza e riscrittura
assist-admin-cap-grammar = Grammatica
assist-admin-cap-dictation = Dettatura
assist-admin-cap-search-semantic = Ricerca semantica
assist-admin-cap-auto-tag = Etichettatura automatica
assist-admin-cap-recap = Riepilogo
assist-admin-cap-assistant = Chat con l'assistente IA
assist-admin-ceilings = Limiti sui dati
assist-admin-ceilings-note = Questi limiti si applicano a ogni richiesta, qualunque sia la funzione.
assist-admin-accounts = Id degli account la cui posta può essere inviata, uno per riga
assist-admin-accounts-note = Se non è elencato alcun account, nessun contenuto di posta viene inviato all'endpoint.
assist-admin-folders = Id delle cartelle a cui limitare l'invio, uno per riga
assist-admin-folders-note = Se non è elencata alcuna cartella, sono consentite tutte le cartelle degli account elencati.
assist-admin-allow-e2ee = Consenti l'invio di contenuto cifrato end-to-end
assist-admin-allow-attachments = Consenti l'invio di allegati
assist-admin-save = Salva configurazione
assist-admin-saved = Salvato.
assist-admin-saved-pending = Salvato. La modifica ha effetto al riavvio del server.
assist-admin-save-error = La configurazione non è stata salvata.
assist-admin-save-not-allowed = La configurazione non è stata salvata perché il server non consente questo programma. Si possono usare solo i programmi elencati in MW_ASSIST_LOCAL_PROGRAMS.

assist-admin-unavailable = questo server non offre le impostazioni dell'assistente IA.
assist-admin-off = Disattivato
assist-admin-kind-help = Dove il server invia le richieste all'assistente IA; Nessuno disattiva l'endpoint senza fermare l'assistente.
assist-admin-kind-help-no-local = Dove il server invia le richieste all'assistente IA. Si può scegliere un programma locale quando MW_ASSIST_LOCAL_PROGRAMS ne elenca uno dove il server si avvia.
assist-admin-base-url-help = L'indirizzo dell'API dell'endpoint; obbligatorio per un endpoint compatibile con OpenAI, facoltativo per Anthropic.
assist-admin-api-key-help = Solo scrittura: il server la memorizza cifrata e non la mostra più; cambiando il tipo o l'URL di base la chiave memorizzata viene eliminata.
assist-admin-chat-model-help = Il modello usato per riassunti, bozze e chat; se vuoto usa il valore predefinito del server.
assist-admin-embed-model-help = Il modello usato per la ricerca semantica; se vuoto usa il valore predefinito del server.
assist-admin-stt-model-help = Il modello usato per la dettatura; se vuoto usa il valore predefinito del server.
assist-admin-model-help = Il modello Anthropic; se vuoto usa il valore predefinito del server.
assist-admin-anthropic-version-help = L'intestazione anthropic-version inviata con ogni richiesta; se vuota usa il valore predefinito del server.
assist-admin-max-tokens-help = La risposta più lunga richiesta; se vuoto usa il valore predefinito del server.
assist-admin-local-args-label = Argomenti
assist-admin-accounts-label = ID degli account di cui si può inviare la posta
assist-admin-accounts-none = Nessun account: non viene inviato alcun contenuto della posta.
assist-admin-folders-label = ID delle cartelle a cui limitare l'invio
assist-admin-folders-none = Nessuna cartella: ogni cartella degli account elencati.
assist-admin-allow-e2ee-help = Disattivato trattiene da ogni richiesta il contenuto cifrato end-to-end.
assist-admin-allow-attachments-help = Disattivato trattiene da ogni richiesta gli allegati.
assist-admin-rate-heading = Limite di frequenza
assist-admin-rate-group-help = Richieste al minuto che ogni account può inviare all'endpoint dell'assistente IA; una ricerca semantica può contare fino a 33 richieste. Il server legge questo valore all'avvio; se MW_ASSIST_RATE_LIMIT_PER_MIN è impostata, prevale su di esso.
assist-admin-rate-unavailable = Questo server non offre ancora il limite di frequenza nella console; si imposta con MW_ASSIST_RATE_LIMIT_PER_MIN dove il server si avvia.
assist-admin-rate-limit = Richieste al minuto
assist-admin-rate-limit-help = 0 significa nessun limite. Al massimo 10000.
assist-admin-rate-none = 0 (nessun limite)
assist-admin-stop-title = Fermare l'assistente IA per tutti?
assist-admin-stop-body = Da ora ogni richiesta all'assistente IA viene rifiutata, per ogni utente, finché non viene riattivato. La configurazione viene mantenuta.
assist-admin-stopped-done = L'assistente IA è fermo.
assist-admin-resumed-done = L'assistente IA è attivato.
assist-profiles-title = Profili del provider
assist-profiles-intro = Un profilo è un endpoint di un provider IA con modello, chiave API e opzioni di richiesta. Assegna un profilo all'intera installazione, a un dominio o a un singolo utente. Senza un profilo assegnato si usa l'endpoint qui sopra. Ogni richiesta di un profilo passa dai controlli sugli indirizzi in uscita: un profilo non può raggiungere un indirizzo privato o locale a meno che quell'indirizzo non sia concesso qui sotto.
assist-profiles-loading = Caricamento dei profili…
assist-profiles-empty = Nessun profilo per ora.
assist-profiles-col-name = Nome
assist-profiles-col-provider = Provider
assist-profiles-col-endpoint = Endpoint
assist-profiles-col-model = Modello
assist-profiles-col-key = Chiave API
assist-profiles-col-egress = Accesso agli indirizzi
assist-profiles-col-actions = Azioni
assist-profiles-key-stored = Memorizzata
assist-profiles-key-none = Nessuna
assist-profiles-egress-granted = Indirizzo locale concesso
assist-profiles-egress-public = Solo indirizzi pubblici
assist-profiles-test = Prova profilo
assist-profiles-test-running = Prova in corso…
assist-profiles-test-ok-in = Risposta in { $duration }.
assist-profiles-test-failed-after = Non riuscita dopo { $duration }: { $reason } { $detail }
assist-profiles-edit = Modifica
assist-profiles-delete = Elimina
assist-profiles-delete-confirm = Eliminare { $name }? Gli utenti assegnati a questo profilo perdono l'assistente IA finché non viene assegnato loro un altro profilo.
assist-profiles-cancel = Annulla
assist-profiles-add = Aggiungi profilo
assist-profiles-new-title = Nuovo profilo
assist-profiles-edit-title = Modifica { $name }
assist-profiles-preset = Preimpostazione
assist-profiles-verified-mock = Provato con una simulazione locale di questo formato di richiesta, non con il servizio reale del provider.
assist-profiles-unverified = Non provato. Verifica l'endpoint e il nome del modello con il provider, poi usa Prova profilo.
assist-profiles-name = Nome
assist-profiles-endpoint = URL dell'endpoint
assist-profiles-needs-grant = Questo endpoint si trova su questa macchina o nella rete locale. Le richieste a { $destination } vengono rifiutate finché non viene concesso in Endpoint locali.
assist-profiles-model = Modello
assist-profiles-api-key = Chiave API
assist-profiles-key-stored-help = Una chiave è memorizzata. Lascia vuoto il campo per mantenerla, oppure digita una nuova chiave per sostituirla. La chiave memorizzata non viene mai mostrata.
assist-profiles-remove-key = Rimuovi la chiave memorizzata
assist-profiles-options = Opzioni di richiesta
assist-profiles-options-help = Lascia vuoto un campo per usare il valore predefinito del provider. Il limite di tempo copre l'intera richiesta, dalla connessione all'ultima parola della risposta; il valore predefinito è 60000 ms.
assist-profiles-max-tokens = Token massimi della risposta
assist-profiles-temperature = Temperatura (da 0 a 2)
assist-profiles-timeout = Limite di tempo (ms)
assist-profiles-save = Salva profilo
assist-profiles-assign-title = Chi usa quale profilo
assist-profiles-assign-help = Un valore per un utente prevale su quello per il suo dominio, che prevale sul valore predefinito dell'installazione, a meno che un valore più ampio sia bloccato. Un utente assegnato a un profilo che non esiste più non ha l'assistente IA; le sue richieste non vengono inviate altrove.
assist-profiles-assign-unavailable = Questo server non offre ancora l'assegnazione dei profili.
assist-profiles-default = Predefinito dell'installazione
assist-profiles-default-none = Nessuno (usa l'endpoint qui sopra)
assist-profiles-default-lock = Bloccato: domini e utenti non possono usare un altro profilo
assist-profiles-default-save = Salva predefinito
assist-profiles-default-saved = Il predefinito dell'installazione è salvato.
assist-profiles-assign-ids = ID dei profili per le tabelle sottostanti: { $ids }
assist-profiles-assign-label = Profilo del provider IA
assist-profiles-by-domain = Per dominio
assist-profiles-by-user = Per utente
assist-profiles-grants-title = Endpoint locali
assist-profiles-grants-help = Un profilo può raggiungere un indirizzo di loopback o della rete locale (Ollama, LM Studio, vLLM) solo se host e porta esatti sono elencati qui. Gli indirizzi link-local e dei metadati cloud non possono mai essere concessi. Aggiungerne o rimuoverne uno richiede di confermare che è Lei.
assist-profiles-grants-empty = Nessun endpoint locale concesso.
assist-profiles-grant-destination = Host e porta
assist-profiles-grant-note = Nota
assist-profiles-grant-add = Concedi
assist-profiles-grant-remove = Rimuovi { $destination }
assist-profiles-error-egress-refused = l'indirizzo non è consentito (concedilo in Endpoint locali se è suo)
assist-profiles-error-timeout = il limite di tempo è scaduto
assist-profiles-error-connect = non è stato possibile stabilire una connessione
assist-profiles-error-unauthorized = il provider ha rifiutato la chiave API
assist-profiles-error-not-found = endpoint o modello non trovato
assist-profiles-error-rate-limited = è stato raggiunto il limite di frequenza del provider
assist-profiles-error-rejected = il provider ha rifiutato la richiesta
assist-profiles-error-upstream = il provider ha segnalato un errore
assist-profiles-error-bad-response = la risposta non era nel formato previsto
assist-profiles-error-declined = il provider ha rifiutato di rispondere
assist-profiles-error-unsupported = questo profilo non può farlo

assist-profiles-tab-profiles = Profili del provider

assist-profiles-tab-assignments = Utente e dominio

assist-profiles-tab-limits = Politiche e limiti degli utenti

assist-profiles-tab-egress = Endpoint locali

assist-user-profiles-title = Associare gli utenti con i profili del fornitore

assist-user-profiles-help = Selezionare un utente e un profilo di fornitore nominato.Locchi di implementazione e di dominio sono ancora applicabili.Rimuovere un'assegnazione per ereditare la scelta di implementazione o di dominio.

assist-user-limits-title = Richiesta per utente e limiti di token

assist-user-limits-help = Imposta le politiche di utilizzo individuali per un utente. entrambi questi limiti e i limiti del profilo del fornitore condiviso si applicano. La implementazione e i blocchi di dominio rimangono autorizzati.

assist-user-directory-unavailable = Il directory degli utenti non è disponibile con le tue attuali autorizzazioni. Inserisci l'ID esatto del account se sei autorizzato a gestire le sue impostazioni.

assist-policy-user = account utente

assist-policy-profile = Provvigionario profilo

assist-policy-locked = Un blocco di implementazione o di dominio controlla la politica di questo utente. cambia quella politica prima di salvare un utente.

assist-profile-missing = Il profilo non è disponibile ({ $id })

assist-profile-selection-invalid = Scegli un profilo disponibile o il punto di scadenza.

assist-user-policy-saved = La politica è stata salvata per { $user }.

assist-user-policy-removed = Rimuovere il supermercato per { $user }.

assist-user-policy-save = Salvare la politica utente

assist-user-policy-remove = Rimuovere il override

assist-user-policy-remove-title = Rimuovere il supermercato per { $user }?

assist-user-policy-remove-help = L’utente erediterà la politica di implementazione o di dominio. i dati della loro casella di posta sono invariati.

assist-user-policy-empty = Non vengono memorizzate sovrapposti utente individuali.

assist-user-limits-summary = Richiesta individuale e politica token

assist-profile-include-usage = Richiesta di streaming token utilizzo

assist-profile-include-usage-help = Solo quando questo fornitore supporta OpenAI stream_options.include_usage. i numeri riportati dal fornitore sostituiscono le prenotazioni stimate dopo una risposta completa.

assist-profile-discover-models = Scopri i modelli

assist-profile-discover-models-help = Leggi i ID del modello utilizzando il punto finale di questo profilo salvato e la chiave salvata.Salva i cambiamenti del punto finale prima.Si può sempre inserire un modello manualmente.

assist-profile-capabilities = Capacità di Preset: { $capabilities }

assist-profile-documentation = Documentazione del fornitore

assist-profile-transcription-model = Modello di Dittrazione (opzionale)

assist-profile-transcription-help = Configurare solo se il fornitore supporta audio/transcrizioni compatibili con OpenAI. L'API di messaggi antropico non fornisce una dittatura.

assist-profile-api-version = Versione di Azure API (opzionale)

assist-profile-anthropic-version = Versione di API antropica (opzionale)

assist-profile-auth-mode = Autenticazione e fatturazione

assist-profile-auth-api = chiave API / punto di fine locale

assist-profile-subscription-help = Utilizza un cliente ufficiale non modificato approvato dall'amministratore. Ogni profilo è collegato a un account con credenziali isolati; che l'utente connette la propria iscrizione nelle impostazioni AI. Nessun rimborso di fatturazione API viene utilizzato.

assist-profile-subscription-program = Il cliente approvato eseguibile (calea assoluta)

assist-profile-subscription-home = - Direttore di base di credito privato (calea assoluta)

assist-profile-subscription-owner = Il nome del proprietario ID

assist-profiles-tab-statistics = Statistiche
