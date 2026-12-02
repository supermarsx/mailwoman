# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = ШІ-помічник
assist-admin-intro = ШІ-асистент надсилає вміст пошти на налаштовану тут кінцеву точку ШІ, коли користувач використовує один з його інструментів: чернетку — для інструментів письма, тему й попередній перегляд відкритого повідомлення — для чату, а для семантичного пошуку — текст запиту та тему й текст деяких результатів. Поки автоматичні мітки надано, тема й попередній перегляд кожного повідомлення, яке відкриває користувач, надсилаються під час кожного відкриття без запиту користувача. Він не може надсилати, видаляти чи приймати пошту. Наскрізно зашифрований вміст і вкладення не передаються, якщо ви не дозволите це нижче.
assist-admin-load-unreadable = Не вдається прочитати збережену конфігурацію ШІ-помічника: її ключ API не відкривається ключем цього сервера (MW_SERVER_KEY). Її збережено з іншим ключем або змінено. ШІ-помічник вимкнений. Заповніть форму, зокрема ключ API, і збережіть, щоб замінити її.
assist-admin-load-error = Не вдалося завантажити конфігурацію ШІ-помічника. Збереження вимкнено, щоб не перезаписати збережену конфігурацію.
assist-admin-status-running = ШІ-помічник працює. Запити надходять до { $host }.
assist-admin-status-running-pending = ШІ-помічник працює з конфігурацією, з якою запустився сервер. Збережені зміни наберуть чинності після перезапуску сервера.
assist-admin-status-off = ШІ-помічник вимкнений. Усі запити до ШІ-помічника відхиляються.
assist-admin-status-pending = ШІ-помічник не працює. Збережена конфігурація набере чинності після перезапуску сервера.
assist-admin-status-local-program-not-allowed = ШІ-помічник не працює. Налаштованої програми { $program } немає в MW_ASSIST_LOCAL_PROGRAMS на сервері, тому сервер її не запустив.
assist-admin-status-no-endpoint = ШІ-помічник увімкнений, але не працює, бо не налаштовано придатної кінцевої точки.
assist-admin-stop = Зупинити ШІ-помічника зараз
assist-admin-stop-note = Зупинка діє негайно для всіх користувачів і зберігається після перезапусків.
assist-admin-resume = Увімкнути ШІ-помічника
assist-admin-resume-note = Якщо сервер запустився з вимкненим ШІ-помічником, увімкнення набере чинності після перезапуску сервера.
assist-admin-kill-error = Не вдалося змінити стан увімкнення ШІ-помічника.
assist-admin-endpoint = Кінцева точка
assist-admin-endpoint-note = До цієї кінцевої точки звертається сервер; браузери — ніколи. Зміни наберуть чинності після перезапуску сервера.
assist-admin-kind = Тип кінцевої точки
assist-admin-kind-none = Немає
assist-admin-kind-open-ai-compatible = Сумісна з OpenAI
assist-admin-kind-anthropic = Антропний
assist-admin-kind-local-process = Локальна програма
assist-admin-local-program-enable = Щоб ШІ-помічник запускав програму на цьому сервері, задайте в MW_ASSIST_LOCAL_PROGRAMS абсолютний шлях до програми там, де запускається сервер (кілька шляхів розділяйте комами), потім перезапустіть сервер.
assist-admin-local-program-note = Сервер запускає цю програму для кожного запиту до ШІ-помічника і передає їй запит через стандартний вхід, зокрема текст повідомлення, вибраний користувачем. Відповідь він читає зі стандартного виходу програми. Можна вибрати лише програми, перелічені в MW_ASSIST_LOCAL_PROGRAMS на сервері.
assist-admin-local-program = Програма
assist-admin-local-program-unlisted = { $program } (не в списку)
assist-admin-local-program-unlisted-note = Цієї програми немає в MW_ASSIST_LOCAL_PROGRAMS, тому сервер її не запускає і не прийме її під час збереження. Виберіть програму зі списку або інший тип кінцевої точки.
assist-admin-local-program-required = Виберіть програму для запуску.
assist-admin-local-args = Аргументи, по одному в рядку
assist-admin-local-args-note = Кожен рядок передається програмі як один аргумент. Оболонка не використовується.
assist-admin-base-url = Базовий URL
assist-admin-base-url-required = Введіть базовий URL кінцевої точки, що починається з http:// або https://.
assist-admin-api-key = Ключ API
assist-admin-api-key-stored = Ключ збережено. Сервер більше його не показує.
assist-admin-api-key-replace = Замінити ключ API
assist-admin-api-key-replace-placeholder = Залиште порожнім, щоб зберегти наявний ключ
assist-admin-api-key-remove = Вилучити збережений ключ
assist-admin-api-key-keep = Зберегти наявний ключ
assist-admin-api-key-remove-pending = Збережений ключ буде вилучено під час збереження.
assist-admin-chat-model = Модель для чату
assist-admin-embed-model = Модель вбудовувань
assist-admin-stt-model = Модель розпізнавання мовлення
assist-admin-model = Модель
assist-admin-anthropic-version = Версія API
assist-admin-max-tokens = Максимум токенів у відповіді
assist-admin-default-placeholder = Типове значення сервера
assist-admin-grants = Можливості
assist-admin-grants-note = Можна використовувати лише позначені тут можливості.
assist-admin-cap-summarize = Підсумовування
assist-admin-cap-draft = Чернетки та переписування
assist-admin-cap-grammar = Граматика
assist-admin-cap-dictation = Диктування
assist-admin-cap-search-semantic = Семантичний пошук
assist-admin-cap-auto-tag = Автоматичні мітки
assist-admin-cap-recap = Огляд
assist-admin-cap-assistant = Чат із ШІ-помічником
assist-admin-ceilings = Обмеження даних
assist-admin-ceilings-note = Ці обмеження застосовуються до кожного запиту незалежно від можливості.
assist-admin-accounts = Ідентифікатори облікових записів, пошту яких можна надсилати, по одному в рядку
assist-admin-accounts-note = Якщо жодного облікового запису не вказано, вміст пошти до кінцевої точки не надсилається.
assist-admin-folders = Ідентифікатори тек, якими обмежити надсилання, по одному в рядку
assist-admin-folders-note = Якщо жодної теки не вказано, дозволено всі теки перелічених облікових записів.
assist-admin-allow-e2ee = Дозволити надсилання наскрізно зашифрованого вмісту
assist-admin-allow-attachments = Дозволити надсилання вкладень
assist-admin-save = Зберегти конфігурацію
assist-admin-saved = Збережено.
assist-admin-saved-pending = Збережено. Зміна набере чинності після перезапуску сервера.
assist-admin-save-error = Конфігурацію не збережено.
assist-admin-save-not-allowed = Конфігурацію не збережено, бо сервер не дозволяє цю програму. Можна використовувати лише програми, перелічені в MW_ASSIST_LOCAL_PROGRAMS.

