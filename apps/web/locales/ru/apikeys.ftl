# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Ключи API
apikeys-heading = Ключи API
apikeys-intro = Создавайте ключи с ограниченной областью действия для скриптов и интеграций. Каждый ключ хранится в виде хеша, показывается один раз и может быть отозван отдельно. Выдавайте минимальную область действия, которой достаточно.

apikeys-label = Метка
apikeys-label-aria = Метка ключа
apikeys-label-placeholder = например, скрипт резервного копирования

apikeys-create = Создать ключ
apikeys-saved = Секрет сохранён

apikeys-reveal-warning = Скопируйте этот секрет сейчас — он показывается один раз, и получить его повторно невозможно.
apikeys-copy = Копировать
apikeys-copy-aria = Скопировать секрет в буфер обмена
apikeys-copied = Скопировано в буфер обмена

apikeys-error-need-label = задайте ключу метку, чтобы потом его узнать
apikeys-error-create = не удалось создать ключ
apikeys-error-revoke = не удалось отозвать ключ

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Существующие ключи
apikeys-existing = Существующие ключи
apikeys-none = Ключей пока нет.
apikeys-created = создан { $date }
apikeys-last-used = последнее использование { $date }
apikeys-never-used = не использовался
apikeys-revoked-at = отозван { $date }
apikeys-revoke = Отозвать
apikeys-status-active = Активен
apikeys-status-revoked = Отозван

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Область действия
apikeys-capabilities = Возможности
apikeys-cap-read = Чтение
apikeys-cap-send = Отправка
apikeys-cap-delete = Удаление
apikeys-surface = Раздел
apikeys-surface-mail-label = Почта
apikeys-surface-pim-label = PIM (календарь / задачи / заметки / контакты)
apikeys-accounts = Учётные записи
apikeys-all-accounts = Все учётные записи
apikeys-folders = Папки
apikeys-all-folders = Все папки
apikeys-folder-ids = Идентификаторы папок (через запятую)
apikeys-folder-subset-aria = Подмножество папок
apikeys-constraints = Ограничения
apikeys-expiry = Срок действия (в днях)
apikeys-expiry-recommended = Выберите короткий срок действия, чтобы сократить время, в течение которого можно использовать украденный ключ.
apikeys-expiry-policy = Администратор требует указать срок действия. Максимальное количество дней — { $days }.
apikeys-expiry-never = Бессрочно (не рекомендуется)
apikeys-expiry-invalid = Введите положительное целое число дней.
apikeys-expiry-too-long = Введите целое число дней от 1 до { $days }.
apikeys-rate-limit = Ограничение частоты (запросов/мин, пусто = без ограничений)
apikeys-rate-limit-aria = Ограничение частоты
apikeys-ip-allowlist = Разрешённые IP (CIDR/IP через запятую; пусто = любые)
apikeys-ip-allowlist-aria = Разрешённые IP
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = чтение
apikeys-verb-send = отправка
apikeys-verb-delete = удаление
apikeys-summary-mail = почта
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = нет действий
apikeys-summary-nothing = ничего
apikeys-summary-none = нет
apikeys-summary-verbs-on = { $verbs }: { $surfaces }
apikeys-summary-all-accounts = все учётные записи
apikeys-summary-accounts = учётные записи: { $ids }
apikeys-summary-all-folders = все папки
apikeys-summary-folders = папки: { $ids }
apikeys-summary-expires = истекает { $date }
apikeys-summary-rate = { $n } запр./мин
apikeys-summary-ips = IP: { $ips }
apikeys-summary-mcp-tools = Инструменты MCP: { $tools }
apikeys-summary-unattended = Отправка БЕЗ ПОДТВЕРЖДЕНИЯ

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Ключи MCP
apikeys-mcp-heading = Ключи MCP
apikeys-mcp-intro = Предоставьте ИИ-агенту (по протоколу Model Context Protocol) ровно те инструменты, которые вы выберете. Тексты писем, возвращаемые агенту, помечаются как недоверенные входные данные. Каждый инструмент выдаётся отдельно.
apikeys-mcp-label-aria = Метка ключа MCP
apikeys-mcp-label-placeholder = например, агент-ассистент
apikeys-mcp-create = Создать ключ MCP
apikeys-mcp-reveal-warning = Скопируйте этот секрет сейчас — он показывается один раз.
apikeys-mcp-error-need-label = задайте ключу MCP метку
apikeys-mcp-error-need-tool = выдайте хотя бы один инструмент
apikeys-mcp-error-create = не удалось создать ключ MCP

