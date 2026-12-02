# Translation is awaiting native review.

admin-cache-title = Manutenzione della cache
admin-cache-help = Per impostazione predefinita, il contenuto delle email in cache scade dopo 60 giorni di inutilizzo. Aprire un messaggio scaduto ne scarica nuovamente il contenuto. Messaggi originali, bozze e contenuti locali protetti vengono conservati.
admin-cache-expiry = Durata dei messaggi in cache
admin-cache-orphans = Corpi senza riferimenti e recupero dello spazio
admin-cache-advanced = Limiti e pianificazione dei lotti
admin-cache-settings-help = Le modifiche seguono le normali politiche, convalide e registrazioni di controllo delle impostazioni amministrative.
admin-cache-expiry-enabled = Far scadere automaticamente i corpi dei messaggi in cache
admin-cache-retention-days = Giorni di inutilizzo prima della scadenza
admin-cache-expiry-status = Scadenza dei corpi in cache
admin-cache-expiry-result = Analizzati: { $scanned } · Riferimenti alla cache scollegati: { $detached } · Protetti: { $protected }
admin-cache-expiry-help = Sono idonei solo i corpi di cui è confermato il recupero da una casella di posta di origine. Scansioni e aggiornamenti delle intestazioni non rinnovano il periodo di inattività.
admin-cache-inspect = Ispeziona lo spazio della cache
admin-cache-inspect-help = Apri l’osservabilità del database per misurare i contenuti in cache, i corpi referenziati e le copie orfane.
admin-cache-no-status = Nessun lotto di scadenza è stato completato in questo processo del server.
admin-cache-settings-unavailable = Impossibile caricare le impostazioni della cache.
admin-cache-change-log = Cronologia della sincronizzazione
admin-cache-change-log-help = Per impostazione predefinita, i vecchi record delle modifiche scadono dopo 60 giorni. I client con token di sincronizzazione precedenti ricevono una risposta di risincronizzazione completa.
admin-cache-no-sources = Nessuna casella di posta connessa dispone attualmente di un percorso di recupero confermato. I contenuti protetti vengono conservati.
admin-cache-wal-recycled = Spazio WAL allocato riciclato; la pulizia può continuare.
admin-cache-wal-recovery = La pulizia attende il ripristino o il checkpoint del WAL. I dati in sospeso del giornale vengono conservati.

admin-cache-removed-payload = Contenuto della cache rimosso
admin-cache-oversized = Pulizia dei corpi grandi rinviata
admin-cache-change-removed = Voci della cronologia di sincronizzazione rimosse

admin-cache-parsed-copies = Copie del corpo analizzato rimosse
admin-cache-parsed-bytes = Dati del corpo analizzato rimossi
admin-cache-change-chunked = Stati di sincronizzazione ripuliti in blocchi

# Public static representations only; process-local counters.
admin-cache-assets-title = Cache RAM delle risorse statiche pubbliche
admin-cache-assets-clear = Svuota cache statica
admin-cache-assets-help = Conserva solo risorse pubbliche. Il budget copre i dati residenti propri, non le risposte in corso né la memoria totale del processo. La pagina iniziale e il service worker distribuiti possono restare in cache durante l’intervallo di riconvalida.
admin-cache-assets-clear-help = Lo svuotamento libera le voci conservate; le risposte attive terminano normalmente. Il precaricamento attivo può riempire nuovamente la cache. I contatori riguardano questo processo server.
admin-cache-assets-stale = Aggiornamento dei criteri non riuscito; resta attiva l’ultima configurazione applicata.
admin-cache-assets-applied = Configurazione applicata: { $time }
admin-cache-assets-resident = Dati propri / budget
admin-cache-assets-entries = Voci / limite
admin-cache-assets-file = Limite effettivo per file proprio
admin-cache-assets-loads = In esecuzione / limite; in coda / limite
admin-cache-assets-hits = Riscontri / caricamenti accettati / attese condivise
admin-cache-assets-evictions = Rimosse / scadute / troppo grandi
admin-cache-assets-failures = Rifiuti per occupazione / attività non riuscite
admin-cache-assets-preload = Modalità di precaricamento; conservate / ignorate

admin-cache-assets-encoded = Dati compressi / quota propria
admin-cache-assets-encoding-loads = File verificati / codifiche generate
admin-cache-assets-encoding-help = I file pubblici compressi condividono il budget della cache. Sono verificati rispetto ai byte originali; i file adattati possono essere codificati una volta durante un caricamento limitato. Posta, dati API e HTML privato sono esclusi.
admin-cache-prepared-title = Cache dei metadati di posta preparati
admin-cache-prepared-help = Solo metadati; ogni risposta richiede controlli aggiornati di origine e autorizzazione.
admin-cache-prepared-enabled = Abilita metadati preparati
admin-cache-prepared-budgetMiB = Budget RAM (MiB)
admin-cache-prepared-maxEntries = Massimo di pagine in cache
admin-cache-prepared-maxAccounts = Massimo di account
admin-cache-prepared-idleSeconds = Conservazione inattiva (secondi)
admin-cache-prepared-limits = I risultati trattenuti ed espulsi restano conteggiati. La memoria del parser, SQL e RSS è separata. I valori predefiniti non sono dimensionati per 10.000 utenti.
admin-cache-prepared-refresh = Dopo la pubblicazione, la politica salvata si applica prima della prossima preparazione idonea. La disattivazione invalida i candidati precedenti; aggiorna lo stato di questo processo.
admin-cache-prepared-refresh-status = Aggiorna stato
admin-cache-prepared-memory = RAM conteggiata / budget
admin-cache-prepared-residents = Pagine / limite; account / limite
admin-cache-prepared-work = Ammessi / 16; attivi / 2; in attesa
admin-cache-prepared-results = Riscontri / mancanze / costruzioni / espulsioni
admin-cache-prepared-seeds = Inizializzazioni / righe; errori di invalidazione
admin-cache-prepared-unknown = Non osservato
