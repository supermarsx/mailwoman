# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Почтовая учётная запись
linked-accounts-primary = Учётная запись для входа
linked-accounts-unavailable = Недоступно
linked-accounts-title = Привязанные почтовые ящики
linked-accounts-description = Получайте доступ к другому почтовому ящику, сохраняя основной вход. У каждого ящика свои настройки, профили отправителя, подписи, папки и черновики.
linked-accounts-add = Привязать почтовый ящик
linked-accounts-address = Имя пользователя или адрес электронной почты
linked-accounts-password = Пароль
linked-accounts-name = Отображаемое имя (необязательно)
linked-accounts-verify-help = Проверьте учётные данные почтового ящика. Если для этой учётной записи нужен второй фактор, выполните его на следующем шаге. Ваш основной вход не изменится.
linked-accounts-fields-required = Введите имя пользователя и пароль. Необязательное отображаемое имя должно быть короче 129 символов.
linked-accounts-submit = Проверить и привязать
linked-accounts-cancel = Отмена
linked-accounts-disabled = Привязка почтовых ящиков отключена политикой вашей учётной записи.
linked-accounts-limit = Достигнуто максимальное число привязанных почтовых ящиков, разрешённое политикой.
linked-accounts-reauth = Доступ к этому почтовому ящику истёк. Обновите доступ, чтобы продолжить им пользоваться.
linked-accounts-unlink = Отвязать почтовый ящик
linked-accounts-unlink-confirm = Подтвердить отвязку
linked-accounts-open = Открыть почтовый ящик
linked-accounts-unlink-help = Это убирает доступ через вашу основную учётную запись. Почтовый ящик и его сообщения не удаляются.
linked-accounts-switch-failed = Не удалось открыть почтовый ящик. Предыдущий почтовый ящик не был подставлен втихую.
linked-accounts-changed = Ваш вход изменился. Откройте привязанные почтовые ящики заново, прежде чем продолжить.
linked-accounts-factor-title = Проверьте этот почтовый ящик
linked-accounts-factor-help = Выполните второй фактор привязанного почтового ящика. Это не меняет ваш основной вход.
linked-accounts-error = Не удалось выполнить запрос к почтовому ящику. Повторите попытку, проверив учётную запись и подключение.
linked-accounts-failed-reason = Запрос к почтовому ящику не выполнен. { $reason }
linked-accounts-switch-failed-reason = Не удалось открыть почтовый ящик. { $reason }
linked-accounts-unlink-failed = Не удалось отвязать почтовый ящик. { $reason }
linked-accounts-renew-gone = Этот почтовый ящик больше не привязан.
linked-accounts-enrollment-required = Настройте обязательный второй фактор, войдя в этот почтовый ящик отдельно, затем повторите привязку.
linked-accounts-password-change-required = Смените пароль этого почтового ящика через его собственный вход, затем повторите привязку.
linked-accounts-challenge-expired = Срок проверки истёк. Начните привязку почтового ящика заново.
linked-accounts-use = Использовать привязанные почтовые ящики
linked-accounts-use-help = Разрешить доступ к привязанным почтовым ящикам, если это допускает администратор. Отключение не удаляет привязки и сами почтовые ящики.
linked-accounts-primary-preference = Переключитесь на основную учётную запись, чтобы изменить эту настройку.
linked-accounts-backend-unsupported = Привязанные почтовые ящики сейчас поддерживают проверенные нативные учётные записи IMAP, POP3 и EWS. Учётные записи через прокси и SSO не поддерживаются.
linked-accounts-verification-required = Пройдите проверку входа, затем повторите попытку.
linked-accounts-retry = Повторить
linked-accounts-first = Основной
linked-accounts-first-help = Открывается первым после входа
linked-accounts-set-first = Сделать { $address } основным
linked-accounts-set-first-short = Сделать основным
linked-accounts-unread = { $count ->
    [one] { $count } непрочитанное сообщение
    [few] { $count } непрочитанных сообщения
    [many] { $count } непрочитанных сообщений
   *[other] { $count } непрочитанного сообщения
}
linked-accounts-first-fallback = Ваш основной почтовый ящик больше недоступен, поэтому открыта учётная запись для входа.
linked-accounts-restore-fallback = Почтовый ящик, открытый до перезагрузки страницы, больше не привязан или отключён, поэтому открыта учётная запись для входа.
linked-accounts-moved = { $name } перемещён на позицию { $position } из { $total }.
linked-accounts-drag = Перетащите, чтобы изменить порядок
linked-accounts-reorder-help = Перетащите почтовый ящик за маркер, чтобы изменить порядок. Порядок одинаков на всех устройствах.
linked-accounts-move-handle = Изменить порядок: { $name }
linked-accounts-reorder-keys = Нажмите Alt и стрелку вверх или вниз, чтобы переместить этот почтовый ящик.
linked-accounts-rename = Переименовать { $address }
linked-accounts-rename-short = Переименовать…
linked-accounts-nickname = Псевдоним (виден только вам)
linked-accounts-nickname-for = Псевдоним для { $address }
linked-accounts-nickname-invalid = Используйте не более { $max } символов, без управляющих символов и символов направления текста.
linked-accounts-nickname-failed = Не удалось сохранить псевдоним. Повторите попытку.
linked-accounts-primary-mailbox = Основной почтовый ящик
linked-accounts-primary-mailbox-for = { $address } — ваш основной почтовый ящик
linked-accounts-expired = Доступ истёк
linked-accounts-renew = Обновить доступ
linked-accounts-renew-tooltip = Доступ истёк — обновить
linked-accounts-renew-for = Доступ к { $address } истёк. Обновить доступ
linked-accounts-renew-title = Обновить доступ к: { $name }
linked-accounts-renew-help = Войдите в этот почтовый ящик снова. Привязка остаётся прежней: тот же псевдоним, порядок и выбор основного ящика.
linked-accounts-renew-submit = Обновить доступ
linked-accounts-renew-done = Доступ к { $name } обновлён.
linked-accounts-renew-mismatch = Этот вход относится к другому почтовому ящику. Войдите в тот ящик, для которого создана эта привязка.
linked-accounts-renew-password-rejected = Пароль не принят. Проверьте его и повторите попытку.
linked-accounts-renew-password-only = Введите пароль для { $address }. Привязка остаётся прежней: тот же псевдоним, порядок и выбор основного ящика.
linked-accounts-renew-other-name = Войти под другим именем
linked-accounts-renew-unreachable = Не удалось связаться с сервером почтового ящика, поэтому пароль не проверен. Повторите попытку позже.
linked-accounts-renew-limit = Слишком много попыток обновить этот почтовый ящик. Подождите несколько минут и повторите попытку.
linked-accounts-renew-credential-rejected = Сервер почтового ящика больше не принимает сохранённый пароль. Возможно, он был изменён.
linked-accounts-renew-factor = Этот почтовый ящик использует двухэтапную проверку, поэтому его доступ не может обновляться сам. Обновите его здесь, когда он закончится.
linked-accounts-renew-zero-access = Включён режим нулевого доступа, поэтому сервер не хранит пароль этого почтового ящика. Обновите доступ здесь, когда он закончится.
linked-accounts-renew-policy = Администратор не разрешает сохранять пароли почтовых ящиков, поэтому обновите доступ здесь, когда он закончится.
linked-accounts-renew-unsupported = Этот тип почтового ящика не может обновлять доступ сам. Обновите его здесь, когда он закончится.
linked-accounts-store-help = Пароль почтового ящика хранится на этом сервере в зашифрованном виде, поэтому доступ обновляется сам и сохраняется после перезапусков. Он никогда не показывается снова и не отправляется в ваш браузер. Почтовые ящики с двухэтапной проверкой обновляются повторным входом, когда доступ заканчивается.
linked-accounts-store-zero-access = Включён режим нулевого доступа, поэтому этот сервер не будет хранить пароль почтового ящика. Обновите доступ, когда он закончится.
linked-accounts-store-policy = Администратор не разрешает сохранять пароли почтовых ящиков. Обновите доступ, когда он закончится.
linked-accounts-open-for = Открыть { $address }
linked-accounts-unlink-for = Отвязать { $address }
linked-accounts-unlink-title = Отвязать { $address }?
linked-accounts-renew-revoked = Сеансы этого почтового ящика завершены, поэтому его доступ больше не обновляется сам, пока вы снова не войдёте здесь.
linked-accounts-empty = Привязанных почтовых ящиков пока нет. Привяжите один, чтобы открывать его из списка ящиков без выхода.
linked-accounts-avatar-change = Изменить аватар
linked-accounts-avatar-change-for = Изменить аватар для: { $name }
linked-accounts-avatar-title = Аватар
linked-accounts-avatar-kind = Тип аватара
linked-accounts-avatar-letter = Буква
linked-accounts-avatar-icon = Значок
linked-accounts-avatar-letter-label = Буква
linked-accounts-avatar-letter-help = Один или { $max } символов. Оставьте пустым, чтобы показывать инициалы.
linked-accounts-avatar-letter-invalid = Используйте не более { $max } символов, без пробелов и скрытых символов.
linked-accounts-avatar-icon-choose = Значок
linked-accounts-avatar-background = Фон
linked-accounts-avatar-background-lower = фон
linked-accounts-avatar-letter-colour = Цвет буквы
linked-accounts-avatar-icon-colour = Цвет значка
linked-accounts-avatar-default = По умолчанию
linked-accounts-avatar-auto = Авто
linked-accounts-avatar-auto-note = Автоматический цвет: { $ratio }:1 относительно фона, что соответствует WCAG AA.
linked-accounts-avatar-contrast-ok = Контрастность { $ratio }:1 относительно фона, что соответствует WCAG AA.
linked-accounts-avatar-contrast-low = Низкая контрастность: { $ratio }:1 относительно фона. WCAG AA требует 4,5:1.
linked-accounts-avatar-use-auto = Использовать авто
linked-accounts-avatar-reset = Сбросить
linked-accounts-avatar-save = Сохранить
linked-accounts-avatar-failed = Не удалось сохранить аватар. Повторите попытку.
linked-accounts-avatar-icon-briefcase = Портфель
linked-accounts-avatar-icon-office = Офисное здание
linked-accounts-avatar-icon-laptop = Ноутбук
linked-accounts-avatar-icon-team = Команда
linked-accounts-avatar-icon-store = Магазин
linked-accounts-avatar-icon-chart = Диаграмма
linked-accounts-avatar-icon-house = Дом
linked-accounts-avatar-icon-heart-home = Дом с сердцем
linked-accounts-avatar-icon-family = Семья
linked-accounts-avatar-icon-person = Человек
linked-accounts-avatar-icon-smile = Улыбка
linked-accounts-avatar-icon-star = Звезда
linked-accounts-avatar-icon-lock = Замок
linked-accounts-avatar-icon-shield = Щит
linked-accounts-avatar-icon-eye-off = Скрытый глаз
linked-accounts-avatar-icon-key = Ключ
linked-accounts-avatar-icon-gear = Шестерёнка
linked-accounts-avatar-icon-crown = Корона
linked-accounts-avatar-icon-wrench = Гаечный ключ
linked-accounts-avatar-icon-bolt = Молния
linked-accounts-avatar-icon-inbox = Входящие
linked-accounts-avatar-icon-receipt = Чек
linked-accounts-avatar-icon-bell = Колокольчик
linked-accounts-avatar-icon-cart = Корзина покупок
linked-accounts-avatar-icon-plane = Самолёт
linked-accounts-avatar-icon-school = Школа
linked-accounts-go-to = Перейти к аккаунту: { $address }
linked-accounts-go-to-short = Перейти к аккаунту

