# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Ключі API
apikeys-heading = Ключі API
apikeys-intro = Створюйте ключі з обмеженими правами для скриптів та інтеграцій. Кожен ключ зберігається у вигляді хешу, показується один раз і може бути окремо відкликаний. Надавайте найменші права, яких достатньо.

apikeys-label = Мітка
apikeys-label-aria = Мітка ключа
apikeys-label-placeholder = напр., скрипт резервного копіювання

apikeys-create = Створити ключ
apikeys-saved = Я його зберіг(-ла)

apikeys-reveal-warning = Скопіюйте цей секрет зараз — він показується один раз, і отримати його знову буде неможливо.
apikeys-copy = Копіювати
apikeys-copy-aria = Копіювати секрет у буфер обміну
apikeys-copied = Скопійовано в буфер обміну

apikeys-error-need-label = дайте ключу мітку, щоб пізніше його впізнати
apikeys-error-create = не вдалося створити ключ
apikeys-error-revoke = не вдалося відкликати ключ

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Наявні ключі
apikeys-existing = Наявні ключі
apikeys-none = Ключів ще немає.
apikeys-created = створено { $date }
apikeys-last-used = востаннє використано { $date }
apikeys-never-used = ніколи не використовувався
apikeys-revoked-at = відкликано { $date }
apikeys-revoke = Відкликати
apikeys-status-active = Активний
apikeys-status-revoked = Відкликаний

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Права доступу
apikeys-capabilities = Можливості
apikeys-cap-read = Читання
apikeys-cap-send = Надсилання
apikeys-cap-delete = Видалення
apikeys-surface = Область
apikeys-surface-mail-label = Пошта
apikeys-surface-pim-label = PIM (календар / завдання / нотатки / контакти)
apikeys-accounts = Облікові записи
apikeys-all-accounts = Усі облікові записи
apikeys-folders = Теки
apikeys-all-folders = Усі теки
apikeys-folder-ids = Ідентифікатори тек (через кому)
apikeys-folder-subset-aria = Вибрані теки
apikeys-constraints = Обмеження
apikeys-expiry = Термін дії (у днях)
apikeys-expiry-recommended = Виберіть короткий термін дії, щоб обмежити час, протягом якого можна скористатися викраденим ключем.
apikeys-expiry-policy = Адміністратор вимагає вказати термін дії. Максимальна кількість днів — { $days }.
apikeys-expiry-never = Безстроково (не рекомендовано)
apikeys-expiry-invalid = Введіть додатне ціле число днів.
apikeys-expiry-too-long = Введіть ціле число днів від 1 до { $days }.
apikeys-rate-limit = Обмеження частоти (запитів/хв, порожньо = без обмежень)
apikeys-rate-limit-aria = Обмеження частоти
apikeys-ip-allowlist = Список дозволених IP (CIDR/IP через кому; порожньо = будь-які)
apikeys-ip-allowlist-aria = Список дозволених IP
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = читання
apikeys-verb-send = надсилання
apikeys-verb-delete = видалення
apikeys-summary-mail = пошта
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = без дій
apikeys-summary-nothing = нічого
apikeys-summary-none = немає
apikeys-summary-verbs-on = { $verbs }: { $surfaces }
apikeys-summary-all-accounts = усі облікові записи
apikeys-summary-accounts = облікові записи: { $ids }
apikeys-summary-all-folders = усі теки
apikeys-summary-folders = теки: { $ids }
apikeys-summary-expires = діє до { $date }
apikeys-summary-rate = { $n } запит./хв
apikeys-summary-ips = IP: { $ips }
apikeys-summary-mcp-tools = Інструменти MCP: { $tools }
apikeys-summary-unattended = АВТОМАТИЧНЕ надсилання

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Ключі MCP
apikeys-mcp-heading = Ключі MCP
apikeys-mcp-intro = Надайте ШІ-агенту (через Model Context Protocol) саме ті інструменти, які ви виберете. Тексти листів, що повертаються агенту, позначаються як недовірені вхідні дані. Кожен інструмент надається окремо.
apikeys-mcp-label-aria = Мітка ключа MCP
apikeys-mcp-label-placeholder = напр., агент-помічник
apikeys-mcp-create = Створити ключ MCP
apikeys-mcp-reveal-warning = Скопіюйте цей секрет зараз — він показується один раз.
apikeys-mcp-error-need-label = дайте ключу MCP мітку
apikeys-mcp-error-need-tool = надайте принаймні один інструмент
apikeys-mcp-error-create = не вдалося створити ключ MCP

