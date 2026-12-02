# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: export-dialog. Source: ../en/export-dialog.ftl

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
export-again = Загрузите еще раз

export-cancel = Отмена

export-cancel-run = Стоп

export-close = Закрыть

export-csv-note = Сводка строится из списка сообщений; он не содержит тел сообщений.

export-default-label = сообщения

export-done = Экспортировано { $name }.

export-done-toast = Экспортировано { $name }

export-estimate = { $count ->
    [one] { $count } сообщение, около { $size }.
    [few] { $count } сообщения, около { $size }.
    [many] { $count } сообщений, около { $size }.
   *[other] { $count } сообщения, около { $size }.
}

export-estimating = Проверка размера

export-example = Пример: { $name }

export-format = Формат

export-format-csv = CSV резюме (дата, от, до, тема, размер)

export-format-docx = DOCX (Слово)

export-format-eml = EML (исходное сообщение)

export-format-json = JSON (свойства сообщения)

export-format-mbox = MBOX (файл почтового ящика)

export-format-md = Уценка

export-format-msg = СООБЩЕНИЕ (Перспективы)

export-format-pdf = PDF

export-format-txt = Обычный текст

export-max-name = Самое длинное имя (символы)

export-more = Дополнительные параметры экспорта в настройках

export-packaging = Упаковка

export-packaging-single = Один файл

export-packaging-zip = ZIP с файлом на сообщение

export-pattern = Шаблон имени файла

export-pattern-help = Используйте { "{date}" }, { "{from}" }, { "{subject}" }, { "{id}" } и { "{n}" }. Заменяются символы, недопустимые для файловой системы.

export-pdf-hint = PDF создается вашим браузером: откройте сообщение, выберите «Печать», а затем «Сохранить как PDF» в качестве принтера.

export-privacy = Конфиденциальность

export-privacy-note = Удаление заголовков изменяет сообщение, поэтому его подпись больше не проверяется.

export-problem-attachmentContainerRestricted = Правила вложений вашего администратора не допускают этот экспорт.

export-problem-exportDisabled = Экспорт отключен администратором.

export-problem-exportFormatNotAllowed = Этот формат недоступен. Ваш администратор ограничивает форматы.

export-problem-exportPolicyUnavailable = Не удалось прочитать правила экспорта. Повторите попытку через минуту.

export-problem-exportRequiresEngine = Эту учетную запись невозможно экспортировать отсюда.

export-problem-exportTooLarge = Этот экспорт превышает размер, разрешенный вашим администратором. Выбирайте меньше сообщений.

export-problem-exportTooManyMessages = Слишком много сообщений для одного экспорта. Ограничение устанавливает ваш администратор; выбирайте меньше сообщений.

export-problem-failed = Экспорт не удался. Попробуйте еще раз.

export-problem-folderNotFound = Этой папки больше не существует.

export-problem-forbidden = Вам не разрешено экспортировать это.

export-problem-gone = Сообщение не найдено. Возможно, оно было перемещено или удалено.

export-problem-legalHold = Эта почта находится под юридическим арестом и не может быть экспортирована.

export-problem-nothing = Экспортировать здесь нечего.

export-problem-processingRestricted = Обработка этого аккаунта ограничена, поэтому его нельзя экспортировать.

export-problem-rateLimited = Сейчас слишком много экспорта. Подождите немного и повторите попытку.

export-progress = { $done } из { $total } сообщений ({ $percent }%)

export-progress-bytes = Получено { $size }

export-redact-bcc = Удалить скрытую копию

export-retry = Попробуйте еще раз

export-running = Экспорт

export-scope = Что экспортировать

export-scope-conversation = Этот разговор ({ $count } сообщений)

export-scope-folder = Вся папка { $name }

export-scope-message = Это сообщение

export-scope-selection = Выбранные сообщения { $count }

export-start = Экспорт

export-strip-received = Удалить полученные заголовки

export-subfolders = Включить подпапки

export-title = Экспорт
