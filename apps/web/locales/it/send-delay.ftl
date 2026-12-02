# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: it · Module: send-delay. Source: ../en/send-delay.ftl


# -- Machine translation (2026-11): added to match en ---------------------
send-delay-title = Annulla invio
send-delay-help = Dopo aver premuto Invia, il messaggio resta in Posta in uscita per questo tempo. Fino ad allora può richiamarlo e continuare a modificarlo. Il server lo trattiene, quindi chiudere il browser non lo invia in anticipo né lo perde.
send-delay-label = Trattieni i messaggi inviati per
send-delay-off = Disattivato (invio immediato)
send-delay-seconds = { $n } secondi
send-delay-minutes = { $n ->
    [one] 1 minuto
   *[other] { $n } minuti
}
send-delay-custom = Personalizzato…
send-delay-custom-label = Ritardo personalizzato in secondi
send-delay-custom-help = Secondi interi, da 0 a { $max }.
send-delay-capped = L'amministratore limita questo valore a { $max }.
send-delay-disabled = Il richiamo dei messaggi inviati è disattivato dall'amministratore. I messaggi vengono inviati subito.
send-delay-invalid = Inserisci un numero intero di secondi da 0 a { $max }.
send-later-button = Invia più tardi
send-later-menu = Opzioni di invio posticipato
send-later-preset-hour = Tra 1 ora
send-later-preset-today = Più tardi oggi, 17:00
send-later-preset-tomorrow = Domani mattina, 09:00
send-later-preset-monday = Lunedì mattina, 09:00
send-later-custom = Scegli data e ora…
send-later-custom-label = Invia alle
send-later-zone = Fuso orario: { $zone }
send-later-schedule = Pianifica invio
send-later-cancel = Annulla
send-later-err-invalid = Inserisci una data e un'ora valide.
send-later-err-past = Scegli un orario futuro.
send-later-err-horizon = È troppo lontano. I messaggi possono essere pianificati fino a { $days } giorni in anticipo.
send-later-err-off = L'invio pianificato è disattivato dall'amministratore.
send-queued = Messaggio in coda — verrà inviato tra
send-queued-undo = Annulla
send-queued-now = Invia ora
send-queued-recalled = Messaggio richiamato. È tornato nelle bozze.
send-queued-too-late = Troppo tardi per richiamarlo: il messaggio è già in invio.
send-queued-sent-now = Invio in corso.
send-queued-scheduled = Pianificato per { $when } ({ $zone }).
outbox-scheduled-badge = Pianificato
outbox-sends-in = Verrà inviato tra { $time }
outbox-sends-at = Verrà inviato { $when }
outbox-recall-edit = Richiama e modifica
outbox-recall-too-late = Già in invio; non può più essere richiamato.
outbox-failed-drafts = Non è stato possibile inviarlo ed è stato conservato nelle bozze.
outbox-queued-count = { $count ->
    [one] 1 messaggio in attesa di invio
   *[other] { $count } messaggi in attesa di invio
}

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
outbox-chip-next = Prossimo invio: { $when }

outbox-chip-title = Messaggi in attesa di invio

outbox-chip-view-all = Apri Posta in uscita

outbox-delete = Elimina

outbox-delete-confirm = Eliminare il messaggio?

outbox-delete-failed = Impossibile eliminare il messaggio. { $error }

outbox-deleted = Il messaggio in coda è stato eliminato.

outbox-edit-time = Modifica l'ora di invio

outbox-edit-time-conflict = L'ora di invio è cambiata oppure il messaggio è già stato inviato. La posta in uscita è stata ricaricata.

outbox-edit-time-current = Attualmente { $when }

outbox-edit-time-refused = Non è stato possibile modificare l'ora di invio. { $error }

outbox-edit-time-save = Risparmia tempo di invio

outbox-failed-toast = Non è stato possibile inviare un messaggio. { $error }

outbox-failed-uncertain-toast = Un messaggio potrebbe essere stato recapitato o meno. Controlla Inviato prima di inviarlo nuovamente.

outbox-open = Aperto

outbox-reader-actions = Azioni sui messaggi in coda

outbox-reader-cc = Cc: { $recipients }

outbox-reader-label = Messaggio in coda

outbox-reader-loading = Caricamento del messaggio...

outbox-reader-to = A: { $recipients }

outbox-reader-unavailable = Impossibile caricare il messaggio.

outbox-recall-to-drafts = Richiamo alle bozze

outbox-send-again = Invia di nuovo

outbox-send-again-failed = Impossibile mettere nuovamente in coda il messaggio. { $error }

outbox-send-again-queued = Il messaggio viene messo in coda per essere inviato nuovamente.

outbox-sent-copy-folder = Verrà salvato in { $folder }

outbox-sent-copy-missing = Verrà salvato in Inviati (la cartella scelta non è disponibile)

outbox-sent-copy-skip = Nessuna copia verrà salvata

outbox-status-attempts = { $count ->
        [one] { $count } tentativo finora
        [many] { $count } tentativi finora
       *[other] { $count } tentativi finora
    }

outbox-status-canceled = Annullato

outbox-status-failed = Non inviato

outbox-status-held = Trattenuto finché non lo rilasci

outbox-status-last-error = Ultimo errore: { $error }

outbox-status-next-attempt = Prossimo tentativo { $when }

outbox-status-queued = In coda

outbox-status-retrying = Nuovo tentativo

outbox-status-scheduled = Programmato

outbox-status-sending = Invio

outbox-status-sends-at-in = Invia { $when } (in { $time })

outbox-status-sent = Inviato

outbox-status-uncertain = Consegna sconosciuta

send-later-settings-title = Invio programmato

send-later-settings-help = Configurare i singoli tag in Invia più tardi e nel dialogo di tempo di Invia in Edit in Outbox. Puoi anche scegliere qualsiasi data e ora entro il limite di calendario.

send-later-offline-help = Dopo la conferma, il server invia il messaggio all’orario scelto anche se chiudi il browser o vai offline. Gli invii programmati offline restano in attesa di conferma da parte del server.

send-later-horizon-now = Il limite di calendario attuale ti consente di programmare il più avanti possibile come { $when }.

send-later-open-outbox = Gestisci i messaggi programmati nella posta in uscita

send-later-presets-label = Preimpostazioni di invio programmato

send-later-save-presets = Salva le preimpostazioni

send-later-next-time = Prossimo orario di invio

send-later-calendar-help = I minuti e le ore contano da ora in poi.Le regole del calendario utilizzano la zona oraria di questo dispositivo.Il menu di Invio successivo mostra le scelte all'interno del limite di calendario.

outbox-filter-all = Tutte le attività

outbox-filter-scheduled = Programmati ({ $count })

outbox-scheduled-empty = Il server non ha confermato alcun invio programmato.
