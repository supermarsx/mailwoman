# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Вложения
compose-attachments-summary-label = Сводка по вложениям
compose-attachments-summary =
    { $count ->
        [one] { $count } файл
        [few] { $count } файла
        [many] { $count } файлов
       *[other] { $count } файла
    } · { $size } из { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } файл
        [few] { $count } файла
        [many] { $count } файлов
       *[other] { $count } файла
    } · не менее { $size } из { $limit }
compose-attachments-summary-inline = Изображения в тексте: { $count } ({ $size })
compose-attachments-limit-near = Близко к пределу { $limit } на сообщение.
compose-attachments-limit-over = Превышен предел { $limit } на сообщение; отправка будет отклонена.
compose-attachments-row-over = Сам по себе больше предела { $limit } на сообщение.
compose-attachments-size-unknown = размер неизвестен
compose-attachments-selected = Выбрано: { $count } · { $size }
compose-attachments-clear-selection = Снять выделение
compose-attachments-view-chips = Компактный вид
compose-attachments-view-list = Вид списком

# Row controls.
compose-attachments-select-row = Выбрать { $name }
compose-attachments-remove-row = Удалить { $name }
compose-attachments-row-menu = Действия для { $name }
compose-attachments-list-menu = Действия со списком вложений
compose-attachments-menu-label = Действия с вложениями

# Menu items.
compose-attachments-menu-open = Открыть
compose-attachments-menu-download = Скачать
compose-attachments-menu-archive = Скачать всё архивом
compose-attachments-menu-archive-cancel = Отменить скачивание
compose-attachments-menu-download-selected = Скачать выбранное архивом
compose-attachments-menu-rename = Переименовать…
compose-attachments-menu-replace = Заменить файл…
compose-attachments-menu-copy-name = Копировать имя
compose-attachments-menu-copy-names = Копировать имена
compose-attachments-menu-move = Переместить
compose-attachments-menu-move-selection = Переместить выбранное
compose-attachments-menu-move-earlier = На одно место раньше
compose-attachments-menu-move-later = На одно место позже
compose-attachments-menu-move-first = В начало
compose-attachments-menu-move-last = В конец
compose-attachments-menu-sort = Сортировать всё
compose-attachments-menu-sort-selection = Сортировать выбранное
compose-attachments-menu-sort-name-asc = Имя, от А до Я
compose-attachments-menu-sort-name-desc = Имя, от Я до А
compose-attachments-menu-sort-size-asc = Размер, сначала маленькие
compose-attachments-menu-sort-size-desc = Размер, сначала большие
compose-attachments-menu-sort-type-asc = Тип, от А до Я
compose-attachments-menu-sort-type-desc = Тип, от Я до А
compose-attachments-menu-sort-added = В порядке добавления
compose-attachments-menu-sort-added-unavailable = Не для каждого файла записано время добавления.
compose-attachments-menu-sort-reverse = Обратный порядок
compose-attachments-menu-view = Вид
compose-attachments-menu-attach = Прикрепить файлы…
compose-attachments-menu-select = Выбрать
compose-attachments-menu-select-all = Выбрать всё
compose-attachments-menu-remove = Удалить
compose-attachments-menu-remove-all = Удалить всё
compose-attachments-menu-remove-selected = Удалить выбранное
compose-attachments-menu-properties = Свойства…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Уже в начале.
compose-attachments-reason-at-end = Уже в конце.
compose-attachments-reason-single = Есть только один файл.
compose-attachments-reason-all-selected = Выбраны все файлы.
compose-attachments-reason-unavailable = Сейчас недоступно для этого файла.
compose-attachments-reason-download-off = Скачивание отключено политикой.
compose-attachments-reason-nothing-to-archive = Ни один файл нельзя скачать.

