# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = Кожне сховище, те, що в ньому лежить, і те, що його очищає, описані в docs/admin/retention.md.
admin-retention-stats = Очищення
admin-retention-tile-last = Останнє очищення
admin-retention-tile-next = Наступне очищення
admin-retention-tile-removed = Рядків видалено під час останнього очищення
admin-retention-tile-state = Стан
admin-retention-state-on = Увімкнено
admin-retention-state-off = Вимкнено
admin-retention-state-running = Виконується
admin-retention-none = Не заплановано
admin-retention-run-heading = Запустити очищення
admin-retention-dry-run = Попередній перегляд (пробний прогін)
admin-retention-dry-running = Підрахунок…
admin-retention-dry-result = Рядків, які було б видалено або скорочено: { $total }
admin-retention-dry-none = Немає даних, старших за встановлений строк.
admin-retention-run-confirm = Запустити зараз
admin-retention-run-started = Очищення запущено. Лічильники оновляться після його завершення.
admin-retention-run-refresh = Оновити
admin-retention-held = Облікових записів під правовим блокуванням, які пропускаються: { $count }.
admin-retention-stores = Сховища
admin-retention-col-store = Сховище
admin-retention-col-data = Містить
admin-retention-col-limit = Строк зберігання
admin-retention-col-rows = Рядки
admin-retention-col-size = Розмір
admin-retention-col-last = Останнє очищення
admin-retention-col-purged = Усього видалено
admin-retention-col-owner = Видаляється
admin-retention-owner-sweeper = Очищенням строків зберігання
admin-retention-owner-existing = Власним завданням
admin-retention-limit-days = { $days } дн.
admin-retention-limit-grace = { $days } дн. після завершення строку
admin-retention-limit-ip = Скорочується через { $days } дн.
admin-retention-limit-forever = Зберігається безстроково
admin-retention-limit-fixed = { $days } дн. (фіксовано)
admin-retention-limit-policy = За політикою
admin-retention-forever-warning = Обмеження 0 зберігає ці дані, доки їх не видалять уручну.
admin-retention-edit = Змінити
admin-retention-error = Останнє очищення цього сховища не вдалося: { $error }
admin-retention-limits = Обмеження
admin-retention-limits-note = Зміни зберігаються для кожного параметра окремо. Наступне очищення їх використає.
admin-retention-charts = Графіки
admin-retention-chart-rows = Рядків за сховищами
admin-retention-chart-size = Розмір за сховищами
admin-retention-chart-purged = Усього видалено рядків
admin-retention-chart-empty = Поки нічого показувати.
admin-retention-logs = Ротація журналів
admin-retention-logs-intro = Журнали сервера йдуть у стандартний вивід, який платформа контейнерів збирає й ротує; обмеження задаються там. Необов'язкові файли нижче ротуються самим сервером. Маскування та рівні стосуються обох варіантів.
admin-retention-logs-status = Каталог журналів { $directory }: поточний файл { $current }, ротованих файлів: { $files }, { $rotated }.
admin-retention-logs-off = Запис журналів у файли вимкнено; сервер пише лише у стандартний вивід.
admin-retention-logs-files = Файли журналів
admin-retention-logs-redaction = Маскування
admin-retention-logs-levels = Рівні
admin-retention-store-passwordChangeAudit = Зміни паролів
admin-retention-data-passwordChangeAudit = Обліковий запис, спосіб, результат, час
admin-retention-store-ssoLoginAudit = Входи через єдиний вхід
admin-retention-data-ssoLoginAudit = Провайдер, хешований суб'єкт, результат, час
admin-retention-store-dlpAudit = Збіги запобігання витоку даних
admin-retention-data-dlpAudit = Обліковий запис, правило, дія, час
admin-retention-store-assistAudit = Доступ асистента
admin-retention-data-assistAudit = Виконавець, право, зведення області, час
admin-retention-store-alertEvents = Спрацьовані сповіщення
admin-retention-data-alertEvents = Зведення сповіщення та цілі доставлення
admin-retention-store-jobRuns = Історія фонових завдань
admin-retention-data-jobRuns = Хто запустив виконання, зведення
admin-retention-store-outbox = Записи про надсилання
admin-retention-data-outbox = Обліковий запис, ідентифікатор повідомлення, ідентифікація, час, остання помилка
admin-retention-store-sessions = Сеанси браузера
admin-retention-data-sessions = Обліковий запис, user-agent, IP-адреса, пристрій, останнє використання
admin-retention-store-nativeSessions = Сеанси нативних клієнтів
admin-retention-data-nativeSessions = Обліковий запис, тип клієнта, останнє використання
admin-retention-store-rememberedDevices = Запам'ятовані пристрої
admin-retention-data-rememberedDevices = Обліковий запис, мітка пристрою, хеш токена, строк дії
admin-retention-store-signinChallenges = Перевірки під час входу
admin-retention-data-signinChallenges = Хешований ключ вузла, nonce, строк дії
admin-retention-store-oidcTokens = Токени провайдера входу
admin-retention-data-oidcTokens = Хеш токена, дозвіл, строк дії
admin-retention-store-oidcCodes = Коди провайдера входу
admin-retention-data-oidcCodes = Хеш коду, адреса перенаправлення, строк дії
admin-retention-store-oauthTokens = Токени OAuth
admin-retention-data-oauthTokens = Хеш токена, клієнт, обліковий запис, області
admin-retention-store-webhookNonces = Nonce вебхуків
admin-retention-data-webhookNonces = Ідентифікатор вебхука, nonce, час
admin-retention-store-sourceFailures = Невдачі за вихідними адресами
admin-retention-data-sourceFailures = Вихідна IP-адреса, час невдач, строк дії блокування
admin-retention-store-imageHandles = Дескриптори посилань на зображення
admin-retention-data-imageHandles = Заявки для одного зображення через проксі
admin-retention-store-authHistoryIp = IP в історії автентифікації
admin-retention-data-authHistoryIp = IP-адреса за кожної події автентифікації
admin-retention-store-auditLogIp = IP у записах аудиту
admin-retention-data-auditLogIp = IP-адреса за кожного запису аудиту
admin-retention-store-auditLog = Журнал аудиту
admin-retention-data-auditLog = Дії адміністраторів і безпеки, виконавці, IP-адреса
admin-retention-store-authHistory = Історія автентифікації
admin-retention-data-authHistory = Введене ім'я користувача, результат, IP-адреса, user-agent, країна
admin-retention-store-requestMetrics = Метрики запитів
admin-retention-data-requestMetrics = Гістограми затримок за класами маршрутів
admin-retention-store-clientTiming = Час завантаження в браузері
admin-retention-data-clientTiming = Анонімні гістограми часу завантаження
admin-retention-store-protectionEvents = Рішення захисту запитів
admin-retention-data-protectionEvents = Рішення за хешованим клієнтом
admin-retention-store-protectionSubjects = Лічильники захисту запитів
admin-retention-data-protectionSubjects = Лічильники за хешованим клієнтом, обліковим записом або адміністратором
admin-retention-store-sessionWatch = Нагляд за сеансами
admin-retention-data-sessionWatch = Відбитки сеансів для виявлення крадіжки
admin-retention-store-dsrRequests = Запити щодо даних
admin-retention-data-dsrRequests = Запити та їхній слід
admin-retention-store-openTracking = Відстеження відкриттів
admin-retention-data-openTracking = Токени відстеження та події відкриття
admin-retention-store-diagnostics = Запуски діагностики
admin-retention-data-diagnostics = Результати діагностики
admin-retention-store-securityNotices = Сповіщення безпеки
admin-retention-data-securityNotices = Сповіщення в застосунку за обліковими записами
admin-retention-store-usageCounters = Лічильники використання
admin-retention-data-usageCounters = Лічильники за обліковими записами
admin-retention-store-accountGeo = Країни входу
admin-retention-data-accountGeo = Країни, з яких входив обліковий запис
admin-retention-store-uploads = Неприв'язані завантаження
admin-retention-data-uploads = Завантажені файли, ще не прив'язані
admin-retention-store-logFiles = Файли журналів сервера
admin-retention-data-logFiles = Рядки журналу, записані сервером
admin-retention-classes = Класи зберігання
admin-retention-classes-intro = Кожне сховище належить до класу. Клас задає межу в днях; за ввімкненого обмеження класу власне обмеження сховища утримується в цій межі. Довгий не має бути нижчим за середній, а середній — нижчим за короткий.
admin-retention-class-short = Короткий: операційні дані
admin-retention-class-medium = Середній: історія безпеки та входів
admin-retention-class-long = Довгий: записи аудиту та записи запитів
admin-retention-class-short-about = Сеанси, токени, обмеження частоти, історія завдань і метрики.
admin-retention-class-medium-about = Історія входів, історія захисту запитів, сповіщення безпеки та лічильники використання.
admin-retention-class-long-about = Аудит безпеки, дії адміністраторів, запити щодо даних, записи згод і позначки видалення. Можна переносити до зашифрованого архіву.
admin-retention-class-days = Межа: { $days } дн.
admin-retention-class-days-forever = Зберігається безстроково.
admin-retention-class-enforce-on = Обмеження класу ввімкнено: власне обмеження кожного сховища утримується в межі його класу, а 0 вважається межею.
admin-retention-class-enforce-off = Обмеження класу вимкнено: кожне сховище зберігає дані впродовж встановленого для нього строку. Межі показано для порівняння.
admin-retention-exceeds-class = його власне обмеження вище за межу класу
admin-retention-archivable = можна архівувати
admin-retention-warn-mediumBelowShort = Середній клас задано нижче за короткий. Його буде піднято до його значення.
admin-retention-warn-longBelowMedium = Довгий клас задано нижче за середній. Його буде піднято до його значення.
admin-retention-warn-longForever = Довгий клас зберігається безстроково. Рядки з архіву ніколи не видаляються.
admin-retention-age-charts = Вік збережених рядків
admin-retention-age-chart = { $class }
admin-retention-age-under = Менше ніж { $days } дн.
admin-retention-age-between = Від { $from } до { $to } дн.
admin-retention-age-over = Понад { $days } дн.
admin-retention-archive = Довготривалий архів
admin-retention-archive-intro = За ввімкненого архіву рядки довгого класу, що перевищили строк свого сховища, переносяться до стиснутих запечатаних файлів замість видалення. Кожен файл пов'язаний ланцюжком із попереднім, тож змінений або зниклий файл виявляє перевірка. Файли видаляються, коли перевищують строк довгого класу, якщо тільки архів не перебуває під правовим блокуванням.
admin-retention-archive-stats = Архів
admin-retention-archive-state = Архів
admin-retention-archive-segments = Файли
admin-retention-archive-rows = Рядки
admin-retention-archive-size = Розмір
admin-retention-archive-verified = Остання перевірка
admin-retention-archive-failing = Файли, що не пройшли перевірку
admin-retention-archive-dir-invalid = Каталог архіву недійсний. Він не може містити сегментів батьківського каталогу.
admin-retention-archive-hold = Архів перебуває під правовим блокуванням. Жоден файл не видаляється.
admin-retention-archive-key = Нові файли запечатуються ключем покоління { $generation } і записуються до { $directory }. Збільште покоління, щоб замінити ключ; попередні файли, як і раніше, перевіряються за своїм поколінням.
admin-retention-archive-verify = Перевірити архів зараз
admin-retention-verify-ok = Усі файли ({ $count }) пройшли перевірку.
admin-retention-verify-failed = Не пройшли перевірку файли: { $failed } із { $count }.
admin-retention-archive-search = Пошук архівних рядків
admin-retention-archive-store = Сховище
admin-retention-archive-row-key = Ідентифікатор рядка
admin-retention-archive-account = Ідентифікатор облікового запису
admin-retention-archive-find = Знайти
admin-retention-archive-nohits = Відповідних архівних рядків немає.
admin-retention-archive-restore = Відновити файл
admin-retention-restored = Повернено рядків: { $count }.
admin-retention-archive-seq = №
admin-retention-archive-range = Діапазон дат
admin-retention-archive-check = Перевірка
admin-retention-archive-ok = Пройдено
admin-retention-archive-purged = Видалено
admin-retention-archive-export = Завантажити
admin-retention-userrules = Правила, задані користувачами
admin-retention-userrules-intro = Користувачі можуть задавати правила зберігання для своїх тек і пошти. Ці обмеження діють для кожного правила; правила користувачів виконуються щоденним завданням через поштовий рушій.
admin-retention-userrules-state = Правила користувачів
admin-retention-userrules-users = Користувачів із правилами
admin-retention-userrules-rules = Чинних правил
admin-retention-userrules-changed = Змінено повідомлень за останні 30 днів
admin-retention-userrules-lastjob = Останнє завдання
admin-retention-title = Строки зберігання та ротація журналів
admin-retention-intro = Як довго кожне сховище тримає персональні та поведінкові дані й як ротуються файли журналів сервера. Щоденне очищення видаляє рядки, старші за зазначені нижче обмеження. Це налаштовувані засоби контролю; самі по собі вони не роблять розгортання відповідним якомусь закону.
admin-retention-loading = Завантаження строків зберігання…
admin-retention-unavailable = Строки зберігання недоступні на цьому сервері.
admin-retention-never = Ніколи

