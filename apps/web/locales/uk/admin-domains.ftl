# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Налаштуйте, як користувачі підключаються та входять для кожного поштового домену.
domain-editor-create = Створити й налаштувати
domain-editor-host = Хост
domain-editor-port = Порт
domain-editor-tls = Захист з'єднання
domain-editor-implicit = TLS від початку з'єднання
domain-editor-no-tls = Без шифрування
domain-editor-plaintext-warning = Це з'єднання передає облікові дані та пошту без шифрування транспорту.
domain-editor-auth = Автентифікація
domain-editor-password = Пароль (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — поки не підтримується
domain-editor-private = Дозволити адреси приватних мереж для { $protocol }
domain-editor-enabled = Увімкнено
domain-editor-disabled = Вимкнено
domain-editor-preferred = Пріоритетний
domain-editor-mode = Режим сервера: { $mode } (задається для всього сервера)
domain-editor-reload = Перезавантажити версію із сервера
domain-editor-enable = Увімкнути домен
domain-editor-disable = Вимкнути домен
domain-editor-clear-preferred = Зняти пріоритетний домен
domain-editor-set-preferred = Призначити пріоритетним доменом
domain-editor-configure = Налаштувати { $name }
domain-editor-upstream = Параметри підключення
domain-editor-jmap = URL сеансу JMAP
domain-editor-mail-protocol = Протокол вхідної пошти
domain-editor-default = Використовувати типове значення сервера
domain-editor-caldav-url = URL CalDAV
domain-editor-carddav-url = URL CardDAV
domain-editor-use-protocol = Налаштувати { $protocol }
domain-editor-detect = Визначити параметри підключення
domain-editor-proposal = Параметри, виявлені з джерела { $source }. Перегляньте перед застосуванням.
domain-editor-oauth-warning = Цей провайдер вимагає OAuth, який це налаштування підключення не підтримує. Цю пропозицію застосувати не можна.
domain-editor-apply-proposal = Використати пропозицію в редакторі
domain-editor-discovery = Політика виявлення
domain-editor-discovery-off = Вимкнено
domain-editor-discovery-request = Визначати на запит адміністратора
domain-editor-signin = Політика входу
domain-editor-policy-help = Вводьте по одному шаблону адреси в рядку. Правила списку блокування мають пріоритет.
domain-editor-allowlist = Список дозволених
domain-editor-blocklist = Список блокування
domain-editor-preview = Переглянути зміни
domain-editor-preview-error = Сервер не надав попереднього перегляду змін. Нічого не збережено.
domain-editor-saved = Домен оновлено.
domain-editor-aliases = Псевдоніми домену
domain-editor-aliases-help = Псевдоніми використовують конфігурацію цього домену. Імена користувачів передаються вищому серверу в тому вигляді, як введені.
domain-editor-hosts = Зіставлення хостів входу
domain-editor-hosts-help = Голі імена користувачів на цих хостах входу розширюються до цього поштового домену.
domain-editor-add-aliases = Новий псевдонім домену
domain-editor-add-hosts = Новий хост входу
domain-editor-remove-mapping = Вилучити { $value }
domain-editor-remove = Вилучити
domain-editor-add = Додати
domain-editor-review = Застосувати зміни домену?
domain-editor-review-help = Наведені параметри зміняться для { $name }. Наявні параметри сервера діють, доки ви не застосуєте зміни.
domain-editor-apply = Застосувати зміни
domain-editor-change-upstream = Параметри підключення
domain-editor-change-settings = Політика виявлення
domain-editor-change-allowlist = Список дозволених для входу
domain-editor-change-blocklist = Список блокування для входу
domain-editor-confirm-delete = Видалити { $name }?
domain-editor-confirm-disable = Вимкнути { $name }?
domain-editor-confirm-switch = Скасувати незбережені зміни й відкрити інший домен?
domain-editor-confirm-reload = Скасувати незбережені зміни й перезавантажити?
domain-editor-continue = Продовжити
domain-editor-delete-help = Видалення прибирає конфігурацію та зіставлення цього домену. Домени, що використовуються, і позначені як пріоритетні захищені, якщо ви явно не примусите видалення.
domain-editor-force = Примусово видалити, навіть якщо цей домен пріоритетний або в ньому є облікові записи, що увійшли
domain-editor-stale = Цей домен змінився на сервері. Вашу чернетку збережено. Перезавантажте версію із сервера, перш ніж повторювати спробу.
domain-editor-none = Немає
domain-editor-private-summary = дозволено приватні адреси
domain-editor-before = До
domain-editor-after = Після
domain-editor-diagnostics = Перевірки з'єднання та DNS
domain-editor-probe-help = Перевірки використовують збережені параметри підключення. Дані для входу та пошта не надсилаються. Дозволено не більше шести перевірок на хвилину.
domain-editor-save-before-probe = Застосуйте або скасуйте чернетку перед перевіркою збережених параметрів.
domain-editor-test-connection = Перевірити збережені підключення
domain-editor-test-dns = Перевірити DNS
domain-editor-probe-ran = Остання перевірка з'єднання: { $time }
domain-editor-no-endpoints = Кінцеві точки для цього домену не налаштовано. Ця перевірка не тестує типове значення сервера.
domain-editor-reachable = Перевірку з'єднання пройдено
domain-editor-unreachable = Перевірку з'єднання не пройдено
domain-editor-tls-unavailable = Відомості про TLS другої сторони недоступні
domain-editor-cert-expiry = Сертифікат спливає { $date } (залишилося днів: { $days }).
domain-editor-capabilities = Оголошені можливості
domain-editor-dns-absent = Відповідних записів DNS не знайдено.
domain-editor-srv-order = пріоритет { $priority }, вага { $weight }
domain-editor-blocked-title = Облікові записи, заблоковані через відсутність параметрів підключення
domain-editor-blocked-count = Облікових записів, яким потрібне налаштування домену, щоб увійти: { $count }.
domain-editor-blocked-domain-count = Зачеплено облікових записів: { $count }
domain-editor-import-host = Раніше використовуваний сервер: { $host }
domain-editor-upstream-choices = Раніше налаштовані джерела JMAP
domain-editor-choose-upstream = Оберіть джерело для перегляду
domain-editor-back-list = Назад до доменів
domain-editor-pages = Сторінки налаштування домену
domain-page-overview = Огляд
domain-page-connections = Підключення та виявлення
domain-page-policy = Політика входу
domain-page-aliases = Псевдоніми домену
domain-page-hosts = Імена хостів входу
domain-page-diagnostics = Діагностика
domain-editor-overview-help = Відкрийте сторінку налаштування, щоб змінити підключення, автентифікацію, правила доступу або зіставлення доменів. Кожне підключення має власний окремий редактор.
domain-list-edit = Змінити
domain-list-clone = Клонувати
domain-clone-help = Скопіювати підключення, параметри виявлення та правила входу до нового вимкненого домену. Псевдоніми домену, імена хостів входу та призначення пріоритетного домену лишаються в оригіналу. Перегляньте новий домен перед увімкненням.
domain-list-quick-add = Швидке додавання
domain-list-guided-add = Додавання з підказками
domain-list-search = Знайти домен
domain-list-no-match = Немає доменів, що відповідають цьому пошуку.
domain-list-status = Стан
domain-list-connections = Підключення
domain-list-actions = Дії
domain-list-connections-enabled = Увімкнені з’єднання ({ $active } з { $total })
domain-list-actions-for = Дії для { $name }
domain-policy-how-title = Як ці правила визначають доступ
domain-policy-how = Ці правила керують входом до поштових скриньок цього домену. Спершу поштова служба має прийняти облікові дані. Вимкнений домен відхиляє вхід; в інших випадках перемагає будь-яке відповідне правило списку блокування, навіть якщо відповідає й правило списку дозволених.
domain-policy-pattern-title = Шаблони адрес і приклади
domain-policy-patterns = Вводьте по одній адресі електронної пошти або шаблону в рядку. Під час зіставлення регістр не враховується. Використовуйте * для будь-якої послідовності символів: alice@example.com відповідає одній адресі, *@example.com — усьому домену, а sales*@example.com — адресам, що починаються з sales. Це прості шаблони із символом підстановки, а не регулярні вирази; ? особливого значення не має.
domain-policy-empty-title = Що означають порожні списки
domain-policy-empty = Порожній список дозволених не додає обмежень за адресами. Коли в ньому є правило, адреса має відповідати принаймні одному правилу списку дозволених. Порожній список блокування не блокує додаткових адрес. Ці списки ніколи не оминають вимкнені облікові записи й інші засоби захисту входу.
domain-policy-alias-title = Псевдоніми та голі імена користувачів
domain-policy-alias = Адреси псевдонімів зіставляються за батьківським доменом: alice@alias.example перевіряється як alice@parent.example. Голі імена користувачів розширюються за допомогою налаштованого зіставлення хоста входу або пріоритетного домену. Ці перевірки політики не змінюють формат імені автентифікації, налаштований для поштового бекенда.
domain-policy-limits-title = Область дії, збереження та усунення несправностей
domain-policy-limits = Це правила адрес, а не списки дозволених IP-адрес чи імен хостів, і вони не надають доступу адміністратора. Щоб зберегти їх, перегляньте й застосуйте зміни. Відмова все одно може виглядати як неправильні облікові дані, якщо докладні повідомлення про відмову вимкнено. Використовуйте журнали входу, щоб відрізнити відмову за політикою від збою провайдера, мережі чи автентифікації. Політика за країнами, обмеження за вихідними IP, сповільнення повторів і додаткова автентифікація лишаються окремими засобами контролю.
domain-alias-new = Додати псевдонім
domain-alias-edit = Змінити псевдонім
domain-alias-clone = Клонувати псевдонім
domain-alias-name = Домен псевдоніма
domain-alias-editor-help = Псевдоніми успадковують конфігурацію батьківського домену. Введіть повну назву домену псевдоніма. Зміна перейменовує псевдонім атомарно; клонування створює ще один псевдонім для того самого батька.
domain-alias-forbidden = У вас немає прав на зміну псевдонімів доменів.

domain-overview-accounts = Підключені облікові записи

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Відкрийте налаштування вкладень

domain-attachments-scope = Перевіряє збережені правила приєднання сервера та домену для { $domain }. Перевизначення окремих поштових скриньок не доступні для попереднього перегляду.

domain-login-test-address = Адреса поштової скриньки

domain-login-test-address-invalid = Введіть повну адресу поштової скриньки в цьому домені або один із налаштованих псевдонімів.

domain-login-test-checking = Тестування входу…

domain-login-test-egress = Вихідні з'єднання

domain-login-test-ews-grants = Переконайтеся, що bridge-ews схвалено, увімкнено та має доступ як до мережі, так і до облікового запису.

domain-login-test-ews-missing = Міст EWS не зареєстрований. Адміністратор має зареєструвати bridge-ews, схвалити його та надати доступ до мережі та облікового запису, перш ніж увімкнути його.

domain-login-test-ews-policy = Перегляньте політику EWS

domain-login-test-ews-register = Зареєструвати міст EWS

domain-login-test-ews-review = Перевірте міст EWS, дозволи на функції поштової скриньки та вихідний доступ до Exchange. Зверніться до адміністратора, якщо у вас немає доступу.

domain-login-test-failed = Сервер { $protocol } не завершив перевірку автентифікації.

domain-login-test-features = Дозволи функцій

domain-login-test-help = Перевірте пароль за допомогою збереженого вихідного потоку для цього домену. Це перевіряє зашифровану автентифікацію IMAP, POP3, JMAP або EWS. Перевірка не створює обліковий запис або сеанс Mailwoman і не зберігає пароль.

domain-login-test-password = Вихідний пароль

domain-login-test-policy = Автентифікація { $protocol } була відхилена поточною політикою.

domain-login-test-rejected = Сервер { $protocol } відхилив облікові дані.

domain-login-test-run = Тестовий вхід

domain-login-test-success = Сервер { $protocol } прийняв облікові дані за { $ms } мс.

domain-login-test-timeout = Сервер { $protocol } не відповів вчасно.

domain-login-test-title = Перевірте вхід в обліковий запис

domain-login-test-tls = { $protocol } не вдалося встановити довірене з’єднання TLS.

domain-login-test-unavailable = Збережіть і ввімкніть підтримувану серверну пошту для цього домену, перш ніж тестувати його вхід.

domain-login-test-unsupported = Ця конфігурація { $protocol } не підтримує перевірку захищеного пароля.
