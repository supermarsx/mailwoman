# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Claves de API
apikeys-heading = Claves de API
apikeys-intro = Cree claves con alcance limitado para scripts e integraciones. Cada clave se guarda con hash, se muestra una sola vez y se puede revocar individualmente. Conceda el alcance mínimo que funcione.

apikeys-label = Etiqueta
apikeys-label-aria = Etiqueta de la clave
apikeys-label-placeholder = p. ej., script de copia de seguridad

apikeys-create = Crear clave
apikeys-saved = Ya la he guardado

apikeys-reveal-warning = Copie este secreto ahora — se muestra una sola vez y no se puede volver a obtener.
apikeys-copy = Copiar
apikeys-copy-aria = Copiar el secreto al portapapeles
apikeys-copied = Copiado al portapapeles

apikeys-error-need-label = asigne una etiqueta a la clave para reconocerla más tarde
apikeys-error-create = no se pudo crear la clave
apikeys-error-revoke = no se pudo revocar la clave

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Claves existentes
apikeys-existing = Claves existentes
apikeys-none = Aún no hay claves.
apikeys-created = creada el { $date }
apikeys-last-used = último uso el { $date }
apikeys-never-used = nunca usada
apikeys-revoked-at = revocada el { $date }
apikeys-revoke = Revocar
apikeys-status-active = Activa
apikeys-status-revoked = Revocada

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Alcance
apikeys-capabilities = Capacidades
apikeys-cap-read = Leer
apikeys-cap-send = Enviar
apikeys-cap-delete = Eliminar
apikeys-surface = Ámbito
apikeys-surface-mail-label = Correo
apikeys-surface-pim-label = PIM (calendario / tareas / notas / contactos)
apikeys-accounts = Cuentas
apikeys-all-accounts = Todas las cuentas
apikeys-folders = Carpetas
apikeys-all-folders = Todas las carpetas
apikeys-folder-ids = ID de carpetas (separados por comas)
apikeys-folder-subset-aria = Subconjunto de carpetas
apikeys-constraints = Restricciones
apikeys-expiry = Validez (días)
apikeys-expiry-recommended = Elige un periodo de validez corto para limitar el tiempo de uso de una clave robada.
apikeys-expiry-policy = Tu administrador exige una fecha de caducidad. El máximo de días es { $days }.
apikeys-expiry-never = Sin caducidad (no recomendado)
apikeys-expiry-invalid = Introduce un número entero positivo de días.
apikeys-expiry-too-long = Introduce un número entero de días entre 1 y { $days }.
apikeys-rate-limit = Límite de frecuencia (solicitudes/min, vacío = ilimitado)
apikeys-rate-limit-aria = Límite de frecuencia
apikeys-ip-allowlist = Lista de IP permitidas (CIDR/IP, separadas por comas; vacío = cualquiera)
apikeys-ip-allowlist-aria = Lista de IP permitidas
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = leer
apikeys-verb-send = enviar
apikeys-verb-delete = eliminar
apikeys-summary-mail = correo
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = sin acciones
apikeys-summary-nothing = nada
apikeys-summary-none = ninguno
apikeys-summary-verbs-on = { $verbs } en { $surfaces }
apikeys-summary-all-accounts = todas las cuentas
apikeys-summary-accounts = cuentas: { $ids }
apikeys-summary-all-folders = todas las carpetas
apikeys-summary-folders = carpetas: { $ids }
apikeys-summary-expires = caduca el { $date }
apikeys-summary-rate = { $n } solic./min
apikeys-summary-ips = IP: { $ips }
apikeys-summary-mcp-tools = Herramientas MCP: { $tools }
apikeys-summary-unattended = Envío DESATENDIDO

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Claves MCP
apikeys-mcp-heading = Claves MCP
apikeys-mcp-intro = Conceda a un agente de IA (mediante el Model Context Protocol) exactamente las herramientas que elija. Los cuerpos de los mensajes devueltos al agente se marcan como entrada no fiable. Cada herramienta se concede individualmente.
apikeys-mcp-label-aria = Etiqueta de la clave MCP
apikeys-mcp-label-placeholder = p. ej., agente asistente
apikeys-mcp-create = Crear clave MCP
apikeys-mcp-reveal-warning = Copie este secreto ahora — se muestra una sola vez.
apikeys-mcp-error-need-label = asigne una etiqueta a la clave MCP
apikeys-mcp-error-need-tool = conceda al menos una herramienta
apikeys-mcp-error-create = no se pudo crear la clave MCP