apikeys-tools = Інструменти
apikeys-tools-group = Інструменти MCP
apikeys-outbox-suffix = (через «Вихідні»)

apikeys-unattended-aria = Автоматичне надсилання
apikeys-unattended-allow = Дозволити автоматичне надсилання (в обхід «Вихідних» — потрібне підтвердження адміністратора)
apikeys-unattended-pending = Автоматичне надсилання залишається неактивним, доки адміністратор не підтвердить цей ключ.
apikeys-unattended-disclosure = Типово надане право надсилання поміщає лист до теки «Вихідні», де він чекає, поки ви підтвердите його в застосунку, — автоматизація не може надсилати самостійно. Автоматичне надсилання ПРИБИРАЄ цей крок підтвердження людиною, тож цей ключ може надсилати пошту без підтвердження. Крім того, для нього потрібне підтвердження ключа адміністратором. Надавайте його лише автоматизації, якій ви повністю довіряєте; скомпрометований ключ з автоматичним надсиланням може надсилати пошту від вашого імені без жодного запиту.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Пошук пошти
apikeys-tool-mail-search-desc = Пошук повідомлень. Результати позначаються як недовірені вхідні дані.
apikeys-tool-mail-read-label = Читання пошти
apikeys-tool-mail-read-desc = Читання тексту повідомлення. Тексти позначаються як недовірені вхідні дані.
apikeys-tool-folders-list-label = Список тек
apikeys-tool-folders-list-desc = Перелік тек поштової скриньки.
apikeys-tool-drafts-create-label = Створення чернеток
apikeys-tool-drafts-create-desc = Створення чернетки повідомлення (ніколи не надсилається автоматично).
apikeys-tool-mail-send-label = Надсилання пошти
apikeys-tool-mail-send-desc = Поміщення повідомлення до «Вихідних» для підтвердження в застосунку.
apikeys-tool-calendar-read-label = Читання календаря
apikeys-tool-calendar-read-desc = Читання подій календаря.
apikeys-tool-calendar-propose-label = Пропонування подій
apikeys-tool-calendar-propose-desc = Пропонування (без збереження) подій календаря.
apikeys-tool-tasks-read-label = Читання завдань
apikeys-tool-tasks-read-desc = Читання завдань.
apikeys-tool-tasks-write-label = Запис завдань
apikeys-tool-tasks-write-desc = Створення або оновлення завдань.
apikeys-tool-contacts-read-label = Читання контактів
apikeys-tool-contacts-read-desc = Читання контактів.
apikeys-surface-scripts-label = Керування сценаріями Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API та ключі MCP

apikeys-access-intro = Керуйте обліковими даними для сценаріїв, інтеграцій і клієнтів MCP.

apikeys-api-tools = Дозволи інструменту API

apikeys-api-tools-help = Відкрийте для себе надані інструменти за допомогою GET /api/v1/tools і викликайте їх за допомогою POST /api/v1/tools/ з назвою інструменту. Надання інструменту вимагає доступу до всіх папок.

apikeys-clear-filters = Очистити фільтри

apikeys-column-expires = Термін дії закінчується

apikeys-column-identity = ключ

apikeys-column-last-used = Останнє використання

apikeys-column-permissions = Дозволи

apikeys-column-status = Статус

apikeys-date-unknown = Невідомий

apikeys-empty-help = Створіть ключ API для сценарію чи інтеграції або ключ MCP для клієнта, який використовує інструменти.

apikeys-filter-all = Всі ключі

apikeys-filter-all-statuses = Всі статуси

apikeys-filter-api = Ключі API

apikeys-filter-mcp = Ключі MCP

apikeys-filter-status = Статус ключа

