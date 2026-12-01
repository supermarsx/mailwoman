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
