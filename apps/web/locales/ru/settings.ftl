# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: settings. Source: ../en/settings.ftl

settings-title = Настройки
settings-appearance = Внешний вид
settings-close = Закрыть настройки

settings-theme = Тема
settings-density = Плотность
settings-accent = Акцентный цвет
settings-font = Шрифт интерфейса
settings-layout = Макет

# Density options
settings-density-compact = Компактная
settings-density-cozy = Средняя
settings-density-relaxed = Свободная

# Interface-font options
settings-font-default = По умолчанию
settings-font-system = Системный
settings-font-serif = С засечками
settings-font-mono = Моноширинный

# Layout options
settings-layout-default = Фокус
settings-layout-ribbon = Командовый риб

## Account settings surface (t16 e15) — 2FA, sessions, signatures, identities,
## notification rules, saved searches, device preferences. Shared action labels
## first, then one block per screen.

settings-cancel = Отмена
settings-edit = Изменить
settings-delete = Удалить
settings-save = Сохранить
settings-saved = Сохранено

# Two-factor authentication (S1)
settings-2fa-title = Двухфакторная аутентификация
settings-2fa-intro = Добавьте второй фактор, чтобы для входа требовался не только пароль.
settings-2fa-policy-required = Ваша организация требует второй фактор для этой учётной записи.
settings-2fa-enabled = Включено
settings-2fa-recovery-title = Коды восстановления
settings-2fa-recovery-once = Сохраните их сейчас. Они показываются один раз, и получить их повторно нельзя. Каждый код действует один раз.
settings-2fa-recovery-ack = Я сохранил(а) эти коды
settings-2fa-totp-title = Приложение-аутентификатор
settings-2fa-totp-enrol = Настроить приложение-аутентификатор
settings-2fa-totp-scan = Добавьте этот секрет в приложение-аутентификатор, затем введите показанный им код.
settings-2fa-totp-uri-link = Открыть в приложении-аутентификаторе
settings-2fa-totp-code-label = Код аутентификатора
settings-2fa-totp-confirm = Подтвердить
settings-2fa-totp-disable = Удалить аутентификатор
settings-2fa-passkey-title = Ключи доступа
settings-2fa-passkey-remove = Удалить
settings-2fa-passkey-unsupported = Этот браузер не поддерживает ключи доступа.
settings-2fa-passkey-label-placeholder = Название ключа доступа (необязательно)
settings-2fa-passkey-add = Добавить ключ доступа
settings-2fa-recovery-remaining = { $count ->
        [one] Остался { $count } код восстановления
        [few] Осталось { $count } кода восстановления
        [many] Осталось { $count } кодов восстановления
       *[other] Осталось { $count } кода восстановления
    }
settings-2fa-recovery-regenerate = Создать новые коды восстановления
settings-2fa-recovery-code-label = Код восстановления
settings-2fa-error-generic = Не получилось. Повторите попытку.
settings-2fa-error-code = Код не прошёл проверку.
settings-2fa-error-passkey = Не удалось зарегистрировать ключ доступа.

# Two-factor challenge at sign-in (S1 web half)
settings-2fa-challenge-title = Двухфакторная аутентификация
settings-2fa-challenge-intro = Подтвердите второй фактор, чтобы завершить вход.
settings-2fa-challenge-failed = Проверка не пройдена. Повторите попытку.
settings-2fa-challenge-use-passkey = Использовать ключ доступа
settings-2fa-challenge-method = Выберите способ
settings-2fa-challenge-totp-tab = Код аутентификатора
settings-2fa-challenge-recovery-tab = Код восстановления
settings-2fa-challenge-verify = Проверить

# Active sessions (S11)
settings-sessions-title = Активные сеансы
settings-sessions-intro = Сеансы, в которых сейчас выполнен вход в эту учётную запись.
settings-sessions-last-seen = Последняя активность: { $when }
settings-sessions-revoke = Завершить сеанс
settings-sessions-current = Этот сеанс
settings-sessions-revoke-others = { $count ->
        [one] Завершить { $count } другой сеанс
        [few] Завершить { $count } других сеанса
        [many] Завершить { $count } других сеансов
       *[other] Завершить { $count } другого сеанса
    }
settings-sessions-error = Не удалось изменить сеанс.

# Signatures (W12)
settings-sig-title = Подписи
settings-sig-intro = Текст, добавляемый к отправляемым сообщениям. Одна подпись может быть подписью по умолчанию.
settings-sig-default = По умолчанию
settings-sig-new = Новая подпись
settings-sig-name-label = Название
settings-sig-body-label = Подпись
settings-sig-default-label = Использовать по умолчанию
settings-sig-error-name = Укажите название подписи.
settings-sig-error-generic = Не удалось сохранить подпись.

# Identities
settings-ident-title = Профили отправителя
settings-ident-virtual-reply = Использовать адрес доставки для ответов
settings-ident-virtual-reply-help = Используется исходный адрес доставки, если нет подходящего сохранённого профиля и почтовая система подтверждает доступность адреса.
settings-ident-intro = Имя и адрес, от которых вы отправляете почту. У каждого профиля может быть своя подпись.
settings-ident-new = Новый профиль отправителя
settings-ident-name-label = Отображаемое имя
settings-ident-email-label = Адрес эл. почты
settings-ident-replyto-label = Адрес для ответа (необязательно)
settings-ident-signature-label = Подпись по умолчанию
settings-ident-signature-none = Нет
settings-ident-error-fields = Введите имя и корректный адрес эл. почты.
settings-ident-error-generic = Не удалось сохранить профиль отправителя.

# Notification rules + quiet hours (W15)
settings-notif-title = Уведомления
settings-notif-intro = Выберите, о каких новых сообщениях вас уведомлять и когда не беспокоить.
settings-notif-enabled-label = Показывать уведомления о новой почте
settings-notif-quiet-title = Тихие часы
settings-notif-quiet-enabled-label = Отключать уведомления в заданное время
settings-notif-quiet-start = С
settings-notif-quiet-end = До
settings-notif-rules-title = Правила
settings-notif-rule-match-placeholder = Отправитель, папка или тема содержит…
settings-notif-rule-action-label = Действие
settings-notif-rule-notify = Уведомлять
settings-notif-rule-mute = Не уведомлять
settings-notif-rule-add = Добавить правило
settings-notif-error = Не удалось сохранить настройки уведомлений.

# Saved searches → search folders (W13)
settings-search-title = Сохранённые поиски
settings-search-intro = Показывать сохранённый поиск как папку в списке папок.
settings-search-empty = У вас пока нет сохранённых поисков.
settings-search-as-folder = Показывать { $name } как папку
settings-search-as-folder-label = Показывать как папку
settings-search-error = Не удалось изменить сохранённый поиск.

# Keyboard shortcuts (W14)
settings-kbd-title = Сочетания клавиш
settings-kbd-intro = Выберите набор сочетаний клавиш. Изменения применяются на этом устройстве.
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail
settings-kbd-outlook = Outlook
settings-kbd-vim = ВВ
settings-kbd-off = Выкл. (без сочетаний клавиш)
settings-kbd-action-compose = Написать
settings-kbd-action-archive = Архивировать
settings-kbd-action-reply = Ответить
settings-kbd-action-next = Следующее сообщение
settings-kbd-action-previous = Предыдущее сообщение
settings-kbd-action-search = Поиск

# Offline cache (W16)
settings-offline-title = Офлайн-кеш
settings-offline-intro = Сколько почты хранить на этом устройстве для работы офлайн и как освобождать место.
settings-offline-budget-label = Размер кеша (МБ)
settings-offline-retention-label = Хранить (дней)
settings-offline-strategy-label = При достижении лимита
settings-offline-lru = Удалять давно не использованное
settings-offline-oldest = Удалять самое старое
settings-offline-manual = Только при ручной очистке
settings-offline-purge = Очистить офлайн-кеш сейчас

# Interface direction (W20)
settings-dir-title = Направление интерфейса
settings-dir-intro = Следовать языку или задать направление принудительно. При направлении справа налево макет зеркально отражается.
settings-dir-auto = Автоматически
settings-dir-ltr = Слева направо
settings-dir-rtl = Справа налево
settings-dir-preview-title = Предпросмотр
settings-dir-preview-body = Этот текст отражается зеркально, когда выбрано направление справа налево.
settings-mail-features = Функции почты
settings-mail-feature-allowSend = Разрешить отправку сообщений
settings-mail-feature-allowSend-help = Если выключено, кнопка «Отправить» и её сочетание клавиш отключены. Черновики по-прежнему можно сохранять.
settings-mail-feature-allowReply = Разрешить «Ответить» и «Ответить всем»
settings-mail-feature-allowReply-help = Если выключено, действия «Ответить» и «Ответить всем» и их сочетания клавиш недоступны.
settings-mail-feature-allowForward = Разрешить пересылку
settings-mail-feature-allowForward-help = Если выключено, действия «Переслать» и их сочетание клавиш недоступны.
settings-mail-feature-allowDownload = Разрешить скачивание сообщений и вложений
settings-mail-feature-allowDownload-help = Если выключено, скачивание сообщений и вложений недоступно.
settings-mail-feature-allowPrint = Разрешить печать
settings-mail-feature-allowPrint-help = Если выключено, действие «Печать» недоступно.
settings-mail-feature-showSpam = Показывать папку «Спам»
settings-mail-feature-showSpam-help = Если выключено, папка «Спам» и сообщения, помеченные как спам, скрыты в списке папок и в результатах поиска. Ничего не удаляется.
settings-mail-feature-showAuthStatus = Показывать результаты проверки подлинности отправителя
settings-mail-feature-showAuthStatus-help = Показывает в окне чтения результаты SPF, DKIM и DMARC для сообщения.
settings-mail-feature-closeOnDelete = Закрывать сообщение при удалении
settings-mail-feature-closeOnDelete-help = Закрывает открытое сообщение, вкладку или окно, когда это сообщение удалено или перемещено в корзину.

