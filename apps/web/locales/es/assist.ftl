# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = Asistente de IA
assist-heading = Asistente de IA
assist-transcript-label = Conversación con el asistente de IA
assist-proposed-action = Acción propuesta
assist-outbox-note = Esto colocaría un mensaje en su Bandeja de salida. No se envía nada hasta que lo confirme allí.
assist-review-outbox = Revisar en la Bandeja de salida
assist-review = Revisar
assist-empty = Pida al asistente de IA que resuma, redacte o busque cosas. Puede proponer acciones, pero usted siempre las confirma.
assist-error = El asistente de IA no ha podido responder en este momento.
assist-input-label = Escribir al asistente de IA
assist-input-placeholder = Pregunte al asistente de IA…
assist-thinking = Pensando…
assist-ask = Preguntar

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Ayuda para escribir
assist-proofread-subject = Revisar el asunto
assist-apply-subject = Aplicar al asunto
assist-composer-toolbar = Herramientas del editor
assist-tool-grammar = Corregir gramática
assist-tool-rewrite = Reescribir
assist-tool-tone = Ajustar tono
assist-tool-translate = Traducir
assist-toolarg-tone = Tono
assist-toolarg-translate = Idioma
assist-tone-neutral = Neutro
assist-tone-friendly = Cordial
assist-tone-formal = Formal
assist-tone-concise = Conciso
assist-tone-assertive = Firme
assist-busy = { $label }…
assist-composer-empty-error = Escriba algo primero.
assist-composer-error = El asistente de IA no ha podido completarlo en este momento.
assist-composer-decrypted-withheld = No se ha enviado al asistente de IA: este borrador puede contener texto de un mensaje cifrado y no se permite enviar contenido descifrado.
assist-suggested-edit = Edición sugerida
assist-apply-draft = Aplicar al borrador
assist-discard = Descartar

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Etiquetas sugeridas
assist-apply-auto = Aplicar automáticamente
assist-apply-label = Aplicar { $label }
assist-remove-label = Quitar { $label }
assist-apply = Aplicar
assist-undo = Deshacer

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Mantener pulsado para dictar
assist-dictate-stop = Detener dictado
assist-dictate-hold-text = Mantener pulsado para dictar
assist-dictate-listening = ● Escuchando…
assist-dictate-endpoint-note = El audio lo transcribe el endpoint de su asistente de IA.
assist-dictate-err = Error de dictado.
assist-transcribe-err = No se pudo transcribir el audio.
assist-mic-err = Micrófono no disponible.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Búsqueda semántica
assist-semantic-note = El texto de la consulta se envía al endpoint de su asistente de IA para ordenar por significado.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Qué puede salir de este dispositivo
assist-left-1 = el texto del mensaje seleccionado (asunto + cuerpo) para la capacidad elegida
assist-left-2 = el host del endpoint al que se envió
assist-left-3 = nunca: contenido cifrado de extremo a extremo (excluido de forma predeterminada)
assist-left-4 = nunca: archivos adjuntos (excluidos de forma predeterminada)
assist-left-5 = nunca: sus credenciales ni otras cuentas
assist-disclosure-off = El asistente de IA está desactivado. Ningún contenido de mensajes sale de este dispositivo.
assist-disclosure-sentence = Cuando usa una herramienta del asistente de IA, el texto del mensaje seleccionado se reenvía a { $host }. { $excl } El envío nunca es automático: usted siempre confirma antes de que algo salga de su Bandeja de salida.
assist-disclosure-excl-one = Nunca envía { $a }.
assist-disclosure-excl-two = Nunca envía { $a } ni { $b }.
assist-disclosure-admin-allowed = Su administrador ha permitido enviar contenido cifrado y archivos adjuntos.
assist-disclosure-autotag = El etiquetado automático está activado: cada vez que abre un mensaje, su asunto y su vista previa se envían a { $host } para sugerir etiquetas, sin que usted seleccione nada.
assist-excluded-e2ee = contenido cifrado de extremo a extremo
assist-excluded-attachments = archivos adjuntos

# -- Admin → AI assistant (deployment configuration) ------------------------------
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = Asistente de IA

assist-settings-help = Seleccione lo que el asistente puede acceder y proponer.Todas las acciones requieren revisión.Se aplican los defectos y bloqueos de administrador.Los perfiles de proveedor y los techo de compartir datos son gestionados por su administrador.

