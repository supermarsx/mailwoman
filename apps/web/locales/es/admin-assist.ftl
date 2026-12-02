# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = Asistente de IA
assist-admin-intro = El asistente de IA envía contenido del correo al punto de conexión de IA configurado aquí cuando un usuario usa una de sus herramientas: el borrador en las herramientas de escritura, el asunto y la vista previa del mensaje abierto en el chat y, en la búsqueda semántica, el texto buscado y el asunto y el cuerpo de algunos resultados. Mientras el etiquetado automático esté concedido, el asunto y la vista previa de cada mensaje que abre un usuario se envían cada vez que se abre, sin que el usuario lo pida. No puede enviar, eliminar ni aceptar correo. El contenido cifrado de extremo a extremo y los adjuntos se retienen salvo que los permita abajo.
assist-admin-load-unreadable = No se puede leer la configuración almacenada del asistente de IA: su clave de API no se abre con la clave de este servidor (MW_SERVER_KEY). Se guardó con otra clave o ha sido modificada. El asistente de IA está desactivado. Rellene el formulario, incluida la clave de API, y guarde para sustituirla.
assist-admin-load-error = No se pudo cargar la configuración del asistente de IA. Guardar está deshabilitado para no sobrescribir la configuración almacenada.
assist-admin-status-running = El asistente de IA está en funcionamiento. Las solicitudes van a { $host }.
assist-admin-status-running-pending = El asistente de IA funciona con la configuración con la que se inició el servidor. Los cambios guardados surten efecto cuando se reinicie el servidor.
assist-admin-status-off = El asistente de IA está desactivado. Se rechazan todas las solicitudes al asistente de IA.
assist-admin-status-pending = El asistente de IA no está en funcionamiento. La configuración guardada surte efecto cuando se reinicie el servidor.
assist-admin-status-local-program-not-allowed = El asistente de IA no está en funcionamiento. El programa configurado { $program } no figura en MW_ASSIST_LOCAL_PROGRAMS en el servidor, por lo que el servidor no lo inició.
assist-admin-status-no-endpoint = El asistente de IA está activado, pero no en funcionamiento porque no hay ningún endpoint utilizable configurado.
assist-admin-stop = Detener el asistente de IA ahora
assist-admin-stop-note = La detención surte efecto de inmediato para todos los usuarios y se mantiene tras los reinicios.
assist-admin-resume = Activar el asistente de IA
assist-admin-resume-note = Si el servidor se inició con el asistente de IA desactivado, activarlo surte efecto cuando se reinicie el servidor.
assist-admin-kill-error = No se pudo cambiar si el asistente de IA está activado.
assist-admin-endpoint = Endpoint
assist-admin-endpoint-note = El servidor contacta con este endpoint; los navegadores nunca lo hacen. Los cambios surten efecto cuando se reinicie el servidor.
assist-admin-kind = Tipo de endpoint
assist-admin-kind-none = Ninguno
assist-admin-kind-open-ai-compatible = Compatible con OpenAI
assist-admin-kind-anthropic = Anthropic
assist-admin-kind-local-process = Programa local
assist-admin-local-program-enable = Para que el asistente de IA ejecute un programa en este servidor, establezca MW_ASSIST_LOCAL_PROGRAMS con la ruta absoluta del programa en el entorno donde se inicia el servidor (separe varias rutas con comas) y reinicie el servidor.
assist-admin-local-program-note = El servidor inicia este programa para cada solicitud al asistente de IA y le pasa la solicitud por la entrada estándar, incluido el texto del mensaje seleccionado por el usuario. Lee la respuesta de la salida estándar del programa. Solo se pueden elegir los programas que figuran en MW_ASSIST_LOCAL_PROGRAMS en el servidor.
assist-admin-local-program = Programa
assist-admin-local-program-unlisted = { $program } (no figura en la lista)
assist-admin-local-program-unlisted-note = Este programa no figura en MW_ASSIST_LOCAL_PROGRAMS, por lo que el servidor no lo ejecuta y no lo aceptará al guardar. Elija un programa de la lista u otro tipo de endpoint.
assist-admin-local-program-required = Elija el programa que se ejecutará.
assist-admin-local-args = Argumentos, uno por línea
assist-admin-local-args-note = Cada línea se pasa al programa como un argumento. No interviene ningún shell.
assist-admin-base-url = URL base
assist-admin-base-url-required = Introduzca la URL base del endpoint, empezando por http:// o https://.
assist-admin-api-key = Clave de API
assist-admin-api-key-stored = Hay una clave almacenada. El servidor no vuelve a mostrarla.
assist-admin-api-key-replace = Sustituir la clave de API
assist-admin-api-key-replace-placeholder = Dejar vacío para conservar la clave almacenada
assist-admin-api-key-remove = Quitar la clave almacenada
assist-admin-api-key-keep = Conservar la clave almacenada
assist-admin-api-key-remove-pending = La clave almacenada se quitará al guardar.
assist-admin-chat-model = Modelo de chat
assist-admin-embed-model = Modelo de embeddings
assist-admin-stt-model = Modelo de voz a texto
assist-admin-model = Modelo
assist-admin-anthropic-version = Versión de la API
assist-admin-max-tokens = Tokens máximos por respuesta
assist-admin-default-placeholder = Valor predeterminado del servidor
assist-admin-grants = Capacidades
assist-admin-grants-note = Solo se pueden usar las capacidades marcadas aquí.
assist-admin-cap-summarize = Resumir
assist-admin-cap-draft = Redactar y reescribir
assist-admin-cap-grammar = Gramática
assist-admin-cap-dictation = Dictado
assist-admin-cap-search-semantic = Búsqueda semántica
assist-admin-cap-auto-tag = Etiquetado automático
assist-admin-cap-recap = Recapitulación
assist-admin-cap-assistant = Chat con el asistente de IA
assist-admin-ceilings = Límites de datos
assist-admin-ceilings-note = Estos límites se aplican a todas las solicitudes, sea cual sea la capacidad.
assist-admin-accounts = Ids de cuenta cuyo correo puede enviarse, uno por línea
assist-admin-accounts-note = Si no hay ninguna cuenta en la lista, no se envía contenido de correo al endpoint.
assist-admin-folders = Ids de carpeta a los que limitar el envío, uno por línea
assist-admin-folders-note = Si no hay ninguna carpeta en la lista, se permiten todas las carpetas de las cuentas indicadas.
assist-admin-allow-e2ee = Permitir enviar contenido cifrado de extremo a extremo
assist-admin-allow-attachments = Permitir enviar archivos adjuntos
assist-admin-save = Guardar configuración
assist-admin-saved = Guardado.
assist-admin-saved-pending = Guardado. El cambio surte efecto cuando se reinicie el servidor.
assist-admin-save-error = La configuración no se guardó.
assist-admin-save-not-allowed = La configuración no se guardó porque el servidor no permite este programa. Solo se pueden usar los programas que figuran en MW_ASSIST_LOCAL_PROGRAMS.

