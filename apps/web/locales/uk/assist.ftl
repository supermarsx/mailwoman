# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = ШІ-помічник
assist-heading = ШІ-помічник
assist-transcript-label = Розмова з ШІ-помічником
assist-proposed-action = Запропонована дія
assist-outbox-note = Це помістить повідомлення до теки «Вихідні». Нічого не буде надіслано, доки ви не підтвердите це там.
assist-review-outbox = Переглянути у «Вихідних»
assist-review = Переглянути
assist-empty = Попросіть ШІ-помічника підсумувати, написати чернетку або щось знайти. Він може пропонувати дії, але ви завжди підтверджуєте їх самі.
assist-error = ШІ-помічник зараз не може відповісти.
assist-input-label = Повідомлення для ШІ-помічника
assist-input-placeholder = Запитайте ШІ-помічника…
assist-thinking = Обмірковування…
assist-ask = Запитати

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Допомога з текстом
assist-proofread-subject = Перевірити тему
assist-apply-subject = Застосувати до теми
assist-composer-toolbar = Інструменти редактора
assist-tool-grammar = Виправити граматику
assist-tool-rewrite = Переписати
assist-tool-tone = Змінити тон
assist-tool-translate = Перекласти
assist-toolarg-tone = Тон
assist-toolarg-translate = Мова
assist-tone-neutral = Нейтральний
assist-tone-friendly = Дружній
assist-tone-formal = Офіційний
assist-tone-concise = Стислий
assist-tone-assertive = Наполегливий
assist-busy = { $label }…
assist-composer-empty-error = Спочатку щось напишіть.
assist-composer-error = ШІ-помічник зараз не може цього виконати.
assist-composer-decrypted-withheld = Не надіслано ШІ-асистенту: ця чернетка може містити текст із зашифрованого повідомлення, а надсилати розшифрований вміст не дозволено.
assist-suggested-edit = Запропонована правка
assist-apply-draft = Застосувати до чернетки
assist-discard = Відкинути

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Запропоновані мітки
assist-apply-auto = Застосовувати автоматично
assist-apply-label = Застосувати { $label }
assist-remove-label = Прибрати { $label }
assist-apply = Застосувати
assist-undo = Скасувати

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Утримуйте, щоб диктувати
assist-dictate-stop = Зупинити диктування
assist-dictate-hold-text = Утримуйте, щоб диктувати
assist-dictate-listening = ● Слухаю…
assist-dictate-endpoint-note = Аудіо розшифровує кінцева точка вашого ШІ-помічника.
assist-dictate-err = Помилка диктування.
assist-transcribe-err = Не вдалося розшифрувати аудіо.
assist-mic-err = Мікрофон недоступний.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Семантичний пошук
assist-semantic-note = Текст запиту надсилається до кінцевої точки вашого ШІ-помічника для впорядкування за змістом.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Що може залишити цей пристрій
assist-left-1 = текст вибраного повідомлення (тема + вміст) для вибраної можливості
assist-left-2 = хост кінцевої точки, до якого його надіслано
assist-left-3 = ніколи: наскрізно зашифрований вміст (типово виключено)
assist-left-4 = ніколи: вкладення (типово виключено)
assist-left-5 = ніколи: ваші облікові дані чи інші облікові записи
assist-disclosure-off = ШІ-помічник вимкнений. Жоден вміст повідомлень не залишає цей пристрій.
assist-disclosure-sentence = Коли ви користуєтеся інструментом ШІ-помічника, текст вибраного повідомлення передається через проксі до { $host }. { $excl } Надсилання ніколи не автоматизоване — ви завжди підтверджуєте, перш ніж щось залишить теку «Вихідні».
assist-disclosure-excl-one = Він ніколи не надсилає { $a }.
assist-disclosure-excl-two = Він ніколи не надсилає { $a } або { $b }.
assist-disclosure-admin-allowed = Ваш адміністратор дозволив надсилати зашифрований вміст і вкладення.
assist-disclosure-autotag = Автоматичні мітки ввімкнено: щоразу, коли ви відкриваєте повідомлення, його тема й попередній перегляд надсилаються на { $host }, щоб запропонувати мітки, без жодного вибору з вашого боку.
assist-excluded-e2ee = наскрізно зашифрований вміст
assist-excluded-attachments = вкладення

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = ШІ-помічник

