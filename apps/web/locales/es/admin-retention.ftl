# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-title = Retención del registro de auditoría
admin-retention-intro = Cuánto tiempo se conservan las entradas de auditoría, por categoría. Una categoría sin valor propio sigue el predeterminado; sin predeterminado se conservan todas las entradas. Una retención legal detiene la depuración de su categoría, y una retención legal sobre el predeterminado la detiene para todas. Los cambios y las depuraciones se registran en el registro de auditoría.
admin-retention-loading = Cargando la política de retención…
admin-retention-unavailable = La retención del registro de auditoría no está disponible en este servidor.
admin-retention-never = Todavía no se ha depurado ninguna entrada.

# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = Cada almacén, lo que contiene y lo que lo depura figuran en docs/admin/retention.md.
admin-retention-stats = Depurador
admin-retention-tile-last = Última depuración
admin-retention-tile-next = Próxima depuración
admin-retention-tile-removed = Filas eliminadas en la última depuración
admin-retention-tile-state = Estado
admin-retention-state-on = Activado
admin-retention-state-off = Desactivado
admin-retention-state-running = En ejecución
admin-retention-none = No programada
admin-retention-run-heading = Ejecutar la depuración
admin-retention-dry-run = Vista previa (ensayo)
admin-retention-dry-running = Contando…
admin-retention-dry-result = Filas que se eliminarían o reducirían: { $total }
admin-retention-dry-none = Nada es más antiguo que su límite.
admin-retention-run-confirm = Ejecutar ahora
admin-retention-run-started = La depuración ha empezado. Los recuentos se actualizan al terminar.
admin-retention-run-refresh = Actualizar
admin-retention-held = { $count } cuenta(s) están bajo retención legal y se omiten.
admin-retention-stores = Almacenes
admin-retention-col-store = Almacén
admin-retention-col-data = Contiene
admin-retention-col-limit = Retención
admin-retention-col-rows = Filas
admin-retention-col-size = Tamaño
admin-retention-col-last = Última depuración
admin-retention-col-purged = Total eliminado
admin-retention-col-owner = Eliminado por
admin-retention-owner-sweeper = Depuración de retención
admin-retention-owner-existing = Su propia tarea
admin-retention-limit-days = { $days } días
admin-retention-limit-grace = { $days } días tras la caducidad
admin-retention-limit-ip = Reducido tras { $days } días
admin-retention-limit-forever = Conservado para siempre
admin-retention-limit-fixed = { $days } días (fijo)
admin-retention-limit-policy = Según la política
admin-retention-forever-warning = Un límite de 0 conserva estos datos hasta que se eliminen a mano.
admin-retention-edit = Editar
admin-retention-error = La última depuración de este almacén falló: { $error }
admin-retention-limits = Límites
admin-retention-limits-note = Los cambios se guardan por ajuste. La próxima depuración los usa.
admin-retention-charts = Gráficos
admin-retention-chart-rows = Filas por almacén
admin-retention-chart-size = Tamaño por almacén
admin-retention-chart-purged = Total de filas eliminadas
admin-retention-chart-empty = Aún no hay nada que mostrar.
admin-retention-logs = Rotación de registros
admin-retention-logs-intro = Los registros del servidor van a la salida estándar, que una plataforma de contenedores recoge y rota; defina allí sus límites. Los archivos opcionales de abajo los rota el servidor. La ocultación y los niveles se aplican a ambos.
admin-retention-logs-status = Directorio de registros { $directory }: archivo actual { $current }, { $files } archivo(s) rotado(s), { $rotated }.
admin-retention-logs-off = El registro en archivos está desactivado; el servidor escribe solo en la salida estándar.
admin-retention-logs-files = Archivos de registro
admin-retention-logs-redaction = Ocultación
admin-retention-logs-levels = Niveles
admin-retention-store-passwordChangeAudit = Cambios de contraseña
admin-retention-data-passwordChangeAudit = Cuenta, método, resultado, hora
admin-retention-store-ssoLoginAudit = Inicios de sesión únicos (SSO)
admin-retention-data-ssoLoginAudit = Proveedor, sujeto con hash, resultado, hora
admin-retention-store-dlpAudit = Coincidencias de prevención de pérdida de datos
admin-retention-data-dlpAudit = Cuenta, regla, acción, hora
admin-retention-store-assistAudit = Acceso del asistente
admin-retention-data-assistAudit = Actor, capacidad, resumen del alcance, hora
admin-retention-store-alertEvents = Alertas disparadas
admin-retention-data-alertEvents = Resumen de la alerta y destinos de entrega
admin-retention-store-jobRuns = Historial de tareas en segundo plano
admin-retention-data-jobRuns = Quién activó una ejecución, resumen
admin-retention-store-outbox = Registros de envío
admin-retention-data-outbox = Cuenta, id del mensaje, identidad, hora, último error
admin-retention-store-sessions = Sesiones de navegador
admin-retention-data-sessions = Cuenta, agente de usuario, dirección IP, dispositivo, último uso
admin-retention-store-nativeSessions = Sesiones de clientes nativos
admin-retention-data-nativeSessions = Cuenta, tipo de cliente, último uso
admin-retention-store-rememberedDevices = Dispositivos recordados
admin-retention-data-rememberedDevices = Cuenta, etiqueta del dispositivo, hash del token, caducidad
admin-retention-store-signinChallenges = Desafíos de inicio de sesión
admin-retention-data-signinChallenges = Clave del par con hash, nonce, caducidad
admin-retention-store-oidcTokens = Tokens del proveedor de inicio de sesión
admin-retention-data-oidcTokens = Hash del token, concesión, caducidad
admin-retention-store-oidcCodes = Códigos del proveedor de inicio de sesión
admin-retention-data-oidcCodes = Hash del código, dirección de redirección, caducidad
admin-retention-store-oauthTokens = Tokens OAuth
admin-retention-data-oauthTokens = Hash del token, cliente, cuenta, ámbitos
admin-retention-store-webhookNonces = Nonces de webhook
admin-retention-data-webhookNonces = Id del webhook, nonce, hora
admin-retention-store-sourceFailures = Fallos por dirección de origen
admin-retention-data-sourceFailures = Dirección IP de origen, horas de los fallos, caducidad del bloqueo
admin-retention-store-imageHandles = Identificadores de enlaces de imagen
admin-retention-data-imageHandles = Reclamaciones de una imagen a través de proxy
admin-retention-store-authHistoryIp = IP en el historial de autenticación
admin-retention-data-authHistoryIp = Dirección IP de cada evento de autenticación
admin-retention-store-auditLogIp = IP en las entradas de auditoría
admin-retention-data-auditLogIp = Dirección IP de cada entrada de auditoría
admin-retention-store-auditLog = Registro de auditoría
admin-retention-data-auditLog = Acciones de administrador y de seguridad, actores, dirección IP
admin-retention-store-authHistory = Historial de autenticación
admin-retention-data-authHistory = Nombre de usuario probado, resultado, dirección IP, agente de usuario, país
admin-retention-store-requestMetrics = Métricas de solicitudes
admin-retention-data-requestMetrics = Histogramas de latencia por clase de ruta
admin-retention-store-clientTiming = Tiempos de carga del navegador
admin-retention-data-clientTiming = Histogramas anónimos de tiempos de carga
admin-retention-store-protectionEvents = Decisiones de protección de solicitudes
admin-retention-data-protectionEvents = Decisiones por cliente con hash
admin-retention-store-protectionSubjects = Contadores de protección de solicitudes
admin-retention-data-protectionSubjects = Contadores por cliente con hash, cuenta o administrador
admin-retention-store-sessionWatch = Vigilancia de sesiones
admin-retention-data-sessionWatch = Huellas de sesión para detectar robos
admin-retention-store-dsrRequests = Solicitudes de datos
admin-retention-data-dsrRequests = Solicitudes y su traza
admin-retention-store-openTracking = Seguimiento de aperturas
admin-retention-data-openTracking = Tokens de seguimiento y eventos de apertura
admin-retention-store-diagnostics = Ejecuciones de diagnóstico
admin-retention-data-diagnostics = Resultados de diagnóstico
admin-retention-store-securityNotices = Avisos de seguridad
admin-retention-data-securityNotices = Avisos en la aplicación por cuenta
admin-retention-store-usageCounters = Contadores de uso
admin-retention-data-usageCounters = Contadores por cuenta
admin-retention-store-accountGeo = Países de inicio de sesión
admin-retention-data-accountGeo = Países desde los que ha iniciado sesión una cuenta
admin-retention-store-uploads = Subidas sin adjuntar
admin-retention-data-uploads = Archivos subidos que aún no están adjuntos
admin-retention-store-logFiles = Archivos de registro del servidor
admin-retention-data-logFiles = Líneas de registro escritas por el servidor
admin-retention-classes = Clases de retención
admin-retention-classes-intro = Cada almacén pertenece a una clase. Una clase fija un tope en días; con el límite de clase activado, el límite propio de un almacén se ajusta a él. Largo no debe ser inferior a medio, y medio no inferior a corto.
admin-retention-class-short = Corto: datos operativos
admin-retention-class-medium = Medio: historial de seguridad y de inicio de sesión
admin-retention-class-long = Largo: registros de auditoría y de solicitudes
admin-retention-class-short-about = Sesiones, tokens, límites de frecuencia, historial de tareas y métricas.
admin-retention-class-medium-about = Historial de inicio de sesión, historial de protección de solicitudes, avisos de seguridad y contadores de uso.
admin-retention-class-long-about = Auditoría de seguridad, acciones de administrador, solicitudes de datos, registros de consentimiento y lápidas. Se puede mover al archivo sellado.
admin-retention-class-days = Tope: { $days } días.
admin-retention-class-days-forever = Conservado para siempre.
admin-retention-class-enforce-on = El límite de clase está activado: el límite propio de cada almacén se ajusta al tope de su clase, y 0 cuenta como el tope.
admin-retention-class-enforce-off = El límite de clase está desactivado: cada almacén mantiene el límite establecido para él. Los topes se muestran como comparación.
admin-retention-exceeds-class = su propio límite supera el tope de la clase
admin-retention-archivable = se puede archivar
admin-retention-warn-mediumBelowShort = La clase media está por debajo de la clase corta. Se eleva para igualarla.
admin-retention-warn-longBelowMedium = La clase larga está por debajo de la clase media. Se eleva para igualarla.
admin-retention-warn-longForever = La clase larga se conserva para siempre. Las filas nunca se eliminan del archivo.
admin-retention-age-charts = Antigüedad de las filas almacenadas
admin-retention-age-chart = { $class }
admin-retention-age-under = Menos de { $days } días
admin-retention-age-between = De { $from } a { $to } días
admin-retention-age-over = Más de { $days } días
admin-retention-archive = Archivo a largo plazo
admin-retention-archive-intro = Con el archivo activado, las filas de la clase larga que superan el límite de su almacén pasan a archivos comprimidos y sellados en lugar de eliminarse. Cada archivo está encadenado al anterior, así que una comprobación detecta un archivo modificado o ausente. Los archivos se eliminan cuando superan el límite de la clase larga, salvo que el archivo esté bajo retención legal.
admin-retention-archive-stats = Archivo
admin-retention-archive-state = Archivo
admin-retention-archive-segments = Archivos
admin-retention-archive-rows = Filas
admin-retention-archive-size = Tamaño
admin-retention-archive-verified = Última comprobación
admin-retention-archive-failing = Archivos que no pasan la comprobación
admin-retention-archive-dir-invalid = El directorio del archivo no es válido. No puede contener segmentos de directorio superior.
admin-retention-archive-hold = El archivo está bajo retención legal. No se elimina ningún archivo.
admin-retention-archive-key = Los archivos nuevos se sellan con la generación de clave { $generation } y se escriben en { $directory }. Aumente la generación para rotar la clave; los archivos anteriores se siguen comprobando con su propia generación.
admin-retention-archive-verify = Comprobar el archivo ahora
admin-retention-verify-ok = Los { $count } archivo(s) superaron la comprobación.
admin-retention-verify-failed = { $failed } de { $count } archivo(s) no superaron la comprobación.
admin-retention-archive-search = Buscar filas archivadas
admin-retention-archive-store = Almacén
admin-retention-archive-row-key = Id de fila
admin-retention-archive-account = Id de cuenta
admin-retention-archive-find = Buscar
admin-retention-archive-nohits = Ninguna fila archivada coincide.
admin-retention-archive-restore = Restaurar el archivo
admin-retention-restored = { $count } fila(s) restaurada(s).
admin-retention-archive-seq = N.º
admin-retention-archive-range = Intervalo de fechas
admin-retention-archive-check = Comprobación
admin-retention-archive-ok = Superada
admin-retention-archive-purged = Eliminado
admin-retention-archive-export = Descargar
admin-retention-userrules = Reglas definidas por los usuarios
admin-retention-userrules-intro = Los usuarios pueden definir reglas de retención para sus propias carpetas y correo. Estos límites se aplican a todas las reglas; las reglas del usuario se ejecutan como una tarea diaria a través del motor de correo.
admin-retention-userrules-state = Reglas de usuario
admin-retention-userrules-users = Usuarios con reglas
admin-retention-userrules-rules = Reglas activas
admin-retention-userrules-changed = Mensajes modificados, últimos 30 días
admin-retention-userrules-lastjob = Última tarea

