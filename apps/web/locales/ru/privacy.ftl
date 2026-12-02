# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: privacy. Source: ../en/privacy.ftl


# -- Machine translation (2026-11): added to match en ---------------------
privacy-title = Конфиденциальность
privacy-help = Удалённые изображения могут выдавать, когда вы открываете письмо. Выберите, когда они загружаются и получает ли их сервер за вас.
privacy-remote-mode = Удалённое содержимое
privacy-mode-block = Блокировать удалённое содержимое
privacy-mode-ask = Спрашивать перед загрузкой через сервер
privacy-mode-proxy = Загружать через сервер
privacy-mode-direct = Загружать напрямую с серверов отправителя
privacy-trackers = Блокировать отслеживающие изображения и маячки
privacy-clean-links = Удалять параметры отслеживания из ссылок
privacy-direct-unavailable = Прямая загрузка требует разрешения администратора. Она раскрывает ваш сетевой адрес хосту изображения.
privacy-direct-native = Прямая загрузка недоступна в этом нативном приложении. Изображения можно загружать через сервер.
privacy-inherit = Использовать унаследованное значение
privacy-content-failed = Некоторые изображения не удалось авторизовать. Письмо остаётся читаемым, а эти изображения заблокированы.
privacy-frame-failed = Не удалось загрузить изолированный просмотрщик изображений. Откройте письмо заново, чтобы повторить попытку.
privacy-download-file = Скачать через сервер
privacy-file-failed = Не удалось скачать этот файл через сервер.
privacy-admin-title = Конфиденциальность и удалённое содержимое
privacy-admin-help = Задавайте значения по умолчанию, блокировки и ограничения в политике настроек. Диагностические счётчики относятся только к этому процессу сервера.
privacy-cache-entries = Изображения в кеше
privacy-cache-bytes = Размер кеша (в байтах)
privacy-replaced-trackers = Заменено отслеживающих пикселей
privacy-edit-setting = Изменить политику
privacy-outbound-title = Исходящие соединения
privacy-fail-closed = Сбой настроенного маршрута блокирует запрос. Возврата к прямому соединению не происходит.
privacy-linked-files = Файлы, на которые ссылается это письмо
privacy-allow-direct = Разрешить прямую загрузку изображений
privacy-max-bytes = Максимальный размер изображения (в байтах)
privacy-cache-limit = Максимальный размер кеша (в байтах)
privacy-rate = Запросов в минуту
privacy-on = Вкл.
privacy-off = Выкл.
privacy-locked = Заблокировано политикой администратора
privacy-process-stats = С момента запуска этого процесса сервера
privacy-refresh = Обновить
privacy-traffic-class = Класс трафика
privacy-allowed = Разрешено
privacy-refused = Отклонено политикой
privacy-failed = Сбой
privacy-policy-values = Политика удалённого содержимого
privacy-cache-summary = Кеш и защита от отслеживания
privacy-traffic-summary = Обработка исходящего трафика
privacy-metric = Показатель
privacy-value = Значение
privacy-total-duration = Общее время
privacy-no-traffic = С момента запуска этого процесса исходящий трафик не зафиксирован.
privacy-analytics-title = Необязательная статистика использования
privacy-analytics-help = По умолчанию выключено. Если администратор включит сборщик, вы можете делиться фиксированными названиями экранов, например «Почта» или «Календарь». Письма, адреса электронной почты, поисковые запросы, сведения о маршрутах и идентификаторы браузера не передаются никогда. Это счётчики событий, а не статистика уникальных посетителей.
privacy-analytics-consent = Разрешить необязательную статистику использования экранов для этой учётной записи
privacy-analytics-signal = Сигнал конфиденциальности вашего браузера запрещает аналитику, даже если согласие сохранено.
privacy-load-time-title = Время загрузки
privacy-load-time-help = Помогите администратору понять, насколько быстро работает Mailwoman. Передаётся только число миллисекунд и источник данных (кеш или сеть) — анонимно и в агрегированном виде. Папка, письмо, отправитель и тема не включаются.
privacy-load-time-folder = Измерять время открытия папок
privacy-load-time-folder-help = По умолчанию включено. Передаёт время от выбора папки до показа списка писем.
privacy-load-time-message = Измерять время открытия писем
privacy-load-time-message-help = По умолчанию включено. Передаёт время от открытия письма до показа его заголовков и текста.
privacy-analytics-save-error = Не удалось синхронизировать согласие. Этот браузер приостанавливает новые запросы аналитики, пока изменение не будет сохранено.
privacy-analytics-saving = Сохранение согласия…
privacy-back-policies = Назад к политикам конфиденциальности
privacy-image-toast = Показывать уведомление при загрузке удалённых изображений
privacy-image-downloads = Ручная загрузка удалённых изображений
privacy-image-download-help = Если изображение не отображается, скачайте проверенную копию через этот сервер. Сервер проверяет, что оно относится к этому письму, и по-прежнему применяет свои правила конфиденциальности и безопасности. Изображения, расшифрованные на стороне клиента, здесь недоступны.
privacy-image-download-ready = Изображение готово, загрузка началась.
privacy-image-download-failed = Не удалось скачать изображение. Оно может быть недоступно или заблокировано вашей политикой конфиденциальности.
privacy-strip-mailer-headers = Удалять заголовки почтовой программы из исходящих писем
privacy-strip-mailer-help = При нативной отправке через SMTP и EWS удаляются заголовки верхнего уровня, по которым можно опознать клиент. Тела писем, вложенные письма и отчёты остаются без изменений. Это не распространяется на отправку через вышестоящий прокси JMAP и на заголовки, добавленные позже ретранслятором. Заранее подписанные письма, охватывающие удалённый заголовок, требуют отключить этот параметр перед отправкой.
privacy-frame-compatible = Совместимый просмотрщик: изображения, загружаемые напрямую с других сайтов, остаются заблокированными ради конфиденциальности. Встроенные изображения и изображения, загружаемые через сервер, поддерживаются.
privacy-analytics-tag-custom = собственный скрипт аналитики
privacy-analytics-tag-title = Аналитика в браузере: { $provider }
privacy-analytics-tag-help = Администратор также предлагает { $provider }, который работает на этой странице в вашем браузере. В отличие от счётчиков выше, его скрипт видит страницы, которые вы открываете в этом приложении, включая письма и адреса на экране, ваш браузер и IP-адрес, и может устанавливать собственные идентификаторы. Поставщик может обновлять свой скрипт без повторного запроса. Выключено, пока вы не включите здесь; при выключении страница перезагружается без него во всех вкладках.
privacy-analytics-tag-consent = Разрешить { $provider } работать в этом приложении для этой учётной записи
privacy-analytics-tag-changed = Поставщик аналитики или способ его загрузки этим сервером изменился с момента вашего последнего согласия. Он остаётся выключенным, пока вы не согласитесь снова.
privacy-trusted-links-title = Доверенные домены ссылок
privacy-trusted-links-help = Ссылки на эти домены открываются сразу из окна проверки ссылок, без шага с адресом назначения. Остальные ссылки, включая похожие домены, по-прежнему проверяются. Ссылки с обычным HTTP или IP-адресом проверяются всегда.
privacy-trusted-links-domains = Домены
privacy-trusted-links-domains-help = Один домен в строке, например example.com. Совпадение точное: example.com не распространяет доверие на examples.com или example.com.other.net. Для международных имён используйте ASCII-форму (xn--).
privacy-trusted-links-invalid = Введите не более 100 доменных имён как минимум из двух меток, без схемы, пути, порта и подстановочных знаков. Не принято: { $entries }
privacy-trusted-links-save = Сохранить доверенные домены
privacy-trusted-links-subdomains = Доверять также поддоменам (mail.example.com для example.com)
privacy-trusted-links-subdomains-help = Выкл.: доверяется только точный домен. Вкл.: доверяется и любое имя, оканчивающееся на .example.com.
privacy-linked-files-count = { $count ->
    [one] В этом письме { $count } файл по ссылке
    [few] В этом письме { $count } файла по ссылкам
    [many] В этом письме { $count } файлов по ссылкам
   *[other] В этом письме { $count } файла по ссылкам
}
privacy-linked-links = Ссылки в этом письме
privacy-linked-files-show = Показать файлы
privacy-linked-links-show = Скачать по ссылке
privacy-linked-files-help = Загрузка идёт через этот сервер, поэтому хост файла не видит ваш адрес. Размер файла становится известен только после его загрузки.
privacy-linked-links-help = Ссылку в этом письме можно скачать как файл через этот сервер, чтобы её хост не видел ваш адрес.
privacy-linked-file-item = Скачать { $name } с { $host }
privacy-linked-other-item = Скачать { $link }
privacy-links-enable = Включить ссылки
privacy-links-options = Параметры ссылок
privacy-links-enable-once = Включить один раз
privacy-links-trust-sender = Всегда разрешать ссылки от этого отправителя
privacy-links-revoke-sender = Больше не разрешать ссылки от этого отправителя всегда
privacy-links-trust-failed = Не удалось сохранить настройки ссылок.
privacy-trusted-link-senders-title = Доверенные отправители ссылок
privacy-trusted-link-senders-help = Автоматически разрешать ссылки в письмах от этих точных адресов отправителей. Адреса назначения ссылок по-прежнему проверяются.
privacy-trusted-link-senders-list = Адреса отправителей
privacy-trusted-link-senders-list-help = Один полный адрес электронной почты в строке. Часть до @ сравнивается точно, с учётом регистра. Удалите адрес, чтобы отозвать доверие.
privacy-trusted-link-senders-save = Сохранить доверенных отправителей
privacy-trusted-link-senders-remove = Удалить { $sender }
privacy-trusted-link-senders-invalid = Введите корректные индивидуальные адреса электронной почты: { $entries }
privacy-links-disable = Отключить ссылки
privacy-links-enable-help = Разрешить открытие ссылок из этого письма в новой вкладке. Их можно снова отключить.
privacy-links-loading = Подготовка ссылок…
privacy-body-blocked = HTML письма заблокирован в целях безопасности
privacy-body-blocked-detail = Это содержимое включает потенциально небезопасные элементы или его не удалось проверить. Активное содержимое остаётся заблокированным. Исходное письмо не изменено.
privacy-body-show-sanitized = Показать очищенный HTML
privacy-body-hide-sanitized = Показать безопасный текст
privacy-body-sanitized-shown = Показан очищенный HTML
privacy-unsafe-html = Потенциально небезопасный HTML письма
privacy-unsafe-html-ask = Спрашивать перед показом очищенного HTML
privacy-unsafe-html-strict = Всегда показывать безопасный текст
privacy-unsafe-html-sanitized = Всегда показывать очищенный HTML
privacy-unsafe-html-help = Очищенный HTML не содержит активного содержимого. Удалённые ресурсы, ссылки и автоматические уведомления о прочтении для таких писем остаются заблокированными. Оригиналы не изменяются.
privacy-original-html-allow = Разрешить «Исходный HTML» для отдельных писем
privacy-original-html-help = Предлагать явный просмотр исходного HTML для каждого письма. Скрипты и формы остаются отключёнными, а изображения и ссылки по-прежнему подчиняются вашим настройкам конфиденциальности. По умолчанию остаётся очищенный HTML.
privacy-original-html = Исходный HTML
privacy-original-html-show = Показать исходный HTML
privacy-original-html-hide = Вернуться к очищенному виду
privacy-original-html-active = Показан исходный HTML: скрипты отключены, ресурсы под контролем
privacy-original-html-offer = Сохранить исходное оформление письма только для этого письма.
privacy-tracker-choice = Разрешить выбор по трекерам для отдельных писем
privacy-tracker-choice-help = Предлагать явное действие для загрузки заблокированных трекеров в одном письме. Трекеры остаются заблокированными, пока вы это не выберете, а администратор может требовать защиты.
privacy-image-retry-attempts = Число автоматических повторов загрузки изображений
privacy-image-retry-help = Повторять только при временных сбоях загрузки изображений, после завершения загрузки текущих изображений. Ноль отключает автоматические повторы; вручную повторить по-прежнему можно. Блокировки администратора имеют приоритет.
privacy-image-retry-delay = Задержка повтора загрузки изображения (в секундах)
privacy-concurrency-title = Адаптивная пропускная способность для изображений
privacy-concurrency-mode-auto = Автоматически
privacy-concurrency-mode-conservative = Низкое потребление ресурсов
privacy-concurrency-mode-balanced = Сбалансированный
privacy-concurrency-mode-throughput = Высокая пропускная способность
privacy-concurrency-mode-manual = Вручную
privacy-concurrency-apply = Применить профиль
privacy-concurrency-saved = Профиль параллелизма для изображений сохранён.
privacy-concurrency-unavailable = Недоступно
privacy-concurrency-sizing = Ядра ЦП: { $cpu } · Лимит памяти: { $limit } · Доступная память: { $available }
privacy-concurrency-running = Активный профиль: { $mode } · Адаптивный подбор: { $state }
privacy-concurrency-cap-perMessage = На письмо
privacy-concurrency-cap-perAccount = На учётную запись
privacy-concurrency-cap-global = Сеть в целом
privacy-concurrency-cap-pipeline = Конвейер обработки
privacy-concurrency-cap-decoders = Декодеры
privacy-concurrency-effective-ceiling = { $effective } фактически / { $ceiling } предел
privacy-concurrency-message-bound = Значение на письмо — верхняя граница для экземпляра. Каждое письмо использует не больше этой границы или числа одобренных изображений, в зависимости от того, что меньше.
privacy-concurrency-active = Активно: { $network } сеть · { $pipeline } конвейеров · { $decoders } декодеров · { $queued } в очереди
privacy-image-rate-readout = Лимит загрузок на учётную запись ({ $mode }): всплеск { $burst } (настроено { $configuredBurst }), пополнение { $perMin } в минуту (настроено { $configuredPerMin })
privacy-image-cache-readout = Кеш изображений ({ $mode }): до { $bytes } и { $entries } записей, срок хранения { $ttl } с, доля попаданий { $hit }
privacy-image-hit-unknown = пока недостаточно обращений
privacy-tab-overview = Обзор
privacy-tab-remote = Удалённое содержимое и трекеры
privacy-tab-image-proxy = Прокси изображений
privacy-tab-fetch-limits = Ограничения загрузки
privacy-tab-traffic = Трафик
privacy-tab-cookies = Файлы cookie
privacy-tab-denied = У вас нет доступа к этой вкладке.
privacy-tab-remote-help = Значения по умолчанию, блокировки и значения для отдельных доменов для удалённого содержимого, защиты от отслеживания и очистки ссылок. Каждый параметр сохраняется отдельно.
privacy-settings-denied = Для чтения настроек нужно разрешение settings.read, которого у вас нет. Статистика на остальных вкладках по-прежнему доступна.
privacy-overview-status = Состояние
privacy-overview-figures = Ключевые показатели
privacy-status-ok = Прокси изображений передаёт данные.
privacy-status-unavailable = Не удалось прочитать статистику прокси изображений.
privacy-history-title = Прокси изображений во времени
privacy-history-worker-title = История рабочих процессов
privacy-history-cache-title = Кеш и ограничения
privacy-history-traffic-title = Исходящий трафик
privacy-history-empty = В этом диапазоне пока нет замеров.
privacy-history-unavailable = История недоступна на этом сервере.
privacy-history-summary = { $series }: последнее значение { $latest }, наибольшее { $max }.
privacy-history-range = Период
privacy-history-range-15m = 15 минут
privacy-history-range-1h = 1 час
privacy-history-range-6h = 6 часов
privacy-history-range-24h = 24 часа
privacy-history-updated = Обновлено { $time }
privacy-history-not-updated = Ещё не обновлялось
privacy-history-memory-note = Сервер хранит один замер каждые { $interval } с в течение 24 часов только в памяти. После перезапуска история начинается заново и не разделяется между процессами сервера.
privacy-chart-requests = Выдано изображений
privacy-chart-requests-unit = Запросов в секунду
privacy-chart-bytes = Выдано данных
privacy-chart-bytes-unit = Байт в секунду
privacy-chart-hit = Доля попаданий в кеш
privacy-chart-hit-unit = Процент обращений
privacy-chart-ram = Память
privacy-chart-disk = Диск
privacy-chart-queue = Загрузки в процессе и в ожидании
privacy-chart-queue-unit = Количество
privacy-chart-active = В процессе
privacy-chart-queued = В ожидании
privacy-chart-busy = Ответы «занято»
privacy-chart-busy-unit = Ответов за интервал
privacy-chart-trackers = Заменено отслеживающих пикселей
privacy-chart-trackers-unit = Количество за интервал
privacy-chart-size = Размер кеша
privacy-chart-size-unit = Хранится байт
privacy-chart-entries = Записи кеша
privacy-chart-entries-unit = Количество
privacy-chart-wait = Ожидание из-за ограничения частоты
privacy-chart-wait-unit = Среднее число миллисекунд на ожидающий запрос
privacy-chart-rate = Бюджет ограничения частоты
privacy-chart-rate-unit = Допустимый всплеск и активные учётные записи
privacy-chart-burst = Допустимый всплеск
privacy-chart-accounts = Активные учётные записи
privacy-chart-allowed = Разрешённые запросы
privacy-chart-refused = Отклонённые и неудачные запросы
privacy-chart-traffic-unit = Количество за интервал
privacy-image-group-rate = Частота запросов
privacy-image-group-cache = Кеш
privacy-image-group-ram = Уровень памяти
privacy-image-group-disk = Уровень диска
privacy-image-group-tiering = Распределение по уровням и обслуживание

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
privacy-error-reports-help = Если какая-то часть Mail Woman выходит из строя, браузер может отправить вашему администратору краткий технический отчет, чтобы его можно было исправить. Он содержит тип ошибки, где в приложении она произошла, версию приложения и тип браузера. Он никогда не хранит содержимое сообщения, адреса, имена вложений или то, что вы набрали.

