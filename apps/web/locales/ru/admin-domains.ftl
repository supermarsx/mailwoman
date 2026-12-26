# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ru · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Настройте, как пользователи подключаются и входят для каждого почтового домена.
domain-editor-create = Создать и настроить
domain-editor-host = Хост
domain-editor-port = Порт
domain-editor-tls = Защита соединения
domain-editor-implicit = TLS с начала соединения
domain-editor-no-tls = Без шифрования
domain-editor-plaintext-warning = Это соединение передаёт учётные данные и почту без шифрования транспорта.
domain-editor-auth = Аутентификация
domain-editor-password = Пароль (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — пока не поддерживается
domain-editor-private = Разрешить адреса частных сетей для { $protocol }
domain-editor-enabled = Включён
domain-editor-disabled = Отключён
domain-editor-preferred = Предпочтительный
domain-editor-mode = Режим сервера: { $mode } (задаётся для всего сервера)
domain-editor-reload = Перезагрузить версию с сервера
domain-editor-enable = Включить домен
domain-editor-disable = Отключить домен
domain-editor-clear-preferred = Снять предпочтительный домен
domain-editor-set-preferred = Назначить предпочтительным доменом
domain-editor-configure = Настроить { $name }
domain-editor-upstream = Параметры подключения
domain-editor-jmap = URL сеанса JMAP
domain-editor-mail-protocol = Протокол входящей почты
domain-editor-default = Использовать значение сервера по умолчанию
domain-editor-caldav-url = URL CalDAV
domain-editor-carddav-url = URL CardDAV
domain-editor-use-protocol = Настроить { $protocol }
domain-editor-detect = Определить параметры подключения
domain-editor-proposal = Параметры, обнаруженные из источника { $source }. Проверьте перед применением.
domain-editor-oauth-warning = Этот провайдер требует OAuth, который эта настройка подключения не поддерживает. Это предложение применить нельзя.
domain-editor-apply-proposal = Использовать предложение в редакторе
domain-editor-discovery = Политика обнаружения
domain-editor-discovery-off = Выключено
domain-editor-discovery-request = Определять по запросу администратора
domain-editor-signin = Политика входа
domain-editor-policy-help = Вводите по одному шаблону адреса в строке. Правила списка блокировки имеют приоритет.
domain-editor-allowlist = Список разрешённых
domain-editor-blocklist = Список блокировки
domain-editor-preview = Проверить изменения
domain-editor-preview-error = Сервер не предоставил предпросмотр изменений. Ничего не сохранено.
domain-editor-saved = Домен обновлён.
domain-editor-aliases = Псевдонимы домена
domain-editor-aliases-help = Псевдонимы используют конфигурацию этого домена. Имена пользователей передаются вышестоящему серверу в том виде, как введены.
domain-editor-hosts = Сопоставления хостов входа
domain-editor-hosts-help = Голые имена пользователей на этих хостах входа расширяются до этого почтового домена.
domain-editor-add-aliases = Новый псевдоним домена
domain-editor-add-hosts = Новый хост входа
domain-editor-remove-mapping = Удалить { $value }
domain-editor-remove = Удалить
domain-editor-add = Добавить
domain-editor-review = Применить изменения домена?
domain-editor-review-help = Следующие параметры изменятся для { $name }. Существующие параметры сервера действуют, пока вы не примените изменения.
domain-editor-apply = Применить изменения
domain-editor-change-upstream = Параметры подключения
domain-editor-change-settings = Политика обнаружения
domain-editor-change-allowlist = Список разрешённых для входа
domain-editor-change-blocklist = Список блокировки для входа
domain-editor-confirm-delete = Удалить { $name }?
domain-editor-confirm-disable = Отключить { $name }?
domain-editor-confirm-switch = Отменить несохранённые изменения и открыть другой домен?
domain-editor-confirm-reload = Отменить несохранённые изменения и перезагрузить?
domain-editor-continue = Продолжить
domain-editor-delete-help = Удаление убирает конфигурацию и сопоставления этого домена. Используемые домены и помеченные как предпочтительные защищены, если только вы явно не принудите удаление.
domain-editor-force = Принудительно удалить, даже если этот домен предпочтительный или в нём есть вошедшие учётные записи
domain-editor-stale = Этот домен изменился на сервере. Ваш черновик сохранён. Перезагрузите версию с сервера, прежде чем повторять попытку.
domain-editor-none = Нет
domain-editor-private-summary = разрешены частные адреса
domain-editor-before = До
domain-editor-after = После
domain-editor-diagnostics = Проверки соединения и DNS
domain-editor-probe-help = Проверки используют сохранённые параметры подключения. Данные для входа и почта не отправляются. Допускается не более шести проверок в минуту.
domain-editor-save-before-probe = Примените или отмените черновик перед проверкой сохранённых параметров.
domain-editor-test-connection = Проверить сохранённые подключения
domain-editor-test-dns = Проверить DNS
domain-editor-probe-ran = Последняя проверка соединения: { $time }
domain-editor-no-endpoints = Конечные точки для этого домена не настроены. Эта проверка не тестирует значение сервера по умолчанию.
domain-editor-reachable = Проверка соединения пройдена
domain-editor-unreachable = Проверка соединения не пройдена
domain-editor-tls-unavailable = Сведения о TLS другой стороны недоступны
domain-editor-cert-expiry = Сертификат истекает { $date } (осталось дней: { $days }).
domain-editor-capabilities = Объявленные возможности
domain-editor-dns-absent = Подходящие записи DNS не найдены.
domain-editor-srv-order = приоритет { $priority }, вес { $weight }
domain-editor-blocked-title = Учётные записи, заблокированные из-за отсутствия параметров подключения
domain-editor-blocked-count = Учётных записей, которым нужна настройка домена, чтобы войти: { $count }.
domain-editor-blocked-domain-count = Затронуто учётных записей: { $count }
domain-editor-import-host = Ранее использовавшийся сервер: { $host }
domain-editor-upstream-choices = Ранее настроенные источники JMAP
domain-editor-choose-upstream = Выберите источник для проверки
domain-editor-back-list = Назад к доменам
domain-editor-pages = Страницы настройки домена
domain-page-overview = Обзор
domain-page-connections = Подключения и обнаружение
domain-page-policy = Политика входа
domain-page-aliases = Псевдонимы домена
domain-page-hosts = Имена хостов входа
domain-page-diagnostics = Диагностика
domain-editor-overview-help = Откройте страницу настройки, чтобы изменить подключения, аутентификацию, правила доступа или сопоставления доменов. У каждого подключения есть собственный отдельный редактор.
domain-list-edit = Изменить
domain-list-clone = Клонировать
domain-clone-help = Скопировать подключения, параметры обнаружения и правила входа в новый отключённый домен. Псевдонимы домена, имена хостов входа и назначение предпочтительного домена остаются у оригинала. Проверьте новый домен перед включением.
domain-list-quick-add = Быстрое добавление
domain-list-guided-add = Добавление с подсказками
domain-list-search = Найти домен
domain-list-no-match = Нет доменов, подходящих под этот поиск.
domain-list-status = Состояние
domain-list-connections = Подключения
domain-list-actions = Действия
domain-list-connections-enabled = Включённые подключения ({ $active } из { $total })
domain-list-actions-for = Действия для { $name }
domain-policy-how-title = Как эти правила определяют доступ
domain-policy-how = Эти правила управляют входом в почтовые ящики этого домена. Сначала почтовая служба должна принять учётные данные. Отключённый домен отклоняет вход; в остальных случаях побеждает любое подходящее правило списка блокировки, даже если подходит и правило списка разрешённых.
domain-policy-pattern-title = Шаблоны адресов и примеры
domain-policy-patterns = Вводите по одному адресу электронной почты или шаблону в строке. При сопоставлении регистр не учитывается. Используйте * для любой последовательности символов: alice@example.com соответствует одному адресу, *@example.com — всему домену, а sales*@example.com — адресам, начинающимся с sales. Это простые шаблоны с подстановочным знаком, а не регулярные выражения; ? особого значения не имеет.
domain-policy-empty-title = Что означают пустые списки
domain-policy-empty = Пустой список разрешённых не добавляет ограничений по адресам. Когда в нём есть правило, адрес должен соответствовать хотя бы одному правилу списка разрешённых. Пустой список блокировки не блокирует дополнительных адресов. Эти списки никогда не обходят отключённые учётные записи и другие меры защиты входа.
domain-policy-alias-title = Псевдонимы и голые имена пользователей
domain-policy-alias = Адреса псевдонимов сопоставляются по родительскому домену: alice@alias.example проверяется как alice@parent.example. Голые имена пользователей расширяются с помощью настроенного сопоставления хоста входа или предпочтительного домена. Эти проверки политики не меняют формат имени аутентификации, настроенный для почтового бэкенда.
domain-policy-limits-title = Область действия, сохранение и устранение неполадок
domain-policy-limits = Это правила адресов, а не списки разрешённых IP-адресов или имён хостов, и они не дают доступа администратора. Чтобы сохранить их, проверьте и примените изменения. Отказ всё равно может выглядеть как неверные учётные данные, если подробные сообщения об отказе отключены. Используйте журналы входа, чтобы отличить отказ по политике от сбоя провайдера, сети или аутентификации. Политика по странам, ограничения по исходным IP, замедление повторов и дополнительная аутентификация остаются отдельными средствами контроля.
domain-alias-new = Добавить псевдоним
domain-alias-edit = Изменить псевдоним
domain-alias-clone = Клонировать псевдоним
domain-alias-name = Домен псевдонима
domain-alias-editor-help = Псевдонимы наследуют конфигурацию родительского домена. Введите полное имя домена псевдонима. Изменение переименовывает псевдоним атомарно; клонирование создаёт ещё один псевдоним для того же родителя.
domain-alias-forbidden = У вас нет прав на изменение псевдонимов доменов.

domain-overview-accounts = Подключённые аккаунты

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Открыть настройки вложений

domain-attachments-scope = Проверяет сохраненные правила подключения сервера и домена для { $domain }. Переопределения отдельных почтовых ящиков находятся за пределами этого предварительного просмотра.

domain-login-test-address = Адрес почтового ящика

domain-login-test-address-invalid = Введите полный адрес почтового ящика в этом домене или один из его настроенных псевдонимов.

domain-login-test-checking = Тестирование входа…

domain-login-test-egress = Исходящие соединения

domain-login-test-ews-grants = Убедитесь, что Bridge-ews одобрен, включен и ему предоставлен доступ как к сети, так и к серверной части учетной записи.

domain-login-test-ews-missing = Мост EWS не зарегистрирован. Перед включением администратор должен зарегистрировать Bridge-ews, утвердить его и предоставить доступ к сети и серверной части учетной записи.

domain-login-test-ews-policy = Ознакомьтесь с политикой EWS

domain-login-test-ews-register = Зарегистрировать мост EWS

domain-login-test-ews-review = Проверьте мост EWS, разрешения функций почтового ящика и исходящий доступ к Exchange. Если у вас нет доступа, обратитесь к администратору.

domain-login-test-failed = Сервер { $protocol } не завершил проверку аутентификации.

domain-login-test-features = Разрешения функций

domain-login-test-help = Проверьте пароль, используя сохраненный исходный пароль для этого домена. При этом проверяется зашифрованная аутентификация IMAP, POP3, JMAP или EWS. Проверка не создает учетную запись или сеанс Mail Woman и не сохраняет пароль.

domain-login-test-password = Восходящий пароль

domain-login-test-policy = Аутентификация { $protocol } отклонена текущей политикой.

domain-login-test-rejected = Сервер { $protocol } отклонил учетные данные.

domain-login-test-run = Тестовый вход

domain-login-test-success = Сервер { $protocol } принял учетные данные за { $ms } мс.

domain-login-test-timeout = Сервер { $protocol } не ответил вовремя.

domain-login-test-title = Проверка входа в учетную запись

domain-login-test-tls = { $protocol } не удалось установить доверенное соединение TLS.

domain-login-test-unavailable = Сохраните и включите поддерживаемый почтовый сервер для этого домена, прежде чем проверять его вход в систему.

domain-login-test-unsupported = Эта конфигурация { $protocol } не поддерживает проверку защищенного пароля.
