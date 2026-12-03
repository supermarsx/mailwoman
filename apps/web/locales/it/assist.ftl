# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = Assistente IA
assist-heading = Assistente IA
assist-transcript-label = Conversazione con l'assistente IA
assist-proposed-action = Azione proposta
assist-outbox-note = Questo metterebbe un messaggio nella Posta in uscita. Non viene inviato nulla finché non lo si conferma lì.
assist-review-outbox = Controlla in Posta in uscita
assist-review = Controlla
assist-empty = Chiedere all'assistente IA di riassumere, scrivere bozze o trovare elementi. Può proporre azioni, ma la conferma spetta sempre all'utente.
assist-error = L'assistente IA non è riuscito a rispondere in questo momento.
assist-input-label = Scrivi all'assistente IA
assist-input-placeholder = Chiedi all'assistente IA…
assist-thinking = Elaborazione…
assist-ask = Chiedi

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Aiuto alla scrittura
assist-proofread-subject = Correggi l’oggetto
assist-apply-subject = Applica all’oggetto
assist-composer-toolbar = Strumenti di composizione
assist-tool-grammar = Correggi grammatica
assist-tool-rewrite = Riscrivi
assist-tool-tone = Adatta il tono
assist-tool-translate = Traduci
assist-toolarg-tone = Tono
assist-toolarg-translate = Lingua
assist-tone-neutral = Neutro
assist-tone-friendly = Cordiale
assist-tone-formal = Formale
assist-tone-concise = Conciso
assist-tone-assertive = Deciso
assist-busy = { $label }…
assist-composer-empty-error = Scrivere prima qualcosa.
assist-composer-error = L'assistente IA non è riuscito a completare l'operazione in questo momento.
assist-composer-decrypted-withheld = Non inviato all'assistente IA: questa bozza può contenere testo di un messaggio cifrato, e l'invio di contenuti decifrati non è consentito.
assist-suggested-edit = Modifica suggerita
assist-apply-draft = Applica alla bozza
assist-discard = Scarta

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Etichette suggerite
assist-apply-auto = Applica automaticamente
assist-apply-label = Applica { $label }
assist-remove-label = Rimuovi { $label }
assist-apply = Applica
assist-undo = Annulla

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Tieni premuto per dettare
assist-dictate-stop = Interrompi dettatura
assist-dictate-hold-text = Tieni premuto per dettare
assist-dictate-listening = ● In ascolto…
assist-dictate-endpoint-note = L'audio viene trascritto dall'endpoint dell'assistente IA.
assist-dictate-err = Errore di dettatura.
assist-transcribe-err = Impossibile trascrivere l'audio.
assist-mic-err = Microfono non disponibile.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Ricerca semantica
assist-semantic-note = Il testo della ricerca viene inviato all'endpoint dell'assistente IA per ordinare i risultati per significato.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Cosa può uscire da questo dispositivo
assist-left-1 = il testo del messaggio selezionato (oggetto + corpo) per la funzione scelta
assist-left-2 = l'host dell'endpoint a cui è stato inviato
assist-left-3 = mai: contenuto cifrato end-to-end (escluso per impostazione predefinita)
assist-left-4 = mai: allegati (esclusi per impostazione predefinita)
assist-left-5 = mai: le credenziali o altri account
assist-disclosure-off = L'assistente IA è disattivato. Nessun contenuto dei messaggi esce da questo dispositivo.
assist-disclosure-sentence = Quando si usa uno strumento dell'assistente IA, il testo del messaggio selezionato viene inoltrato a { $host }. { $excl } L'invio non è mai automatico: la conferma spetta sempre all'utente prima che qualcosa lasci la Posta in uscita.
assist-disclosure-excl-one = Non invia mai { $a }.
assist-disclosure-excl-two = Non invia mai { $a } né { $b }.
assist-disclosure-admin-allowed = L'amministratore ha consentito l'invio di contenuto cifrato e allegati.
assist-disclosure-autotag = L'etichettatura automatica è attiva: ogni volta che apri un messaggio, il suo oggetto e la sua anteprima vengono inviati a { $host } per suggerire etichette, senza che tu selezioni nulla.
assist-excluded-e2ee = contenuto cifrato end-to-end
assist-excluded-attachments = allegati

# -- Admin → AI assistant (deployment configuration) ------------------------------
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = Assistente IA

assist-settings-help = Scegli ciò che l'assistente può accedere e proporre.Tutte le azioni richiedono un'esame.Sono applicate le scadenze e i blocchi dell'amministratore.I profili del fornitore e i tavoli di condivisione dei dati sono gestiti dal tuo amministratore.