assist-setting-instructions = Instrucciones de asesor

assist-setting-instructions-help = Sus preferencias para el tono, el flujo de trabajo y las respuestas. A la 8,000 Los personajes. Estas instrucciones se envían a su proveedor configurado.

assist-setting-includeMessageContext = Compartir mensajes seleccionados previstas

assist-setting-includeMessageContext-help = Permite que los sujetos, los enviadores y las previstas que seleccione alcancen el proveedor configurado. Los cuerpos y los anexos están excluidos de esta interfaz.

assist-setting-contextLimit = Previsiones de mensaje por solicitud

assist-setting-contextLimit-help = Limite el número de previstas de mensajes enviadas por solicitud, de 1 a 50.

assist-setting-historyLimit = Anterior Intercambio por respuesta

assist-setting-historyLimit-help = Incluye hasta 30 turnos anteriores dentro de la misma cuenta y el límite de la pasta.Zero desactiva la historia.Clear chat remove la historia de esta sesión.

assist-setting-allowSearch = Encuentra y abre mensajes

assist-setting-allowSearch-help = Ofrece búsqueda de mensajes, abre mensajes y lista de archivos. Los resultados de búsqueda permanecen en su cuadro de correo hasta que los seleccione explícitamente como contexto.

assist-setting-allowArchive = Dónde archivar mensajes

assist-setting-allowArchive-help = Permite las acciones de archivo revisadas y la estrategia de contexto de la AI en el Archivo inteligente. Disabilitado por defecto. Destinos de la AI siempre requieren confirmación.

assist-setting-allowSettings = Cambios en mis configuraciones

assist-setting-allowSettings-help = Permite los cambios revisados a un conjunto limitado de preferencias de lectura, apariencia y Smart Archive. El asistente no puede otorgarse permisiciones o cambiar los controles de seguridad.

assist-setting-allowIndexing = Reparación de búsqueda de mailbox

assist-setting-allowIndexing-help = Permite una reconstrucción confirmada del índice de búsqueda local de esta caja de correo en modo de motor. Esto puede tomar tiempo; no carga correo a un proveedor de inteligencia artificial o reconstruye los índices de otros usuarios.

assist-setting-allowTriggers = Reglas de automatización

assist-setting-allowTriggers-help = Ejecutar las reglas de inmediato activadas manualmente o en correo de entrada mientras el espacio de trabajo de asistente está abierto. Los resultados son propuestas; los desencadenantes nunca aplican acciones automáticamente.

assist-setting-archiveInstructions = Archivo de instrucciones

assist-setting-archiveInstructions-help = Explica cómo organiza el correo electrónico.La estrategia de contexto de la AI combina estas instrucciones con las reglas de envío y las previstas de mensaje relacionadas.

assist-setting-archiveRules = Reglas de envío y dominio

assist-setting-archiveRules-help = Añadir instrucciones para todos los enviadores, un enviador exacto, o un dominio exacto.Se aplican las reglas de ajuste en orden de lista, después de las instrucciones generales.

assist-setting-triggers = Reglas de automatización

assist-setting-triggers-help = Cada trigger comienza con discapacidad. las reglas de correo de entrada sólo se ejecutan mientras este espacio de trabajo está abierto, en la mayoría de las veces por cooldown. si varias coinciden con una llegada, la primera regla disponible se ejecuta. las reglas de entrada se pausa mientras una respuesta está en progreso. las acciones siempre necesitan revisión.

assist-archive-rule = Regla de archivo

assist-rule-enabled = Activada

assist-rule-match = Juego

assist-match-all = Todos los enviados

assist-match-sender = Dirección de envío exacta

assist-match-domain = El dominio de envío exacto

assist-rule-pattern = Dirección o dominio de envío

assist-rule-prompt = Instrucciones

assist-remove-rule = Remover la regla

assist-add-archive-rule = Regla de archivo

assist-rule-default-prompt = Preferir el paquete utilizado para mensajes relacionados.

assist-trigger-name = Nombre de la regla

assist-trigger-event = Corre cuando

assist-trigger-manual = Corre manualmente

assist-trigger-incoming = El nuevo correo llega

assist-trigger-cooldown = Espera entre los ríos (minutos)

assist-add-trigger = Añadir el trigger rápido

assist-trigger-default-name = Nuevo Reglamento de Automatismo