assist-admin-unavailable = цей сервер не надає налаштувань ШІ-помічника.
assist-admin-off = Вимкнено
assist-admin-kind-help = Куди сервер надсилає запити ШІ-помічника; «Немає» вимикає кінцеву точку, не зупиняючи помічника.
assist-admin-kind-help-no-local = Куди сервер надсилає запити ШІ-помічника. Локальну програму можна вибрати, коли MW_ASSIST_LOCAL_PROGRAMS перелічує хоча б одну під час запуску сервера.
assist-admin-base-url-help = Адреса API кінцевої точки; обов’язкова для OpenAI-сумісної кінцевої точки, необов’язкова для Anthropic.
assist-admin-api-key-help = Лише для запису: сервер зберігає його в запечатаному вигляді й більше не показує; зміна типу або базового URL вилучає збережений ключ.
assist-admin-chat-model-help = Модель, що використовується для підсумків, чернеток і чату; порожнє значення означає типову модель сервера.
assist-admin-embed-model-help = Модель, що використовується для семантичного пошуку; порожнє значення означає типову модель сервера.
assist-admin-stt-model-help = Модель, що використовується для диктування; порожнє значення означає типову модель сервера.
assist-admin-model-help = Модель Anthropic; порожнє значення означає типову модель сервера.
assist-admin-anthropic-version-help = Заголовок anthropic-version, що надсилається з кожним запитом; порожнє значення означає типове значення сервера.
assist-admin-max-tokens-help = Максимальна довжина запитуваної відповіді; порожнє значення означає типове значення сервера.
assist-admin-local-args-label = Аргументи
assist-admin-accounts-label = Ідентифікатори облікових записів, пошта яких може надсилатися
assist-admin-accounts-none = Немає облікових записів: вміст пошти не надсилається.
assist-admin-folders-label = Ідентифікатори тек, якими обмежити надсилання
assist-admin-folders-none = Немає тек: усі теки перелічених облікових записів.
assist-admin-allow-e2ee-help = Якщо вимкнено, вміст із наскрізним шифруванням не включається в жоден запит.
assist-admin-allow-attachments-help = Якщо вимкнено, вкладення не включаються в жоден запит.
assist-admin-rate-heading = Обмеження частоти
assist-admin-rate-group-help = Запитів за хвилину, які кожен обліковий запис може надіслати на кінцеву точку ШІ-асистента; семантичний пошук може рахуватися як до 33 запитів. Сервер читає це значення під час запуску; якщо задано MW_ASSIST_RATE_LIMIT_PER_MIN, вона має пріоритет.
assist-admin-rate-unavailable = Цей сервер поки не надає обмеження частоти в консолі; його задають через MW_ASSIST_RATE_LIMIT_PER_MIN під час запуску сервера.
assist-admin-rate-limit = Запитів на хвилину
assist-admin-rate-limit-help = 0 означає відсутність обмеження. Не більше 10000.
assist-admin-rate-none = 0 (без обмеження)
assist-admin-stop-title = Зупинити ШІ-помічника для всіх?
assist-admin-stop-body = Відтепер кожен запит ШІ-помічника відхилятиметься для всіх користувачів, доки його не буде ввімкнено знову. Конфігурацію збережено.
assist-admin-stopped-done = ШІ-помічника зупинено.
assist-admin-resumed-done = ШІ-помічника ввімкнено.
assist-profiles-title = Профілі постачальників
assist-profiles-intro = Профіль — це одна кінцева точка постачальника ШІ, модель, API-ключ і параметри запитів. Призначте профіль усьому розгортанню, домену або окремому користувачу. Якщо профіль не призначено, використовується кінцева точка вище. Кожен запит профілю проходить перевірки вихідних адрес: профіль не може звернутися до приватної чи локальної адреси, доки цю адресу не дозволено нижче.
assist-profiles-loading = Завантаження профілів…
assist-profiles-empty = Профілів поки немає.
assist-profiles-col-name = Назва
assist-profiles-col-provider = Постачальник
assist-profiles-col-endpoint = Кінцева точка
assist-profiles-col-model = Модель
assist-profiles-col-key = API-ключ
assist-profiles-col-egress = Доступ до адрес
assist-profiles-col-actions = Дії
assist-profiles-key-stored = Збережено
assist-profiles-key-none = Немає
assist-profiles-egress-granted = Локальну адресу дозволено
assist-profiles-egress-public = Лише публічні адреси
assist-profiles-test = Перевірити профіль
assist-profiles-test-running = Перевірка…
assist-profiles-test-ok-in = Відповідь отримано за { $duration }.
assist-profiles-test-failed-after = Збій через { $duration }: { $reason } { $detail }
assist-profiles-edit = Змінити
assist-profiles-delete = Видалити
assist-profiles-delete-confirm = Видалити { $name }? Користувачі з цим профілем втратять ШІ-помічника, доки їм не призначать інший профіль.
assist-profiles-cancel = Скасувати
assist-profiles-add = Додати профіль
assist-profiles-new-title = Новий профіль
assist-profiles-edit-title = Змінити: { $name }
assist-profiles-preset = Шаблон
assist-profiles-verified-mock = Перевірено на локальній імітації цього формату запитів, а не на чинній службі постачальника.
assist-profiles-unverified = Не перевірено. Уточніть у постачальника кінцеву точку й назву моделі, потім натисніть «Перевірити профіль».
assist-profiles-name = Назва
assist-profiles-endpoint = URL кінцевої точки
assist-profiles-needs-grant = Ця кінцева точка розташована на цій машині або в локальній мережі. Запити до { $destination } відхиляються, доки її не буде дозволено в розділі «Локальні кінцеві точки».
assist-profiles-model = Модель
assist-profiles-api-key = API-ключ
assist-profiles-key-stored-help = Ключ збережено. Залиште поле порожнім, щоб зберегти його, або введіть новий ключ, щоб замінити. Збережений ключ ніколи не показується.
assist-profiles-remove-key = Вилучити збережений ключ
assist-profiles-options = Параметри запитів
assist-profiles-options-help = Залиште поле порожнім, щоб використати типове значення постачальника. Обмеження часу охоплює весь запит, від з’єднання до останнього слова відповіді; типово 60000 мс.
assist-profiles-max-tokens = Максимум токенів відповіді
assist-profiles-temperature = Температура (від 0 до 2)
assist-profiles-timeout = Обмеження часу (мс)
assist-profiles-save = Зберегти профіль
assist-profiles-assign-title = Хто який профіль використовує
assist-profiles-assign-help = Значення для користувача важливіше за значення для його домену, а те важливіше за типове значення розгортання, якщо тільки ширше значення не заблоковано. Користувач із профілем, якого більше немає, залишається без ШІ-помічника; його запити нікуди більше не надсилаються.
assist-profiles-assign-unavailable = Цей сервер поки не підтримує призначення профілів.
assist-profiles-default = Типовий для розгортання
assist-profiles-default-none = Немає (використовувати кінцеву точку вище)
assist-profiles-default-lock = Заблоковано: домени й користувачі не можуть використовувати інший профіль
assist-profiles-default-save = Зберегти типове значення
assist-profiles-default-saved = Типове значення розгортання збережено.
assist-profiles-assign-ids = Ідентифікатори профілів для таблиць нижче: { $ids }
assist-profiles-assign-label = Профіль постачальника ШІ
assist-profiles-by-domain = За доменами
assist-profiles-by-user = За користувачами
assist-profiles-grants-title = Локальні кінцеві точки
assist-profiles-grants-help = Профіль може звертатися до адреси замикання на себе або локальної мережі (Ollama, LM Studio, vLLM) лише якщо його точні хост і порт указано тут. Адреси link-local і метаданих хмари дозволити не можна ніколи. Для додавання чи вилучення потрібно підтвердити, що це ви.
assist-profiles-grants-empty = Локальних кінцевих точок не дозволено.
assist-profiles-grant-destination = Хост і порт
assist-profiles-grant-note = Примітка
assist-profiles-grant-add = Дозволити
assist-profiles-grant-remove = Вилучити { $destination }
assist-profiles-error-egress-refused = адресу не дозволено (дозвольте її в розділі «Локальні кінцеві точки», якщо вона ваша)
assist-profiles-error-timeout = минуло обмеження часу
assist-profiles-error-connect = не вдалося встановити з’єднання
assist-profiles-error-unauthorized = постачальник відхилив API-ключ
assist-profiles-error-not-found = кінцеву точку або модель не знайдено
assist-profiles-error-rate-limited = досягнуто обмеження частоти запитів постачальника
assist-profiles-error-rejected = постачальник відхилив запит
assist-profiles-error-upstream = постачальник повідомив про помилку
assist-profiles-error-bad-response = відповідь не відповідає очікуваному формату
assist-profiles-error-declined = постачальник відмовився відповідати
assist-profiles-error-unsupported = цей профіль не може цього зробити