assist-setting-instructions = Istruzioni Assistente

assist-setting-instructions-help = Le tue preferenze per il tono, il flusso di lavoro e le risposte. fino a 8,000 dei personaggi. Le istruzioni vengono inviate al vostro fornitore configurato.

assist-setting-includeMessageContext = Condividi le previsioni del messaggio selezionato

assist-setting-includeMessageContext-help = Permettere soggetti, inviatori e previsioni selezionate per raggiungere il fornitore configurato.I soggetti e gli allegati sono esclusi da questa interfaccia.

assist-setting-contextLimit = Messaggio di Previsioni per richiesta

assist-setting-contextLimit-help = Limitare il numero di messaggi di previsioni inviati per richiesta, da 1 a 50.

assist-setting-historyLimit = Articolo precedenteCambiamenti per risposta

assist-setting-historyLimit-help = Include fino a 30 trasferimenti precedenti all'interno dello stesso account e del confine della cartella. Zero disabilita la storia. Clear chat rimuove la storia di questa sessione.

assist-setting-allowSearch = Trova e apri messaggi

assist-setting-allowSearch-help = Offri la ricerca dei messaggi, apri i messaggi e elenca le cartelle. i risultati della ricerca rimangono nella tua casella postale fino a quando non li selezioni esplicitamente come contesto.

assist-setting-allowArchive = Suggerimento dove archiviare messaggi

assist-setting-allowArchive-help = Permette azioni di archiviazione e la strategia di contesto AI in Smart Archive. Disabilitato per default. destinazioni AI richiedono sempre conferma.

assist-setting-allowSettings = Suggerimento di modifiche alle mie impostazioni

assist-setting-allowSettings-help = Permette i cambiamenti esaminati a un limitato set di preferenze di lettura, apparenza e Smart Archive.L'assistente non può concedere autorizzazioni o cambiare controlli di sicurezza.

assist-setting-allowIndexing = Riparazione mailbox

assist-setting-allowIndexing-help = Permette una ristrutturazione confermata dell'indice di ricerca locale di questa casella di posta in modalità motore. Questo può richiedere tempo; non carica e-mail a un fornitore di AI o ristrutturano gli indizi di altri utenti.

assist-setting-allowTriggers = Regole di automazione

assist-setting-allowTriggers-help = Eseguire le regole di prompt abilitate manualmente o su posta elettronica in arrivo mentre lo spazio di lavoro assistente è aperto. i risultati sono proposte; i trigger non applicano mai le azioni automaticamente.

assist-setting-archiveInstructions = Archiviare le istruzioni

assist-setting-archiveInstructions-help = Spiega come organizzi la posta. La strategia di contesto dell’IA combina queste istruzioni con le regole del mittente applicabili e le anteprime dei messaggi correlati. Le cartelle predefinite non vengono mai suggerite come destinazioni.

assist-setting-archiveRules = Regole di dominio e di spedizione

assist-setting-archiveRules-help = Aggiungi istruzioni per tutti gli inviatori, un messaggero esatto, o un dominio esatto. regole di matching consentite si applicano in ordine di lista, dopo le istruzioni generali.

assist-setting-triggers = Regole di automazione

assist-setting-triggers-help = Ogni trigger inizia disabilitato. le regole di posta di arrivo funzionano solo mentre questo spazio di lavoro è aperto, al massimo una volta per cooldown. Se più si incontrano un arrivo, la prima regola disponibile funziona. le regole di arrivo si ferma mentre una risposta è in corso. le azioni devono sempre essere riviste.

assist-archive-rule = Regola di archivazione

assist-rule-enabled = Abilitato

assist-rule-match = Il match

assist-match-all = Tutti gli inviatori

assist-match-sender = Indirizzo esatto del messaggero

assist-match-domain = Dominio di messaggistica esatta

assist-rule-pattern = Indirizzo o dominio

assist-rule-prompt = istruzioni

assist-remove-rule = Rimuovere la regola

assist-add-archive-rule = Aggiungi regola di archiviazione

assist-rule-default-prompt = Preferisce la cartella utilizzata per i messaggi correlati.

assist-trigger-name = Nome della regola

assist-trigger-event = Correndo quando

assist-trigger-manual = Correre manualmente

assist-trigger-incoming = Arriva il nuovo mail

assist-trigger-cooldown = Attesa tra le corse (minuti)