assist-settings-help = Виберіть, до чого може отримати доступ і запропонувати помічник. Всі дії вимагають перегляду. Адміністратор припускають дефекти і замки. Провайдерські профілі та потоки обміну даними керуються вашим адміністратором.

assist-setting-instructions = Інструкція асистентів

assist-setting-instructions-help = Ваші переваги для тонусу, робочого потоку та відповідей. До 8,000 І персонажі . Ці інструкції надсилаються до вашого конфігурованого постачальника.

assist-setting-includeMessageContext = Поділитися переглядом вибраних повідомлень

assist-setting-includeMessageContext-help = Дозвольте суб'єктам, відправникам та прогнозам вибрали для доступу до встановленого провайдера. Тела та прикріплення виключені з цього інтерфейсу.

assist-setting-contextLimit = Повідомлення за попередньою запитом

assist-setting-contextLimit-help = Обмеження кількості повідомлень, які відправляються за запитом, від 1 до 50.

assist-setting-historyLimit = Попередня статтяВідповідь на відповідь

assist-setting-historyLimit-help = Включити до 30 попередніх поворотів в межах одного і того ж облікового запису та папки. Zero перешкоджає історії. Clear chat видаляє історію цієї сесії.

assist-setting-allowSearch = Знайти і відкрити повідомлення

assist-setting-allowSearch-help = Подайте пошук повідомлень, відкрийте повідомлення та перечислюйте папки. Результати пошуку залишаються у вашій пошті, поки ви не вибираєте їх як контекст.

assist-setting-allowArchive = Де можна архівувати повідомлення

assist-setting-allowArchive-help = Дозволяється переглянуті архівні дії та стратегія контексту AI в Smart Archive. Недостатня за дефолтом. І це завжди вимагає підтвердження.

assist-setting-allowSettings = Пропозиції про зміни в моїх налаштуваннях

assist-setting-allowSettings-help = Дозволяється переглянуті зміни до обмеженого набору переглядів, вигляду та переваг Smart Archive.Асистент не може надати собі дозволи або змінювати контроль безпеки.

assist-setting-allowIndexing = Пошук пошти Mailbox

assist-setting-allowIndexing-help = Дозволяється підтверджена реконструкція локального пошукового індексу цього поштового ящика в режимі двигуна. Це може зайняти час; це не піднімає електронну пошту до провайдера інтелектуальної інтелекту або перебудує індекси інших користувачів.

assist-setting-allowTriggers = Правила автоматизації

assist-setting-allowTriggers-help = Використовуйте функціонування швидкості ручно або на вхідній пошті, поки робочий простір помічника відкритий. Результати є пропозиціями; виклики ніколи не застосовують дії автоматично.

assist-setting-archiveInstructions = Архівувати інструкції

assist-setting-archiveInstructions-help = Визначте, як ви організовуєте електронну пошту. Контекст стратегії інтелектуальної інтелекту поєднує ці інструкції з відповідними правилами відправника та попередніми повідомленнями. Дефальтні папки ніколи не є визначеними напрямками.

assist-setting-archiveRules = Правила домену та домену

assist-setting-archiveRules-help = Додайте інструкції для всіх відправників, один точний відправник або один точний домен.Правила, що відповідають дозволеним, застосовуються в порядку списку, після загальних інструкцій.

assist-setting-triggers = Правила автоматизації

assist-setting-triggers-help = Кожен випускник починається з порушення. Правила вхідної пошти працюють тільки тоді, коли цей робочий простір відкритий, в більшості разів на хладний. Якщо кілька зіграє вхід, перше доступне правило працює. Правила вхідної перерви, поки відповідь просувається. Дії завжди повинні бути переглянуті.

assist-archive-rule = Архіви правила

assist-rule-enabled = Увімкнено

assist-rule-match = Матч

assist-match-all = Всі відправники

assist-match-sender = Точний адрес відправника

assist-match-domain = Доменний домен

assist-rule-pattern = Адреса або домен

assist-rule-prompt = Інструкція

assist-remove-rule = Зняти правила

assist-add-archive-rule = Додати правила архівування

assist-rule-default-prompt = Переваги в папці, що використовується для пов'язаних повідомлень.

assist-trigger-name = Назва правила

assist-trigger-event = Коли бігати

assist-trigger-manual = Ручно бігати

assist-trigger-incoming = Новий лист приїжджає

assist-trigger-cooldown = Відстань між курсами (минути)

