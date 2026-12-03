# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = ИИ-ассистент
assist-heading = ИИ-ассистент
assist-transcript-label = Беседа с ИИ-ассистентом
assist-proposed-action = Предлагаемое действие
assist-outbox-note = Это поместит сообщение в ваши «Исходящие». Ничего не будет отправлено, пока вы не подтвердите отправку там.
assist-review-outbox = Проверить в «Исходящих»
assist-review = Проверить
assist-empty = Попросите ИИ-ассистента кратко изложить, составить черновик или что-нибудь найти. Он может предлагать действия, но подтверждаете их всегда вы сами.
assist-error = ИИ-ассистент сейчас не может ответить.
assist-input-label = Сообщение для ИИ-ассистента
assist-input-placeholder = Спросите ИИ-ассистента…
assist-thinking = Обдумывает…
assist-ask = Спросить

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Помощь в написании
assist-proofread-subject = Проверить тему
assist-apply-subject = Применить к теме
assist-composer-toolbar = Инструменты редактора
assist-tool-grammar = Исправить грамматику
assist-tool-rewrite = Переписать
assist-tool-tone = Изменить тон
assist-tool-translate = Перевести
assist-toolarg-tone = Тон
assist-toolarg-translate = Язык
assist-tone-neutral = Нейтральный
assist-tone-friendly = Дружелюбный
assist-tone-formal = Официальный
assist-tone-concise = Краткий
assist-tone-assertive = Уверенный
assist-busy = { $label }…
assist-composer-empty-error = Сначала напишите что-нибудь.
assist-composer-error = ИИ-ассистент сейчас не может это выполнить.
assist-composer-decrypted-withheld = Не отправлено ИИ-ассистенту: этот черновик может содержать текст из зашифрованного сообщения, а отправлять расшифрованное содержимое не разрешено.
assist-suggested-edit = Предлагаемая правка
assist-apply-draft = Применить к черновику
assist-discard = Отклонить

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Предлагаемые метки
assist-apply-auto = Применять автоматически
assist-apply-label = Применить { $label }
assist-remove-label = Убрать { $label }
assist-apply = Применить
assist-undo = Отменить

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Удерживайте для диктовки
assist-dictate-stop = Остановить диктовку
assist-dictate-hold-text = Удерживайте для диктовки
assist-dictate-listening = ● Слушаю…
assist-dictate-endpoint-note = Аудио расшифровывается конечной точкой вашего ИИ-ассистента.
assist-dictate-err = Ошибка диктовки.
assist-transcribe-err = Не удалось расшифровать аудио.
assist-mic-err = Микрофон недоступен.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Смысловой поиск
assist-semantic-note = Текст запроса отправляется конечной точке вашего ИИ-ассистента для ранжирования по смыслу.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Что может покинуть это устройство
assist-left-1 = выбранный текст сообщения (тема + текст) для выбранной функции
assist-left-2 = хост конечной точки, куда он был отправлен
assist-left-3 = никогда: содержимое со сквозным шифрованием (исключено по умолчанию)
assist-left-4 = никогда: вложения (исключены по умолчанию)
assist-left-5 = никогда: ваши учётные данные или другие учётные записи
assist-disclosure-off = ИИ-ассистент выключен. Никакое содержимое сообщений не покидает это устройство.
assist-disclosure-sentence = Когда вы используете инструмент ИИ-ассистента, выбранный текст сообщения передаётся через прокси на { $host }. { $excl } Отправка никогда не выполняется автоматически — вы всегда подтверждаете её, прежде чем что-либо покинет «Исходящие».
assist-disclosure-excl-one = Он никогда не отправляет { $a }.
assist-disclosure-excl-two = Он никогда не отправляет { $a } и { $b }.
assist-disclosure-admin-allowed = Ваш администратор разрешил отправку зашифрованного содержимого и вложений.
assist-disclosure-autotag = Автоматические метки включены: каждый раз, когда вы открываете сообщение, его тема и превью отправляются на { $host }, чтобы предложить метки, без какого-либо выбора с вашей стороны.
assist-excluded-e2ee = содержимое со сквозным шифрованием
assist-excluded-attachments = вложения

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = ИИ-ассистент