assist-profiles-tab-profiles = Профілі постачальників

assist-profiles-tab-assignments = Користувачі та доменні завдання

assist-profiles-tab-limits = Політика користувачів та обмеження

assist-profiles-tab-egress = Локальні кінцеві точки

assist-user-profiles-title = Співвідношення користувачів з профілями постачальника

assist-user-profiles-help = Виберіть користувач і профіль провайдера. Розпорядження і доменні замки все ще застосовуються. Видалити завдання, щоб успадкувати вибір розпорядження або домену.

assist-user-limits-title = Запит на користувача та обмеження токенів

assist-user-limits-help = Визначте індивідуальні політики використання для користувача. ці обмеження і обмеження профілю спільного провайдера застосовуються. Розпорядження і доменні блоки залишаються авторитетними.

assist-user-directory-unavailable = Користувач-директор не доступний з вашим поточним дозволом. Введіть точний ідентифікатор облікового запису, якщо вам дозволено керувати його налаштуваннями.

assist-policy-user = Користувач облікового запису

assist-policy-profile = Провайдер профіль

assist-policy-locked = Розпорядження або доменний замок контролює цю політику користувача. змінюйте цю політику, перш ніж зберегти користувача.

assist-profile-missing = Профіль не вистачає ({ $id })

assist-profile-selection-invalid = Виберіть доступний профіль або кінцеву точку розширення.