assist-add-trigger = Додати швидкий триггер

assist-trigger-default-name = Нове правило автоматизації

assist-trigger-default-prompt = Відновлюйте ці повідомлення і пропонуйте будь-які корисні наступні кроки.

assist-save-rules = Зберегти правила

assist-invalid-rules = Перевірте правила поля, унікальні ідентифікатори та обмеження перед тим, як заощадити.

assist-action-unavailable = Ця дія недоступна, порушена політикою або має недійсні параметри. Перевірте налаштування асистенту AI.

assist-action-completed = Заявки, які обробляються вашою поштовою скринькою. Перевірте список повідомлень для змін. Завершені архівні дії мають Undo-контроль.

assist-search-opened = Результати пошуку готові у вашій поштовховій скриньці. Виберіть повідомлення в контекстному пікеру, перш ніж поділитися ними з помічником.

assist-index-completed = Індекс реконструкції завершено: { $indexed } Індексувати повідомлення, { $failed } Невдача

assist-run-trigger = біг { $name }

assist-dismiss-result = Результати розриву

assist-review-action-title = Рецензія Асистент дії

assist-review-action-help = Перевірте інструмент і точні параметри нижче. підтвердження виконує цю дію за допомогою дозволів поштової скриньки. вміст електронної пошти може впливати на пропозиції; перевірити місце призначення і задіяні повідомлення.

assist-confirm-action = Повернення дії

assist-action-failed = Діяльність не могла бути завершена. вона може бути недоступною, заблокованою або належить до поштової скриньки, яка змінилася. Перевірте поштову скриньку перед відставкою.

assist-include-context = Вибір вибору ({ $count })

assist-clear-chat = Яскравий розмову

assist-stop = Заборона відповіді

assist-context-picker = Повідомлення про те, що ({ $count } Вибрані )

assist-context-picker-help = Виберіть теми та прогнози з поточного списку поштових ящиків або результатів пошуку. Вибираються тільки вибрані елементи. Тіла та прикріплення виключаються.

assist-tools-title = Доступні інструменти та дозволи

assist-tool-enabled = Дозволено з переглядом

assist-tool-disabled = Недостатність в установках

assist-setting-enabled = Дозволяється допомога

assist-setting-enabled-help = Вимкніть або вимкніть Помічник для поштової скриньки. Ви можете повернути його з Поява.

assist-enable-section = Асистент

assist-enable-help = Відверніть Помічник назад, щоб використовувати його і побачити його налаштування.

assist-index-status = Пошуковий індекс: { $documents } Документи / { $messages } Індексні повідомлення { $busy }

assist-index-busy = Відновлення відбувається.

assist-index-idle = Не буває відновлення.

assist-tool-drafts-create = Створення проекту для перегляду

assist-tool-mail-search = Пошук повідомлень

assist-tool-mail-read = Відкрийте повідомлення

assist-tool-folders-list = Список моїх паперів

assist-tool-mail-archive = Архів Повідомлення

assist-tool-mail-smartArchive = Smart Archive Повідомлення

assist-tool-settings-list = Показати підтримувані переваги

assist-tool-settings-set = Змінюйте перевагу

assist-tool-index-status = Перевірте наш пошуковий індекс

assist-tool-index-rebuild = Зробити свій пошуковий індекс

assist-tool-triggers-list = Показати мої швидкі триггер

assist-tool-triggers-run = Завантажити швидкий трейлер

assist-review-messages = Повідомлення, що впливають на: { $count }

assist-review-current-value = Теперішня вартість: { $value }

assist-review-new-value = Нові цінності : { $value }

assist-review-draft-help = Це відкриває проект у композиторі. переглянути отриманих і вміст перед відправкою.

assist-review-parameters = Точні параметри дії

assist-share-result = Продовжуйте з цими результатами

assist-share-result-help = Продовжуйте поділяти ці результати з вашим конфігурованим провайдером. Результати пошуку та повідомлення включають обмежені теми, відправники та перегляди. Ніяких додаткових дій не відбувається без перегляду.

assist-trigger-wait = Цей вибуховий засіб чекає на його мінімальний інтервал або на теперішній відповідь, щоб завершити. спробуйте знову пізніше.

assist-turn-context = Контекстні елементи, вибрані для цього повороту: { $count }

assist-turn-disclosure = Що було поділено на цю відповідь