assist-settings-help = Выберите, к чему может прийти и предложить помощник. Все действия требуют пересмотра. Применяются дефекты и блоки администратора. Провайдерские профили и потолки обмена данными управляются вашим администратором.

assist-setting-instructions = Помощник инструкции

assist-setting-instructions-help = Ваши предпочтения для тона, рабочего потока и ответов. Вверх к 8,000 И персонажей . Эти инструкции отправляются вашему конфигурированному поставщику.

assist-setting-includeMessageContext = Поделиться выбранными сообщениями прогнозы

assist-setting-includeMessageContext-help = Дозвольте субъектам, отправителям и прогнозам, которые вы выбираете, чтобы добраться до конфигурированного поставщика.

assist-setting-contextLimit = Предыдущая запись По запросу

assist-setting-contextLimit-help = Ограничить количество сообщений, пересмотренных по запросу, от 1 до 50.

assist-setting-historyLimit = Предыдущая запись Обмен на ответ

assist-setting-historyLimit-help = Включите до 30 предыдущих поворотов в пределах одного и того же счета и папки. нулевая отключает историю. Clear chat удаляет историю этой сессии.

assist-setting-allowSearch = Найти и открыть сообщения

assist-setting-allowSearch-help = Показать поиск сообщений, открыть сообщения и перечислить папки. результаты поиска остаются в почтовой коробке до тех пор, пока вы не выберете их в контексте.

assist-setting-allowArchive = Рекомендуем, где архивировать сообщения

assist-setting-allowArchive-help = Допускает пересмотренные архивные действия и стратегию контекста ИИ в Smart Archive. Деактивируется по умолчанию. ИИ-добываемые места всегда требуют подтверждения.

assist-setting-allowSettings = Предлагаем изменения в моих настройках

assist-setting-allowSettings-help = Допускает пересмотренные изменения ограниченного набора предпочтений чтения, внешнего вида и Smart Archive.Ассистент не может предоставить себе разрешения или изменить контрольные меры безопасности.

assist-setting-allowIndexing = Поправка по почтовой почте

assist-setting-allowIndexing-help = Разрешить перестроение локального поискового индекса этого почтового ящика в режиме движка после подтверждения. Это может занять время. Почта не передаётся поставщику ИИ, а индексы других пользователей остаются без изменений.

assist-setting-allowTriggers = Правила автоматизации

assist-setting-allowTriggers-help = Выполните в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы в режиме операционной работы.

assist-setting-archiveInstructions = Архив инструкции

assist-setting-archiveInstructions-help = Опишите, как вы организуете почту. Для подбора контекста ИИ учитывает эти инструкции, подходящие правила для отправителей и предпросмотр связанных сообщений. Стандартные папки никогда не предлагаются как места назначения.

assist-setting-archiveRules = Правила домена и домена

assist-setting-archiveRules-help = Добавьте инструкции для всех отправителей, одного точного отправителя или одного точного домена.Правила соответствия разрешены в порядке списка, после общих инструкций.

assist-setting-triggers = Правила автоматизации

assist-setting-triggers-help = Каждый разрыватель начинается с инвалидности. Правила входной почты выполняются только в то время, когда это рабочее пространство открыто, в большинстве случаев один раз в холодное время. Если несколько совпадают с приходом, то первое доступное правило выполняется. Правила входной перерыва, в то время как ответ идет вперед.

assist-archive-rule = Архив Правило

assist-rule-enabled = Включена

assist-rule-match = Матч

assist-match-all = Все отправителя

assist-match-sender = Точный адрес отправителя

assist-match-domain = Точный доменный передатчик

assist-rule-pattern = Адрес или домен

assist-rule-prompt = Инструкции

assist-remove-rule = Удаление правила

assist-add-archive-rule = Добавить правило архивирования

assist-rule-default-prompt = Преферируйте папку, используемую для связанных сообщений.

assist-trigger-name = Название правила

assist-trigger-event = бег, когда

assist-trigger-manual = Ручно пробегать

assist-trigger-incoming = Новый почтовый пришелся

assist-trigger-cooldown = Продолжение между пробегами (минуты)

assist-add-trigger = Добавить быстрое вытягивание

assist-trigger-default-name = Новое правило автоматизации