privacy-error-reports-send = Отправлять отчеты об ошибках из этого браузера

privacy-error-reports-send-help = Включено по умолчанию. Выключите эту функцию, чтобы сохранить эти отчеты на своем устройстве. На панели ошибок по-прежнему отображается ссылка, которую можно скопировать.

privacy-error-reports-title = Отчеты об ошибках

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
privacy-links-revoke-domain = Перестать всегда разрешать ссылки из этого домена отправителя

privacy-links-trust-domain = Всегда разрешать ссылки из этого домена отправителя

privacy-trusted-link-sender-domains = Домены отправителя

privacy-trusted-link-sender-domains-help = Разрешить проверенные ссылки в сообщениях именно из этих доменов отправителей. Один домен на строку; субдомены отдельные. Это не доверяет целевым веб-сайтам и не загружает изображения. Пустой список запрашивает каждое сообщение.

privacy-trusted-link-sender-domains-save = Сохраняйте домены доверенных отправителей

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
privacy-feedback-image-host = Настройки хоста изображений сохранены.

privacy-feedback-images-off = Разрешение на изображение удалено.

privacy-feedback-images-on = Разрешение на изображение сохранено. Разрешенные изображения теперь могут загружаться.

privacy-feedback-link-domain-off = Доверие к доменной ссылке удалено для { $address }.

