# Translation is awaiting native review.

admin-cache-title = Обслуживание кэша
admin-cache-help = По умолчанию содержимое писем в кэше истекает после 60 дней без использования. При открытии такого письма содержимое загружается повторно. Оригинальные сообщения, черновики и защищённое локальное содержимое сохраняются.
admin-cache-expiry = Срок хранения сообщений в кэше
admin-cache-orphans = Тела без ссылок и освобождение места
admin-cache-advanced = Ограничения и расписание пакетов
admin-cache-settings-help = Изменения проходят обычные проверки, политики и аудит настроек администратора.
admin-cache-expiry-enabled = Автоматически завершать срок хранения тел сообщений в кэше
admin-cache-retention-days = Дней без использования до истечения срока
admin-cache-expiry-status = Истечение срока хранения тел в кэше
admin-cache-expiry-result = Проверено: { $scanned } · Отсоединено ссылок кэша: { $detached } · Защищено: { $protected }
admin-cache-expiry-help = Допускаются только тела, возможность восстановления которых из исходного почтового ящика подтверждена. Сканирование и обновление заголовков не продлевают срок неактивности.
admin-cache-inspect = Проверить хранилище кэша
admin-cache-inspect-help = Откройте наблюдаемость базы данных для измерения кэшированных данных, связанных тел и осиротевших копий.
admin-cache-no-status = В этом процессе сервера ещё не завершён ни один пакет истечения срока.
admin-cache-settings-unavailable = Не удалось загрузить настройки кэша.
admin-cache-change-log = История синхронизации
admin-cache-change-log-help = По умолчанию старые записи изменений истекают через 60 дней. Клиенты с более старыми токенами синхронизации получают ответ о необходимости полной повторной синхронизации.
admin-cache-no-sources = Сейчас ни у одного подключённого почтового ящика нет подтверждённого пути повторного получения данных. Защищённое содержимое сохраняется.
admin-cache-wal-recycled = Выделенное место WAL переработано; очистка может продолжаться.
admin-cache-wal-recovery = Очистка ожидает восстановления WAL или контрольной точки. Ожидающие данные журнала сохраняются.

admin-cache-removed-payload = Удалённое содержимое кэша
admin-cache-oversized = Очистка больших сообщений отложена
admin-cache-change-removed = Удалённые записи истории синхронизации

admin-cache-parsed-copies = Удалённые копии обработанного содержимого
admin-cache-parsed-bytes = Удалённые данные обработанного содержимого
admin-cache-change-chunked = Состояния синхронизации, очищенные частями

# Public static representations only; process-local counters.
admin-cache-assets-title = RAM-кеш публичных статических ресурсов
admin-cache-assets-clear = Очистить статический кеш
admin-cache-assets-help = Сохраняет только публичные ресурсы. Бюджет охватывает собственные резидентные данные, а не текущие ответы или всю память процесса. Развёрнутая стартовая страница и service worker могут оставаться в кеше в течение интервала проверки.
admin-cache-assets-clear-help = Очистка освобождает сохранённые записи; активные ответы завершаются обычно. Включённая предзагрузка может снова наполнить кеш. Счётчики относятся к этому процессу сервера.
admin-cache-assets-stale = Не удалось обновить политику; последняя применённая конфигурация остаётся активной.
admin-cache-assets-applied = Конфигурация применена: { $time }
admin-cache-assets-resident = Собственные данные / бюджет
admin-cache-assets-entries = Записи / предел
admin-cache-assets-file = Фактический предел собственного файла
admin-cache-assets-loads = Активные / предел; в очереди / предел
admin-cache-assets-hits = Попадания / принятые загрузки / общие ожидания
admin-cache-assets-evictions = Вытеснены / просрочены / слишком велики
admin-cache-assets-failures = Отказы при занятости / неудачные задания
admin-cache-assets-preload = Режим предзагрузки; сохранены / пропущены

admin-cache-assets-encoded = Сжатые данные / собственная часть
admin-cache-assets-encoding-loads = Проверенные файлы / созданные кодировки
admin-cache-assets-encoding-help = Сжатые общедоступные файлы используют общий бюджет кэша. Они проверяются по исходным байтам; изменённые файлы могут кодироваться один раз при ограниченной загрузке кэша. Почта, данные API и частный HTML исключены.
admin-cache-prepared-title = Кэш подготовленных метаданных почты
admin-cache-prepared-help = Только метаданные; каждый ответ требует актуальной проверки источника и прав.
admin-cache-prepared-enabled = Включить подготовленные метаданные
admin-cache-prepared-budgetMiB = Бюджет RAM (МиБ)
admin-cache-prepared-maxEntries = Максимум страниц в кэше
admin-cache-prepared-maxAccounts = Максимум учётных записей
admin-cache-prepared-idleSeconds = Хранение при простое (секунды)
admin-cache-prepared-limits = Удерживаемые и вытесненные результаты продолжают учитываться. Память анализатора, SQL и RSS учитывается отдельно. Значения по умолчанию не рассчитаны на 10 000 пользователей.
admin-cache-prepared-refresh = После публикации сохранённая политика действует перед следующей подходящей подготовкой. Отключение аннулирует старые результаты; обновите состояние этого процесса.
admin-cache-prepared-refresh-status = Обновить состояние
admin-cache-prepared-memory = Учтённая RAM / бюджет
admin-cache-prepared-residents = Страницы / лимит; записи / лимит
admin-cache-prepared-work = Принято / 16; активно / 2; ожидает
admin-cache-prepared-results = Попадания / промахи / сборки / вытеснения
admin-cache-prepared-seeds = Инициализации / строки; ошибки аннулирования
admin-cache-prepared-unknown = Нет наблюдений
