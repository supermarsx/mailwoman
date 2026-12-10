# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Account della casella
linked-accounts-primary = Account di accesso
linked-accounts-unavailable = Non disponibile
linked-accounts-title = Caselle collegate
linked-accounts-description = Accedi a un'altra casella mantenendo il suo accesso principale. Ogni casella conserva le proprie preferenze, identità, firme, cartelle e bozze.
linked-accounts-add = Collega una casella
linked-accounts-address = Nome utente o indirizzo email
linked-accounts-password = Password
linked-accounts-name = Nome visualizzato (facoltativo)
linked-accounts-verify-help = Verifica le credenziali della casella. Se questo account richiede un secondo fattore, completalo nel passaggio successivo. Il suo accesso principale resta invariato.
linked-accounts-fields-required = Inserisci un nome utente e una password. Mantieni il nome visualizzato facoltativo sotto i 129 caratteri.
linked-accounts-submit = Verifica e collega
linked-accounts-cancel = Annulla
linked-accounts-disabled = Il collegamento delle caselle è disattivato dalle policy del suo account.
linked-accounts-limit = Ha raggiunto il numero massimo di caselle collegate consentito dalle policy.
linked-accounts-reauth = L'accesso a questa casella è scaduto. Rinnova l'accesso per continuare a usarla.
linked-accounts-unlink = Scollega casella
linked-accounts-unlink-confirm = Conferma scollegamento
linked-accounts-open = Apri casella
linked-accounts-unlink-help = Rimuove l'accesso tramite il suo account principale. Non elimina la casella né i suoi messaggi.
linked-accounts-switch-failed = Impossibile aprire la casella. La casella precedente non è stata sostituita silenziosamente.
linked-accounts-changed = Il suo accesso è cambiato. Riapri le caselle collegate prima di continuare.
linked-accounts-factor-title = Verifica questa casella
linked-accounts-factor-help = Completa il secondo fattore della casella collegata. Il suo accesso principale non cambia.
linked-accounts-error = Impossibile completare la richiesta della casella. Riprova dopo aver controllato l'account e la connessione.
linked-accounts-failed-reason = La richiesta della casella non è stata completata. { $reason }
linked-accounts-switch-failed-reason = Impossibile aprire la casella. { $reason }
linked-accounts-unlink-failed = Impossibile scollegare la casella. { $reason }
linked-accounts-renew-gone = Questa casella non è più collegata.
linked-accounts-enrollment-required = Configura il secondo fattore richiesto accedendo separatamente a quella casella, poi riprova a collegarla.
linked-accounts-password-change-required = Cambia la password di questa casella tramite il suo accesso, poi riprova a collegarla.
linked-accounts-challenge-expired = La verifica è scaduta. Ricomincia il collegamento della casella.
linked-accounts-use = Usa le caselle collegate
linked-accounts-use-help = Consenti l'accesso alle sue caselle collegate quando l'amministratore lo permette. Disattivandolo non elimini i collegamenti né le relative caselle.
linked-accounts-primary-preference = Passa al suo account principale per modificare questa preferenza.
linked-accounts-backend-unsupported = Le caselle collegate supportano attualmente account nativi IMAP, POP3 ed EWS verificati. Gli account proxy e SSO non sono supportati.
linked-accounts-verification-required = Completa la verifica dell'accesso, poi riprova.
linked-accounts-retry = Riprova
linked-accounts-first = Principale
linked-accounts-first-help = Si apre per prima dopo l'accesso
linked-accounts-set-first = Imposta { $address } come principale
linked-accounts-set-first-short = Imposta come principale
linked-accounts-unread = { $count ->
    [one] { $count } messaggio non letto
   *[other] { $count } messaggi non letti
}
linked-accounts-first-fallback = La sua casella principale non è più disponibile, quindi si è aperto il suo account di accesso.
linked-accounts-restore-fallback = La casella aperta prima del ricaricamento della pagina non è più collegata o è disattivata, quindi si è aperto il suo account di accesso.
linked-accounts-moved = { $name } spostata in posizione { $position } di { $total }.
linked-accounts-drag = Trascina per riordinare
linked-accounts-reorder-help = Trascina una casella dalla maniglia per cambiare l'ordine. L'ordine è lo stesso su ogni dispositivo.
linked-accounts-move-handle = Riordina { $name }
linked-accounts-reorder-keys = Premi Alt e la freccia su o giù per spostare questa casella.
linked-accounts-rename = Rinomina { $address }
linked-accounts-rename-short = Rinomina…
linked-accounts-nickname = Soprannome (lo vede solo Lei)
linked-accounts-nickname-for = Soprannome per { $address }
linked-accounts-nickname-invalid = Usa al massimo { $max } caratteri, senza caratteri di controllo o di direzione del testo.
linked-accounts-nickname-failed = Impossibile salvare il soprannome. Riprova.
linked-accounts-primary-mailbox = Casella principale
linked-accounts-primary-mailbox-for = { $address } è la sua casella principale
linked-accounts-expired = Accesso scaduto
linked-accounts-renew = Rinnova accesso
linked-accounts-renew-tooltip = Accesso scaduto — rinnova
linked-accounts-renew-for = L'accesso a { $address } è scaduto. Rinnova l'accesso
linked-accounts-renew-title = Rinnova l'accesso a { $name }
linked-accounts-renew-help = Accedi di nuovo a questa casella. Il collegamento resta com'è: stesso soprannome, ordine e scelta della casella principale.
linked-accounts-renew-submit = Rinnova accesso
linked-accounts-renew-done = Accesso a { $name } rinnovato.
linked-accounts-renew-mismatch = Questo accesso appartiene a un'altra casella. Accedi con la casella per cui è stato creato questo collegamento.
linked-accounts-renew-password-rejected = La password non è stata accettata. Controllala e riprova.
linked-accounts-renew-password-only = Inserisci la password per { $address }. Il collegamento resta com'è: stesso soprannome, ordine e scelta della casella principale.
linked-accounts-renew-other-name = Accedi con un nome diverso
linked-accounts-renew-unreachable = Il server della casella non è raggiungibile, quindi la password non è stata verificata. Riprova più tardi.
linked-accounts-renew-limit = Troppi tentativi di rinnovo di questa casella. Attendi qualche minuto e riprova.
linked-accounts-renew-credential-rejected = Il server della casella non accetta più la password salvata. Potrebbe essere stata cambiata.
linked-accounts-renew-factor = Questa casella usa la verifica in due passaggi, quindi l'accesso non può rinnovarsi da solo. Rinnovalo qui alla scadenza.
linked-accounts-renew-zero-access = La modalità zero-access è attiva, quindi il server non conserva la password di questa casella. Rinnova l'accesso qui alla scadenza.
linked-accounts-renew-policy = L'amministratore non consente di salvare le password delle caselle, quindi rinnova l'accesso qui alla scadenza.
linked-accounts-renew-unsupported = Questo tipo di casella non può rinnovare da solo il proprio accesso. Rinnovalo qui alla scadenza.
linked-accounts-store-help = La password della casella è conservata cifrata su questo server, così l'accesso si rinnova da solo e sopravvive ai riavvii. Non viene mai mostrata di nuovo né inviata al browser. Le caselle con verifica in due passaggi si rinnovano accedendo di nuovo alla scadenza dell'accesso.
linked-accounts-store-zero-access = La modalità zero-access è attiva, quindi questo server non conserva la password della casella. Rinnova l'accesso alla scadenza.
linked-accounts-store-policy = L'amministratore non consente di salvare le password delle caselle. Rinnova l'accesso alla scadenza.
linked-accounts-open-for = Apri { $address }
linked-accounts-unlink-for = Scollega { $address }
linked-accounts-unlink-title = Scollegare { $address }?
linked-accounts-renew-revoked = Le sessioni di questa casella sono state chiuse, quindi il suo accesso non si rinnova più da solo finché non accedi di nuovo qui.
linked-accounts-empty = Nessuna casella collegata. Collegane una per aprirla dal selettore delle caselle senza uscire.
linked-accounts-avatar-change = Cambia avatar
linked-accounts-avatar-change-for = Cambia l'avatar di { $name }
linked-accounts-avatar-title = Avatar
linked-accounts-avatar-kind = Tipo di avatar
linked-accounts-avatar-letter = Lettera
linked-accounts-avatar-icon = Icona
linked-accounts-avatar-letter-label = Lettera
linked-accounts-avatar-letter-help = Uno o { $max } caratteri. Lascia vuoto per mostrare le iniziali.
linked-accounts-avatar-letter-invalid = Usa al massimo { $max } caratteri, senza spazi né caratteri nascosti.
linked-accounts-avatar-icon-choose = Icona
linked-accounts-avatar-background = Sfondo
linked-accounts-avatar-background-lower = lo sfondo
linked-accounts-avatar-letter-colour = Colore della lettera
linked-accounts-avatar-icon-colour = Colore dell'icona
linked-accounts-avatar-default = Predefinito
linked-accounts-avatar-auto = Automatico
linked-accounts-avatar-auto-note = Colore automatico: { $ratio }:1 rispetto allo sfondo, conforme a WCAG AA.
linked-accounts-avatar-contrast-ok = Contrasto { $ratio }:1 rispetto allo sfondo, conforme a WCAG AA.
linked-accounts-avatar-contrast-low = Contrasto basso: { $ratio }:1 rispetto allo sfondo. WCAG AA richiede 4,5:1.
linked-accounts-avatar-use-auto = Usa automatico
linked-accounts-avatar-reset = Reimposta
linked-accounts-avatar-save = Salva
linked-accounts-avatar-failed = Impossibile salvare l'avatar. Riprova.
linked-accounts-avatar-icon-briefcase = Valigetta
linked-accounts-avatar-icon-office = Edificio per uffici
linked-accounts-avatar-icon-laptop = Portatile
linked-accounts-avatar-icon-team = Squadra
linked-accounts-avatar-icon-store = Negozio
linked-accounts-avatar-icon-chart = Grafico
linked-accounts-avatar-icon-house = Casa
linked-accounts-avatar-icon-heart-home = Casa con un cuore
linked-accounts-avatar-icon-family = Famiglia
linked-accounts-avatar-icon-person = Persona
linked-accounts-avatar-icon-smile = Sorriso
linked-accounts-avatar-icon-star = Stella
linked-accounts-avatar-icon-lock = Lucchetto
linked-accounts-avatar-icon-shield = Scudo
linked-accounts-avatar-icon-eye-off = Occhio nascosto
linked-accounts-avatar-icon-key = Chiave
linked-accounts-avatar-icon-gear = Ingranaggio
linked-accounts-avatar-icon-crown = Corona
linked-accounts-avatar-icon-wrench = Chiave inglese
linked-accounts-avatar-icon-bolt = Fulmine
linked-accounts-avatar-icon-inbox = In arrivo
linked-accounts-avatar-icon-receipt = Ricevuta
linked-accounts-avatar-icon-bell = Campana
linked-accounts-avatar-icon-cart = Carrello
linked-accounts-avatar-icon-plane = Aereo
linked-accounts-avatar-icon-school = Scuola
linked-accounts-go-to = Vai al profilo: { $address }
linked-accounts-go-to-short = Vai al profilo

