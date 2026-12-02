# Translation is awaiting native review.

admin-cache-title = Mantenimiento de caché
admin-cache-help = De forma predeterminada, el contenido de correo en caché caduca tras 60 días sin uso. Abrir un mensaje caducado descarga su contenido de nuevo. Se conservan los mensajes originales, los borradores y el contenido local protegido.
admin-cache-expiry = Duración de los mensajes en caché
admin-cache-orphans = Cuerpos sin referencia y recuperación de espacio
admin-cache-advanced = Límites y programación de lotes
admin-cache-settings-help = Los cambios siguen la política, la validación y el registro de auditoría habituales de la configuración administrativa.
admin-cache-expiry-enabled = Caducar automáticamente los cuerpos de mensajes en caché
admin-cache-retention-days = Días sin uso antes de caducar
admin-cache-expiry-status = Caducidad de cuerpos en caché
admin-cache-expiry-result = Analizados: { $scanned } · Referencias de caché desvinculadas: { $detached } · Protegidos: { $protected }
admin-cache-expiry-help = Solo son aptos los cuerpos cuya recuperación desde el buzón de origen está confirmada. Los análisis y las actualizaciones de cabeceras no renuevan el plazo de inactividad.
admin-cache-inspect = Inspeccionar el almacenamiento de caché
admin-cache-inspect-help = Abra la observabilidad de la base de datos para medir el contenido en caché, los cuerpos referenciados y las copias huérfanas.
admin-cache-no-status = No se ha completado ningún lote de caducidad en este proceso del servidor.
admin-cache-settings-unavailable = No se pudo cargar la configuración de caché.
admin-cache-change-log = Historial de sincronización
admin-cache-change-log-help = Los registros antiguos de cambios caducan tras 60 días de forma predeterminada. Los clientes con tokens de sincronización anteriores reciben una respuesta de resincronización completa.
admin-cache-no-sources = Actualmente ningún buzón conectado tiene una vía confirmada para volver a descargar. Se conserva el contenido protegido.
admin-cache-wal-recycled = Se ha reciclado espacio WAL asignado; la limpieza puede continuar.
admin-cache-wal-recovery = La limpieza espera la recuperación o el punto de control del WAL. Se conservan los datos pendientes del diario.

admin-cache-removed-payload = Contenido en caché eliminado
admin-cache-oversized = Limpieza de cuerpos grandes aplazada
admin-cache-change-removed = Registros del historial de sincronización eliminados

admin-cache-parsed-copies = Copias del cuerpo procesado eliminadas
admin-cache-parsed-bytes = Datos del cuerpo procesado eliminados
admin-cache-change-chunked = Estados de sincronización limpiados por partes

# Public static representations only; process-local counters.
admin-cache-assets-title = Caché RAM de recursos estáticos públicos
admin-cache-assets-clear = Vaciar caché estática
admin-cache-assets-help = Conserva solo recursos públicos. El presupuesto cubre datos propios residentes, no respuestas en curso ni la memoria total del proceso. La página inicial y el service worker publicados pueden permanecer en caché durante el intervalo de revalidación.
admin-cache-assets-clear-help = El vaciado libera entradas retenidas; las respuestas activas terminan normalmente. La precarga activa puede rellenar la caché. Los contadores corresponden a este proceso del servidor.
admin-cache-assets-stale = Falló la actualización de la política; sigue activa la última configuración aplicada.
admin-cache-assets-applied = Configuración aplicada: { $time }
admin-cache-assets-resident = Datos propios / presupuesto
admin-cache-assets-entries = Entradas / límite
admin-cache-assets-file = Límite efectivo por archivo propio
admin-cache-assets-loads = En ejecución / límite; en cola / límite
admin-cache-assets-hits = Aciertos / cargas aceptadas / esperas compartidas
admin-cache-assets-evictions = Expulsadas / caducadas / demasiado grandes
admin-cache-assets-failures = Rechazos por ocupación / tareas fallidas
admin-cache-assets-preload = Modo de precarga; retenidas / omitidas

admin-cache-assets-encoded = Datos comprimidos / parte propia
admin-cache-assets-encoding-loads = Archivos verificados / codificaciones generadas
admin-cache-assets-encoding-help = Los archivos públicos comprimidos comparten el presupuesto de caché. Se verifican contra los bytes originales; los archivos adaptados pueden codificarse una vez al cargar la caché, con límites. Se excluyen correo, datos de API y HTML privado.
admin-cache-prepared-title = Caché de metadatos de correo preparados
admin-cache-prepared-help = Solo metadatos; cada respuesta necesita comprobaciones actuales de origen y autorización.
admin-cache-prepared-enabled = Activar metadatos preparados
admin-cache-prepared-budgetMiB = Presupuesto de RAM (MiB)
admin-cache-prepared-maxEntries = Máximo de páginas en caché
admin-cache-prepared-maxAccounts = Máximo de cuentas
admin-cache-prepared-idleSeconds = Retención inactiva (segundos)
admin-cache-prepared-limits = Los resultados retenidos y expulsados siguen contabilizados. La memoria del analizador, SQL y RSS es independiente. Los valores predeterminados no están dimensionados para 10.000 usuarios.
admin-cache-prepared-refresh = Tras publicarse, la política guardada se aplica antes de la siguiente preparación válida. Desactivar invalida los candidatos anteriores; actualice el estado de este proceso.
admin-cache-prepared-refresh-status = Actualizar estado
admin-cache-prepared-memory = RAM contabilizada / presupuesto
admin-cache-prepared-residents = Páginas / límite; cuentas / límite
admin-cache-prepared-work = Admitidos / 16; activos / 2; pendientes
admin-cache-prepared-results = Aciertos / fallos / creaciones / expulsiones
admin-cache-prepared-seeds = Inicializaciones / filas; errores de invalidación
admin-cache-prepared-unknown = Sin observar