apikeys-tools = Инструменты
apikeys-tools-group = Инструменты MCP
apikeys-outbox-suffix = (через «Исходящие»)

apikeys-unattended-aria = Отправка без подтверждения
apikeys-unattended-allow = Разрешить отправку без подтверждения (в обход «Исходящих» — требуется подпись администратора)
apikeys-unattended-pending = Отправка без подтверждения остаётся неактивной, пока администратор не подпишет этот ключ.
apikeys-unattended-disclosure = По умолчанию разрешённая отправка попадает в ваши «Исходящие» и ждёт, пока вы подтвердите её в приложении, — автоматизация не может отправлять самостоятельно. Отправка без подтверждения УБИРАЕТ этот шаг с участием человека, и этот ключ сможет отправлять почту без подтверждения. Дополнительно требуется, чтобы администратор подписал ключ. Выдавайте её только той автоматизации, которой вы полностью доверяете: скомпрометированный ключ с отправкой без подтверждения может отправлять почту от вашего имени без каких-либо запросов.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Поиск почты
apikeys-tool-mail-search-desc = Поиск сообщений. Результаты помечаются как недоверенные входные данные.
apikeys-tool-mail-read-label = Чтение почты
apikeys-tool-mail-read-desc = Чтение текста сообщения. Тексты помечаются как недоверенные входные данные.
apikeys-tool-folders-list-label = Список папок
apikeys-tool-folders-list-desc = Получение списка папок почтового ящика.
apikeys-tool-drafts-create-label = Создание черновиков
apikeys-tool-drafts-create-desc = Создание черновика сообщения (никогда не отправляется автоматически).
apikeys-tool-mail-send-label = Отправка почты
apikeys-tool-mail-send-desc = Помещение сообщения в «Исходящие» для подтверждения в приложении.
apikeys-tool-calendar-read-label = Чтение календаря
apikeys-tool-calendar-read-desc = Чтение событий календаря.
apikeys-tool-calendar-propose-label = Предложение событий
apikeys-tool-calendar-propose-desc = Предложение (без сохранения) событий календаря.
apikeys-tool-tasks-read-label = Чтение задач
apikeys-tool-tasks-read-desc = Чтение задач.
apikeys-tool-tasks-write-label = Запись задач
apikeys-tool-tasks-write-desc = Создание или изменение задач.
apikeys-tool-contacts-read-label = Чтение контактов
apikeys-tool-contacts-read-desc = Чтение контактов.
apikeys-surface-scripts-label = Управление скриптами Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API и ключи MCP

apikeys-access-intro = Управляйте учетными данными для сценариев, интеграций и клиентов MCP.

apikeys-api-tools = API разрешения инструмента

apikeys-api-tools-help = Найдите предоставленные инструменты с помощью GET /api/v1/tools и вызовите их с помощью POST /api/v1/tools/, за которым следует имя инструмента. Для предоставления инструментов требуется доступ ко всем папкам.

apikeys-clear-filters = Очистить фильтры

apikeys-column-expires = Срок действия истекает

apikeys-column-identity = Ключ

apikeys-column-last-used = Последнее использование

apikeys-column-permissions = Разрешения

apikeys-column-status = Статус

apikeys-date-unknown = Неизвестно

apikeys-empty-help = Создайте ключ API для сценария или интеграции или ключ MCP для клиента, который использует инструменты.

apikeys-filter-all = Все ключи

apikeys-filter-all-statuses = Все статусы

apikeys-filter-api = API клавиши

apikeys-filter-mcp = Ключи MCP

apikeys-filter-status = Ключевой статус