apikeys-tools = Herramientas
apikeys-tools-group = Herramientas MCP
apikeys-outbox-suffix = (sujeto a la Bandeja de salida)

apikeys-unattended-aria = Envío desatendido
apikeys-unattended-allow = Permitir el envío desatendido (omite la Bandeja de salida — requiere la refrendación de un administrador)
apikeys-unattended-pending = El envío desatendido permanece inactivo hasta que un administrador refrende esta clave.
apikeys-unattended-disclosure = De forma predeterminada, un envío concedido llega a su Bandeja de salida y espera a que usted lo confirme en la aplicación — la automatización no puede enviar por sí sola. El envío desatendido ELIMINA ese paso de intervención humana, de modo que esta clave puede enviar correo sin confirmación. Además, requiere que un administrador refrende la clave. Concédalo solo a automatizaciones en las que confíe plenamente; una clave de envío desatendido comprometida puede enviar correo en su nombre sin ningún aviso.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Buscar correo
apikeys-tool-mail-search-desc = Buscar mensajes. Los resultados se marcan como entrada no fiable.
apikeys-tool-mail-read-label = Leer correo
apikeys-tool-mail-read-desc = Leer el cuerpo de un mensaje. Los cuerpos se marcan como entrada no fiable.
apikeys-tool-folders-list-label = Listar carpetas
apikeys-tool-folders-list-desc = Listar las carpetas del buzón.
apikeys-tool-drafts-create-label = Crear borradores
apikeys-tool-drafts-create-desc = Crear un borrador de mensaje (nunca se envía automáticamente).
apikeys-tool-mail-send-label = Enviar correo
apikeys-tool-mail-send-desc = Poner un mensaje en la Bandeja de salida para confirmarlo en la aplicación.
apikeys-tool-calendar-read-label = Leer calendario
apikeys-tool-calendar-read-desc = Leer eventos del calendario.
apikeys-tool-calendar-propose-label = Proponer eventos
apikeys-tool-calendar-propose-desc = Proponer (sin confirmar) eventos del calendario.
apikeys-tool-tasks-read-label = Leer tareas
apikeys-tool-tasks-read-desc = Leer tareas.
apikeys-tool-tasks-write-label = Escribir tareas
apikeys-tool-tasks-write-desc = Crear o actualizar tareas.
apikeys-tool-contacts-read-label = Leer contactos
apikeys-tool-contacts-read-desc = Leer contactos.
apikeys-surface-scripts-label = Administrar scripts Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API y claves MCP

apikeys-access-intro = Administre credenciales para scripts, integraciones y clientes MCP.

apikeys-api-tools = API permisos de herramienta

apikeys-api-tools-help = Descubra las herramientas otorgadas con GET /api/v1/tools y llámelas con POST /api/v1/tools/ seguido del nombre de la herramienta. Las concesiones de herramientas requieren acceso a todas las carpetas.

apikeys-clear-filters = Limpiar filtros

apikeys-column-expires = Vence

apikeys-column-identity = clave

apikeys-column-last-used = último usado

apikeys-column-permissions = Permisos

apikeys-column-status = Estado

apikeys-date-unknown = Desconocido

apikeys-empty-help = Cree una clave API para un script o integración, o una clave MCP para un cliente que utiliza herramientas.

apikeys-filter-all = todas las llaves

apikeys-filter-all-statuses = Todos los estados

apikeys-filter-api = API claves

apikeys-filter-mcp = Claves MCP

apikeys-filter-status = Estado clave

apikeys-filter-type = Tipo de clave