assist-trigger-default-prompt = Отправьте эти сообщения и предложите любые полезные следующие шаги.

assist-save-rules = Спасти правила

assist-invalid-rules = Проверьте правила поля, уникальные ID и ограничения перед сбережением.

assist-action-unavailable = Данное действие недоступно, отключено по политике или имеет недействительные параметры.

assist-action-completed = Заявки обрабатываются по почтовой почтой. Проверьте список сообщений для изменений. Завершенные архивные действия имеют Undo-контроль.

assist-search-opened = Результаты поиска готовы в почтовой коробке. Выберите сообщения в контекстном пикере, прежде чем поделиться ими с помощником.

assist-index-completed = Индекс реконструкции завершен: { $indexed } Индексированные сообщения, { $failed } Неудачно

assist-run-trigger = бег { $name }

assist-dismiss-result = Результат распада

assist-review-action-title = Обзор Ассистент действий

assist-review-action-help = Проверьте инструмент и точные параметры ниже. подтверждение выполняет эту акцию с помощью разрешений почтовой почты. контент электронной почты может повлиять на предложения; проверьте назначение и пораженные сообщения.

assist-confirm-action = Потвърждение действий

assist-action-failed = Действие не могло быть завершено. оно может быть недоступным, заблокированным или принадлежать к переменной почтовой коробке.

assist-include-context = Включение в состав выбранного контекста ({ $count })

assist-clear-chat = Яркий разговор

assist-stop = Спрете ответы

assist-context-picker = Общая информация ({ $count } Выбранный )

assist-context-picker-help = Выберите темы и предпросмотр сообщений в списке текущего почтового ящика или в результатах поиска. Передаются только выбранные данные. Текст сообщений и вложения не передаются.

assist-tools-title = Доступные инструменты и разрешения

assist-tool-enabled = Допустим с пересмотром

assist-tool-disabled = инвалиды в установках

assist-setting-enabled = Умение ассистентов

assist-setting-enabled-help = Включите или отключите Помощник для почтовой коробки. Вы можете переключить его из Появления.

assist-enable-section = А Ассистент

assist-enable-help = Нажмите Assistant обратно, чтобы использовать его и увидеть его настройки.

assist-index-status = Индекс поиска: { $documents } Документы / { $messages } Индексируемые сообщения. { $busy }

assist-index-busy = Реконструкция идет в ход.

assist-index-idle = Никакой реконструкции не идет.

assist-tool-drafts-create = Создайте проект для обзора

assist-tool-mail-search = Поиск сообщений

assist-tool-mail-read = Откройте сообщение

assist-tool-folders-list = Список моих папок

assist-tool-mail-archive = Архив сообщения

assist-tool-mail-smartArchive = Smart Archive сообщения

assist-tool-settings-list = Показать поддерживаемые предпочтения

assist-tool-settings-set = Изменить предпочтение

assist-tool-index-status = Проверьте мой поисковый индекс

assist-tool-index-rebuild = Остановите мой поисковый индекс

assist-tool-triggers-list = Показать мою скорость трейлеров

assist-tool-triggers-run = Запустить быстрое выдвижение

assist-review-messages = Послания, которые затрагивают: { $count }

assist-review-current-value = Текущая стоимость : { $value }

assist-review-new-value = Новая ценность : { $value }

assist-review-draft-help = Это открывает проект в композиторе. Пересмотреть получателей и содержимое перед отправлением.

assist-review-parameters = Точные параметры действия

assist-share-result = Продолжайте с этими результатами

assist-share-result-help = Продолжайте делиться этими результатами с конфигурированным поставщиком. результаты поиска и сообщения включают в себя ограниченные темы, отправителя и прогнозы. Никаких дальнейших действий не происходит без обзора.

assist-trigger-wait = Этот разрывчик ждет своего минимального интервала или текущего ответа, чтобы завершить.

assist-turn-context = Контекстные элементы, выбранные для этого поворота: { $count }

assist-turn-disclosure = Что было поделиться с этой ответом

assist-turn-withheld = Закрыт по воротам

assist-tab-general = Чат и конфиденциальность

assist-tab-permissions = Что он может сделать

assist-tab-archive = Архив

assist-tab-admin-policy = Политика развертывания