assist-admin-unavailable = este servidor no ofrece los ajustes del asistente de IA.
assist-admin-off = Desactivado
assist-admin-kind-help = Adónde envía el servidor las solicitudes del asistente de IA; Ninguno desactiva el punto de conexión sin detener el asistente.
assist-admin-kind-help-no-local = Adónde envía el servidor las solicitudes del asistente de IA. Se puede elegir un programa local cuando MW_ASSIST_LOCAL_PROGRAMS enumere uno en el arranque del servidor.
assist-admin-base-url-help = La dirección de la API del punto de conexión; obligatoria para un punto de conexión compatible con OpenAI, opcional para Anthropic.
assist-admin-api-key-help = Solo escritura: el servidor la almacena sellada y no vuelve a mostrarla; cambiar el tipo o la URL base descarta una clave almacenada.
assist-admin-chat-model-help = El modelo usado para resúmenes, borradores y chat; vacío usa el valor predeterminado del servidor.
assist-admin-embed-model-help = El modelo usado para la búsqueda semántica; vacío usa el valor predeterminado del servidor.
assist-admin-stt-model-help = El modelo usado para el dictado; vacío usa el valor predeterminado del servidor.
assist-admin-model-help = El modelo de Anthropic; vacío usa el valor predeterminado del servidor.
assist-admin-anthropic-version-help = El encabezado anthropic-version enviado con cada solicitud; vacío usa el valor predeterminado del servidor.
assist-admin-max-tokens-help = La respuesta más larga que se solicita; vacío usa el valor predeterminado del servidor.
assist-admin-local-args-label = Argumentos
assist-admin-accounts-label = ID de las cuentas cuyo correo puede enviarse
assist-admin-accounts-none = Ninguna cuenta: no se envía contenido de correo.
assist-admin-folders-label = ID de las carpetas a las que limitar el envío
assist-admin-folders-none = Ninguna carpeta: todas las carpetas de las cuentas indicadas.
assist-admin-allow-e2ee-help = Desactivado retiene el contenido cifrado de extremo a extremo en todas las solicitudes.
assist-admin-allow-attachments-help = Desactivado retiene los archivos adjuntos en todas las solicitudes.
assist-admin-rate-heading = Límite de frecuencia
assist-admin-rate-group-help = Solicitudes por minuto que cada cuenta puede enviar al punto de conexión del asistente de IA; una búsqueda semántica puede contar hasta 33 solicitudes. El servidor lee este valor al iniciarse; si MW_ASSIST_RATE_LIMIT_PER_MIN está definida, prevalece sobre él.
assist-admin-rate-unavailable = Este servidor aún no ofrece el límite de frecuencia en la consola; se define con MW_ASSIST_RATE_LIMIT_PER_MIN en el arranque del servidor.
assist-admin-rate-limit = Solicitudes por minuto
assist-admin-rate-limit-help = 0 significa sin límite. Como máximo 10000.
assist-admin-rate-none = 0 (sin límite)
assist-admin-stop-title = ¿Detener el asistente de IA para todos?
assist-admin-stop-body = Toda solicitud al asistente de IA se rechaza a partir de ahora, para todos los usuarios, hasta que se vuelva a activar. La configuración se conserva.
assist-admin-stopped-done = El asistente de IA está detenido.
assist-admin-resumed-done = El asistente de IA está activado.
assist-profiles-title = Perfiles de proveedor
assist-profiles-intro = Un perfil es un punto de conexión de proveedor de IA, un modelo, una clave de API y opciones de solicitud. Asigne un perfil a toda la implementación, a un dominio o a un usuario. Si no hay un perfil asignado, se usa el punto de conexión de arriba. Cada solicitud de perfil pasa por las comprobaciones de direcciones salientes: un perfil no puede alcanzar una dirección privada o local a menos que esa dirección se autorice más abajo.
assist-profiles-loading = Cargando perfiles…
assist-profiles-empty = Aún no hay perfiles.
assist-profiles-col-name = Nombre
assist-profiles-col-provider = Proveedor
assist-profiles-col-endpoint = Punto de conexión
assist-profiles-col-model = Modelo
assist-profiles-col-key = Clave de API
assist-profiles-col-egress = Acceso a direcciones
assist-profiles-col-actions = Acciones
assist-profiles-key-stored = Almacenada
assist-profiles-key-none = Ninguna
assist-profiles-egress-granted = Dirección local autorizada
assist-profiles-egress-public = Solo direcciones públicas
assist-profiles-test = Probar perfil
assist-profiles-test-running = Probando…
assist-profiles-test-ok-in = Respondió en { $duration }.
assist-profiles-test-failed-after = Falló tras { $duration }: { $reason } { $detail }
assist-profiles-edit = Editar
assist-profiles-delete = Eliminar
assist-profiles-delete-confirm = ¿Eliminar { $name }? Los usuarios asignados a él pierden el asistente de IA hasta que se les asigne otro perfil.
assist-profiles-cancel = Cancelar
assist-profiles-add = Añadir perfil
assist-profiles-new-title = Nuevo perfil
assist-profiles-edit-title = Editar { $name }
assist-profiles-preset = Preajuste
assist-profiles-verified-mock = Probado con una simulación local de este formato de solicitud, no con el servicio real del proveedor.
assist-profiles-unverified = Sin probar. Compruebe con el proveedor el punto de conexión y el nombre del modelo, y luego use Probar perfil.
assist-profiles-name = Nombre
assist-profiles-endpoint = URL del punto de conexión
assist-profiles-needs-grant = Este punto de conexión está en esta máquina o en la red local. Las solicitudes a { $destination } se rechazan hasta que se autorice en Puntos de conexión locales.
assist-profiles-model = Modelo
assist-profiles-api-key = Clave de API
assist-profiles-key-stored-help = Hay una clave almacenada. Deje el campo vacío para conservarla o escriba una nueva para reemplazarla. La clave almacenada nunca se muestra.
assist-profiles-remove-key = Eliminar la clave almacenada
assist-profiles-options = Opciones de solicitud
assist-profiles-options-help = Deje un campo vacío para usar el valor predeterminado del proveedor. El límite de tiempo abarca toda la solicitud, desde la conexión hasta la última palabra de la respuesta; el valor predeterminado es 60000 ms.
assist-profiles-max-tokens = Máximo de tokens de respuesta
assist-profiles-temperature = Temperatura (0 a 2)
assist-profiles-timeout = Límite de tiempo (ms)
assist-profiles-save = Guardar perfil
assist-profiles-assign-title = Quién usa qué perfil
assist-profiles-assign-help = El valor de un usuario prevalece sobre el de su dominio, que prevalece sobre el valor predeterminado de la implementación, salvo que un valor más amplio esté bloqueado. Un usuario con un perfil asignado que ya no existe no tiene asistente de IA; sus solicitudes no se envían a ningún otro sitio.
assist-profiles-assign-unavailable = Este servidor aún no ofrece la asignación de perfiles.
assist-profiles-default = Valor predeterminado de la implementación
assist-profiles-default-none = Ninguno (usar el punto de conexión de arriba)
assist-profiles-default-lock = Bloqueado: los dominios y los usuarios no pueden usar otro perfil
assist-profiles-default-save = Guardar valor predeterminado
assist-profiles-default-saved = Se guardó el valor predeterminado de la implementación.
assist-profiles-assign-ids = ID de perfil para las tablas siguientes: { $ids }
assist-profiles-assign-label = Perfil de proveedor de IA
assist-profiles-by-domain = Por dominio
assist-profiles-by-user = Por usuario
assist-profiles-grants-title = Puntos de conexión locales
assist-profiles-grants-help = Un perfil solo puede alcanzar una dirección de bucle invertido o de la red local (Ollama, LM Studio, vLLM) si su host y puerto exactos figuran aquí. Las direcciones de enlace local y de metadatos de la nube nunca pueden autorizarse. Al añadir o quitar una se le pide confirmar que es usted.
assist-profiles-grants-empty = No hay puntos de conexión locales autorizados.
assist-profiles-grant-destination = Host y puerto
assist-profiles-grant-note = Nota
assist-profiles-grant-add = Autorizar
assist-profiles-grant-remove = Quitar { $destination }
assist-profiles-error-egress-refused = la dirección no está permitida (autorícela en Puntos de conexión locales si es suya)
assist-profiles-error-timeout = se agotó el límite de tiempo
assist-profiles-error-connect = no se pudo establecer ninguna conexión
assist-profiles-error-unauthorized = el proveedor rechazó la clave de API
assist-profiles-error-not-found = no se encontró el punto de conexión o el modelo
assist-profiles-error-rate-limited = se alcanzó el límite de frecuencia del proveedor
assist-profiles-error-rejected = el proveedor rechazó la solicitud
assist-profiles-error-upstream = el proveedor informó de un error
assist-profiles-error-bad-response = la respuesta no tenía el formato esperado
assist-profiles-error-declined = el proveedor se negó a responder
assist-profiles-error-unsupported = este perfil no puede hacer eso

