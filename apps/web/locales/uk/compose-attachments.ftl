# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Вкладення
compose-attachments-summary-label = Зведення щодо вкладень
compose-attachments-summary =
    { $count ->
        [one] { $count } файл
        [few] { $count } файли
        [many] { $count } файлів
       *[other] { $count } файлу
    } · { $size } із { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } файл
        [few] { $count } файли
        [many] { $count } файлів
       *[other] { $count } файлу
    } · щонайменше { $size } із { $limit }
compose-attachments-summary-inline = Зображення в тексті: { $count } ({ $size })
compose-attachments-limit-near = Близько до межі { $limit } на повідомлення.
compose-attachments-limit-over = Перевищено межу { $limit } на повідомлення; надсилання буде відхилено.
compose-attachments-row-over = Сам по собі більший за межу { $limit } на повідомлення.
compose-attachments-size-unknown = розмір невідомий
compose-attachments-selected = Вибрано: { $count } · { $size }
compose-attachments-clear-selection = Зняти вибір
compose-attachments-view-chips = Компактний вигляд
compose-attachments-view-list = Вигляд списком

# Row controls.
compose-attachments-select-row = Вибрати { $name }
compose-attachments-remove-row = Вилучити { $name }
compose-attachments-row-menu = Дії для { $name }
compose-attachments-list-menu = Дії зі списком вкладень
compose-attachments-menu-label = Дії з вкладеннями

# Menu items.
compose-attachments-menu-open = Відкрити
compose-attachments-menu-download = Завантажити
compose-attachments-menu-archive = Завантажити все архівом
compose-attachments-menu-archive-cancel = Скасувати завантаження
compose-attachments-menu-download-selected = Завантажити вибране архівом
compose-attachments-menu-rename = Перейменувати…
compose-attachments-menu-replace = Замінити файл…
compose-attachments-menu-copy-name = Копіювати назву
compose-attachments-menu-copy-names = Копіювати назви
compose-attachments-menu-move = Перемістити
compose-attachments-menu-move-selection = Перемістити вибране
compose-attachments-menu-move-earlier = На одне місце раніше
compose-attachments-menu-move-later = На одне місце пізніше
compose-attachments-menu-move-first = На початок
compose-attachments-menu-move-last = У кінець
compose-attachments-menu-sort = Сортувати все
compose-attachments-menu-sort-selection = Сортувати вибране
compose-attachments-menu-sort-name-asc = Назва, від А до Я
compose-attachments-menu-sort-name-desc = Назва, від Я до А
compose-attachments-menu-sort-size-asc = Розмір, спочатку найменші
compose-attachments-menu-sort-size-desc = Розмір, спочатку найбільші
compose-attachments-menu-sort-type-asc = Тип, від А до Я
compose-attachments-menu-sort-type-desc = Тип, від Я до А
compose-attachments-menu-sort-added = У порядку додавання
compose-attachments-menu-sort-added-unavailable = Не для кожного файлу записано час додавання.
compose-attachments-menu-sort-reverse = Зворотний порядок
compose-attachments-menu-view = Вигляд
compose-attachments-menu-attach = Вкласти файли…
compose-attachments-menu-select = Вибрати
compose-attachments-menu-select-all = Вибрати все
compose-attachments-menu-remove = Вилучити
compose-attachments-menu-remove-all = Вилучити все
compose-attachments-menu-remove-selected = Вилучити вибране
compose-attachments-menu-properties = Властивості…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Уже на початку.
compose-attachments-reason-at-end = Уже в кінці.
compose-attachments-reason-single = Є лише один файл.
compose-attachments-reason-all-selected = Вибрано всі файли.
compose-attachments-reason-unavailable = Зараз недоступно для цього файлу.
compose-attachments-reason-download-off = Завантаження вимкнено політикою.
compose-attachments-reason-nothing-to-archive = Жоден файл не можна завантажити.

