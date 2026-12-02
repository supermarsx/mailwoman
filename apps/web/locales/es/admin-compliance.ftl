# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Cumplimiento
compliance-title = Cumplimiento
compliance-intro = Los controles de protección de datos en un solo lugar: solicitudes de datos, consentimiento de cookies, retención y los registros que lleva. Cada pestaña describe lo que se puede configurar; si una configuración cumple una ley determinada lo decide el operador.
compliance-card-data-requests = Exportar y borrar los datos de un usuario a petición, con un registro de cada solicitud.
compliance-card-cookies = Inventario de cookies, categorías, banner de consentimiento y registro de consentimientos.
compliance-card-retention = Cuánto tiempo conserva datos cada almacén, la limpieza diaria y la rotación de registros.
admin-crumb-data-requests = Solicitudes de datos
admin-crumb-cookies = Cookies
admin-crumb-retention = Retención
admin-crumb-breaches = Registro de brechas
admin-crumb-restrictions = Restricciones
admin-crumb-processing-records = Registro de actividades de tratamiento
admin-crumb-dpia = Evaluaciones de impacto
admin-crumb-erasure-coverage = Cobertura del borrado
admin-crumb-encryption = Cifrado
admin-nav-restrictions = Restricciones
admin-nav-consents = Consentimientos
admin-crumb-consents = Consentimientos
compliance-card-restrictions = Cuentas cuyo tratamiento está en pausa; aplicar y levantar con un motivo.
compliance-card-consents = Consentimiento por finalidad, tasa de retirada, base jurídica y exportación del registro de consentimientos.
compliance-tab-policy = Política
compliance-tab-processing-records = Registro de actividades de tratamiento
compliance-tab-dpia = Evaluaciones de impacto
compliance-card-policy = Política de privacidad y de cookies generada a partir de su configuración, con historial de versiones.
compliance-card-processing-records = Actividades de tratamiento, destinatarios y subencargados, exportables.
compliance-card-dpia = Registro de evaluaciones de impacto relativas a la protección de datos con puntuación de riesgos y fechas de revisión.
compliance-status-policy-missing = { $count } campos del operador aún en blanco
compliance-status-policy-pending = { $count } cambios aún no incluidos en una versión
compliance-status-policy-ok = La versión { $version } está al día
compliance-status-records = { $activities } actividades, { $processors } destinatarios
compliance-status-dpia-due = { $count } evaluaciones pendientes de revisión
compliance-status-dpia-suggested = { $count } evaluaciones sugeridas
compliance-status-dpia = { $count } evaluaciones
compliance-cancel = Cancelar
compliance-close = Cerrar
compliance-policy-intro = La política de privacidad y la política de cookies se redactan a partir de los ajustes actuales, el inventario de cookies, los límites de retención y las clases de tráfico saliente. Puede sustituir el texto de cualquier sección por idioma. El texto describe cómo está configurado este servidor; si cumple una ley determinada lo decide usted.
compliance-policy-status = Estado
compliance-policy-none = Todavía no se ha registrado ninguna versión.
compliance-policy-version = Versión { $version }, registrada el { $date }
compliance-policy-pending = { $count } ajustes cambiados desde la versión actual:
compliance-policy-publish = Publicar una nueva versión
compliance-policy-open = Abrir página pública
compliance-policy-md = Descargar Markdown
compliance-policy-published = Versión { $version } publicada.
compliance-policy-unchanged = No ha cambiado nada desde la versión actual.
compliance-policy-required = Campos del operador
compliance-policy-required-note = La política no puede indicar estos datos por usted. Hasta que se rellenen, la página pública muestra un marcador de posición.
compliance-policy-required-ok = Todos los campos obligatorios del operador están rellenos.
compliance-policy-options = Opciones de publicación
compliance-policy-preview = Vista previa y sustituciones
compliance-policy-preview-note = La vista previa sigue la configuración actual. La página pública muestra la última versión registrada.
compliance-policy-document = Documento
compliance-policy-doc-privacy = Política de privacidad
compliance-policy-doc-cookies = Política de cookies
compliance-policy-language = Idioma
compliance-policy-overridden = Texto personalizado
compliance-policy-needs = Necesita:
compliance-policy-override = Sustituir texto
compliance-policy-override-label = Texto de sustitución para este idioma
compliance-policy-override-save = Guardar texto
compliance-policy-override-remove = Usar texto generado
compliance-policy-history = Historial de versiones
compliance-policy-history-row = Versión { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = registrada automáticamente
compliance-policy-kind-published = publicada
compliance-policy-first = Primera versión.
compliance-records-intro = Las actividades se generan a partir de la configuración (se desactivan con la función que describen); añada las suyas para los tratamientos que el servidor no puede ver. Los subencargados se listan a partir de las clases de tráfico saliente más los que usted añada.
compliance-records-activities = Actividades de tratamiento
compliance-records-processors = Destinatarios y subencargados
compliance-records-processors-note = Clases que llegan a terceros cuando se usa la función correspondiente. Añada los nombres de los proveedores que utiliza.
compliance-records-name = Nombre
compliance-records-source = Origen
compliance-records-generated = Generada
compliance-records-custom = Añadida por usted
compliance-records-off = desactivada
compliance-records-actions = Acciones
compliance-records-enabled = Incluir en las exportaciones y en la vista del usuario
compliance-records-save = Guardar
compliance-records-edit = Editar
compliance-records-delete = Eliminar
compliance-records-add-activity = Añadir actividad
compliance-records-add-processor = Añadir subencargado
compliance-records-export-csv = Exportar CSV
compliance-records-export-json = Exportar JSON
compliance-records-export-html = Exportar HTML
compliance-records-field-purpose = Finalidad
compliance-records-field-legalBasis = Base jurídica
compliance-records-field-subjects = Categorías de personas
compliance-records-field-categories = Categorías de datos
compliance-records-field-recipients = Destinatarios
compliance-records-field-transfers = Transferencias
compliance-records-field-retention = Retención
compliance-records-field-security = Medidas de seguridad
compliance-records-field-location = Ubicación
compliance-records-field-safeguards = Garantías
compliance-records-field-url = Enlace
compliance-records-field-notes = Notas
compliance-dpia-intro = Registre una evaluación de impacto para una función o actividad de tratamiento: descríbala, puntúe cada riesgo por probabilidad y gravedad, anote lo que lo reduce y haga el seguimiento de la revisión. Este registro recoge su evaluación; no decide si es necesaria.
compliance-dpia-suggested = Evaluaciones sugeridas
compliance-dpia-suggested-note = Estas funciones están activadas y no tienen evaluación en el registro.
compliance-dpia-start = Empezar desde una plantilla
compliance-dpia-feature-assistant = Asistente de IA
compliance-dpia-feature-openTracking = Seguimiento de aperturas
compliance-dpia-feature-analytics = Analíticas
compliance-dpia-register = Registro
compliance-dpia-empty = Aún no hay evaluaciones.
compliance-dpia-title = Título
compliance-dpia-status = Estado
compliance-dpia-version = Versión
compliance-dpia-review-date = Fecha de revisión
compliance-dpia-due = Revisión pendiente
compliance-dpia-overdue = Vencida
compliance-dpia-new = Nueva evaluación
compliance-dpia-template = Plantilla
compliance-dpia-create = Crear
compliance-dpia-saved = Guardado.
compliance-dpia-status-draft = Borrador
compliance-dpia-status-review = En revisión
compliance-dpia-status-approved = Aprobada
compliance-dpia-status-needs-prior-consultation = Requiere consulta previa
compliance-dpia-template-generic = Genérica
compliance-dpia-template-assistant = Asistente de IA
compliance-dpia-template-email-tracking = Seguimiento de correo
compliance-dpia-template-large-scale-monitoring = Supervisión a gran escala
compliance-dpia-template-new-processor = Nuevo encargado
compliance-dpia-field-description = Descripción del tratamiento
compliance-dpia-field-purposes = Finalidades
compliance-dpia-field-necessity = Necesidad
compliance-dpia-field-proportionality = Proporcionalidad
compliance-dpia-field-mitigations = Medidas de mitigación globales
compliance-dpia-field-dpoOpinion = Opinión del delegado de protección de datos
compliance-dpia-field-consultation = Consulta (personas consultadas, autoridad de control)
compliance-dpia-field-notes = Notas
compliance-dpia-risks = Riesgos
compliance-dpia-matrix = Matriz de riesgos, números de riesgo por probabilidad y gravedad
compliance-dpia-risk = Riesgo
compliance-dpia-risk-description = Descripción del riesgo
compliance-dpia-likelihood = Probabilidad
compliance-dpia-severity = Gravedad
compliance-dpia-score = Puntuación
compliance-dpia-mitigations = Mitigaciones
compliance-dpia-residual-likelihood = Probabilidad residual
compliance-dpia-residual-severity = Gravedad residual
compliance-dpia-residual = Riesgo residual
compliance-dpia-add-risk = Añadir riesgo
compliance-dpia-level-low = bajo
compliance-dpia-level-medium = medio
compliance-dpia-level-high = alto
compliance-dpia-level-veryHigh = muy alto
compliance-dpia-attachments = Adjuntos (enlaces o texto)
compliance-dpia-link-label = Etiqueta
compliance-dpia-link-url = Enlace
compliance-dpia-link-text = Texto
compliance-dpia-add-link = Añadir adjunto
compliance-dpia-history-row = Versión { $version }: { $status } por { $by }, { $date }
compliance-dpia-export-html = Exportar HTML
compliance-dpia-export-json = Exportar JSON
compliance-card-breaches = Registrar las brechas de datos personales, seguir el plazo de notificación y preparar la notificación a la autoridad y el mensaje a las personas afectadas.
admin-nav-breaches = Registro de brechas
compliance-card-encryption = Qué está cifrado en reposo, cómo se comprobó, la clave de la base de datos y una comprobación que puede ejecutar.

compliance-record-guide-step-0 = Describe el registro

compliance-record-guide-step-1 = Documentar los detalles

compliance-record-guide-step-2 = Revisión y ahorro

compliance-record-guide-activity-0 = Describe una actividad de procesamiento y por qué su organización la lleva a cabo.

compliance-record-guide-activity-1 = Recordar cuáles datos procesas, dónde va y por qué tiempo lo guardas. Utilice las políticas de su organización.

compliance-record-guide-activity-2 = Verifique la actividad antes de agregarla al registro.Los campos blancos se muestran como esculturas.

compliance-record-guide-processor-0 = Identificar el proveedor y el servicio que realiza para su organización.

compliance-record-guide-processor-1 = Documenta las garantías y enlace a los términos relevantes del proveedor o la documentación de privacidad.

compliance-record-guide-processor-2 = Verifique los detalles del proveedor antes de agregarlo al registro.Los campos blancos se muestran como escudos.

compliance-record-guide-name-activity = Utilice un título específico, como la entrega de boletines.

compliance-record-guide-name-processor = Introduce el nombre legal o registrado del proveedor.

compliance-record-guide-field-purpose = Explica por qué se necesita el tratamiento o lo que hace el proveedor.

compliance-record-guide-field-legalBasis = Recordar la base legal que su organización ha establecido para esta actividad.

compliance-record-guide-field-subjects = Lista de los grupos de personas afectadas, como los empleados o suscriptores.

compliance-record-guide-field-categories = Listar los tipos de datos personales involucrados, como direcciones de correo electrónico o identificadores de cuenta.

compliance-record-guide-field-recipients = Identificar los equipos o organizaciones externas que reciben los datos.

compliance-record-guide-field-transfers = Describe cualquier transferencia internacional y las garantías que se apliquen.

compliance-record-guide-field-retention = Dale un período de retención o el evento que desencadenará la eliminación.

compliance-record-guide-field-security = Describe medidas como controles de acceso, cifrado y registro de auditoría.

compliance-record-guide-field-location = Lista donde el proveedor procesará o almacenará los datos.

compliance-record-guide-field-safeguards = Recuerda las garantías contractuales y técnicas que ha verificado.

compliance-record-guide-field-url = Proporcionar un enlace a la documentación o términos de proveedor pertinentes.

compliance-record-guide-field-notes = Añade un contexto para las evaluaciones futuras, como el propietario o la fecha de revisión.
