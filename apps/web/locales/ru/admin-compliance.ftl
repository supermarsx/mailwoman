# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-breaches = Реестр нарушений

# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Соответствие требованиям
compliance-title = Соответствие требованиям
compliance-intro = Средства защиты данных в одном месте: запросы на данные, согласие на cookie, сроки хранения и ведущиеся реестры. Каждая вкладка описывает, что можно настроить; соответствует ли конфигурация конкретному закону, решает оператор.
compliance-card-data-requests = Экспорт и удаление данных пользователя по запросу с записью о каждом запросе.
compliance-card-cookies = Перечень cookie, категории, баннер согласия и журнал согласий.
compliance-card-retention = Как долго каждое хранилище держит данные, ежедневная очистка и ротация журналов.
admin-crumb-data-requests = Запросы на данные
admin-crumb-cookies = Cookie
admin-crumb-retention = Сроки хранения
admin-crumb-breaches = Реестр нарушений
admin-crumb-restrictions = Ограничения
admin-crumb-processing-records = Реестр обработки
admin-crumb-dpia = Оценки воздействия
admin-crumb-erasure-coverage = Охват удаления
admin-crumb-encryption = Шифрование
admin-nav-restrictions = Ограничения
admin-nav-consents = Согласия
admin-crumb-consents = Согласия
compliance-card-restrictions = Учётные записи, обработка которых приостановлена; наложение и снятие ограничений с указанием причины.
compliance-card-consents = Согласия по целям, доля отзывов, правовое основание и экспорт реестра согласий.
compliance-tab-policy = Политика
compliance-tab-processing-records = Реестр обработки
compliance-tab-dpia = Оценки воздействия
compliance-card-policy = Политика конфиденциальности и cookie, формируемая из вашей конфигурации, с историей версий.
compliance-card-processing-records = Виды обработки, получатели и субобработчики с возможностью экспорта.
compliance-card-dpia = Реестр оценок воздействия на защиту данных с оценкой рисков и сроками пересмотра.
compliance-status-policy-missing = Пустых полей оператора: { $count }
compliance-status-policy-pending = Изменений, ещё не вошедших в версию: { $count }
compliance-status-policy-ok = Версия { $version } актуальна
compliance-status-records = Видов обработки: { $activities }, получателей: { $processors }
compliance-status-dpia-due = Оценок к пересмотру: { $count }
compliance-status-dpia-suggested = Предлагаемых оценок: { $count }
compliance-status-dpia = Оценок: { $count }
compliance-cancel = Отмена
compliance-close = Закрыть
compliance-policy-intro = Политика конфиденциальности и политика cookie составляются по текущим настройкам, перечню cookie, срокам хранения и классам исходящего трафика. Текст любого раздела можно заменить отдельно для каждого языка. Текст описывает конфигурацию этого сервера; удовлетворяет ли она конкретному закону, решаете вы.
compliance-policy-status = Состояние
compliance-policy-none = Ни одна версия ещё не записана.
compliance-policy-version = Версия { $version }, записана { $date }
compliance-policy-pending = Настроек изменено с текущей версии: { $count }:
compliance-policy-publish = Опубликовать новую версию
compliance-policy-open = Открыть публичную страницу
compliance-policy-md = Скачать Markdown
compliance-policy-published = Версия { $version } опубликована.
compliance-policy-unchanged = С текущей версии ничего не изменилось.
compliance-policy-required = Поля оператора
compliance-policy-required-note = Политика не может указать их за вас. Пока они не заполнены, публичная страница показывает заполнитель.
compliance-policy-required-ok = Все обязательные поля оператора заполнены.
compliance-policy-options = Параметры публикации
compliance-policy-preview = Предпросмотр и замены
compliance-policy-preview-note = Предпросмотр следует текущей конфигурации. Публичная страница показывает последнюю записанную версию.
compliance-policy-document = Документ
compliance-policy-doc-privacy = Политика конфиденциальности
compliance-policy-doc-cookies = Политика cookie
compliance-policy-language = Язык
compliance-policy-overridden = Собственный текст
compliance-policy-needs = Требуется:
compliance-policy-override = Заменить текст
compliance-policy-override-label = Заменяющий текст для этого языка
compliance-policy-override-save = Сохранить текст
compliance-policy-override-remove = Использовать сформированный текст
compliance-policy-history = История версий
compliance-policy-history-row = Версия { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = записана автоматически
compliance-policy-kind-published = опубликована
compliance-policy-first = Первая версия.
compliance-records-intro = Виды обработки формируются из конфигурации (они отключаются вместе с описываемой функцией); добавляйте свои для обработки, которую сервер не видит. Субобработчики перечисляются по классам исходящего трафика плюс те, что добавите вы.
compliance-records-activities = Виды обработки
compliance-records-processors = Получатели и субобработчики
compliance-records-processors-note = Классы, которые обращаются к третьим лицам при использовании соответствующей функции. Добавьте названия используемых провайдеров.
compliance-records-name = Название
compliance-records-source = Источник
compliance-records-generated = Сформировано
compliance-records-custom = Добавлено вами
compliance-records-off = выключено
compliance-records-actions = Действия
compliance-records-enabled = Включать в экспорт и в представление пользователя
compliance-records-save = Сохранить
compliance-records-edit = Изменить
compliance-records-delete = Удалить
compliance-records-add-activity = Добавить вид обработки
compliance-records-add-processor = Добавить субобработчика
compliance-records-export-csv = Экспорт в CSV
compliance-records-export-json = Экспорт в JSON
compliance-records-export-html = Экспорт в HTML
compliance-records-field-purpose = Цель
compliance-records-field-legalBasis = Правовое основание
compliance-records-field-subjects = Категории лиц
compliance-records-field-categories = Категории данных
compliance-records-field-recipients = Получатели
compliance-records-field-transfers = Передачи
compliance-records-field-retention = Срок хранения
compliance-records-field-security = Меры безопасности
compliance-records-field-location = Расположение
compliance-records-field-safeguards = Гарантии
compliance-records-field-url = Ссылка
compliance-records-field-notes = Примечания
compliance-dpia-intro = Зафиксируйте оценку воздействия для функции или вида обработки: опишите её, оцените каждый риск по вероятности и тяжести, отметьте, что его снижает, и отслеживайте пересмотр. Этот реестр хранит вашу оценку; он не решает, обязательна ли она.
compliance-dpia-suggested = Предлагаемые оценки
compliance-dpia-suggested-note = Эти функции включены, а оценки для них в реестре нет.
compliance-dpia-start = Начать с шаблона
compliance-dpia-feature-assistant = ИИ-ассистент
compliance-dpia-feature-openTracking = Отслеживание открытий
compliance-dpia-feature-analytics = Аналитика
compliance-dpia-register = Реестр
compliance-dpia-empty = Оценок пока нет.
compliance-dpia-title = Заголовок
compliance-dpia-status = Состояние
compliance-dpia-version = Версия
compliance-dpia-review-date = Дата пересмотра
compliance-dpia-due = Пора пересмотреть
compliance-dpia-overdue = Просрочено
compliance-dpia-new = Новая оценка
compliance-dpia-template = Шаблон
compliance-dpia-create = Создать
compliance-dpia-saved = Сохранено.
compliance-dpia-status-draft = Черновик
compliance-dpia-status-review = На рассмотрении
compliance-dpia-status-approved = Утверждена
compliance-dpia-status-needs-prior-consultation = Требуется предварительная консультация
compliance-dpia-template-generic = Общий
compliance-dpia-template-assistant = ИИ-ассистент
compliance-dpia-template-email-tracking = Отслеживание электронной почты
compliance-dpia-template-large-scale-monitoring = Мониторинг в крупном масштабе
compliance-dpia-template-new-processor = Новый обработчик
compliance-dpia-field-description = Описание обработки
compliance-dpia-field-purposes = Цели
compliance-dpia-field-necessity = Необходимость
compliance-dpia-field-proportionality = Соразмерность
compliance-dpia-field-mitigations = Общие меры снижения риска
compliance-dpia-field-dpoOpinion = Мнение ответственного за защиту данных
compliance-dpia-field-consultation = Консультации (кто консультировался, надзорный орган)
compliance-dpia-field-notes = Примечания
compliance-dpia-risks = Риски
compliance-dpia-matrix = Матрица рисков, номера рисков по вероятности и тяжести
compliance-dpia-risk = Риск
compliance-dpia-risk-description = Описание риска
compliance-dpia-likelihood = Вероятность
compliance-dpia-severity = Тяжесть
compliance-dpia-score = Оценка
compliance-dpia-mitigations = Меры снижения риска
compliance-dpia-residual-likelihood = Остаточная вероятность
compliance-dpia-residual-severity = Остаточная тяжесть
compliance-dpia-residual = Остаточный риск
compliance-dpia-add-risk = Добавить риск
compliance-dpia-level-low = низкий
compliance-dpia-level-medium = средний
compliance-dpia-level-high = высокий
compliance-dpia-level-veryHigh = очень высокий
compliance-dpia-attachments = Вложения (ссылки или текст)
compliance-dpia-link-label = Подпись
compliance-dpia-link-url = Ссылка
compliance-dpia-link-text = Текст
compliance-dpia-add-link = Добавить вложение
compliance-dpia-history-row = Версия { $version }: { $status }, автор { $by }, { $date }
compliance-dpia-export-html = Экспорт в HTML
compliance-dpia-export-json = Экспорт в JSON
compliance-card-breaches = Регистрируйте нарушения защиты персональных данных, отслеживайте срок уведомления и готовьте уведомление для надзорного органа и сообщение для затронутых лиц.
compliance-card-encryption = Что шифруется при хранении, как это проверялось, ключ базы данных и проверка, которую можно запустить.

compliance-record-guide-step-0 = Описать рекорд

compliance-record-guide-step-1 = Документируйте детали

compliance-record-guide-step-2 = Обзор и спасение

compliance-record-guide-activity-0 = Опишите одну обработную деятельность и почему ваша организация проводит ее.

compliance-record-guide-activity-1 = Укажите, чьи данные вы обрабатываете, куда их передаёте и сколько времени храните. Сверяйтесь с действующими правилами вашей организации.

compliance-record-guide-activity-2 = Проверьте деятельность, прежде чем добавить ее в регистр. Поле белого цвета отображаются как драйверы.

compliance-record-guide-processor-0 = Идентифицируйте поставщика и услуги, которые он предоставляет для вашей организации.

compliance-record-guide-processor-1 = Документировать гарантии и ссылки на соответствующие условия или документацию о конфиденциальности поставщика.

compliance-record-guide-processor-2 = Проверьте подробности поставщика, прежде чем добавить его в регистр. Поле белого цвета отображаются как пакеты.

compliance-record-guide-name-activity = Используйте определенный заголовок, например, доставку бюллетеней.

compliance-record-guide-name-processor = Введите юридическое или зарегистрированное имя поставщика.

compliance-record-guide-field-purpose = Расскажите, почему требуется обработка или что делает поставщик.

compliance-record-guide-field-legalBasis = Запишите правовую основу, которую ваша организация установила для этой деятельности.

compliance-record-guide-field-subjects = Список групп пострадавших, таких как сотрудники или абоненты.

compliance-record-guide-field-categories = Список типов персональных данных, включающих, например, электронные адреса или идентификаторы учетной записи.

compliance-record-guide-field-recipients = Идентифицировать команды или внешние организации, которые получают данные.

compliance-record-guide-field-transfers = Описание любых международных переходов и применяемых гарантий.

compliance-record-guide-field-retention = Назначайте период содержания или событие, вызывающее удаление.

compliance-record-guide-field-security = Опишите такие меры, как контроль доступа, шифрование и аудиторский учет.

compliance-record-guide-field-location = Список, где провайдер обрабатывает или хранит данные.

compliance-record-guide-field-safeguards = Запишите договорные и технические гарантии, которые вы проверили.

compliance-record-guide-field-url = Надо предоставить ссылку на соответствующую документацию или условия поставщика.

compliance-record-guide-field-notes = Добавить контекст для будущих отзывов, например, владельца или дата обзора.
