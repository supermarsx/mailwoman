# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: es · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Cuenta de correo
linked-accounts-primary = Cuenta de inicio de sesión
linked-accounts-unavailable = No disponible
linked-accounts-title = Buzones vinculados
linked-accounts-description = Acceda a otro buzón sin perder su inicio de sesión principal. Cada buzón conserva sus propias preferencias, identidades, firmas, carpetas y borradores.
linked-accounts-add = Vincular un buzón
linked-accounts-address = Nombre de usuario o dirección de correo
linked-accounts-password = Contraseña
linked-accounts-name = Nombre para mostrar (opcional)
linked-accounts-verify-help = Verifique las credenciales del buzón. Si esta cuenta exige un segundo factor, complételo en el paso siguiente. Su inicio de sesión principal no cambia.
linked-accounts-fields-required = Introduzca un nombre de usuario y una contraseña. El nombre para mostrar opcional debe tener como máximo 128 caracteres.
linked-accounts-submit = Verificar y vincular
linked-accounts-cancel = Cancelar
linked-accounts-disabled = La política de su cuenta desactiva la vinculación de buzones.
linked-accounts-limit = Ha alcanzado el número máximo de buzones vinculados que permite la política.
linked-accounts-reauth = El acceso a este buzón ha caducado. Renueve el acceso para seguir usándolo.
linked-accounts-unlink = Desvincular buzón
linked-accounts-unlink-confirm = Confirmar desvinculación
linked-accounts-open = Abrir buzón
linked-accounts-unlink-help = Esto elimina el acceso a través de su cuenta principal. No elimina el buzón ni sus mensajes.
linked-accounts-switch-failed = No se pudo abrir el buzón. Su buzón anterior no se ha sustituido de forma silenciosa.
linked-accounts-changed = Su inicio de sesión cambió. Vuelva a abrir los buzones vinculados antes de continuar.
linked-accounts-factor-title = Verificar este buzón
linked-accounts-factor-help = Complete el segundo factor del buzón vinculado. Esto no cambia su inicio de sesión principal.
linked-accounts-error = No se pudo completar la solicitud del buzón. Inténtelo de nuevo tras revisar su cuenta y su conexión.
linked-accounts-failed-reason = La solicitud del buzón no se completó. { $reason }
linked-accounts-switch-failed-reason = No se pudo abrir el buzón. { $reason }
linked-accounts-unlink-failed = No se pudo desvincular el buzón. { $reason }
linked-accounts-renew-gone = Este buzón ya no está vinculado.
linked-accounts-enrollment-required = Configure el segundo factor requerido iniciando sesión por separado en ese buzón y vuelva a intentar vincularlo.
linked-accounts-password-change-required = Cambie la contraseña de este buzón mediante su propio inicio de sesión y vuelva a intentar vincularlo.
linked-accounts-challenge-expired = La verificación ha caducado. Empiece de nuevo a vincular el buzón.
linked-accounts-use = Usar buzones vinculados
linked-accounts-use-help = Permite el acceso a sus buzones vinculados cuando su administrador lo autorice. Desactivarlo no elimina los vínculos ni sus buzones.
linked-accounts-primary-preference = Cambie a su cuenta principal para modificar esta preferencia.
linked-accounts-backend-unsupported = Los buzones vinculados admiten actualmente cuentas IMAP, POP3 y EWS nativas verificadas. No se admiten cuentas de proxy ni de SSO.
linked-accounts-verification-required = Complete la verificación del inicio de sesión y vuelva a intentarlo.
linked-accounts-retry = Reintentar
linked-accounts-first = Principal
linked-accounts-first-help = Se abre primero tras iniciar sesión
linked-accounts-set-first = Establecer { $address } como principal
linked-accounts-set-first-short = Establecer como principal
linked-accounts-unread = { $count ->
    [one] { $count } mensaje sin leer
   *[other] { $count } mensajes sin leer
}
linked-accounts-first-fallback = Su buzón principal ya no está disponible, por lo que se abrió en su lugar su cuenta de inicio de sesión.
linked-accounts-restore-fallback = El buzón abierto antes de recargar la página ya no está vinculado o está desactivado, por lo que se abrió en su lugar su cuenta de inicio de sesión.
linked-accounts-moved = { $name } se movió a la posición { $position } de { $total }.
linked-accounts-drag = Arrastre para reordenar
linked-accounts-reorder-help = Arrastre un buzón por su asa para cambiar el orden. El orden es el mismo en todos los dispositivos.
linked-accounts-move-handle = Reordenar { $name }
linked-accounts-reorder-keys = Pulse Alt y la flecha arriba o abajo para mover este buzón.
linked-accounts-rename = Cambiar el nombre de { $address }
linked-accounts-rename-short = Cambiar nombre…
linked-accounts-nickname = Apodo (solo lo ve usted)
linked-accounts-nickname-for = Apodo de { $address }
linked-accounts-nickname-invalid = Use como máximo { $max } caracteres, sin caracteres de control ni de dirección del texto.
linked-accounts-nickname-failed = No se pudo guardar el apodo. Inténtelo de nuevo.
linked-accounts-primary-mailbox = Buzón principal
linked-accounts-primary-mailbox-for = { $address } es su buzón principal
linked-accounts-expired = Acceso caducado
linked-accounts-renew = Renovar acceso
linked-accounts-renew-tooltip = Acceso caducado: renovar
linked-accounts-renew-for = El acceso a { $address } ha caducado. Renovar acceso
linked-accounts-renew-title = Renovar el acceso a { $name }
linked-accounts-renew-help = Inicie sesión de nuevo en este buzón. El vínculo se mantiene tal cual: mismo apodo, orden y elección de principal.
linked-accounts-renew-submit = Renovar acceso
linked-accounts-renew-done = Se renovó el acceso a { $name }.
linked-accounts-renew-mismatch = Ese inicio de sesión es de otro buzón. Inicie sesión como el buzón para el que se creó este vínculo.
linked-accounts-renew-password-rejected = No se aceptó la contraseña. Compruébela e inténtelo de nuevo.
linked-accounts-renew-password-only = Introduzca la contraseña de { $address }. El vínculo se mantiene tal cual: mismo apodo, orden y elección de principal.
linked-accounts-renew-other-name = Iniciar sesión con otro nombre
linked-accounts-renew-unreachable = No se pudo contactar con el servidor del buzón, por lo que no se comprobó la contraseña. Inténtelo más tarde.
linked-accounts-renew-limit = Demasiados intentos de renovar este buzón. Espere unos minutos e inténtelo de nuevo.
linked-accounts-renew-credential-rejected = El servidor del buzón ya no acepta la contraseña guardada. Puede que se haya cambiado.
linked-accounts-renew-factor = Este buzón usa verificación en dos pasos, por lo que su acceso no puede renovarse solo. Renuévelo aquí cuando caduque.
linked-accounts-renew-zero-access = El modo de acceso cero está activado, por lo que el servidor no conserva la contraseña de este buzón. Renueve el acceso aquí cuando caduque.
linked-accounts-renew-policy = Su administrador no permite guardar contraseñas de buzones, así que renueve el acceso aquí cuando caduque.
linked-accounts-renew-unsupported = Este tipo de buzón no puede renovar su acceso por sí solo. Renuévelo aquí cuando caduque.
linked-accounts-store-help = La contraseña del buzón se conserva cifrada en este servidor, por lo que el acceso se renueva solo y sobrevive a los reinicios. Nunca se vuelve a mostrar ni se envía a su navegador. Los buzones con verificación en dos pasos se renuevan iniciando sesión de nuevo cuando caduca el acceso.
linked-accounts-store-zero-access = El modo de acceso cero está activado, por lo que este servidor no conservará la contraseña del buzón. Renueve el acceso cuando caduque.
linked-accounts-store-policy = Su administrador no permite guardar contraseñas de buzones. Renueve el acceso cuando caduque.
linked-accounts-open-for = Abrir { $address }
linked-accounts-unlink-for = Desvincular { $address }
linked-accounts-unlink-title = ¿Desvincular { $address }?
linked-accounts-renew-revoked = Se cerraron las sesiones de este buzón, por lo que su acceso ya no se renueva solo hasta que inicie sesión de nuevo aquí.
linked-accounts-empty = Aún no hay buzones vinculados. Vincule uno para abrirlo desde el selector de buzones sin cerrar sesión.
linked-accounts-avatar-change = Cambiar avatar
linked-accounts-avatar-change-for = Cambiar el avatar de { $name }
linked-accounts-avatar-title = Avatar
linked-accounts-avatar-kind = Tipo de avatar
linked-accounts-avatar-letter = Letra
linked-accounts-avatar-icon = Icono
linked-accounts-avatar-letter-label = Letra
linked-accounts-avatar-letter-help = De uno a { $max } caracteres. Déjelo vacío para mostrar las iniciales.
linked-accounts-avatar-letter-invalid = Use como máximo { $max } caracteres, sin espacios ni caracteres ocultos.
linked-accounts-avatar-icon-choose = Icono
linked-accounts-avatar-background = Fondo
linked-accounts-avatar-background-lower = el fondo
linked-accounts-avatar-letter-colour = Color de la letra
linked-accounts-avatar-icon-colour = Color del icono
linked-accounts-avatar-default = Predeterminado
linked-accounts-avatar-auto = Auto
linked-accounts-avatar-auto-note = Color automático: { $ratio }:1 respecto al fondo, lo que cumple WCAG AA.
linked-accounts-avatar-contrast-ok = Contraste de { $ratio }:1 respecto al fondo, lo que cumple WCAG AA.
linked-accounts-avatar-contrast-low = Contraste bajo: { $ratio }:1 respecto al fondo. WCAG AA exige 4,5:1.
linked-accounts-avatar-use-auto = Usar Auto
linked-accounts-avatar-reset = Restablecer
linked-accounts-avatar-save = Guardar
linked-accounts-avatar-failed = No se pudo guardar el avatar. Inténtelo de nuevo.
linked-accounts-avatar-icon-briefcase = Maletín
linked-accounts-avatar-icon-office = Edificio de oficinas
linked-accounts-avatar-icon-laptop = Portátil
linked-accounts-avatar-icon-team = Equipo
linked-accounts-avatar-icon-store = Tienda
linked-accounts-avatar-icon-chart = Gráfico
linked-accounts-avatar-icon-house = Casa
linked-accounts-avatar-icon-heart-home = Casa con un corazón
linked-accounts-avatar-icon-family = Familia
linked-accounts-avatar-icon-person = Persona
linked-accounts-avatar-icon-smile = Sonrisa
linked-accounts-avatar-icon-star = Estrella
linked-accounts-avatar-icon-lock = Candado
linked-accounts-avatar-icon-shield = Escudo
linked-accounts-avatar-icon-eye-off = Ojo tachado
linked-accounts-avatar-icon-key = Llave
linked-accounts-avatar-icon-gear = Engranaje
linked-accounts-avatar-icon-crown = Corona
linked-accounts-avatar-icon-wrench = Llave inglesa
linked-accounts-avatar-icon-bolt = Rayo
linked-accounts-avatar-icon-inbox = Bandeja de entrada
linked-accounts-avatar-icon-receipt = Recibo
linked-accounts-avatar-icon-bell = Campana
linked-accounts-avatar-icon-cart = Carrito de la compra
linked-accounts-avatar-icon-plane = Avión
linked-accounts-avatar-icon-school = Escuela
linked-accounts-go-to = Ir a la cuenta: { $address }
linked-accounts-go-to-short = Ir a la cuenta