privacy-feedback-link-domain-on = Ссылки будут разрешены в сообщениях с домена { $address }.

privacy-feedback-link-sender-off = Доверие к ссылке отправителя удалено для { $address }.

privacy-feedback-link-sender-on = Ссылки будут разрешены в сообщениях от { $address }.

privacy-feedback-links-off = Ссылки отключены для этого сообщения.

privacy-feedback-links-on = Ссылки включены для этого сообщения.

privacy-body-image-cache = Cache message body images в этом браузере

privacy-body-image-cache-help = Настройка по умолчанию. повторно использовать загруженные удаленные и встроенные изображения при переоткрытии сообщений. Отключение этого относится к ново загруженным изображениям; это не меняет кеш изображения сервера.

privacy-body-image-cache-ttl = Каш-каш образ жизни

privacy-body-image-cache-ttl-help = Выберите от одной минуты до трех лет (обычно 10 минут).Один год 365 дней.По истечении срока копии подтверждаются.Администратор блокируют прецеденты.Ваш браузер может удалить скрытые изображения раньше, когда ему нужно пространство.

privacy-body-image-cache-unit = Кашельная единица изображения тела

privacy-body-image-cache-unit-minutes = минуты

privacy-body-image-cache-unit-hours = Часы

privacy-body-image-cache-unit-days = Дни

privacy-body-image-cache-unit-years = Годы

privacy-tab-content = Содержание сообщений

privacy-tab-consent = Cookies и согласие

privacy-tab-diagnostics = Диагностика

privacy-tab-data = Ваши данные

privacy-tab-requests = Запросы на данные

privacy-tabs-label = Настройки конфиденциальности