assist-tab-profiles = Поставщики, поставщики и ограничения

assist-limits-title = Запрос и токенные бюджеты

assist-limits-help = «Зеле» означает неограниченное. Пятьчасовые окна используют фиксированные UTC букеты; недели восстанавливают понедельник в 00:00 В UTC И профиль и пользовательские ограничения применяются. Токи включают в себя вход и выход. Заявки резервируют расчетный вход плюс запланированное разрешение на ответ; отсутствующие пользователи или заброшенные потоки сохраняют эту резервацию. Официальные абоненты не выполняют ответную копь: может быть, излишняя сумма будет начислена позже и может превышать бюджет. Эти бюджеты отделены от субсидий по подписке поставщика.

assist-limits-invalid = Проверьте полный запрос и токенные границы и положительный предел выхода.

assist-limit-requestsPerMinute = Запросов в минуту

assist-limit-requestsPer5h = Заявки на 5 часов

assist-limit-requestsPerWeek = Заявки на неделю

assist-limit-tokensPer5h = Чат токены за 5 часов

assist-limit-tokensPerWeek = Чат токены в неделю

assist-limit-maxOutputTokens = Максимальный объем токенов по ответе

assist-usage-title = Профиль и использование

assist-usage-refresh = освещенное использование

assist-usage-unavailable = Использование не может быть загружено для этого почтового ящика.

assist-usage-profile = Признанный профиль : { $profile }

assist-usage-deployment = По умолчанию для развёртывания

assist-usage-unlimited = Без ограничений

assist-usage-assist-requests-minute = Запрошуем в этот момент: { $used } / { $limit }Ресеты { $reset }.

assist-usage-assist-requests-fivehour = Заказать это 5-часовое окно: { $used } / { $limit }Ресеты { $reset }.

assist-usage-assist-requests-week = Заявки на эту неделю: { $used } / { $limit }Ресеты { $reset }.

assist-usage-assist-tokens-fivehour = Токи, используемые или зарезервированные в этом пятичасовом окне: { $used } / { $limit }Ресеты { $reset }.

assist-usage-assist-tokens-week = Токи, используемые или зарезервированные на этой неделе: { $used } / { $limit }Ресеты { $reset }.

assist-streaming-toggle = Поток отвечает, когда они приходят

assist-chat-new-title = Новый чат

assist-chat-new = Новый чат

assist-chat-float = Плот или реатак чат

assist-chat-tabs = Помощник разговора

assist-chat-rename = Переименовать { $name }

assist-chat-rename-short = Переименовать

assist-chat-close = Близо { $name }

assist-chat-title = Заголовок разговора

assist-chat-save-title = Защита титула

assist-chat-history = История чата

assist-chat-reopen = Открыть заново

assist-chat-delete-history = Изъятие спасенного разговора

assist-chat-history-help = История шифруется на этом устройстве и относится только к этому почтовому ящику. Срок хранения беседы истекает через { $days } дн. бездействия. Закрытие вкладки сохраняет записанную беседу.

assist-chat-loading-history = Открытие истории чата...

assist-chat-tab-limit = Закрыть разговорочную таблицу, прежде чем открыть другую. { $count } И табс

assist-history-unavailable = Приватная история не может быть сохранена или открыта.Этот разговор остается в памяти; никакой копии жалобы не хранится.

assist-agent-settings-title = Задачи и одобрения

assist-agent-admin-allows-bypass = Ваш администратор позволяет перейти подтверждение действий, которые вы позволили.

assist-agent-admin-forbids-bypass = Ваш администратор требует подтверждения действий. Вы не можете преодолеть это ограничение.

assist-agent-admin-allows-destructive = Ваш администратор позволяет вам включить разрушительные инструменты помощника.

assist-agent-admin-forbids-destructive = Используется инструмент удаления и пустой папки, который отключается вашим администратором.

assist-agent-active = Мод агентства: { $steps } от { $max } Допустимые результаты инструмента могут быть распространены с вашим конфигурированным поставщиком.

assist-agent-review-mode = Шаблон: предложения ждут вашего обзора. В настройках разрешите режим агента для ограниченных, многоступенчатых рабочих потоков.

assist-agent-next-step = Продолжение рабочего потока агента с результатами инструментов