apikeys-filter-type = Тип ключа

apikeys-list-error = Не удалось загрузить ключи.

apikeys-no-expiry = Нет срока действия

apikeys-no-matches = Нет ключей, соответствующих вашим фильтрам.

apikeys-release-disclosure = Для выпуска исходящих требуется автоматическая отправка и одобрение администратора. Он может передавать почту, ожидающую проверки.

apikeys-results = Показаны клавиши { $shown } из { $total } · { $active } активен

apikeys-revoke-detail = Этот ключ немедленно перестанет работать. Любому клиенту, использующему его, потребуется запасной ключ.

apikeys-revoke-key = Отозвать: { $name }

apikeys-revoke-success = Ключ отозван.

apikeys-revoke-title = Отозвать { $name }?

apikeys-search = Ключи поиска

apikeys-status-expired = Срок действия истек

apikeys-status-inactive = Неактивный

apikeys-tool-attachments-download-desc = Прочитайте вложение размером до 512 КиБ в соответствии с политикой вложений почтового ящика.

apikeys-tool-attachments-download-label = Скачать вложение

apikeys-tool-attachments-forward-desc = Отправьте одно вложение, одобренное правилами, на проверку в папку «Исходящие».

apikeys-tool-attachments-forward-label = Поставить в очередь вложение вперед

apikeys-tool-attachments-list-desc = Перечислите имена вложений, типы MIME и размеры сообщения.

apikeys-tool-attachments-list-label = Список вложений

apikeys-tool-calendar-list-desc = Перечислите календари учетной записи.

apikeys-tool-calendar-list-label = Список календарей

apikeys-tool-contacts-books-desc = Перечислите адресные книги учетной записи.

apikeys-tool-contacts-books-label = Список адресных книг

apikeys-tool-contacts-delete-desc = Удалить один контакт по ID.

apikeys-tool-contacts-delete-label = Удалить контакт

apikeys-tool-contacts-export-desc = Экспортируйте именованные контакты в формате vCard или CSV.

apikeys-tool-contacts-export-label = Экспортировать выбранные контакты

apikeys-tool-contacts-write-desc = Создайте или обновите один контакт. Укажите идентификатор контакта для обновления.

apikeys-tool-contacts-write-label = Сохранить контакт

apikeys-tool-count = { $count ->
        [one] { $count } инструмент
        [few] { $count } инструмента
        [many] { $count } инструментов
       *[other] { $count } инструмента
    }

apikeys-tool-drafts-discard-desc = Переместите неотправленный черновик в корзину.

apikeys-tool-drafts-discard-label = Отменить черновик

apikeys-tool-drafts-list-desc = Перечислите сообщения в папке «Черновики».

apikeys-tool-drafts-list-label = Получение списка черновиков

apikeys-tool-drafts-queue-desc = Отправьте черновик на проверку в папку «Исходящие».

apikeys-tool-drafts-queue-label = Поставить в очередь существующий черновик

apikeys-tool-events-delete-desc = Удалите событие календаря или повторяющуюся серию.

apikeys-tool-events-delete-label = Удалить мероприятие

apikeys-tool-events-write-desc = Сохраните мероприятие календаря без отправки приглашений.

apikeys-tool-events-write-label = Создать или изменить мероприятие

apikeys-tool-folders-create-desc = Создайте папку пользователя. Укажите родительский идентификатор, чтобы вложить его.

apikeys-tool-folders-create-label = Создать папку

apikeys-tool-folders-delete-desc = Удалите папку пользователя и, при необходимости, удалите ее сообщения.

apikeys-tool-folders-delete-label = Удалить папку пользователя

apikeys-tool-folders-rename-desc = Переименуйте одну пользовательскую папку.

apikeys-tool-folders-rename-label = Переименовать папку

apikeys-tool-group-attachments = Вложения

apikeys-tool-group-calendar = Календарь

apikeys-tool-group-contacts = Контакты

apikeys-tool-group-drafts = Черновики

apikeys-tool-group-events = События

apikeys-tool-group-folders = Пользовательские папки

apikeys-tool-group-keys = Ключи