assist-trigger-default-prompt = Recupere estos mensajes y proponga cualquier paso útil.

assist-save-rules = Salva las reglas

assist-invalid-rules = Verifique los campos de reglas, los IDs únicos y los límites antes de ahorrar.

assist-action-unavailable = Esta acción no está disponible, está desactivada por la política o tiene parámetros inadecuados.

assist-action-completed = Request procesado por su caixa de correo. Véase la lista de mensajes para cambios. Acciones de archivo completadas tienen un control Undo.

assist-search-opened = Los resultados de búsqueda están listos en su cuadro de correo. Seleccione mensajes en el picker de contexto antes de compartirlos con el asistente.

assist-index-completed = El índice de reconstrucción se ha terminado: { $indexed } mensajes indexados, { $failed } Fracasado .

assist-run-trigger = Corrido { $name }

assist-dismiss-result = Desconocimiento resultado

assist-review-action-title = Revisión de la acción asistente

assist-review-action-help = Verifique la herramienta y los parámetros exactos a continuación.Confirmación realiza esta acción utilizando sus permisiciones de la cartera de correo.El contenido de correo electrónico puede influir en las sugerencias; Verifique el destino y los mensajes afectados.

assist-confirm-action = Confirmando la acción

assist-action-failed = La acción no podría ser completada. puede no estar disponible, cerrado, o pertenecer a una caja de correo que ha cambiado.

assist-include-context = En el caso de que se trate de un contexto ({ $count })

assist-clear-chat = Conversación clara

assist-stop = Detener la respuesta

assist-context-picker = El contexto de la comunicación ({ $count } Seleccionados)

assist-context-picker-help = Seleccione temas y previstas de la lista de correo actual o resultados de búsqueda.Sólo los artículos seleccionados se comparte.Los cuerpos y anexos se excluyen.

assist-tools-title = Las herramientas y permisos disponibles

assist-tool-enabled = Permitido con revisión

assist-tool-disabled = Disfunciones en los establecimientos

assist-setting-enabled = Puede ser asistido

assist-setting-enabled-help = Descarga o deshasta el asistente para su cuadro de correo. Puede deshasta de nuevo desde Aparición.

assist-enable-section = El asesor

assist-enable-help = Retornar el asistente para usarlo y ver sus configuraciones.

assist-index-status = Indice de búsqueda: { $documents } Documentación / { $messages } mensajes indecibles. { $busy }

assist-index-busy = Una reconstrucción está en marcha.

assist-index-idle = No se está llevando a cabo ninguna reconstrucción.

assist-tool-drafts-create = Crea un proyecto para la revisión

assist-tool-mail-search = Buscar mensajes

assist-tool-mail-read = Abre una mensaje

assist-tool-folders-list = Listar mis folders

assist-tool-mail-archive = Archivo de mensajes

assist-tool-mail-smartArchive = Archivo de mensajes inteligentes

assist-tool-settings-list = Mostrar preferencias apoyadas

assist-tool-settings-set = Cambiar una preferencia

assist-tool-index-status = Ver mi índice de búsqueda

assist-tool-index-rebuild = Recuperar mi índice de búsqueda

assist-tool-triggers-list = Mostrar mi trigger rápido

assist-tool-triggers-run = Desarrollar un trigger rápido

assist-review-messages = mensajes afectados: { $count }

assist-review-current-value = Valor actual de la: { $value }

assist-review-new-value = Nuevo valor: { $value }

assist-review-draft-help = Esto abre un proyecto en el compositor. Revisa los destinatarios y el contenido antes de enviar.

assist-review-parameters = Parámetros de acción exactos

assist-share-result = Continuar con estos resultados

assist-share-result-help = Continuar compartiendo estos resultados con su proveedor configurado. resultados de búsqueda y mensajes incluyen sujetos limitados, enviadores y previstas. No se lleva a cabo ninguna acción adicional sin revisión.

assist-trigger-wait = Este trigger está esperando su intervalo mínimo o para la respuesta actual para terminar.

assist-turn-context = Elementos de contexto seleccionados para esta vuelta: { $count }

assist-turn-disclosure = Lo que se comparte para esta respuesta

assist-turn-withheld = Acerca de la puerta

assist-tab-general = Chat y privacidad

assist-tab-permissions = Lo que puede hacer

assist-tab-archive = Archivo

assist-tab-admin-policy = Políticas de implementación

assist-tab-profiles = Proveedores, asignaturas y límites