apikeys-list-error = No se pudieron cargar las claves.

apikeys-no-expiry = Sin caducidad

apikeys-no-matches = Ninguna clave coincide con tus filtros.

apikeys-release-disclosure = La liberación de la bandeja de salida requiere un envío desatendido y la aprobación de un administrador. Puede transmitir correo que está esperando revisión.

apikeys-results = Mostrando { $shown } de { $total } claves · { $active } activas

apikeys-revoke-detail = Esta clave dejará de funcionar inmediatamente. Cualquier cliente que lo utilice necesitará una clave de reemplazo.

apikeys-revoke-key = Revocar: { $name }

apikeys-revoke-success = Clave revocada.

apikeys-revoke-title = ¿Revocar { $name }?

apikeys-search = Claves de búsqueda

apikeys-status-expired = Caducado

apikeys-status-inactive = Inactivo

apikeys-tool-attachments-download-desc = Lea un archivo adjunto de hasta 512 KiB según la política de archivos adjuntos del buzón.

apikeys-tool-attachments-download-label = Descargar un archivo adjunto

apikeys-tool-attachments-forward-desc = Reenvíe un archivo adjunto aprobado por políticas para su revisión en la Bandeja de salida.

apikeys-tool-attachments-forward-label = Poner en cola un archivo adjunto hacia adelante

apikeys-tool-attachments-list-desc = Enumere los nombres de los archivos adjuntos, los tipos MIME y los tamaños de un mensaje.

apikeys-tool-attachments-list-label = Listar archivos adjuntos

apikeys-tool-calendar-list-desc = Enumere los calendarios de la cuenta.

apikeys-tool-calendar-list-label = Listar calendarios

apikeys-tool-contacts-books-desc = Enumere las libretas de direcciones de la cuenta.

apikeys-tool-contacts-books-label = Listar libretas de direcciones

apikeys-tool-contacts-delete-desc = Eliminar un contacto por ID.

apikeys-tool-contacts-delete-label = Eliminar contacto

apikeys-tool-contacts-export-desc = Exporte contactos con nombre como vCard o CSV.

apikeys-tool-contacts-export-label = Exportar contactos seleccionados

apikeys-tool-contacts-write-desc = Crea o actualiza un contacto. Proporcione una identificación de contacto para actualizar.

apikeys-tool-contacts-write-label = Guardar contacto

apikeys-tool-count = { $count ->
        [one] { $count } herramienta
        [many] { $count } herramientas
       *[other] { $count } herramientas
    }

apikeys-tool-drafts-discard-desc = Mueve un borrador no enviado a la Papelera.

apikeys-tool-drafts-discard-label = Descartar borrador

apikeys-tool-drafts-list-desc = Enumere los mensajes en la carpeta Borradores.

apikeys-tool-drafts-list-label = Lista de borradores

apikeys-tool-drafts-queue-desc = Envíe un borrador a la Bandeja de salida para su revisión.

apikeys-tool-drafts-queue-label = Poner en cola el borrador existente

apikeys-tool-events-delete-desc = Eliminar un evento del calendario o una serie recurrente.

apikeys-tool-events-delete-label = Eliminar evento

apikeys-tool-events-write-desc = Guarde un evento del calendario sin enviar invitaciones.

apikeys-tool-events-write-label = Crear o editar evento

apikeys-tool-folders-create-desc = Crea una carpeta de usuario. Proporcione una identificación principal para anidarlo.

apikeys-tool-folders-create-label = Crear carpeta

apikeys-tool-folders-delete-desc = Elimine una carpeta de usuario y, opcionalmente, elimine sus mensajes.

apikeys-tool-folders-delete-label = Eliminar carpeta de usuario

apikeys-tool-folders-rename-desc = Cambie el nombre de una carpeta de usuario.

apikeys-tool-folders-rename-label = Cambiar nombre de carpeta

apikeys-tool-group-attachments = Adjuntos

apikeys-tool-group-calendar = Calendario

apikeys-tool-group-contacts = Contactos

apikeys-tool-group-drafts = Borradores