# Rename.
compose-attachments-rename-label = Нова назва для { $name }
compose-attachments-rename-refused-empty = Введіть назву.
compose-attachments-rename-refused-control = Назва містить керівний символ.
compose-attachments-rename-refused-separator = Назва не може містити / або \.
compose-attachments-rename-refused-reserved = Назва не може містити символи : * ? " < > |
compose-attachments-rename-refused-bidi = Назва містить символ напрямку тексту, який може приховати справжнє розширення.
compose-attachments-rename-refused-long = Назва довша за { $max } байтів.
compose-attachments-rename-refused-blocked = Політика вкладень не дозволяє цю назву.
compose-attachments-rename-extension-warning = Зміна розширення не перетворює файл. Тип залишається { $type }.
compose-attachments-rename-extension-keep = Залишити { $extension }
compose-attachments-rename-extension-change = Змінити на { $extension }
compose-attachments-rename-extension-remove = Прибрати розширення

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } перейменовано на { $new }.
compose-attachments-renamed-duplicate = Інший файл у списку має таку саму назву.
compose-attachments-renamed-flagged = Політика вкладень позначає цю назву.
compose-attachments-stale = Список змінився; нічого не зроблено.
compose-attachments-moved = { $name } переміщено на позицію { $position } із { $total }.
compose-attachments-moved-block = Вибране переміщено на позиції з { $from } по { $to } із { $total }.
compose-attachments-sorted = Відсортовано: { $order }.
compose-attachments-sorted-selection = Вибране відсортовано: { $order }.
compose-attachments-reversed = Порядок змінено на зворотний.
compose-attachments-removed = { $name } вилучено.
compose-attachments-removed-count = Вилучено файлів: { $count }.
compose-attachments-selected-count = Вибрано: { $count }.
compose-attachments-selection-cleared = Вибір знято.
compose-attachments-undo = Скасувати
compose-attachments-undone = Скасовано.
compose-attachments-undo-stale = Список змінився; нічого не скасовано.
compose-attachments-copied = Скопійовано.
compose-attachments-copy-failed = Не вдалося скопіювати в буфер обміну.
compose-attachments-replaced = { $old } замінено на { $new }.
compose-attachments-replace-failed = Не вдалося вивантажити { $name }; файл залишено.
compose-attachments-replace-refused-empty = { $name } порожній.
compose-attachments-replace-refused-size = { $name } більший за { $limit }.
compose-attachments-replace-refused-blocked = Політика вкладень не дозволяє { $name }.

# Archive download.
compose-attachments-archive-busy = Підготовка завантаження…
compose-attachments-archive-done = Файлів збережено в { $name }: { $count }.
compose-attachments-archive-single = { $name } збережено.
compose-attachments-archive-left-out = Пропущено через політику вкладень: { $count }.
compose-attachments-archive-refused-files = Понад { $max } файлів; нічого не завантажено.
compose-attachments-archive-refused-bytes = Загалом понад { $size }; нічого не завантажено.
compose-attachments-archive-refused-none = Жоден файл не можна завантажити; нічого не збережено.
compose-attachments-archive-failed-file = Не вдалося прочитати { $name }; нічого не збережено.
compose-attachments-archive-failed = Завантаження не вдалося; нічого не збережено.
compose-attachments-archive-cancelled = Завантаження скасовано.

# Properties dialog.
compose-attachments-props-title = Властивості вкладення
compose-attachments-props-title-selection = Властивості вибраного ({ $count })
compose-attachments-props-name = Назва
compose-attachments-props-size = Розмір
compose-attachments-props-size-value = { $size } ({ $bytes } байт)
compose-attachments-props-size-at-least = щонайменше { $size }
compose-attachments-props-encoded = Розмір у повідомленні
compose-attachments-props-encoded-value = приблизно { $size } (оцінка)
compose-attachments-props-type = Заявлений тип
compose-attachments-props-types = Типи
compose-attachments-props-kind = Вид
compose-attachments-props-kind-attachment = Вкладення
compose-attachments-props-position = Позиція
compose-attachments-props-position-value = { $position } із { $total }
compose-attachments-props-storage = Зберігання
compose-attachments-props-storage-local = Зберігається на цьому пристрої до підключення
compose-attachments-props-storage-server = Зберігається на сервері
compose-attachments-props-policy = Політика вкладень
compose-attachments-props-policy-allowed = Дозволено
compose-attachments-props-policy-flagged = Позначено
compose-attachments-props-policy-blocked = Заблоковано
compose-attachments-props-policy-unknown = Недоступно
compose-attachments-props-source = Джерело
compose-attachments-props-source-upload = Вивантажено з цього пристрою
compose-attachments-props-source-drop = Перетягнуто
compose-attachments-props-source-paste = Вставлено
compose-attachments-props-source-forward = Переслано з { $subject }
compose-attachments-props-source-forward-plain = Переслано з повідомлення
compose-attachments-props-source-message = З повідомлення { $subject }
compose-attachments-props-source-message-plain = З повідомлення
compose-attachments-props-source-missing = повідомлення, яке більше недоступне
compose-attachments-props-source-cloud = З Nextcloud
compose-attachments-props-source-replace = Замінений файл
compose-attachments-props-source-import = Імпортована чернетка
compose-attachments-props-source-none = Не записано
compose-attachments-props-source-open = Відкрити це повідомлення
compose-attachments-props-added = Додано
compose-attachments-props-detected = Визначений тип
compose-attachments-props-detected-none = Не розпізнано
compose-attachments-props-detected-zip = Архів ZIP або документ Office
compose-attachments-props-detected-exe = Програма або бібліотека Windows
compose-attachments-props-mismatch = Вміст не відповідає розширенню { $extension }.
compose-attachments-props-dimensions = Розміри
compose-attachments-props-dimensions-value = { $width } × { $height } пікселів
compose-attachments-props-show-details = Показати відомості
compose-attachments-props-details-loading = Читання файлу…
compose-attachments-props-details-failed = Не вдалося прочитати файл.
compose-attachments-props-count = Кількість файлів
compose-attachments-props-files = Файли
compose-attachments-props-close = Закрити