linked-settings-inheritance-title = Eredita preferenze dell’account principale
linked-settings-inheritance-help = I gruppi selezionati usano i valori dell’account principale senza una modifica locale. Scelte locali e criteri amministrativi hanno priorità. Temi, firme, credenziali e ID delle cartelle non vengono ereditati.
linked-settings-inherited = Ereditato dall’account principale
linked-settings-primary-title = Gestito dall’account di accesso
linked-settings-primary-help = Questa sezione gestisce l’account di accesso. Passa all’account principale per configurarla. Le preferenze della casella restano separate.
linked-settings-primary-open = Apri impostazioni dell’account principale

linked-login-title = Accesso diretto
linked-login-inherit = Usa impostazione amministratore
linked-login-allow = Consenti accesso diretto
linked-login-block = Solo accesso collegato
linked-login-enforced = Gestito dall’amministratore

linked-accounts-preload = Precarica le caselle collegate
linked-accounts-preload-help = Mantiene in memoria cartelle e messaggi recenti delle caselle collegate per passare più rapidamente. Anche la cache della posta deve essere attiva.

provider-oauth-title = Connessione al provider
provider-oauth-help = Collega questa casella a Microsoft Graph o Gmail API con la registrazione della tua applicazione. Un amministratore deve prima abilitare il bridge. Autorizza lo stesso indirizzo della casella.
provider-oauth-provider = Provider
provider-oauth-client-id = ID client dell’applicazione
provider-oauth-tenant = Tenant Microsoft (facoltativo)
provider-oauth-connect = Connetti in sicurezza
provider-oauth-device = Usa un codice dispositivo
provider-oauth-device-help = Apri la pagina del provider e inserisci questo codice. Questa pagina verifica automaticamente l’approvazione.
provider-oauth-connected = Provider connesso. Ricarica per usare la nuova connessione.
provider-oauth-failed = Impossibile completare la connessione. Controlla la registrazione dell’applicazione, i permessi del bridge e l’identità della casella, poi riprova.
provider-oauth-migration = Questa casella contiene già posta di un altro backend. È necessaria una migrazione prima di cambiare provider. Posta e connessione sono state conservate.

linked-accounts-connection-indicator = Mostra le icone di connessione delle caselle
linked-accounts-connection-indicator-help = Mostra una piccola icona di stato accanto ai nomi delle caselle. Lo stato è sempre disponibile nelle impostazioni delle caselle collegate. Gli amministratori possono impostare o bloccare questa preferenza.
linked-accounts-connection-unknown = Non ancora verificato

linked-accounts-preferences-title = Preferenze delle caselle di posta

linked-accounts-selector-visible = Mostra { $address } Il conto selettore

linked-accounts-show-selector = Visualizza il conto selettore

linked-accounts-hide-selector = Scopri il conto selettore

linked-accounts-hover-folder-counts = Mostra il numero di cartelle su mailbox hover

linked-accounts-hover-folder-counts-help = Parate su una scatola postale nel picker del account per vedere i numeri non letti e complessivi per Inbox, Spam e cartelle di notifica.

linked-accounts-folder-inbox = In arrivo

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } Non letto { $total } totale
linked-accounts-backend-unavailable = Il server di posta non ha potuto completare l’accesso. Chiedi all’amministratore di controllare le impostazioni di connessione della casella.
