# Translation is awaiting native review.

admin-cache-title = Обслуговування кешу
admin-cache-help = За замовчуванням вміст листів у кеші втрачає чинність після 60 днів без використання. Відкриття такого листа завантажує вміст знову. Оригінальні повідомлення, чернетки та захищений локальний вміст зберігаються.
admin-cache-expiry = Строк зберігання повідомлень у кеші
admin-cache-orphans = Тіла без посилань і звільнення місця
admin-cache-advanced = Обмеження та розклад пакетів
admin-cache-settings-help = Зміни проходять звичайні перевірки, політики й аудит налаштувань адміністратора.
admin-cache-expiry-enabled = Автоматично завершувати строк зберігання тіл повідомлень у кеші
admin-cache-retention-days = Днів без використання до завершення строку
admin-cache-expiry-status = Завершення строку зберігання тіл у кеші
admin-cache-expiry-result = Перевірено: { $scanned } · Від’єднано посилань кешу: { $detached } · Захищено: { $protected }
admin-cache-expiry-help = Придатні лише тіла, відновлення яких із вихідної поштової скриньки підтверджено. Сканування й оновлення заголовків не подовжують строк неактивності.
admin-cache-inspect = Перевірити сховище кешу
admin-cache-inspect-help = Відкрийте спостережуваність бази даних, щоб виміряти кешовані дані, пов’язані тіла й осиротілі копії.
admin-cache-no-status = У цьому процесі сервера ще не завершено жодного пакета завершення строку.
admin-cache-settings-unavailable = Не вдалося завантажити налаштування кешу.
admin-cache-change-log = Історія синхронізації
admin-cache-change-log-help = За замовчуванням старі записи змін втрачають чинність через 60 днів. Клієнти зі старішими токенами синхронізації отримують відповідь про потребу повної повторної синхронізації.
admin-cache-no-sources = Наразі жодна підключена поштова скринька не має підтвердженого шляху повторного отримання даних. Захищений вміст зберігається.
admin-cache-wal-recycled = Виділений простір WAL повторно використано; очищення може тривати.
admin-cache-wal-recovery = Очищення очікує відновлення WAL або контрольної точки. Дані журналу, що очікують обробки, зберігаються.

admin-cache-removed-payload = Видалений вміст кешу
admin-cache-oversized = Очищення великих повідомлень відкладено
admin-cache-change-removed = Видалені записи історії синхронізації

admin-cache-parsed-copies = Видалені копії обробленого вмісту
admin-cache-parsed-bytes = Видалені дані обробленого вмісту
admin-cache-change-chunked = Стани синхронізації, очищені частинами

# Public static representations only; process-local counters.
admin-cache-assets-title = RAM-кеш публічних статичних ресурсів
admin-cache-assets-clear = Очистити статичний кеш
admin-cache-assets-help = Зберігає лише публічні ресурси. Бюджет охоплює власні резидентні дані, а не поточні відповіді чи всю пам’ять процесу. Розгорнута початкова сторінка та service worker можуть залишатися в кеші протягом інтервалу перевірки.
admin-cache-assets-clear-help = Очищення звільняє збережені записи; активні відповіді завершуються звичайно. Увімкнене попереднє завантаження може знову наповнити кеш. Лічильники стосуються цього процесу сервера.
admin-cache-assets-stale = Не вдалося оновити політику; остання застосована конфігурація залишається чинною.
admin-cache-assets-applied = Конфігурацію застосовано: { $time }
admin-cache-assets-resident = Власні дані / бюджет
admin-cache-assets-entries = Записи / межа
admin-cache-assets-file = Фактична межа власного файлу
admin-cache-assets-loads = Активні / межа; у черзі / межа
admin-cache-assets-hits = Влучання / прийняті завантаження / спільні очікування
admin-cache-assets-evictions = Витіснені / прострочені / завеликі
admin-cache-assets-failures = Відмови через зайнятість / невдалі завдання
admin-cache-assets-preload = Режим попереднього завантаження; збережені / пропущені

admin-cache-assets-encoded = Стиснені дані / власна частина
admin-cache-assets-encoding-loads = Перевірені файли / створені кодування
admin-cache-assets-encoding-help = Стиснені загальнодоступні файли використовують спільний бюджет кешу. Їх перевіряють за початковими байтами; змінені файли можуть кодуватися один раз під час обмеженого завантаження кешу. Пошта, дані API та приватний HTML виключені.
admin-cache-prepared-title = Кеш підготовлених метаданих пошти
admin-cache-prepared-help = Лише метадані; кожна відповідь потребує актуальної перевірки джерела та прав.
admin-cache-prepared-enabled = Увімкнути підготовлені метадані
admin-cache-prepared-budgetMiB = Бюджет RAM (МіБ)
admin-cache-prepared-maxEntries = Максимум сторінок у кеші
admin-cache-prepared-maxAccounts = Максимум облікових записів
admin-cache-prepared-idleSeconds = Зберігання під час простою (секунди)
admin-cache-prepared-limits = Утримувані й витіснені результати й далі враховуються. Пам’ять аналізатора, SQL і RSS окрема. Типові значення не розраховані на 10 000 користувачів.
admin-cache-prepared-refresh = Після публікації збережена політика діє перед наступною відповідною підготовкою. Вимкнення анулює старі результати; оновіть стан цього процесу.
admin-cache-prepared-refresh-status = Оновити стан
admin-cache-prepared-memory = Врахована RAM / бюджет
admin-cache-prepared-residents = Сторінки / ліміт; записи / ліміт
admin-cache-prepared-work = Прийнято / 16; активно / 2; очікує
admin-cache-prepared-results = Влучання / промахи / побудови / витіснення
admin-cache-prepared-seeds = Ініціалізації / рядки; помилки анулювання
admin-cache-prepared-unknown = Немає спостережень