assist-profiles-tab-profiles = Perfiles de proveedor

assist-profiles-tab-assignments = Usuaria y dominio

assist-profiles-tab-limits = Política de usuario y límites

assist-profiles-tab-egress = Puntos de conexión locales

assist-user-profiles-title = Asociar a los usuarios con los perfiles de proveedor

assist-user-profiles-help = Seleccione un usuario y un perfil de proveedor nombrado.Las lock y los bloqueos de dominio siguen aplicando.Remove una tarea para heredar la elección de la implementación o dominio.

assist-user-limits-title = Solicitud por usuario y límites de token

assist-user-limits-help = Establecer políticas de uso individuales para un usuario.Tanto estos límites como los límites del perfil de proveedor compartido se aplican.Las claves de implementación y dominio permanecen autorizadas.

assist-user-directory-unavailable = El directorio de usuario no está disponible con sus permisiciones actuales.Entra el ID de cuenta exacto si está autorizado a gestionar sus configuraciones.

assist-policy-user = Cuenta de usuario

assist-policy-profile = Proveedor de perfil

assist-policy-locked = Un bloqueo de implementación o dominio controla la política de este usuario. cambia esa política antes de salvar a un usuario sobre la línea.

assist-profile-missing = El perfil no está disponible ({ $id })

assist-profile-selection-invalid = Seleccione un perfil disponible o el punto final de implementación.