# -- Machine translation (2026-11): added to match en ---------------------
settings-breadcrumb = Путь в настройках
settings-crumb-loading = Загрузка названия
settings-crumb-new = Новый
settings-crumb-edit = Изменить
settings-badge-color = Цвет значка непрочитанных
settings-badge-color-accent = Как акцентный цвет
settings-badge-color-accent-lighter = Более светлый акцент
settings-badge-color-accent-darker = Более тёмный акцент
settings-badge-color-option = Значки: { $color }
settings-appearance-theme-card = Тема и переключение
settings-appearance-theme-card-help = Выберите тему и то, следует ли она за системой или временем суток.
settings-appearance-colours-card = Цвета
settings-appearance-colours-card-help = Акцент для действий и выделения и цвет счётчиков непрочитанных.
settings-appearance-text-card = Текст и макет
settings-appearance-text-card-help = Плотность интерфейса, используемый шрифт и компоновка почты.
settings-sig-create-variant = Создать вариант
settings-sig-error-existing = Подпись с таким названием уже существует. Выберите другое название.
settings-sig-save-failed = Не удалось сохранить подпись. { $reason }
settings-ident-signature-new = Новые письма
settings-ident-signature-account = Использовать подпись учётной записи
settings-ident-signature-replies = Ответы
settings-ident-signature-inherit = Использовать подпись для новых писем
settings-ident-signature-unavailable = Недоступная подпись: { $name }
settings-ident-signature-help = Создайте варианты подписи в разделе «Подписи», затем назначьте один здесь. Один и тот же вариант можно использовать для обоих случаев.
settings-ident-save-failed = Не удалось сохранить профиль отправителя. { $reason }
settings-search-save-failed = Не удалось сохранить сохранённый поиск. { $reason }
settings-kbd-preset-title = Набор сочетаний клавиш
settings-editor-discard-title = Отменить несохранённые изменения?
settings-editor-discard-detail = Ваши изменения не сохранены. Продолжите редактирование или отмените этот черновик, чтобы выйти из редактора.
settings-editor-keep = Продолжить редактирование
settings-editor-discard = Отменить изменения
settings-editor-missing = Этого элемента больше нет. Вернитесь к списку и выберите другой элемент.
settings-editor-back = Назад к списку
settings-sig-edit-title = Изменить подпись
settings-ident-edit-title = Изменить профиль отправителя
settings-sections = Разделы настроек
settings-category-account = Учётная запись
settings-category-mail = Почта
settings-category-interface = Интерфейс
settings-category-integrations = Интеграции
settings-category-about = О программе
settings-nav-preferences = Клавиатура и отображение
settings-nav-rules = Правила почты
settings-nav-access = Доступ к API
settings-nav-metadata = Сведения о сервере
settings-folders-title = Папки и боковая панель
settings-folders-help = Закрепляйте папки над остальными, выбирайте значок и перетаскивайте папки или используйте кнопки перемещения, чтобы упорядочить их внутри каждой группы. Эти выборы синхронизируются с этой учётной записью и не перемещают письма и не переименовывают папки.
settings-folders-pin = Закрепить { $name }
settings-folders-icon = Значок для { $name }
settings-folders-automatic = Автоматическая роль папки
settings-folders-drag = Перетащите { $name }, чтобы изменить порядок
settings-folders-up = Переместить { $name } вверх
settings-folders-down = Переместить { $name } вниз
settings-folders-sync-idle = Войдите, чтобы синхронизировать настройки папок.
settings-folders-sync-loading = Загрузка настроек учётной записи…
settings-folders-sync-saving = Сохранение настроек учётной записи…
settings-folders-sync-synced = Настройки синхронизированы с этой учётной записью.
settings-folders-sync-error = Не удалось синхронизировать настройки. Ваши изменения остаются в этом сеансе и будут повторно отправлены после восстановления соединения.
settings-folder-icon-folder = Папка
settings-folder-icon-star = Звезда
settings-folder-icon-flag = Флажок
settings-folder-icon-tag = Метка
settings-folder-icon-clock = Часы
settings-folder-icon-calendar = Календарь
settings-folder-icon-file = Документ
settings-folder-icon-image = Изображение
settings-folder-icon-lock = Замок
settings-folder-icon-users = Люди
settings-folder-icon-archive = Архив
settings-folder-icon-mail = Конверт
settings-folder-icon-attachment = Вложение
settings-folder-icon-check = Галочка
settings-folder-icon-alert = Предупреждение
settings-search-new = Новая папка поиска
settings-search-editor = Папка поиска
settings-search-editor-help = Письма должны соответствовать всем условиям. Оставьте условие пустым, чтобы пропустить его. Папки поиска показывают подходящие письма, не перемещая и не копируя их.
settings-search-name = Название папки
settings-search-name-required = Введите название этой папки поиска.
settings-search-invalid = У этого сохранённого поиска недопустимый фильтр. Его нельзя безопасно изменить.
settings-search-saved = Папка поиска «{ $name }» сохранена.
settings-search-field-text = Искать по всему тексту письма
settings-search-field-from = Отправитель содержит
settings-search-field-to = Получатель содержит
settings-search-field-subject = Тема содержит
settings-search-field-body = Текст письма содержит
settings-search-field-filename = Имя файла вложения содержит
settings-search-field-inMailbox = Ограничить идентификатором ящика (необязательно)
settings-search-field-after = Получено после (дата и время UTC)
settings-search-field-before = Получено до (дата и время UTC)
settings-search-attachment = Вложения
settings-search-any = Любое письмо
settings-search-with-attachments = С вложениями
settings-search-without-attachments = Без вложений
settings-search-unread = Только непрочитанные письма
settings-search-flagged = Только письма с флажком
settings-sessions-search = Поиск по учётной записи, устройству или IP
settings-sessions-account = Учётная запись
settings-sessions-device = Устройство и клиент
settings-sessions-location = IP и последняя известная страна
settings-sessions-location-unavailable = Страна недоступна
settings-sessions-activity = Активность
settings-sessions-actions = Действия
settings-sessions-revoke-device = Завершить сеанс: { $device }
settings-font-inter = Интер
settings-font-manrope = Мануэль
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = Робот
settings-font-open-sans = Открыто без
settings-font-jost = Иост
settings-compose-title = Написание писем и ответы
settings-quote-style = Стиль заголовка ответа и пересылки
settings-quote-classic = Классический ответ с цитатой
settings-quote-outlook = Заголовок в стиле Outlook
settings-quote-gmail = Заголовок в стиле Gmail
settings-quote-apple-mail = Заголовок в стиле Apple Mail
settings-quote-thunderbird = Заголовок в стиле Thunderbird
settings-quote-help = Выберите, как представлять исходное письмо в новых ответах и пересылках. Текст существующих черновиков сохранится.
settings-external-warning = Предупреждения о внешних получателях
settings-external-off = Выкл.
settings-external-warn = Показывать предупреждение
settings-external-confirm = Требовать подтверждение перед отправкой
settings-external-help = Проверять поля «Кому», «Копия» и «Скрытая копия» по домену выбранного профиля отправителя и списку доверенных доменов. Это защищает отправку из этого редактора; это не правило доставки на сервере.
settings-trusted-domains = Доверенные домены получателей
settings-trusted-domains-help = Введите до 100 точных доменов, по одному в строке. Поддомены нужно указывать отдельно. Собственный домен профиля отправителя всегда доверенный. URL, адреса электронной почты и подстановочные знаки не принимаются.
settings-trusted-domains-invalid = Введите до 100 допустимых доменных имён без URL, адресов электронной почты и подстановочных знаков.
settings-trusted-domains-save = Сохранить доверенные домены
settings-shortcuts-enabled = Включить сочетания клавиш приложения
settings-shortcuts-action = Действие
settings-shortcuts-binding = Назначение
settings-shortcuts-edit = Изменить сочетание
settings-shortcuts-edit-action = Изменить сочетание: { $action }
settings-shortcuts-help = Используйте inherit для выбранного набора, disabled — чтобы убрать сочетание, или комбинацию вроде Ctrl+Shift+K. В macOS Ctrl означает Cmd. Конфликтующие назначения неактивны. В полях ввода и диалогах обычные клавиши сохраняются; комбинации, зарезервированные браузером, могут быть недоступны.
settings-shortcuts-invalid = Введите inherit, disabled или допустимую одну клавишу с необязательными модификаторами Ctrl, Alt и Shift.
settings-shortcuts-conflict = Два действия используют одно сочетание. Измените одно назначение; конфликтующие сочетания работать не будут.
settings-shortcuts-discard = Отменить несохранённое изменение сочетания?
settings-shortcuts-save = Сохранить сочетание
settings-shortcuts-back = Назад к сочетаниям клавиш
settings-shortcuts-off = Набор «Выкл.» отключает все сочетания, включая собственные назначения. Выберите другой набор в разделе «Настройки», чтобы использовать эти назначения.
settings-kbd-action-replyAll = Ответить всем
settings-kbd-action-forward = Переслать
settings-kbd-action-refresh = Обновить письма
settings-kbd-action-settings = Открыть настройки
settings-kbd-action-trash = Переместить в корзину
settings-kbd-action-markRead = Отметить прочитанным
settings-kbd-action-markUnread = Отметить непрочитанным
settings-kbd-action-spam = Отметить как спам
settings-kbd-action-zoomIn = Увеличить письмо
settings-kbd-action-zoomOut = Уменьшить письмо
settings-kbd-action-zoomReset = Сбросить масштаб письма
settings-kbd-action-renameFolder = Переименовать папку
settings-kbd-action-openInTab = Открыть письмо в отдельной вкладке
settings-notif-device-title = Разрешение на этом устройстве
settings-notif-device-help = Настройки уведомлений привязаны к вашей учётной записи. Разрешение браузера относится к этому устройству; Mailwoman спрашивает только тогда, когда вы решите его дать.
settings-notif-ask-permission = Предлагать разрешение на уведомления на новых устройствах
settings-notif-ask-permission-help = Показывать запрос разрешения, если это устройство не разрешало и не блокировало уведомления. По умолчанию включено; этот параметр сохраняется сразу.
settings-notif-permission-default = Разрешение браузера ещё не запрашивалось.
settings-notif-permission-granted = Уведомления браузера разрешены на этом устройстве.
settings-notif-permission-denied = Уведомления заблокированы. Измените разрешение для этого сайта в настройках браузера, чтобы разрешить их.
settings-notif-permission-unsupported = Этот браузер не поддерживает здесь системные уведомления.
settings-notif-permission-request = Разрешить уведомления на этом устройстве
settings-notif-permission-error = Браузеру не удалось запросить разрешение на уведомления.
settings-notif-timezone = Часовой пояс тихих часов (IANA)
settings-notif-timezone-device = Использовать часовой пояс этого устройства
settings-permissions-background-title = Фоновые уведомления в этом браузере
settings-permissions-background-help = Включите уведомления о новых письмах, затем зарегистрируйте браузер. Может потребоваться разрешение на уведомления.
settings-permissions-push-unsupported = Фоновые Web Push недоступны в этом браузере.
settings-permissions-push-registered = Этот браузер зарегистрирован для фоновых уведомлений этого аккаунта.
settings-permissions-push-unregistered = У этого браузера нет push-подписки.
settings-permissions-push-register = Зарегистрировать фоновые уведомления
settings-permissions-push-remove = Удалить для этой учётной записи
settings-permissions-push-policy = Администратор не разрешает фоновые push-уведомления.
settings-permissions-storage-title = Хранилище браузера
settings-permissions-storage-help = Постоянное хранилище защищает локальные данные этого сайта от автоматического удаления, если браузер его предоставит. Оно действует только на этом устройстве и не меняет срок хранения на сервере. Данные сайта можно очистить в настройках браузера; неотправленные офлайн-изменения могут быть потеряны.
settings-permissions-storage-unsupported = Запросы постоянного хранилища недоступны в этом браузере.
settings-permissions-storage-persistent = Браузер предоставил этому сайту постоянное хранилище.
settings-permissions-storage-evictable = Браузер может автоматически удалить локальные данные этого сайта.
settings-permissions-storage-usage = Текущий объём хранилища сайта: { $mib } МиБ.
settings-permissions-storage-request = Запросить постоянное хранилище
settings-permissions-storage-policy = Администратор не разрешает запросы постоянного хранилища.
settings-permissions-error = Не удалось выполнить действие браузера. Проверьте сохранённые настройки учётной записи и разрешения браузера для этого сайта.
settings-notif-background-rules = Правила по содержимому оцениваются, пока Mailwoman открыт. Фоновые системные уведомления подавляются, пока настроены какие-либо правила по содержимому, поскольку «глухое» фоновое пробуждение не содержит сведений о письме.
settings-nav-regional = Региональные настройки
settings-time-title = Часовые пояса
settings-time-help = Выберите, как отображается время писем, и необязательный часовой пояс для сравнения при планировании. Местоположение никогда не определяется по адресам электронной почты.
settings-time-displayZone = Часовой пояс для отображения
settings-time-displayZone-help = Используйте local для этого устройства или название IANA, например Europe/Lisbon.
settings-time-comparisonZone = Часовой пояс для сравнения
settings-time-comparisonZone-help = Введите название IANA, например America/New_York, или оставьте пустым, чтобы скрыть сравнения.
settings-time-helpers = Показывать подсказки по часовым поясам
settings-time-save = Сохранить часовой пояс
settings-time-invalid = Введите допустимый часовой пояс IANA. Значение local используйте только для часового пояса отображения или оставьте часовой пояс для сравнения пустым.
settings-time-discard = Отменить несохранённые изменения часовых поясов?
settings-folders-name = Папка
settings-folders-actions = Действия
settings-folders-edit = Изменить оформление: { $name }
settings-folders-icon-help = Выберите один из пятидесяти тематических значков или оставьте автоматический выбор по назначению папки. Это относится к вашей учётной записи и не переименовывает ящик.
settings-folders-save = Сохранить оформление папки
settings-folders-back = Назад к папкам
settings-folders-discard = Отменить несохранённые изменения оформления папки?
settings-folder-labels = Метки папки
settings-folder-labels-help = Упорядочьте эту папку с помощью до 32 меток учётной записи. Метки не назначаются письмам внутри неё и письма не перемещаются. Названия и цвета меток настраиваются в разделе «Метки».
settings-folders-leave-pending = Эти изменения всё ещё ожидают синхронизации. Выйти из этого редактора?
settings-folders-retry = Повторить сохранение
settings-folder-role-title = Специальные папки
settings-folder-role-help = Выберите реальную папку для каждой почтовой роли. «Автоматически» использует обнаружение сервером. «Использовать значение администратора» убирает ваше переопределение. Конфликтующие или отсутствующие назначения отключают эту роль, а не выбирают другую папку.
settings-folder-role-auto = Автоматическое обнаружение
settings-folder-role-inherit = Использовать значение администратора
settings-folder-role-path = Настроенный путь: { $path }
settings-folder-role-missing = Настроенная папка недоступна
settings-folder-role-conflict = Это назначение отсутствует или конфликтует с другой ролью. Эта роль недоступна, пока соответствие не будет исправлено.
settings-folder-role-refresh-error = Сохранено, но список папок не удалось обновить. Обновите папки перед использованием нового соответствия.
settings-folder-role-unsupported = Для этих переопределений нужны нативные почтовые папки. Учётные записи JMAP на вышестоящем сервере сохраняют роли папок своего сервера.
settings-folder-role-inbox = Входящие
settings-folder-role-drafts = Черновики
settings-folder-role-sent = Отправленные
settings-folder-role-trash = Корзина
settings-folder-role-junk = Спам
settings-folder-role-archive = Архив
settings-sessions-select = Выбрать
settings-sessions-select-device = Выбрать сеанс для { $device }
settings-sessions-select-visible = Выбрать все видимые остальные сеансы
settings-sessions-current-protected = Этот сеанс остаётся активным, и здесь его выбрать нельзя. Чтобы завершить его, используйте «Выйти».
settings-sessions-selected-title = Завершить выбранные сеансы ({ $count })
settings-sessions-selected-confirm = Завершить только выбранные остальные сеансы. Этот сеанс останется активным. О неудачных или пропущенных запросах будет сообщено без автоматических повторов.
settings-sessions-selected-action = Завершить выбранные сеансы
settings-sessions-cancel = Отмена
settings-sessions-selected-result = Завершено: { $revoked }. Уже завершены: { $unchanged }. Не удалось подтвердить: { $failed }. Не выполнялось: { $skipped }.
settings-sessions-refresh-failed = Не удалось обновить список сеансов. Загрузите его заново, прежде чем выбирать другие сеансы.
settings-sig-format = Формат подписи
settings-sig-format-plain = Простой текст
settings-sig-format-html = Форматированный текст (HTML)
settings-sig-html-help = HTML ограничен 2 МиБ и очищается перед сохранением и отправкой. Удалённые изображения и активное содержимое удаляются.
settings-sig-html-source = Изменить исходный HTML
settings-sig-editor-loading = Загрузка редактора подписи…
settings-sig-rich-body = Форматированная подпись
settings-sig-plain-alternative = Вариант в виде простого текста
settings-sig-plain-help = Письма в виде простого текста используют этот текст. Правки в форматированном виде обновляют его, пока вы не изменили его вручную; правки исходного HTML сохраняют ваш вариант.
settings-sig-account-changed = Учётная запись, в которую вы вошли, изменилась. Откройте эту подпись заново в нужной учётной записи.
settings-sig-image-type = { $name } — не изображение PNG, JPEG, GIF или WebP.
settings-sig-image-size = { $name } не помещается: HTML подписи вместе с изображениями ограничен 2 МиБ.
settings-sig-too-large = HTML этой подписи превышает 2 МиБ. Удалите изображение или часть форматирования.
settings-sig-images-help = Изображения хранятся в подписи и отправляются как встроенные изображения в каждом письме.
settings-folder-icon-inbox = Входящие
settings-folder-icon-sent = Отправленные
settings-folder-icon-edit = Изменить
settings-folder-icon-delete = Удалить
settings-folder-icon-spam = Спам
settings-folder-icon-search = Поиск
settings-folder-icon-pin = Булавка
settings-folder-icon-link = Ссылка
settings-folder-icon-shield = Щит
settings-folder-icon-unlock = Открытый замок
settings-folder-icon-fileAudio = Аудио
settings-folder-icon-fileVideo = Видео
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = Код
settings-folder-icon-print = Печать
settings-folder-icon-download = Скачать
settings-folder-icon-preferences = Настройки
settings-folder-icon-dashboard = Панель
settings-folder-icon-analytics = Аналитика
settings-folder-icon-nextcloud = Облачные файлы
settings-folder-icon-domains = Домены
settings-folder-icon-twofactor = Аутентификация
settings-folder-icon-assistant = Помощник
settings-folder-icon-integrations = Интеграции
settings-folder-icon-logs = Журналы
settings-folder-icon-home = Дом
settings-folder-icon-briefcase = Портфель
settings-folder-icon-heart = Сердце
settings-folder-icon-shopping = Покупки
settings-folder-icon-education = Образование
settings-folder-icon-travel = Путешествия
settings-folder-icon-coffee = Кофе
settings-folder-icon-gift = Подарок
settings-folder-icon-bank = Банк
settings-folder-icon-book = Книга
settings-nav-keyboard-display = Клавиатура и отображение
settings-2fa-passkey-policy-disabled = Администратор отключил вход с ключом доступа и его регистрацию для этой учётной записи. Существующие учётные данные остаются в списке, чтобы вы могли управлять ими или удалить их.
settings-mail-interactions = Выбор и перемещение писем
settings-mail-modifier-selection = Выбирать письма клавишами-модификаторами
settings-mail-modifier-selection-help = Ctrl или Command переключает отдельные письма. Shift выделяет диапазон, а Shift со стрелками расширяет его. Видимая кнопка выбора остаётся доступной, когда параметр выключен.
settings-mail-drag-folder = Перетаскивать письма в папки
settings-mail-drag-folder-help = Перетащите выбранное письмо, чтобы переместить выделение, или невыбранное, чтобы переместить только его. Принимаются только папки этой учётной записи. Пользователи сенсорных экранов и клавиатуры могут использовать панель инструментов выбора.
settings-search-sections = Поиск по настройкам
settings-search-results = Результаты поиска
settings-search-no-results = Подходящие настройки не найдены.
settings-search-result-count = { $count ->
    [one] { $count } результат
    [few] { $count } результата
   *[other] { $count } результатов
    }