linked-settings-inheritance-title = Heredar preferencias de la cuenta principal
linked-settings-inheritance-help = Los grupos seleccionados usan los valores de la cuenta principal sin una modificación local. Las preferencias locales y las políticas administrativas prevalecen. No se heredan temas, firmas, credenciales ni identificadores de carpetas.
linked-settings-inherited = Heredado de la cuenta principal
linked-settings-primary-title = Gestionado por la cuenta de inicio de sesión
linked-settings-primary-help = Esta sección gestiona la cuenta de inicio de sesión. Cambie a la cuenta principal para configurarla. Las preferencias del buzón siguen separadas.
linked-settings-primary-open = Abrir ajustes de la cuenta principal

linked-login-title = Inicio de sesión directo
linked-login-inherit = Usar valor del administrador
linked-login-allow = Permitir inicio de sesión directo
linked-login-block = Solo acceso vinculado
linked-login-enforced = Controlado por el administrador

linked-accounts-preload = Precargar buzones vinculados
linked-accounts-preload-help = Guarda en memoria carpetas y mensajes recientes de buzones vinculados para cambiar más rápido. La caché de correo también debe estar activada.

provider-oauth-title = Conexión al proveedor
provider-oauth-help = Conecte este buzón a Microsoft Graph o Gmail API con el registro de su aplicación. Un administrador debe activar el puente primero. Autorice la misma dirección de este buzón.
provider-oauth-provider = Proveedor
provider-oauth-client-id = ID de cliente de la aplicación
provider-oauth-tenant = Inquilino Microsoft (opcional)
provider-oauth-connect = Conectar de forma segura
provider-oauth-device = Usar código de dispositivo
provider-oauth-device-help = Abra la página del proveedor e introduzca este código. Esta página comprueba la aprobación automáticamente.
provider-oauth-connected = Proveedor conectado. Recargue para usar la nueva conexión.
provider-oauth-failed = No se pudo completar la conexión. Compruebe el registro de la aplicación, los permisos del puente y la identidad del buzón e inténtelo de nuevo.
provider-oauth-migration = Este buzón ya contiene correo de otro backend. Se necesita una migración antes de cambiar de proveedor. Se conservaron el correo y la conexión.

linked-accounts-connection-indicator = Mostrar iconos de conexión de los buzones
linked-accounts-connection-indicator-help = Mostrar un pequeño icono de estado junto al nombre de cada buzón. El estado siempre está disponible en los ajustes de buzones vinculados. Los administradores pueden establecer o bloquear esta preferencia.
linked-accounts-connection-unknown = Aún sin comprobar

linked-accounts-preferences-title = Preferencias de los buzones

linked-accounts-selector-visible = Show { $address } En el cuadro selector

linked-accounts-show-selector = Mostrar en el cuentas selector

linked-accounts-hide-selector = Escondido de la cuenta selector

linked-accounts-hover-folder-counts = Mostrar las cartera contando en mailbox hover

linked-accounts-hover-folder-counts-help = Pausa sobre una caja de correo en el picker de la cuenta para ver las cuentas no leídas y totales para las carpetas de entrada, spam y notificaciones.

linked-accounts-folder-inbox = Bandeja de entrada

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } No se lee { $total } Total
linked-accounts-backend-unavailable = El servidor de correo no pudo completar el inicio de sesión. Pide a tu administrador que revise la configuración de conexión del buzón.