apikeys-tool-group-events = Eventos

apikeys-tool-group-folders = Carpetas de usuario

apikeys-tool-group-keys = llaves

apikeys-tool-group-messages = Mensajes

apikeys-tool-group-notes = Notas

apikeys-tool-group-notifications = Notificaciones

apikeys-tool-group-outbox = Bandeja de salida

apikeys-tool-group-sent = Enviado

apikeys-tool-group-settings = Configuración del buzón

apikeys-tool-group-spam = spam

apikeys-tool-group-tasks = Tareas

apikeys-tool-group-templates = Plantillas

apikeys-tool-group-trash = basura

apikeys-tool-keys-list-desc = Enumere las etiquetas de clave API y MCP de la cuenta, los prefijos públicos y los metadatos de estado.

apikeys-tool-keys-list-label = Listar metadatos clave

apikeys-tool-keys-public-list-desc = Enumere las huellas dactilares y los metadatos de identidad de las claves criptográficas de la cuenta.

apikeys-tool-keys-public-list-label = Listar identidades de clave pública

apikeys-tool-mail-archive-desc = Mover un mensaje a Archivo.

apikeys-tool-mail-archive-label = Archivar mensaje

apikeys-tool-mail-delete-desc = Elimina un mensaje por ID y elimínalo de todas las carpetas.

apikeys-tool-mail-delete-label = Eliminar permanentemente el correo electrónico

apikeys-tool-mail-flag-desc = Establece la bandera en un mensaje.

apikeys-tool-mail-flag-label = Marcar o quitar la bandera

apikeys-tool-mail-forward-desc = Reenviar el texto del mensaje para revisarlo en la Bandeja de salida. Se omiten los archivos adjuntos originales.

apikeys-tool-mail-forward-label = Poner en cola un mensaje reenviar

apikeys-tool-mail-mark-read-desc = Establece el estado de lectura de un mensaje.

apikeys-tool-mail-mark-read-label = Marcar como leído o no leído

apikeys-tool-mail-move-desc = Mueve un mensaje a un buzón por ID de carpeta.

apikeys-tool-mail-move-label = Mover mensaje

apikeys-tool-mail-smart-archive-desc = Mueva un mensaje a un destino de Smart Archive revisado.

apikeys-tool-mail-smart-archive-label = Aplicar archivo inteligente

apikeys-tool-mail-smart-archive-preview-desc = Sugiera destinos a partir del historial de presentación reciente.

apikeys-tool-mail-smart-archive-preview-label = Vista previa del archivo inteligente

apikeys-tool-mailbox-settings-list-desc = Lea las preferencias de buzones admitidas, sus tipos de valores y si se pueden cambiar.

apikeys-tool-mailbox-settings-list-label = Leer la configuración del buzón

apikeys-tool-mailbox-settings-write-desc = Actualice una preferencia admitida, como vistas previas de mensajes, estilo de cita o comportamiento de Archivo inteligente.

apikeys-tool-mailbox-settings-write-label = Cambiar la configuración del buzón

apikeys-tool-notes-list-desc = Lea las notas de la cuenta.

apikeys-tool-notes-list-label = Lista de notas

apikeys-tool-notes-write-desc = Crea o actualiza una nota. Proporcione una identificación de nota para actualizar.

apikeys-tool-notes-write-label = guardar nota

apikeys-tool-notifications-list-desc = Leer notificaciones del centro de notificaciones de la cuenta.

apikeys-tool-notifications-list-label = Lista de notificaciones

apikeys-tool-notifications-mark-read-desc = Establece el estado de lectura de una notificación.

apikeys-tool-notifications-mark-read-label = Marcar notificación como leída

apikeys-tool-outbox-cancel-desc = Cancelar un envío pendiente a la Bandeja de salida.

apikeys-tool-outbox-cancel-label = Cancelar envío pendiente

apikeys-tool-outbox-list-desc = Enumere los envíos pendientes de la bandeja de salida, incluido el correo retenido.

apikeys-tool-outbox-list-label = Lista de envíos pendientes