apikeys-tool-group-messages = Сообщения

apikeys-tool-group-notes = Примечания

apikeys-tool-group-notifications = Уведомления

apikeys-tool-group-outbox = Исходящие

apikeys-tool-group-sent = Отправлено

apikeys-tool-group-settings = Настройки почтового ящика

apikeys-tool-group-spam = Спам

apikeys-tool-group-tasks = Задачи

apikeys-tool-group-templates = Шаблоны

apikeys-tool-group-trash = мусор

apikeys-tool-keys-list-desc = Перечислите метки ключей учетной записи API и MCP, общедоступные префиксы и метаданные статуса.

apikeys-tool-keys-list-label = Перечислить ключевые метаданные

apikeys-tool-keys-public-list-desc = Перечислите отпечатки пальцев и идентификационные метаданные криптографических ключей учетной записи.

apikeys-tool-keys-public-list-label = Получение списка идентификаторов с открытым ключом

apikeys-tool-mail-archive-desc = Переместить одно сообщение в архив.

apikeys-tool-mail-archive-label = Архивное сообщение

apikeys-tool-mail-delete-desc = Удалить сообщение по ID и удалить его из всех папок.

apikeys-tool-mail-delete-label = Удалить электронную почту навсегда

apikeys-tool-mail-flag-desc = Установите флажок на одно сообщение.

apikeys-tool-mail-flag-label = Пометить или снять пометку

apikeys-tool-mail-forward-desc = Переслать текст сообщения на проверку в папку «Исходящие». Исходные вложения опущены.

apikeys-tool-mail-forward-label = Поставить сообщение в очередь

apikeys-tool-mail-mark-read-desc = Установите состояние чтения одного сообщения.

apikeys-tool-mail-mark-read-label = Отметить как прочитанное или непрочитанное

apikeys-tool-mail-move-desc = Переместить одно сообщение в почтовый ящик по идентификатору папки.

apikeys-tool-mail-move-label = Переместить сообщение

apikeys-tool-mail-smart-archive-desc = Переместите одно сообщение в проверенное место назначения Smart Archive.

apikeys-tool-mail-smart-archive-label = Применить умный архив

apikeys-tool-mail-smart-archive-preview-desc = Предложите пункты назначения из недавней истории подачи заявок.

apikeys-tool-mail-smart-archive-preview-label = Предварительный просмотр смарт-архива

apikeys-tool-mailbox-settings-list-desc = Прочтите поддерживаемые настройки почтового ящика, их типы значений и сведения о том, можно ли их изменить.

apikeys-tool-mailbox-settings-list-label = Чтение настроек почтового ящика

apikeys-tool-mailbox-settings-write-desc = Обновите поддерживаемые настройки, такие как предварительный просмотр сообщений, стиль цитат или поведение Smart Archive.

apikeys-tool-mailbox-settings-write-label = Изменить настройки почтового ящика

apikeys-tool-notes-list-desc = Прочтите примечания к аккаунту.

apikeys-tool-notes-list-label = Список заметок

apikeys-tool-notes-write-desc = Создайте или обновите одну заметку. Укажите идентификатор заметки для обновления.

apikeys-tool-notes-write-label = Сохранить заметку

apikeys-tool-notifications-list-desc = Читайте уведомления из центра уведомлений учетной записи.

apikeys-tool-notifications-list-label = Список уведомлений

apikeys-tool-notifications-mark-read-desc = Установите состояние чтения одного уведомления.

apikeys-tool-notifications-mark-read-label = Отметить уведомление как прочитанное

apikeys-tool-outbox-cancel-desc = Отменить ожидающую отправку в папку «Исходящие».

apikeys-tool-outbox-cancel-label = Отменить ожидающую отправку

apikeys-tool-outbox-list-desc = Список ожидающих отправлений в папку «Исходящие», включая задержанную почту.

apikeys-tool-outbox-list-label = Список ожидающих отправки

apikeys-tool-outbox-release-desc = Отпустите элемент, отправленный на проверку, и попытайтесь доставить его.