assist-add-trigger = Aggiungi un trigger veloce

assist-trigger-default-name = Nuova regola di automazione

assist-trigger-default-prompt = Raccogliere questi messaggi e proporre qualsiasi utile ulteriore passo.

assist-save-rules = Salva le regole

assist-invalid-rules = Verificare i campi di regole, ID unici e limiti prima di risparmiare.

assist-action-unavailable = Questa azione non è disponibile, disabilitata dalla politica o ha parametri invalidi.

assist-action-completed = Richiesta elaborata dalla tua casella di posta. Verifica la lista dei messaggi per i cambiamenti. Azioni di archiviazione completate hanno un controllo Undo.

assist-search-opened = I risultati della ricerca sono pronti nella tua casella di posta. Selezionare i messaggi nel picker di contesto prima di condividerli con l'assistente.

assist-index-completed = Il ristrutturazione dell’indice è finita: { $indexed } messaggi indesiderati, { $failed } fallito di

assist-run-trigger = Correre { $name }

assist-dismiss-result = Risultati di dismissione

assist-review-action-title = Recensione azione assistente

assist-review-action-help = Verificare l'output e i parametri esatti qui sotto. Confirmare esegue questa azione utilizzando le autorizzazioni della scheda di posta. Il contenuto di posta elettronica può influenzare le suggerimenti; verificare il destinazione e i messaggi colpiti.

assist-confirm-action = conferma azione

assist-action-failed = L'azione non poteva essere completata. può non essere disponibile, bloccato, o appartiene a una scatola postale che è cambiata.

assist-include-context = Il contesto è stato selezionato ({ $count })

assist-clear-chat = Conversazione chiara

assist-stop = Stop alla risposta

assist-context-picker = Il contesto di comunicazione ({ $count } selezionato )

assist-context-picker-help = Scegli gli argomenti e le previsioni dalla lista corrente della casella di posta o dai risultati della ricerca.Solo gli articoli selezionati sono condivisi.I corpi e gli allegati sono esclusi.

assist-tools-title = Strumenti e autorizzazioni disponibili

assist-tool-enabled = Permesso con la revisione

assist-tool-disabled = Disabilità in settori

assist-setting-enabled = Permette di assistere

assist-setting-enabled-help = Aprire o spegnere l'Assistente per la scheda postale. puoi spostarlo indietro dall'Apocalisse.

assist-enable-section = Aiuto di

assist-enable-help = Torna il Assistente indietro per usarlo e vedere le sue impostazioni.

assist-index-status = Indice di ricerca: { $documents } Documenti / { $messages } messaggi indesiderabili. { $busy }

assist-index-busy = Una ristrutturazione è in corso.

assist-index-idle = Nessuna ristrutturazione è in corso.

assist-tool-drafts-create = Creare un progetto per la revisione

assist-tool-mail-search = Messaggi di ricerca

assist-tool-mail-read = Apri un messaggio

assist-tool-folders-list = Elenco dei miei cartelloni

assist-tool-mail-archive = Messaggi di archivio

assist-tool-mail-smartArchive = Smart archivio messaggi

assist-tool-settings-list = Mostra preferenze supportate

assist-tool-settings-set = Cambiare preferenze

assist-tool-index-status = Scopri il mio indice di ricerca

assist-tool-index-rebuild = Ristrutturare il mio indice di ricerca

assist-tool-triggers-list = Mostra i miei trigger rapidi

assist-tool-triggers-run = Fai un trigger veloce

assist-review-messages = Messaggi colpiti: { $count }

assist-review-current-value = Valore attuale: { $value }

assist-review-new-value = Nuovo valore: { $value }

assist-review-draft-help = Questo apre un progetto nel compositore. rivedere i destinatari e il contenuto prima di inviare.

assist-review-parameters = Parametri di azione esatti

assist-share-result = Continua con questi risultati

assist-share-result-help = Continuate a condividere questi risultati con il vostro fornitore configurato. i risultati di ricerca e messaggi includono soggetti limitati, inviatori e previsioni. nessuna ulteriore azione viene eseguita senza revisione.

assist-trigger-wait = Questo trigger è in attesa del suo intervallo minimo o della risposta corrente per finire.

assist-turn-context = I contenuti di contesto selezionati per questa volta: { $count }

assist-turn-disclosure = Cosa è stato condiviso per questa risposta

assist-turn-withheld = Ristrutturato dalla porta

assist-tab-general = Chat e privacy

assist-tab-permissions = Cosa può fare

