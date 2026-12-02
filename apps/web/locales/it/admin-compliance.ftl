# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Conformità
compliance-title = Conformità
compliance-intro = I controlli di protezione dei dati in un unico posto: richieste sui dati, consenso ai cookie, conservazione e i registri che tiene. Ogni scheda descrive cosa si può configurare; stabilire se una configurazione soddisfi una determinata legge spetta all'operatore.
compliance-card-data-requests = Esporta e cancella i dati di un utente su richiesta, con il registro di ogni richiesta.
compliance-card-cookies = Inventario dei cookie, categorie, banner di consenso e registro dei consensi.
compliance-card-retention = Per quanto tempo ogni archivio conserva i dati, la pulizia giornaliera e la rotazione dei log.
admin-crumb-data-requests = Richieste sui dati
admin-crumb-cookies = Cookie
admin-crumb-retention = Conservazione
admin-crumb-breaches = Registro delle violazioni
admin-crumb-restrictions = Limitazioni
admin-crumb-processing-records = Registro dei trattamenti
admin-crumb-dpia = Valutazioni d'impatto
admin-crumb-erasure-coverage = Copertura della cancellazione
admin-crumb-encryption = Cifratura
admin-nav-restrictions = Limitazioni
admin-nav-consents = Consensi
admin-crumb-consents = Consensi
compliance-card-restrictions = Account con trattamento sospeso: applichi e revochi la limitazione indicando un motivo.
compliance-card-consents = Consenso per finalità, tasso di revoca, base giuridica ed esportazione del registro dei consensi.
compliance-tab-policy = Informativa
compliance-tab-processing-records = Registro dei trattamenti
compliance-tab-dpia = Valutazioni d'impatto
compliance-card-policy = Informativa sulla privacy e sui cookie generata dalla configurazione, con cronologia delle versioni.
compliance-card-processing-records = Attività di trattamento, destinatari e sub-responsabili, esportabili.
compliance-card-dpia = Registro delle valutazioni d'impatto sulla protezione dei dati con punteggio di rischio e date di riesame.
compliance-status-policy-missing = { $count } campi dell'operatore ancora vuoti
compliance-status-policy-pending = { $count } modifiche non ancora in una versione
compliance-status-policy-ok = La versione { $version } è aggiornata
compliance-status-records = { $activities } attività, { $processors } destinatari
compliance-status-dpia-due = { $count } valutazioni da riesaminare
compliance-status-dpia-suggested = { $count } valutazioni suggerite
compliance-status-dpia = { $count } valutazioni
compliance-cancel = Annulla
compliance-close = Chiudi
compliance-policy-intro = L'informativa sulla privacy e quella sui cookie sono redatte a partire dalle impostazioni attuali, dall'inventario dei cookie, dai limiti di conservazione e dalle classi di traffico in uscita. Può sostituire il testo di ogni sezione per lingua. Il testo descrive come è configurato questo server; stabilire se soddisfi una determinata legge spetta a Lei.
compliance-policy-status = Stato
compliance-policy-none = Non è ancora stata registrata alcuna versione.
compliance-policy-version = Versione { $version }, registrata il { $date }
compliance-policy-pending = { $count } impostazioni modificate dalla versione attuale:
compliance-policy-publish = Pubblica una nuova versione
compliance-policy-open = Apri la pagina pubblica
compliance-policy-md = Scarica Markdown
compliance-policy-published = Versione { $version } pubblicata.
compliance-policy-unchanged = Nulla è cambiato dalla versione attuale.
compliance-policy-required = Campi dell'operatore
compliance-policy-required-note = L'informativa non può indicarli al posto Suo. Finché non sono compilati, la pagina pubblica mostra un segnaposto.
compliance-policy-required-ok = Tutti i campi obbligatori dell'operatore sono compilati.
compliance-policy-options = Opzioni di pubblicazione
compliance-policy-preview = Anteprima e personalizzazioni
compliance-policy-preview-note = L'anteprima segue la configurazione attiva. La pagina pubblica mostra l'ultima versione registrata.
compliance-policy-document = Documento
compliance-policy-doc-privacy = Informativa sulla privacy
compliance-policy-doc-cookies = Informativa sui cookie
compliance-policy-language = Lingua
compliance-policy-overridden = Testo personalizzato
compliance-policy-needs = Richiede:
compliance-policy-override = Sostituisci testo
compliance-policy-override-label = Testo sostitutivo per questa lingua
compliance-policy-override-save = Salva testo
compliance-policy-override-remove = Usa il testo generato
compliance-policy-history = Cronologia delle versioni
compliance-policy-history-row = Versione { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = registrata automaticamente
compliance-policy-kind-published = pubblicata
compliance-policy-first = Prima versione.
compliance-records-intro = Le attività sono generate dalla configurazione (si disattivano insieme alla funzione che descrivono); aggiunga le proprie per i trattamenti che il server non può vedere. I sub-responsabili sono elencati a partire dalle classi di traffico in uscita più quelli che aggiunge.
compliance-records-activities = Attività di trattamento
compliance-records-processors = Destinatari e sub-responsabili
compliance-records-processors-note = Classi che raggiungono terze parti quando la funzione corrispondente è in uso. Aggiunga i nomi dei fornitori che utilizza.
compliance-records-name = Nome
compliance-records-source = Origine
compliance-records-generated = Generata
compliance-records-custom = Aggiunta da Lei
compliance-records-off = disattivata
compliance-records-actions = Azioni
compliance-records-enabled = Includi nelle esportazioni e nella vista utente
compliance-records-save = Salva
compliance-records-edit = Modifica
compliance-records-delete = Elimina
compliance-records-add-activity = Aggiungi attività
compliance-records-add-processor = Aggiungi sub-responsabile
compliance-records-export-csv = Esporta CSV
compliance-records-export-json = Esporta JSON
compliance-records-export-html = Esporta HTML
compliance-records-field-purpose = Finalità
compliance-records-field-legalBasis = Base giuridica
compliance-records-field-subjects = Categorie di persone
compliance-records-field-categories = Categorie di dati
compliance-records-field-recipients = Destinatari
compliance-records-field-transfers = Trasferimenti
compliance-records-field-retention = Conservazione
compliance-records-field-security = Misure di sicurezza
compliance-records-field-location = Ubicazione
compliance-records-field-safeguards = Garanzie
compliance-records-field-url = Collegamento
compliance-records-field-notes = Note
compliance-dpia-intro = Registri una valutazione d'impatto per una funzione o un'attività di trattamento: la descriva, assegni a ogni rischio un punteggio per probabilità e gravità, annoti cosa lo riduce e tenga traccia del riesame. Questo registro conserva la Sua valutazione; non stabilisce se sia necessaria.
compliance-dpia-suggested = Valutazioni suggerite
compliance-dpia-suggested-note = Queste funzioni sono attive e non hanno alcuna valutazione nel registro.
compliance-dpia-start = Inizia da un modello
compliance-dpia-feature-assistant = Assistente IA
compliance-dpia-feature-openTracking = Tracciamento delle aperture
compliance-dpia-feature-analytics = Analisi
compliance-dpia-register = Registro
compliance-dpia-empty = Nessuna valutazione.
compliance-dpia-title = Titolo
compliance-dpia-status = Stato
compliance-dpia-version = Versione
compliance-dpia-review-date = Data di riesame
compliance-dpia-due = Riesame in scadenza
compliance-dpia-overdue = Scaduta
compliance-dpia-new = Nuova valutazione
compliance-dpia-template = Modello
compliance-dpia-create = Crea
compliance-dpia-saved = Salvato.
compliance-dpia-status-draft = Bozza
compliance-dpia-status-review = In riesame
compliance-dpia-status-approved = Approvata
compliance-dpia-status-needs-prior-consultation = Richiede consultazione preventiva
compliance-dpia-template-generic = Generico
compliance-dpia-template-assistant = Assistente IA
compliance-dpia-template-email-tracking = Tracciamento delle e-mail
compliance-dpia-template-large-scale-monitoring = Monitoraggio su larga scala
compliance-dpia-template-new-processor = Nuovo responsabile
compliance-dpia-field-description = Descrizione del trattamento
compliance-dpia-field-purposes = Finalità
compliance-dpia-field-necessity = Necessità
compliance-dpia-field-proportionality = Proporzionalità
compliance-dpia-field-mitigations = Misure di mitigazione complessive
compliance-dpia-field-dpoOpinion = Parere del responsabile della protezione dei dati
compliance-dpia-field-consultation = Consultazione (persone consultate, autorità di controllo)
compliance-dpia-field-notes = Note
compliance-dpia-risks = Rischi
compliance-dpia-matrix = Matrice dei rischi, numeri dei rischi per probabilità e gravità
compliance-dpia-risk = Rischio
compliance-dpia-risk-description = Descrizione del rischio
compliance-dpia-likelihood = Probabilità
compliance-dpia-severity = Gravità
compliance-dpia-score = Punteggio
compliance-dpia-mitigations = Mitigazioni
compliance-dpia-residual-likelihood = Probabilità residua
compliance-dpia-residual-severity = Gravità residua
compliance-dpia-residual = Rischio residuo
compliance-dpia-add-risk = Aggiungi rischio
compliance-dpia-level-low = basso
compliance-dpia-level-medium = medio
compliance-dpia-level-high = alto
compliance-dpia-level-veryHigh = molto alto
compliance-dpia-attachments = Allegati (collegamenti o testo)
compliance-dpia-link-label = Etichetta
compliance-dpia-link-url = Collegamento
compliance-dpia-link-text = Testo
compliance-dpia-add-link = Aggiungi allegato
compliance-dpia-history-row = Versione { $version }: { $status } da { $by }, { $date }
compliance-dpia-export-html = Esporta HTML
compliance-dpia-export-json = Esporta JSON
compliance-card-breaches = Registri le violazioni dei dati personali, tenga traccia del termine di notifica e prepari la notifica all'autorità e il messaggio agli interessati.
admin-nav-breaches = Registro delle violazioni
compliance-card-encryption = Cosa è cifrato a riposo, come è stato verificato, la chiave del database e un controllo che può eseguire.

compliance-record-guide-step-0 = Descrivi il record

compliance-record-guide-step-1 = Documenta i dettagli

compliance-record-guide-step-2 = Recensione e salvataggio

compliance-record-guide-activity-0 = Descrivi una attività di elaborazione e perché la tua organizzazione la svolge.

compliance-record-guide-activity-1 = Registra a chi appartengono i dati che tratti, dove vengono inviati e per quanto tempo li conservi. Fai riferimento alle politiche in vigore nella tua organizzazione.

compliance-record-guide-activity-2 = Verificare l'attività prima di aggiungerla al registro. i campi di colore vengono visualizzati come scatole.

compliance-record-guide-processor-0 = Identificare il fornitore e il servizio che esegue per la tua organizzazione.

compliance-record-guide-processor-1 = Documenta le garanzie e collegamenti ai termini o alla documentazione sulla privacy del fornitore.

compliance-record-guide-processor-2 = Verificare i dettagli del fornitore prima di aggiungerli al registro. i campi di branco sono visualizzati come schede.

compliance-record-guide-name-activity = Utilizzare un titolo specifico, come la consegna di newsletter.

compliance-record-guide-name-processor = Inserisci il nome legale o registrato del fornitore.

compliance-record-guide-field-purpose = Spiegare perché il trattamento è necessario o cosa fa il fornitore.

compliance-record-guide-field-legalBasis = Ricordate la base giuridica che la vostra organizzazione ha stabilito per questa attività.

compliance-record-guide-field-subjects = Elenco dei gruppi di persone colpite, come i dipendenti o gli abbonati.

compliance-record-guide-field-categories = Elenco dei tipi di dati personali coinvolti, come indirizzi e-mail o identificatori di account.

compliance-record-guide-field-recipients = Identificare le squadre o le organizzazioni esterne che ricevono i dati.

compliance-record-guide-field-transfers = Descrive qualsiasi trasferimento internazionale e le garanzie applicabili.

compliance-record-guide-field-retention = Dare un periodo di ritenzione o l'evento che provoca la cancellazione.

compliance-record-guide-field-security = Descrivi misure come controlli di accesso, crittografia e registrazione di audit.

compliance-record-guide-field-location = L'elenco dove il fornitore procede o memorizza i dati.

compliance-record-guide-field-safeguards = Ricordate le garanzie contrattuali e tecniche che avete verificato.

compliance-record-guide-field-url = Fornire un link alla documentazione o ai termini del fornitore pertinenti.

compliance-record-guide-field-notes = Aggiungi contesto per le recensioni future, come il proprietario o la data di revisione.