settings-search-back = Назад к настройкам

# -- Machine translation (2026-11): added to match en ---------------------
settings-time-local = Часовой пояс устройства
settings-time-none = Без часового пояса для сравнения
settings-folder-counts = Счётчики папок
settings-folder-counts-none = Скрыть счётчики
settings-folder-counts-unread = Непрочитанные сообщения
settings-folder-counts-total = Все сообщения
settings-folder-counts-both = Непрочитанные и все сообщения
settings-folder-counts-unreadIfAny = Непрочитанные сообщения, только если они есть
settings-folder-count-scope = Папки со счётчиками
settings-folder-count-scope-all = Все папки
settings-folder-count-scope-main = Только основные папки
settings-folder-count-scope-help = Основные папки: «Входящие», «Черновики», «Отправленные», «Архив», «Спам», «Корзина», «Исходящие» и другие служебные папки. Пользовательские папки и их подпапки счётчик не показывают.
settings-account-unread-badge = Показывать число непрочитанных рядом с названием почтового ящика
settings-folder-counts-compact = Уменьшенные значки вне «Входящих»
settings-focused-inbox = Важные входящие
settings-focused-inbox-help = Разделить «Входящие» над списком на вкладки «Важные» и «Остальные». Письма из рассылок и от автоматических отправителей попадают в «Остальные». Другие папки и результаты поиска показывают все сообщения.
settings-focused-senders-title = Управление важными отправителями
settings-focused-senders-help = Отправители, которых вы всегда перемещаете в «Важные» или «Остальные». Удалите отправителя, чтобы сортировкой снова занялась автоматика.
settings-focused-senders-empty = Отправителей пока нет. Выберите у сообщения «Всегда в Важные» или «Всегда в Остальные».
settings-focused-senders-to-focused = Всегда важные
settings-focused-senders-to-other = Всегда остальные
settings-focused-senders-remove = Удалить
settings-focused-senders-remove-label = Удалить: { $sender }
settings-focused-senders-remove-failed = Не удалось удалить отправителя. Повторите попытку.
settings-folder-counts-reset = Наследовать счётчики папок
settings-folder-counts-reset-size = Наследовать размер значка
settings-mail-resume-tabs = Восстанавливать открытые вкладки
settings-mail-resume-tabs-help = Восстанавливать ссылки на вкладки учётной записи при повторном открытии Mailwoman. Тексты сообщений и URL вложений в записи рабочей области не сохраняются.
settings-row-actions-mode = Быстрые действия в списке сообщений
settings-row-actions-mode-open = Всегда видны
settings-row-actions-mode-hover = Показывать при наведении
settings-row-actions-mode-click = Показывать по щелчку
settings-row-actions-mode-off = Выключено
settings-row-actions-mode-help = Как показываются быстрые действия в строке сообщения. При наведении появляются три элемента и кнопка «Ещё»; по щелчку — одна кнопка, которая их открывает; на сенсорных экранах наведение работает как щелчок. «Выключено» убирает их из строк (контекстное меню и панель инструментов по-прежнему содержат все действия).
settings-mail-feature-showGoToTop = Показывать кнопку «Наверх» в списке сообщений
settings-mail-feature-showGoToTop-help = Добавляет кнопку, которая прокручивает список к первому сообщению. По умолчанию выключено.
settings-mail-feature-showCreateFolderButton = Показывать кнопку «Создать папку» рядом с «Написать»
settings-mail-feature-showCreateFolderButton-help = Добавляет на боковую панель кнопку только со значком для создания папки. По умолчанию выключено.
settings-mail-feature-showRibbonCompose = Показывать кнопку «Написать» на ленте
settings-mail-feature-showRibbonCompose-help = Добавляет кнопку «Написать» на вкладку «Главная» на ленте.
settings-draft-save = Черновики учётной записи
settings-draft-save-help = Сохранять в папку «Черновики» вашей учётной записи для доступа с другого устройства. Сохранение происходит тихо; уведомление появляется только при ошибке. Неподдерживаемые учётные записи и защищённое расшифрованное содержимое никогда не отправляются без предупреждения.
settings-draft-save-mode = Сохранять автоматически
settings-draft-save-empty = Сохранять пустые черновики
settings-draft-save-empty-help = Автоматически сохранять пустые черновики и черновики, содержащие только подпись.
settings-draft-realtime = После паузы в наборе
settings-draft-periodic = Через равные промежутки
settings-draft-manual = Только когда я выберу «Сохранить»
settings-draft-debounce = Пауза в наборе (миллисекунды)
settings-draft-interval = Интервал сохранения (секунды)
settings-permissions-push-other-registration = Эта подписка браузера принадлежит другой группе учётных записей. Сбросьте разрешение на уведомления в настройках сайта браузера и зарегистрируйте браузер снова.
settings-show-from = Показывать «От» при написании
settings-show-from-help = Начинать с видимым полем «От». Его можно также показать для одного сообщения на ленте. Принимаются только разрешённые адреса отправителя.
settings-sessions-table = Таблица активных сеансов
settings-folders-table = Список папок
settings-kbd-reference = Просмотреть предустановленные сочетания
settings-kbd-reference-help = Только справка по предустановкам. Пользовательские сочетания и политика администратора могут менять действующие сочетания клавиш.
settings-sessions-client-details = Сведения о клиенте
settings-2fa-passkey-rules = Ваша организация принимает только ключи доступа, которые:
settings-2fa-passkey-rule-platform = хранятся на этом устройстве (Windows Hello, Touch ID, блокировка экрана Android)
settings-2fa-passkey-rule-cross-platform = находятся на ключе безопасности или телефоне
settings-2fa-passkey-rule-user-verification = проверяют PIN-код, отпечаток пальца или лицо
settings-2fa-passkey-rule-resident-key = хранятся на аутентификаторе (обнаруживаемые)
settings-2fa-passkey-gap-allowed = Добавлен до действующей политики и не соответствует ей. Он по-прежнему работает; добавьте новый ключ доступа и удалите этот.
settings-2fa-passkey-gap-refused = Не соответствует действующей политике и больше не принимается для входа. Добавьте новый ключ доступа и удалите этот.
settings-2fa-passkey-browser-refused-policy = Браузер не нашёл аутентификатор, соответствующий политике ключей доступа вашей организации, или запрос был отменён.
settings-2fa-policy-user-verification = Ваша организация требует ключ доступа, который проверяет PIN-код, отпечаток пальца или лицо. Этот аутентификатор вас не проверил.
settings-2fa-policy-platform = Ваша организация принимает только ключи доступа, хранящиеся на этом устройстве (например, Windows Hello, Touch ID или блокировка экрана Android). Ключи безопасности и телефоны не принимаются.
settings-2fa-policy-cross-platform = Ваша организация принимает только ключи безопасности или ключи доступа на телефоне. Ключи доступа, хранящиеся на этом устройстве, не принимаются.
settings-2fa-policy-attachment-unknown = Браузер не сообщил тип этого аутентификатора, поэтому его нельзя проверить на соответствие политике ключей доступа вашей организации. Попробуйте другой браузер.
settings-2fa-policy-resident-key = Ваша организация требует ключ доступа, хранящийся на аутентификаторе. Этот аутентификатор его не сохранил.
settings-2fa-policy-legacy = Этот ключ доступа был добавлен до действующей политики вашей организации и ей больше не соответствует. Войдите другим фактором или кодом восстановления, затем добавьте новый ключ доступа.
settings-2fa-policy-last-factor-blocked = Ваша организация не разрешает удалять последний второй фактор. Сначала добавьте другой способ входа.
settings-2fa-policy-last-factor-required = Ваша организация требует двухфакторную аутентификацию. Добавьте другой способ входа, прежде чем удалять этот.
settings-2fa-last-factor-hint = Сначала добавьте другой способ входа.
settings-2fa-last-factor-tooltip = Сначала добавьте другой способ входа. Ваша организация требует хотя бы один ключ доступа или приложение-аутентификатор в учётной записи.
settings-2fa-challenge-passkey-not-used = Ключ доступа не использован: запрос был отменён или истекло время, либо этот аутентификатор не выполняет требования вашей организации (например, проверку PIN-кода, отпечатка пальца или лица). Повторите попытку или выберите другой способ.
settings-folders-hidden-help = Скрытые папки и их подпапки не показываются на боковой панели. Они не удаляются и доступ к ним не ограничивается. Показав подпапку здесь, вы покажете и её скрытые родительские папки. «Входящие» всегда остаются доступными.
settings-folders-collapse-user = Сворачивать пользовательские папки на боковой панели
settings-folders-collapse-user-help = Созданные вами папки остаются свёрнутыми под заголовком «Пользовательские папки», пока вы его не откроете.
settings-folders-show = Показать «{ $name }» на боковой панели
settings-folders-hide = Скрыть «{ $name }» с боковой панели
settings-folders-show-short = Показать
settings-folders-hide-short = Скрыть
settings-folders-search = Поиск папок
settings-folders-select = Выбрать папку: { $name }
settings-folders-selected = Выбрано папок: { $count }
settings-folders-select-visible = Выбрать видимые
settings-folders-select-all = Выбрать все папки
settings-folders-clear = Снять выделение
settings-folders-pin-selected = Закрепить выбранные
settings-folders-unpin-selected = Открепить выбранные
settings-folders-show-selected = Показать выбранные
settings-folders-hide-selected = Скрыть выбранные
settings-folders-visible = Показана
settings-folders-hidden = Скрыта
settings-folders-pinned = Закреплена
settings-folders-location = Расположение
settings-folders-counts = { $unread } непрочитанных / { $total } всего
settings-folders-more = Другие действия для «{ $name }»
settings-folders-empty = Нет папок, подходящих под поиск.
settings-folders-root = Верхний уровень
settings-folders-order-help = Перетаскивайте папки, чтобы изменить их порядок на боковой панели. Закреплённые папки остаются вместе.
cache-title = Кэш почты и предзагрузка
cache-help = Хранить недавно открытые папки и сообщения в памяти этой вкладки. Кэшированное содержимое обновляется в фоне. Закрытие вкладки или выход из системы очищает кэш. Предзагрузка никогда не помечает почту прочитанной и не загружает удалённые изображения.
cache-enabled = Включить кэш сеанса
cache-mailboxes = Кэшировать списки сообщений папок
cache-messages = Кэшировать открытые сообщения
cache-freshSeconds = Интервал актуальности (секунды)
cache-maxAgeSeconds = Максимальный возраст кэша (секунды)
cache-maxEntries = Максимум записей в кэше
cache-maxBytes = Лимит памяти (байты)
cache-prefetchEnabled = Включить упреждающую предзагрузку
cache-hoverEnabled = Предзагружать при наведении на папку
cache-focusEnabled = Предзагружать, когда папка получает фокус клавиатуры
cache-dwellMs = Задержка указателя и фокуса (миллисекунды)
cache-idleEnabled = Предзагружать папки в простое
cache-idleDelayMs = Задержка простоя (миллисекунды)
cache-maxConcurrency = Максимум одновременных предзагрузок
cache-maxQueued = Максимум предзагрузок в очереди
cache-preloadMessages = Разрешить упреждающую загрузку текстов сообщений
cache-excludedFolders = Папки, исключённые из предзагрузки
cache-exclusions-help = По одному правилу в строке: role:trash, role:junk, role:inbox, role:drafts, role:sent, role:archive или id: и точный идентификатор папки.
cache-refreshOnOpen = Обновлять кэшированное содержимое при открытии
cache-clear = Очистить кэш почты
settings-compose-window = Открывать новые сообщения
settings-compose-window-tab = На вкладке рабочей области
settings-compose-window-new = В новом окне
settings-compose-window-help = Если браузер блокирует новое окно, редактор откроется на вкладке рабочей области.
settings-compose-read-receipt = Всегда запрашивать уведомления о прочтении
settings-compose-delivery-receipt = Всегда запрашивать уведомления о доставке
settings-compose-reply-copy = Сохранять копию ответов в исходной папке
settings-compose-receipts-help = Уведомления — это лишь запросы. Получатель или его почтовый сервер может отклонить или проигнорировать их.
settings-compose-forward = Формат пересылки по умолчанию
settings-compose-forward-inline = Текст сообщения в теле письма
settings-compose-forward-attachment = Исходное сообщение вложением .eml
settings-compose-saving = Сохранение настройки написания…
settings-compose-saved = Настройка написания сохранена
settings-ident-organization = Организация
settings-ident-auto-bcc = Автоматическая скрытая копия
settings-ident-auto-bcc-help = Добавлять до 20 адресов в скрытую копию при отправке с этого профиля. Разделяйте адреса запятыми.
settings-ident-pgp-key = Ключ OpenPGP
settings-ident-pgp-none = Использовать ключ по умолчанию
settings-ident-pgp-unavailable = Сохранённый ключ недоступен — выберите другой ключ
settings-ident-pgp-help = Выберите один из ваших существующих ключей подписи OpenPGP. Закрытый ключ остаётся в вашем хранилище ключей.
settings-ident-error-optional = Проверьте адреса для ответа и автоматической скрытой копии, организацию и выбранный ключ.
settings-compose-open-tracking = По умолчанию записывать открытия сообщений
settings-compose-open-tracking-help = Добавляет отслеживающее изображение в подходящие форматированные сообщения. Открытия зависят от того, загружает ли получатель изображения, и не доказывают прочтение. Администратор может отключить отслеживание или заблокировать это значение по умолчанию.
settings-compose-open-tracking-inherit = Использовать унаследованное значение отслеживания
settings-reply-images = Изображения в ответах и пересылках
settings-reply-images-ask = Спрашивать каждый раз
settings-reply-images-allow = Всегда включать
settings-reply-images-trusted = Включать для доверенных доменов отправителей, иначе спрашивать
settings-reply-images-deny = Никогда не включать
settings-reply-images-help = Выберите, будет ли ответ или пересылка содержать изображения исходного сообщения. Включённые изображения копируются в черновик как вложения.
settings-reply-image-domains = Доверенные домены отправителей изображений
settings-reply-image-domains-help = Укажите до 200 точных доменов отправителей, по одному в строке. Используется, если выше выбраны доверенные домены.
settings-reply-image-domains-save = Сохранить доверенные домены изображений
settings-ident-group-basics = Основное
settings-ident-group-replies = Обработка ответов
settings-ident-group-signature = Подпись
settings-ident-group-sending = Параметры отправки
settings-ident-name-required = Введите отображаемое имя.
settings-ident-email-invalid = Введите действительный адрес электронной почты, например name@example.org.
settings-ident-email-duplicate = Профиль с таким адресом у вас уже есть.
settings-ident-replyto-invalid = Введите действительный адрес электронной почты или оставьте поле пустым.
settings-ident-replyto-help = Ответы на сообщения, отправленные с этого профиля, будут приходить на этот адрес, а не на адрес отправителя.
settings-ident-bcc-invalid = Проверьте список скрытой копии: действительные адреса через запятую, не более 20.
settings-ident-delete-title = Удалить профиль { $email }?
settings-ident-delete-body = Отправлять почту с этого профиля будет нельзя. Черновики и отправленные сообщения не изменятся.
settings-ident-empty = Профилей пока нет. Добавьте профиль, чтобы при написании выбирать имя, адрес и подпись.
settings-sig-delete-title = Удалить подпись «{ $name }»?
settings-sig-delete-body = Профили, которые её используют, перейдут на подпись учётной записи. Уже отправленные сообщения не изменятся.
settings-sig-deleted = Подпись удалена.
settings-reply-from = Отвечать от имени
settings-reply-from-match = Адреса, на который отправлено сообщение
settings-reply-from-default = Всегда моего профиля по умолчанию
settings-reply-from-ask = Спрашивать, если подходит несколько профилей
settings-reply-from-keep = Оставлять уже выбранный профиль
settings-reply-from-help = При ответе или пересылке выберите, какой профиль использовать. Если ни один профиль не совпадает с адресом, на который отправлено сообщение, используется профиль по умолчанию. Адреса с плюсом, например name+tag@example.org, соответствуют name@example.org.
settings-ident-default-badge = По умолчанию
settings-ident-make-default = Сделать основным
settings-ident-default-set = { $email } теперь ваш профиль по умолчанию.
settings-ident-create-variant = Создать вариант
settings-ident-variant-count = { $count } { $count ->
        [one] вариант
        [few] варианта
        [many] вариантов
       *[other] варианта
    }
