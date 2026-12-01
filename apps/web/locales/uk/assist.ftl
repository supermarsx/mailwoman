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
