# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: settings. Source: ../en/settings.ftl

settings-title = Налаштування
settings-appearance = Вигляд
settings-close = Закрити налаштування

settings-theme = Тема
settings-density = Щільність
settings-accent = Акцентний колір
settings-font = Шрифт інтерфейсу
settings-layout = Компонування

# Density options
settings-density-compact = Компактна
settings-density-cozy = Зручна
settings-density-relaxed = Вільна

# Interface-font options
settings-font-default = Типовий
settings-font-system = Системний
settings-font-serif = Із засічками
settings-font-mono = Моноширинний

# Layout options
settings-layout-default = Фокус
settings-layout-ribbon = Командування риболовлі

## Account settings surface (t16 e15) — 2FA, sessions, signatures, identities,
## notification rules, saved searches, device preferences. Shared action labels
## first, then one block per screen.

settings-cancel = Скасувати
settings-edit = Редагувати
settings-delete = Видалити
settings-save = Зберегти
settings-saved = Збережено

# Two-factor authentication (S1)
settings-2fa-title = Двофакторна автентифікація
settings-2fa-intro = Додайте другий фактор, щоб для входу був потрібен не лише пароль.
settings-2fa-policy-required = Ваша організація вимагає другий фактор для цього облікового запису.
settings-2fa-enabled = Увімкнено
settings-2fa-recovery-title = Коди відновлення
settings-2fa-recovery-once = Збережіть їх зараз. Їх показано один раз, і отримати їх знову неможливо. Кожен код можна використати лише один раз.
settings-2fa-recovery-ack = Я зберіг(-ла) ці коди
settings-2fa-totp-title = Застосунок-автентифікатор
settings-2fa-totp-enrol = Налаштувати застосунок-автентифікатор
settings-2fa-totp-scan = Додайте цей секрет до застосунку-автентифікатора, а потім введіть код, який він покаже.
settings-2fa-totp-uri-link = Відкрити в застосунку-автентифікаторі
settings-2fa-totp-code-label = Код автентифікатора
settings-2fa-totp-confirm = Підтвердити
settings-2fa-totp-disable = Вилучити автентифікатор
settings-2fa-passkey-title = Ключі доступу
settings-2fa-passkey-remove = Вилучити
settings-2fa-passkey-unsupported = Цей браузер не підтримує ключі доступу.
settings-2fa-passkey-label-placeholder = Назва ключа доступу (необов'язково)
settings-2fa-passkey-add = Додати ключ доступу
settings-2fa-recovery-remaining = { $count ->
        [one] Залишився { $count } код відновлення
        [few] Залишилося { $count } коди відновлення
        [many] Залишилося { $count } кодів відновлення
       *[other] Залишилося { $count } коду відновлення
    }
settings-2fa-recovery-regenerate = Згенерувати нові коди відновлення
settings-2fa-recovery-code-label = Код відновлення
settings-2fa-error-generic = Не вдалося. Спробуйте знову.
settings-2fa-error-code = Код не пройшов перевірку.
settings-2fa-error-passkey = Не вдалося зареєструвати ключ доступу.

# Two-factor challenge at sign-in (S1 web half)
settings-2fa-challenge-title = Двофакторна автентифікація
settings-2fa-challenge-intro = Підтвердьте другий фактор, щоб завершити вхід.
settings-2fa-challenge-failed = Перевірку не пройдено. Спробуйте знову.
settings-2fa-challenge-use-passkey = Використати ключ доступу
settings-2fa-challenge-method = Виберіть спосіб
settings-2fa-challenge-totp-tab = Код автентифікатора
settings-2fa-challenge-recovery-tab = Код відновлення
settings-2fa-challenge-verify = Перевірити

# Active sessions (S11)
settings-sessions-title = Активні сеанси
settings-sessions-intro = Сеанси, у яких зараз виконано вхід у цей обліковий запис.
settings-sessions-last-seen = Остання активність: { $when }
settings-sessions-revoke = Вийти
settings-sessions-current = Цей сеанс
settings-sessions-revoke-others = { $count ->
        [one] Завершити { $count } інший сеанс
        [few] Завершити { $count } інші сеанси
        [many] Завершити { $count } інших сеансів
       *[other] Завершити { $count } іншого сеансу
    }
settings-sessions-error = Не вдалося змінити сеанс.

# Signatures (W12)
settings-sig-title = Підписи
settings-sig-intro = Текст, що додається до надісланих вами повідомлень. Один підпис можна зробити типовим.
settings-sig-default = Типовий
settings-sig-new = Новий підпис
settings-sig-name-label = Назва
settings-sig-body-label = Підпис
settings-sig-default-label = Використовувати як типовий
settings-sig-error-name = Дайте підпису назву.
settings-sig-error-generic = Не вдалося зберегти підпис.

# Identities
settings-ident-title = Профілі відправника
settings-ident-virtual-reply = Використовувати адресу доставки для відповідей
settings-ident-virtual-reply-help = Використовує початкову адресу доставки, якщо немає відповідного збереженого профілю й поштова система підтверджує доступність адреси.
settings-ident-intro = Ім'я та адреса, від яких ви надсилаєте пошту. Кожен профіль відправника може мати власний підпис.
settings-ident-new = Новий профіль відправника
settings-ident-name-label = Відображуване ім'я
settings-ident-email-label = Адреса електронної пошти
settings-ident-replyto-label = Адреса для відповіді (необов'язково)
settings-ident-signature-label = Типовий підпис
settings-ident-signature-none = Немає
settings-ident-error-fields = Введіть ім'я та дійсну адресу електронної пошти.
settings-ident-error-generic = Не вдалося зберегти профіль відправника.

# Notification rules + quiet hours (W15)
settings-notif-title = Сповіщення
settings-notif-intro = Виберіть, про які нові повідомлення сповіщати і коли не турбувати.
settings-notif-enabled-label = Показувати сповіщення про нову пошту
settings-notif-quiet-title = Тихі години
settings-notif-quiet-enabled-label = Вимикати сповіщення у визначений час
settings-notif-quiet-start = З
settings-notif-quiet-end = До
settings-notif-rules-title = Правила
settings-notif-rule-match-placeholder = Відправник, тека або тема містить…
settings-notif-rule-action-label = Дія
settings-notif-rule-notify = Сповіщати
settings-notif-rule-mute = Без звуку
settings-notif-rule-add = Додати правило
settings-notif-error = Не вдалося зберегти налаштування сповіщень.

# Saved searches → search folders (W13)
settings-search-title = Збережені пошуки
settings-search-intro = Показувати збережений пошук як теку у списку тек.
settings-search-empty = У вас ще немає збережених пошуків.
settings-search-as-folder = Показувати { $name } як теку
settings-search-as-folder-label = Показувати як теку
settings-search-error = Не вдалося змінити збережений пошук.

# Keyboard shortcuts (W14)
settings-kbd-title = Комбінації клавіш
settings-kbd-intro = Виберіть набір комбінацій клавіш. Зміни застосовуються на цьому пристрої.
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail
settings-kbd-outlook = Outlook
settings-kbd-vim = ВІМ
settings-kbd-off = Вимкнено (без комбінацій)
settings-kbd-action-compose = Написати
settings-kbd-action-archive = Архівувати
settings-kbd-action-reply = Відповісти
settings-kbd-action-next = Наступне повідомлення
settings-kbd-action-previous = Попереднє повідомлення
settings-kbd-action-search = Пошук

# Offline cache (W16)
settings-offline-title = Офлайн-кеш
settings-offline-intro = Скільки пошти зберігати на цьому пристрої для роботи офлайн і як звільняти місце.
settings-offline-budget-label = Обсяг кешу (МБ)
settings-offline-retention-label = Зберігати (днів)
settings-offline-strategy-label = Коли обсяг вичерпано
settings-offline-lru = Видаляти найдовше не використовувані
settings-offline-oldest = Видаляти спершу найстаріші
settings-offline-manual = Лише коли я очищу вручну
settings-offline-purge = Очистити офлайн-кеш зараз

# Interface direction (W20)
settings-dir-title = Напрямок інтерфейсу
settings-dir-intro = Відповідно до мови або примусово заданий напрямок. Справа наліво дзеркально відображає компонування.
settings-dir-auto = Автоматично
settings-dir-ltr = Зліва направо
settings-dir-rtl = Справа наліво
settings-dir-preview-title = Попередній перегляд
settings-dir-preview-body = Цей текст дзеркально відображається, коли напрямок — справа наліво.
settings-mail-features = Функції пошти
settings-mail-feature-allowSend = Дозволити надсилання повідомлень
settings-mail-feature-allowSend-help = Якщо вимкнено, кнопка «Надіслати» та її скорочення вимкнені. Чернетки все одно можна зберігати.
settings-mail-feature-allowReply = Дозволити «Відповісти» і «Відповісти всім»
settings-mail-feature-allowReply-help = Якщо вимкнено, дії «Відповісти» і «Відповісти всім» та їхні скорочення недоступні.
settings-mail-feature-allowForward = Дозволити пересилання
settings-mail-feature-allowForward-help = Якщо вимкнено, дії «Переслати» та їхнє скорочення недоступні.
settings-mail-feature-allowDownload = Дозволити завантаження повідомлень і вкладень
settings-mail-feature-allowDownload-help = Якщо вимкнено, завантаження повідомлень і вкладень недоступне.
settings-mail-feature-allowPrint = Дозволити друк
settings-mail-feature-allowPrint-help = Якщо вимкнено, дія «Друк» недоступна.
settings-mail-feature-showSpam = Показувати теку «Спам»
settings-mail-feature-showSpam-help = Якщо вимкнено, тека «Спам» і повідомлення, позначені як спам, приховані зі списку тек і з результатів пошуку. Нічого не видаляється.
settings-mail-feature-showAuthStatus = Показувати результати автентифікації відправника
settings-mail-feature-showAuthStatus-help = Показує в засобі читання результати SPF, DKIM і DMARC для повідомлення.
settings-mail-feature-closeOnDelete = Закривати повідомлення під час видалення
settings-mail-feature-closeOnDelete-help = Закриває відкрите повідомлення, вкладку або вікно, коли це повідомлення видалено або переміщено до кошика.

# -- Machine translation (2026-11): added to match en ---------------------
settings-breadcrumb = Шлях у налаштуваннях
settings-crumb-loading = Завантаження назви
settings-crumb-new = Новий
settings-crumb-edit = Змінити
settings-badge-color = Колір значка непрочитаних
settings-badge-color-accent = Як акцентний колір
settings-badge-color-accent-lighter = Світліший акцент
settings-badge-color-accent-darker = Темніший акцент
settings-badge-color-option = Значки: { $color }
settings-appearance-theme-card = Тема та перемикання
settings-appearance-theme-card-help = Виберіть тему та те, чи слідує вона за системою або часом доби.
settings-appearance-colours-card = Кольори
settings-appearance-colours-card-help = Акцент для дій і виділення та колір лічильників непрочитаних.
settings-appearance-text-card = Текст і макет
settings-appearance-text-card-help = Щільність інтерфейсу, шрифт, що використовується, і компонування пошти.
settings-sig-create-variant = Створити варіант
settings-sig-error-existing = Підпис із такою назвою вже існує. Виберіть іншу назву.
settings-sig-save-failed = Не вдалося зберегти підпис. { $reason }
settings-ident-signature-new = Нові листи
settings-ident-signature-account = Використовувати підпис облікового запису
settings-ident-signature-replies = Відповіді
settings-ident-signature-inherit = Використовувати підпис для нових листів
settings-ident-signature-unavailable = Недоступний підпис: { $name }
settings-ident-signature-help = Створіть варіанти підпису в розділі «Підписи», потім призначте один тут. Той самий варіант можна використати для обох випадків.
settings-ident-save-failed = Не вдалося зберегти профіль відправника. { $reason }
settings-search-save-failed = Не вдалося зберегти збережений пошук. { $reason }
settings-kbd-preset-title = Набір скорочень
settings-editor-discard-title = Скасувати незбережені зміни?
settings-editor-discard-detail = Ваші зміни не збережено. Продовжте редагування або скасуйте цю чернетку, щоб вийти з редактора.
settings-editor-keep = Продовжити редагування
settings-editor-discard = Скасувати зміни
settings-editor-missing = Цього елемента більше немає. Поверніться до списку й виберіть інший елемент.
settings-editor-back = Назад до списку
settings-sig-edit-title = Змінити підпис
settings-ident-edit-title = Змінити профіль відправника
settings-sections = Розділи налаштувань
settings-category-account = Обліковий запис
settings-category-mail = Пошта
settings-category-interface = Інтерфейс
settings-category-integrations = Інтеграції
settings-category-about = Про програму
settings-nav-preferences = Клавіатура й відображення
settings-nav-rules = Правила пошти
settings-nav-access = Доступ до API
settings-nav-metadata = Відомості про сервер
settings-folders-title = Теки та бічна панель
settings-folders-help = Закріплюйте теки над рештою, вибирайте значок і перетягуйте теки або використовуйте кнопки переміщення, щоб упорядкувати їх у кожній групі. Ці вибори синхронізуються з цим обліковим записом і не переміщують листи та не перейменовують теки.
settings-folders-pin = Закріпити { $name }
settings-folders-icon = Значок для { $name }
settings-folders-automatic = Автоматична роль теки
settings-folders-drag = Перетягніть { $name }, щоб змінити порядок
settings-folders-up = Перемістити { $name } угору
settings-folders-down = Перемістити { $name } донизу
settings-folders-sync-idle = Увійдіть, щоб синхронізувати налаштування тек.
settings-folders-sync-loading = Завантаження налаштувань облікового запису…
settings-folders-sync-saving = Збереження налаштувань облікового запису…
settings-folders-sync-synced = Налаштування синхронізовано з цим обліковим записом.
settings-folders-sync-error = Не вдалося синхронізувати налаштування. Ваші зміни залишаються в цьому сеансі й будуть повторно надіслані після відновлення з’єднання.
settings-folder-icon-folder = Тека
settings-folder-icon-star = Зірка
settings-folder-icon-flag = Прапорець
settings-folder-icon-tag = Мітка
settings-folder-icon-clock = Годинник
settings-folder-icon-calendar = Календар
settings-folder-icon-file = Документ
settings-folder-icon-image = Зображення
settings-folder-icon-lock = Замок
settings-folder-icon-users = Люди
settings-folder-icon-archive = Архів
settings-folder-icon-mail = Конверт
settings-folder-icon-attachment = Вкладення
settings-folder-icon-check = Галочка
settings-folder-icon-alert = Попередження
settings-search-new = Нова тека пошуку
settings-search-editor = Тека пошуку
settings-search-editor-help = Листи мають відповідати всім умовам. Залиште умову порожньою, щоб пропустити її. Теки пошуку показують відповідні листи, не переміщуючи й не копіюючи їх.
settings-search-name = Назва теки
settings-search-name-required = Введіть назву цієї теки пошуку.
settings-search-invalid = У цього збереженого пошуку недійсний фільтр. Його не можна безпечно змінити.
settings-search-saved = Теку пошуку «{ $name }» збережено.
settings-search-field-text = Шукати в усьому тексті листа
settings-search-field-from = Відправник містить
settings-search-field-to = Одержувач містить
settings-search-field-subject = Тема містить
settings-search-field-body = Текст листа містить
settings-search-field-filename = Ім’я файлу вкладення містить
settings-search-field-inMailbox = Обмежити ідентифікатором скриньки (необов’язково)
settings-search-field-after = Отримано після (дата й час UTC)
settings-search-field-before = Отримано до (дата й час UTC)
settings-search-attachment = Вкладення
settings-search-any = Будь-який лист
settings-search-with-attachments = З вкладеннями
settings-search-without-attachments = Без вкладень
settings-search-unread = Лише непрочитані листи
settings-search-flagged = Лише листи з прапорцем
settings-sessions-search = Пошук за обліковим записом, пристроєм або IP
settings-sessions-account = Обліковий запис
settings-sessions-device = Пристрій і клієнт
settings-sessions-location = IP і остання відома країна
settings-sessions-location-unavailable = Країна недоступна
settings-sessions-activity = Активність
settings-sessions-actions = Дії
settings-sessions-revoke-device = Завершити сеанс: { $device }
settings-font-inter = Інтер
settings-font-manrope = Маніпуляція
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = Робот
settings-font-open-sans = Відкритий без
settings-font-jost = Джейс
settings-compose-title = Написання листів і відповіді
settings-quote-style = Стиль заголовка відповіді та пересилання
settings-quote-classic = Класична відповідь із цитатою
settings-quote-outlook = Заголовок у стилі Outlook
settings-quote-gmail = Заголовок у стилі Gmail
settings-quote-apple-mail = Заголовок у стилі Apple Mail
settings-quote-thunderbird = Заголовок у стилі Thunderbird
settings-quote-help = Виберіть, як представляти початковий лист у нових відповідях і пересиланнях. Наявні чернетки зберігають свій текст.
settings-external-warning = Попередження про зовнішніх одержувачів
settings-external-off = Вимк.
settings-external-warn = Показувати попередження
settings-external-confirm = Вимагати підтвердження перед надсиланням
settings-external-help = Перевіряти поля «Кому», «Копія» та «Прихована копія» за доменом вибраного профілю відправника та списком довірених доменів. Це захищає надсилання з цього редактора; це не правило доставки на сервері.
settings-trusted-domains = Довірені домени одержувачів
settings-trusted-domains-help = Введіть до 100 точних доменів, по одному в рядку. Піддомени потрібно вказувати окремо. Власний домен профілю відправника завжди довірений. URL, адреси електронної пошти та символи-замінники не приймаються.
settings-trusted-domains-invalid = Введіть до 100 дійсних доменних імен без URL, адрес електронної пошти та символів-замінників.
settings-trusted-domains-save = Зберегти довірені домени
settings-shortcuts-enabled = Увімкнути скорочення застосунку
settings-shortcuts-action = Дія
settings-shortcuts-binding = Призначення
settings-shortcuts-edit = Змінити скорочення
settings-shortcuts-edit-action = Змінити скорочення: { $action }
settings-shortcuts-help = Використовуйте inherit для вибраного набору, disabled — щоб прибрати скорочення, або комбінацію на кшталт Ctrl+Shift+K. У macOS Ctrl означає Cmd. Конфліктні призначення неактивні. У полях введення та діалогах звичні клавіші зберігаються; комбінації, зарезервовані браузером, можуть бути недоступні.
settings-shortcuts-invalid = Введіть inherit, disabled або дійсну одну клавішу з необов’язковими модифікаторами Ctrl, Alt і Shift.
settings-shortcuts-conflict = Дві дії використовують те саме скорочення. Змініть одне призначення; конфліктні скорочення не працюватимуть.
settings-shortcuts-discard = Скасувати незбережену зміну скорочення?
settings-shortcuts-save = Зберегти скорочення
settings-shortcuts-back = Назад до скорочень
settings-shortcuts-off = Набір «Вимк.» вимикає всі скорочення, зокрема власні призначення. Виберіть інший набір у розділі «Налаштування», щоб використовувати ці призначення.
settings-kbd-action-replyAll = Відповісти всім
settings-kbd-action-forward = Переслати
settings-kbd-action-refresh = Оновити листи
settings-kbd-action-settings = Відкрити налаштування
settings-kbd-action-trash = Перемістити до кошика
settings-kbd-action-markRead = Позначити прочитаним
settings-kbd-action-markUnread = Позначити непрочитаним
settings-kbd-action-spam = Позначити як спам
settings-kbd-action-zoomIn = Збільшити лист
settings-kbd-action-zoomOut = Зменшити лист
settings-kbd-action-zoomReset = Скинути масштаб листа
settings-kbd-action-renameFolder = Перейменувати теку
settings-kbd-action-openInTab = Відкрити лист в окремій вкладці
settings-notif-device-title = Дозвіл на цьому пристрої
settings-notif-device-help = Налаштування сповіщень прив’язані до вашого облікового запису. Дозвіл браузера стосується цього пристрою; Mailwoman запитує лише тоді, коли ви вирішите його надати.
settings-notif-ask-permission = Пропонувати дозвіл на сповіщення на нових пристроях
settings-notif-ask-permission-help = Показувати запит на дозвіл, якщо цей пристрій не дозволяв і не блокував сповіщення. Типово ввімкнено; цей параметр зберігається одразу.
settings-notif-permission-default = Дозвіл браузера ще не запитувався.
settings-notif-permission-granted = Сповіщення браузера дозволено на цьому пристрої.
settings-notif-permission-denied = Сповіщення заблоковано. Змініть дозвіл для цього сайту в налаштуваннях браузера, щоб дозволити їх.
settings-notif-permission-unsupported = Цей браузер не підтримує тут системних сповіщень.
settings-notif-permission-request = Дозволити сповіщення на цьому пристрої
settings-notif-permission-error = Браузеру не вдалося запросити дозвіл на сповіщення.
settings-notif-timezone = Часовий пояс тихих годин (IANA)
settings-notif-timezone-device = Використовувати часовий пояс цього пристрою
settings-permissions-background-title = Фонові сповіщення в цьому браузері
settings-permissions-background-help = Увімкніть сповіщення про нові листи, потім зареєструйте браузер. Він може запитати дозвіл на сповіщення.
settings-permissions-push-unsupported = Фонові Web Push недоступні в цьому браузері.
settings-permissions-push-registered = Цей браузер зареєстровано для фонових сповіщень цього облікового запису.
settings-permissions-push-unregistered = Цей браузер не має push-підписки.
settings-permissions-push-register = Зареєструвати фонові сповіщення
settings-permissions-push-remove = Видалити для цього облікового запису
settings-permissions-push-policy = Адміністратор не дозволяє фонові push-сповіщення.
settings-permissions-storage-title = Сховище браузера
settings-permissions-storage-help = Постійне сховище захищає локальні дані цього сайту від автоматичного видалення, якщо браузер його надасть. Воно діє лише на цьому пристрої й не змінює строк зберігання на сервері. Дані сайту можна очистити в налаштуваннях браузера; ненадіслані офлайн-зміни можуть бути втрачені.
settings-permissions-storage-unsupported = Запити постійного сховища недоступні в цьому браузері.
settings-permissions-storage-persistent = Браузер надав цьому сайту постійне сховище.
settings-permissions-storage-evictable = Браузер може автоматично видалити локальні дані цього сайту.
settings-permissions-storage-usage = Поточний обсяг сховища сайту: { $mib } МіБ.
settings-permissions-storage-request = Запросити постійне сховище
settings-permissions-storage-policy = Адміністратор не дозволяє запити постійного сховища.
settings-permissions-error = Не вдалося виконати дію браузера. Перевірте збережені налаштування облікового запису та дозволи браузера для цього сайту.
settings-notif-background-rules = Правила за вмістом оцінюються, поки Mailwoman відкрито. Фонові системні сповіщення пригнічуються, доки налаштовано будь-які правила за вмістом, оскільки «глухе» фонове пробудження не містить відомостей про лист.
settings-nav-regional = Регіональні налаштування
settings-time-title = Часові пояси
settings-time-help = Виберіть, як відображається час листів, і необов’язковий часовий пояс для порівняння під час планування. Місцезнаходження ніколи не визначається за адресами електронної пошти.
settings-time-displayZone = Часовий пояс для відображення
settings-time-displayZone-help = Використовуйте local для цього пристрою або назву IANA, наприклад Europe/Lisbon.
settings-time-comparisonZone = Часовий пояс для порівняння
settings-time-comparisonZone-help = Введіть назву IANA, наприклад America/New_York, або залиште порожнім, щоб приховати порівняння.
settings-time-helpers = Показувати підказки щодо часових поясів
settings-time-save = Зберегти часовий пояс
settings-time-invalid = Введіть дійсний часовий пояс IANA. Значення local використовуйте лише для часового поясу відображення або залиште часовий пояс для порівняння порожнім.
settings-time-discard = Скасувати незбережені зміни часових поясів?
settings-folders-name = Тека
settings-folders-actions = Дії
settings-folders-edit = Змінити вигляд: { $name }
settings-folders-icon-help = Виберіть один із п’ятдесяти тематичних значків або залиште автоматичний вибір за призначенням теки. Це стосується вашого облікового запису й не перейменовує скриньку.
settings-folders-save = Зберегти вигляд теки
settings-folders-back = Назад до тек
settings-folders-discard = Скасувати незбережені зміни вигляду теки?
settings-folder-labels = Мітки теки
settings-folder-labels-help = Впорядкуйте цю теку за допомогою до 32 міток облікового запису. Мітки не призначаються листам усередині неї, і листи не переміщуються. Назви й кольори міток налаштовуються в розділі «Мітки».
settings-folders-leave-pending = Ці зміни все ще очікують синхронізації. Вийти з цього редактора?
settings-folders-retry = Повторити збереження
settings-folder-role-title = Спеціальні теки
settings-folder-role-help = Виберіть справжню теку для кожної поштової ролі. «Автоматично» використовує виявлення сервером. «Використовувати значення адміністратора» прибирає ваше перевизначення. Конфліктні або відсутні призначення вимикають цю роль, а не обирають іншу теку.
settings-folder-role-auto = Автоматичне виявлення
settings-folder-role-inherit = Використовувати значення адміністратора
settings-folder-role-path = Налаштований шлях: { $path }
settings-folder-role-missing = Налаштована тека недоступна
settings-folder-role-conflict = Це призначення відсутнє або конфліктує з іншою роллю. Ця роль недоступна, доки відповідність не буде виправлено.
settings-folder-role-refresh-error = Збережено, але список тек не вдалося оновити. Оновіть теки перед використанням нової відповідності.
settings-folder-role-unsupported = Для цих перевизначень потрібні нативні поштові теки. Облікові записи JMAP на вищестоящому сервері зберігають ролі тек свого сервера.
settings-folder-role-inbox = Вхідні
settings-folder-role-drafts = Чернетки
settings-folder-role-sent = Надіслані
settings-folder-role-trash = Кошик
settings-folder-role-junk = Спам
settings-folder-role-archive = Архів
settings-sessions-select = Вибрати
settings-sessions-select-device = Вибрати сеанс для { $device }
settings-sessions-select-visible = Вибрати всі видимі інші сеанси
settings-sessions-current-protected = Цей сеанс залишається активним, і тут його вибрати не можна. Щоб завершити його, скористайтеся «Вийти».
settings-sessions-selected-title = Завершити вибрані сеанси ({ $count })
settings-sessions-selected-confirm = Завершити лише вибрані інші сеанси. Цей сеанс залишиться активним. Про невдалі або пропущені запити буде повідомлено без автоматичних повторів.
settings-sessions-selected-action = Завершити вибрані сеанси
settings-sessions-cancel = Скасувати
settings-sessions-selected-result = Завершено: { $revoked }. Уже завершені: { $unchanged }. Не вдалося підтвердити: { $failed }. Не виконувалося: { $skipped }.
settings-sessions-refresh-failed = Не вдалося оновити список сеансів. Завантажте його знову, перш ніж вибирати інші сеанси.
settings-sig-format = Формат підпису
settings-sig-format-plain = Простий текст
settings-sig-format-html = Форматований текст (HTML)
settings-sig-html-help = HTML обмежено 2 МіБ, і він очищується перед збереженням і надсиланням. Віддалені зображення й активний вміст вилучаються.
settings-sig-html-source = Змінити вихідний HTML
settings-sig-editor-loading = Завантаження редактора підпису…
settings-sig-rich-body = Форматований підпис
settings-sig-plain-alternative = Варіант у вигляді простого тексту
settings-sig-plain-help = Листи у вигляді простого тексту використовують цей текст. Правки у форматованому вигляді оновлюють його, доки ви не змінили його вручну; правки вихідного HTML зберігають ваш варіант.
settings-sig-account-changed = Обліковий запис, до якого ви ввійшли, змінився. Відкрийте цей підпис знову в потрібному обліковому записі.
settings-sig-image-type = { $name } — не зображення PNG, JPEG, GIF або WebP.
settings-sig-image-size = { $name } не вміщується: HTML підпису разом із зображеннями обмежено 2 МіБ.
settings-sig-too-large = HTML цього підпису перевищує 2 МіБ. Вилучіть зображення або частину форматування.
settings-sig-images-help = Зображення зберігаються в підписі та надсилаються як вбудовані зображення в кожному листі.
settings-folder-icon-inbox = Вхідні
settings-folder-icon-sent = Надіслані
settings-folder-icon-edit = Змінити
settings-folder-icon-delete = Видалити
settings-folder-icon-spam = Спам
settings-folder-icon-search = Пошук
settings-folder-icon-pin = Кнопка
settings-folder-icon-link = Посилання
settings-folder-icon-shield = Щит
settings-folder-icon-unlock = Відкритий замок
settings-folder-icon-fileAudio = Аудіо
settings-folder-icon-fileVideo = Відео
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = Код
settings-folder-icon-print = Друк
settings-folder-icon-download = Завантажити
settings-folder-icon-preferences = Налаштування
settings-folder-icon-dashboard = Панель
settings-folder-icon-analytics = Аналітика
settings-folder-icon-nextcloud = Хмарні файли
settings-folder-icon-domains = Домени
settings-folder-icon-twofactor = Автентифікація
settings-folder-icon-assistant = Помічник
settings-folder-icon-integrations = Інтеграції
settings-folder-icon-logs = Журнали
settings-folder-icon-home = Дім
settings-folder-icon-briefcase = Портфель
settings-folder-icon-heart = Серце
settings-folder-icon-shopping = Покупки
settings-folder-icon-education = Освіта
settings-folder-icon-travel = Подорожі
settings-folder-icon-coffee = Кава
settings-folder-icon-gift = Подарунок
settings-folder-icon-bank = Банк
settings-folder-icon-book = Книга
settings-nav-keyboard-display = Клавіатура й відображення
settings-2fa-passkey-policy-disabled = Адміністратор вимкнув вхід за допомогою ключа доступу та його реєстрацію для цього облікового запису. Наявні облікові дані залишаються в списку, щоб ви могли керувати ними або видалити їх.
settings-mail-interactions = Вибір і переміщення листів
settings-mail-modifier-selection = Вибирати листи клавішами-модифікаторами
settings-mail-modifier-selection-help = Ctrl або Command перемикає окремі листи. Shift виділяє діапазон, а Shift зі стрілками розширює його. Видима кнопка вибору лишається доступною, коли параметр вимкнено.
settings-mail-drag-folder = Перетягувати листи до тек
settings-mail-drag-folder-help = Перетягніть вибраний лист, щоб перемістити виділення, або невибраний, щоб перемістити лише його. Приймаються лише теки цього облікового запису. Користувачі сенсорних екранів і клавіатури можуть скористатися панеллю інструментів вибору.
settings-search-sections = Пошук у налаштуваннях
settings-search-results = Результати пошуку
settings-search-no-results = Відповідних налаштувань немає.
settings-search-result-count = { $count ->
    [one] { $count } результат
    [few] { $count } результати
   *[other] { $count } результатів
    }
settings-search-back = Назад до налаштувань

# -- Machine translation (2026-11): added to match en ---------------------
settings-time-local = Часовий пояс пристрою
settings-time-none = Без часового поясу для порівняння
settings-folder-counts = Лічильники тек
settings-folder-counts-none = Сховати лічильники
settings-folder-counts-unread = Непрочитані повідомлення
settings-folder-counts-total = Усі повідомлення
settings-folder-counts-both = Непрочитані й усі повідомлення
settings-folder-counts-unreadIfAny = Непрочитані повідомлення, лише коли вони є
settings-folder-count-scope = Теки з лічильниками
settings-folder-count-scope-all = Усі теки
settings-folder-count-scope-main = Лише основні теки
settings-folder-count-scope-help = Основні теки: «Вхідні», «Чернетки», «Надіслані», «Архів», «Спам», «Кошик», «Вихідні» та інші службові теки. Власні теки та їхні підтеки лічильник не показують.
settings-account-unread-badge = Показувати кількість непрочитаних поруч із назвою поштової скриньки
settings-folder-counts-compact = Менші значки поза «Вхідними»
settings-focused-inbox = Важливі вхідні
settings-focused-inbox-help = Поділити «Вхідні» над списком на вкладки «Важливі» та «Інші». Листи з розсилок і від автоматичних відправників потрапляють в «Інші». Інші теки та результати пошуку показують усі повідомлення.
settings-focused-senders-title = Керування важливими відправниками
settings-focused-senders-help = Відправники, яких ви завжди переміщуєте до «Важливих» або «Інших». Видаліть відправника, щоб сортування знову виконувала автоматика.
settings-focused-senders-empty = Відправників поки немає. Виберіть у повідомленні «Завжди до Важливих» або «Завжди до Інших».
settings-focused-senders-to-focused = Завжди важливі
settings-focused-senders-to-other = Завжди інші
settings-focused-senders-remove = Видалити
settings-focused-senders-remove-label = Видалити: { $sender }
settings-focused-senders-remove-failed = Не вдалося видалити відправника. Спробуйте ще раз.
settings-folder-counts-reset = Успадковувати лічильники тек
settings-folder-counts-reset-size = Успадковувати розмір значка
settings-mail-resume-tabs = Відновлювати відкриті вкладки
settings-mail-resume-tabs-help = Відновлювати посилання на вкладки облікового запису після повторного відкриття Mailwoman. Тексти повідомлень і URL-адреси вкладень у записі робочої області не зберігаються.
settings-row-actions-mode = Швидкі дії в списку повідомлень
settings-row-actions-mode-open = Завжди видимі
settings-row-actions-mode-hover = Показувати при наведенні
settings-row-actions-mode-click = Показувати після клацання
settings-row-actions-mode-off = Вимкнено
settings-row-actions-mode-help = Як показуються швидкі дії в рядку повідомлення. Під час наведення з'являються три елементи й кнопка «Ще»; після клацання — одна кнопка, що їх відкриває; на сенсорних екранах наведення діє як клацання. «Вимкнено» прибирає їх із рядків (контекстне меню й панель інструментів і далі містять усі дії).
settings-mail-feature-showGoToTop = Показувати кнопку «Догори» в списку повідомлень
settings-mail-feature-showGoToTop-help = Додає кнопку, що прокручує список до першого повідомлення. За замовчуванням вимкнено.
settings-mail-feature-showCreateFolderButton = Показувати кнопку «Створити теку» поруч із «Написати»
settings-mail-feature-showCreateFolderButton-help = Додає на бічну панель кнопку лише зі значком для створення теки. За замовчуванням вимкнено.
settings-mail-feature-showRibbonCompose = Показувати кнопку «Написати» на стрічці
settings-mail-feature-showRibbonCompose-help = Додає кнопку «Написати» на вкладку «Основне» на стрічці.
settings-draft-save = Чернетки облікового запису
settings-draft-save-help = Зберігати в теку «Чернетки» вашого облікового запису для доступу з іншого пристрою. Збереження тихе; сповіщення з'являється лише в разі помилки. Непідтримувані облікові записи та захищений розшифрований вміст ніколи не надсилаються непомітно.
settings-draft-save-mode = Зберігати автоматично
settings-draft-save-empty = Зберігати порожні чернетки
settings-draft-save-empty-help = Автоматично зберігати порожні чернетки й чернетки, які містять лише підпис.
settings-draft-realtime = Після паузи в наборі
settings-draft-periodic = Через рівні проміжки
settings-draft-manual = Лише коли я виберу «Зберегти»
settings-draft-debounce = Пауза в наборі (мілісекунди)
settings-draft-interval = Інтервал збереження (секунди)
settings-permissions-push-other-registration = Ця підписка браузера належить іншій групі облікових записів. Скиньте дозвіл на сповіщення в налаштуваннях сайту браузера та зареєструйте браузер знову.
settings-show-from = Показувати «Від» під час написання
settings-show-from-help = Починати з видимим полем «Від». Його також можна показати для одного повідомлення на стрічці. Приймаються лише дозволені адреси відправника.
settings-sessions-table = Таблиця активних сеансів
settings-folders-table = Список тек
settings-kbd-reference = Переглянути попередньо визначені сполучення
settings-kbd-reference-help = Лише довідка щодо попередніх налаштувань. Власні сполучення й політика адміністратора можуть змінювати чинні скорочення.
settings-sessions-client-details = Відомості про клієнт
settings-2fa-passkey-rules = Ваша організація приймає лише ключі доступу, які:
settings-2fa-passkey-rule-platform = зберігаються на цьому пристрої (Windows Hello, Touch ID, блокування екрана Android)
settings-2fa-passkey-rule-cross-platform = містяться на ключі безпеки або телефоні
settings-2fa-passkey-rule-user-verification = перевіряють PIN-код, відбиток пальця або обличчя
settings-2fa-passkey-rule-resident-key = зберігаються на автентифікаторі (виявні)
settings-2fa-passkey-gap-allowed = Додано до чинної політики й не відповідає їй. Він і далі працює; додайте новий ключ доступу й видаліть цей.
settings-2fa-passkey-gap-refused = Не відповідає чинній політиці й більше не приймається для входу. Додайте новий ключ доступу й видаліть цей.
settings-2fa-passkey-browser-refused-policy = Браузер не знайшов автентифікатора, що відповідає політиці ключів доступу вашої організації, або запит було скасовано.
settings-2fa-policy-user-verification = Ваша організація вимагає ключ доступу, який перевіряє PIN-код, відбиток пальця або обличчя. Цей автентифікатор вас не перевірив.
settings-2fa-policy-platform = Ваша організація приймає лише ключі доступу, що зберігаються на цьому пристрої (наприклад, Windows Hello, Touch ID або блокування екрана Android). Ключі безпеки й телефони не приймаються.
settings-2fa-policy-cross-platform = Ваша організація приймає лише ключі безпеки або ключі доступу на телефоні. Ключі доступу, що зберігаються на цьому пристрої, не приймаються.
settings-2fa-policy-attachment-unknown = Браузер не повідомив тип цього автентифікатора, тому його не можна перевірити на відповідність політиці ключів доступу вашої організації. Спробуйте інший браузер.
settings-2fa-policy-resident-key = Ваша організація вимагає ключ доступу, що зберігається на автентифікаторі. Цей автентифікатор його не зберіг.
settings-2fa-policy-legacy = Цей ключ доступу додано до чинної політики вашої організації, і він їй більше не відповідає. Увійдіть іншим чинником або кодом відновлення, потім додайте новий ключ доступу.
settings-2fa-policy-last-factor-blocked = Ваша організація не дозволяє видаляти останній другий чинник. Спершу додайте інший спосіб входу.
settings-2fa-policy-last-factor-required = Ваша організація вимагає двофакторну автентифікацію. Додайте інший спосіб входу, перш ніж видаляти цей.
settings-2fa-last-factor-hint = Спершу додайте інший спосіб входу.
settings-2fa-last-factor-tooltip = Спершу додайте інший спосіб входу. Ваша організація вимагає принаймні один ключ доступу або застосунок-автентифікатор в обліковому записі.
settings-2fa-challenge-passkey-not-used = Ключ доступу не використано: запит скасовано або час вичерпано, або цей автентифікатор не виконує вимог вашої організації (наприклад, перевірку PIN-коду, відбитка пальця чи обличчя). Спробуйте ще раз або виберіть інший спосіб.
settings-folders-hidden-help = Приховані теки та їхні підтеки не показуються на бічній панелі. Їх не видалено, і доступ до них не обмежено. Показавши підтеку тут, ви покажете й її приховані батьківські теки. «Вхідні» завжди залишаються доступними.
settings-folders-collapse-user = Згортати користувацькі теки на бічній панелі
settings-folders-collapse-user-help = Створені вами теки залишаються згорнутими під заголовком «Користувацькі теки», доки ви його не відкриєте.
settings-folders-show = Показати «{ $name }» на бічній панелі
settings-folders-hide = Сховати «{ $name }» з бічної панелі
settings-folders-show-short = Показати
settings-folders-hide-short = Сховати
settings-folders-search = Пошук тек
settings-folders-select = Вибрати теку: { $name }
settings-folders-selected = Вибрано тек: { $count }
settings-folders-select-visible = Вибрати видимі
settings-folders-select-all = Вибрати всі теки
settings-folders-clear = Зняти виділення
settings-folders-pin-selected = Закріпити вибрані
settings-folders-unpin-selected = Відкріпити вибрані
settings-folders-show-selected = Показати вибрані
settings-folders-hide-selected = Сховати вибрані
settings-folders-visible = Показана
settings-folders-hidden = Прихована
settings-folders-pinned = Закріплена
settings-folders-location = Розташування
settings-folders-counts = { $unread } непрочитаних / { $total } усього
settings-folders-more = Інші дії для «{ $name }»
settings-folders-empty = Немає тек, що відповідають пошуку.
settings-folders-root = Верхній рівень
settings-folders-order-help = Перетягуйте теки, щоб змінити їхній порядок на бічній панелі. Закріплені теки лишаються разом.
cache-title = Кеш пошти та попереднє завантаження
cache-help = Зберігати нещодавно відкриті теки й повідомлення в пам'яті цієї вкладки. Кешований вміст оновлюється у фоновому режимі. Закриття вкладки або вихід із системи очищає кеш. Попереднє завантаження ніколи не позначає пошту прочитаною і не завантажує віддалені зображення.
cache-enabled = Увімкнути кеш сеансу
cache-mailboxes = Кешувати списки повідомлень тек
cache-messages = Кешувати відкриті повідомлення
cache-freshSeconds = Інтервал актуальності (секунди)
cache-maxAgeSeconds = Максимальний вік кешу (секунди)
cache-maxEntries = Максимум записів у кеші
cache-maxBytes = Ліміт пам'яті (байти)
cache-prefetchEnabled = Увімкнути випереджальне попереднє завантаження
cache-hoverEnabled = Завантажувати наперед при наведенні на теку
cache-focusEnabled = Завантажувати наперед, коли тека отримує фокус клавіатури
cache-dwellMs = Затримка вказівника та фокуса (мілісекунди)
cache-idleEnabled = Завантажувати теки наперед у простої
cache-idleDelayMs = Затримка простою (мілісекунди)
cache-maxConcurrency = Максимум одночасних попередніх завантажень
cache-maxQueued = Максимум попередніх завантажень у черзі
cache-preloadMessages = Дозволити випереджальне завантаження текстів повідомлень
cache-excludedFolders = Теки, виключені з попереднього завантаження
cache-exclusions-help = По одному правилу в рядку: role:trash, role:junk, role:inbox, role:drafts, role:sent, role:archive або id: і точний ідентифікатор теки.
cache-refreshOnOpen = Оновлювати кешований вміст під час відкриття
cache-clear = Очистити кеш пошти
settings-compose-window = Відкривати нові повідомлення
settings-compose-window-tab = На вкладці робочої області
settings-compose-window-new = У новому вікні
settings-compose-window-help = Якщо браузер блокує нове вікно, редактор відкриється на вкладці робочої області.
settings-compose-read-receipt = Завжди запитувати сповіщення про прочитання
settings-compose-delivery-receipt = Завжди запитувати сповіщення про доставлення
settings-compose-reply-copy = Зберігати копію відповідей у вихідній теці
settings-compose-receipts-help = Сповіщення — це лише запити. Отримувач або його поштовий сервер може їх відхилити чи проігнорувати.
settings-compose-forward = Формат пересилання за замовчуванням
settings-compose-forward-inline = Текст повідомлення в тілі листа
settings-compose-forward-attachment = Вихідне повідомлення вкладенням .eml
settings-compose-saving = Збереження налаштування написання…
settings-compose-saved = Налаштування написання збережено
settings-ident-organization = Організація
settings-ident-auto-bcc = Автоматична прихована копія
settings-ident-auto-bcc-help = Додавати до 20 адрес у приховану копію під час надсилання з цього профілю. Розділяйте адреси комами.
settings-ident-pgp-key = Ключ OpenPGP
settings-ident-pgp-none = Використовувати ключ за замовчуванням
settings-ident-pgp-unavailable = Збережений ключ недоступний — виберіть інший ключ
settings-ident-pgp-help = Виберіть один зі своїх наявних ключів підпису OpenPGP. Закритий ключ залишається у вашому сховищі ключів.
settings-ident-error-optional = Перевірте адреси для відповіді та автоматичної прихованої копії, організацію й вибраний ключ.
settings-compose-open-tracking = За замовчуванням записувати відкриття повідомлень
settings-compose-open-tracking-help = Додає зображення відстеження до відповідних форматованих повідомлень. Відкриття залежать від того, чи завантажує отримувач зображення, і не доводять прочитання. Адміністратор може вимкнути відстеження або заблокувати це значення за замовчуванням.
settings-compose-open-tracking-inherit = Використовувати успадковане значення відстеження
settings-reply-images = Зображення у відповідях і пересиланнях
settings-reply-images-ask = Питати щоразу
settings-reply-images-allow = Завжди включати
settings-reply-images-trusted = Включати для довірених доменів відправників, інакше питати
settings-reply-images-deny = Ніколи не включати
settings-reply-images-help = Виберіть, чи міститиме відповідь або пересилання зображення вихідного повідомлення. Включені зображення копіюються в чернетку як вкладення.
settings-reply-image-domains = Довірені домени відправників зображень
settings-reply-image-domains-help = Вкажіть до 200 точних доменів відправників, по одному в рядку. Використовується, якщо вище вибрано довірені домени.
settings-reply-image-domains-save = Зберегти довірені домени зображень
settings-ident-group-basics = Основне
settings-ident-group-replies = Обробка відповідей
settings-ident-group-signature = Підпис
settings-ident-group-sending = Параметри надсилання
settings-ident-name-required = Введіть ім'я для відображення.
settings-ident-email-invalid = Введіть дійсну адресу електронної пошти, наприклад name@example.org.
settings-ident-email-duplicate = Профіль із такою адресою у вас уже є.
settings-ident-replyto-invalid = Введіть дійсну адресу електронної пошти або залиште поле порожнім.
settings-ident-replyto-help = Відповіді на повідомлення, надіслані з цього профілю, надходитимуть на цю адресу, а не на адресу відправника.
settings-ident-bcc-invalid = Перевірте список прихованої копії: дійсні адреси через кому, не більше 20.
settings-ident-delete-title = Видалити профіль { $email }?
settings-ident-delete-body = Надсилати пошту з цього профілю буде неможливо. Чернетки й надіслані повідомлення не зміняться.
settings-ident-empty = Профілів поки немає. Додайте профіль, щоб під час написання вибирати ім'я, адресу та підпис.
settings-sig-delete-title = Видалити підпис «{ $name }»?
settings-sig-delete-body = Профілі, що його використовують, перейдуть на підпис облікового запису. Уже надіслані повідомлення не зміняться.
settings-sig-deleted = Підпис видалено.
settings-reply-from = Відповідати від імені
settings-reply-from-match = Адреси, на яку надіслано повідомлення
settings-reply-from-default = Завжди мого профілю за замовчуванням
settings-reply-from-ask = Питати, якщо підходить кілька профілів
settings-reply-from-keep = Залишати вже вибраний профіль
settings-reply-from-help = Під час відповіді чи пересилання виберіть, який профіль використовувати. Якщо жоден профіль не збігається з адресою, на яку надіслано повідомлення, використовується профіль за замовчуванням. Адреси з плюсом, наприклад name+tag@example.org, відповідають name@example.org.
settings-ident-default-badge = За замовчуванням
settings-ident-make-default = Зробити основним
settings-ident-default-set = { $email } тепер ваш профіль за замовчуванням.
settings-ident-create-variant = Створити варіант
settings-ident-variant-count = { $count } { $count ->
        [one] варіант
        [few] варіанти
        [many] варіантів
       *[other] варіанта
    }
settings-ident-inherits = Використовує { $base } для: { $fields }
settings-ident-field-replyTo = адреси для відповіді
settings-ident-field-autoBcc = автоматичної прихованої копії
settings-ident-field-organization = організації
settings-ident-field-pgpKeyId = ключа OpenPGP
settings-ident-field-signatureName = підпису
settings-ident-delete-default-body = Це ваш профіль за замовчуванням. Профілем за замовчуванням стане найстарший із решти. Надсилати пошту з цього профілю буде неможливо. Чернетки й надіслані повідомлення не зміняться.
settings-ident-variants-choice-title = Видалити { $email }?
settings-ident-variants-choice-body = У цього профілю { $count } { $count ->
        [one] варіант
        [few] варіанти
        [many] варіантів
       *[other] варіанта
    }. Видаліть { $count ->
        [one] його
       *[other] їх
    } також або залиште { $count ->
        [one] його
       *[other] їх
    } як окремі профілі. Залишений варіант копіює налаштування, успадковані від цього профілю.
settings-ident-delete-with-variants = Видалити профіль і варіанти
settings-ident-delete-keep-variants = Видалити профіль, залишити варіанти
settings-ident-new-variant = Новий варіант
settings-ident-edit-variant-title = Змінити варіант
settings-ident-variant-intro = Варіант профілю { $base }. Залиште поле порожнім, щоб використати значення з цього профілю.
settings-ident-label-label = Назва варіанта
settings-ident-label-required = Введіть назву варіанта, наприклад «Розсилки».
settings-ident-inherit-hint = Порожньо: використовується { $value } з базового профілю.
settings-ident-inherit-none = нічого
settings-check-policy-allow = Надсилати без запитань
settings-check-policy-warn = Питати щоразу
settings-check-policy-warn-remember = Питати, з можливістю більше не питати
settings-check-policy-deny = Блокувати надсилання
settings-check-invalid = Недійсні адреси отримувачів
settings-check-attachment = Вкладення згадано, але його немає
settings-check-subject = Порожня тема
settings-check-help = Що робити, коли перевірка знаходить проблему. Під час запиту завжди є «Усе одно надіслати»; повідомлення зупиняє лише «Блокувати надсилання».
settings-external-warn-remember = Питати, з можливістю більше не питати
settings-external-deny = Блокувати надсилання
settings-auto-chip = Завершувати отримувача після введення пробілу, коми чи крапки з комою
settings-auto-chip-help = Дійсна адреса стає готовим отримувачем, а роздільник додається автоматично.
settings-recipient-separator = Роздільник отримувачів
settings-recipient-separator-comma = Кома
settings-recipient-separator-semicolon = Крапка з комою
settings-header-collapse = Заголовок повідомлення (Кому, Копія, Тема)
settings-header-collapse-expanded = Завжди показувати
settings-header-collapse-collapsed = Згортати в один рядок
settings-header-collapse-auto = Згортати, поки я пишу текст
settings-header-collapse-help = У згорнутому вигляді заголовок займає один рядок, наприклад «Кому: Ана +2», і розгортається після клацання або коли поле потребує уваги.
settings-retention-title = Зберігання
settings-folder-icon-camera = Камера
settings-folder-icon-music = Музика
settings-folder-icon-film = Фільм
settings-folder-icon-lightbulb = Ідея
settings-folder-icon-rocket = Ракета
settings-folder-icon-trophy = Кубок
settings-folder-icon-leaf = Листок
settings-folder-icon-globe = Глобус
settings-folder-icon-cloud = Хмара
settings-folder-icon-bookmark = Закладка
settings-folder-icon-wallet = Гаманець
settings-folder-icon-medical = Медицина
settings-folder-icon-bell = Дзвоник
settings-folder-icon-key = Ключ
settings-folder-icon-receipt = Чек
settings-folder-icon-cart = Кошик покупок
settings-folder-icon-package = Посилка
settings-folder-icon-wrench = Інструменти
settings-folder-icon-chart = Графік
settings-folder-icon-team = Команда
settings-folder-icon-store = Магазин
settings-folder-icon-office = Офіс
settings-folder-icon-laptop = Ноутбук
settings-folder-icon-crown = Корона
settings-folder-icon-family = Сім'я
settings-folder-icon-group-general = Загальні
settings-folder-icon-group-mail = Пошта
settings-folder-icon-group-work = Робота й компанії
settings-folder-icon-group-finance = Фінанси й банки
settings-folder-icon-group-travel = Подорожі та дім
settings-folder-icon-group-personal = Особисте та розваги
settings-folder-icon-group-tech = Техніка та інструменти
settings-folder-icon-search-label = Пошук значків
settings-folder-icon-no-match = Відповідних значків немає

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
settings-badge-auth = Автентифікація (DMARC)

settings-badge-auth-help = Результат DMARC; він відкриває повну інформацію про безпеку.

settings-badge-density = Розмір значка

settings-badge-density-comfortable = Комфортно

settings-badge-density-compact = Компактний

settings-badge-density-help = Компактна або зручна висота та відстань для кожного значка.

settings-badge-folder = Папка

settings-badge-folder-help = Де зберігається повідомлення. Лише тоді, коли помітно, показує це для сміття та сміття.

settings-badge-labels = Ярлики значків

settings-badge-labels-help = Піктограма з текстом або одна піктограма (повний текст залишається у підказці та для програм зчитування з екрана).

settings-badge-labels-icon = Лише значок

settings-badge-labels-text = Значок і текст

settings-badge-list = Список розсилки

settings-badge-list-help = Список розсилки, з якого надійшло повідомлення; він відкриває деталі підписки та дії. Лише тоді, коли notable показує це, коли листи надходять після того, як ви скасували підписку.

settings-badge-mode-always = Завжди

settings-badge-mode-never = Ніколи

settings-badge-mode-notable = Тільки коли помітно

settings-badge-sanitized = Продезінфіковано HTML

settings-badge-sanitized-help = Що дезінфікуючий засіб HTML зробив із повідомленням. Лише тоді, коли notable показує, коли щось було заблоковано.

settings-badge-spam = Рейтинг спаму

settings-badge-spam-help = Оцінка, яку сервер-одержувач записав у заголовки повідомлення.

settings-folders-hide-empty = Приховати порожні папки на бічній панелі

settings-folders-hide-empty-help = Папки з’являються знову, коли містять повідомлення. Вхідні, папки пошуку, папки з невідомою кількістю та батьківські папки видимих ​​папок залишаються показаними. Перевизначити окремі папки в розділі «Властивості», «Відображення»; кожна папка залишається в цьому списку.

settings-folders-list-card = Список і порядок папок

settings-header-auto-collapse = Згорнути заголовок після написання (секунди)

settings-header-auto-collapse-help = Коли основний текст перебуває у фокусі стільки секунд, а заголовок має одержувача та тему, він згортається до підсумкового рядка. 0 вимикає це.

settings-message-badges = Значки повідомлень

settings-message-badges-help = Виберіть, які значки відображатимуться в заголовку відкритого повідомлення. Позначки пріоритету встановлюються в папках і бічній панелі. Ви також можете клацнути значок правою кнопкою миші, щоб приховати його.

settings-reply-from-headers = Заголовки, які вибирають ідентифікатор

settings-reply-from-headers-help = Одне ім’я заголовка на рядок у такому порядку: «Доставлено», «Кому», «Кому», «Кому», «Кому», «Переслано», «Кому», «Кому», «Копія». Пропущений заголовок не читається.

settings-reply-from-headers-invalid = Використовуйте лише ці назви, по одному на рядок: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc.

settings-reply-from-headers-save = Зберегти порядок заголовків

settings-sessions-linked-created = Посилання створено

settings-sessions-linked-details = Деталі посилання

settings-sessions-linked-kind = Тип посилання

settings-sessions-linked-kind-linked = Пов'язана поштова скринька

settings-sessions-linked-last-used = Останнє використання

settings-sessions-linked-line = Доступ до пов’язаної поштової скриньки · від { $origin }

settings-sessions-linked-line-hidden = Доступ до пов’язаної поштової скриньки

settings-sessions-linked-origin = Походить з

settings-sessions-linked-removed = Невідомо (вилучений обліковий запис)

settings-sessions-linked-revoke = Скасувати доступ за посиланням

settings-sessions-linked-revoke-label = Скасувати доступ за посиланням для { $mailbox }

settings-sessions-linked-target = Поштову скриньку відкрито

settings-sessions-origin-full = Повна адреса

settings-sessions-origin-help = Керує тим, як ця таблиця називає обліковий запис, з якого походить пов’язаний сеанс поштової скриньки. Тільки ви бачите це на своїх власних сесіях.

settings-sessions-origin-hidden = Прихований

settings-sessions-origin-masked-local-part = Адреса з маскованою першою частиною

settings-sessions-origin-setting = Показати, звідки надходить доступ до пов’язаної поштової скриньки

settings-shortcuts-search = Швидкі клавіші пошуку

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
cache-help-durable = Тримайте нещодавно відвідані папки та повідомлення готовими до відкриття. За замовчуванням копії залишаються в пам'яті цієї вкладки. Увімкніть необмежений термін зберігання, щоб зберігати зашифровані копії під час перезавантаження. Попереднє завантаження ніколи не позначає пошту як прочитану та не завантажує віддалені зображення.

cache-keepIndefinitely = Зберігати кешовану пошту необмежений час

cache-keepIndefinitely-help = За замовчуванням вимкнено. Зберігайте зашифровані копії в цьому браузері під час перезавантаження без закінчення терміну дії. Онлайн-повідомлення все ще оновлюються. Обмеження на введення та кількість байтів все ще застосовуються. Якщо вимкнути цю функцію або очистити кешовану пошту, збережені копії буде видалено. Очищення даних браузера також може видалити їх. Вкладені файли не завантажуються для використання в автономному режимі.

settings-notif-view-enabled = Увімкнути розділ сповіщень
settings-notif-view-sidebar = Показувати сповіщення на бічній панелі
settings-notif-view-help = Керує центром сповіщень. Попередження безпеки, пошти та браузера зберігають власні налаштування.

settings-badge-importance = Важливість
settings-badge-importance-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-follow-up = До виконання
settings-badge-follow-up-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-snooze = Відкласти
settings-badge-snooze-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-receipts = Сповіщення про прочитання
settings-badge-receipts-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-delivery = Стан доставки
settings-badge-delivery-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-dates = Дати повідомлення
settings-badge-dates-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-sensitivity = Конфіденційність
settings-badge-sensitivity-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-reply-by = Термін відповіді
settings-badge-reply-by-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-expires = Термін дії
settings-badge-expires-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.
settings-badge-supersedes = Замінені повідомлення
settings-badge-supersedes-help = Виберіть завжди, лише важливе або ніколи. Виділяє незвичні значення, активні нагадування, підтвердження, доставку або близькі терміни. Дані повідомлення зберігаються.

settings-shortcuts-activation-toast = Показувати сповіщення про клавіатурні скорочення
settings-shortcuts-activation-toast-help = Коротко показує дію й натиснуті клавіші. Підтверджує запуск, а не завершення. Введення тексту, натискання в меню й утримання клавіш не викликають сповіщень. Типово вимкнено.
settings-shortcut-activated = Скорочення: { $action } ({ $keys })

settings-permissions-push-worker-error = Не вдалося запустити фонову службу. Перезавантажте застосунок і спробуйте знову.
settings-permissions-push-server-error = Сервер не зміг зареєструвати фонові сповіщення. Перевірте налаштування облікового запису й спробуйте знову.
settings-permissions-push-browser-error = Браузер не зміг створити push-підписку. Перевірте дозволи сайту, підтримку браузера та мережу.
settings-permissions-push-unlinked = Цей браузер має push-підписку, ще не пов’язану з цим обліковим записом.

cache-prefetchEnabled-help = Готувати наступні папки перед відкриттям. Типово ввімкнено; потрібен кеш сеансу.
cache-hoverEnabled-help = Попередньо завантажує папку під вказівником після вказаної затримки. Потрібне попереднє завантаження.
cache-focusEnabled-help = Попередньо завантажує папку з фокусом клавіатури після вказаної затримки. Потрібне попереднє завантаження.
cache-dwellMs-help = Час утримання вказівника або фокуса до початку завантаження.
cache-idleEnabled-help = Попередньо завантажує сусідні папки під час бездіяльності. Потрібне попереднє завантаження.
cache-idleDelayMs-help = Затримка після останньої взаємодії до завантаження під час бездіяльності.
cache-maxConcurrency-help = Максимум одночасних фонових запитів. Менші значення зменшують трафік і навантаження сервера.
cache-maxQueued-help = Максимум завдань в очікуванні. Зайві відкидаються; розпочаті тривають.
cache-preloadMessages-help = Також завантажує вміст повідомлень. Типово увімкнено; використовує більше даних і кешу. Винятки та обмеження діють.

settings-badge-auth-sent = Автентифікація надісланих повідомлень
settings-badge-spam-sent = Оцінки спаму надісланих повідомлень
settings-badge-sent-help = Надіслані повідомлення зазвичай не мають результатів автентифікації чи спаму одержувача. Виберіть їх відображення в Надісланих.

settings-offline-enabled = Доступ без мережі
settings-offline-enabled-help = Зберігайте на пристрої зашифровані копії кешованої пошти, календарів, завдань, нотаток і контактів. Без мережі доступний лише збережений вміст; зміни чекають на перевірене підключення.

settings-offline-usage = У кеші: { $size }, елементів: { $count } · Захищено: { $protected }
settings-offline-storage-error = Не вдалося отримати доступ до зашифрованого сховища. Перевірте дозволи браузера.

settings-sync-headers-window = Період заголовків офлайн
settings-sync-headers-window-help = Синхронізує нещодавні заголовки в межах зашифрованого сховища. Старіша пошта залишається доступною онлайн.
settings-sync-bodies = Вміст повідомлень
settings-sync-bodies-help = Завантажує вміст під час відкриття або заздалегідь для читання офлайн.
settings-sync-attachments = Вкладення
settings-sync-attachments-help = Зберігає відкриті файли або завантажує вбудовані зображення чи дозволені вкладення до 10 МіБ кожне. Попередження ніколи не приймаються автоматично.
settings-sync-option-30 = 30 днів
settings-sync-option-90 = 90 днів
settings-sync-option-365 = 365 днів
settings-sync-option-all = Уся доступна пошта
settings-sync-option-on-demand = Під час відкриття
settings-sync-option-prefetch = Завантажувати заздалегідь для офлайн
settings-sync-option-inline = Вбудовані зображення
settings-sync-option-all-attachments = Усі дозволені вкладення

settings-row-actions-custom-title = Розташування швидких дій
settings-row-actions-custom-help = Виберіть і впорядкуйте швидкі дії або додайте їх до меню «Ще». Приховані дії залишаються доступними в контекстному меню повідомлення.
settings-row-action-up = Перемістити { $name } вгору
settings-row-action-down = Перемістити { $name } вниз

settings-permissions-push-account-help = Виберіть поштову скриньку. Дозвіл браузера спільний, але реєстрація та видалення стосуються лише вибраного облікового запису.

cache-preloadHeaders = Попереднє завантаження заголовків повідомлень
cache-preloadHeaders-help = Завантажувати одержувачів, адреси доставки, дати й заголовки відповідей разом зі списками.

settings-folder-icon-stethoscope = Стетоскоп
settings-folder-icon-pill = Ліки
settings-folder-icon-hospital = Лікарня
settings-folder-icon-heartbeat = Серцебиття
settings-folder-icon-firstAid = Перша допомога
settings-folder-icon-tooth = Стоматологія
settings-folder-icon-clipboard = Планшет із затискачем
settings-folder-icon-presentation = Презентації
settings-folder-icon-hardHat = Будівництво
settings-folder-icon-handshake = Партнерства
settings-folder-icon-gamepad = Відеоігри
settings-folder-icon-bicycle = Велоспорт
settings-folder-icon-dumbbell = Фітнес
settings-folder-icon-guitar = Гітара
settings-folder-icon-scissors = Рукоділля та шиття
settings-folder-icon-ball = Спорт
settings-folder-icon-microscope = Дослідження
settings-folder-icon-flask = Лабораторія
settings-folder-icon-atom = Фізика
settings-folder-icon-ruler = Дизайн і вимірювання
settings-folder-icon-creditCard = Банківські картки
settings-folder-icon-coins = Заощадження й платежі
settings-folder-icon-piggyBank = Заощадження
settings-folder-icon-calculator = Бухгалтерія
settings-folder-icon-basket = Продукти
settings-folder-icon-barcode = Замовлення й запаси
settings-folder-icon-truck = Доставки
settings-folder-icon-coupon = Пропозиції й купони
settings-folder-icon-scales = Юридичні питання
settings-folder-icon-stamp = Офіційні документи
settings-folder-icon-certificate = Сертифікати
settings-folder-icon-ballot = Державні послуги й голосування
settings-folder-icon-passport = Паспорти й візи
settings-folder-icon-paw = Домашні тварини
settings-folder-icon-cat = Коти
settings-folder-icon-dog = Собаки
settings-folder-icon-flower = Садівництво
settings-folder-icon-tree = Природа
settings-folder-icon-tent = Кемпінг
settings-folder-icon-planet = Космос
settings-folder-icon-dice = Настільні ігри
settings-folder-icon-puzzle = Головоломки
settings-folder-icon-car = Водіння
settings-folder-icon-boat = Вітрильний спорт
settings-folder-icon-terminal = Термінал
settings-folder-icon-database = База даних
settings-folder-icon-code = Програмування
settings-folder-icon-chip = Електроніка
settings-folder-icon-network = Мережі
settings-folder-icon-usb = Сховище та USB
settings-folder-icon-bug = Помилки й тестування
settings-folder-icon-phone = Телефон
settings-folder-icon-smartphone = Мобільні послуги
settings-folder-icon-antenna = Телекомунікації
settings-folder-icon-satellite = Супутникові послуги
settings-folder-icon-router = Інтернет і широкосмуговий зв’язок
settings-folder-icon-headset = Підтримка клієнтів
settings-folder-icon-kanban = Проєкти й планування
settings-folder-icon-target = Цілі
settings-folder-icon-milestone = Етапи
settings-folder-icon-shapes = Фігури
settings-folder-icon-personAdd = Новий контакт
settings-folder-icon-teamAdd = Нова команда
settings-folder-icon-idCard = Ідентифікація
settings-folder-icon-policy = Політики
settings-folder-icon-audit = Аудит
settings-folder-icon-compliance = Відповідність вимогам
settings-folder-icon-privacy = Конфіденційність
settings-folder-icon-roles = Ролі
settings-folder-icon-admins = Адміністратори
settings-folder-icon-palette = Мистецтво й живопис
settings-folder-icon-person = Люди
settings-folder-icon-heartHome = Дім і сім’я
settings-folder-icon-keyboard = Клавіатура
settings-folder-icon-serverMetadata = Сервери
settings-folder-icon-diagnostics = Діагностика
settings-folder-icon-bolt = Енергія
settings-folder-icon-smile = Розваги
settings-folder-icon-apple = Apple
settings-folder-icon-linux = Linux
settings-folder-icon-windows = Windows
settings-folder-icon-android = Android
settings-folder-icon-docker = Док
settings-folder-icon-github = GitHub
settings-folder-icon-group-projects = Проєкти й цілі
settings-folder-icon-group-partners = Партнери й контакти
settings-folder-icon-group-administration = Держава й управління
settings-folder-icon-group-shopping = Покупки й доставки
settings-folder-icon-group-health = Здоров’я й медицина
settings-folder-icon-group-education = Освіта й дослідження
settings-folder-icon-group-hobbies = Хобі й спорт
settings-folder-icon-group-family = Сім’я й тварини
settings-folder-icon-group-platforms = Платформи
settings-folder-icon-group-telecom = Телекомунікації й підтримка

settings-signature-position = Розташування підпису
settings-signature-position-help = За замовчуванням підпис розташовується після вашого тексту перед цитованими повідомленнями. У нових повідомленнях — у кінці.
settings-signature-position-own = Після мого тексту, перед цитованими повідомленнями
settings-signature-position-end = У кінці всього повідомлення

# Sign-in mail summary
settings-alert-loginSummary-title = Пошта з останньої перевірки
settings-alert-notifications-login-summary-enabled = Зведення пошти під час входу
settings-alert-help-notifications-login-summary-enabled = Показує нові повідомлення з останньої успішної перевірки. Перша перевірка зберігає початкову точку без сповіщення.
settings-alert-notifications-login-summary-inbox = Враховувати Вхідні
settings-alert-help-notifications-login-summary-inbox = Рахує повідомлення у Вхідних, отримані після попередньої перевірки.
settings-alert-notifications-login-summary-spam = Враховувати Спам
settings-alert-help-notifications-login-summary-spam = Окремий лічильник Спаму не залежить від сповіщень наживо.
settings-alert-notifications-login-summary-unread-only = Лише непрочитані повідомлення
settings-alert-help-notifications-login-summary-unread-only = Виключає вже прочитані повідомлення.
settings-alert-notifications-login-summary-linked-accounts = Враховувати пов’язані скриньки
settings-alert-help-notifications-login-summary-linked-accounts = Перевіряє пов’язані скриньки з урахуванням їхніх налаштувань і політик.
settings-alert-notifications-login-summary-quiet-hours = Дотримуватися тихих годин
settings-alert-help-notifications-login-summary-quiet-hours = Приховує зведення в тихі години; перевірка зберігається.
settings-alert-notifications-login-summary-show-empty = Показувати порожнє зведення
settings-alert-help-notifications-login-summary-show-empty = Показує зведення навіть без нових повідомлень.
settings-alert-notifications-login-summary-duration-seconds = Тривалість показу (секунди)
settings-alert-help-notifications-login-summary-duration-seconds = Секунди показу; наведення чи фокус призупиняє закриття.
settings-alert-notifications-login-summary-minimum-away-minutes = Мінімальна відсутність (хвилини)
settings-alert-help-notifications-login-summary-minimum-away-minutes = Пропускає короткі перезавантаження. Нуль дозволяє кожне повернення.
settings-alert-notifications-login-summary-lookback-days = Максимальний період (дні)
settings-alert-help-notifications-login-summary-lookback-days = Максимальна кількість днів після довгої відсутності.

settings-folders-user-section-collapsible = Дозволити згортання папок користувача
settings-folders-user-section-collapsible-help = Коли вимкнено, розділ залишається розгорнутим, а кнопку приховано.
settings-storage-pressure-request = Сховище майже заповнене. Запросіть захист від автоматичного видалення та перевірте кеш. Додаткове місце не гарантується.
settings-storage-pressure-cleanup = Сховище майже заповнене. Перевірте й очистіть кеш; засоби зберігають ненадіслані зміни.
settings-storage-review = Перевірити сховище

settings-sig-image-filenames = Вбудовані філеменами зображення

settings-sig-image-filename = Фільмовий засіб для зображення { $number }

smart-archive-title = Смарт архіви

smart-archive-help = Файлових повідомлень, де пов'язана пошта вже зберігається. деактивовано. звичайний архів залишається доступним в контекстному меню. Smart moves підтримка Undo; немає запланованих правил створено.

smart-archive-enabled = Створення Smart Archive

smart-archive-enabled-help = Показати Smart Archive в контекстних меню та швидких дій. його підменю містить тільки відповідні стратегії.

smart-archive-replaceArchive = Замінити основну архіву

smart-archive-replaceArchive-help = Використовуйте Smart Archive для архіву короткострокові, інструментальні та масові дії. Вимкніть за замовчуванням. Контекстні меню все ще пропонують звичайний Archive. Увімкнення цього не має ефекту до того часу, поки Smart Archive не буде включено.

smart-archive-strategy = Популярні стратегії збігу

smart-archive-strategy-help = Виберіть, як у Smart Archive швидке дію знаходить пов'язані повідомлення. Контекст меню також пропонує кожну стратегію окремо.

smart-archive-option-strategy-sender = Податок останнього електронного листа з цього відправника

smart-archive-option-strategy-domain = Положення про останній електронний лист з цього домену відправника

smart-archive-option-strategy-conversation = Положення про останній електронний лист в цьому розмові

smart-archive-option-strategy-sender-frequency = Найчастіше використовується для цього відправника

smart-archive-multipleFolders = Коли кілька паперів збігаються

smart-archive-multipleFolders-help = Запитайте, який папку використовувати, або автоматично виберіть найновіший або найчастіше використовуваний папку.

smart-archive-option-multipleFolders-ask = Запрошуємо вибрати

smart-archive-option-multipleFolders-latest = Використовуйте найновіші папки

smart-archive-option-multipleFolders-most-used = Використовуйте найчастіше використовувані папки

smart-archive-confirmation = Повернення поп-поп

smart-archive-confirmation-help = Контроль напрямків прогнозування. Вибір необхідних пап завжди запитується, навіть коли підтвердження вимкнені. Анулювання нічого не рухає.

smart-archive-option-confirmation-always = Завжди переглянути напрямки

smart-archive-option-confirmation-when-needed = Профіль падіння та кілька груп призначення

smart-archive-option-confirmation-never = Немає додаткового підтвердження

smart-archive-fallback = Коли не знайдено відповідних повідомлень

smart-archive-fallback-help = Використовуйте звичайну папку Архів, виберіть іншу допустиму папку або перервайте повідомлення. Повідомлення залишаються там, де вони є.

smart-archive-option-fallback-archive = Використовуйте архіву папку

smart-archive-option-fallback-choose = Запрошуємо вибрати папку

smart-archive-option-fallback-cancel = Зверніть повідомлення

smart-archive-historyLimit = Максимальна історія повідомлень за папкою

smart-archive-historyLimit-help = Перевірка до 10–100,000 останній запис історії в кожному вигідному папці, незалежно. За замовчуванням: 1,000 За папкою Використовується тільки метаданни; неповнісні сканування чітко ідентифікуються.

smart-archive-includeSubdomains = Включити піддоменів

smart-archive-includeSubdomains-help = Для доменного збігу, example.com також може збігатися з відправниками на team.example.comВимкніть за замовчуванням; не пов'язані доменів ніколи не збігаються.

smart-archive-excludedFolders = Додатки, виключені з пропозицій

smart-archive-excludedFolders-help = Додайте виключення як id:folder-id або role:name, один за лінією. Всі стандартні папки, в тому числі Архів, завжди виключаються з відповідних і пропозицій папки, а також поточні папки повідомлення, пошукові папки та неписані папки. Стандартний архів доступний тільки як окремо конфігурирований падіння; роль:архіви також виключає цей падіння.

settings-folder-colour = Колір фольгету

settings-folders-colour = За замовчуванням колір папки

settings-folders-colour-help = Кольорові папки ікони і імена.Редагувати папку, щоб дати їй свій власний колір.

settings-alert-notifications-incoming-toast = Новий пошта Toast

settings-alert-help-notifications-incoming-toast = Показати в-аппле попередження, коли прибуває відповідний лист.

settings-alert-notifications-incoming-native = Новітність нової пошти

settings-alert-help-notifications-incoming-native = Використовуйте браузер або операційну систему повідомлення. браузер дозволу вимагається.

settings-alert-notifications-incoming-tab = Блимання вкладки браузера

settings-alert-help-notifications-incoming-tab = Заголовок вкладки змінюється, доки ви не перейдете до неї або не спливе час показу сповіщення. У режимі зменшеного руху індикатор залишається нерухомим.

settings-alert-notifications-incoming-highlight = Повідомлення про прибуття

settings-alert-help-notifications-incoming-highlight = Коротко підкреслити новоприйняті рядки без зміни вибору.

settings-alert-notifications-incoming-foreground = Народильні повідомлення, коли зосереджені

settings-alert-help-notifications-incoming-foreground = Також показує інтимні попередження, коли використовується це вікно.

settings-alert-notifications-incoming-include-junk = Завантажити спам-фолдер

settings-alert-help-notifications-incoming-include-junk = Спам змінюється, якщо це не дозволено. правила об'єму папки і зміну все ще застосовуються.

settings-alert-notifications-incoming-duration-seconds = Тривалість уваги нової пошти

settings-alert-help-notifications-incoming-duration-seconds = За секунду до відключення та відключення підкреслюються підкреслювачі (2-120).

settings-alert-notifications-incoming-scope = Новий обсяг папки

settings-alert-help-notifications-incoming-scope = Виберіть тільки вхідний ящик, всі отримані папки або вибрані папки. Дизайни, відправлення та відправлення ніколи не викликають нові повідомлення по електронній пошті.

settings-alert-notifications-events-queued = Повідомлення, що встановлено або заплановано

settings-alert-help-notifications-events-queued = Виберіть попередження після того, як повідомлення успішно відправлено або заплановано. Ви все ще можете скасувати відправлений лист з Outbox, коли попередження приховуються.

settings-alert-notifications-events-sent = Повідомлення, прийняте поштовим сервером

settings-alert-help-notifications-events-sent = Виберіть попередження після успішної доставки.Це не підтверджує доставку від одержувача.

settings-alert-notifications-events-failed = Повідомлення провалилося або невідомо

settings-alert-help-notifications-events-failed = Виберіть попередження для відправлення невдач і невизначених результатів; Outbox зберігає статус.

settings-alert-notifications-events-security = Нові повідомлення про безпеку

settings-alert-help-notifications-events-security = Виберіть попередження для нових записів центрів безпеки. записи залишаються доступними, коли попередження змінюються.

settings-alert-notifications-events-update = Нова версія додатку

settings-alert-help-notifications-events-update = Виберіть попередження, коли доступна нова версія додатку.

settings-alert-notifications-toasts-enabled = Показувати спливні сповіщення

settings-alert-help-notifications-toasts-enabled = Показувати тимчасові сповіщення в застосунку. Індикатори перебігу та кнопки скасування залишаються доступними.

settings-alert-notifications-toasts-success = Підтвердження

settings-alert-help-notifications-toasts-success = Показувати підтвердження успішних дій.

settings-alert-notifications-toasts-info = Інформація

settings-alert-help-notifications-toasts-info = Показувати інформаційні сповіщення.

settings-alert-notifications-toasts-warning = Попередження

settings-alert-help-notifications-toasts-warning = Показувати тимчасові попередження.

settings-alert-notifications-toasts-error = Помилки

settings-alert-help-notifications-toasts-error = Показувати тимчасові сповіщення про помилки. Помилки залишаються видимими у відповідних розділах.

settings-alert-notifications-toasts-duration-seconds = Тривалість показу

settings-alert-help-notifications-toasts-duration-seconds = Типова тривалість показу звичайних сповіщень у секундах. Дії з обмеженням часу зберігають власні строки.

settings-alert-notifications-toasts-limit = Максимум видимих сповіщень

settings-alert-help-notifications-toasts-limit = Максимальна кількість звичайних сповіщень, видимих одночасно (1–8).

settings-alert-notifications-toasts-swipe = Свіпель для відставки

settings-alert-help-notifications-toasts-swipe = Закривати сповіщення горизонтальним рухом пальця або стилуса.

settings-alert-offline-request-persistence = Пропонуємо постійне зберігання браузера

settings-alert-help-offline-request-persistence = Коли зашифрована офлайн-пошта вводиться в експлуатацію, пропонується запит на перебільшення браузера, щоб захистити кеш від автоматичного вилучення.

settings-alert-notifications-incoming-folders = Вибрані аларми

settings-alert-help-notifications-incoming-folders = Ідентифікатори папки включаються, коли використовується вибраний діапазон папки.

settings-alert-notifications-incoming-muted-folders = Мутаційні папки

settings-alert-help-notifications-incoming-muted-folders = Ніколи не попереджайте про повідомлення в цих папках, в тому числі, коли правила повідомлення відповідає.

settings-alert-channels-title = Новий канал по електронній пошті

settings-alert-events-title = Інші події повідомлення

settings-alert-toasts-title = Поява та поведінка туалету

settings-alert-folder-help = Змінені папки беруть пріоритет. Змінюючи змінені правила, всі нові поштові канали вимкнені. Послання, планові та обробки завжди виключаються.

settings-alert-scope-received = Всі отримані папки

settings-alert-scope-inbox = Вхідний коробка тільки

settings-alert-scope-selected = Вибрані папки

settings-alert-mode-none = Не попереджати

settings-alert-mode-toast = Внутрішній тост

settings-alert-mode-native = Народительська інформація

settings-alert-mode-both = Тост і інтимне повідомлення

settings-alert-folders-title = Повідомлення про папку

settings-storage-offer = Захистити офлайн-поштову кеш цього пристрою від автоматичного видалення браузера?

settings-storage-request = Запросити постійне сховище

settings-storage-granted = Постійне зберігання надано для цього сайту.

settings-storage-refused = Браузер не надає терміності. прихований пошта може бути вимкнений; ви можете відступити в налаштуваннях.

settings-storage-quota = Завантажити браузер: { $used } Використовується з { $quota } доступні на цьому сайті.

settings-storage-quota-help = Браузер контролює квоту і може надати стійкість без показу діалогу. стійкість не забирає додаткового місця на диску. каш-бюджет застосовується до цього пристрою; пов'язані поштові коробки діляться зберіганням сайту.

settings-storage-budget-warning = Бюджет конфігурації кеші перевищує оцінювану квоту браузера. браузер може відмовитися від додаткових кеш-даних.

settings-alert-new-update = На даний момент доступна нова версія додатку.

settings-alert-new-security = Новий сигнал про безпеку потребує вашої уваги.

settings-alert-tab-mail = Новий пошта

settings-alert-tab-events = Події та тости

settings-alert-tab-browser = Браузер & зберігання

settings-alert-tab-quiet = Тихи часи та правила

settings-alert-manage-rules = Правила управління повідомленням

settings-alert-back = Повернення до повідомлень

settings-alert-rule-intro = Зв'язок тексту в ім'я відправника, предмета або папки. Зв'язок мут правила приймають пріоритет. Правила зберігаються тільки після валидації.

settings-alert-rule-empty = Додайте правило, щоб змінити відповідний лист або виражено дозволити його в межах вибраних папок.

settings-alert-rule-editor = Правила повідомлення

settings-alert-rule-name = Назва (за винятком вибору)

settings-alert-rule-invalid = Введіть відповідний текст (до 256 символів) і ім'я до 128 символів.

settings-alert-rule-deleted = Правила повідомлення видалена.

settings-alert-background-scope = Повідомлення про папки або папки, що перекриваються, оцінюються, поки Mailwoman відкритий. Повідомлення про систему фону без контенту пригнічуються для цих стовпів, тому вони не можуть прорватися вашим умовам.

settings-alert-notifications-incoming-only-matching-rules = Повідомлення про відповідні правила

settings-alert-help-notifications-incoming-only-matching-rules = Повідомляйте тільки пошту, що відповідає правилу Notify. Пов'язок з м'якими правилами, м'якими часами і м'якими папками все ще приділяє пріоритет.

smart-archive-option-strategy-ai-context = АІ з контекстом повідомлення (необхідно дозволу асистента; завжди переглянуто)

smart-archive-historyDays = Історія віку в дні

smart-archive-historyDays-help = Пошук тільки цього багатоденного історії в кожному вигідному папці. нуль шукає всі дати. Максимальна: 36,500 днів.

smart-archive-history-per-folder = Максимальна історія повідомлень за папкою

smart-archive-history-per-folder-help = Перевірка до 10–100,000 Нещодавні історії записуються самостійно в кожному вигідному папці. За замовчуванням: 1,000 За папкою Тільки метадані зафіксовані; сканування впалих або недоступних папок вимагає перегляду.

cache-persistLists = Зберігайте списки повідомлень в цьому браузері

cache-persistLists-help = За замовчуванням активовано. зберігати зашифровані папки та перелік пошуку метадані між відвідуваннями, в межах обмежень розміру кеші. Повідомлення тіла використовують їх окремі налаштування зберігання. Вимкнення цього очищає збережені списки для поточного облікового запису.

cache-listRetentionSeconds = Затримка списку повідомлень (втори)

cache-listRetentionSeconds-help = Зберігайте збережені списки протягом 30 днів за замовчуванням. виберіть з однієї години до трьох років. списки відновлюються, коли вони відкриті; вичерпні знімки відключаються.

cache-deltaUpdates = Реформування списків за допомогою змін

cache-deltaUpdates-help = Поновлення збережених запитів і зміна повідомлень статей і зміна заголовків завантаження. Непідтримлені або закінчені зміни статей викликають повне оновлення.

smart-archive-rules = Правила збереження архіву

smart-archive-rules-help = Правила перевіряються в порядку. Всі критерії повинні відповідати, ігноруючи письмовий випадок. Правила застосовуються тільки до зазначеної пошти та джерела зберігання. Критерії тіла використовують повний орган, ніколи його перегляд, і можуть вимагати перегляду.

smart-archive-rules-invalid = Введіть поштову скриньку, джерело зберігання та щонайменше один дійсний критерій відповідності. Правила скидання не можуть мати призначення. Дозволяється до 100 унікальних правил.

smart-archive-rule-enabled = Увімкнено

smart-archive-rule-edit = Змінити правило

smart-archive-rule-up = Повернути правила

smart-archive-rule-down = Зверніть правила вниз

smart-archive-rule-remove = Зняти правила

smart-archive-rule-add = Додати правило

smart-archive-rule-accountId = Mailbox ID облікового запису

smart-archive-rule-storageAuthority = Складовий джерело

smart-archive-rule-sender = Точний адрес відправника

smart-archive-rule-senderDomain = Доменний домен

smart-archive-rule-subjectContains = Тема містить

smart-archive-rule-bodyContains = Повний текст тіла містить

smart-archive-rule-folderId = ID папки призначення (лише в архіві)

smart-archive-rule-action = Дія

smart-archive-rule-archive = Архів до папки

smart-archive-rule-skip = Скіп Архів

smart-archive-rule-save-help = Нові правила встановлюються першим.Редагування зберігає поточний пріоритет.Порожні критерії ігноруються.Підтримка використовує буквальний текст, без регулярних виразів.Поштова скринька і джерело зберігання залишаються чіткими при редагуванні.

smart-archive-rule-save = Перше правило зберегти

smart-archive-rule-cancel = Відмінити редагування

settings-mailing-lists-title = Запишіть поштові списки

settings-mailing-lists-help = Списки, що зустрічаються в повідомленнях, які ви відкрили. Переглянути збережені відправники-постачальні накази перед вживанням дій; це не прямий каталог підписів.

settings-mailing-lists-private = Збережено приватно в шифрованому складі цього браузера, коли він доступний; не синхронізовано з іншими пристроями.

settings-mailing-lists-session = Приватне зберігання браузера в даний час недоступне.

settings-mailing-lists-search = Пошук пам'яті списки

settings-mailing-lists-empty = Не згадується список матчів.

settings-mailing-lists-manage = Керування

settings-mailing-lists-forget = Забути

settings-mailing-lists-requested = Заявка на відмову від підписки; статус доставки не підтверджений

settings-mailing-lists-still-receiving = Повідомлення, отримане після запиту про відмову від підписки

settings-mailing-lists-observed = Переглянути в електронній пошті; статус підписки невизначений

settings-mailing-lists-kept = КЕПТ СІДЕНТ

settings-mailing-lists-subscribe = Підписання (посилання на передачу)

cache-help-browser-storage = Зберігайте відвідувані папки та пошуки готові до відкриття. Списки повідомлень шифруються і зберігаються в цьому браузері протягом 30 днів за замовчуванням, в межах вхідних і байт-меж. Відкриті тіла залишаються в сесійній пам'яті, якщо не буде включено нескінченне зберігання. Перезавантаження ніколи не відзначає повідомлення читати або завантажувати віддалені зображення.

cache-retention-indefinite-help = За замовчуванням вимкніть. Зберігайте відкриті тіла повідомлення в зашифрованому браузері зберігання без вікової лінії. Збережені списки також ігнорують свій час зберігання, поки їх окремий переміщення зберігання є включеним. Звертаючи це вимкніть збережені тіла і відновлює ліміт зберігання списку. Збережений поштовий лист видаляє обидва. Придатки не завантажуються для офлайн використання.

smart-archive-rule-save-existing = Зберегти правило

settings-compose-writing-background = Тло під час написання
settings-compose-writing-background-help = Виберіть тло, яке буде видно під час написання чернетки.
settings-compose-writing-background-theme = За темою застосунку
settings-compose-writing-background-light = Світле
settings-compose-writing-background-dark = Темне

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
settings-compose-auto-pairs = Розставте парні розділові знаки

settings-compose-auto-pairs-help = Автоматично закривайте лапки, дужки, дужки та дужки під час введення.

settings-compose-continue-lists = Продовжити списки натиснувши Enter

settings-compose-continue-lists-help = Почніть наступний елемент списку, натиснувши Enter.

settings-compose-focus-on-typing = Зосередьтеся на повідомленні під час введення

settings-compose-focus-on-typing-help = Приховайте заголовки композитора та елементи керування робочою областю під час написання. Прокрутіть угору, щоб повернути їх.

settings-compose-formatting-context-menu = Показати форматування при натисканні правою кнопкою миші

settings-compose-formatting-context-menu-help = Відкрийте дії редагування та форматування тексту з контекстного меню композитора.

settings-compose-letter-layout = Використовувати розкладку літер за замовчуванням

settings-compose-letter-layout-help = Центруйте нові форматовані текстові повідомлення в таблиці, яка підходить для менших екранів. Звичайний текст залишається без змін.

settings-compose-letter-width = Максимальна ширина літери (px)

settings-compose-letter-width-help = Виберіть ширину від 320 до 960 пікселів. За замовчуванням 600.

settings-compose-office-shortcuts = Використовуйте ярлики форматування в стилі Office

settings-compose-office-shortcuts-help = Використовуйте такі комбінації клавіш, як Ctrl+B, Ctrl+I та Ctrl+U у форматованому тексті.

settings-kbd-action-closeAllTabs = Закрийте всі вкладки робочої області

settings-kbd-action-closeOtherTabs = Закрийте інші вкладки робочої області

settings-kbd-action-closeTab = Закрити вкладку поточної робочої області

settings-reply-all-exclude-own = Виключити мої адреси з відповіді всім

settings-reply-all-exclude-own-help = Не вказуйте цю адресу поштової скриньки, її збережені ідентифікатори відправника та їхні плюсові псевдоніми, коли відповідаєте всім.
settings-mail-feature-showRibbonSidebarCompose = Показувати «Написати» на бічній панелі в режимі стрічки
settings-mail-feature-showRibbonSidebarCompose-help = Додає кнопку на бічну панель, не змінюючи стрічку.
settings-mail-feature-showRibbonSidebarCreateFolder = Показувати «Створити теку» на бічній панелі в режимі стрічки
settings-mail-feature-showRibbonSidebarCreateFolder-help = Додає кнопку на бічну панель, не змінюючи стрічку.
settings-mail-feature-showRibbonSidebarSettings = Показувати «Налаштування» на бічній панелі в режимі стрічки
settings-mail-feature-showRibbonSidebarSettings-help = Додає кнопку на бічну панель, не змінюючи стрічку.
settings-mail-feature-showRibbonSidebarLogout = Показувати «Вийти» на бічній панелі в режимі стрічки
settings-mail-feature-showRibbonSidebarLogout-help = Додає кнопку на бічну панель, не змінюючи стрічку.

settings-shortcuts-record = Записати сполучення клавіш
settings-shortcuts-listening = Натисніть сполучення клавіш. Esc скасовує запис.
settings-shortcuts-preset = Використати попереднє налаштування
settings-shortcuts-disabled = Вимкнути сполучення клавіш
settings-shortcuts-unassigned = Не призначено
settings-shortcuts-conflict-with = Також використовується для дій { $actions }.
settings-recipient-autocomplete = Автодоповнення одержувачів
settings-recipient-autocomplete-help = Показувати підказки під час введення в полях «Кому», «Копія» та «Прихована копія».
settings-suggest-sent-recipients = Включати останніх одержувачів
settings-suggest-sent-recipients-help = Використовувати адреси з надісланих листів. Вимкнення видаляє останні підказки та зберігає контакти.