assist-tab-archive = Archiviare

assist-tab-admin-policy = Politica di implementazione

assist-tab-profiles = Produttori, attribuzioni e limiti

assist-limits-title = Richiesta e token budget

assist-limits-help = Zero significa illimitato. Cinque ore di finestre utilizzano buckets UTC fissati; settimane di ripristino lunedì alle 00:00 UTC. entrambi i profili e i limiti utente si applicano. i tokens includono input e output. le richieste riservano input stimato più il permesso di risposta pianificato; l'uso del fornitore mancante o i flussi abbandonati rimanono quella prenotazione. i clienti di abbonamento ufficiali non eseguono la copia di risposta: il maggior numero di escessi viene caricato in seguito e può superare un bilancio. questi budget sono separati dai permessi di assunzione del fornitore.

assist-limits-invalid = Verifica il limite di richiesta e di token integrali e il limite di output positivo.

assist-limit-requestsPerMinute = Richieste al minuto

assist-limit-requestsPer5h = Richieste per 5 ore

assist-limit-requestsPerWeek = Richieste per settimana

assist-limit-tokensPer5h = Chat tokens per 5 ore

assist-limit-tokensPerWeek = Toccano i token per settimana

assist-limit-maxOutputTokens = Toccato di massima produzione per risposta

assist-usage-title = Profilo e utilizzo

assist-usage-refresh = Rifresco utilizzo

assist-usage-unavailable = L'uso non può essere caricato per questa casella postale.

assist-usage-profile = Il profilo assegnato: { $profile }

assist-usage-deployment = Predefinito dell'installazione

assist-usage-unlimited = Illimitata

assist-usage-assist-requests-minute = Chiediamo questo minuto: { $used } / { $limit }Ritorno { $reset }.

assist-usage-assist-requests-fivehour = Richiedi questa finestra di 5 ore: { $used } / { $limit }Ritorno { $reset }.

assist-usage-assist-requests-week = Le richieste di questa settimana: { $used } / { $limit }Ritorno { $reset }.

assist-usage-assist-tokens-fivehour = I token utilizzati o riservati in questa finestra di 5 ore: { $used } / { $limit }Ritorno { $reset }.

assist-usage-assist-tokens-week = I tokens utilizzati o riservati questa settimana: { $used } / { $limit }Ritorno { $reset }.

assist-streaming-toggle = Il flusso risponde quando arriva

assist-chat-new-title = Nuovo chat

assist-chat-new = Nuovo chat

assist-chat-float = Il flusso o il reattach chat

assist-chat-tabs = Conversazioni assistenti

assist-chat-rename = Rinomina { $name }

assist-chat-rename-short = Rinominare

assist-chat-close = vicino { $name }

assist-chat-title = Titolo Conversazione

assist-chat-save-title = Salva il titolo

assist-chat-history = Storia del chat privato

assist-chat-reopen = Riaprire

assist-chat-delete-history = Eliminare la conversazione salvata

assist-chat-history-help = La storia è crittografata su questo dispositivo e scappata in questa casella di posta. { $days } Chiudere una scheda mantiene la conversazione salata.

assist-chat-loading-history = Apertura di chat privato storia...

assist-chat-tab-limit = Chiudere una scheda di conversazione prima di aprire un'altra. il tuo limite è { $count } Il TABS.

assist-history-unavailable = Impossibile salvare o aprire la cronologia privata. La conversazione resta in memoria e non ne viene salvata alcuna copia in chiaro.

assist-agent-settings-title = Tutte le attività e l'approvazione

assist-agent-admin-allows-bypass = Il tuo amministratore consente di sfuggire alla conferma delle azioni che hai permesso.

assist-agent-admin-forbids-bypass = Il tuo amministratore richiede conferme di azione. non puoi superare questa restrizione.

assist-agent-admin-allows-destructive = Il tuo amministratore ti consente di abilitare strumenti di assistenza distruttiva.

assist-agent-admin-forbids-destructive = Rimuovere e disattivare gli strumenti di assistenza a fogli vuoti sono disattivati dal vostro amministratore.

assist-agent-active = Modalità di agente: { $steps } di { $max } I risultati degli strumenti consentiti possono essere condivisi con il tuo fornitore configurato.

assist-agent-review-mode = Modalità di chat: le proposte aspettano la tua recensione. Attivare il modo Agente nelle Impostazioni per flussi di lavoro a più passi limitati.

assist-agent-next-step = Continuare il flusso di lavoro di agente con i risultati degli strumenti