apikeys-filter-type = Тип ключа

apikeys-list-error = Не вдалося завантажити ваші ключі.

apikeys-no-expiry = Без терміну дії

apikeys-no-matches = Жоден ключ не відповідає вашим фільтрам.

apikeys-release-disclosure = Для випуску вихідних потрібне автоматичне надсилання та схвалення адміністратора. Він може передавати пошту, яка очікує на перевірку.

apikeys-results = Показано { $shown } з { $total } ключів · { $active } активний

apikeys-revoke-detail = Цей ключ негайно перестане працювати. Будь-якому клієнту, який використовує його, знадобиться замінити ключ.

apikeys-revoke-key = Відкликати: { $name }

apikeys-revoke-success = Ключ анульовано.

apikeys-revoke-title = Відкликати { $name }?

apikeys-search = Ключі пошуку

apikeys-status-expired = Термін дії минув

apikeys-status-inactive = Неактивний

apikeys-tool-attachments-download-desc = Читайте вкладення розміром до 512 Кбайт згідно з політикою вкладень до поштової скриньки.

apikeys-tool-attachments-download-label = Завантажити вкладення

apikeys-tool-attachments-forward-desc = Перешліть один затверджений політикою вкладений файл для перегляду в папці «Вихідні».

apikeys-tool-attachments-forward-label = Переслати вкладення в чергу

apikeys-tool-attachments-list-desc = Перелічіть назви вкладень, типи MIME та розміри для повідомлення.

apikeys-tool-attachments-list-label = Список вкладень

apikeys-tool-calendar-list-desc = Список календарів облікового запису.

apikeys-tool-calendar-list-label = Список календарів

apikeys-tool-contacts-books-desc = Перелічіть адресні книги облікового запису.

apikeys-tool-contacts-books-label = Список адресних книг

apikeys-tool-contacts-delete-desc = Видалити один контакт за ID.

apikeys-tool-contacts-delete-label = Видалити контакт

apikeys-tool-contacts-export-desc = Експортуйте іменовані контакти як vCard або CSV.

apikeys-tool-contacts-export-label = Експорт вибраних контактів

apikeys-tool-contacts-write-desc = Створіть або оновіть один контакт. Укажіть ідентифікатор контакту для оновлення.

apikeys-tool-contacts-write-label = Зберегти контакт

apikeys-tool-count = { $count ->
        [one] { $count } засіб
        [few] { $count } інструменти
        [many] { $count } інструментів
       *[other] { $count } інструменти
    }

apikeys-tool-drafts-discard-desc = Перемістити ненадіслану чернетку в кошик.

apikeys-tool-drafts-discard-label = Відкинути чернетку

apikeys-tool-drafts-list-desc = Список повідомлень у папці Чернетки.

apikeys-tool-drafts-list-label = Список чернеток

apikeys-tool-drafts-queue-desc = Надішліть чернетку в папку «Вихідні» для перегляду.

apikeys-tool-drafts-queue-label = Поставити в чергу наявну чернетку

apikeys-tool-events-delete-desc = Видаліть подію календаря або повторювану серію.

apikeys-tool-events-delete-label = Видалити подію

apikeys-tool-events-write-desc = Збережіть подію в календарі без надсилання запрошень.

apikeys-tool-events-write-label = Створення або редагування події

apikeys-tool-folders-create-desc = Створіть папку користувача. Надайте батьківський ідентифікатор для його вкладення.

apikeys-tool-folders-create-label = Створити папку

apikeys-tool-folders-delete-desc = Видаліть папку користувача та, за бажанням, видаліть її повідомлення.

apikeys-tool-folders-delete-label = Видалити папку користувача

apikeys-tool-folders-rename-desc = Перейменуйте одну папку користувача.

apikeys-tool-folders-rename-label = Перейменувати папку

apikeys-tool-group-attachments = Додатки

apikeys-tool-group-calendar = Календар

apikeys-tool-group-contacts = Контакти

apikeys-tool-group-drafts = Чернетки

apikeys-tool-group-events = Події

apikeys-tool-group-folders = Папки користувача

apikeys-tool-group-keys = Ключі

