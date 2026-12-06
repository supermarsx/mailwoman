# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Adjuntos
compose-attachments-summary-label = Resumen de adjuntos
compose-attachments-summary =
    { $count ->
        [one] { $count } archivo
       *[other] { $count } archivos
    } · { $size } de { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } archivo
       *[other] { $count } archivos
    } · al menos { $size } de { $limit }
compose-attachments-summary-inline = Imágenes en el cuerpo: { $count } ({ $size })
compose-attachments-limit-near = Cerca del límite de { $limit } por mensaje.
compose-attachments-limit-over = Por encima del límite de { $limit } por mensaje; el envío se rechazará.
compose-attachments-row-over = Supera por sí solo el límite de { $limit } por mensaje.
compose-attachments-size-unknown = tamaño desconocido
compose-attachments-selected = Seleccionados: { $count } · { $size }
compose-attachments-clear-selection = Borrar la selección
compose-attachments-view-chips = Vista compacta
compose-attachments-view-list = Vista de lista

# Row controls.
compose-attachments-select-row = Seleccionar { $name }
compose-attachments-remove-row = Quitar { $name }
compose-attachments-row-menu = Acciones para { $name }
compose-attachments-list-menu = Acciones de la lista de adjuntos
compose-attachments-menu-label = Acciones de adjuntos

# Menu items.
compose-attachments-menu-open = Abrir
compose-attachments-menu-download = Descargar
compose-attachments-menu-archive = Descargar todo como archivo comprimido
compose-attachments-menu-archive-cancel = Cancelar la descarga
compose-attachments-menu-download-selected = Descargar la selección como archivo comprimido
compose-attachments-menu-rename = Cambiar nombre…
compose-attachments-menu-replace = Reemplazar archivo…
compose-attachments-menu-copy-name = Copiar nombre
compose-attachments-menu-copy-names = Copiar nombres
compose-attachments-menu-move = Mover
compose-attachments-menu-move-selection = Mover la selección
compose-attachments-menu-move-earlier = Un lugar antes
compose-attachments-menu-move-later = Un lugar después
compose-attachments-menu-move-first = Al principio
compose-attachments-menu-move-last = Al final
compose-attachments-menu-sort = Ordenar todo
compose-attachments-menu-sort-selection = Ordenar la selección
compose-attachments-menu-sort-name-asc = Nombre, de la A a la Z
compose-attachments-menu-sort-name-desc = Nombre, de la Z a la A
compose-attachments-menu-sort-size-asc = Tamaño, primero los más pequeños
compose-attachments-menu-sort-size-desc = Tamaño, primero los más grandes
compose-attachments-menu-sort-type-asc = Tipo, de la A a la Z
compose-attachments-menu-sort-type-desc = Tipo, de la Z a la A
compose-attachments-menu-sort-added = Orden en que se añadieron
compose-attachments-menu-sort-added-unavailable = No todos los archivos registran cuándo se añadieron.
compose-attachments-menu-sort-reverse = Invertir el orden
compose-attachments-menu-view = Vista
compose-attachments-menu-attach = Adjuntar archivos…
compose-attachments-menu-select = Seleccionar
compose-attachments-menu-select-all = Seleccionar todo
compose-attachments-menu-remove = Quitar
compose-attachments-menu-remove-all = Quitar todo
compose-attachments-menu-remove-selected = Quitar la selección
compose-attachments-menu-properties = Propiedades…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Ya está al principio.
compose-attachments-reason-at-end = Ya está al final.
compose-attachments-reason-single = Solo hay un archivo.
compose-attachments-reason-all-selected = Todos los archivos están seleccionados.
compose-attachments-reason-unavailable = No disponible para este archivo en este momento.
compose-attachments-reason-download-off = Las descargas están desactivadas por la política.
compose-attachments-reason-nothing-to-archive = No se puede descargar ningún archivo.

