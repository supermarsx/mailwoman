# Translation is awaiting native review.

admin-cache-title = Konserwacja pamięci podręcznej
admin-cache-help = Domyślnie treść poczty w pamięci podręcznej wygasa po 60 dniach bez użycia. Otwarcie wygasłej wiadomości pobiera jej treść ponownie. Oryginalne wiadomości, wersje robocze i chronione treści lokalne zostają zachowane.
admin-cache-expiry = Czas przechowywania wiadomości w pamięci podręcznej
admin-cache-orphans = Niepowiązane treści i odzyskiwanie miejsca
admin-cache-advanced = Limity i harmonogram partii
admin-cache-settings-help = Zmiany podlegają standardowym zasadom, walidacji i rejestrowaniu audytu ustawień administratora.
admin-cache-expiry-enabled = Automatycznie usuwaj wygasłe treści wiadomości z pamięci podręcznej
admin-cache-retention-days = Dni bez użycia przed wygaśnięciem
admin-cache-expiry-status = Wygasanie treści w pamięci podręcznej
admin-cache-expiry-result = Sprawdzono: { $scanned } · Odłączone odwołania do pamięci podręcznej: { $detached } · Chronione: { $protected }
admin-cache-expiry-help = Kwalifikują się tylko treści, których odzyskanie ze źródłowej skrzynki zostało potwierdzone. Skanowanie i odświeżanie nagłówków nie odnawiają okresu bezczynności.
admin-cache-inspect = Sprawdź przestrzeń pamięci podręcznej
admin-cache-inspect-help = Otwórz obserwowalność bazy danych, aby zmierzyć zawartość pamięci podręcznej, powiązane treści i osierocone kopie.
admin-cache-no-status = W tym procesie serwera nie ukończono jeszcze żadnej partii wygasania.
admin-cache-settings-unavailable = Nie udało się wczytać ustawień pamięci podręcznej.
admin-cache-change-log = Historia synchronizacji
admin-cache-change-log-help = Stare wpisy zmian domyślnie wygasają po 60 dniach. Klienci ze starszymi tokenami synchronizacji otrzymują odpowiedź wymagającą pełnej ponownej synchronizacji.
admin-cache-no-sources = Żadna połączona skrzynka nie ma obecnie potwierdzonej ścieżki ponownego pobrania. Chronione treści zostają zachowane.
admin-cache-wal-recycled = Odzyskano przydzieloną przestrzeń WAL; czyszczenie może być kontynuowane.
admin-cache-wal-recovery = Czyszczenie czeka na odzyskiwanie WAL lub punkt kontrolny. Oczekujące dane dziennika zostają zachowane.

admin-cache-removed-payload = Usunięta zawartość pamięci podręcznej
admin-cache-oversized = Odroczone czyszczenie dużej treści wiadomości
admin-cache-change-removed = Usunięte wpisy historii synchronizacji

admin-cache-parsed-copies = Usunięte kopie przetworzonej treści
admin-cache-parsed-bytes = Usunięte dane przetworzonej treści
admin-cache-change-chunked = Stany synchronizacji oczyszczone partiami

# Public static representations only; process-local counters.
admin-cache-assets-title = Pamięć RAM publicznych zasobów statycznych
admin-cache-assets-clear = Wyczyść pamięć statyczną
admin-cache-assets-help = Przechowuje tylko publiczne zasoby. Budżet obejmuje własne dane rezydentne, a nie trwające odpowiedzi ani całą pamięć procesu. Wdrożona strona startowa i service worker mogą pozostać w pamięci przez okres ponownej weryfikacji.
admin-cache-assets-clear-help = Czyszczenie zwalnia zachowane wpisy; aktywne odpowiedzi kończą się normalnie. Aktywne ładowanie wstępne może ponownie zapełnić pamięć. Liczniki dotyczą tego procesu serwera.
admin-cache-assets-stale = Odświeżenie zasad nie powiodło się; ostatnia zastosowana konfiguracja pozostaje aktywna.
admin-cache-assets-applied = Zastosowano konfigurację: { $time }
admin-cache-assets-resident = Własne dane / budżet
admin-cache-assets-entries = Wpisy / limit
admin-cache-assets-file = Efektywny limit własnego pliku
admin-cache-assets-loads = Aktywne / limit; w kolejce / limit
admin-cache-assets-hits = Trafienia / przyjęte ładowania / wspólne oczekiwania
admin-cache-assets-evictions = Usunięte / wygasłe / zbyt duże
admin-cache-assets-failures = Odmowy przy przeciążeniu / błędne zadania
admin-cache-assets-preload = Tryb ładowania wstępnego; zachowane / pominięte

admin-cache-assets-encoded = Dane skompresowane / własna część
admin-cache-assets-encoding-loads = Zweryfikowane pliki / wygenerowane kodowania
admin-cache-assets-encoding-help = Skompresowane pliki publiczne korzystają z tego samego budżetu pamięci podręcznej. Są porównywane z bajtami źródłowymi; zmienione pliki mogą być kodowane raz podczas ograniczonego ładowania. Poczta, dane API i prywatny HTML są wykluczone.
admin-cache-prepared-title = Pamięć przygotowanych metadanych poczty
admin-cache-prepared-help = Tylko metadane; każda odpowiedź wymaga aktualnej kontroli źródła i uprawnień.
admin-cache-prepared-enabled = Włącz przygotowane metadane
admin-cache-prepared-budgetMiB = Budżet RAM (MiB)
admin-cache-prepared-maxEntries = Maksymalna liczba stron
admin-cache-prepared-maxAccounts = Maksymalna liczba kont
admin-cache-prepared-idleSeconds = Przechowywanie bezczynne (sekundy)
admin-cache-prepared-limits = Zatrzymane i usunięte wyniki nadal wliczają się do budżetu. Pamięć parsera, SQL i RSS jest osobna. Wartości domyślne nie są dobrane dla 10 000 użytkowników.
admin-cache-prepared-refresh = Po publikacji zapisana polityka obowiązuje przed następnym odpowiednim przygotowaniem. Wyłączenie unieważnia starsze wyniki; odśwież stan tego procesu.
admin-cache-prepared-refresh-status = Odśwież stan
admin-cache-prepared-memory = Naliczony RAM / budżet
admin-cache-prepared-residents = Strony / limit; konta / limit
admin-cache-prepared-work = Przyjęte / 16; aktywne / 2; oczekujące
admin-cache-prepared-results = Trafienia / braki / budowy / usunięcia
admin-cache-prepared-seeds = Inicjalizacje / wiersze; błędy unieważniania
admin-cache-prepared-unknown = Nie zaobserwowano