assist-agent-limit = Агент достиг установленного предела действия-ступления.Начните новую просьбу продолжить.

assist-agent-stop = Спрей рабочий поток агента

assist-agent-stopped = Рабочий поток агента прекращается.Действие, которое уже прогрессирует, может закончиться; дальнейших действий не начнется.

assist-selection-changed = Выбранные сообщения : { $count }

assist-empty-review-opened = Потвърждение папки почтовой коробки открыто. ничего не запечатано, пока не подтвердите его текущий счёт и исход.

assist-empty-completed = Окончалась работа по почтовому поле.Последуйте почтовую ящику для окончательного результата.

assist-unsubscribe-one-click = Заявка на одноклик отключения подписки в списке прошел успешно.

assist-unsubscribe-draft = В композиторе открывается проект отключения подписки. пересмотреть его и отправить его с помощью обычных контрольных систем Outbox.

assist-unsubscribe-reader = Этот список требует подтверждения на своем сайте. читатель сообщений открыт; используйте его контрольные системы «Отключение» для проверки ссылки.

assist-review-destructive = Сообщения могут быть перемещены в корзину, а при очистке некоторых папок — удалены навсегда. Внимательно проверьте список сообщений и запрос на подтверждение.

assist-review-unsubscribe = Дестинация отключения подписки читается из аутентифицированных данных почтовой коробки сообщения. запросы с одним кликом используют прокси приложения. Отключение подписки по почте открывает проект для отправки.

assist-tool-mail-related = Найти связанные сообщения из этого отправителя

assist-tool-mail-move = Перемещение сообщений в папку

assist-tool-mail-markRead = Маркировать сообщения читать или не читать

assist-tool-mail-delete = Изъятие сообщений в Trash

assist-tool-mail-unsubscribe = Отключить подписку с помощью этого сообщения

assist-tool-selection-set = Выберите конкретные сообщения

assist-tool-selection-all = Выберите все сообщения в текущем виде

assist-tool-selection-clear = Яркий выбор сообщений

assist-tool-folders-empty = Открыть папку с подтверждением родной

assist-tool-outbox-list = Проверьте мой аутборд

assist-setting-streaming = Показать ответ, когда они приходят

assist-setting-streaming-help = Отключите это, чтобы отобразить каждую ответы, когда она завершена.

assist-setting-chatHistory = Сохраняйте историю чата

assist-setting-chatHistory-help = Сохраните завершенные разговоры в шифрованном тайме частного устройства. Отключение этого очищает историю, сохранившуюся для этого почтового ящика. Нет падения файлов хранения жалоб.

assist-setting-chatHistoryDays = Сохраняйте историю чата (дневные)

assist-setting-chatHistoryDays-help = Сохраняйте криптовалютную историю разговора для 1 Для 3,650 Дни недействительности.

assist-setting-maxChatTabs = Открытые чаты сразу

assist-setting-maxChatTabs-help = Дозвольте 1 Для 20 Независимые разговоры. Закрытие клавиши останавливает ее ожидаемый ответ и сохраняет историю, когда она включена.

assist-setting-allowDictation = Диктаторские чаты

assist-setting-allowDictation-help = Серверная транскрипция все еще требует диктационной способности назначенного портала; распознавание речи браузера следует разрешению микрофона браузера.

assist-setting-allowFloating = Открытые чаты в отдельном окне

assist-setting-allowFloating-help = Используйте существующее отключенное рабочее пространство в приложении с той же темой, границей счета и состоянием разговора.

assist-setting-agentMode = Работа через несколько шагов

assist-setting-agentMode-help = Продолжайте ограниченный рабочий поток с использованием разрешенных результатов инструмента. Результаты могут быть автоматически распределены с конфигурированным поставщиком. Действия все еще требуют подтверждения, если как администратор, так и политика пользователя явно не позволяют его пересечь.

assist-setting-skipConfirmations = Задайте заявку меньше раз

assist-setting-skipConfirmations-help = Требуется разрешение администратора и режим агента. Это скапливает только обзор помощника. права почтовой почты, ограничения администратора, проверки отправки, подтверждение пустоты папки и обзор отключения подписки все еще применяются.

assist-setting-allowDelete = Перемещение сообщений в Пост и пустые папки

