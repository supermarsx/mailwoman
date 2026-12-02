# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = ИИ-ассистент
assist-admin-intro = ИИ-ассистент отправляет содержимое почты на настроенную здесь конечную точку ИИ, когда пользователь пользуется одним из его инструментов: черновик — для инструментов письма, тему и превью открытого сообщения — для чата, а для семантического поиска — текст запроса и тему и текст некоторых результатов. Пока предоставлены автоматические метки, тема и превью каждого сообщения, которое открывает пользователь, отправляются при каждом открытии без запроса пользователя. Он не может отправлять, удалять или принимать почту. Содержимое со сквозным шифрованием и вложения не передаются, если вы не разрешите это ниже.
assist-admin-load-unreadable = Сохранённую конфигурацию ИИ-ассистента невозможно прочитать: её ключ API не расшифровывается ключом этого сервера (MW_SERVER_KEY). Она была сохранена с другим ключом или была изменена. ИИ-ассистент выключен. Заполните форму, включая ключ API, и сохраните, чтобы заменить её.
assist-admin-load-error = Не удалось загрузить конфигурацию ИИ-ассистента. Сохранение отключено, чтобы не перезаписать сохранённую конфигурацию.
assist-admin-status-running = ИИ-ассистент работает. Запросы отправляются на { $host }.
assist-admin-status-running-pending = ИИ-ассистент работает с конфигурацией, с которой был запущен сервер. Сохранённые изменения вступят в силу после перезапуска сервера.
assist-admin-status-off = ИИ-ассистент выключен. Все запросы к ИИ-ассистенту отклоняются.
assist-admin-status-pending = ИИ-ассистент не работает. Сохранённая конфигурация вступит в силу после перезапуска сервера.
assist-admin-status-local-program-not-allowed = ИИ-ассистент не работает. Настроенная программа { $program } не указана в MW_ASSIST_LOCAL_PROGRAMS на сервере, поэтому сервер её не запустил.
assist-admin-status-no-endpoint = ИИ-ассистент включён, но не работает, так как не настроена пригодная конечная точка.
assist-admin-stop = Остановить ИИ-ассистента сейчас
assist-admin-stop-note = Остановка действует немедленно для всех пользователей и сохраняется после перезапусков.
assist-admin-resume = Включить ИИ-ассистента
assist-admin-resume-note = Если сервер был запущен с выключенным ИИ-ассистентом, включение вступит в силу после перезапуска сервера.
assist-admin-kill-error = Не удалось изменить состояние ИИ-ассистента.
assist-admin-endpoint = Конечная точка
assist-admin-endpoint-note = К этой конечной точке обращается сервер, браузеры — никогда. Изменения вступают в силу после перезапуска сервера.
assist-admin-kind = Тип конечной точки
assist-admin-kind-none = Нет
assist-admin-kind-open-ai-compatible = Совместимая с OpenAI
assist-admin-kind-anthropic = Антропический
assist-admin-kind-local-process = Локальная программа
assist-admin-local-program-enable = Чтобы ИИ-ассистент запускал программу на этом сервере, задайте в MW_ASSIST_LOCAL_PROGRAMS абсолютный путь к программе там, где запускается сервер (несколько путей разделяйте запятыми), затем перезапустите сервер.
assist-admin-local-program-note = Сервер запускает эту программу для каждого запроса к ИИ-ассистенту и передаёт ей запрос через стандартный ввод, включая выбранный пользователем текст сообщения. Ответ считывается из стандартного вывода программы. Можно выбрать только программы, указанные в MW_ASSIST_LOCAL_PROGRAMS на сервере.
assist-admin-local-program = Программа
assist-admin-local-program-unlisted = { $program } (не указана)
assist-admin-local-program-unlisted-note = Эта программа не указана в MW_ASSIST_LOCAL_PROGRAMS, поэтому сервер её не запускает и не примет при сохранении. Выберите указанную программу или другой тип конечной точки.
assist-admin-local-program-required = Выберите программу для запуска.
assist-admin-local-args = Аргументы, по одному на строку
assist-admin-local-args-note = Каждая строка передаётся программе как отдельный аргумент. Командная оболочка не используется.
assist-admin-base-url = Базовый URL
assist-admin-base-url-required = Введите базовый URL конечной точки, начинающийся с http:// или https://.
assist-admin-api-key = Ключ API
assist-admin-api-key-stored = Ключ сохранён. Сервер больше его не показывает.
assist-admin-api-key-replace = Заменить ключ API
assist-admin-api-key-replace-placeholder = Оставьте пустым, чтобы сохранить текущий ключ
assist-admin-api-key-remove = Удалить сохранённый ключ
assist-admin-api-key-keep = Оставить сохранённый ключ
assist-admin-api-key-remove-pending = Сохранённый ключ будет удалён при сохранении.
assist-admin-chat-model = Модель чата
assist-admin-embed-model = Модель эмбеддингов
assist-admin-stt-model = Модель распознавания речи
assist-admin-model = Модель
assist-admin-anthropic-version = Версия API
assist-admin-max-tokens = Максимум токенов в ответе
assist-admin-default-placeholder = По умолчанию сервера
assist-admin-grants = Возможности
assist-admin-grants-note = Можно использовать только отмеченные здесь возможности.
assist-admin-cap-summarize = Краткое изложение
assist-admin-cap-draft = Черновики и переписывание
assist-admin-cap-grammar = Грамматика
assist-admin-cap-dictation = Диктовка
assist-admin-cap-search-semantic = Смысловой поиск
assist-admin-cap-auto-tag = Автоматические метки
assist-admin-cap-recap = Сводка
assist-admin-cap-assistant = Чат с ИИ-ассистентом
assist-admin-ceilings = Ограничения данных
assist-admin-ceilings-note = Эти ограничения применяются ко всем запросам, независимо от возможности.
assist-admin-accounts = Идентификаторы учётных записей, почту которых можно отправлять, по одному на строку
assist-admin-accounts-note = Если ни одна учётная запись не указана, содержимое почты на конечную точку не отправляется.
assist-admin-folders = Идентификаторы папок, которыми ограничена отправка, по одному на строку
assist-admin-folders-note = Если ни одна папка не указана, разрешены все папки указанных учётных записей.
assist-admin-allow-e2ee = Разрешить отправку содержимого со сквозным шифрованием
assist-admin-allow-attachments = Разрешить отправку вложений
assist-admin-save = Сохранить конфигурацию
assist-admin-saved = Сохранено.
assist-admin-saved-pending = Сохранено. Изменение вступит в силу после перезапуска сервера.
assist-admin-save-error = Конфигурация не сохранена.
assist-admin-save-not-allowed = Конфигурация не сохранена, так как сервер не разрешает эту программу. Можно использовать только программы, указанные в MW_ASSIST_LOCAL_PROGRAMS.

