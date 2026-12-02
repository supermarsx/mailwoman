# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-breaches = Реєстр порушень

# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Відповідність вимогам
compliance-title = Відповідність вимогам
compliance-intro = Засоби захисту даних в одному місці: запити щодо даних, згода на cookie, строки зберігання та реєстри, що ведуться. Кожна вкладка описує, що можна налаштувати; чи відповідає конфігурація конкретному закону, вирішує оператор.
compliance-card-data-requests = Експорт і видалення даних користувача на запит із записом про кожен запит.
compliance-card-cookies = Перелік cookie, категорії, банер згоди та журнал згод.
compliance-card-retention = Як довго кожне сховище тримає дані, щоденне очищення та ротація журналів.
admin-crumb-data-requests = Запити щодо даних
admin-crumb-cookies = Cookie
admin-crumb-retention = Строки зберігання
admin-crumb-breaches = Реєстр порушень
admin-crumb-restrictions = Обмеження
admin-crumb-processing-records = Реєстр обробки
admin-crumb-dpia = Оцінки впливу
admin-crumb-erasure-coverage = Охоплення видалення
admin-crumb-encryption = Шифрування
admin-nav-restrictions = Обмеження
admin-nav-consents = Згоди
admin-crumb-consents = Згоди
compliance-card-restrictions = Облікові записи, обробку яких призупинено; накладення та зняття обмежень із зазначенням причини.
compliance-card-consents = Згоди за цілями, частка відкликань, правова підстава та експорт реєстру згод.
compliance-tab-policy = Політика
compliance-tab-processing-records = Реєстр обробки
compliance-tab-dpia = Оцінки впливу
compliance-card-policy = Політика конфіденційності та cookie, сформована з вашої конфігурації, з історією версій.
compliance-card-processing-records = Види обробки, отримувачі та субобробники з можливістю експорту.
compliance-card-dpia = Реєстр оцінок впливу на захист даних з оцінкою ризиків і строками перегляду.
compliance-status-policy-missing = Порожніх полів оператора: { $count }
compliance-status-policy-pending = Змін, що ще не ввійшли до версії: { $count }
compliance-status-policy-ok = Версія { $version } актуальна
compliance-status-records = Видів обробки: { $activities }, отримувачів: { $processors }
compliance-status-dpia-due = Оцінок до перегляду: { $count }
compliance-status-dpia-suggested = Пропонованих оцінок: { $count }
compliance-status-dpia = Оцінок: { $count }
compliance-cancel = Скасувати
compliance-close = Закрити
compliance-policy-intro = Політика конфіденційності та політика cookie складаються за поточними налаштуваннями, переліком cookie, строками зберігання та класами вихідного трафіку. Текст будь-якого розділу можна замінити окремо для кожної мови. Текст описує конфігурацію цього сервера; чи задовольняє вона конкретний закон, вирішуєте ви.
compliance-policy-status = Стан
compliance-policy-none = Жодної версії ще не записано.
compliance-policy-version = Версія { $version }, записана { $date }
compliance-policy-pending = Налаштувань змінено від поточної версії: { $count }:
compliance-policy-publish = Опублікувати нову версію
compliance-policy-open = Відкрити публічну сторінку
compliance-policy-md = Завантажити Markdown
compliance-policy-published = Версію { $version } опубліковано.
compliance-policy-unchanged = Від поточної версії нічого не змінилося.
compliance-policy-required = Поля оператора
compliance-policy-required-note = Політика не може вказати їх за вас. Доки їх не заповнено, публічна сторінка показує заповнювач.
compliance-policy-required-ok = Усі обов'язкові поля оператора заповнено.
compliance-policy-options = Параметри публікації
compliance-policy-preview = Попередній перегляд і заміни
compliance-policy-preview-note = Попередній перегляд відповідає поточній конфігурації. Публічна сторінка показує останню записану версію.
compliance-policy-document = Документ
compliance-policy-doc-privacy = Політика конфіденційності
compliance-policy-doc-cookies = Політика cookie
compliance-policy-language = Мова
compliance-policy-overridden = Власний текст
compliance-policy-needs = Потрібно:
compliance-policy-override = Замінити текст
compliance-policy-override-label = Текст-заміна для цієї мови
compliance-policy-override-save = Зберегти текст
compliance-policy-override-remove = Використати сформований текст
compliance-policy-history = Історія версій
compliance-policy-history-row = Версія { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = записана автоматично
compliance-policy-kind-published = опублікована
compliance-policy-first = Перша версія.
compliance-records-intro = Види обробки формуються з конфігурації (вони вимикаються разом з описуваною функцією); додавайте власні для обробки, якої сервер не бачить. Субобробники перелічуються за класами вихідного трафіку плюс ті, що додасте ви.
compliance-records-activities = Види обробки
compliance-records-processors = Отримувачі та субобробники
compliance-records-processors-note = Класи, що звертаються до третіх осіб, коли використовується відповідна функція. Додайте назви провайдерів, яких ви використовуєте.
compliance-records-name = Назва
compliance-records-source = Джерело
compliance-records-generated = Сформовано
compliance-records-custom = Додано вами
compliance-records-off = вимкнено
compliance-records-actions = Дії
compliance-records-enabled = Включати до експорту та до подання користувача
compliance-records-save = Зберегти
compliance-records-edit = Змінити
compliance-records-delete = Видалити
compliance-records-add-activity = Додати вид обробки
compliance-records-add-processor = Додати субобробника
compliance-records-export-csv = Експорт у CSV
compliance-records-export-json = Експорт у JSON
compliance-records-export-html = Експорт у HTML
compliance-records-field-purpose = Мета
compliance-records-field-legalBasis = Правова підстава
compliance-records-field-subjects = Категорії осіб
compliance-records-field-categories = Категорії даних
compliance-records-field-recipients = Отримувачі
compliance-records-field-transfers = Передавання
compliance-records-field-retention = Строк зберігання
compliance-records-field-security = Заходи безпеки
compliance-records-field-location = Розташування
compliance-records-field-safeguards = Гарантії
compliance-records-field-url = Посилання
compliance-records-field-notes = Примітки
compliance-dpia-intro = Зафіксуйте оцінку впливу для функції або виду обробки: опишіть її, оцініть кожен ризик за ймовірністю та тяжкістю, зазначте, що його знижує, і відстежуйте перегляд. Цей реєстр зберігає вашу оцінку; він не вирішує, чи вона обов'язкова.
compliance-dpia-suggested = Пропоновані оцінки
compliance-dpia-suggested-note = Ці функції ввімкнено, а оцінки для них у реєстрі немає.
compliance-dpia-start = Почати із шаблону
compliance-dpia-feature-assistant = ШІ-асистент
compliance-dpia-feature-openTracking = Відстеження відкриттів
compliance-dpia-feature-analytics = Аналітика
compliance-dpia-register = Реєстр
compliance-dpia-empty = Оцінок поки немає.
compliance-dpia-title = Заголовок
compliance-dpia-status = Стан
compliance-dpia-version = Версія
compliance-dpia-review-date = Дата перегляду
compliance-dpia-due = Час переглянути
compliance-dpia-overdue = Прострочено
compliance-dpia-new = Нова оцінка
compliance-dpia-template = Шаблон
compliance-dpia-create = Створити
compliance-dpia-saved = Збережено.
compliance-dpia-status-draft = Чернетка
compliance-dpia-status-review = На розгляді
compliance-dpia-status-approved = Затверджена
compliance-dpia-status-needs-prior-consultation = Потрібна попередня консультація
compliance-dpia-template-generic = Загальний
compliance-dpia-template-assistant = ШІ-асистент
compliance-dpia-template-email-tracking = Відстеження електронної пошти
compliance-dpia-template-large-scale-monitoring = Моніторинг у великому масштабі
compliance-dpia-template-new-processor = Новий обробник
compliance-dpia-field-description = Опис обробки
compliance-dpia-field-purposes = Цілі
compliance-dpia-field-necessity = Необхідність
compliance-dpia-field-proportionality = Пропорційність
compliance-dpia-field-mitigations = Загальні заходи зниження ризику
compliance-dpia-field-dpoOpinion = Думка відповідальної особи із захисту даних
compliance-dpia-field-consultation = Консультації (хто консультувався, наглядовий орган)
compliance-dpia-field-notes = Примітки
compliance-dpia-risks = Ризики
compliance-dpia-matrix = Матриця ризиків, номери ризиків за ймовірністю та тяжкістю
compliance-dpia-risk = Ризик
compliance-dpia-risk-description = Опис ризику
compliance-dpia-likelihood = Ймовірність
compliance-dpia-severity = Тяжкість
compliance-dpia-score = Оцінка
compliance-dpia-mitigations = Заходи зниження ризику
compliance-dpia-residual-likelihood = Залишкова ймовірність
compliance-dpia-residual-severity = Залишкова тяжкість
compliance-dpia-residual = Залишковий ризик
compliance-dpia-add-risk = Додати ризик
compliance-dpia-level-low = низький
compliance-dpia-level-medium = середній
compliance-dpia-level-high = високий
compliance-dpia-level-veryHigh = дуже високий
compliance-dpia-attachments = Вкладення (посилання або текст)
compliance-dpia-link-label = Підпис
compliance-dpia-link-url = Посилання
compliance-dpia-link-text = Текст
compliance-dpia-add-link = Додати вкладення
compliance-dpia-history-row = Версія { $version }: { $status }, автор { $by }, { $date }
compliance-dpia-export-html = Експорт у HTML
compliance-dpia-export-json = Експорт у JSON
compliance-card-breaches = Реєструйте порушення захисту персональних даних, відстежуйте строк повідомлення та готуйте повідомлення для наглядового органу й для постраждалих осіб.
compliance-card-encryption = Що шифрується під час зберігання, як це перевірялося, ключ бази даних і перевірка, яку можна запустити.

compliance-record-guide-step-0 = Опис запису

compliance-record-guide-step-1 = Документи деталі

compliance-record-guide-step-2 = Переглянути та зберегти

compliance-record-guide-activity-0 = Опишіть одну обробну діяльність і чому ваша організація виконує її.

compliance-record-guide-activity-1 = Знайдіть, які дані ви обробляєте, куди вони йдуть і як довго ви зберігаєте їх. Використовуйте реальні політики вашої організації.

compliance-record-guide-activity-2 = Перевірте діяльність, перш ніж додати її до реєстру. Поля білого відображаються як тарілки.

compliance-record-guide-processor-0 = Визначте провайдера та послуги, які він надає для вашої організації.

compliance-record-guide-processor-1 = Документуйте гарантії та посилання на відповідні умови або документацію про конфіденційність Провайдера.

compliance-record-guide-processor-2 = Перевірте деталі провайдера, перш ніж додати його до реєстру. поля білого кольору відображаються як папки.

compliance-record-guide-name-activity = Використовуйте конкретний заголовок, наприклад, доставку бюлетенів.

compliance-record-guide-name-processor = Введіть юридичне або зареєстроване ім'я постачальника.

compliance-record-guide-field-purpose = Поясніть, чому потрібна обробка або що робить постачальник.

compliance-record-guide-field-legalBasis = Згадайте, на якому юридичному підставі ваша організація створила для цієї діяльності.

compliance-record-guide-field-subjects = Список груп постраждалих осіб, таких як співробітники або підписки.

compliance-record-guide-field-categories = Перерахуйте типи персональних даних, які беруть участь, наприклад, адреси електронної пошти або ідентифікатори облікового запису.

compliance-record-guide-field-recipients = Визначте команди або зовнішні організації, які отримують дані.

compliance-record-guide-field-transfers = Опис будь-яких міжнародних переказів та гарантій, що застосовуються.

compliance-record-guide-field-retention = Дайте період зберігання або подію, яка викликає видалення.

compliance-record-guide-field-security = Опис заходів, таких як контроль доступу, шифрування та аудит-запис.

compliance-record-guide-field-location = Список, де провайдер обробляє або зберігає дані.

compliance-record-guide-field-safeguards = Згадайте контрактні та технічні гарантії, які ви перевірили.

compliance-record-guide-field-url = Надання посилання на відповідну документацію або умови постачальника.

compliance-record-guide-field-notes = Додайте контекст для майбутніх відгуків, наприклад, власника або дати перегляду.