assist-setting-allowDelete-help = Инструменты удаления ассистента требуют разрешения администратора. Удалённые сообщения попадают в корзину, а действие можно отменить обычным способом. При очистке папки по-прежнему показываются число сообщений и запрос на подтверждение окончательного удаления.

assist-setting-allowOrganize = Перемещение, маркировка и выберите сообщения

assist-setting-allowOrganize-help = Допускает пересмотренный перемещение, ознакание чтения или нечтения, выберите конкретные сообщения, выберивайте текущий вид и отбор очистки. Объемные аргументы инструмента связаны с 50 Ошибочные ID

assist-setting-allowUnsubscribe = Помогите отключить подписку с почтовых списков

assist-setting-allowUnsubscribe-help = Данные для отписки берутся из заголовков рассылки. Отписка в один клик использует прокси приложения, отписка по почте открывает черновик, а отписка через сайт открывает проверку ссылки в окне чтения.

assist-setting-allowDraft = Пишите электронные проекты

assist-setting-allowDraft-help = Открытый текст, предложенный помощником, в обычном композиторе.Ассистент никогда не подает проект для отправки.

assist-setting-allowOutbox = Проверьте Queued Messages

assist-setting-allowOutbox-help = Прочитайте статус ограниченного представления и темы.Этот инструмент не может выпустить, вывести, отменить или отправить отверженные сообщения.

assist-setting-allowReadBody = Читать текст с одобрением

assist-setting-allowReadBody-help = Когда вы пересматриваете действие Read message, включите до 12,000 Характеристики сервера-хозяина плоского текста в его результате. Выбранное-контекстное обмен и потолки данных портала все еще применяются. Дешифрованный клиент-лишь контент не зафиксируется.

assist-setting-agentMaxSteps = Действия по запросу

assist-setting-agentMaxSteps-help = Сталкивайте после 1 Для 20 Инструмент-акция шагов по запросу. Новый четкий запрос начинает новый предел.

assist-subscription-title = Подписные связи

assist-subscription-help = Подключите свою собственную подписку через назначенного официального клиента. ограничения плана поставщика отделены от бюджетных заявок Mailwoman.

assist-subscription-codex = ЧатГПТ / Кодекс подпись

assist-subscription-claude = Клод подписывается через Клод Код

assist-subscription-own-account = Ваш аутентифицированный счет

assist-subscription-connected = Связан как { $account }.

assist-subscription-disconnected = Подписаний не подключается ни один аутентифицированный абонент.

assist-subscription-client-unavailable = Официальный клиент недоступен или не аутентифицирован. проверьте свой назначенный профиль и утвержденный исполняется с администратором.

assist-subscription-failed = Подписный связь не может быть обновлен. Проверьте назначенный профиль и клиент, а затем обновляйте.

assist-subscription-device-help = Откройте официальную страницу подписки и введите код устройства.Приложение проверяет завершение до истечения срока действия кода.

assist-subscription-open-login = Официальный открытый sign-in

assist-subscription-expires = Код устройства истекает { $date }.

assist-subscription-window = { $percent }% используется в { $minutes }Провайдер окна минуты. ресеты { $reset }.

assist-subscription-claude-token-help = Запускайте токен установки кладо в собственном аутентифицированном терминале, затем поместите полученный токен установки. Он шифрован на сервере, никогда не возвращается и очищается от этого ввода после подачи.

assist-subscription-setup-token = Клод установил токен

assist-subscription-connect = Подключение подписки

assist-subscription-refresh = Обновление связи

assist-subscription-disconnect = Отключить подписку

assist-subscription-disconnect-title = Отключите эту подписку?

assist-subscription-disconnect-help = Учищает только изолированные идентификации этого пользователя и профиля и приостановленный вход.

assist-stats-title = АКТИВНОСТЬ И ПЕРВЕННОСТЬ

assist-stats-help = Содержание запросов без контента в общей сложности и тенденциях. Содержание сообщений, предложения и ответы никогда не включаются в эти статистические данные.

assist-stats-loading = Использование статистических данных...

assist-stats-unavailable = Статистика AI недоступна. попробуйте освежить.

assist-stats-window = Последний { $days } Дни · активные запросы отражают только этот процесс сервера.