assist-admin-unavailable = этот сервер не предоставляет настройки ИИ-помощника.
assist-admin-off = Отключено
assist-admin-kind-help = Куда сервер отправляет запросы ИИ-помощника; «Нет» отключает конечную точку, не останавливая помощника.
assist-admin-kind-help-no-local = Куда сервер отправляет запросы ИИ-помощника. Локальную программу можно выбрать, когда MW_ASSIST_LOCAL_PROGRAMS перечисляет хотя бы одну при запуске сервера.
assist-admin-base-url-help = Адрес API конечной точки; обязателен для OpenAI-совместимой конечной точки, необязателен для Anthropic.
assist-admin-api-key-help = Только для записи: сервер хранит его в запечатанном виде и больше не показывает; смена типа или базового URL удаляет сохранённый ключ.
assist-admin-chat-model-help = Модель, используемая для сводок, черновиков и чата; пустое значение означает модель сервера по умолчанию.
assist-admin-embed-model-help = Модель, используемая для семантического поиска; пустое значение означает модель сервера по умолчанию.
assist-admin-stt-model-help = Модель, используемая для диктовки; пустое значение означает модель сервера по умолчанию.
assist-admin-model-help = Модель Anthropic; пустое значение означает модель сервера по умолчанию.
assist-admin-anthropic-version-help = Заголовок anthropic-version, отправляемый с каждым запросом; пустое значение означает значение сервера по умолчанию.
assist-admin-max-tokens-help = Максимальная длина запрашиваемого ответа; пустое значение означает значение сервера по умолчанию.
assist-admin-local-args-label = Аргументы
assist-admin-accounts-label = Идентификаторы учётных записей, почта которых может отправляться
assist-admin-accounts-none = Нет учётных записей: содержимое почты не отправляется.
assist-admin-folders-label = Идентификаторы папок, которыми ограничить отправку
assist-admin-folders-none = Нет папок: все папки перечисленных учётных записей.
assist-admin-allow-e2ee-help = Если отключено, содержимое со сквозным шифрованием не включается ни в один запрос.
assist-admin-allow-attachments-help = Если отключено, вложения не включаются ни в один запрос.
assist-admin-rate-heading = Ограничение частоты
assist-admin-rate-group-help = Запросов в минуту, которые каждый аккаунт может отправить на конечную точку ИИ-ассистента; семантический поиск может считаться до 33 запросов. Сервер читает это значение при запуске; если задана MW_ASSIST_RATE_LIMIT_PER_MIN, она имеет приоритет.
assist-admin-rate-unavailable = Этот сервер пока не предоставляет ограничение частоты в консоли; оно задаётся через MW_ASSIST_RATE_LIMIT_PER_MIN при запуске сервера.
assist-admin-rate-limit = Запросов в минуту
assist-admin-rate-limit-help = 0 означает отсутствие ограничения. Не более 10000.
assist-admin-rate-none = 0 (без ограничения)
assist-admin-stop-title = Остановить ИИ-помощника для всех?
assist-admin-stop-body = С этого момента каждый запрос ИИ-помощника будет отклоняться для всех пользователей, пока он не будет включён снова. Конфигурация сохраняется.
assist-admin-stopped-done = ИИ-помощник остановлен.
assist-admin-resumed-done = ИИ-помощник включён.
assist-profiles-title = Профили поставщиков
assist-profiles-intro = Профиль — это одна конечная точка поставщика ИИ, модель, API-ключ и параметры запросов. Назначьте профиль всему развёртыванию, домену или отдельному пользователю. Если профиль не назначен, используется конечная точка выше. Каждый запрос профиля проходит проверки исходящих адресов: профиль не может обратиться к частному или локальному адресу, пока этот адрес не разрешён ниже.
assist-profiles-loading = Загрузка профилей…
assist-profiles-empty = Профилей пока нет.
assist-profiles-col-name = Название
assist-profiles-col-provider = Поставщик
assist-profiles-col-endpoint = Конечная точка
assist-profiles-col-model = Модель
assist-profiles-col-key = API-ключ
assist-profiles-col-egress = Доступ к адресам
assist-profiles-col-actions = Действия
assist-profiles-key-stored = Сохранён
assist-profiles-key-none = Нет
assist-profiles-egress-granted = Локальный адрес разрешён
assist-profiles-egress-public = Только публичные адреса
assist-profiles-test = Проверить профиль
assist-profiles-test-running = Проверка…
assist-profiles-test-ok-in = Ответ получен за { $duration }.
assist-profiles-test-failed-after = Сбой через { $duration }: { $reason } { $detail }
assist-profiles-edit = Изменить
assist-profiles-delete = Удалить
assist-profiles-delete-confirm = Удалить { $name }? Пользователи с этим профилем лишатся ИИ-помощника, пока им не назначат другой профиль.
assist-profiles-cancel = Отмена
assist-profiles-add = Добавить профиль
assist-profiles-new-title = Новый профиль
assist-profiles-edit-title = Изменить: { $name }
assist-profiles-preset = Шаблон
assist-profiles-verified-mock = Проверено на локальной имитации этого формата запросов, а не на действующей службе поставщика.
assist-profiles-unverified = Не проверено. Уточните у поставщика конечную точку и название модели, затем нажмите «Проверить профиль».
assist-profiles-name = Название
assist-profiles-endpoint = URL конечной точки
assist-profiles-needs-grant = Эта конечная точка находится на этой машине или в локальной сети. Запросы к { $destination } отклоняются, пока она не будет разрешена в разделе «Локальные конечные точки».
assist-profiles-model = Модель
assist-profiles-api-key = API-ключ
assist-profiles-key-stored-help = Ключ сохранён. Оставьте поле пустым, чтобы сохранить его, или введите новый ключ, чтобы заменить. Сохранённый ключ никогда не показывается.
assist-profiles-remove-key = Удалить сохранённый ключ
assist-profiles-options = Параметры запросов
assist-profiles-options-help = Оставьте поле пустым, чтобы использовать значение поставщика по умолчанию. Ограничение времени охватывает весь запрос, от соединения до последнего слова ответа; по умолчанию 60000 мс.
assist-profiles-max-tokens = Максимум токенов ответа
assist-profiles-temperature = Температура (от 0 до 2)
assist-profiles-timeout = Ограничение времени (мс)
assist-profiles-save = Сохранить профиль
assist-profiles-assign-title = Кто какой профиль использует
assist-profiles-assign-help = Значение для пользователя приоритетнее значения для его домена, а оно приоритетнее значения развёртывания по умолчанию, если только более широкое значение не заблокировано. Пользователь с профилем, которого больше нет, остаётся без ИИ-помощника; его запросы никуда больше не отправляются.
assist-profiles-assign-unavailable = Этот сервер пока не поддерживает назначение профилей.
assist-profiles-default = По умолчанию для развёртывания
assist-profiles-default-none = Нет (использовать конечную точку выше)
assist-profiles-default-lock = Заблокировано: домены и пользователи не могут использовать другой профиль
assist-profiles-default-save = Сохранить значение по умолчанию
assist-profiles-default-saved = Значение развёртывания по умолчанию сохранено.
assist-profiles-assign-ids = Идентификаторы профилей для таблиц ниже: { $ids }
assist-profiles-assign-label = Профиль поставщика ИИ
assist-profiles-by-domain = По доменам
assist-profiles-by-user = По пользователям
assist-profiles-grants-title = Локальные конечные точки
assist-profiles-grants-help = Профиль может обращаться к адресу замыкания на себя или локальной сети (Ollama, LM Studio, vLLM) только если его точные хост и порт указаны здесь. Адреса link-local и метаданных облака разрешить нельзя никогда. Для добавления или удаления нужно подтвердить, что это вы.
assist-profiles-grants-empty = Локальные конечные точки не разрешены.
assist-profiles-grant-destination = Хост и порт
assist-profiles-grant-note = Примечание
assist-profiles-grant-add = Разрешить
assist-profiles-grant-remove = Удалить { $destination }
assist-profiles-error-egress-refused = адрес не разрешён (разрешите его в разделе «Локальные конечные точки», если он ваш)
assist-profiles-error-timeout = истекло ограничение времени
assist-profiles-error-connect = не удалось установить соединение
assist-profiles-error-unauthorized = поставщик отклонил API-ключ
assist-profiles-error-not-found = конечная точка или модель не найдена
assist-profiles-error-rate-limited = достигнуто ограничение частоты запросов поставщика
assist-profiles-error-rejected = поставщик отклонил запрос
assist-profiles-error-upstream = поставщик сообщил об ошибке
assist-profiles-error-bad-response = ответ не соответствует ожидаемому формату
assist-profiles-error-declined = поставщик отказался отвечать
assist-profiles-error-unsupported = этот профиль не может этого сделать