assist-user-policy-saved = salvando la política para { $user }.

assist-user-policy-removed = Eliminar el sobrecargado para { $user }.

assist-user-policy-save = Salvando la política de usuario

assist-user-policy-remove = Remover el sobrecambio

assist-user-policy-remove-title = Eliminar el sobrecargado para { $user }?

assist-user-policy-remove-help = El usuario heredará la política de implementación o dominio. sus datos de la cartera de correo no se cambian.

assist-user-policy-empty = No se almacenan sobrecargas individuales de usuario.

assist-user-limits-summary = Solicitud individual y política de token

assist-profile-include-usage = Requerir el uso de token streaming

assist-profile-include-usage-help = Solo se permite cuando este proveedor apoya OpenAI stream_options.include_usage. Los números reportados por el proveedor sustituyen las reservas estimadas después de una respuesta completa.

assist-profile-discover-models = Descubrir modelos

assist-profile-discover-models-help = Leer los IDs de modelo utilizando el punto final del perfil salvado y la clave almacenada. Salva los cambios de punto final primero. Siempre puedes introducir un modelo manualmente.

assist-profile-capabilities = Capacidades de Preset: { $capabilities }

assist-profile-documentation = Documentación del proveedor

assist-profile-transcription-model = Modelo de dictadura (opcional)

assist-profile-transcription-help = Solo se establece si el proveedor soporta audio/transcripciones compatibles con OpenAI. La API de mensajes antropóxicos no proporciona dictadura.

assist-profile-api-version = Versión de Azure API (opcional)

assist-profile-anthropic-version = Versión de API Antropic (opcional)

assist-profile-auth-mode = Autenticación y facturación

assist-profile-auth-api = Título: Título de fin / local endpoint

assist-profile-subscription-help = Uso de un cliente oficial no modificado aprobado por el administrador. Cada perfil está vinculado a una cuenta con credenciales aisladas; que el usuario conecta su propia suscripción en las configuraciones de la inteligencia artificial. No se utiliza ningún fallback de facturación de API.

assist-profile-subscription-program = El cliente aprobado es ejecutable (caminado absoluto)

assist-profile-subscription-home = Directorios de base de credencia privada (caminas absolutas)

assist-profile-subscription-owner = SiguienteSiguienteSignificado ID de cuenta del propietario

assist-profiles-tab-statistics = Estadísticas