assist-agent-limit = L'agente ha raggiunto il limite di azione-staggio configurato. iniziare una nuova richiesta per continuare.

assist-agent-stop = Stop al flusso di lavoro dell'agente

assist-agent-stopped = Un’azione già in corso può finire; nessuna ulteriore azione inizierà.

assist-selection-changed = Messaggi selezionati: { $count }

assist-empty-review-opened = La conferma della cartella della mailbox è aperta.Niente viene impetito fino a quando non conferma il suo numero attuale e il suo risultato.

assist-empty-completed = La funzione nativa di mappa-empty è finita. verifica la casella postale per il risultato finale.

assist-unsubscribe-one-click = La richiesta di un clic di disannuncio della lista è riuscita.

assist-unsubscribe-draft = Un disegno di non iscrizione è aperto nel compositore. rivedere e inviarlo utilizzando i controlli normali Outbox.

assist-unsubscribe-reader = Questo elenco richiede conferma sul suo sito web.Il lettore del messaggio è aperto; utilizzare i controlli di Non iscriversi per rivedere il link.

assist-review-destructive = Questa azione può spostare i messaggi nel Cestino o eliminarli definitivamente quando si svuotano determinate cartelle. Controlla con attenzione i messaggi interessati e la richiesta di conferma.

assist-review-unsubscribe = La destinazione di non iscrizione viene letta dai dati della casella di posta autenticata del messaggio. le richieste di un clic utilizzano il proxy dell'app. Un'iscrizione basata su posta apre un progetto per voi per inviare.

assist-tool-mail-related = Trova messaggi correlati da questo messaggero

assist-tool-mail-move = Trasferire messaggi in una cartella

assist-tool-mail-markRead = Messaggi di marcatura letti o non letti

assist-tool-mail-delete = Rimuovere i messaggi a Trash

assist-tool-mail-unsubscribe = Non iscriversi utilizzando questo messaggio

assist-tool-selection-set = Selezionare messaggi specifici

assist-tool-selection-all = Selezionare tutti i messaggi nella visualizzazione corrente

assist-tool-selection-clear = Selezione messaggio chiaro

assist-tool-folders-empty = Spezzare una cartella con conferma nativa

assist-tool-outbox-list = Scopri il mio outbox

assist-setting-streaming = Mostra le risposte quando arrivano

assist-setting-streaming-help = Apri questo per visualizzare ogni risposta quando è completa.

assist-setting-chatHistory = Mantenere la storia del chat privato

assist-setting-chatHistory-help = Salva conversazioni completate nel codificato dispositivo privato valvola. rimuovere questo rimuove la storia salata per questa casella di posta. non c'è alcun fallback di archiviazione del testo.

assist-setting-chatHistoryDays = Mantenere la storia del chat per (giorni)

assist-setting-chatHistoryDays-help = Mantenere la storia di conversazione crittografata per 1 per 3,650 giorni di inattività.

assist-setting-maxChatTabs = Cattura aperta all’improvviso

assist-setting-maxChatTabs-help = Permettete 1 a 20 schede di conversazione indipendenti. chiudere una scheda ferma la sua risposta in attesa e mantiene la storia salata quando è attivata.

assist-setting-allowDictation = Il messaggio di chat

assist-setting-allowDictation-help = La transcrizione del server richiede ancora la capacità di dittatura della porta assegnata; il riconoscimento del discorso del browser segue il permesso del browser microphone.

assist-setting-allowFloating = Aprire chat in una finestra separata

assist-setting-allowFloating-help = Utilizzare la finestra di spazio di lavoro disattivato esistente dell'app, con lo stesso tema, il confine dell'account e lo stato di conversazione.

assist-setting-agentMode = Lavorare attraverso più passaggi

assist-setting-agentMode-help = Continuare un flusso di lavoro limitato utilizzando i risultati degli strumenti consentiti. i risultati possono essere condivisi automaticamente con il provider configurato. le azioni richiedono ancora conferma a meno che sia l'amministratore che le politiche utente non consentano esplicitamente di scappare.

assist-setting-skipConfirmations = Chiedere meno spesso l’approvazione

assist-setting-skipConfirmations-help = Require il permesso dell'amministratore e il modo Agente. Questo scrive solo la revisione dell'assistente. i diritti della posta elettronica, le restrizioni dell'amministratore, i controlli di invio, la conferma di scadenza della cartella e la revisione di non iscrizione sono ancora applicabili.

assist-setting-allowDelete = Trasferimento dei messaggi a Trash e foglie vuote