assist-stats-accounting = Токенные тотали используют данные использования или оцененные резервы. Оценка запросов идентифицирует последний. Процентилы задержки являются верхними границами гистограммы букета.

assist-stats-empty = В этот период никаких запросов нет.

assist-stats-profiles = Наиболее активные профили

assist-stats-users = Большинство активных пользователей

assist-stats-tokens = Тоталий Токио

assist-stats-requests = Запросы

assist-stats-completed = Завершено

assist-stats-errors = Ошибки

assist-stats-cancelled = Отменено

assist-stats-blocked = Заблокировано

assist-stats-active = Активный в этом процессе

assist-stats-inputTokens = Входные токены

assist-stats-outputTokens = Токенты выхода

assist-stats-estimatedRequests = Оцениваемые запросы на использование

assist-stats-latencyMeanMs = Значение латенции

assist-stats-latencyP50Ms = P50 латентность (высокая ограничение)

assist-stats-latencyP95Ms = П95 латентность (высокая ограничение)

assist-review-unsubscribe-target = Рецензия на метод отключения: { $method }Если эта цель изменится, то действие отказывается.

assist-stats-latency-tail = Более 10 минут

assist-stats-profile = Профиль

assist-stats-user = Пользователь

assist-goal-title = Цели и задачи

assist-goal-help = Выполните ограниченные цепочки действий с вашими существующими разрешениями. Отрывные или восстановленные цели требуют рецидива. Спрека предотвращает дальнейшие шаги; в полете может закончиться изменение почтовой коробки.

assist-goal-objective = Цель

assist-goal-start = Начало цели

assist-goal-pause = Приостановить

assist-goal-resume = Возобновить

assist-goal-cancel = Отменить цель

assist-goal-progress = { $turns } Модель поворачивается { $steps } попытки действий · { $retries } ПЕРТИРЫ

assist-goal-tasks = Цепь заданий

assist-goal-activity = Совокупность деятельности

assist-goal-activity-help = Хост-рекордные действия и результаты. частный образный аргумент никогда не показан или не хранится здесь.

assist-goal-saved = Спасенные цели

assist-goal-storage-error = Зашифрованное хранилище цели недоступно.Прогресс доступен только тогда, когда это рабочее пространство остается открытым.

assist-goal-source-error = Для сохранения этой цели требуется проверенная почтовая коробка и орган хранения.

assist-goal-retrying = Отмена перерыва модели запроса

assist-task-dependencies = После этого: { $tasks }

assist-config-title = Наборы настроек

assist-tool-todo-list = Список целей заданий

assist-tool-todo-plan = Планирование цепочки задач

assist-tool-todo-update = Обновление задания

assist-tool-goal-status = Читать цели прогресс

assist-setting-configurations = Настройка пресета

assist-setting-configurations-help = Выберите, как ответный ассистент реагирует и какие разрешенные действия он может использовать.

assist-setting-activeConfiguration = Пресс в использовании

assist-setting-activeConfiguration-help = Выберите встроенный пресет или один, который вы настроили.

assist-goal-status-running = Выполняется

assist-goal-status-waiting-permission = Ожидает одобрения

assist-goal-status-paused = Приостановлено

assist-goal-status-blocked = Заблокирован; необходимо пересмотреть или пересмотреть

assist-goal-status-completed = Завершено

assist-goal-status-cancelled = Отменено

assist-goal-status-limited = Ограничение достигнуто

assist-task-status-pending = Ожидает

assist-task-status-running = Выполняется

assist-task-status-completed = Завершено

assist-task-status-blocked = Заблокировано

assist-goal-event-started = Цель начинается или восстанавливается

assist-goal-event-turn = Модель запуска начинается

assist-goal-event-review = Действия в ожидании одобрения

assist-goal-event-tool = Попытка действий

assist-goal-event-retry = Модель запроса Retry

assist-goal-event-paused = Цель перерыва

assist-goal-event-blocked = Запрет или снижение цели

assist-goal-event-completed = Цель завершена

assist-goal-event-cancelled = Цель отменена

assist-goal-event-limited = Определенный лимит достигнут

assist-setting-agentGoals = Работа по достижению цели

