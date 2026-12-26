# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Configure cómo se conectan e inician sesión los usuarios en cada dominio de correo.
domain-editor-create = Crear y configurar
domain-editor-host = Host
domain-editor-port = Puerto
domain-editor-tls = Seguridad de la conexión
domain-editor-implicit = TLS desde el inicio de la conexión
domain-editor-no-tls = Sin cifrado
domain-editor-plaintext-warning = Esta conexión envía las credenciales y el correo sin cifrado de transporte.
domain-editor-auth = Autenticación
domain-editor-password = Contraseña (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth: aún no admitido
domain-editor-private = Permitir direcciones de red privada para { $protocol }
domain-editor-enabled = Activado
domain-editor-disabled = Desactivado
domain-editor-preferred = Preferido
domain-editor-mode = Modo del servidor: { $mode } (definido para todo el servidor)
domain-editor-reload = Recargar la versión del servidor
domain-editor-enable = Activar dominio
domain-editor-disable = Desactivar dominio
domain-editor-clear-preferred = Quitar dominio preferido
domain-editor-set-preferred = Establecer como dominio preferido
domain-editor-configure = Configurar { $name }
domain-editor-upstream = Ajustes de conexión
domain-editor-jmap = URL de sesión JMAP
domain-editor-mail-protocol = Protocolo de correo entrante
domain-editor-default = Usar el valor predeterminado del servidor
domain-editor-caldav-url = URL de CalDAV
domain-editor-carddav-url = URL de CardDAV
domain-editor-use-protocol = Configurar { $protocol }
domain-editor-detect = Detectar ajustes de conexión
domain-editor-proposal = Ajustes descubiertos desde { $source }. Revíselos antes de aplicarlos.
domain-editor-oauth-warning = Este proveedor requiere OAuth, que esta configuración de conexión no admite. Esta propuesta no se puede aplicar.
domain-editor-apply-proposal = Usar la propuesta en el editor
domain-editor-discovery = Política de descubrimiento
domain-editor-discovery-off = Desactivada
domain-editor-discovery-request = Detectar a petición del administrador
domain-editor-signin = Política de inicio de sesión
domain-editor-policy-help = Escriba un patrón de dirección por línea. Las reglas de la lista de bloqueo tienen prioridad.
domain-editor-allowlist = Lista de permitidos
domain-editor-blocklist = Lista de bloqueo
domain-editor-preview = Revisar cambios
domain-editor-preview-error = El servidor no proporcionó una vista previa de los cambios. No se guardó nada.
domain-editor-saved = Dominio actualizado.
domain-editor-aliases = Alias de dominio
domain-editor-aliases-help = Los alias comparten la configuración de este dominio. Los nombres de usuario se envían al servidor de origen tal como se escriben.
domain-editor-hosts = Asignaciones de hosts de inicio de sesión
domain-editor-hosts-help = Los nombres de usuario simples en estos hosts de inicio de sesión se amplían con este dominio de correo.
domain-editor-add-aliases = Nuevo alias de dominio
domain-editor-add-hosts = Nuevo host de inicio de sesión
domain-editor-remove-mapping = Quitar { $value }
domain-editor-remove = Quitar
domain-editor-add = Añadir
domain-editor-review = ¿Aplicar los cambios del dominio?
domain-editor-review-help = Los siguientes ajustes cambiarán para { $name }. Los ajustes actuales del servidor siguen vigentes hasta que los aplique.
domain-editor-apply = Aplicar cambios
domain-editor-change-upstream = Ajustes de conexión
domain-editor-change-settings = Política de descubrimiento
domain-editor-change-allowlist = Lista de permitidos de inicio de sesión
domain-editor-change-blocklist = Lista de bloqueo de inicio de sesión
domain-editor-confirm-delete = ¿Eliminar { $name }?
domain-editor-confirm-disable = ¿Desactivar { $name }?
domain-editor-confirm-switch = ¿Descartar los cambios sin guardar y abrir otro dominio?
domain-editor-confirm-reload = ¿Descartar los cambios sin guardar y recargar?
domain-editor-continue = Continuar
domain-editor-delete-help = Eliminar quita la configuración y las asignaciones de este dominio. Los dominios en uso o marcados como preferidos están protegidos, salvo que fuerce expresamente la eliminación.
domain-editor-force = Forzar la eliminación aunque este dominio sea preferido o tenga cuentas con sesión iniciada
domain-editor-stale = Este dominio cambió en el servidor. Su borrador se conserva. Recargue la versión del servidor antes de intentarlo de nuevo.
domain-editor-none = Ninguno
domain-editor-private-summary = direcciones privadas permitidas
domain-editor-before = Antes
domain-editor-after = Después
domain-editor-diagnostics = Comprobaciones de conexión y DNS
domain-editor-probe-help = Las pruebas usan los ajustes de conexión guardados. No se envían credenciales ni correo. Se permiten como máximo seis comprobaciones por minuto.
domain-editor-save-before-probe = Aplique o descarte su borrador antes de probar los ajustes guardados.
domain-editor-test-connection = Probar conexiones guardadas
domain-editor-test-dns = Comprobar DNS
domain-editor-probe-ran = Última comprobación de conexión: { $time }
domain-editor-no-endpoints = No hay endpoints específicos del dominio configurados. Esta comprobación no prueba el valor predeterminado del servidor.
domain-editor-reachable = Comprobación de conexión superada
domain-editor-unreachable = Comprobación de conexión fallida
domain-editor-tls-unavailable = Detalles TLS del par no disponibles
domain-editor-cert-expiry = El certificado caduca el { $date } (quedan { $days } días).
domain-editor-capabilities = Capacidades anunciadas
domain-editor-dns-absent = No se encontraron registros DNS coincidentes.
domain-editor-srv-order = prioridad { $priority }, peso { $weight }
domain-editor-blocked-title = Cuentas bloqueadas por falta de ajustes de conexión
domain-editor-blocked-count = { $count } cuentas necesitan configuración del dominio antes de poder iniciar sesión.
domain-editor-blocked-domain-count = { $count } cuentas afectadas
domain-editor-import-host = Servidor usado anteriormente: { $host }
domain-editor-upstream-choices = Orígenes JMAP configurados anteriormente
domain-editor-choose-upstream = Elija un origen para revisar
domain-editor-back-list = Volver a los dominios
domain-editor-pages = Páginas de configuración del dominio
domain-page-overview = Resumen
domain-page-connections = Conexiones y descubrimiento
domain-page-policy = Política de inicio de sesión
domain-page-aliases = Alias de dominio
domain-page-hosts = Nombres de host de inicio de sesión
domain-page-diagnostics = Diagnóstico
domain-editor-overview-help = Abra una página de configuración para cambiar conexiones, autenticación, reglas de acceso o asignaciones de dominio. Cada conexión tiene su propio editor.
domain-list-edit = Editar
domain-list-clone = Clonar
domain-clone-help = Copia las conexiones, los ajustes de descubrimiento y las reglas de inicio de sesión a un nuevo dominio desactivado. Los alias de dominio, los nombres de host de inicio de sesión y la asignación de dominio preferido permanecen con el original. Revise el nuevo dominio antes de activarlo.
domain-list-quick-add = Añadir rápido
domain-list-guided-add = Añadir con asistente
domain-list-search = Buscar un dominio
domain-list-no-match = Ningún dominio coincide con esta búsqueda.
domain-list-status = Estado
domain-list-connections = Conexiones
domain-list-actions = Acciones
domain-list-connections-enabled = Conexiones habilitadas ({ $active } de { $total })
domain-list-actions-for = Acciones para { $name }
domain-policy-how-title = Cómo deciden el acceso estas reglas
domain-policy-how = Estas reglas controlan el inicio de sesión en los buzones de este dominio. El servicio de correo debe aceptar primero las credenciales. Un dominio desactivado rechaza el inicio de sesión; si no, prevalece cualquier regla de la lista de bloqueo que coincida, aunque también coincida una regla de la lista de permitidos.
domain-policy-pattern-title = Patrones de dirección y ejemplos
domain-policy-patterns = Escriba una dirección de correo o un patrón por línea. La coincidencia ignora mayúsculas y minúsculas. Use * para cualquier secuencia de caracteres: alice@example.com coincide con una dirección, *@example.com coincide con ese dominio y sales*@example.com coincide con las direcciones que empiezan por sales. Son patrones de comodín sencillos, no expresiones regulares; ? no tiene significado especial.
domain-policy-empty-title = Qué significan las listas vacías
domain-policy-empty = Una lista de permitidos vacía no añade ninguna restricción de dirección. Cuando contiene una regla, la dirección debe coincidir con al menos una regla de la lista de permitidos. Una lista de bloqueo vacía no bloquea direcciones adicionales. Estas listas nunca eluden las cuentas desactivadas ni otras protecciones de inicio de sesión.
domain-policy-alias-title = Alias y nombres de usuario simples
domain-policy-alias = Las direcciones de alias se comparan con su dominio principal: alice@alias.example se comprueba como alice@parent.example. Los nombres de usuario simples se amplían con la asignación de host de inicio de sesión configurada o el dominio preferido. Estas comprobaciones de política no cambian el formato del nombre de autenticación configurado para el backend de correo.
domain-policy-limits-title = Alcance, guardado y resolución de problemas
domain-policy-limits = Son reglas de dirección, no listas de permitidos de IP o nombres de host, y no conceden acceso de administrador. Revise y aplique los cambios para guardarlos. Un rechazo aún puede aparecer como credenciales no válidas cuando los mensajes de rechazo detallados están desactivados. Use los registros de inicio de sesión para distinguir un rechazo por política de un fallo del proveedor, de la red o de la autenticación. La política por país, las restricciones de IP de origen, el ritmo de reintentos y la autenticación adicional siguen siendo controles independientes.
domain-alias-new = Añadir alias
domain-alias-edit = Editar alias
domain-alias-clone = Clonar alias
domain-alias-name = Dominio de alias
domain-alias-editor-help = Los alias heredan la configuración del dominio principal. Escriba el nombre completo del dominio de alias. Editar cambia el nombre del alias de forma atómica; clonar crea otro alias para el mismo dominio principal.
domain-alias-forbidden = No tiene permiso para cambiar los alias de dominio.

domain-overview-accounts = Cuentas conectadas

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Abrir configuración de archivos adjuntos

domain-attachments-scope = Prueba las reglas de adjuntos de dominio y servidor guardado para { $domain }. Las anulaciones de buzones individuales están fuera de esta vista previa.

domain-login-test-address = dirección del buzón

domain-login-test-address-invalid = Ingrese una dirección de buzón completa en este dominio o uno de sus alias configurados.

domain-login-test-checking = Probando inicio de sesión…

domain-login-test-egress = Conexiones salientes

domain-login-test-ews-grants = Verifique que bridge-ews esté aprobado, habilitado y que se le haya otorgado acceso a la red y al backend de la cuenta.

domain-login-test-ews-missing = El puente EWS no está registrado. Un administrador debe registrar bridge-ews, aprobarlo y otorgar acceso a la red y a la cuenta antes de habilitarlo.

domain-login-test-ews-policy = Revisar la política de EWS

domain-login-test-ews-register = Registrar puente EWS

domain-login-test-ews-review = Verifique el puente EWS, los permisos de las funciones del buzón y el acceso saliente a Exchange. Pregúntele a un administrador si no tiene acceso.

domain-login-test-failed = El servidor { $protocol } no completó la verificación de autenticación.

domain-login-test-features = Permisos de funciones

domain-login-test-help = Verifique una contraseña utilizando la información ascendente guardada para este dominio. Esto prueba la autenticación cifrada IMAP, POP3, JMAP o EWS. El cheque no crea ninguna cuenta o sesión de Mailwoman y no guarda ninguna contraseña.

domain-login-test-password = Contraseña ascendente

domain-login-test-policy = La política actual rechazó la autenticación { $protocol }.

domain-login-test-rejected = El servidor { $protocol } rechazó las credenciales.

domain-login-test-run = Inicio de sesión de prueba

domain-login-test-success = El servidor { $protocol } aceptó las credenciales en { $ms } ms.

domain-login-test-timeout = El servidor { $protocol } no respondió a tiempo.

domain-login-test-title = Probar el inicio de sesión de una cuenta

domain-login-test-tls = { $protocol } no pudo establecer una conexión TLS confiable.

domain-login-test-unavailable = Guarde y habilite un backend de correo compatible para este dominio antes de probar su inicio de sesión.

domain-login-test-unsupported = Esta configuración { $protocol } no admite una verificación de contraseña protegida.