linked-settings-inheritance-title = Наследовать настройки основного аккаунта
linked-settings-inheritance-help = Выбранные группы используют значения основного аккаунта при отсутствии локального переопределения. Локальные настройки и политика администратора приоритетны. Темы, подписи, учётные данные и идентификаторы папок не наследуются.
linked-settings-inherited = Унаследовано от основного аккаунта
linked-settings-primary-title = Управляется аккаунтом входа
linked-settings-primary-help = Этот раздел управляет аккаунтом входа. Для настройки переключитесь на основной аккаунт. Настройки почтовых ящиков остаются раздельными.
linked-settings-primary-open = Открыть настройки основного аккаунта

linked-login-title = Прямой вход
linked-login-inherit = Использовать настройку администратора
linked-login-allow = Разрешить прямой вход
linked-login-block = Только связанный доступ
linked-login-enforced = Управляется администратором

linked-accounts-preload = Предзагружать связанные ящики
linked-accounts-preload-help = Сохраняет папки и последние письма связанных ящиков в памяти сеанса для быстрого переключения. Кеш почты также должен быть включён.

provider-oauth-title = Подключение к провайдеру
provider-oauth-help = Подключите этот ящик к Microsoft Graph или Gmail API через регистрацию своего приложения. Администратор должен сначала включить мост. Авторизуйте тот же адрес, что и у ящика.
provider-oauth-provider = Провайдер
provider-oauth-client-id = Идентификатор клиента приложения
provider-oauth-tenant = Клиент Microsoft (необязательно)
provider-oauth-connect = Подключить безопасно
provider-oauth-device = Использовать код устройства
provider-oauth-device-help = Откройте страницу провайдера и введите код. Эта страница автоматически проверяет одобрение.
provider-oauth-connected = Провайдер подключён. Перезагрузите для нового подключения.
provider-oauth-failed = Не удалось подключиться. Проверьте регистрацию приложения, разрешения моста и адрес ящика и повторите попытку.
provider-oauth-migration = В этом ящике уже есть почта другого бэкенда. Перед сменой провайдера требуется миграция. Почта и подключение сохранены.

linked-accounts-connection-indicator = Показывать значки подключения почтовых ящиков
linked-accounts-connection-indicator-help = Показывать небольшой значок состояния рядом с именами ящиков. Состояние всегда доступно в настройках связанных ящиков. Администраторы могут задать или заблокировать эту настройку.
linked-accounts-connection-unknown = Ещё не проверено

linked-accounts-preferences-title = Настройки почтовых ящиков

linked-accounts-selector-visible = шоу { $address } В счет селектора

linked-accounts-show-selector = Показать в счете селектор

linked-accounts-hide-selector = Скрытие от счета селектора

linked-accounts-hover-folder-counts = Показать папку считался на mailbox hover

linked-accounts-hover-folder-counts-help = Перерыв через почтовую ящику в пикере счета, чтобы увидеть нечитаемые и общие счета для Inbox, Spam и уведомления папки.

linked-accounts-folder-inbox = Входящие

linked-accounts-folder-spam = Спам

linked-accounts-folder-count-line = { $folder } — { $unread } Не читаем { $total } Общая
linked-accounts-backend-unavailable = Почтовый сервер не смог завершить вход. Попросите администратора проверить настройки подключения почтового ящика.
