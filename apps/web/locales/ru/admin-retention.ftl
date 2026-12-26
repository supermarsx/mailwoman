# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = Каждое хранилище, то, что в нём лежит, и то, что его очищает, описаны в docs/admin/retention.md.
admin-retention-stats = Очистка
admin-retention-tile-last = Последняя очистка
admin-retention-tile-next = Следующая очистка
admin-retention-tile-removed = Строк удалено при последней очистке
admin-retention-tile-state = Состояние
admin-retention-state-on = Включено
admin-retention-state-off = Выключено
admin-retention-state-running = Выполняется
admin-retention-none = Не запланировано
admin-retention-run-heading = Запустить очистку
admin-retention-dry-run = Предпросмотр (пробный прогон)
admin-retention-dry-running = Подсчёт…
admin-retention-dry-result = Строк, которые были бы удалены или сокращены: { $total }
admin-retention-dry-none = Нет данных старше установленного срока.
admin-retention-run-confirm = Запустить сейчас
admin-retention-run-started = Очистка запущена. Счётчики обновятся по её завершении.
admin-retention-run-refresh = Обновить
admin-retention-held = Учётных записей под правовой блокировкой, которые пропускаются: { $count }.
admin-retention-stores = Хранилища
admin-retention-col-store = Хранилище
admin-retention-col-data = Содержит
admin-retention-col-limit = Срок хранения
admin-retention-col-rows = Строки
admin-retention-col-size = Размер
admin-retention-col-last = Последняя очистка
admin-retention-col-purged = Всего удалено
admin-retention-col-owner = Удаляется
admin-retention-owner-sweeper = Очисткой сроков хранения
admin-retention-owner-existing = Собственным заданием
admin-retention-limit-days = { $days } дн.
admin-retention-limit-grace = { $days } дн. после истечения
admin-retention-limit-ip = Сокращается через { $days } дн.
admin-retention-limit-forever = Хранится бессрочно
admin-retention-limit-fixed = { $days } дн. (фиксировано)
admin-retention-limit-policy = По политике
admin-retention-forever-warning = Ограничение 0 хранит эти данные, пока их не удалят вручную.
admin-retention-edit = Изменить
admin-retention-error = Последняя очистка этого хранилища не удалась: { $error }
admin-retention-limits = Ограничения
admin-retention-limits-note = Изменения сохраняются для каждого параметра отдельно. Следующая очистка их использует.
admin-retention-charts = Графики
admin-retention-chart-rows = Строк по хранилищам
admin-retention-chart-size = Размер по хранилищам
admin-retention-chart-purged = Всего удалено строк
admin-retention-chart-empty = Пока нечего показывать.
admin-retention-logs = Ротация журналов
admin-retention-logs-intro = Журналы сервера идут в стандартный вывод, который платформа контейнеров собирает и ротирует; ограничения задаются там. Необязательные файлы ниже ротируются самим сервером. Маскирование и уровни относятся к обоим вариантам.
admin-retention-logs-status = Каталог журналов { $directory }: текущий файл { $current }, ротированных файлов: { $files }, { $rotated }.
admin-retention-logs-off = Запись журналов в файлы выключена; сервер пишет только в стандартный вывод.
admin-retention-logs-files = Файлы журналов
admin-retention-logs-redaction = Маскирование
admin-retention-logs-levels = Уровни
admin-retention-store-passwordChangeAudit = Смены паролей
admin-retention-data-passwordChangeAudit = Учётная запись, способ, результат, время
admin-retention-store-ssoLoginAudit = Входы через единый вход
admin-retention-data-ssoLoginAudit = Провайдер, хешированный субъект, результат, время
admin-retention-store-dlpAudit = Совпадения предотвращения утечек данных
admin-retention-data-dlpAudit = Учётная запись, правило, действие, время
admin-retention-store-assistAudit = Доступ ассистента
admin-retention-data-assistAudit = Исполнитель, право, сводка области, время
admin-retention-store-alertEvents = Сработавшие оповещения
admin-retention-data-alertEvents = Сводка оповещения и цели доставки
admin-retention-store-jobRuns = История фоновых заданий
admin-retention-data-jobRuns = Кто запустил выполнение, сводка
admin-retention-store-outbox = Записи об отправке
admin-retention-data-outbox = Учётная запись, идентификатор сообщения, идентификация, время, последняя ошибка
admin-retention-store-sessions = Сеансы браузера
admin-retention-data-sessions = Учётная запись, user-agent, IP-адрес, устройство, последнее использование
admin-retention-store-nativeSessions = Сеансы нативных клиентов
admin-retention-data-nativeSessions = Учётная запись, тип клиента, последнее использование
admin-retention-store-rememberedDevices = Запомненные устройства
admin-retention-data-rememberedDevices = Учётная запись, метка устройства, хеш токена, срок действия
admin-retention-store-signinChallenges = Проверки при входе
admin-retention-data-signinChallenges = Хешированный ключ узла, nonce, срок действия
admin-retention-store-oidcTokens = Токены провайдера входа
admin-retention-data-oidcTokens = Хеш токена, разрешение, срок действия
admin-retention-store-oidcCodes = Коды провайдера входа
admin-retention-data-oidcCodes = Хеш кода, адрес перенаправления, срок действия
admin-retention-store-oauthTokens = Токены OAuth
admin-retention-data-oauthTokens = Хеш токена, клиент, учётная запись, области
admin-retention-store-webhookNonces = Nonce веб-хуков
admin-retention-data-webhookNonces = Идентификатор веб-хука, nonce, время
admin-retention-store-sourceFailures = Неудачи по исходным адресам
admin-retention-data-sourceFailures = Исходный IP-адрес, время неудач, срок действия блокировки
admin-retention-store-imageHandles = Дескрипторы ссылок на изображения
admin-retention-data-imageHandles = Заявки для одного изображения через прокси
admin-retention-store-authHistoryIp = IP в истории аутентификации
admin-retention-data-authHistoryIp = IP-адрес при каждом событии аутентификации
admin-retention-store-auditLogIp = IP в записях аудита
admin-retention-data-auditLogIp = IP-адрес при каждой записи аудита
admin-retention-store-auditLog = Журнал аудита
admin-retention-data-auditLog = Действия администраторов и безопасности, исполнители, IP-адрес
admin-retention-store-authHistory = История аутентификации
admin-retention-data-authHistory = Введённое имя пользователя, результат, IP-адрес, user-agent, страна
admin-retention-store-requestMetrics = Метрики запросов
admin-retention-data-requestMetrics = Гистограммы задержек по классам маршрутов
admin-retention-store-clientTiming = Время загрузки в браузере
admin-retention-data-clientTiming = Анонимные гистограммы времени загрузки
admin-retention-store-protectionEvents = Решения защиты запросов
admin-retention-data-protectionEvents = Решения по хешированному клиенту
admin-retention-store-protectionSubjects = Счётчики защиты запросов
admin-retention-data-protectionSubjects = Счётчики по хешированному клиенту, учётной записи или администратору
admin-retention-store-sessionWatch = Наблюдение за сеансами
admin-retention-data-sessionWatch = Отпечатки сеансов для обнаружения кражи
admin-retention-store-dsrRequests = Запросы на данные
admin-retention-data-dsrRequests = Запросы и их след
admin-retention-store-openTracking = Отслеживание открытий
admin-retention-data-openTracking = Токены отслеживания и события открытия
admin-retention-store-diagnostics = Запуски диагностики
admin-retention-data-diagnostics = Результаты диагностики
admin-retention-store-securityNotices = Уведомления безопасности
admin-retention-data-securityNotices = Уведомления в приложении по учётным записям
admin-retention-store-usageCounters = Счётчики использования
admin-retention-data-usageCounters = Счётчики по учётным записям
admin-retention-store-accountGeo = Страны входа
admin-retention-data-accountGeo = Страны, из которых входила учётная запись
admin-retention-store-uploads = Непривязанные загрузки
admin-retention-data-uploads = Загруженные файлы, ещё не привязанные
admin-retention-store-logFiles = Файлы журналов сервера
admin-retention-data-logFiles = Строки журнала, записанные сервером
admin-retention-classes = Классы хранения
admin-retention-classes-intro = Каждое хранилище относится к классу. Класс задаёт предел в днях; при включённом ограничении класса собственное ограничение хранилища удерживается в нём. Длинный не должен быть ниже среднего, а средний — ниже короткого.
admin-retention-class-short = Короткий: операционные данные
admin-retention-class-medium = Средний: история безопасности и входов
admin-retention-class-long = Длинный: записи аудита и записи запросов
admin-retention-class-short-about = Сеансы, токены, ограничения частоты, история заданий и метрики.
admin-retention-class-medium-about = История входов, история защиты запросов, уведомления безопасности и счётчики использования.
admin-retention-class-long-about = Аудит безопасности, действия администраторов, запросы на данные, записи согласий и метки удаления. Можно переносить в зашифрованный архив.
admin-retention-class-days = Предел: { $days } дн.
admin-retention-class-days-forever = Хранится бессрочно.
admin-retention-class-enforce-on = Ограничение класса включено: собственное ограничение каждого хранилища удерживается в пределе его класса, а 0 считается пределом.
admin-retention-class-enforce-off = Ограничение класса выключено: каждое хранилище хранит данные в установленный для него срок. Пределы показаны для сравнения.
admin-retention-exceeds-class = его собственное ограничение выше предела класса
admin-retention-archivable = можно архивировать
admin-retention-warn-mediumBelowShort = Средний класс задан ниже короткого. Он будет поднят до его значения.
admin-retention-warn-longBelowMedium = Длинный класс задан ниже среднего. Он будет поднят до его значения.
admin-retention-warn-longForever = Длинный класс хранится бессрочно. Строки из архива никогда не удаляются.
admin-retention-age-charts = Возраст сохранённых строк
admin-retention-age-chart = { $class }
admin-retention-age-under = Менее { $days } дн.
admin-retention-age-between = От { $from } до { $to } дн.
admin-retention-age-over = Более { $days } дн.
admin-retention-archive = Долговременный архив
admin-retention-archive-intro = При включённом архиве строки длинного класса, превысившие срок своего хранилища, переносятся в сжатые запечатанные файлы вместо удаления. Каждый файл связан цепочкой с предыдущим, поэтому изменённый или пропавший файл обнаруживается проверкой. Файлы удаляются, когда превышают срок длинного класса, если только архив не находится под правовой блокировкой.
admin-retention-archive-stats = Архив
admin-retention-archive-state = Архив
admin-retention-archive-segments = Файлы
admin-retention-archive-rows = Строки
admin-retention-archive-size = Размер
admin-retention-archive-verified = Последняя проверка
admin-retention-archive-failing = Файлы, не прошедшие проверку
admin-retention-archive-dir-invalid = Каталог архива недопустим. Он не может содержать сегменты родительского каталога.
admin-retention-archive-hold = Архив находится под правовой блокировкой. Ни один файл не удаляется.
admin-retention-archive-key = Новые файлы запечатываются ключом поколения { $generation } и записываются в { $directory }. Увеличьте поколение, чтобы сменить ключ; прежние файлы по-прежнему проверяются по своему поколению.
admin-retention-archive-verify = Проверить архив сейчас
admin-retention-verify-ok = Все файлы ({ $count }) прошли проверку.
admin-retention-verify-failed = Не прошли проверку файлы: { $failed } из { $count }.
admin-retention-archive-search = Поиск архивных строк
admin-retention-archive-store = Хранилище
admin-retention-archive-row-key = Идентификатор строки
admin-retention-archive-account = Идентификатор учётной записи
admin-retention-archive-find = Найти
admin-retention-archive-nohits = Подходящих архивных строк нет.
admin-retention-archive-restore = Восстановить файл
admin-retention-restored = Возвращено строк: { $count }.
admin-retention-archive-seq = №
admin-retention-archive-range = Диапазон дат
admin-retention-archive-check = Проверка
admin-retention-archive-ok = Пройдена
admin-retention-archive-purged = Удалено
admin-retention-archive-export = Скачать
admin-retention-userrules = Правила, заданные пользователями
admin-retention-userrules-intro = Пользователи могут задавать правила хранения для своих папок и почты. Эти ограничения действуют для каждого правила; правила пользователей выполняются ежедневным заданием через почтовый движок.
admin-retention-userrules-state = Правила пользователей
admin-retention-userrules-users = Пользователей с правилами
admin-retention-userrules-rules = Действующих правил
admin-retention-userrules-changed = Изменено сообщений за последние 30 дней
admin-retention-userrules-lastjob = Последнее задание
admin-retention-title = Сроки хранения и ротация журналов
admin-retention-intro = Как долго каждое хранилище держит персональные и поведенческие данные и как ротируются файлы журналов сервера. Ежедневная очистка удаляет строки старше указанных ниже ограничений. Это настраиваемые средства контроля; сами по себе они не делают развёртывание соответствующим какому-либо закону.
admin-retention-loading = Загрузка сроков хранения…
admin-retention-unavailable = Сроки хранения недоступны на этом сервере.
admin-retention-never = Никогда