settings-ident-inherits = Использует { $base } для: { $fields }
settings-ident-field-replyTo = адреса для ответа
settings-ident-field-autoBcc = автоматической скрытой копии
settings-ident-field-organization = организации
settings-ident-field-pgpKeyId = ключа OpenPGP
settings-ident-field-signatureName = подписи
settings-ident-delete-default-body = Это ваш профиль по умолчанию. Профилем по умолчанию станет самый старый из оставшихся. Отправлять почту с этого профиля будет нельзя. Черновики и отправленные сообщения не изменятся.
settings-ident-variants-choice-title = Удалить { $email }?
settings-ident-variants-choice-body = У этого профиля { $count } { $count ->
        [one] вариант
        [few] варианта
        [many] вариантов
       *[other] варианта
    }. Удалите { $count ->
        [one] его
       *[other] их
    } тоже или оставьте { $count ->
        [one] его
       *[other] их
    } как отдельные профили. Оставленный вариант копирует настройки, унаследованные от этого профиля.
settings-ident-delete-with-variants = Удалить профиль и варианты
settings-ident-delete-keep-variants = Удалить профиль, оставить варианты
settings-ident-new-variant = Новый вариант
settings-ident-edit-variant-title = Изменить вариант
settings-ident-variant-intro = Вариант профиля { $base }. Оставьте поле пустым, чтобы использовать значение из этого профиля.
settings-ident-label-label = Название варианта
settings-ident-label-required = Введите название варианта, например «Рассылки».
settings-ident-inherit-hint = Пусто: используется { $value } из базового профиля.
settings-ident-inherit-none = ничего
settings-check-policy-allow = Отправлять без вопросов
settings-check-policy-warn = Спрашивать каждый раз
settings-check-policy-warn-remember = Спрашивать, с возможностью больше не спрашивать
settings-check-policy-deny = Блокировать отправку
settings-check-invalid = Недействительные адреса получателей
settings-check-attachment = Вложение упомянуто, но отсутствует
settings-check-subject = Пустая тема
settings-check-help = Что делать, если проверка находит проблему. При запросе всегда есть «Всё равно отправить»; сообщение останавливает только «Блокировать отправку».
settings-external-warn-remember = Спрашивать, с возможностью больше не спрашивать
settings-external-deny = Блокировать отправку
settings-auto-chip = Завершать получателя при вводе пробела, запятой или точки с запятой
settings-auto-chip-help = Действительный адрес превращается в готового получателя, а разделитель добавляется автоматически.
settings-recipient-separator = Разделитель получателей
settings-recipient-separator-comma = Запятая
settings-recipient-separator-semicolon = Точка с запятой
settings-header-collapse = Заголовок сообщения (Кому, Копия, Тема)
settings-header-collapse-expanded = Всегда показывать
settings-header-collapse-collapsed = Сворачивать в одну строку
settings-header-collapse-auto = Сворачивать, пока я пишу текст
settings-header-collapse-help = В свёрнутом виде заголовок занимает одну строку, например «Кому: Ана +2», и раскрывается по щелчку или когда поле требует внимания.
settings-retention-title = Хранение
settings-folder-icon-camera = Камера
settings-folder-icon-music = Музыка
settings-folder-icon-film = Фильм
settings-folder-icon-lightbulb = Идея
settings-folder-icon-rocket = Ракета
settings-folder-icon-trophy = Кубок
settings-folder-icon-leaf = Лист
settings-folder-icon-globe = Глобус
settings-folder-icon-cloud = Облако
settings-folder-icon-bookmark = Закладка
settings-folder-icon-wallet = Кошелёк
settings-folder-icon-medical = Медицина
settings-folder-icon-bell = Колокольчик
settings-folder-icon-key = Ключ
settings-folder-icon-receipt = Чек
settings-folder-icon-cart = Корзина покупок
settings-folder-icon-package = Посылка
settings-folder-icon-wrench = Инструменты
settings-folder-icon-chart = График
settings-folder-icon-team = Команда
settings-folder-icon-store = Магазин
settings-folder-icon-office = Офис
settings-folder-icon-laptop = Ноутбук
settings-folder-icon-crown = Корона
settings-folder-icon-family = Семья
settings-folder-icon-group-general = Общие
settings-folder-icon-group-mail = Почта
settings-folder-icon-group-work = Работа и компании
settings-folder-icon-group-finance = Финансы и банки
settings-folder-icon-group-travel = Путешествия и дом
settings-folder-icon-group-personal = Личное и развлечения
settings-folder-icon-group-tech = Техника и инструменты
settings-folder-icon-search-label = Поиск значков
settings-folder-icon-no-match = Подходящих значков нет

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
settings-badge-auth = Аутентификация (DMARC)