apikeys-tool-outbox-release-label = Освободить задержанную почту

apikeys-tool-sensitive = Чувствительный

apikeys-tool-sent-list-desc = Список сообщений в папке «Отправленные».

apikeys-tool-sent-list-label = Список отправленных сообщений

apikeys-tool-spam-list-desc = Перечислите сообщения в папке «Спам».

apikeys-tool-spam-list-label = Список спама

apikeys-tool-spam-mark-desc = Отметьте одно сообщение как спам и переместите его в папку «Спам».

apikeys-tool-spam-mark-label = Отметить как спам

apikeys-tool-spam-not-spam-desc = Снимите пометку о спаме, отметьте одно сообщение как не спам и переместите его в папку «Входящие».

apikeys-tool-spam-not-spam-label = Отметить как не спам

apikeys-tool-templates-delete-desc = Удалить шаблон личного ответа по ID.

apikeys-tool-templates-delete-label = Удалить личный шаблон

apikeys-tool-templates-list-desc = Прочтите шаблоны ответов, доступные для этой учетной записи.

apikeys-tool-templates-list-label = Шаблоны списков

apikeys-tool-templates-personal-list-desc = Прочтите свои шаблоны личных ответов.

apikeys-tool-templates-personal-list-label = Читать персональные шаблоны

apikeys-tool-templates-replace-personal-desc = Сохраните полную личную коллекцию шаблонов. Пустая коллекция очищает ее.

apikeys-tool-templates-replace-personal-label = Заменить личные шаблоны

apikeys-tool-templates-write-desc = Сохраните заголовок и тело для одного шаблона личного ответа.

apikeys-tool-templates-write-label = Создать или изменить личный шаблон

apikeys-tool-trash-empty-desc = Безвозвратно удаляйте до 100 проверенных нежелательных сообщений за один звонок.

apikeys-tool-trash-empty-label = Пустой мусор

apikeys-tool-trash-list-desc = Перечислите сообщения в папке «Корзина».

apikeys-tool-trash-list-label = Список удаленных сообщений

apikeys-tool-trash-move-desc = Переместите одно сообщение в корзину.

apikeys-tool-trash-move-label = Отправить в корзину

apikeys-tool-trash-restore-desc = Переместите одно удаленное сообщение в папку «Входящие».

apikeys-tool-trash-restore-label = Восстановить из корзины

apikeys-tool-warning-archive = Перемещает сообщение из текущих папок. Подтвердите пункт назначения.

apikeys-tool-warning-calendar = Изменяет детали календаря. Сначала подтвердите мероприятие и участников.

apikeys-tool-warning-delete-folder = Безвозвратно удаляет папку и может удалять содержащиеся в ней сообщения. Подтвердите папку и укажите, следует ли удалять ее содержимое.

apikeys-tool-warning-delete-mail = Безвозвратно удаляет сообщения. Подтвердите точные сообщения, прежде чем разрешить клиенту удалить их.

apikeys-tool-warning-delete-record = Удаляет запись учетной записи. Сначала подтвердите точный товар.

apikeys-tool-warning-export = Делится контактными данными с этим клиентом. Подтвердите, какие контакты экспортировать.

apikeys-tool-warning-release = Можно отправить задержанное электронное письмо от вашего имени без дальнейшего рассмотрения. Требуется одобрение администратора.

apikeys-tool-warning-settings = Изменяет поведение почтового ящика. Подтвердите предпочтение и его новое значение.

apikeys-tool-warning-share = Ставит в очередь потенциально частный контент. Подтвердите получателей и то, что они получат.

apikeys-tool-warning-template-edit = Можно перезаписать личный шаблон. Сначала подтвердите идентификатор шаблона и содержимое.

apikeys-tool-warning-templates = Заменяет все ваши личные шаблоны. Подтвердите новую коллекцию перед сохранением.

apikeys-tools-no-matches = Нет инструментов, соответствующих вашему запросу.

apikeys-tools-search = Найдите инструмент

apikeys-type-api = API

apikeys-type-mcp = МКП

apikeys-unattended-approved = Автоматическая отправка одобрена