assist-setting-allowDelete-help = Gli strumenti di eliminazione dell’assistente richiedono l’autorizzazione dell’amministratore. I messaggi eliminati vengono spostati nel Cestino e l’azione si può annullare come di consueto. Quando si svuota una cartella, vengono comunque mostrati il conteggio e la conferma dell’eliminazione definitiva.

assist-setting-allowOrganize = Movi, segna e seleziona i messaggi

assist-setting-allowOrganize-help = Permette di muoversi, segnalare la lettura o non leggere, selezionando messaggi specifici, selezionandone la visualizzazione corrente e selezionandona. I argomenti di massa sono legati a 50 I dati espliciti.

assist-setting-allowUnsubscribe = Aiuta a disabbonarsi dalle mailing list

assist-setting-allowUnsubscribe-help = Derive disabscribe destinazioni da un messaggio di lista titoli. un clic va attraverso il proxy app; metodi basati su posta aprire un disegno, e metodi di sito web utilizzando recensione link del lettore.

assist-setting-allowDraft = Scrivere progetti di email

assist-setting-allowDraft-help = Il testo proposto da assistente è aperto nel compositore normale.L'assistente non presenta mai un progetto per l'invio.

assist-setting-allowOutbox = Verifica messaggi cheudati

assist-setting-allowOutbox-help = Leggi il status di presentazione limitato e gli oggetti.Questo strumento non può rilasciare, ritirare, cancellare o inviare messaggi di ritorno.

assist-setting-allowReadBody = Leggi il testo con approvazione

assist-setting-allowReadBody-help = Quando si esamina una azione di messaggio di lettura, includere fino a 12,000 I personaggi del server-held testo plain nel suo risultato. Il parziamento di contesto selezionato e i tetti dei dati della porta sono ancora applicabili. Il contenuto decrypted client-only non è catturato.

assist-setting-agentMaxSteps = azioni su richiesta

assist-setting-agentMaxSteps-help = Dopo 1 a 20 passi di azione per richiesta, si ferma.Un nuovo richiesto esplicito inizia con un nuovo limite.

assist-subscription-title = Linea di iscrizione

assist-subscription-help = Connetti la tua assegnazione tramite il cliente ufficiale assegnato. i limiti del piano del fornitore sono separati dai bilanci di applicazione di Mailwoman.

assist-subscription-codex = ChatGPT / Codice di abbonamento

assist-subscription-claude = Il codice di Claude attraverso il codice di Claude

assist-subscription-own-account = Il tuo account autentico

assist-subscription-connected = collegato come { $account }.

assist-subscription-disconnected = Non è collegata alcuna assegnazione autenticata.

assist-subscription-client-unavailable = Il cliente ufficiale non è disponibile o non autenticato. verifica il tuo profilo assegnato e approvato eseguibile con il tuo amministratore.

assist-subscription-failed = La connessione di abbonamento non potrebbe essere aggiornata. controllare il profilo assegnato e il cliente, poi rinfrescare.

assist-subscription-device-help = Apri la pagina di iscrizione ufficiale e inserisci il codice del dispositivo.L'app verifica la completazione fino a quando il codice non scade.

assist-subscription-open-login = Apertura ufficiale di sign-in

assist-subscription-expires = Il codice di dispositivo scade { $date }.

assist-subscription-window = { $percent }Il % utilizzato nel { $minutes }-minuta di finestra fornitore. reset { $reset }.

assist-subscription-claude-token-help = Eseguire il clavato setup-token nel proprio terminale autenticato, quindi inserire il risultato setup token. Si crittografano sul server, non vengono mai restituiti, e rimossi da questa input dopo la presentazione.

assist-subscription-setup-token = Il codice di Claude Setup

assist-subscription-connect = Connettersi con la sottoscrizione

assist-subscription-refresh = Riflessione di connessione

assist-subscription-disconnect = Sconnetti la tua abbonamento

assist-subscription-disconnect-title = Disconnettersi questa assegnazione?

assist-subscription-disconnect-help = Rimuove soltanto le credenziali isolate e l’accesso in sospeso per questo utente e questo profilo. L’utente può riconnettersi in seguito.

assist-stats-title = A. Attività e prestazioni

assist-stats-help = Mostra conteggi e tendenze delle richieste. Queste statistiche non includono il contenuto dei messaggi, le richieste all’assistente o le sue risposte.

assist-stats-loading = Lo studio di statistiche...