assist-turn-withheld = Залишився через ворота

assist-tab-general = Чат і конфіденційність

assist-tab-permissions = Що може зробити

assist-tab-archive = Архіви

assist-tab-admin-policy = Політика експлуатації

assist-tab-profiles = Провайдери, завдання та обмеження

assist-limits-title = Запит і токен бюджетів

assist-limits-help = Zero означає не обмежений. П'ять годин вікна використовують фіксовані UTC букет; тижні відновлюються понеділок о 00:00 UTC. Обидві профілі і обмеження користувача застосовуються. Токенти включають вхід і вихід. Заявки резервують оцінений вхід плюс планова відповідний дозвіл; відсутній користування постачальником або занедбані потоки зберігають цю резерву. Офіційні клієнти підписки не виконують відповідний крок: зазначається, що надлишок завантажується пізніше і може перевищувати бюджет. Ці бюджети відокремлюються від постачальників підписки дозвіл.

assist-limits-invalid = Перевірте цілісні запити та обмеження токенів та позитивний обсяг виходу.

assist-limit-requestsPerMinute = Запитів на хвилину

assist-limit-requestsPer5h = Заявки на 5 годин

assist-limit-requestsPerWeek = Заявки на тиждень

assist-limit-tokensPer5h = Чат токенів за 5 годин

assist-limit-tokensPerWeek = Чат токенів на тиждень

assist-limit-maxOutputTokens = Максимальний обсяг відгуків за відповідь

assist-usage-title = Профіль та використання

assist-usage-refresh = Реформування використання

assist-usage-unavailable = Використання не може бути завантажено для цієї поштової скриньки.

assist-usage-profile = Призначений профіль: { $profile }

assist-usage-deployment = Типовий для розгортання

assist-usage-unlimited = Без обмежень

assist-usage-assist-requests-minute = Запрошуємо на цю хвилину: { $used } / { $limit }Резервація { $reset }.

assist-usage-assist-requests-fivehour = Запрошуємо до 5 годин: { $used } / { $limit }Резервація { $reset }.

assist-usage-assist-requests-week = Запрошення на цьому тижні: { $used } / { $limit }Резервація { $reset }.

assist-usage-assist-tokens-fivehour = Токенти, які використовуються або забронюються в цьому 5-годинному вікні: { $used } / { $limit }Резервація { $reset }.

assist-usage-assist-tokens-week = Пропозиції, що використовуються або зарезервовані на цьому тижні: { $used } / { $limit }Резервація { $reset }.

assist-streaming-toggle = Потік відповідає, коли вони приїжджають

assist-chat-new-title = Новий чат

assist-chat-new = Новий чат

assist-chat-float = Повітряний або реатак чат

assist-chat-tabs = Помічник розмов

assist-chat-rename = Перейменувати { $name }

assist-chat-rename-short = Перейменувати

assist-chat-close = Близький { $name }

assist-chat-title = Заголовок розмови

assist-chat-save-title = Зберегти титул

assist-chat-history = Історія чату

assist-chat-reopen = Знову відкрити

assist-chat-delete-history = Видалення збереженого спілкування

assist-chat-history-help = Історія зашифрована на цьому пристрої і перерахована в цю поштову скриньку. Переговори закінчуються після { $days } День бездіяльності Закриття клавіші зберігає її збережену розмову.

assist-chat-loading-history = Відкриття приватної історії чату...

assist-chat-tab-limit = Закрийте кнопку розмови, перш ніж відкрити іншу. { $count } табс

assist-history-unavailable = Приватну історію не можна зберегти або відкрити.Цей розмова залишається в пам'яті; жодна скасована копія не зберігається.

assist-agent-settings-title = Завдання та затвердження

assist-agent-admin-allows-bypass = Ваш адміністратор дозволяє відмовитися від підтвердження дій, які ви дозволили.

assist-agent-admin-forbids-bypass = Адміністратор вимагає підтвердження дій. Ви не можете перевершити це обмеження.

assist-agent-admin-allows-destructive = Ваш адміністратор дозволяє вам активувати деструктивні інструменти асистентів.

assist-agent-admin-forbids-destructive = Видалити та порожні папки допоміжні інструменти вимкнені вашим адміністратором.

assist-agent-active = Агентський режим: { $steps } від { $max } Дозволені результати інструменту можуть бути поділені з вашим конфігурованим провайдером.