settings-badge-auth-help = Результат DMARC; он открывает полную информацию о безопасности.

settings-badge-density = Размер значка

settings-badge-density-comfortable = Удобный

settings-badge-density-compact = Компактный

settings-badge-density-help = Компактная или удобная высота и расстояние для каждого значка.

settings-badge-folder = Папка

settings-badge-folder-help = Где хранится сообщение. Только тогда, когда заметный показывает это для мусора и мусора.

settings-badge-labels = Этикетки для значков

settings-badge-labels-help = Значок с текстом или только значок (полный текст остается в подсказке и для программ чтения с экрана).

settings-badge-labels-icon = Только значок

settings-badge-labels-text = Значок и текст

settings-badge-list = Список рассылки

settings-badge-list-help = Список рассылки, из которого пришло сообщение; он открывает сведения о подписке и действиях. Только когда notable показывает это, когда почта продолжает приходить после того, как вы отписались.

settings-badge-mode-always = Всегда

settings-badge-mode-never = Никогда

settings-badge-mode-notable = Только когда заметно

settings-badge-sanitized = Продезинфицирован HTML

settings-badge-sanitized-help = Что дезинфицирующее средство HTML сделало с сообщением. Только когда notable показывает это, когда что-то было заблокировано.

settings-badge-spam = Оценка спама

settings-badge-spam-help = Оценка, которую принимающий сервер записал в заголовки сообщений.

settings-folders-hide-empty = Скрыть пустые папки на боковой панели

settings-folders-hide-empty-help = Папки появляются снова, когда они содержат сообщения. Папка «Входящие», папки поиска, папки с неизвестным количеством и родительские папки видимых папок остаются видимыми. Переопределить отдельные папки в разделе «Свойства», «Отображение»; каждая папка остается в этом списке.

settings-folders-list-card = Список папок и порядок

settings-header-auto-collapse = Свернуть заголовок после написания (секунды)

settings-header-auto-collapse-help = Когда тело находится в фокусе в течение этого количества секунд, а в заголовке есть получатель и тема, оно сворачивается в итоговую строку. 0 отключает это.

settings-message-badges = Значки сообщений

settings-message-badges-help = Выберите, какие значки будут отображаться в заголовке открытого сообщения. Метки приоритета устанавливаются в папках и на боковой панели. Вы также можете щелкнуть значок правой кнопкой мыши, чтобы скрыть его.

settings-reply-from-headers = Заголовки, которые выбирают идентичность

settings-reply-from-headers-help = Одно имя заголовка в строке, пробовалось в следующем порядке: Доставлено, X-оригинал-кому, конверт-кому, X-перенаправлено-кому, повторно отправлено, кому, копия. Оставленный заголовок не читается.

settings-reply-from-headers-invalid = Используйте только эти имена, по одному в строке: Доставлено-Кому, X-Оригинал-Кому, Конверт-Кому, X-Перенаправлено-Кому, Повторно-Кому, Кому, Копия.

settings-reply-from-headers-save = Сохранить порядок заголовков

settings-sessions-linked-created = Ссылка создана

settings-sessions-linked-details = Подробности ссылки

settings-sessions-linked-kind = Тип ссылки

settings-sessions-linked-kind-linked = Связанный почтовый ящик

settings-sessions-linked-last-used = Последнее использование

settings-sessions-linked-line = Доступ к связанному почтовому ящику · с { $origin }

settings-sessions-linked-line-hidden = Доступ к связанному почтовому ящику

settings-sessions-linked-origin = Происходит из

settings-sessions-linked-removed = Неизвестно (удален аккаунт)

settings-sessions-linked-revoke = Отменить доступ по ссылке

settings-sessions-linked-revoke-label = Отменить доступ по ссылке для { $mailbox }

settings-sessions-linked-target = Почтовый ящик открыт

settings-sessions-origin-full = Полный адрес

settings-sessions-origin-help = Управляет тем, как эта таблица называет учетную запись, из которой происходит связанный сеанс почтового ящика. Только вы видите это на своих сеансах.

settings-sessions-origin-hidden = Скрытый

settings-sessions-origin-masked-local-part = Адрес с замаскированной первой частью

settings-sessions-origin-setting = Показать, откуда происходит доступ к связанному почтовому ящику

settings-shortcuts-search = Поиск ярлыков

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
cache-help-durable = Держите недавно посещенные папки и сообщения готовыми к открытию. По умолчанию копии остаются в памяти этой вкладки. Включите неограниченное хранилище, чтобы сохранять зашифрованные копии при перезагрузках. Предварительная загрузка никогда не помечает почту как прочитанную и не загружает удаленные изображения.

cache-keepIndefinitely = Хранить кэшированную почту на неопределенный срок

cache-keepIndefinitely-help = По умолчанию выключено. Сохраняйте зашифрованные копии в этом браузере при перезагрузках без истечения срока действия. Онлайн-сообщения по-прежнему обновляются. Ограничения на записи и байты по-прежнему применяются. Если отключить эту функцию или очистить кэш почты, сохраненные копии будут удалены. Очистка данных браузера также может удалить их. Вложения не загружаются для автономного использования.