assist-stats-unavailable = I dati non sono disponibili. cercare di rinfrescare.

assist-stats-window = Ultimo { $days } I richieste attivi riflettono solo questo processo server.

assist-stats-accounting = Tutte le token utilizzano rispettivamente l'uso o le riserve stimate. Le richieste stimate identificano l'ultima. I percentuali di rallentamento sono i limiti superiori del bucket histogram.

assist-stats-empty = Nessuna richiesta in questo periodo.

assist-stats-profiles = I profili più attivi

assist-stats-users = Gli utenti più attivi

assist-stats-tokens = Totale token

assist-stats-requests = Richieste

assist-stats-completed = Completata

assist-stats-errors = Errori

assist-stats-cancelled = Annullata

assist-stats-blocked = Bloccato

assist-stats-active = Attivo in questo processo

assist-stats-inputTokens = Introduzione token

assist-stats-outputTokens = Toccano di uscita

assist-stats-estimatedRequests = Richieste di utilizzo stimate

assist-stats-latencyMeanMs = La Latenza

assist-stats-latencyP50Ms = P50 latenza (sulla connessione)

assist-stats-latencyP95Ms = P95 latenza (sulla connessione)

assist-review-unsubscribe-target = Recensione di metodo di non iscrizione: { $method }Se questo destinazione cambia, l’azione viene rifiutata.

assist-stats-latency-tail = oltre 10 minuti

assist-stats-profile = Profilo

assist-stats-user = Utente

assist-goal-title = Obiettivi e compiti

assist-goal-help = Eseguire catene di azione limitate con le tue autorizzazioni esistenti. obiettivi riposati o ripristinati richiedono un resumo. Stop previene le fasi successive; un cambiamento nella casella di posta in volo può finire.

assist-goal-objective = obiettivo

assist-goal-start = Inizio obiettivo

assist-goal-pause = Sospendi

assist-goal-resume = Riprendi

assist-goal-cancel = Cancellare il obiettivo

assist-goal-progress = { $turns } Il modello si trasforma { $steps } tentativi di azione; { $retries } Ritorno

assist-goal-tasks = La catena di compiti

assist-goal-activity = Sottoscrizione attività

assist-goal-activity-help = Aczioni e risultati registrati da host. ragionamento modello privato non viene mai visualizzato o memorizzato qui.

assist-goal-saved = Obiettivi salvati

assist-goal-storage-error = Il cripto di archiviazione degli obiettivi non è disponibile. progresso è disponibile solo mentre questo spazio di lavoro rimane aperto.

assist-goal-source-error = È necessario un'autorità di posta e di archiviazione verificata per salvare questo obiettivo.

assist-goal-retrying = Rimuovere la richiesta di modello interrotta

assist-task-dependencies = Dopo di: { $tasks }

assist-config-title = Preimpostazioni

assist-tool-todo-list = Tutte le attività di target

assist-tool-todo-plan = Pianificare una catena di compiti

assist-tool-todo-update = Aggiornare un compito

assist-tool-goal-status = Leggi il progresso obiettivo

assist-setting-configurations = personalizzare un presetto

assist-setting-configurations-help = Scegli come il Assistente risponde e quali azioni consentite può utilizzare.

assist-setting-activeConfiguration = Presetto in uso

assist-setting-activeConfiguration-help = Scegli un pre-settamento integrato o uno che hai personalizzato.

assist-goal-status-running = In esecuzione

assist-goal-status-waiting-permission = In attesa di approvazione

assist-goal-status-paused = Sospeso

assist-goal-status-blocked = Bloccato; rivedere o rinnovare richiesto

assist-goal-status-completed = Completata

assist-goal-status-cancelled = Annullata

assist-goal-status-limited = Limiti raggiunti

assist-task-status-pending = In sospeso

assist-task-status-running = In corso

assist-task-status-completed = Completata

assist-task-status-blocked = Bloccato

assist-goal-event-started = Obiettivo iniziato o ripreso

assist-goal-event-turn = Il modello turno inizia

assist-goal-event-review = Attività in attesa di approvazione

assist-goal-event-tool = L’azione tentata

assist-goal-event-retry = Modello richiesta retra

assist-goal-event-paused = Obiettivo riposo

assist-goal-event-blocked = Obiettivo bloccato o declinato

assist-goal-event-completed = Obiettivo completato

assist-goal-event-cancelled = Obiettivo cancellato

assist-goal-event-limited = Il limite stabilito raggiunto

assist-setting-agentGoals = Lavorare verso un obiettivo