assist-agent-review-mode = Чат-моду: пропозиції чекають на ваш огляд. Увімкніть режим агента в Налаштуваннях для обмежених, багатоступінчастого робочого потоку.

assist-agent-next-step = Продовження робочого потоку агента з результатами інструментів

assist-agent-limit = Агент досяг свого встановленого межі дії-шляху. розпочати новий запит продовжити.

assist-agent-stop = Заборона робочого потоку агентів

assist-agent-stopped = Дія, яка вже просувається, може закінчитися; більше нічого не розпочнеться.

assist-selection-changed = Вибрані повідомлення: { $count }

assist-empty-review-opened = Пост-поштова папка підтвердження відкрита. нічого не запечатано, поки ви не підтвердите його поточний рахунок і результат.

assist-empty-completed = Закінчилася операція по поштанній пошті. перевірте поштову скриньку для кінцевого результату.

assist-unsubscribe-one-click = Заявка на одноклик відмови від підписки в списку пройшла успішно.

assist-unsubscribe-draft = Програма відмови від підписки відкрита в композиторі. переглянути її і відправити за допомогою звичайних контролів Outbox.

assist-unsubscribe-reader = Цей список вимагає підтвердження на його веб-сайті. читач повідомлення відкритий; використовуйте його контрольні системи для відмови від підписки для перегляду посилання.

assist-review-destructive = Це може переносити повідомлення на Trash або, при вимкненні певних папок, видаляти їх постійно. Перевірте заінтересовані повідомлення та місцеві підтвердження уважно.

assist-review-unsubscribe = Дестинація відмови від підписки читається з аутентифікованих даних поштової скриньки повідомлення. запити одного натискання використовують прокси програми.

assist-tool-mail-related = Знайти пов'язані повідомлення з цього відправника

assist-tool-mail-move = Переміщення повідомлень в папку

assist-tool-mail-markRead = Завантажити повідомлення Читати чи не читати

assist-tool-mail-delete = Зняти повідомлення на Trash

assist-tool-mail-unsubscribe = Відключити за допомогою цього повідомлення

assist-tool-selection-set = Вибір конкретних повідомлень

assist-tool-selection-all = Виберіть всі повідомлення в поточному вигляді

assist-tool-selection-clear = Відкритий вибір повідомлення

assist-tool-folders-empty = Відкрийте папку з підтвердженням нації

assist-tool-outbox-list = Перевірте мою аут-коробку

assist-setting-streaming = Показати відповіді, коли вони приїжджають

assist-setting-streaming-help = Відключіть це, щоб показати кожну відповідь, коли вона завершена.

assist-setting-chatHistory = Зберегти приватну історію чату

assist-setting-chatHistory-help = Зберегти завершені розмови в шифрованому приватному пристрої вальт. Звернути це відчиняє збережений історія для цього поштового ящика. Немає скасування скасування.

assist-setting-chatHistoryDays = Залишити історію чату (дені)

assist-setting-chatHistoryDays-help = Зберігати зашифровану історію розмови протягом 1 до 3650 днів неактивності.

assist-setting-maxChatTabs = Відкриті чати одночасно

assist-setting-maxChatTabs-help = Дозволяйте 1 до 20 Незалежні діалогової таблиці. Закриття клавіші зупиняє її триваючу відповідь і зберігає збережену історію, коли вона буде включена.

assist-setting-allowDictation = Завантажити чат повідомлення

assist-setting-allowDictation-help = Подаруйте диктацію push-to-talk. Серверна транскрипція все ще вимагає диктаторської здатності присвоєного ворота; розпізнавання мови браузера слідує дозволу браузера мікрофону.

assist-setting-allowFloating = Відкриті чати в окремому вікні

assist-setting-allowFloating-help = Використовуйте існуюче вікно відключеного робочого простору додатку, з тією ж темою, межею облікового запису та станом розмови.

assist-setting-agentMode = Працювати за кількома кроками

assist-setting-agentMode-help = Продовжуйте обмежений робочий потік за допомогою дозволених результатів інструменту. Результати можуть бути автоматично поділені з вашим конфігурованим провайдером. Дії все ще вимагають підтвердження, якщо як адміністратор, так і політика користувача виражено не дозволяють його перервати.

assist-setting-skipConfirmations = Запрошуємо за згодою менше