admin-retention-store-complianceMail = Уведомления по почте
admin-retention-data-complianceMail = Уведомления по почте

admin-retention-store-operationalIncidents = Операционные инциденты
admin-retention-data-operationalIncidents = Операционные инциденты

# Scheduled retention jobs.
admin-retention-jobs = Запланированные задачи хранения
admin-retention-jobs-intro = Сервер сам планирует эти три задачи. На сервере, где при обновлении уже были учётные записи, каждая задача сначала 7 дней работает в режиме предпросмотра: ничего не меняет и записывает, что изменила бы. Выключенная задача остаётся выключенной после перезапуска.
admin-retention-jobs-col-job = Задача
admin-retention-jobs-col-state = Состояние
admin-retention-jobs-col-next = Следующий запуск
admin-retention-jobs-col-preview = Последний предпросмотр
admin-retention-jobs-starts = Только предпросмотр; удаление начнётся { $date }
admin-retention-jobs-no-preview = Предпросмотра ещё не было
admin-retention-jobs-would = Изменила бы: { $count } (предпросмотр от { $date })
admin-retention-job-user_retention = Правила хранения пользователей
admin-retention-job-user_retention-what = Выполняет собственные правила каждого человека для почты, календаря и заметок, а также правила почты для всей организации.
admin-retention-job-retention_archive = Проверка архива
admin-retention-job-retention_archive-what = Проверяет файлы архива и удаляет те, что старше длинного класса хранения.
admin-retention-job-gc_uploads = Очистка загрузок
admin-retention-job-gc_uploads-what = Удаляет загруженные файлы старше 30 дней, на которые не ссылается ни сохранённый черновик, ни фото контакта, ни отправка.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Создать дело о доказательствах