settings-notif-view-enabled = Включить раздел уведомлений
settings-notif-view-sidebar = Показывать уведомления на боковой панели
settings-notif-view-help = Управляет центром уведомлений. Оповещения безопасности, почты и браузера сохраняют собственные настройки.

settings-badge-importance = Важность
settings-badge-importance-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-follow-up = К исполнению
settings-badge-follow-up-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-snooze = Отложить
settings-badge-snooze-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-receipts = Уведомления о прочтении
settings-badge-receipts-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-delivery = Состояние доставки
settings-badge-delivery-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-dates = Даты сообщения
settings-badge-dates-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-sensitivity = Конфиденциальность
settings-badge-sensitivity-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-reply-by = Срок ответа
settings-badge-reply-by-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-expires = Срок действия
settings-badge-expires-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.
settings-badge-supersedes = Заменённые сообщения
settings-badge-supersedes-help = Выберите всегда, только важное или никогда. Выделяет необычные значения, активные напоминания, подтверждения, доставку или близкие сроки. Данные сообщения сохраняются.

settings-shortcuts-activation-toast = Показывать уведомления о сочетаниях клавиш
settings-shortcuts-activation-toast-help = Кратко показывает действие и нажатые клавиши. Подтверждает запуск, а не завершение. Ввод текста, нажатия в меню и удержание клавиш не вызывают уведомлений. По умолчанию отключено.
settings-shortcut-activated = Сочетание: { $action } ({ $keys })

settings-permissions-push-worker-error = Не удалось запустить фоновую службу. Перезагрузите приложение и повторите попытку.
settings-permissions-push-server-error = Сервер не смог зарегистрировать фоновые уведомления. Проверьте настройки аккаунта и повторите попытку.
settings-permissions-push-browser-error = Браузер не смог создать push-подписку. Проверьте разрешения сайта, поддержку браузера и подключение к сети.
settings-permissions-push-unlinked = В этом браузере есть push-подписка, ещё не связанная с этим аккаунтом.

cache-prefetchEnabled-help = Подготавливать следующие папки до открытия. Включено по умолчанию; требуется кэш сеанса.
cache-hoverEnabled-help = Предзагружает папку при наведении указателя после указанной задержки. Нужна предзагрузка.
cache-focusEnabled-help = Предзагружает папку при фокусе клавиатуры после указанной задержки. Нужна предзагрузка.
cache-dwellMs-help = Время удержания указателя или фокуса до начала предзагрузки.
cache-idleEnabled-help = Предзагружает соседние папки при бездействии. Нужна предзагрузка.
cache-idleDelayMs-help = Задержка после последнего действия до предзагрузки при бездействии.
cache-maxConcurrency-help = Максимум одновременных фоновых запросов. Меньшие значения снижают трафик и нагрузку сервера.
cache-maxQueued-help = Максимум ожидающих заданий. Лишние отбрасываются; начатые продолжаются.
cache-preloadMessages-help = Предзагружает также содержимое сообщений. По умолчанию включено; расходует больше данных и кэша. Исключения и ограничения действуют.

settings-badge-auth-sent = Аутентификация отправленных сообщений
settings-badge-spam-sent = Оценки спама отправленных сообщений
settings-badge-sent-help = Отправленные сообщения обычно не содержат результатов аутентификации или спама получателя. Выберите их отображение в Отправленных.

settings-offline-enabled = Доступ без сети
settings-offline-enabled-help = Храните на устройстве зашифрованные копии кешированной почты, календарей, задач, заметок и контактов. Без сети доступно только сохранённое содержимое; изменения ждут проверенного подключения.

settings-offline-usage = В кэше: { $size }, элементов: { $count } · Защищено: { $protected }
settings-offline-storage-error = Не удалось получить доступ к зашифрованному хранилищу. Проверьте разрешения браузера.

settings-sync-headers-window = Период заголовков офлайн
settings-sync-headers-window-help = Синхронизирует недавние заголовки в пределах зашифрованного хранилища. Старая почта остаётся доступна онлайн.
settings-sync-bodies = Содержимое сообщений
settings-sync-bodies-help = Загружает содержимое при открытии или заранее для чтения офлайн.
settings-sync-attachments = Вложения
settings-sync-attachments-help = Сохраняет открытые файлы или заранее загружает встроенные изображения либо разрешённые вложения до 10 МиБ каждое. Предупреждения никогда не принимаются автоматически.
settings-sync-option-30 = 30 дней
settings-sync-option-90 = 90 дней
settings-sync-option-365 = 365 дней
settings-sync-option-all = Вся доступная почта
settings-sync-option-on-demand = При открытии
settings-sync-option-prefetch = Загружать заранее для офлайн
settings-sync-option-inline = Встроенные изображения
settings-sync-option-all-attachments = Все разрешённые вложения

settings-row-actions-custom-title = Расположение быстрых действий
settings-row-actions-custom-help = Выберите и упорядочьте быстрые действия или поместите их в меню «Ещё». Скрытые действия остаются доступны в контекстном меню сообщения.
settings-row-action-up = Переместить { $name } вверх
settings-row-action-down = Переместить { $name } вниз

settings-permissions-push-account-help = Выберите почтовый ящик. Разрешение браузера общее, но регистрация и удаление относятся только к выбранной учётной записи.

cache-preloadHeaders = Предзагрузка заголовков сообщений
cache-preloadHeaders-help = Загружать получателей, адреса доставки, даты и заголовки ответов вместе со списками.

settings-folder-icon-stethoscope = Стетоскоп
settings-folder-icon-pill = Лекарства
settings-folder-icon-hospital = Больница
settings-folder-icon-heartbeat = Сердцебиение
settings-folder-icon-firstAid = Первая помощь
settings-folder-icon-tooth = Стоматология
settings-folder-icon-clipboard = Планшет с зажимом
settings-folder-icon-presentation = Презентации
settings-folder-icon-hardHat = Строительство
settings-folder-icon-handshake = Партнёрства
settings-folder-icon-gamepad = Видеоигры
settings-folder-icon-bicycle = Велоспорт
settings-folder-icon-dumbbell = Фитнес
settings-folder-icon-guitar = Гитара
settings-folder-icon-scissors = Рукоделие и шитьё
settings-folder-icon-ball = Спорт
settings-folder-icon-microscope = Исследования
settings-folder-icon-flask = Лаборатория
settings-folder-icon-atom = Физика
settings-folder-icon-ruler = Дизайн и измерения
settings-folder-icon-creditCard = Банковские карты
settings-folder-icon-coins = Сбережения и платежи
settings-folder-icon-piggyBank = Сбережения
settings-folder-icon-calculator = Бухгалтерия
settings-folder-icon-basket = Продукты
settings-folder-icon-barcode = Заказы и запасы
settings-folder-icon-truck = Доставки
settings-folder-icon-coupon = Предложения и купоны
settings-folder-icon-scales = Юридические вопросы
settings-folder-icon-stamp = Официальные документы
settings-folder-icon-certificate = Сертификаты
settings-folder-icon-ballot = Государственные услуги и голосование
settings-folder-icon-passport = Паспорта и визы
settings-folder-icon-paw = Домашние животные
settings-folder-icon-cat = Кошки
settings-folder-icon-dog = Собаки
settings-folder-icon-flower = Садоводство
settings-folder-icon-tree = Природа
settings-folder-icon-tent = Кемпинг
settings-folder-icon-planet = Космос
settings-folder-icon-dice = Настольные игры
settings-folder-icon-puzzle = Головоломки
settings-folder-icon-car = Вождение
settings-folder-icon-boat = Парусный спорт
settings-folder-icon-terminal = Терминал
settings-folder-icon-database = База данных
settings-folder-icon-code = Программирование
settings-folder-icon-chip = Электроника
settings-folder-icon-network = Сети
settings-folder-icon-usb = Хранилище и USB
settings-folder-icon-bug = Ошибки и тестирование
settings-folder-icon-phone = Телефон
settings-folder-icon-smartphone = Мобильные услуги
settings-folder-icon-antenna = Телекоммуникации
settings-folder-icon-satellite = Спутниковые услуги
settings-folder-icon-router = Интернет и широкополосная связь
settings-folder-icon-headset = Поддержка клиентов
settings-folder-icon-kanban = Проекты и планирование
settings-folder-icon-target = Цели
settings-folder-icon-milestone = Этапы
settings-folder-icon-shapes = Фигуры
settings-folder-icon-personAdd = Новый контакт
settings-folder-icon-teamAdd = Новая команда
settings-folder-icon-idCard = Идентификация
settings-folder-icon-policy = Политики
settings-folder-icon-audit = Аудит
settings-folder-icon-compliance = Соответствие требованиям
settings-folder-icon-privacy = Конфиденциальность
settings-folder-icon-roles = Роли
settings-folder-icon-admins = Администраторы
settings-folder-icon-palette = Искусство и живопись
settings-folder-icon-person = Люди
settings-folder-icon-heartHome = Дом и семья
settings-folder-icon-keyboard = Клавиатура
settings-folder-icon-serverMetadata = Серверы
settings-folder-icon-diagnostics = Диагностика
settings-folder-icon-bolt = Энергия
settings-folder-icon-smile = Развлечения
settings-folder-icon-apple = Apple
settings-folder-icon-linux = Linux
settings-folder-icon-windows = Windows
settings-folder-icon-android = Android
settings-folder-icon-docker = Доккер
settings-folder-icon-github = GitHub
settings-folder-icon-group-projects = Проекты и цели
settings-folder-icon-group-partners = Партнёры и контакты
settings-folder-icon-group-administration = Государство и управление
settings-folder-icon-group-shopping = Покупки и доставки
settings-folder-icon-group-health = Здоровье и медицина
settings-folder-icon-group-education = Образование и исследования
settings-folder-icon-group-hobbies = Хобби и спорт
settings-folder-icon-group-family = Семья и животные
settings-folder-icon-group-platforms = Платформы
settings-folder-icon-group-telecom = Телекоммуникации и поддержка

settings-signature-position = Расположение подписи
settings-signature-position-help = По умолчанию подпись располагается после вашего текста перед цитируемыми сообщениями. В новых сообщениях — в конце.
settings-signature-position-own = После моего текста, перед цитируемыми сообщениями
settings-signature-position-end = В конце всего сообщения

# Sign-in mail summary
settings-alert-loginSummary-title = Почта с последней проверки
settings-alert-notifications-login-summary-enabled = Сводка почты при входе
settings-alert-help-notifications-login-summary-enabled = Показывает новые сообщения с последней успешной проверки. Первая проверка сохраняет точку отсчёта без уведомления.
settings-alert-notifications-login-summary-inbox = Учитывать Входящие
settings-alert-help-notifications-login-summary-inbox = Считает сообщения во Входящих, полученные после предыдущей проверки.
settings-alert-notifications-login-summary-spam = Учитывать Спам
settings-alert-help-notifications-login-summary-spam = Отдельный счётчик Спама не зависит от уведомлений в реальном времени.
settings-alert-notifications-login-summary-unread-only = Только непрочитанные сообщения
settings-alert-help-notifications-login-summary-unread-only = Исключает уже прочитанные сообщения.
settings-alert-notifications-login-summary-linked-accounts = Учитывать связанные ящики
settings-alert-help-notifications-login-summary-linked-accounts = Проверяет связанные ящики с учётом их настроек и политик.
settings-alert-notifications-login-summary-quiet-hours = Соблюдать тихие часы
settings-alert-help-notifications-login-summary-quiet-hours = Скрывает сводку в тихие часы; проверка сохраняется.
settings-alert-notifications-login-summary-show-empty = Показывать пустую сводку
settings-alert-help-notifications-login-summary-show-empty = Показывает сводку даже без новых сообщений.
settings-alert-notifications-login-summary-duration-seconds = Длительность показа (секунды)
settings-alert-help-notifications-login-summary-duration-seconds = Секунды показа; наведение или фокус приостанавливает закрытие.
settings-alert-notifications-login-summary-minimum-away-minutes = Минимальное отсутствие (минуты)
settings-alert-help-notifications-login-summary-minimum-away-minutes = Пропускает краткие перезагрузки. Ноль разрешает каждый возврат.
settings-alert-notifications-login-summary-lookback-days = Максимальный период (дни)
settings-alert-help-notifications-login-summary-lookback-days = Максимальное число дней после долгого отсутствия.