assist-user-policy-saved = Забезпечити політику для { $user }.

assist-user-policy-removed = Видалення перевищення для { $user }.

assist-user-policy-save = Забезпечити політика користувача

assist-user-policy-remove = Зняти надлишок

assist-user-policy-remove-title = Видаляється надлишок для { $user }?

assist-user-policy-remove-help = Користувач успадковує політика розміщення або доменної політики. їхні дані поштової скриньки не змінюються.

assist-user-policy-empty = Індивідуальних перебільшень користувача не зберігаються.

assist-user-limits-summary = Індивідуальні запити та політика токену

assist-profile-include-usage = Заява про використання поточного токену

assist-profile-include-usage-help = Увімкніть тільки тоді, коли цей провайдер підтримує OpenAI stream_options.include_usage. Провайдер-репортаж рахунки замінюють оцінені бронювання після повного відповіді.

assist-profile-discover-models = Визначення моделей

assist-profile-discover-models-help = Читайте ідентифікатори моделі за допомогою кінцевої точки цього збереженого профілю та збереженого ключа. Зберегти зміни кінцевої точки спочатку. Ви завжди можете ввести модель вручну.

assist-profile-capabilities = Прес-тести з можливості: { $capabilities }

assist-profile-documentation = Документація провайдера

assist-profile-transcription-model = Модель диктації (опціональна)

assist-profile-transcription-help = Налаштуйте тільки тоді, коли провайдер підтримує аудіо/транскрипції, які сумісні з OpenAI. API Anthropic Messages не надає диктації.

assist-profile-api-version = Актуальна версія Azure API (опціональна)

assist-profile-anthropic-version = Антропна версія API (опціональна)

assist-profile-auth-mode = аутентифікація та розрахунки

assist-profile-auth-api = Ключ API / місцевий кінцевий пункт

assist-profile-subscription-help = Використовує не змінений офіційний клієнт, затверджений адміністратором. Кожен профіль пов'язаний з одним обліковим записом з ізольованими акредитаціями; що користувач підключає свою власну підписку в налаштуваннях AI. Не використовується падіння рахунків API.

assist-profile-subscription-program = Дозволено клієнт виконавчий (абсолютний шлях)

assist-profile-subscription-home = Приватний резиденційний база каталог (абсолютний шлях)

assist-profile-subscription-owner = Підписання власника облікового запису ID

assist-profiles-tab-statistics = Статистика