admin-retention-evidence-create-confirm = Запишите случай для выбранных сегментов архива. Дело и контрольные суммы будут видны администраторам глобальных доказательств.

admin-retention-evidence-download-confirm = Скачать доказательства по этому делу. Загрузка фиксируется в журнале аудита.

admin-retention-evidence-empty = Дела без доказательств

admin-retention-evidence-failed = Некоторые сегменты не удалось проверить.

admin-retention-evidence-intro = Выберите сегменты архива, чтобы записать их метаданные и контрольные суммы в манифест доказательств. Файлы по-прежнему регулируются существующими условиями хранения архивов и юридическими запретами.

admin-retention-evidence-loading = Загрузка дел с доказательствами…

admin-retention-evidence-manifest = Скачать манифест

admin-retention-evidence-match = Все сегменты соответствуют манифесту.

admin-retention-evidence-more = Загрузить больше дел

admin-retention-evidence-reference = Ссылка на дело

admin-retention-evidence-select = Выберите сегмент { $store } { $sequence } для доказательства.

admin-retention-evidence-selected = { $count } из 16 выбранных сегментов

admin-retention-evidence-status-changed = Контрольная сумма или метаданные изменены.

admin-retention-evidence-status-match = Проверено

admin-retention-evidence-status-unavailable = Недоступно или нечитаемо

admin-retention-evidence-title = Доказательные дела

admin-retention-evidence-verify = Проверка доказательств
