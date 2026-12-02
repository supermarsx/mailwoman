# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: send-delay. Source: ../en/send-delay.ftl


# -- Machine translation (2026-11): added to match en ---------------------
send-delay-title = Deshacer envío
send-delay-help = Después de pulsar Enviar, el mensaje espera este tiempo en su bandeja de salida. Hasta entonces puede recuperarlo y seguir editándolo. El servidor lo retiene, así que cerrar el navegador no lo envía antes de tiempo ni lo pierde.
send-delay-label = Retener los mensajes enviados durante
send-delay-off = Desactivado (enviar de inmediato)
send-delay-seconds = { $n } segundos
send-delay-minutes = { $n ->
    [one] 1 minuto
   *[other] { $n } minutos
}
send-delay-custom = Personalizado…
send-delay-custom-label = Retraso personalizado en segundos
send-delay-custom-help = Segundos enteros, de 0 a { $max }.
send-delay-capped = Su administrador limita esto a { $max }.
send-delay-disabled = Su administrador ha desactivado la recuperación de mensajes enviados. Los mensajes se envían de inmediato.
send-delay-invalid = Introduzca un número entero de segundos de 0 a { $max }.
send-later-button = Enviar más tarde
send-later-menu = Opciones de envío posterior
send-later-preset-hour = Dentro de 1 hora
send-later-preset-today = Más tarde hoy, 17:00
send-later-preset-tomorrow = Mañana por la mañana, 09:00
send-later-preset-monday = El lunes por la mañana, 09:00
send-later-custom = Elegir fecha y hora…
send-later-custom-label = Enviar el
send-later-zone = Zona horaria: { $zone }
send-later-schedule = Programar envío
send-later-cancel = Cancelar
send-later-err-invalid = Introduzca una fecha y una hora válidas.
send-later-err-past = Elija una hora futura.
send-later-err-horizon = Eso queda demasiado lejos. Los mensajes se pueden programar con hasta { $days } días de antelación.
send-later-err-off = Su administrador ha desactivado el envío programado.
send-queued = Mensaje en cola — se envía en
send-queued-undo = Deshacer
send-queued-now = Enviar ahora
send-queued-recalled = Mensaje recuperado. Está de nuevo en sus borradores.
send-queued-too-late = Demasiado tarde para recuperarlo: el mensaje ya se está enviando.
send-queued-sent-now = Enviando ahora.
send-queued-scheduled = Programado para el { $when } ({ $zone }).
outbox-scheduled-badge = Programado
outbox-sends-in = Se envía en { $time }
outbox-sends-at = Se envía el { $when }
outbox-recall-edit = Recuperar y editar
outbox-recall-too-late = Ya se está enviando; ya no se puede recuperar.
outbox-failed-drafts = No se pudo enviar y se conservó en sus borradores.
outbox-queued-count = { $count ->
    [one] 1 mensaje esperando para enviarse
   *[other] { $count } mensajes esperando para enviarse
}

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
outbox-chip-next = Próximo envío: { $when }

outbox-chip-title = Mensajes esperando ser enviados

outbox-chip-view-all = Abrir bandeja de salida

outbox-delete = Eliminar

outbox-delete-confirm = ¿Eliminar mensaje?

outbox-delete-failed = El mensaje no se pudo eliminar. { $error }

outbox-deleted = El mensaje en cola fue eliminado.

outbox-edit-time = Editar hora de envío

outbox-edit-time-conflict = La hora de envío cambió o el mensaje ya fue enviado. La Bandeja de salida ha sido recargada.

outbox-edit-time-current = Actualmente { $when }

outbox-edit-time-refused = No se pudo cambiar la hora de envío. { $error }

outbox-edit-time-save = Ahorra tiempo de envío

outbox-failed-toast = No se pudo enviar un mensaje. { $error }

outbox-failed-uncertain-toast = Un mensaje puede haber sido entregado o no. Marque Enviado antes de enviarlo nuevamente.

outbox-open = Abierto

outbox-reader-actions = Acciones de mensajes en cola

outbox-reader-cc = CC: { $recipients }

outbox-reader-label = mensaje en cola

outbox-reader-loading = Cargando el mensaje…

outbox-reader-to = Para: { $recipients }

outbox-reader-unavailable = No se pudo cargar el mensaje.

outbox-recall-to-drafts = Recordar a borradores

outbox-send-again = Enviar de nuevo

outbox-send-again-failed = No se pudo volver a poner en cola el mensaje. { $error }

outbox-send-again-queued = El mensaje está en cola para enviarse nuevamente.

outbox-sent-copy-folder = Se guardará en { $folder }

outbox-sent-copy-missing = Se guardará en Enviados (la carpeta elegida no está disponible)

outbox-sent-copy-skip = No se guardará ninguna copia.

outbox-status-attempts = { $count ->
        [one] { $count } intento hasta ahora
        [many] { $count } intentos hasta el momento
       *[other] { $count } intentos hasta el momento
    }

outbox-status-canceled = Cancelado

outbox-status-failed = No enviado

outbox-status-held = Retenido hasta que lo sueltes

outbox-status-last-error = Último error: { $error }

outbox-status-next-attempt = Próximo intento { $when }

outbox-status-queued = En cola

outbox-status-retrying = Reintentando

outbox-status-scheduled = Programado

outbox-status-sending = Enviando

outbox-status-sends-at-in = Envía { $when } (en { $time })

outbox-status-sent = Enviado

outbox-status-uncertain = Entrega desconocida

send-later-settings-title = Envío programado

send-later-settings-help = Configure los cortes en Enviar más tarde y en el Diálogo de tiempo de Enviar en la caixa de edición. También puede elegir cualquier fecha y hora dentro del límite de programación.

send-later-offline-help = Una vez confirmada la programación, el servidor envía el mensaje a la hora elegida aunque cierres el navegador o te quedes sin conexión. Los envíos programados sin conexión quedan pendientes de confirmación.

send-later-horizon-now = El límite de programación actual le permite planificar lo más adelante que { $when }.

send-later-open-outbox = Gestionar los mensajes programados en la bandeja de salida

send-later-presets-label = Opciones predefinidas para enviar más tarde

send-later-save-presets = Guardar opciones predefinidas

send-later-next-time = Próxima hora de envío

send-later-calendar-help = Las reglas de calendario utilizan la zona horaria de este dispositivo.El menú de envío posterior muestra opciones dentro del límite de programación.

outbox-filter-all = Toda la actividad

outbox-filter-scheduled = Programados ({ $count })

outbox-scheduled-empty = El servidor no ha confirmado ningún envío programado.