settings-folders-user-section-collapsible = Разрешить сворачивание папок пользователя
settings-folders-user-section-collapsible-help = При отключении раздел остаётся развёрнутым, а кнопка скрыта.
settings-storage-pressure-request = Хранилище почти заполнено. Запросите защиту от автоматического удаления и проверьте кэш. Дополнительное место не гарантируется.
settings-storage-pressure-cleanup = Хранилище почти заполнено. Проверьте и очистите кэш; инструменты сохраняют неотправленные изменения.
settings-storage-review = Проверить хранилище

settings-sig-image-filenames = Встроенные изображения Филаномы

settings-sig-image-filename = Фильмовое имя для изображения { $number }

smart-archive-title = Умный архив

smart-archive-help = Файловые сообщения, где связанная почта уже хранится. деактивирован по умолчанию. Обычный архив остается доступным в контекстном меню. Smart moves поддержка Undo; не создаются запланированные правила.

smart-archive-enabled = Умение Smart Archive

smart-archive-enabled-help = Показать Smart Archive в контекстных менюх и быстрых действиях. его подмейн содержит только соответствующие стратегии.

smart-archive-replaceArchive = Замена основного архива

smart-archive-replaceArchive-help = Используйте Smart Archive для архивов, инструментальных лент и массовых действий. Отключить по умолчанию. меню контекста все еще предлагает обычный архив. Умение этого не действует до тех пор, пока не будет включен Smart Archive.

smart-archive-strategy = Преференциальная стратегия совпадания

smart-archive-strategy-help = Выберите, как быстрый шаг Smart Archive найдет связанные сообщения. меню контекста также предлагает каждую стратегию индивидуально.

smart-archive-option-strategy-sender = Папка последних электронных сообщений из этого отправителя

smart-archive-option-strategy-domain = Фолклор последних электронных сообщений из этого домена отправителя

smart-archive-option-strategy-conversation = Папка последних электронных сообщений в этом разговоре

smart-archive-option-strategy-sender-frequency = Папки, которые чаще всего используются для этого отправителя

smart-archive-multipleFolders = Когда несколько папсов совпадают

smart-archive-multipleFolders-help = Попросите, какую папку использовать, или автоматически выберите последнюю или наиболее часто используемую папку.

smart-archive-option-multipleFolders-ask = Попросите меня выбрать

smart-archive-option-multipleFolders-latest = Используйте последнюю папку

smart-archive-option-multipleFolders-most-used = Используйте наиболее часто используемый папку

smart-archive-confirmation = Потвърждение поп-уп

smart-archive-confirmation-help = Контроль назначения прогнозы. Необходимые фасцикла выбора всегда спрашивать, даже когда подтверждения отключены. отмены ничего не перемещает.

smart-archive-option-confirmation-always = Всегда прогнозируйте дестинации

smart-archive-option-confirmation-when-needed = Предыдущая статьяПредвижения и многочисленные группы назначений

smart-archive-option-confirmation-never = Нет дополнительных подтверждений

smart-archive-fallback = Когда не найдено связанных записей

smart-archive-fallback-help = Используйте обычную папку «Архив», выберите другую подходящую папку или пропустите сообщение. Пропущенные сообщения останутся на месте.

smart-archive-option-fallback-archive = Используйте архивную папку

smart-archive-option-fallback-choose = Попросите меня выбрать папку

smart-archive-option-fallback-cancel = Скачать сообщение

smart-archive-historyLimit = Максимальная история сообщений по папке

smart-archive-historyLimit-help = Проверьте в 10–100,000 Последние записи истории в каждой допустимой папке, независимо. В дефолте : 1,000 по папке . Только метаданные зафиксированы; четко идентифицируются неполные сканировки.

smart-archive-includeSubdomains = Включите в себя поддомены

smart-archive-includeSubdomains-help = Для доменного совпадения, example.com также может совпадать с отправителями team.example.comОтключение по умолчанию; не связанные домены никогда не совпадают.

smart-archive-excludedFolders = Файлы, исключенные из предложений

smart-archive-excludedFolders-help = Добавляйте исключения в виде id:folder-id или role:name, по одному на строку. Из поиска совпадений и предложений исключаются все стандартные папки, включая архив, а также текущие папки сообщения, папки поиска и папки без права записи. Обычный архив доступен только как отдельно настроенный запасной вариант. role:archive отключает и этот вариант.

settings-folder-colour = Фолдер цвет

settings-folders-colour = По умолчанию цвет папки

settings-folders-colour-help = Цветные папки иконы и имена.Редактировать папку, чтобы дать ей свой собственный цвет.

settings-alert-notifications-incoming-toast = Новый почтовый тост

settings-alert-help-notifications-incoming-toast = Покажите в приложении предупреждение, когда приходит соответствующая почта.

settings-alert-notifications-incoming-native = Официальное новое сообщение по электронной почте

settings-alert-help-notifications-incoming-native = Используйте браузер или уведомления операционной системы. браузерное разрешение требуется.

settings-alert-notifications-incoming-tab = Мигание вкладки браузера

settings-alert-help-notifications-incoming-tab = Заголовок вкладки меняется, пока вы не перейдёте на вкладку или не истечёт время показа уведомления. При уменьшении движения индикатор остаётся неподвижным.

settings-alert-notifications-incoming-highlight = Подчеркивать прибывающие сообщения

settings-alert-help-notifications-incoming-highlight = Кратко подчеркивать новопринятые ряды без изменения подбора.

settings-alert-notifications-incoming-foreground = Официальные сообщения, когда фокусируются

settings-alert-help-notifications-incoming-foreground = Также показывает индийские предупреждения во время использования этого окна.

settings-alert-notifications-incoming-include-junk = Позволяет спам-файлы предупреждения

settings-alert-help-notifications-incoming-include-junk = Спам мутируется, если это не включено. правила обширности папки и муты все еще применяются.

settings-alert-notifications-incoming-duration-seconds = Длительность внимания новое письмо

settings-alert-help-notifications-incoming-duration-seconds = За секунду до заметки внимания и последовательности выдвигаются подсказки остановки (2–120).

settings-alert-notifications-incoming-scope = Новый папский обхват

settings-alert-help-notifications-incoming-scope = Выберите только входную коробку, все полученные папки или выбранные папки. Дизайны, отправки и отправку никогда не вызывают новые уведомления по электронной почте.

settings-alert-notifications-events-queued = Сообщение, запланированное или заложенное

settings-alert-help-notifications-events-queued = Выберите уведомления после того, как сообщение успешно отвергнуто или запланировано. Вы все еще можете отменить отвергнутую почту из Outbox, когда уведомления скрыты.

settings-alert-notifications-events-sent = Послание, принятое почтовым сервером

settings-alert-help-notifications-events-sent = Выберите предупреждения после успешного представления. это не доказывает доставки получателя.

settings-alert-notifications-events-failed = Посылает неудачно или неопределенно

settings-alert-help-notifications-events-failed = Выберите уведомления о передаче неисправности и неопределенных результатов; Outbox сохраняет статус.

settings-alert-notifications-events-security = Новые уведомления о безопасности

settings-alert-help-notifications-events-security = Выберите предупреждения для новых записей центров безопасности. записы остаются доступными, когда предупреждения мутируются.

settings-alert-notifications-events-update = Новая версия приложения

settings-alert-help-notifications-events-update = Выберите уведомления, когда появится новая версия приложения.

settings-alert-notifications-toasts-enabled = Показывать всплывающие уведомления

settings-alert-help-notifications-toasts-enabled = Показывать временные уведомления в приложении. Индикаторы выполнения и кнопки отмены остаются доступны.

settings-alert-notifications-toasts-success = Подтверждения

settings-alert-help-notifications-toasts-success = Показывать подтверждения успешных действий.

settings-alert-notifications-toasts-info = Информация

settings-alert-help-notifications-toasts-info = Показывать информационные уведомления.

settings-alert-notifications-toasts-warning = Предупреждения

settings-alert-help-notifications-toasts-warning = Показывать временные предупреждения.

settings-alert-notifications-toasts-error = Ошибки

settings-alert-help-notifications-toasts-error = Показывать временные уведомления об ошибках. Ошибки остаются видны в соответствующих разделах.

settings-alert-notifications-toasts-duration-seconds = Время показа уведомления

settings-alert-help-notifications-toasts-duration-seconds = Длительность показа обычных уведомлений в секундах по умолчанию. У действий с ограничением по времени сохраняются свои сроки.

settings-alert-notifications-toasts-limit = Максимум видимых уведомлений

settings-alert-help-notifications-toasts-limit = Максимальное количество обычных уведомлений, видимых одновременно (1–8).

settings-alert-notifications-toasts-swipe = Сверхзаветный к увольненному

settings-alert-help-notifications-toasts-swipe = Закрывать уведомления горизонтальным движением пальца или стилуса.

settings-alert-offline-request-persistence = Постоянное хранение браузера

settings-alert-help-offline-request-persistence = Когда включен криптовалютный офлайн-пошта, предлагается запрос на постоянство браузера для защиты кеш от автоматического удаления.

settings-alert-notifications-incoming-folders = Выбранные папки предупреждения

settings-alert-help-notifications-incoming-folders = Идентификаторы папки включены, когда используется выборный диапазон папки.

settings-alert-notifications-incoming-muted-folders = Мутированные папки

settings-alert-help-notifications-incoming-muted-folders = Никогда не предупреждайте о сообщениях в этих папках, в том числе, когда правила уведомления совпадают.

settings-alert-channels-title = Новый канал по электронной почте

settings-alert-events-title = Другие события уведомления

settings-alert-toasts-title = Опухолевое внешние проявления и поведение

settings-alert-folder-help = Мутированные папки принимают приоритет. соответствие мутированных правил подавляет все новые почтовые каналы. Посылают, рассылают и трашивают всегда исключены.

settings-alert-scope-received = Все полученные папки

settings-alert-scope-inbox = Вход только

settings-alert-scope-selected = Выбранные папки

settings-alert-mode-none = Никакого предупреждения

settings-alert-mode-toast = Внутри приложения Toast

settings-alert-mode-native = Родительское уведомление

settings-alert-mode-both = Тост и индианская уведомление

settings-alert-folders-title = Послание на папку

settings-storage-offer = Защитите офлайн-пошлинную кешную запись этого устройства от автоматического удаления браузера?

settings-storage-request = Запросить постоянное хранилище

settings-storage-granted = Постоянное хранение, предоставленное для этого сайта.

