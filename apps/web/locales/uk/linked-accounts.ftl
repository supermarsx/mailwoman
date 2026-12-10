# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: uk · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Поштовий обліковий запис
linked-accounts-primary = Обліковий запис для входу
linked-accounts-unavailable = Недоступно
linked-accounts-title = Прив’язані поштові скриньки
linked-accounts-description = Отримуйте доступ до іншої поштової скриньки, зберігаючи основний вхід. Кожна скринька має власні налаштування, профілі відправника, підписи, теки й чернетки.
linked-accounts-add = Прив’язати поштову скриньку
linked-accounts-address = Ім’я користувача або адреса електронної пошти
linked-accounts-password = Пароль
linked-accounts-name = Відображуване ім’я (необов’язково)
linked-accounts-verify-help = Перевірте облікові дані поштової скриньки. Якщо для цього облікового запису потрібен другий фактор, виконайте його на наступному кроці. Ваш основний вхід не зміниться.
linked-accounts-fields-required = Введіть ім’я користувача та пароль. Необов’язкове відображуване ім’я має бути коротшим за 129 символів.
linked-accounts-submit = Перевірити й прив’язати
linked-accounts-cancel = Скасувати
linked-accounts-disabled = Прив’язування поштових скриньок вимкнено політикою вашого облікового запису.
linked-accounts-limit = Досягнуто максимальної кількості прив’язаних поштових скриньок, дозволеної політикою.
linked-accounts-reauth = Доступ до цієї поштової скриньки закінчився. Оновіть доступ, щоб і далі нею користуватися.
linked-accounts-unlink = Відв’язати поштову скриньку
linked-accounts-unlink-confirm = Підтвердити відв’язування
linked-accounts-open = Відкрити поштову скриньку
linked-accounts-unlink-help = Це прибирає доступ через ваш основний обліковий запис. Поштову скриньку та її повідомлення не видаляє.
linked-accounts-switch-failed = Не вдалося відкрити поштову скриньку. Попередню скриньку не було непомітно підставлено.
linked-accounts-changed = Ваш вхід змінився. Відкрийте прив’язані поштові скриньки знову, перш ніж продовжити.
linked-accounts-factor-title = Перевірте цю поштову скриньку
linked-accounts-factor-help = Виконайте другий фактор прив’язаної поштової скриньки. Це не змінює ваш основний вхід.
linked-accounts-error = Не вдалося виконати запит до поштової скриньки. Спробуйте ще раз, перевіривши обліковий запис і підключення.
linked-accounts-failed-reason = Запит до поштової скриньки не виконано. { $reason }
linked-accounts-switch-failed-reason = Не вдалося відкрити поштову скриньку. { $reason }
linked-accounts-unlink-failed = Не вдалося відв’язати поштову скриньку. { $reason }
linked-accounts-renew-gone = Ця поштова скринька більше не прив’язана.
linked-accounts-enrollment-required = Налаштуйте обов’язковий другий фактор, увійшовши до цієї поштової скриньки окремо, потім повторіть прив’язування.
linked-accounts-password-change-required = Змініть пароль цієї поштової скриньки через її власний вхід, потім повторіть прив’язування.
linked-accounts-challenge-expired = Строк перевірки минув. Почніть прив’язування поштової скриньки заново.
linked-accounts-use = Використовувати прив’язані поштові скриньки
linked-accounts-use-help = Дозволити доступ до прив’язаних поштових скриньок, якщо це допускає адміністратор. Вимкнення не видаляє прив’язки та самі поштові скриньки.
linked-accounts-primary-preference = Перемкніться на основний обліковий запис, щоб змінити це налаштування.
linked-accounts-backend-unsupported = Прив’язані поштові скриньки наразі підтримують перевірені нативні облікові записи IMAP, POP3 і EWS. Облікові записи через проксі та SSO не підтримуються.
linked-accounts-verification-required = Пройдіть перевірку входу, потім спробуйте ще раз.
linked-accounts-retry = Повторити
linked-accounts-first = Основна
linked-accounts-first-help = Відкривається першою після входу
linked-accounts-set-first = Зробити { $address } основною
linked-accounts-set-first-short = Зробити основною
linked-accounts-unread = { $count ->
    [one] { $count } непрочитане повідомлення
    [few] { $count } непрочитані повідомлення
    [many] { $count } непрочитаних повідомлень
   *[other] { $count } непрочитаного повідомлення
}
linked-accounts-first-fallback = Ваша основна поштова скринька більше недоступна, тому відкрито обліковий запис для входу.
linked-accounts-restore-fallback = Поштова скринька, відкрита до перезавантаження сторінки, більше не прив’язана або вимкнена, тому відкрито обліковий запис для входу.
linked-accounts-moved = { $name } переміщено на позицію { $position } з { $total }.
linked-accounts-drag = Перетягніть, щоб змінити порядок
linked-accounts-reorder-help = Перетягніть поштову скриньку за маркер, щоб змінити порядок. Порядок однаковий на всіх пристроях.
linked-accounts-move-handle = Змінити порядок: { $name }
linked-accounts-reorder-keys = Натисніть Alt і стрілку вгору або вниз, щоб перемістити цю поштову скриньку.
linked-accounts-rename = Перейменувати { $address }
linked-accounts-rename-short = Перейменувати…
linked-accounts-nickname = Псевдонім (бачите лише ви)
linked-accounts-nickname-for = Псевдонім для { $address }
linked-accounts-nickname-invalid = Використовуйте не більше { $max } символів, без керівних символів і символів напрямку тексту.
linked-accounts-nickname-failed = Не вдалося зберегти псевдонім. Спробуйте ще раз.
linked-accounts-primary-mailbox = Основна поштова скринька
linked-accounts-primary-mailbox-for = { $address } — ваша основна поштова скринька
linked-accounts-expired = Доступ закінчився
linked-accounts-renew = Оновити доступ
linked-accounts-renew-tooltip = Доступ закінчився — оновити
linked-accounts-renew-for = Доступ до { $address } закінчився. Оновити доступ
linked-accounts-renew-title = Оновити доступ до: { $name }
linked-accounts-renew-help = Увійдіть до цієї поштової скриньки знову. Прив’язка залишається незмінною: той самий псевдонім, порядок і вибір основної скриньки.
linked-accounts-renew-submit = Оновити доступ
linked-accounts-renew-done = Доступ до { $name } оновлено.
linked-accounts-renew-mismatch = Цей вхід стосується іншої поштової скриньки. Увійдіть до тієї скриньки, для якої створено цю прив’язку.
linked-accounts-renew-password-rejected = Пароль не прийнято. Перевірте його й спробуйте ще раз.
linked-accounts-renew-password-only = Введіть пароль для { $address }. Прив’язка залишається незмінною: той самий псевдонім, порядок і вибір основної скриньки.
linked-accounts-renew-other-name = Увійти під іншим іменем
linked-accounts-renew-unreachable = Не вдалося зв’язатися із сервером поштової скриньки, тому пароль не перевірено. Спробуйте ще раз пізніше.
linked-accounts-renew-limit = Забагато спроб оновити цю поштову скриньку. Зачекайте кілька хвилин і спробуйте ще раз.
linked-accounts-renew-credential-rejected = Сервер поштової скриньки більше не приймає збережений пароль. Можливо, його було змінено.
linked-accounts-renew-factor = Ця поштова скринька використовує двоетапну перевірку, тому її доступ не може оновлюватися сам. Оновіть його тут, коли він закінчиться.
linked-accounts-renew-zero-access = Увімкнено режим нульового доступу, тому сервер не зберігає пароль цієї поштової скриньки. Оновіть доступ тут, коли він закінчиться.
linked-accounts-renew-policy = Адміністратор не дозволяє зберігати паролі поштових скриньок, тому оновіть доступ тут, коли він закінчиться.
linked-accounts-renew-unsupported = Цей тип поштової скриньки не може оновлювати доступ сам. Оновіть його тут, коли він закінчиться.
linked-accounts-store-help = Пароль поштової скриньки зберігається на цьому сервері в зашифрованому вигляді, тому доступ оновлюється сам і зберігається після перезапусків. Він ніколи не показується знову й не надсилається до вашого браузера. Поштові скриньки з двоетапною перевіркою оновлюються повторним входом, коли доступ закінчується.
linked-accounts-store-zero-access = Увімкнено режим нульового доступу, тому цей сервер не зберігатиме пароль поштової скриньки. Оновіть доступ, коли він закінчиться.
linked-accounts-store-policy = Адміністратор не дозволяє зберігати паролі поштових скриньок. Оновіть доступ, коли він закінчиться.
linked-accounts-open-for = Відкрити { $address }
linked-accounts-unlink-for = Відв’язати { $address }
linked-accounts-unlink-title = Відв’язати { $address }?
linked-accounts-renew-revoked = Сеанси цієї поштової скриньки завершено, тому її доступ більше не оновлюється сам, доки ви знову не ввійдете тут.
linked-accounts-empty = Прив’язаних поштових скриньок поки немає. Прив’яжіть одну, щоб відкривати її зі списку скриньок без виходу.
linked-accounts-avatar-change = Змінити аватар
linked-accounts-avatar-change-for = Змінити аватар для: { $name }
linked-accounts-avatar-title = Аватар
linked-accounts-avatar-kind = Тип аватара
linked-accounts-avatar-letter = Літера
linked-accounts-avatar-icon = Значок
linked-accounts-avatar-letter-label = Літера
linked-accounts-avatar-letter-help = Один або { $max } символів. Залиште порожнім, щоб показувати ініціали.
linked-accounts-avatar-letter-invalid = Використовуйте не більше { $max } символів, без пробілів і прихованих символів.
linked-accounts-avatar-icon-choose = Значок
linked-accounts-avatar-background = Тло
linked-accounts-avatar-background-lower = тло
linked-accounts-avatar-letter-colour = Колір літери
linked-accounts-avatar-icon-colour = Колір значка
linked-accounts-avatar-default = Типово
linked-accounts-avatar-auto = Авто
linked-accounts-avatar-auto-note = Автоматичний колір: { $ratio }:1 відносно тла, що відповідає WCAG AA.
linked-accounts-avatar-contrast-ok = Контрастність { $ratio }:1 відносно тла, що відповідає WCAG AA.
linked-accounts-avatar-contrast-low = Низька контрастність: { $ratio }:1 відносно тла. WCAG AA вимагає 4,5:1.
linked-accounts-avatar-use-auto = Використовувати авто
linked-accounts-avatar-reset = Скинути
linked-accounts-avatar-save = Зберегти
linked-accounts-avatar-failed = Не вдалося зберегти аватар. Спробуйте ще раз.
linked-accounts-avatar-icon-briefcase = Портфель
linked-accounts-avatar-icon-office = Офісна будівля
linked-accounts-avatar-icon-laptop = Ноутбук
linked-accounts-avatar-icon-team = Команда
linked-accounts-avatar-icon-store = Магазин
linked-accounts-avatar-icon-chart = Діаграма
linked-accounts-avatar-icon-house = Будинок
linked-accounts-avatar-icon-heart-home = Дім із серцем
linked-accounts-avatar-icon-family = Сім’я
linked-accounts-avatar-icon-person = Людина
linked-accounts-avatar-icon-smile = Усмішка
linked-accounts-avatar-icon-star = Зірка
linked-accounts-avatar-icon-lock = Замок
linked-accounts-avatar-icon-shield = Щит
linked-accounts-avatar-icon-eye-off = Приховане око
linked-accounts-avatar-icon-key = Ключ
linked-accounts-avatar-icon-gear = Шестірня
linked-accounts-avatar-icon-crown = Корона
linked-accounts-avatar-icon-wrench = Гайковий ключ
linked-accounts-avatar-icon-bolt = Блискавка
linked-accounts-avatar-icon-inbox = Вхідні
linked-accounts-avatar-icon-receipt = Чек
linked-accounts-avatar-icon-bell = Дзвоник
linked-accounts-avatar-icon-cart = Кошик покупок
linked-accounts-avatar-icon-plane = Літак
linked-accounts-avatar-icon-school = Школа
linked-accounts-go-to = Перейти до облікового запису: { $address }
linked-accounts-go-to-short = Перейти до облікового запису