apikeys-tool-outbox-release-desc = Liberar un artículo retenido para revisión e intentar entregarlo.

apikeys-tool-outbox-release-label = Liberar correo retenido

apikeys-tool-sensitive = sensible

apikeys-tool-sent-list-desc = Enumere los mensajes en la carpeta Enviados.

apikeys-tool-sent-list-label = Lista de mensajes enviados

apikeys-tool-spam-list-desc = Enumera los mensajes en la carpeta Basura.

apikeys-tool-spam-list-label = Lista de spam

apikeys-tool-spam-mark-desc = Marca un mensaje como spam y muévelo a basura.

apikeys-tool-spam-mark-label = Marcar como spam

apikeys-tool-spam-not-spam-desc = Borre la marca de spam, marque un mensaje como no spam y muévalo a la Bandeja de entrada.

apikeys-tool-spam-not-spam-label = Marcar como no spam

apikeys-tool-templates-delete-desc = Eliminar una plantilla de respuesta personal por ID.

apikeys-tool-templates-delete-label = Eliminar plantilla personal

apikeys-tool-templates-list-desc = Lea las plantillas de respuesta disponibles para esta cuenta.

apikeys-tool-templates-list-label = Plantillas de lista

apikeys-tool-templates-personal-list-desc = Lea sus plantillas de respuestas personales.

apikeys-tool-templates-personal-list-label = Leer plantillas personales

apikeys-tool-templates-replace-personal-desc = Guarde una colección completa de plantillas personales. Una colección vacía lo borra.

apikeys-tool-templates-replace-personal-label = Reemplazar plantillas personales

apikeys-tool-templates-write-desc = Guarde un título y un cuerpo para una plantilla de respuesta personal.

apikeys-tool-templates-write-label = Crear o editar plantilla personal

apikeys-tool-trash-empty-desc = Elimina permanentemente hasta 100 mensajes de la Papelera revisados por llamada.

apikeys-tool-trash-empty-label = Vaciar la papelera

apikeys-tool-trash-list-desc = Enumere los mensajes en la carpeta Papelera.

apikeys-tool-trash-list-label = Listar mensajes eliminados

apikeys-tool-trash-move-desc = Mueve un mensaje a la Papelera.

apikeys-tool-trash-move-label = Mover a la papelera

apikeys-tool-trash-restore-desc = Mueve un mensaje descartado a la Bandeja de entrada.

apikeys-tool-trash-restore-label = Restaurar desde la Papelera

apikeys-tool-warning-archive = Saca el mensaje de sus carpetas actuales. Confirma el destino.

apikeys-tool-warning-calendar = Cambia los detalles del calendario. Confirme primero el evento y los asistentes.

apikeys-tool-warning-delete-folder = Elimina permanentemente una carpeta y puede eliminar sus mensajes. Confirme la carpeta y si desea eliminar su contenido.

apikeys-tool-warning-delete-mail = Elimina mensajes permanentemente. Confirme los mensajes exactos antes de permitir que el cliente los elimine.

apikeys-tool-warning-delete-record = Elimina un registro de cuenta. Primero confirme el artículo exacto.

apikeys-tool-warning-export = Comparte datos de contacto con este cliente. Confirme qué contactos exportar.

apikeys-tool-warning-release = Puede enviar correos electrónicos retenidos como usted sin mayor revisión. Requiere aprobación del administrador.

apikeys-tool-warning-settings = Cambia el comportamiento del buzón. Confirma la preferencia y su nuevo valor.

apikeys-tool-warning-share = Pone en cola contenido potencialmente privado. Confirma los destinatarios y lo que recibirán.

apikeys-tool-warning-template-edit = Puede sobrescribir una plantilla personal. Primero confirme la ID de la plantilla y el contenido.

apikeys-tool-warning-templates = Reemplaza todas tus plantillas personales. Confirma la nueva colección antes de guardar.

apikeys-tools-no-matches = Ninguna herramienta coincide con su búsqueda.

apikeys-tools-search = encontrar una herramienta

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = Envío desatendido aprobado