apikeys-tool-group-messages = Повідомлення

apikeys-tool-group-notes = Примітки

apikeys-tool-group-notifications = Сповіщення

apikeys-tool-group-outbox = Вихідні

apikeys-tool-group-sent = Надіслано

apikeys-tool-group-settings = Налаштування поштової скриньки

apikeys-tool-group-spam = Спам

apikeys-tool-group-tasks = завдання

apikeys-tool-group-templates = Шаблони

apikeys-tool-group-trash = сміття

apikeys-tool-keys-list-desc = Перелічіть облікові записи API та мітки ключів MCP, публічні префікси та метадані статусу.

apikeys-tool-keys-list-label = Список ключових метаданих

apikeys-tool-keys-public-list-desc = Перелічіть відбитки пальців і ідентифікаційні метадані криптографічних ключів облікового запису.

apikeys-tool-keys-public-list-label = Список відкритих ключів

apikeys-tool-mail-archive-desc = Перемістити одне повідомлення в архів.

apikeys-tool-mail-archive-label = Архів повідомлення

apikeys-tool-mail-delete-desc = Видалити повідомлення за ідентифікатором і видалити його з усіх папок.

apikeys-tool-mail-delete-label = Видалити електронну пошту назавжди

apikeys-tool-mail-flag-desc = Встановити прапор на одне повідомлення.

apikeys-tool-mail-flag-label = Позначити або зняти прапор

apikeys-tool-mail-forward-desc = Переслати текст повідомлення для перегляду в папці «Вихідні». Оригінальні вкладення опущено.

apikeys-tool-mail-forward-label = Пересилання повідомлення в чергу

apikeys-tool-mail-mark-read-desc = Встановити стан прочитання одного повідомлення.

apikeys-tool-mail-mark-read-label = Позначити як прочитане або непрочитане

apikeys-tool-mail-move-desc = Перемістити одне повідомлення до поштової скриньки за ідентифікатором папки.

apikeys-tool-mail-move-label = Перемістити повідомлення

apikeys-tool-mail-smart-archive-desc = Перемістіть одне повідомлення до перевіреного призначення Smart Archive.

apikeys-tool-mail-smart-archive-label = Застосувати Smart Archive

apikeys-tool-mail-smart-archive-preview-desc = Запропонуйте пункти призначення з нещодавньої історії подання.

apikeys-tool-mail-smart-archive-preview-label = Попередній перегляд Smart Archive

apikeys-tool-mailbox-settings-list-desc = Прочитайте підтримувані параметри поштової скриньки, типи їх значень і чи можна їх змінити.

apikeys-tool-mailbox-settings-list-label = Прочитати налаштування поштової скриньки

apikeys-tool-mailbox-settings-write-desc = Оновіть підтримувані налаштування, як-от попередній перегляд повідомлень, стиль цитат або поведінку Smart Archive.

apikeys-tool-mailbox-settings-write-label = Змінити налаштування поштової скриньки

apikeys-tool-notes-list-desc = Прочитайте примітки до облікового запису.

apikeys-tool-notes-list-label = Список приміток

apikeys-tool-notes-write-desc = Створіть або оновіть одну нотатку. Укажіть ідентифікатор нотатки для оновлення.

apikeys-tool-notes-write-label = Зберегти нотатку

apikeys-tool-notifications-list-desc = Читати сповіщення з центру сповіщень облікового запису.

apikeys-tool-notifications-list-label = Список сповіщень

apikeys-tool-notifications-mark-read-desc = Установіть стан читання одного сповіщення.

apikeys-tool-notifications-mark-read-label = Позначити сповіщення як прочитане

apikeys-tool-outbox-cancel-desc = Скасувати надсилання вихідних, що очікує на розгляд.

apikeys-tool-outbox-cancel-label = Скасувати незавершене надсилання

apikeys-tool-outbox-list-desc = Список повідомлень, що очікують на розгляд, включно з утриманою поштою.

apikeys-tool-outbox-list-label = Список подання, що очікує на розгляд

apikeys-tool-outbox-release-desc = Відпустіть елемент, призначений для перегляду, і спробуйте доставити.