assist-limits-title = Solicitud y Token presupuestos

assist-limits-help = Zero significa ilimitado. ventanas de cinco horas utilizan buckets UTC fija; semanas reset lunes a las 00:00 UTC. ambos perfil y límites de usuario se aplican. Tokens incluyen entrada y salida. solicitudes reservan entrada estimada más la subvención de respuesta prevista; el uso de proveedor ausente o los flujos abandonados mantienen esa reserva. Clientes de suscripción oficiales no cumplen la cobertura de respuesta: se refiere el exceso se carga después y puede exceder un presupuesto. Estos presupuestos se separan de las subvenciones de suscripción de proveedor.

assist-limits-invalid = Verifique las limitaciones de solicitud integral y token y el límite de salida positivo.

assist-limit-requestsPerMinute = Solicitudes por minuto

assist-limit-requestsPer5h = Requisitos por 5 horas

assist-limit-requestsPerWeek = Requisitos por semana

assist-limit-tokensPer5h = Toca de chat por 5 horas

assist-limit-tokensPerWeek = Tocaciones de chat por semana

assist-limit-maxOutputTokens = Título de puntuación máxima por respuesta

assist-usage-title = Profiles y uso

assist-usage-refresh = Recuperación de uso

assist-usage-unavailable = No se puede cargar el uso para esta caja de correo.

assist-usage-profile = El perfil atribuido: { $profile }

assist-usage-deployment = Valor predeterminado de la implementación

assist-usage-unlimited = Ilimitada

assist-usage-assist-requests-minute = Solicita este minuto: { $used } / { $limit }Recuperación { $reset }.

assist-usage-assist-requests-fivehour = Requiere esta ventana de cinco horas: { $used } / { $limit }Recuperación { $reset }.

assist-usage-assist-requests-week = Solicitudes esta semana: { $used } / { $limit }Recuperación { $reset }.

assist-usage-assist-tokens-fivehour = Los tokens utilizados o reservados en esta ventana de cinco horas: { $used } / { $limit }Recuperación { $reset }.

assist-usage-assist-tokens-week = Los Tokens utilizados o reservados esta semana: { $used } / { $limit }Recuperación { $reset }.

assist-streaming-toggle = El flujo responde cuando llegan

assist-chat-new-title = Nuevo chat

assist-chat-new = Nuevo chat

assist-chat-float = Navegar o reatacar el chat

assist-chat-tabs = Asistente de conversaciones

assist-chat-rename = Cambiar nombre { $name }

assist-chat-rename-short = Cambiar nombre

assist-chat-close = Cerca { $name }

assist-chat-title = Título de conversación

assist-chat-save-title = Salva el título

assist-chat-history = Historia del chat privado

assist-chat-reopen = Reabrir

assist-chat-delete-history = Eliminar la conversación salvada

assist-chat-history-help = La historia se cifra en este dispositivo y se desciende a esta caja de correo. { $days } días de inactividad.Clarar una tab mantendrá su conversación salada.

assist-chat-loading-history = La historia del chat privado...

assist-chat-tab-limit = Cerrar una tabla de conversación antes de abrir otra. tu límite es { $count } Los TABS.

assist-history-unavailable = La historia privada no puede ser salvada o abierta. esta conversación se mantiene en memoria; no se almacenan copias de texto de reclamación.

assist-agent-settings-title = Tareas y aprobación

assist-agent-admin-allows-bypass = Su administrador permite que se despliece la confirmación de las acciones que ha permitido.

assist-agent-admin-forbids-bypass = Su administrador requiere confirmaciones de acción. no puede superar esta restricción.

assist-agent-admin-allows-destructive = Su administrador le permite activar las herramientas de asistencia destructivas.

assist-agent-admin-forbids-destructive = Eliminar y las herramientas de asistencia de los archivos vacíos están desactivadas por su administrador.

assist-agent-active = Modo de agente: { $steps } de { $max } Los resultados de las herramientas permitidas pueden ser compartidos con su proveedor configurado.

assist-agent-review-mode = Modo de chat: propuestas esperan su revisión. Entiende el modo de agente en Settings para flujos de trabajo limitados, multi-step.

assist-agent-next-step = Continuar el flujo de trabajo de agentes con los resultados de las herramientas

assist-agent-limit = El agente alcanzó su límite de acción-step configurado. comienza una nueva solicitud para continuar.

