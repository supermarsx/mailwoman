# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Configurare per ogni dominio di posta come gli utenti si connettono e accedono.
domain-editor-create = Crea e configura
domain-editor-host = Host
domain-editor-port = Porta
domain-editor-tls = Sicurezza della connessione
domain-editor-implicit = TLS dall'inizio della connessione
domain-editor-no-tls = Nessuna cifratura
domain-editor-plaintext-warning = Questa connessione invia credenziali e posta senza cifratura del trasporto.
domain-editor-auth = Autenticazione
domain-editor-password = Password (Plain e Login)
domain-editor-oauth-unsupported = OAuth — non ancora supportato
domain-editor-private = Consenti indirizzi di rete privata per { $protocol }
domain-editor-enabled = Abilitato
domain-editor-disabled = Disabilitato
domain-editor-preferred = Preferito
domain-editor-mode = Modalità server: { $mode } (impostata per l'intero server)
domain-editor-reload = Ricarica la versione del server
domain-editor-enable = Abilita dominio
domain-editor-disable = Disabilita dominio
domain-editor-clear-preferred = Rimuovi dominio preferito
domain-editor-set-preferred = Imposta come dominio preferito
domain-editor-configure = Configura { $name }
domain-editor-upstream = Impostazioni di connessione
domain-editor-jmap = URL della sessione JMAP
domain-editor-mail-protocol = Protocollo della posta in arrivo
domain-editor-default = Usa l'impostazione predefinita del server
domain-editor-caldav-url = URL CalDAV
domain-editor-carddav-url = URL CardDAV
domain-editor-use-protocol = Configura { $protocol }
domain-editor-detect = Rileva le impostazioni di connessione
domain-editor-proposal = Impostazioni rilevate da { $source }. Verificarle prima di applicarle.
domain-editor-oauth-warning = Questo provider richiede OAuth, che non è supportato da questa configurazione della connessione. Questa proposta non può essere applicata.
domain-editor-apply-proposal = Usa la proposta nell'editor
domain-editor-discovery = Criterio di rilevamento
domain-editor-discovery-off = Disattivato
domain-editor-discovery-request = Rileva su richiesta dell'amministratore
domain-editor-signin = Criterio di accesso
domain-editor-policy-help = Inserire un modello di indirizzo per riga. Le regole della lista di blocco hanno la precedenza.
domain-editor-allowlist = Lista di autorizzazione
domain-editor-blocklist = Lista di blocco
domain-editor-preview = Verifica le modifiche
domain-editor-preview-error = Il server non ha fornito un'anteprima delle modifiche. Nulla è stato salvato.
domain-editor-saved = Dominio aggiornato.
domain-editor-aliases = Alias di dominio
domain-editor-aliases-help = Gli alias condividono la configurazione di questo dominio. I nomi utente vengono inviati all'upstream così come inseriti.
domain-editor-hosts = Associazioni degli host di accesso
domain-editor-hosts-help = I nomi utente senza dominio su questi host di accesso vengono estesi a questo dominio di posta.
domain-editor-add-aliases = Nuovo alias di dominio
domain-editor-add-hosts = Nuovo host di accesso
domain-editor-remove-mapping = Rimuovi { $value }
domain-editor-remove = Rimuovi
domain-editor-add = Aggiungi
domain-editor-review = Applicare le modifiche al dominio?
domain-editor-review-help = Le seguenti impostazioni di { $name } verranno modificate. Le impostazioni attuali del server restano in vigore fino all'applicazione.
domain-editor-apply = Applica modifiche
domain-editor-change-upstream = Impostazioni di connessione
domain-editor-change-settings = Criterio di rilevamento
domain-editor-change-allowlist = Lista di autorizzazione per l'accesso
domain-editor-change-blocklist = Lista di blocco per l'accesso
domain-editor-confirm-delete = Eliminare { $name }?
domain-editor-confirm-disable = Disabilitare { $name }?
domain-editor-confirm-switch = Scartare le modifiche non salvate e aprire un altro dominio?
domain-editor-confirm-reload = Scartare le modifiche non salvate e ricaricare?
domain-editor-continue = Continua
domain-editor-delete-help = L'eliminazione rimuove la configurazione e le associazioni di questo dominio. I domini in uso o contrassegnati come preferiti sono protetti, a meno che non si forzi esplicitamente l'eliminazione.
domain-editor-force = Forza l'eliminazione anche se questo dominio è preferito o ha account connessi
domain-editor-stale = Questo dominio è cambiato sul server. La bozza è stata conservata. Ricaricare la versione del server prima di riprovare.
domain-editor-none = Nessuno
domain-editor-private-summary = indirizzi privati consentiti
domain-editor-before = Prima
domain-editor-after = Dopo
domain-editor-diagnostics = Controlli di connessione e DNS
domain-editor-probe-help = I test usano le impostazioni di connessione salvate. Non vengono inviate credenziali di accesso né posta. Sono consentiti al massimo sei controlli al minuto.
domain-editor-save-before-probe = Applicare o scartare la bozza prima di testare le impostazioni salvate.
domain-editor-test-connection = Testa le connessioni salvate
domain-editor-test-dns = Controlla il DNS
domain-editor-probe-ran = Ultimo controllo della connessione: { $time }
domain-editor-no-endpoints = Non è configurato alcun endpoint specifico del dominio. Questo controllo non verifica l'impostazione predefinita del server.
domain-editor-reachable = Controllo della connessione superato
domain-editor-unreachable = Controllo della connessione non riuscito
domain-editor-tls-unavailable = Dettagli TLS del peer non disponibili
domain-editor-cert-expiry = Il certificato scade il { $date } (restano { $days } giorni).
domain-editor-capabilities = Funzionalità dichiarate
domain-editor-dns-absent = Non sono stati trovati record DNS corrispondenti.
domain-editor-srv-order = priorità { $priority }, peso { $weight }
domain-editor-blocked-title = Account bloccati da impostazioni di connessione mancanti
domain-editor-blocked-count = { $count } account richiedono la configurazione del dominio prima di poter accedere.
domain-editor-blocked-domain-count = { $count } account interessati
domain-editor-import-host = Server usato in precedenza: { $host }
domain-editor-upstream-choices = Origini JMAP configurate in precedenza
domain-editor-choose-upstream = Scegliere un'origine da verificare
domain-editor-back-list = Torna ai domini
domain-editor-pages = Pagine di configurazione del dominio
domain-page-overview = Panoramica
domain-page-connections = Connessioni e rilevamento
domain-page-policy = Criterio di accesso
domain-page-aliases = Alias di dominio
domain-page-hosts = Nomi host di accesso
domain-page-diagnostics = Diagnostica
domain-editor-overview-help = Aprire una pagina di configurazione per modificare connessioni, autenticazione, regole di accesso o associazioni di dominio. Ogni connessione ha un proprio editor dedicato.
domain-list-edit = Modifica
domain-list-clone = Clona
domain-clone-help = Copia connessioni, impostazioni di rilevamento e regole di accesso in un nuovo dominio disabilitato. Gli alias di dominio, i nomi host di accesso e l'assegnazione del dominio preferito restano all'originale. Verificare il nuovo dominio prima di abilitarlo.
domain-list-quick-add = Aggiunta rapida
domain-list-guided-add = Aggiunta guidata
domain-list-search = Cerca un dominio
domain-list-no-match = Nessun dominio corrisponde a questa ricerca.
domain-list-status = Stato
domain-list-connections = Connessioni
domain-list-actions = Azioni
domain-list-connections-enabled = Connessioni abilitate ({ $active } di { $total })
domain-list-actions-for = Azioni per { $name }
domain-policy-how-title = Come queste regole decidono l'accesso
domain-policy-how = Queste regole controllano l'accesso alle caselle di questo dominio. Il servizio di posta deve prima accettare le credenziali. Un dominio disabilitato rifiuta l'accesso; altrimenti prevale qualsiasi regola corrispondente della lista di blocco, anche se corrisponde anche una regola della lista di autorizzazione.
domain-policy-pattern-title = Modelli di indirizzo ed esempi
domain-policy-patterns = Inserire un indirizzo e-mail o un modello per riga. La corrispondenza ignora maiuscole e minuscole. Usare * per qualsiasi sequenza di caratteri: alice@example.com corrisponde a un solo indirizzo, *@example.com a quel dominio e sales*@example.com agli indirizzi che iniziano con sales. Sono semplici modelli con caratteri jolly, non espressioni regolari; ? non ha alcun significato speciale.
domain-policy-empty-title = Cosa significano le liste vuote
domain-policy-empty = Una lista di autorizzazione vuota non aggiunge restrizioni sugli indirizzi. Quando contiene una regola, un indirizzo deve corrispondere ad almeno una regola della lista. Una lista di blocco vuota non blocca altri indirizzi. Queste liste non aggirano mai gli account disabilitati o le altre protezioni di accesso.
domain-policy-alias-title = Alias e nomi utente senza dominio
domain-policy-alias = Gli indirizzi alias vengono confrontati usando il dominio principale: alice@alias.example viene verificato come alice@parent.example. I nomi utente senza dominio vengono estesi usando l'associazione dell'host di accesso configurata o il dominio preferito. Questi controlli dei criteri non cambiano il formato del nome di autenticazione configurato per il backend di posta.
domain-policy-limits-title = Ambito, salvataggio e risoluzione dei problemi
domain-policy-limits = Sono regole sugli indirizzi, non liste di autorizzazione per IP o nomi host, e non concedono l'accesso da amministratore. Verificare e applicare le modifiche per salvarle. Un rifiuto può comunque apparire come credenziali non valide quando i messaggi di rifiuto dettagliati sono disabilitati. Usare i log di accesso per distinguere il rifiuto per criterio da errori di provider, rete o autenticazione. Criterio per paese, restrizioni sull'IP di origine, rallentamento dei tentativi e autenticazione aggiuntiva restano controlli separati.
domain-alias-new = Aggiungi alias
domain-alias-edit = Modifica alias
domain-alias-clone = Clona alias
domain-alias-name = Dominio alias
domain-alias-editor-help = Gli alias ereditano la configurazione del dominio principale. Inserire il nome completo del dominio alias. La modifica rinomina l'alias in modo atomico; la clonazione crea un altro alias per lo stesso dominio principale.
domain-alias-forbidden = Non si dispone dell'autorizzazione per modificare gli alias di dominio.

domain-overview-accounts = Account connessi

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Apri le impostazioni degli allegati

domain-attachments-scope = Testa le regole del server salvato e del collegamento del dominio per { $domain }. Le sostituzioni delle singole cassette postali sono esterne a questa anteprima.

domain-login-test-address = Indirizzo della casella di posta

domain-login-test-address-invalid = Inserisci un indirizzo di casella di posta completo in questo dominio o uno dei suoi alias configurati.

domain-login-test-checking = Test di accesso…

domain-login-test-egress = Connessioni in uscita

domain-login-test-ews-grants = Controlla che bridge-ews sia approvato, abilitato e che gli sia concesso l'accesso sia alla rete che al backend dell'account.

domain-login-test-ews-missing = Il bridge EWS non è registrato. Un amministratore deve registrare bridge-ews, approvarlo e concedere l'accesso al backend dell'account e della rete prima di abilitarlo.

domain-login-test-ews-policy = Esaminare la politica EWS

domain-login-test-ews-register = Registra il bridge EWS

domain-login-test-ews-review = Controlla il bridge EWS, le autorizzazioni delle funzionalità della cassetta postale e l'accesso in uscita a Exchange. Chiedi a un amministratore se non hai accesso.

domain-login-test-failed = Il server { $protocol } non ha completato il controllo di autenticazione.

domain-login-test-features = Autorizzazioni delle funzionalità

domain-login-test-help = Controlla una password utilizzando l'upstream salvato per questo dominio. Verifica l'autenticazione crittografata IMAP, POP3, JMAP o EWS. Il controllo non crea alcun account o sessione Mailwoman e non salva alcuna password.

domain-login-test-password = Password a monte

domain-login-test-policy = L'autenticazione { $protocol } è stata rifiutata dalla politica attuale.

domain-login-test-rejected = Il server { $protocol } ha rifiutato le credenziali.

domain-login-test-run = Prova l'accesso

domain-login-test-success = Il server { $protocol } ha accettato le credenziali in { $ms } ms.

domain-login-test-timeout = Il server { $protocol } non ha risposto in tempo.

domain-login-test-title = Prova l'accesso a un account

domain-login-test-tls = { $protocol } non è riuscito a stabilire una connessione TLS attendibile.

domain-login-test-unavailable = Salva e abilita un backend di posta supportato per questo dominio prima di testarne l'accesso.

domain-login-test-unsupported = Questa configurazione { $protocol } non supporta il controllo della password protetta.