linked-settings-inheritance-title = Успадковувати налаштування основного облікового запису
linked-settings-inheritance-help = Вибрані групи використовують значення основного облікового запису без локального перевизначення. Локальні налаштування та політика адміністратора пріоритетні. Теми, підписи, облікові дані й ідентифікатори папок не успадковуються.
linked-settings-inherited = Успадковано від основного облікового запису
linked-settings-primary-title = Керується обліковим записом входу
linked-settings-primary-help = Цей розділ керує обліковим записом входу. Перейдіть до основного облікового запису для налаштування. Налаштування скриньок залишаються окремими.
linked-settings-primary-open = Відкрити налаштування основного облікового запису

linked-login-title = Прямий вхід
linked-login-inherit = Використовувати налаштування адміністратора
linked-login-allow = Дозволити прямий вхід
linked-login-block = Лише пов’язаний доступ
linked-login-enforced = Керує адміністратор

linked-accounts-preload = Попередньо завантажувати пов’язані скриньки
linked-accounts-preload-help = Зберігає папки й останні листи пов’язаних скриньок у пам’яті сеансу для швидшого перемикання. Кеш пошти також має бути ввімкнений.

provider-oauth-title = З’єднання з постачальником
provider-oauth-help = Під’єднайте цю скриньку до Microsoft Graph або Gmail API через власну реєстрацію застосунку. Адміністратор має спершу ввімкнути міст. Авторизуйте ту саму адресу, що й у скриньки.
provider-oauth-provider = Постачальник
provider-oauth-client-id = Ідентифікатор клієнта застосунку
provider-oauth-tenant = Клієнт Microsoft (необов’язково)
provider-oauth-connect = Під’єднати безпечно
provider-oauth-device = Використати код пристрою
provider-oauth-device-help = Відкрийте сторінку постачальника й уведіть код. Ця сторінка автоматично перевіряє схвалення.
provider-oauth-connected = Постачальника під’єднано. Перезавантажте для нового з’єднання.
provider-oauth-failed = Не вдалося під’єднатися. Перевірте реєстрацію застосунку, дозволи мосту та ідентичність скриньки й повторіть спробу.
provider-oauth-migration = Ця скринька вже містить пошту іншого бекенду. Перед зміною постачальника потрібна міграція. Пошту та з’єднання збережено.

linked-accounts-connection-indicator = Показувати значки з’єднання поштових скриньок
linked-accounts-connection-indicator-help = Показувати невеликий значок стану поруч із назвами скриньок. Стан завжди доступний у налаштуваннях пов’язаних скриньок. Адміністратори можуть установити або заблокувати цей параметр.
linked-accounts-connection-unknown = Ще не перевірено

linked-accounts-preferences-title = Налаштування поштових скриньок

linked-accounts-selector-visible = показ { $address } У рахунку вибірка

linked-accounts-show-selector = Показати в обліковому записі

linked-accounts-hide-selector = Сховання від облікового вибірника

linked-accounts-hover-folder-counts = Показати папку рахують на mailbox hover

linked-accounts-hover-folder-counts-help = Перерва через поштову скриньку в акаунті пікер, щоб побачити нечитані і загальні рахунки для Inbox, Spam, і повідомлення папки.

linked-accounts-folder-inbox = Вхідні

linked-accounts-folder-spam = Спам

linked-accounts-folder-count-line = { $folder } — { $unread } Не читати { $total } Всього
linked-accounts-backend-unavailable = Поштовий сервер не зміг завершити вхід. Попросіть адміністратора перевірити налаштування підключення поштової скриньки.