# Rename.
compose-attachments-rename-label = Новое имя для { $name }
compose-attachments-rename-refused-empty = Введите имя.
compose-attachments-rename-refused-control = Имя содержит управляющий символ.
compose-attachments-rename-refused-separator = Имя не может содержать / или \.
compose-attachments-rename-refused-reserved = Имя не может содержать символы : * ? " < > |
compose-attachments-rename-refused-bidi = Имя содержит символ направления текста, который может скрыть настоящее расширение.
compose-attachments-rename-refused-long = Имя длиннее { $max } байт.
compose-attachments-rename-refused-blocked = Политика вложений не допускает это имя.
compose-attachments-rename-extension-warning = Смена расширения не преобразует файл. Тип остаётся { $type }.
compose-attachments-rename-extension-keep = Оставить { $extension }
compose-attachments-rename-extension-change = Изменить на { $extension }
compose-attachments-rename-extension-remove = Убрать расширение

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } переименован в { $new }.
compose-attachments-renamed-duplicate = У другого файла в списке такое же имя.
compose-attachments-renamed-flagged = Политика вложений помечает это имя.
compose-attachments-stale = Список изменился; ничего не сделано.
compose-attachments-moved = { $name } перемещён на позицию { $position } из { $total }.
compose-attachments-moved-block = Выбранное перемещено на позиции с { $from } по { $to } из { $total }.
compose-attachments-sorted = Отсортировано: { $order }.
compose-attachments-sorted-selection = Выбранное отсортировано: { $order }.
compose-attachments-reversed = Порядок изменён на обратный.
compose-attachments-removed = { $name } удалён.
compose-attachments-removed-count = Удалено файлов: { $count }.
compose-attachments-selected-count = Выбрано: { $count }.
compose-attachments-selection-cleared = Выделение снято.
compose-attachments-undo = Отменить
compose-attachments-undone = Отменено.
compose-attachments-undo-stale = Список изменился; ничего не отменено.
compose-attachments-copied = Скопировано.
compose-attachments-copy-failed = Не удалось скопировать в буфер обмена.
compose-attachments-replaced = { $old } заменён на { $new }.
compose-attachments-replace-failed = Не удалось загрузить { $name }; файл оставлен.
compose-attachments-replace-refused-empty = { $name } пуст.
compose-attachments-replace-refused-size = { $name } больше { $limit }.
compose-attachments-replace-refused-blocked = Политика вложений не допускает { $name }.

# Archive download.
compose-attachments-archive-busy = Подготовка скачивания…
compose-attachments-archive-done = Файлов сохранено в { $name }: { $count }.
compose-attachments-archive-single = { $name } сохранён.
compose-attachments-archive-left-out = Пропущено из-за политики вложений: { $count }.
compose-attachments-archive-refused-files = Больше { $max } файлов; ничего не скачано.
compose-attachments-archive-refused-bytes = В сумме больше { $size }; ничего не скачано.
compose-attachments-archive-refused-none = Ни один файл нельзя скачать; ничего не сохранено.
compose-attachments-archive-failed-file = Не удалось прочитать { $name }; ничего не сохранено.
compose-attachments-archive-failed = Скачивание не удалось; ничего не сохранено.
compose-attachments-archive-cancelled = Скачивание отменено.

# Properties dialog.
compose-attachments-props-title = Свойства вложения
compose-attachments-props-title-selection = Свойства выбранного ({ $count })
compose-attachments-props-name = Имя
compose-attachments-props-size = Размер
compose-attachments-props-size-value = { $size } ({ $bytes } байт)
compose-attachments-props-size-at-least = не менее { $size }
compose-attachments-props-encoded = Размер в сообщении
compose-attachments-props-encoded-value = около { $size } (оценка)
compose-attachments-props-type = Заявленный тип
compose-attachments-props-types = Типы
compose-attachments-props-kind = Вид
compose-attachments-props-kind-attachment = Вложение
compose-attachments-props-position = Позиция
compose-attachments-props-position-value = { $position } из { $total }
compose-attachments-props-storage = Хранение
compose-attachments-props-storage-local = Хранится на этом устройстве до подключения
compose-attachments-props-storage-server = Хранится на сервере
compose-attachments-props-policy = Политика вложений
compose-attachments-props-policy-allowed = Разрешено
compose-attachments-props-policy-flagged = Помечено
compose-attachments-props-policy-blocked = Заблокировано
compose-attachments-props-policy-unknown = Недоступно
compose-attachments-props-source = Источник
compose-attachments-props-source-upload = Загружен с этого устройства
compose-attachments-props-source-drop = Перетащен
compose-attachments-props-source-paste = Вставлен
compose-attachments-props-source-forward = Переслан из { $subject }
compose-attachments-props-source-forward-plain = Переслан из сообщения
compose-attachments-props-source-message = Из сообщения { $subject }
compose-attachments-props-source-message-plain = Из сообщения
compose-attachments-props-source-missing = сообщения, которое больше недоступно
compose-attachments-props-source-cloud = Из Nextcloud
compose-attachments-props-source-replace = Заменённый файл
compose-attachments-props-source-import = Импортированный черновик
compose-attachments-props-source-none = Не записан
compose-attachments-props-source-open = Открыть это сообщение
compose-attachments-props-added = Добавлен
compose-attachments-props-detected = Определённый тип
compose-attachments-props-detected-none = Не распознан
compose-attachments-props-detected-zip = Архив ZIP или документ Office
compose-attachments-props-detected-exe = Программа или библиотека Windows
compose-attachments-props-mismatch = Содержимое не соответствует расширению { $extension }.
compose-attachments-props-dimensions = Размеры
compose-attachments-props-dimensions-value = { $width } × { $height } пикселей
compose-attachments-props-show-details = Показать сведения
compose-attachments-props-details-loading = Чтение файла…
compose-attachments-props-details-failed = Не удалось прочитать файл.
compose-attachments-props-count = Количество файлов
compose-attachments-props-files = Файлы
compose-attachments-props-close = Закрыть