admin-retention-store-complianceMail = Сповіщення поштою
admin-retention-data-complianceMail = Сповіщення поштою

admin-retention-store-operationalIncidents = Операційні інциденти
admin-retention-data-operationalIncidents = Операційні інциденти

# Scheduled retention jobs.
admin-retention-jobs = Заплановані завдання зберігання
admin-retention-jobs-intro = Сервер сам планує ці три завдання. На сервері, де під час оновлення вже були облікові записи, кожне завдання спочатку 7 днів працює як попередній перегляд: нічого не змінює і записує, що змінило б. Вимкнене завдання залишається вимкненим після перезапуску.
admin-retention-jobs-col-job = Завдання
admin-retention-jobs-col-state = Стан
admin-retention-jobs-col-next = Наступний запуск
admin-retention-jobs-col-preview = Останній перегляд
admin-retention-jobs-starts = Лише перегляд; видалення почнеться { $date }
admin-retention-jobs-no-preview = Попереднього перегляду ще не було
admin-retention-jobs-would = Змінило б: { $count } (перегляд від { $date })
admin-retention-job-user_retention = Правила зберігання користувачів
admin-retention-job-user_retention-what = Виконує власні правила кожної людини для пошти, календаря й нотаток, а також правила пошти для всієї організації.
admin-retention-job-retention_archive = Перевірка архіву
admin-retention-job-retention_archive-what = Перевіряє файли архіву й видаляє ті, що старші за довгий клас зберігання.
admin-retention-job-gc_uploads = Очищення завантажень
admin-retention-job-gc_uploads-what = Видаляє завантажені файли, старші за 30 днів, на які не посилається жодна збережена чернетка, фото контакту чи надсилання.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Створити доказову справу