assist-setting-agentGoals-help = Continuare gli obiettivi attivi fino a quando non si raggiunge il limite completo, bloccato, bloccato o configurato.

assist-setting-agentPersistence = Risparmio degli obiettivi per riprendere più tardi

assist-setting-agentPersistence-help = Mantenere il limite di obiettivo e il status di compito nel storage del browser crittografato. obiettivi ripristinati richiedono sempre un resume esplicito.

assist-setting-activitySummaries = Mostra progressi e azioni completate

assist-setting-activitySummaries-help = Mostra azioni e risultati registrati da host, senza ragionamento del modello privato.

assist-setting-allowTaskTools = Pianificazione e tracciamento dei compiti

assist-setting-allowTaskTools-help = Permettere piani di lavoro riveduti, catene di dipendenza, aggiornamenti di compiti e domande di progresso. Questo non concede permissioni di posta elettronica.

assist-setting-agentGoalMaxTurns = Chiedi per obiettivo

assist-setting-agentGoalMaxTurns-help = Permetti 1 per 100 Modello richieste per obiettivo, comprese le richieste fallite. Il default: 20.

assist-setting-agentGoalMaxRetries = Ritorno per obiettivo

assist-setting-agentGoalMaxRetries-help = Permetti 0 per 3 Ritorno di richieste di modello fallito. Le mutazioni di Mailbox non vengono mai automaticamente ritirate. Il default: 1.

assist-setting-agentGoalRetentionDays = Mantenere gli obiettivi salvati per (giorni)

assist-setting-agentGoalRetentionDays-help = Mantenere gli obiettivi crittografati per 1 per 3650 giorni di Il default: 30.

assist-config-help = Un pre-set stabilisce lo stile di risposta e le azioni che l'Assistente può utilizzare all'interno delle tue autorizzazioni.

assist-config-active = Presetto in uso

assist-config-edit = Precedente Edito

assist-config-copy = Copia e personalizza

assist-config-copy-name = { $name } Copia

assist-config-delete = Rimuovere il presetto

assist-config-preset-help = I pre-setti in costruzione sono leggibili solo. copiare uno per personalizzarlo.

assist-config-name = Il nome presetto

assist-config-mode = Come funziona

assist-config-mode-chat = Chat e recensione di ogni azione

assist-config-mode-agent = Lavorare attraverso più passaggi

assist-config-personality = Rispondi stile

assist-config-personality-balanced = Bilanciata

assist-config-personality-concise = Conciso

assist-config-personality-friendly = Cordiale

assist-config-personality-analytical = analitici

assist-config-personality-custom = Istruzioni personalizzate

assist-config-instructions = Le istruzioni per questo presetto

assist-config-profile = Il profilo del fornitore

assist-config-profile-help = Questa riferimento non modifica il tuo fornitore assegnato dall'amministratore o i suoi limiti di accesso.

assist-config-profile-unresolved = Il profilo di riferimento non è stato verificato qui.

assist-config-confirmation = conferma azione

assist-config-confirm-policy = Utilizzare approvazioni default

assist-config-confirm-always = Chiedi sempre conferma

assist-config-tools = Azioni consentite

assist-config-tools-mail = Messaggi e progetti

assist-config-tools-folders = Folders e selezione

assist-config-tools-preferences = Impostazioni e manutenzione della ricerca

assist-config-tools-tasks = Testi e automazione

assist-config-tool-confirmation = Chiedi l’approvazione

assist-config-tool-confirmation-label = Approvazione per { $tool }

assist-config-preset-chat = Chat

assist-config-preset-triage = Triathlon

assist-config-preset-drafting = Progetto

assist-config-preset-research = Ricerca

assist-config-preset-organizing = organizzare

assist-translate-message = Traduci il messaggio con l’IA
assist-translate-message-share = La traduzione condivide l’oggetto e il testo del messaggio con il fornitore di IA configurato.
assist-translate-message-unavailable = Il testo del messaggio non è disponibile. Riprova dopo il caricamento del messaggio.
assist-translate-message-withheld = Le regole di condivisione attuali impediscono al fornitore di IA di ricevere questo messaggio.

assist-automatic-translation = Traduzione con IA
assist-setting-autoTranslateMessages = Traduci automaticamente i messaggi all’apertura
assist-setting-autoTranslateMessages-help = Attiva l’opzione per tradurre i messaggi aperti nella lingua dell’app. Se la condivisione è consentita, l’oggetto e il corpo vengono inviati al fornitore di IA configurato.