assist-profiles-tab-profiles = Профили поставщиков

assist-profiles-tab-assignments = Пользовательские и доменные задания

assist-profiles-tab-limits = Пользовательские политики и ограничения

assist-profiles-tab-egress = Локальные конечные точки

assist-user-profiles-title = Соблюдение пользователей с профилями поставщиков

assist-user-profiles-help = Выберите пользователя и профиль известного поставщика. Развертывание и доменные блокировки все еще применяются. Удалите задание, чтобы наследовать выбор развертывания или домена.

assist-user-limits-title = По запросу пользователя и ограничения токена

assist-user-limits-help = Настройка индивидуальных политик использования для пользователя. И эти ограничения и общие ограничения профиля провайдера применяются. Разработки и доменные блоки остаются авторитарными.

assist-user-directory-unavailable = Пользовательский каталог недоступен с вашими текущими разрешениями. Введите точный идентификатор учетной записи, если вам разрешено управлять его настройками.

assist-policy-user = Пользовательский счет

assist-policy-profile = Провайдер профиль

assist-policy-locked = Закрытие или закрытие домена контролирует эту политику пользователя. Изменить эту политику, прежде чем пользователь сбережет пересеченный.

assist-profile-missing = Недоступный профиль ({ $id })

assist-profile-selection-invalid = Выберите доступный профиль или конечный пункт размещения.