apikeys-tool-outbox-release-label = Звільнити затриману пошту

apikeys-tool-sensitive = Чутливий

apikeys-tool-sent-list-desc = Список повідомлень у папці «Надіслані».

apikeys-tool-sent-list-label = Список надісланих повідомлень

apikeys-tool-spam-list-desc = Список повідомлень у папці «Сміття».

apikeys-tool-spam-list-label = Список спаму

apikeys-tool-spam-mark-desc = Позначте одне повідомлення як спам і перемістіть його до небажаної пошти.

apikeys-tool-spam-mark-label = Позначити як спам

apikeys-tool-spam-not-spam-desc = Очистіть позначку спаму, позначте одне повідомлення як не спам і перемістіть його до папки «Вхідні».

apikeys-tool-spam-not-spam-label = Позначити як не спам

apikeys-tool-templates-delete-desc = Видалити особистий шаблон відповіді за ідентифікатором.

apikeys-tool-templates-delete-label = Видалити персональний шаблон

apikeys-tool-templates-list-desc = Прочитайте шаблони відповідей, доступні для цього облікового запису.

apikeys-tool-templates-list-label = Шаблони списків

apikeys-tool-templates-personal-list-desc = Прочитайте свої особисті шаблони відповідей.

apikeys-tool-templates-personal-list-label = Читайте персональні шаблони

apikeys-tool-templates-replace-personal-desc = Збережіть повну особисту колекцію шаблонів. Порожня колекція очищає його.

apikeys-tool-templates-replace-personal-label = Замінити персональні шаблони

apikeys-tool-templates-write-desc = Збережіть заголовок і текст для одного особистого шаблону відповіді.

apikeys-tool-templates-write-label = Створіть або відредагуйте персональний шаблон

apikeys-tool-trash-empty-desc = Назавжди видаляйте до 100 переглянутих повідомлень у кошику за дзвінок.

apikeys-tool-trash-empty-label = Очистити кошик

apikeys-tool-trash-list-desc = Список повідомлень у папці Кошик.

apikeys-tool-trash-list-label = Список викинутих повідомлень

apikeys-tool-trash-move-desc = Перемістити одне повідомлення в кошик.

apikeys-tool-trash-move-label = Перемістити в кошик

apikeys-tool-trash-restore-desc = Перемістити одне повідомлення в папку "Вхідні".

apikeys-tool-trash-restore-label = Відновити з кошика

apikeys-tool-warning-archive = Переміщує повідомлення з поточних папок. Підтвердьте пункт призначення.

apikeys-tool-warning-calendar = Змінює деталі календаря. Спочатку підтвердьте подію та учасників.

apikeys-tool-warning-delete-folder = Назавжди видаляє папку та може видаляти її повідомлення. Підтвердьте папку та чи видаляти її вміст.

apikeys-tool-warning-delete-mail = Назавжди видаляє повідомлення. Підтвердьте точні повідомлення, перш ніж дозволити клієнту видалити їх.

apikeys-tool-warning-delete-record = Видалення запису облікового запису. Спочатку підтвердьте точний товар.

apikeys-tool-warning-export = Ділиться контактними даними з цим клієнтом. Підтвердьте, які контакти експортувати.

apikeys-tool-warning-release = Може надсилати затриману електронну пошту від вашого імені без подальшої перевірки. Потрібне схвалення адміністратора.

apikeys-tool-warning-settings = Змінює поведінку поштової скриньки. Підтвердьте налаштування та його нове значення.

apikeys-tool-warning-share = Ставить у чергу потенційно приватний вміст. Підтвердьте одержувачів і те, що вони отримають.

apikeys-tool-warning-template-edit = Можна перезаписати особистий шаблон. Спочатку підтвердьте ідентифікатор шаблону та вміст.

apikeys-tool-warning-templates = Замінює всі ваші особисті шаблони. Підтвердьте нову колекцію перед збереженням.

apikeys-tools-no-matches = Жоден інструмент не відповідає вашому пошуку.

apikeys-tools-search = Знайдіть інструмент

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = Автоматичне надсилання схвалено