admin-retention-store-complianceMail = Notificaciones por correo
admin-retention-data-complianceMail = Notificaciones por correo

admin-retention-store-operationalIncidents = Incidentes operativos
admin-retention-data-operationalIncidents = Incidentes operativos

# Scheduled retention jobs.
admin-retention-jobs = Tareas de retención programadas
admin-retention-jobs-intro = El servidor programa estas tres tareas por sí mismo. En un servidor que ya tenía cuentas al actualizarse, cada tarea se ejecuta primero durante 7 días como vista previa que no cambia nada y registra lo que cambiaría. Una tarea desactivada sigue desactivada tras un reinicio.
admin-retention-jobs-col-job = Tarea
admin-retention-jobs-col-state = Estado
admin-retention-jobs-col-next = Próxima ejecución
admin-retention-jobs-col-preview = Última vista previa
admin-retention-jobs-starts = Solo vista previa; empieza a eliminar el { $date }
admin-retention-jobs-no-preview = Aún no hay vista previa
admin-retention-jobs-would = Cambiaría { $count } (vista previa del { $date })
admin-retention-job-user_retention = Reglas de retención de las personas
admin-retention-job-user_retention-what = Ejecuta las reglas propias de cada persona para correo, calendario y notas, y las reglas de correo de toda la organización.
admin-retention-job-retention_archive = Comprobación del archivo
admin-retention-job-retention_archive-what = Comprueba los archivos del archivo y elimina los que superan la clase de retención larga.
admin-retention-job-gc_uploads = Limpieza de subidas
admin-retention-job-gc_uploads-what = Elimina los archivos subidos con más de 30 días a los que no hace referencia ningún borrador guardado, foto de contacto ni envío.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Crear caso de evidencia