admin-retention-evidence-create-confirm = Записати справу для вибраних сегментів архіву. Справа та контрольні суми будуть видимі глобальним адміністраторам доказів.

admin-retention-evidence-download-confirm = Завантажте докази з цієї справи. Завантаження фіксується в журналі аудиту.

admin-retention-evidence-empty = Жодних доказів

admin-retention-evidence-failed = Деякі сегменти не вдалося перевірити.

admin-retention-evidence-intro = Виберіть сегменти архіву, щоб записати їхні метадані та контрольні суми в маніфест доказів. Існуючі архіви та юридичні заборони все ще регулюють файли.

admin-retention-evidence-loading = Завантаження доказів…

admin-retention-evidence-manifest = Завантажити маніфест

admin-retention-evidence-match = Усі сегменти відповідають маніфесту.

admin-retention-evidence-more = Завантажте більше випадків

admin-retention-evidence-reference = Довідка справи

admin-retention-evidence-select = Виберіть сегмент { $store } { $sequence } для підтвердження

admin-retention-evidence-selected = Вибрано { $count } з 16 сегментів

admin-retention-evidence-status-changed = Змінено контрольну суму або метадані

admin-retention-evidence-status-match = Перевірено

admin-retention-evidence-status-unavailable = Недоступний або нечитабельний

admin-retention-evidence-title = Справи доказів

admin-retention-evidence-verify = Перевірте докази