assist-user-policy-saved = Спасает политику для { $user }.

assist-user-policy-removed = Удаление перегрузки для { $user }.

assist-user-policy-save = Защита Пользовательской политики

assist-user-policy-remove = Удаление перегрузки

assist-user-policy-remove-title = Удаление перегрузки для { $user }?

assist-user-policy-remove-help = Пользователь будет наследовать политику размещения или домена. данные почтовой почты неизменны.

assist-user-policy-empty = Не хранится личный перенос пользователя.

assist-user-limits-summary = Индивидуальная заявка и политика токенов

assist-profile-include-usage = Заявление о использовании потока токенов

assist-profile-include-usage-help = Удаляется только тогда, когда этот поставщик поддерживает OpenAI stream_options.include_usage. Провайдер-репортажные счеты заменяют ожидаемые резервации после полной ответа.

assist-profile-discover-models = Открыть модели

assist-profile-discover-models-help = Читайте идентификаторы модели с помощью конечного пункта этого сохранившегося профиля и хранившегося ключа. Сберечь конечные изменения сначала. Вы всегда можете ввести модель вручную.

assist-profile-capabilities = Презентация возможностей: { $capabilities }

assist-profile-documentation = Документация поставщика

assist-profile-transcription-model = Диктационный образ (опциональный)

assist-profile-transcription-help = Настройка только в том случае, если поставщик поддерживает аудио/транскрипции, совместимые с OpenAI. API Anthropic Messages не предоставляет диктации.

assist-profile-api-version = Azure API версия (опциональная)

assist-profile-anthropic-version = Антропная версия API (опциональная)

assist-profile-auth-mode = аутентификация и счета

assist-profile-auth-api = Ключ API / локальный конец

assist-profile-subscription-help = Использует неизмененный официальный клиент, утвержденный администратором. Каждый профиль связан с одним аккаунтом с изолированными аккредитациями; пользователь соединяет свою собственную подписку в настройках ИИ. Нет API-фактурирования.

assist-profile-subscription-program = Утвержденный клиент исполнительный (абсолютный путь)

assist-profile-subscription-home = Приватный реестр базы аккредитации (абсолютный путь)

assist-profile-subscription-owner = Идентификация аккаунта владельца

assist-profiles-tab-statistics = Статистика