settings-storage-refused = Браузер не предоставил упорность. скрытый почта может быть удален; вы можете отступить в настройках.

settings-storage-quota = Браузерное хранение: { $used } Используется { $quota } доступны на этом сайте.

settings-storage-quota-help = Браузер контролирует квоту и может предоставить упорство без показания диалога. упорство не резервирует дополнительное пространство на диске. каш-бюджет применяется к этому устройству; связанные почтовые ящики делятся хранилищем сайта.

settings-storage-budget-warning = Конфигурированный бюджет кеш превышает оцененную квоту браузера. браузер может отказаться от дополнительных кешных данных.

settings-alert-new-update = На данный момент доступна новая версия приложения.

settings-alert-new-security = Новое уведомление о безопасности требует вашего внимания.

settings-alert-tab-mail = Новый mail

settings-alert-tab-events = События и тосты

settings-alert-tab-browser = Браузер & хранилище

settings-alert-tab-quiet = Тихие часы и правила

settings-alert-manage-rules = Управление правилами уведомления

settings-alert-back = Вернуться к уведомлениям

settings-alert-rule-intro = Соответствующий текст в имени отправителя, предмета или папки. Соответствующие мутные правила принимают приоритет. Правила сохраняются только после валидации.

settings-alert-rule-empty = Правил уведомлений пока нет. Добавьте правило, чтобы отключить или явно разрешить уведомления о подходящих сообщениях в выбранных папках.

settings-alert-rule-editor = Правила уведомления

settings-alert-rule-name = Название правила (опциональное)

settings-alert-rule-invalid = Введите соответствующий текст (до 256 символов) и имя до 128 символов.

settings-alert-rule-deleted = Правила уведомления удалены.

settings-alert-background-scope = Постельные или мутированные постельные предупреждения оцениваются, пока Mailwoman открыт. Постельные предупреждения системы без контента подаются для этих цепочек, поэтому они не могут прорваться по вашим предпочтениям.

settings-alert-notifications-incoming-only-matching-rules = Только сообщать о соответствии правил

settings-alert-help-notifications-incoming-only-matching-rules = Объясните только почту, соответствующую правилу Notify. Соответствие мёртвым правилам, тихим часам и мёртвым папкам все еще имеет приоритет.

smart-archive-option-strategy-ai-context = ИИ с контекстом сообщения (требует разрешения помощника; всегда пересмотрено)

smart-archive-historyDays = История в дни

smart-archive-historyDays-help = Поиск только этого многодневного источника в каждом допустимом папке. нулевые поиски всех дат. Максимальный: 36,500 дней.

smart-archive-history-per-folder = Максимальная история сообщений по папке

smart-archive-history-per-folder-help = Проверьте в 10–100,000 Последний исторический запис записывается независимо в каждом допустимом папке. В дефолте : 1,000 по папке . Только метаданные зафиксированы; сканирование похваченных или недоступных папках требует пересмотра.

cache-persistLists = Сохраните списки сообщений в этом браузере

cache-persistLists-help = Установлено по умолчанию. Сохранение шифрованных папки и перечень поисковых метаданных между посещениями, в пределах размеров кеш. Организмы сообщений используют свои отдельные настройки хранения. Отключение этого очищает сбереженные списки для текущего счета.

cache-listRetentionSeconds = Задержка списка сообщений (вторая секунда)

cache-listRetentionSeconds-help = Сохраняйте забереженные списки в течение 30 дней по умолчанию. Выберите от часа до трех лет. Списки обновляются, когда они открыты; истекающие сноуборды отключаются.

cache-deltaUpdates = Рефрагментировать списки с помощью изменений

cache-deltaUpdates-help = По умолчанию включен. переиспользование сохранившихся запросов и сообщений изменений статей и переименования переименования. не поддерживаемые или истекающие изменения статей вызовет полный обновление.

smart-archive-rules = Правила архивов спасены

smart-archive-rules-help = Правила проверяются в порядке. все критерии должны соответствовать, игнорируя писемный случай. Правила применяются только к указанному почтовому ящику и источнику хранения. Критерия тела использует полный орган, никогда его предварительный просмотр, и может потребоваться пересмотр.

smart-archive-rules-invalid = Введите почтовую коробку, источник хранения и по крайней мере один валидный критерий соответствия. Правила ски-приводки не могут иметь назначение. В большинстве 100 Уникальные правила допускаются.

smart-archive-rule-enabled = Включена

smart-archive-rule-edit = Изменить правило

smart-archive-rule-up = Подвигайте правила

smart-archive-rule-down = Подвигайте правило вниз

smart-archive-rule-remove = Удаление правила

smart-archive-rule-add = Добавить правило

smart-archive-rule-accountId = Идентификация счета Mailbox

smart-archive-rule-storageAuthority = Власти источника хранения

smart-archive-rule-sender = Точный адрес отправителя

smart-archive-rule-senderDomain = Точный доменный передатчик

smart-archive-rule-subjectContains = Тема содержит

smart-archive-rule-bodyContains = Комплекс сообщений содержит

smart-archive-rule-folderId = ID папки назначения (лише архивов)

smart-archive-rule-action = Действие

smart-archive-rule-archive = Архив для папки

smart-archive-rule-skip = Скачать архивы

smart-archive-rule-save-help = Новые правила введены в первую очередь. редактирование сохраняет текущий приоритет. пустые критерии игнорируются. соответствие использует буквальный текст, без регулярных выражений. почтовая ящик и источник хранения остаются явными при редактировании.

smart-archive-rule-save = Спасти правило в первую очередь

smart-archive-rule-cancel = Отменить редактирование

settings-mailing-lists-title = Помните списки почты

settings-mailing-lists-help = Пересмотреть спасенные команди, предоставляемые отправщиком, перед тем, как предпринять действия; это не живая подписка каталог.

settings-mailing-lists-private = Сохранить в конфиденциальном хранилище этого браузера, когда он доступен; не синхронизировать с другими устройствами.

settings-mailing-lists-session = При этом, в настоящее время, частное хранение браузера недоступно.

settings-mailing-lists-search = Поиск запоминаемых списков

settings-mailing-lists-empty = Не помню списки матчей.

settings-mailing-lists-manage = Управление

settings-mailing-lists-forget = Забыть

settings-mailing-lists-requested = Отказ от подписки; статус доставки неизвестен

settings-mailing-lists-still-receiving = Почтовое сообщение, полученное после аннулирования запроса

settings-mailing-lists-observed = Смотреть в вашем электронном письме; статус подписки неизвестен

settings-mailing-lists-kept = Кэпт Послание

settings-mailing-lists-subscribe = Subscribe (посылает предоставляемый ссылок)

cache-help-browser-storage = Защитите посещенные папки и поиски готовы к открытию. Перечень сообщений шифрована и хранится в этом браузере в течение 30 дней по умолчанию, в пределах ввода и байта. Открытые тела остаются в сессионной памяти, если не включено неограниченное хранение. Презагрузка никогда не отмечает сообщения читать или загружать удаленные изображения.

cache-retention-indefinite-help = Отключите по умолчанию. Сохраните открытые тела сообщения в шифрованном браузере хранения без возрастного ограничения. Сбереженные списки также игнорируют свой временный час хранения, в то время как их отдельный переключатель хранения включен. Отключение этого удаляет сохранившиеся тела и восстанавливает лимит хранения списка. Чистый зашифрованный почта удаляет оба. Приключения не загружаются для офлайн использования.

smart-archive-rule-save-existing = Сохранить правило

settings-compose-writing-background = Фон при написании
settings-compose-writing-background-help = Выберите фон, который отображается при написании черновика.
settings-compose-writing-background-theme = Как в приложении
settings-compose-writing-background-light = Светлый
settings-compose-writing-background-dark = Тёмный

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
settings-compose-auto-pairs = Полная парная пунктуация

settings-compose-auto-pairs-help = Автоматически закрывайте кавычки, скобки, скобки и фигурные скобки по мере ввода.

settings-compose-continue-lists = Продолжить списки по Enter

settings-compose-continue-lists-help = Запустите следующий элемент списка, когда нажмете Enter.

settings-compose-focus-on-typing = Сосредоточьтесь на сообщении во время ввода

settings-compose-focus-on-typing-help = Скрывайте заголовки композитора и элементы управления рабочей областью во время написания. Прокрутите вверх, чтобы вернуть их.

settings-compose-formatting-context-menu = Показывать форматирование при щелчке правой кнопкой мыши

settings-compose-formatting-context-menu-help = Откройте действия редактирования и форматирования текста из контекстного меню композитора.

settings-compose-letter-layout = Использовать макет письма по умолчанию

settings-compose-letter-layout-help = Центрируйте новые форматированные текстовые сообщения в таблице, подходящей для небольших экранов. Обычный текст остается неизменным.

settings-compose-letter-width = Максимальная ширина буквы (пикселей)

settings-compose-letter-width-help = Выберите ширину от 320 до 960 пикселей. По умолчанию — 600.

settings-compose-office-shortcuts = Используйте ярлыки форматирования в стиле Office.

settings-compose-office-shortcuts-help = Используйте сочетания клавиш, такие как Ctrl+B, Ctrl+I и Ctrl+U, в форматированном тексте.

settings-kbd-action-closeAllTabs = Закрыть все вкладки рабочей области

settings-kbd-action-closeOtherTabs = Закрыть другие вкладки рабочей области

settings-kbd-action-closeTab = Закрыть текущую вкладку рабочей области

settings-reply-all-exclude-own = Исключить мои адреса из ответа всем

settings-reply-all-exclude-own-help = Не указывайте этот адрес почтового ящика, его сохраненные идентификаторы отправки и их плюсовые псевдонимы при ответе всем.
settings-mail-feature-showRibbonSidebarCompose = Показывать «Написать» на боковой панели в режиме ленты
settings-mail-feature-showRibbonSidebarCompose-help = Добавляет кнопку на боковую панель, не меняя ленту.
settings-mail-feature-showRibbonSidebarCreateFolder = Показывать «Создать папку» на боковой панели в режиме ленты
settings-mail-feature-showRibbonSidebarCreateFolder-help = Добавляет кнопку на боковую панель, не меняя ленту.
settings-mail-feature-showRibbonSidebarSettings = Показывать «Настройки» на боковой панели в режиме ленты
settings-mail-feature-showRibbonSidebarSettings-help = Добавляет кнопку на боковую панель, не меняя ленту.
settings-mail-feature-showRibbonSidebarLogout = Показывать «Выйти» на боковой панели в режиме ленты
settings-mail-feature-showRibbonSidebarLogout-help = Добавляет кнопку на боковую панель, не меняя ленту.

settings-shortcuts-record = Записать сочетание клавиш
settings-shortcuts-listening = Нажмите сочетание клавиш. Esc отменяет запись.
settings-shortcuts-preset = Использовать предустановку
settings-shortcuts-disabled = Отключить сочетание клавиш
settings-shortcuts-unassigned = Не назначено
settings-shortcuts-conflict-with = Также используется для действий { $actions }.
settings-recipient-autocomplete = Автодополнение получателей
settings-recipient-autocomplete-help = Показывать подсказки при вводе в полях «Кому», «Копия» и «Скрытая копия».
settings-suggest-sent-recipients = Учитывать недавних получателей
settings-suggest-sent-recipients-help = Использовать адреса из отправленных писем. При отключении недавние подсказки удаляются, а сохранённые контакты остаются доступными.