assist-setting-agentGoals-help = Продолжайте активные цели до тех пор, пока не достигнут завершенные, блокированные, остановленные или установленные границы.

assist-setting-agentPersistence = Защитите цели, чтобы снова вернуться позже

assist-setting-agentPersistence-help = Сохраняйте ограниченный статус цели и заданий в шифрованном браузере. восстановленные цели всегда требуют четкого резюме.

assist-setting-activitySummaries = Покажите прогресс и завершенные действия

assist-setting-activitySummaries-help = Покажите хостинг-записанные действия и результаты, без частного моделирания.

assist-setting-allowTaskTools = Планирование и траектории задач

assist-setting-allowTaskTools-help = Дозвольте пересмотренные планы задач, цепочки зависимости, обновления задач и запросы о прогрессе. Это не дает разрешений по почтовой почте.

assist-setting-agentGoalMaxTurns = Искания по цели

assist-setting-agentGoalMaxTurns-help = Дозвольте 1 Для 100 Модель запросов по цели, включая неудачные запросы. В дефолте : 20.

assist-setting-agentGoalMaxRetries = Возвращение по цели

assist-setting-agentGoalMaxRetries-help = Дозвольте 0 Для 3 Отзывы о неудачных моделях. Мутации почтовой коробки никогда не выводятся автоматически. В дефолте : 1.

assist-setting-agentGoalRetentionDays = Защитите цели (за дни)

assist-setting-agentGoalRetentionDays-help = Защитите шифрованные цели для 1 Для 3650 Дни → В дефолте : 30.

assist-config-help = Предельный настройка устанавливает стиль ответа и действия, которые может использовать помощник в пределах ваших разрешений.

assist-config-active = Пресс в использовании

assist-config-edit = Прессет для редактирования

assist-config-copy = Копировать и персонализировать

assist-config-copy-name = { $name } Копирование

assist-config-delete = Предыдущая запись Предыдущая запись

assist-config-preset-help = Встроенные пресеты читаются только. копировать один для их персонализации.

assist-config-name = Пресс-имя

assist-config-mode = Как она работает

assist-config-mode-chat = Чат и обзор каждой акции

assist-config-mode-agent = Работа через несколько шагов

assist-config-personality = Ответ стиль

assist-config-personality-balanced = Сбалансированный

assist-config-personality-concise = Краткий

assist-config-personality-friendly = Дружелюбный

assist-config-personality-analytical = Аналитический

assist-config-personality-custom = Принципы персонализированных инструкций

assist-config-instructions = Инструкция для этого пресета

assist-config-profile = Провайдер профиль ссылки

assist-config-profile-help = Данное ссылку не меняет вашего администратора-назначаемого поставщика или его ограничений доступа.

assist-config-profile-unresolved = Профильное ссылку здесь не проверено.

assist-config-confirmation = Акция подтверждает

assist-config-confirm-policy = Используйте дефолтные одобрения

assist-config-confirm-always = Всегда просите подтверждение

assist-config-tools = Разрешённые действия

assist-config-tools-mail = Послания и проекты

assist-config-tools-folders = Файлы и селекция

assist-config-tools-preferences = Настройки и поисковая поддержка

assist-config-tools-tasks = Задачи и автоматизация

assist-config-tool-confirmation = Запросить одобрение

assist-config-tool-confirmation-label = одобрение для { $tool }

assist-config-preset-chat = Чат

assist-config-preset-triage = Триаж

assist-config-preset-drafting = Дизайн

assist-config-preset-research = Исследования

assist-config-preset-organizing = Организация

assist-translate-message = Перевести письмо с помощью ИИ
assist-translate-message-share = При переводе тема и текст письма передаются настроенному поставщику ИИ.
assist-translate-message-unavailable = Текст письма недоступен. Повторите попытку после загрузки письма.
assist-translate-message-withheld = Текущая политика обмена данными запрещает передавать это письмо поставщику ИИ.

assist-automatic-translation = Перевод с помощью ИИ
assist-setting-autoTranslateMessages = Автоматически переводить открытые письма
assist-setting-autoTranslateMessages-help = Включите эту настройку, чтобы переводить открытые письма на язык приложения. Если передача сообщений разрешена, тема и текст письма отправляются настроенному поставщику ИИ.