assist-setting-skipConfirmations-help = Це вимагає дозволу адміністратора і режиму агента.Це запускає перегляд асистента тільки.Права Mailbox, обмеження адміністратора, відправлення контролів, підтвердження папки і перевірка відмови від підписки все ще застосовуються.

assist-setting-allowDelete = Перемістити повідомлення на Покриття та порожні папки

assist-setting-allowDelete-help = Адміністратор вимагає дозволу на деструктивні інструменти. Повідомлення видалення використовує Trash і нормальний Undo; вимкнення папки зберігає свій рідний рахунок і постійне підтвердження видалення.

assist-setting-allowOrganize = Перемістити, ознайомитися та вибрати повідомлення

assist-setting-allowOrganize-help = Дозволяється переглянутий рух, ознака читання або нечитання, вибір конкретних повідомлень, вибір поточного вигляду і відбір очищення. Багато інструментів аргументи обмежені 50 Визначення ідентифікації.

assist-setting-allowUnsubscribe = Допоможіть відмовитися від списків поштових повідомлень

assist-setting-allowUnsubscribe-help = Видаляти дестинації відмови від підписки з заголовків списку повідомлення. Один клік проходить через прокси додатку; поштові методи відкривають проект, а веб-методи використовують перегляд посилання читача.

assist-setting-allowDraft = Напишіть електронні пропозиції

assist-setting-allowDraft-help = Відкритий допоміжний текст, запропонований в звичайному композиторі.Помічник ніколи не подає проект для відправлення.

assist-setting-allowOutbox = Перевірте повідомлення

assist-setting-allowOutbox-help = Прочитайте обмежений статус подання та теми. Цей інструмент не може випустити, відкликати, скасувати або відправляти відкликані повідомлення.

assist-setting-allowReadBody = Читати текст з затвердженням

assist-setting-allowReadBody-help = Коли ви переглядаєте дію Прочитати повідомлення, включити до 12,000 Характеристики серверного тексту в результаті. Вибрані контекстні обмін та дані про ворота досі застосовуються. Дешифрований клієнт-один вміст не зафіксовано.

assist-setting-agentMaxSteps = Дії за запитом

assist-setting-agentMaxSteps-help = Залишився після 1 до 20 кроків дій інструментів на запит. Новий чіткий запит починається з нової межі.

assist-subscription-title = Підписка зв'язок

assist-subscription-help = Підключіть власний підпис через призначеного офіційного клієнта. обмеження плану постачальника відокремлені від бюджетів заявки Mailwoman.

assist-subscription-codex = ЧатГПТ / Codex підписка

assist-subscription-claude = Клода підписання через Клода Кодекс

assist-subscription-own-account = Ваш аутентичний рахунок

assist-subscription-connected = Зв'язаний як { $account }.

assist-subscription-disconnected = Немає аутентичної підписки.

assist-subscription-client-unavailable = Офіційний клієнт недоступний або не аутентифікований. перевірте свій призначений профіль і затверджений виконавчим з вашим адміністратором.

assist-subscription-failed = Підписка зв'язку не може бути оновлена. перевірте присвоєний профіль і клієнт, а потім оновити.

assist-subscription-device-help = Відкрийте офіційну сторінку підпису та введіть цей код пристрою.Аппликація перевіряє завершення до закінчення терміну дії коду.

assist-subscription-open-login = Офіційний підпис відкритий

assist-subscription-expires = Код пристрою закінчується { $date }.

assist-subscription-window = { $percent }% використовується в { $minutes }- минутний провайдер вікна. відновлення { $reset }.

assist-subscription-claude-token-help = Виконайте кладіонний токен в своєму аутентифікованому терміналі, а потім вставте результатний токенний токен. Він зашифрований на сервері, ніколи не повертається, і видаляється з цього входу після подання.

assist-subscription-setup-token = Клод Стіп Токен

assist-subscription-connect = Підписка підключення

assist-subscription-refresh = Відновлення зв'язку

assist-subscription-disconnect = Відключення підписки

assist-subscription-disconnect-title = Вимкніть цю підписку?

assist-subscription-disconnect-help = Вичисти тільки ізольовані акредитації цього користувача та профілю та триваючий вхід. Користувач може знову підключитися пізніше.

assist-stats-title = Активність і результати

assist-stats-help = Безконтент-запит ціни та тенденції. вміст повідомлення, пропозиції та відповіді ніколи не включаються в ці статистичні дані.