assist-agent-stop = Detener el flujo de trabajo de agentes

assist-agent-stopped = El flujo de trabajo del agente se detiene.Una acción ya en progreso puede terminar; no comenzará ninguna acción adicional.

assist-selection-changed = mensajes seleccionados: { $count }

assist-empty-review-opened = La confirmación de la cartera de correo está abierta. Nada se empieza hasta que confirme su número y resultado actuales.

assist-empty-completed = La operación nativa de la cartera-escasez terminó. ver la cartera de correo para el resultado final.

assist-unsubscribe-one-click = La solicitud de desabonamiento de un clic de la lista ha logrado.

assist-unsubscribe-draft = Se abre un proyecto de desabonamiento en el compositor. Revisarlo y enviarlo utilizando los controles de outbox normales.

assist-unsubscribe-reader = Esta lista requiere confirmación en su sitio web.El lector de mensajes está abierto; use sus controles de Desabonamiento para revisar el enlace.

assist-review-destructive = Esto puede mover mensajes a Trash o, cuando se desbloquean ciertas carpetas, eliminarlas permanentemente. Verifique cuidadosamente los mensajes afectados y la confirmación nativa.

assist-review-unsubscribe = El destino de desabonamiento se lee desde los datos de la cartera de correo autenticada del mensaje. solicitudes de un clic utilizan el proxy de la aplicación. Un desabonamiento basado en correo abre un proyecto para que usted envíe.

assist-tool-mail-related = Encuentra mensajes relacionados de este remitente

assist-tool-mail-move = Mover mensajes a una cartera

assist-tool-mail-markRead = Marca mensajes leídos o no leídos

assist-tool-mail-delete = Descargar mensajes para trash

assist-tool-mail-unsubscribe = Desabonarse utilizando este mensaje

assist-tool-selection-set = Seleccione mensajes específicos

assist-tool-selection-all = Seleccione todos los mensajes en la vista actual

assist-tool-selection-clear = Selección de mensajes claros

assist-tool-folders-empty = Descargar una carpeta con confirmación nativa

assist-tool-outbox-list = Ver mi outbox

assist-setting-streaming = Mostrar las respuestas cuando llegan

assist-setting-streaming-help = Desactivar esto para mostrar cada respuesta cuando esté completa.

assist-setting-chatHistory = Mantener historia de chat privado

assist-setting-chatHistory-help = Salva las conversaciones completadas en el código de dispositivo privado encriptado. Desactivar esto desactiva la historia de la búsqueda de correo. No hay ningún fallback de almacenamiento de plaintext.

assist-setting-chatHistoryDays = Mantener la historia del chat para (días)

assist-setting-chatHistoryDays-help = Mantener una historia de conversación encriptada para 1 para 3,650 días de inactividad.

assist-setting-maxChatTabs = Los chats abiertos de una vez

assist-setting-maxChatTabs-help = Permite 1 a 20 tablas de conversación independientes.Clarar una tabla detiene su respuesta pendiente y mantiene la historia salgada cuando se activa.

assist-setting-allowDictation = Descargar mensajes de chat

assist-setting-allowDictation-help = La transcripción del servidor todavía requiere la capacidad de dictadura de la puerta asignada; el reconocimiento del discurso del navegador sigue la autorización del micrófono del navegador.

assist-setting-allowFloating = Las chatas abiertas en una ventana separada

assist-setting-allowFloating-help = Utilice la ventana de espacio de trabajo desactivado existente de la aplicación, con el mismo tema, el límite de la cuenta y el estado de conversación.

assist-setting-agentMode = Trabajar a través de múltiples pasos

assist-setting-agentMode-help = Continuar un flujo de trabajo limitado utilizando los resultados de las herramientas permitidas. Los resultados pueden ser compartidos automáticamente con su proveedor configurado. Las acciones todavía requieren confirmación a menos que tanto el administrador como las políticas del usuario permitan expresamente que se lo despliece.

assist-setting-skipConfirmations = Pida menos frecuentemente la aprobación

assist-setting-skipConfirmations-help = Requiere permiso de administrador y modo de agente. Esto sólo descifrará la revisión de asistente. Los derechos de la caixa de correo, las restricciones de administrador, los controles de envío, la confirmación de la ficha y la revisión de la no suscripción todavía se aplican.

assist-setting-allowDelete = Moviendo mensajes a Trash y las carpetas vacías