admin-retention-evidence-create-confirm = Registre un caso para los segmentos de archivo seleccionados. El caso y las sumas de verificación serán visibles para los administradores de pruebas globales.

admin-retention-evidence-download-confirm = Descargue pruebas de este caso. La descarga se registra en el registro de auditoría.

admin-retention-evidence-empty = Casos sin evidencia

admin-retention-evidence-failed = Algunos segmentos no se pudieron verificar.

admin-retention-evidence-intro = Seleccione segmentos de archivo para registrar sus metadatos y sumas de verificación en un manifiesto de evidencia. La retención de archivos existente y las retenciones legales aún rigen los archivos.

admin-retention-evidence-loading = Cargando casos de evidencia...

admin-retention-evidence-manifest = Descargar manifiesto

admin-retention-evidence-match = Todos los segmentos coinciden con el manifiesto.

admin-retention-evidence-more = Cargar más casos

admin-retention-evidence-reference = Referencia del caso

admin-retention-evidence-select = Seleccione { $store } segmento { $sequence } como evidencia

admin-retention-evidence-selected = { $count } de 16 segmentos seleccionados

admin-retention-evidence-status-changed = Suma de comprobación o metadatos cambiados

admin-retention-evidence-status-match = Verificado

admin-retention-evidence-status-unavailable = No disponible o ilegible

admin-retention-evidence-title = Casos de evidencia

admin-retention-evidence-verify = Verificar evidencia