assist-stats-loading = Завантажити статистику...

assist-stats-unavailable = Статистика AI недоступна. спробуйте оновлювати.

assist-stats-window = Останній { $days } · активні запити відображають тільки цей процес сервера.

assist-stats-accounting = Токені використовують зафіксовані використання або оцінені резерви. Оцінені запити ідентифікують останній. Проценти затримки є гістограмним букет верхні межі.

assist-stats-empty = У цей період не було жодних вимог.

assist-stats-profiles = Найбільш активні профілі

assist-stats-users = Найбільш активні користувачі

assist-stats-tokens = Тоталійні токенти

assist-stats-requests = Запити

assist-stats-completed = Завершено

assist-stats-errors = Помилки

assist-stats-cancelled = Скасовано

assist-stats-blocked = заблоковано

assist-stats-active = Активна в цьому процесі

assist-stats-inputTokens = Вхідні токенти

assist-stats-outputTokens = Вихідні токен

assist-stats-estimatedRequests = Оцінені вимоги до використання

assist-stats-latencyMeanMs = Значення латенції

assist-stats-latencyP50Ms = П50 латентність (над обмеженою)

assist-stats-latencyP95Ms = П95 латентність (над обмеженою)

assist-review-unsubscribe-target = Продовження методу без підписки: { $method }Якщо ця мета зміниться, дія відмовляється.

assist-stats-latency-tail = Більше 10 хвилин

assist-stats-profile = Профіль

assist-stats-user = Користувач

assist-goal-title = Цілі та завдання

assist-goal-help = Використовуйте обмежені ланцюги дій з вашим існуючим дозволом. Перервані або відновлені цілі вимагають відновлення. Перерва запобігає подальшим крокам; зміна пошти в поїзді може закінчитися.

assist-goal-objective = Мета

assist-goal-start = Початок цілей

assist-goal-pause = Призупинити

assist-goal-resume = Відновити

assist-goal-cancel = Звільнення цілей

assist-goal-progress = { $turns } Модель обертається { $steps } спроби діяти; { $retries } Відступ

assist-goal-tasks = Задача ланцюга

assist-goal-activity = Резюме діяльності

assist-goal-activity-help = Приватний модель роздумів ніколи не відображається або не зберігається тут.

assist-goal-saved = Збережені цілі

assist-goal-storage-error = Зашифрований об'єкт зберігання недоступний.Прогрес доступний тільки тоді, коли цей робочий простір залишається відкритим.

assist-goal-source-error = Для збереження цієї мети потрібен перевірений поштовий ящик та орган зберігання.

assist-goal-retrying = Визначення перерваної модельної пропозиції

assist-task-dependencies = Після цього: { $tasks }

assist-config-title = Набори налаштувань

assist-tool-todo-list = Список цілей завдань

assist-tool-todo-plan = Розробка ланцюга завдань

assist-tool-todo-update = Оновлення завдання

assist-tool-goal-status = Прочитати цілі прогресу

assist-setting-configurations = Налаштуйте пресет

assist-setting-configurations-help = Виберіть, як Асистент відповідає і які дозволені дії він може використовувати.

assist-setting-activeConfiguration = Прес-заступник в використанні

assist-setting-activeConfiguration-help = Виберіть вбудований пресет або один, який ви налаштували.

assist-goal-status-running = Виконується

assist-goal-status-waiting-permission = Очікує схвалення

assist-goal-status-paused = Призупинено

assist-goal-status-blocked = Заблоковано; перегляд або відновлення вимагається

assist-goal-status-completed = Завершено

assist-goal-status-cancelled = Скасовано

assist-goal-status-limited = Досягнута межа

assist-task-status-pending = Очікує

assist-task-status-running = Виконується

assist-task-status-completed = Завершено

assist-task-status-blocked = заблоковано

assist-goal-event-started = Початок або відновлення цілей

assist-goal-event-turn = Модель турніру розпочалася

assist-goal-event-review = Діяльність чекає на затвердження

assist-goal-event-tool = Діяльність спробується

assist-goal-event-retry = Заява про відступ

assist-goal-event-paused = Мета зупинилася

assist-goal-event-blocked = Заблоковані або знижені цілі

assist-goal-event-completed = Мета завершена

assist-goal-event-cancelled = Мета скасована

assist-goal-event-limited = встановлені межі досягнуті

assist-setting-agentGoals = Працювати до мети