assist-setting-allowDelete-help = Requiere permiso de administrador para las herramientas de asistencia destructivas.Message deletion utiliza Trash y normal Undo; el apagamiento de una carpeta mantiene su cuota nativa y confirmación de eliminación permanente.

assist-setting-allowOrganize = Move, marca y selecciona mensajes

assist-setting-allowOrganize-help = Permite que se mueve revisado, marca la lectura o no la lectura, selecciona mensajes específicos, selecciona la vista actual y selecciona el clearing. Las herramientas de la fuerza se vinculan a 50 Identificación expresa.

assist-setting-allowUnsubscribe = Ayuda a desabonarse de listas de correo

assist-setting-allowUnsubscribe-help = Derive desabonate destinos de los títulos de la lista de un mensaje. un clic va a través del proxy de la aplicación; los métodos basados en correo abren un proyecto, y los métodos de sitio web utilizan la revisión de los enlaces de lector.

assist-setting-allowDraft = Escribir proyectos de correo electrónico

assist-setting-allowDraft-help = El asistente abrió el texto propuesto en el compositor normal.El asistente nunca presenta un proyecto para enviar.

assist-setting-allowOutbox = Verificar mensajes que se

assist-setting-allowOutbox-help = Leer el estado de presentación limitado y los sujetos. esta herramienta no puede liberar, retirar, cancelar o enviar mensajes que se quedan.

assist-setting-allowReadBody = Leer texto con aprobación

assist-setting-allowReadBody-help = Cuando revisas una acción de mensaje de lectura, incluya hasta 12,000 caracteres de texto plano que tiene el servidor en su resultado. El intercambio de datos selecto-contexto y los techos de datos de la puerta todavía se aplican. El contenido de cliente descrito solo no se captura.

assist-setting-agentMaxSteps = Acciones por solicitud

assist-setting-agentMaxSteps-help = Se detiene después de 1 a 20 pasos de acción de herramientas por solicitud. Una nueva solicitud explícita comienza con un nuevo límite.

assist-subscription-title = Subscripción conexión

assist-subscription-help = Conecte su propia suscripción a través del cliente oficial asignado.Límites del plan de proveedor se separan de los presupuestos de la aplicación de Mailwoman.

assist-subscription-codex = ChatGPT / Sitio de suscripción de Codex

assist-subscription-claude = La firma de Claude a través del Código Claude

assist-subscription-own-account = tu cuenta autenticada

assist-subscription-connected = conectado como { $account }.

assist-subscription-disconnected = No se conecta ninguna suscripción autenticada.

assist-subscription-client-unavailable = El cliente oficial no está disponible o no está autenticado. comprobar su perfil asignado y aprobado ejecutable con su administrador.

assist-subscription-failed = La conexión de suscripción no podría ser actualizada. ver el perfil y el cliente asignados, luego refrescar.

assist-subscription-device-help = Abra la página de registro oficial y introduzca este código de dispositivo.La aplicación verifica la finalización hasta que el código expire.

assist-subscription-open-login = Abierto el registro oficial

assist-subscription-expires = El código de dispositivo expira { $date }.

assist-subscription-window = { $percent }% utilizados en el { $minutes }-Fuente de proveedor de minutos. resets { $reset }.

assist-subscription-claude-token-help = Ejecuta el token de configuración de la claude en su propio terminal autenticado, luego coloca el token de configuración resultante. Se cifra en el servidor, nunca se devuelve, y se desciende de esta entrada después de la presentación.

assist-subscription-setup-token = Claude Sitio de Token

assist-subscription-connect = Conectar suscripción

assist-subscription-refresh = Refrigera la conexión

assist-subscription-disconnect = Desconectar la suscripción

assist-subscription-disconnect-title = ¿Descone esta suscripción?

assist-subscription-disconnect-help = Sólo se limpian las credenciales y la entrada pendiente de este usuario y de su perfil.El usuario puede conectarse de nuevo más tarde.

assist-stats-title = Actividad y rendimiento

assist-stats-help = Solicitud libre de contenido y tendencias. El contenido de mensajes, los promptos y las respuestas nunca se incluyen en estas estadísticas.

assist-stats-loading = La carga de las estadísticas...

assist-stats-unavailable = Las estadísticas de AI no están disponibles.Tenta refrescar.

assist-stats-window = Última { $days } Los días · solicitudes activas sólo reflejan este proceso del servidor.