# Rename.
compose-attachments-rename-label = Nuevo nombre para { $name }
compose-attachments-rename-refused-empty = Escriba un nombre.
compose-attachments-rename-refused-control = El nombre contiene un carácter de control.
compose-attachments-rename-refused-separator = El nombre no puede contener / ni \.
compose-attachments-rename-refused-reserved = El nombre no puede contener : * ? " < > |
compose-attachments-rename-refused-bidi = El nombre contiene un carácter de dirección de texto que puede ocultar la extensión real.
compose-attachments-rename-refused-long = El nombre supera los { $max } bytes.
compose-attachments-rename-refused-blocked = La política de adjuntos no permite este nombre.
compose-attachments-rename-extension-warning = Cambiar la extensión no convierte el archivo. El tipo sigue siendo { $type }.
compose-attachments-rename-extension-keep = Conservar { $extension }
compose-attachments-rename-extension-change = Cambiar a { $extension }
compose-attachments-rename-extension-remove = Quitar la extensión

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } ahora se llama { $new }.
compose-attachments-renamed-duplicate = Otro archivo de la lista tiene este nombre.
compose-attachments-renamed-flagged = La política de adjuntos marca este nombre.
compose-attachments-stale = La lista cambió; no se hizo nada.
compose-attachments-moved = { $name } se movió a la posición { $position } de { $total }.
compose-attachments-moved-block = La selección se movió a las posiciones { $from } a { $to } de { $total }.
compose-attachments-sorted = Ordenado: { $order }.
compose-attachments-sorted-selection = Selección ordenada: { $order }.
compose-attachments-reversed = Orden invertido.
compose-attachments-removed = Se quitó { $name }.
compose-attachments-removed-count = Archivos quitados: { $count }.
compose-attachments-selected-count = Seleccionados: { $count }.
compose-attachments-selection-cleared = Selección borrada.
compose-attachments-undo = Deshacer
compose-attachments-undone = Deshecho.
compose-attachments-undo-stale = La lista cambió; no se deshizo nada.
compose-attachments-copied = Copiado.
compose-attachments-copy-failed = No se pudo copiar al portapapeles.
compose-attachments-replaced = { $old } se reemplazó por { $new }.
compose-attachments-replace-failed = No se pudo subir { $name }; se conservó el archivo.
compose-attachments-replace-refused-empty = { $name } está vacío.
compose-attachments-replace-refused-size = { $name } supera { $limit }.
compose-attachments-replace-refused-blocked = La política de adjuntos no permite { $name }.

# Archive download.
compose-attachments-archive-busy = Preparando la descarga…
compose-attachments-archive-done = Archivos guardados en { $name }: { $count }.
compose-attachments-archive-single = Se guardó { $name }.
compose-attachments-archive-left-out = Excluidos por la política de adjuntos: { $count }.
compose-attachments-archive-refused-files = Más de { $max } archivos; no se descargó nada.
compose-attachments-archive-refused-bytes = Más de { $size } en total; no se descargó nada.
compose-attachments-archive-refused-none = No se puede descargar ningún archivo; no se guardó nada.
compose-attachments-archive-failed-file = No se pudo leer { $name }; no se guardó nada.
compose-attachments-archive-failed = La descarga falló; no se guardó nada.
compose-attachments-archive-cancelled = Descarga cancelada.

# Properties dialog.
compose-attachments-props-title = Propiedades del adjunto
compose-attachments-props-title-selection = Propiedades de la selección ({ $count })
compose-attachments-props-name = Nombre
compose-attachments-props-size = Tamaño
compose-attachments-props-size-value = { $size } ({ $bytes } bytes)
compose-attachments-props-size-at-least = al menos { $size }
compose-attachments-props-encoded = Tamaño en el mensaje
compose-attachments-props-encoded-value = unos { $size } (estimación)
compose-attachments-props-type = Tipo declarado
compose-attachments-props-types = Tipos
compose-attachments-props-kind = Clase
compose-attachments-props-kind-attachment = Adjunto
compose-attachments-props-position = Posición
compose-attachments-props-position-value = { $position } de { $total }
compose-attachments-props-storage = Almacenamiento
compose-attachments-props-storage-local = En espera en este dispositivo hasta tener conexión
compose-attachments-props-storage-server = Almacenado en el servidor
compose-attachments-props-policy = Política de adjuntos
compose-attachments-props-policy-allowed = Permitido
compose-attachments-props-policy-flagged = Marcado
compose-attachments-props-policy-blocked = Bloqueado
compose-attachments-props-policy-unknown = No disponible
compose-attachments-props-source = Origen
compose-attachments-props-source-upload = Subido desde este dispositivo
compose-attachments-props-source-drop = Arrastrado y soltado
compose-attachments-props-source-paste = Pegado
compose-attachments-props-source-forward = Reenviado desde { $subject }
compose-attachments-props-source-forward-plain = Reenviado desde un mensaje
compose-attachments-props-source-message = Del mensaje { $subject }
compose-attachments-props-source-message-plain = De un mensaje
compose-attachments-props-source-missing = un mensaje que ya no está disponible
compose-attachments-props-source-cloud = Desde Nextcloud
compose-attachments-props-source-replace = Archivo reemplazado
compose-attachments-props-source-import = Borrador importado
compose-attachments-props-source-none = No registrado
compose-attachments-props-source-open = Abrir ese mensaje
compose-attachments-props-added = Añadido
compose-attachments-props-detected = Tipo detectado
compose-attachments-props-detected-none = No reconocido
compose-attachments-props-detected-zip = Archivo ZIP o documento de Office
compose-attachments-props-detected-exe = Programa o biblioteca de Windows
compose-attachments-props-mismatch = El contenido no coincide con la extensión { $extension }.
compose-attachments-props-dimensions = Dimensiones
compose-attachments-props-dimensions-value = { $width } × { $height } píxeles
compose-attachments-props-show-details = Mostrar detalles
compose-attachments-props-details-loading = Leyendo el archivo…
compose-attachments-props-details-failed = No se pudo leer el archivo.
compose-attachments-props-count = Número de archivos
compose-attachments-props-files = Archivos
compose-attachments-props-close = Cerrar