assist-setting-agentGoals-help = Продовжуйте активні цілі до завершення, блокування, зупинки або досягнення встановленого межі.

assist-setting-agentPersistence = Залишитися цілями, щоб повернутися пізніше

assist-setting-agentPersistence-help = Зберігайте обмежені цілі та стан завдань в шифрованому браузері. відновлені цілі завжди вимагають чіткого резюме.

assist-setting-activitySummaries = Продемонструвати прогрес та завершені дії

assist-setting-activitySummaries-help = Показати хостинг-зареєстровані дії та результати, без приватного модельного роздумів.

assist-setting-allowTaskTools = Планування та слідування завдань

assist-setting-allowTaskTools-help = Дозволяйте переглянути плани завдань, ланцюги залежності, оновлення завдань та запити про прогрес. Це не надає дозволів поштової скриньки.

assist-setting-agentGoalMaxTurns = Запрошуємо за ціллю

assist-setting-agentGoalMaxTurns-help = Дозволяйте 1 до 100 Модельні запити за ціллю, в тому числі невдалі запити. За замовчуванням: 20.

assist-setting-agentGoalMaxRetries = Відступ за мету

assist-setting-agentGoalMaxRetries-help = Дозволяйте від 0 до 3 відкликання недійсних запитів моделі. Мутації пошти ніколи не відкликаються автоматично.

assist-setting-agentGoalRetentionDays = Залишити цілі збережені (день)

assist-setting-agentGoalRetentionDays-help = Закриті цілі для 1 до 3650 Днів За замовчуванням: 30.

assist-config-help = У попередньому налаштуванні встановлюється стиль відповіді та дії, які Асистент може використовувати в межах ваших дозволів.

assist-config-active = Прес-заступник в використанні

assist-config-edit = Завантажити Edit

assist-config-copy = Копіювати і адаптувати

assist-config-copy-name = { $name } Копія

assist-config-delete = Видалення пресету

assist-config-preset-help = Вбудовані пресети читаються тільки. копіюйте один, щоб налаштувати його.

assist-config-name = Пресет ім'я

assist-config-mode = Як це працює

assist-config-mode-chat = Чат і перегляд кожної дії

assist-config-mode-agent = Працювати за кількома кроками

assist-config-personality = Відповідь стиль

assist-config-personality-balanced = Збалансований

assist-config-personality-concise = Стислий

assist-config-personality-friendly = Дружній

assist-config-personality-analytical = Аналітичні

assist-config-personality-custom = Кваліфіковані інструкції

assist-config-instructions = Інструкція для цього пресету

assist-config-profile = Профіль провайдера

assist-config-profile-help = Ця посилання не змінює вашого адміністратора-назначаного постачальника або його обмежень доступу.

assist-config-profile-unresolved = Профільний референт не перевірено тут.

assist-config-confirmation = Повідомлення про дії

assist-config-confirm-policy = Використання дефолтних дозволів

assist-config-confirm-always = Завжди просити про підтвердження

assist-config-tools = Дозволені дії

assist-config-tools-mail = Повідомлення та проекти

assist-config-tools-folders = Папки та вибір

assist-config-tools-preferences = Налаштування та пошукова підтримка

assist-config-tools-tasks = Завдання та автоматизація

assist-config-tool-confirmation = Запросити про затвердження

assist-config-tool-confirmation-label = Одоброзичливість для { $tool }

assist-config-preset-chat = Чат

assist-config-preset-triage = Триаго

assist-config-preset-drafting = Дизайн

assist-config-preset-research = Дослідження

assist-config-preset-organizing = Організація

assist-translate-message = Перекласти лист за допомогою ШІ
assist-translate-message-share = Під час перекладу тема й текст листа передаються налаштованому постачальнику ШІ.
assist-translate-message-unavailable = Текст листа недоступний. Спробуйте ще раз після завантаження листа.
assist-translate-message-withheld = Поточна політика обміну даними забороняє передавати цей лист постачальнику ШІ.

assist-automatic-translation = Переклад за допомогою ШІ
assist-setting-autoTranslateMessages = Автоматично перекладати відкриті листи
assist-setting-autoTranslateMessages-help = Увімкніть цю опцію, щоб перекладати відкриті листи мовою застосунку. Якщо обмін повідомленнями дозволено, тема й текст листа надсилаються налаштованому постачальнику ШІ.