assist-stats-accounting = Los totales de Token utilizan reservas de uso o estimadas. Los pedidos estimados identifican los últimos. Los percentiles de la latencia son los límites superiores del bucket histograma.

assist-stats-empty = No hay solicitudes en este período.

assist-stats-profiles = Los perfiles más activos

assist-stats-users = Los usuarios más activos

assist-stats-tokens = Total Tokens

assist-stats-requests = Solicitudes

assist-stats-completed = Completada

assist-stats-errors = Errores

assist-stats-cancelled = Cancelada

assist-stats-blocked = Bloqueado

assist-stats-active = Actividad en este proceso

assist-stats-inputTokens = Introducción Tokens

assist-stats-outputTokens = Toca de salida

assist-stats-estimatedRequests = Preguntas de uso estimadas

assist-stats-latencyMeanMs = La latencia

assist-stats-latencyP50Ms = P50 latencia (en alto conecta)

assist-stats-latencyP95Ms = P95 latencia (enriba en la línea)

assist-review-unsubscribe-target = Recuerda el método de desabonamiento: { $method }Si esta meta cambia, la acción se rechaza.

assist-stats-latency-tail = Más de 10 minutos

assist-stats-profile = Perfil

assist-stats-user = Usuario

assist-goal-title = Objetivos y tareas

assist-goal-help = Ejecutar las cadenas de acción limitadas con sus permisiciones existentes. objetivos descansados o restaurados requieren resumen. Stop impide pasos posteriores; un cambio en la cartera de correo en vuelo puede terminar.

assist-goal-objective = Objetivo

assist-goal-start = Inicio Objetivo

assist-goal-pause = Pausar

assist-goal-resume = Reanudar

assist-goal-cancel = Cancelar el objetivo

assist-goal-progress = { $turns } El modelo se vuelve { $steps } Intentados de acción; { $retries } Retrasos

assist-goal-tasks = Cadenas de tareas

assist-goal-activity = Resumen de Actividad

assist-goal-activity-help = Acciones y resultados registrados por el anfitrión. racionamiento del modelo privado nunca se muestra o se almacena aquí.

assist-goal-saved = Objetivos salvados

assist-goal-storage-error = El almacenamiento de meta cifrado no está disponible.El progreso sólo está disponible mientras este espacio de trabajo permanece abierto.

assist-goal-source-error = Se requiere una cartera de correo verificada y autoridad de almacenamiento para salvar este objetivo.

assist-goal-retrying = Retirar la solicitud de modelo interrumpida

assist-task-dependencies = Después de: { $tasks }

assist-config-title = Preajustes

assist-tool-todo-list = Taller de la lista de objetivos

assist-tool-todo-plan = Planificar una cadena de tareas

assist-tool-todo-update = Actualiza una tarea

assist-tool-goal-status = Leer el progreso objetivo

assist-setting-configurations = Captura de un preset

assist-setting-configurations-help = Seleccione cómo responde el asistente y qué acciones permiten que pueda utilizar.

assist-setting-activeConfiguration = Preset en uso

assist-setting-activeConfiguration-help = Elige un preset integrado o uno que has personalizado.

assist-goal-status-running = En ejecución

assist-goal-status-waiting-permission = A la espera de aprobación

assist-goal-status-paused = En pausa

assist-goal-status-blocked = Bloqueado; revisión o revisión requerida

assist-goal-status-completed = Completada

assist-goal-status-cancelled = Cancelada

assist-goal-status-limited = límite alcanzado

assist-task-status-pending = Pendiente

assist-task-status-running = En curso

assist-task-status-completed = Completada

assist-task-status-blocked = Bloqueado

assist-goal-event-started = El objetivo comenzado o reanudar

assist-goal-event-turn = El modelo de vuelta comenzó

assist-goal-event-review = Acción en espera de aprobación

assist-goal-event-tool = La acción intentada

assist-goal-event-retry = Modelo de solicitud retraso

assist-goal-event-paused = El objetivo se pausa

assist-goal-event-blocked = Objetivo bloqueado o declinado

assist-goal-event-completed = Objetivo concluido

assist-goal-event-cancelled = El objetivo cancelado

assist-goal-event-limited = El límite establecido alcanzado

assist-setting-agentGoals = Trabajar hacia un objetivo

assist-setting-agentGoals-help = Continuar con los objetivos activos hasta que se alcance un límite completo, bloqueado, parado o configurado.

assist-setting-agentPersistence = Salva los objetivos para volver a trabajar más tarde

assist-setting-agentPersistence-help = Mantener el objetivo limitado y el estado de tareas en el almacenamiento de navegador cifrado. Objetivos restaurados siempre requieren resumen explícito.

assist-setting-activitySummaries = Mostrar progreso y acciones completadas

assist-setting-activitySummaries-help = Mostrar acciones y resultados registrados por el anfitrión, sin racionamiento de modelo privado.

assist-setting-allowTaskTools = Plan y trayectoria de tareas

assist-setting-allowTaskTools-help = Permite los planes de tareas revisados, las cadenas de dependencia, las actualizaciones de tareas y las consultas de progreso. Esto no concede permiso de correo.

assist-setting-agentGoalMaxTurns = Requisitos por objetivo

assist-setting-agentGoalMaxTurns-help = permiten 1 para 100 solicitudes de modelo por objetivo, incluidas las solicitudes falladas. Defaultidad : 20.

assist-setting-agentGoalMaxRetries = Retrasos por objetivo

assist-setting-agentGoalMaxRetries-help = permiten 0 para 3 Requisitos de modelo fallido. Las mutaciones de Mailbox nunca se retiran automáticamente. Defaultidad : 1.

assist-setting-agentGoalRetentionDays = Mantener los objetivos salvados para (días)

assist-setting-agentGoalRetentionDays-help = Mantener objetivos cifrados para 1 para 3650 días de . Defaultidad : 30.

assist-config-help = Una configuración de antelación establece el estilo de respuesta y las acciones que el asistente puede utilizar dentro de sus permisos.

assist-config-active = Preset en uso

assist-config-edit = Preset para editar

assist-config-copy = Copiar y personalizar

assist-config-copy-name = { $name } Copia

assist-config-delete = Eliminar el preset

assist-config-preset-help = Los presetos están en construcción y sólo se leen. copiar uno para personalizarlo.

assist-config-name = Nombre Preset

assist-config-mode = Cómo funciona

assist-config-mode-chat = Chat y revisión de cada acción

assist-config-mode-agent = Trabajar a través de múltiples pasos

assist-config-personality = Responder estilo

assist-config-personality-balanced = Equilibrado

assist-config-personality-concise = Conciso

assist-config-personality-friendly = Cordial

assist-config-personality-analytical = Analíticas

assist-config-personality-custom = Instrucciones personalizadas

assist-config-instructions = Instrucciones para este preset

assist-config-profile = Proveedor de perfil de referencia

assist-config-profile-help = Esta referencia no modifica a su proveedor designado por el administrador ni sus límites de acceso.

assist-config-profile-unresolved = La referencia de perfil no se ha verificado aquí.

assist-config-confirmation = Acción confirmación

assist-config-confirm-policy = Utilizar las aprobación de default

assist-config-confirm-always = Siempre pida confirmación

assist-config-tools = Acciones permitidas

assist-config-tools-mail = mensajes y proyectos

assist-config-tools-folders = Folders y Selección

assist-config-tools-preferences = Configuraciones y mantenimiento de búsqueda

assist-config-tools-tasks = Tareas y automatización

assist-config-tool-confirmation = Solicitar aprobación

assist-config-tool-confirmation-label = Aprobación para { $tool }

assist-config-preset-chat = Chat

assist-config-preset-triage = Trial

assist-config-preset-drafting = Diseño

assist-config-preset-research = Investigación

assist-config-preset-organizing = Organizaciones

assist-translate-message = Traducir el mensaje con IA
assist-translate-message-share = Al traducir, se comparten el asunto y el texto del mensaje con tu proveedor de IA configurado.
assist-translate-message-unavailable = El texto del mensaje no está disponible. Inténtalo otra vez cuando el mensaje termine de cargarse.
assist-translate-message-withheld = La política de uso compartido actual impide que tu proveedor de IA reciba este mensaje.

assist-automatic-translation = Traducción con IA
assist-setting-autoTranslateMessages = Traducir automáticamente los mensajes al abrirlos
assist-setting-autoTranslateMessages-help = Activa esta opción para traducir los mensajes al idioma de la aplicación cuando los abras. Si se permite compartir mensajes, el asunto y el cuerpo se envían a tu proveedor de IA configurado.
