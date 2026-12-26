# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pl · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = Każdy magazyn, to, co zawiera, i to, co go czyści, jest opisane w docs/admin/retention.md.
admin-retention-stats = Czyszczenie
admin-retention-tile-last = Ostatnie czyszczenie
admin-retention-tile-next = Następne czyszczenie
admin-retention-tile-removed = Wiersze usunięte w ostatnim czyszczeniu
admin-retention-tile-state = Stan
admin-retention-state-on = Włączone
admin-retention-state-off = Wyłączone
admin-retention-state-running = W toku
admin-retention-none = Nie zaplanowano
admin-retention-run-heading = Uruchom czyszczenie
admin-retention-dry-run = Podgląd (próba na sucho)
admin-retention-dry-running = Zliczanie…
admin-retention-dry-result = Wiersze, które zostałyby usunięte lub zredukowane: { $total }
admin-retention-dry-none = Nic nie jest starsze niż jego limit.
admin-retention-run-confirm = Uruchom teraz
admin-retention-run-started = Czyszczenie rozpoczęte. Liczniki zaktualizują się po jego zakończeniu.
admin-retention-run-refresh = Odśwież
admin-retention-held = Konta objęte blokadą prawną, które są pomijane: { $count }.
admin-retention-stores = Magazyny
admin-retention-col-store = Magazyn
admin-retention-col-data = Zawiera
admin-retention-col-limit = Retencja
admin-retention-col-rows = Wiersze
admin-retention-col-size = Rozmiar
admin-retention-col-last = Ostatnie czyszczenie
admin-retention-col-purged = Usunięto łącznie
admin-retention-col-owner = Usuwane przez
admin-retention-owner-sweeper = Czyszczenie retencji
admin-retention-owner-existing = Własne zadanie
admin-retention-limit-days = { $days } dni
admin-retention-limit-grace = { $days } dni po wygaśnięciu
admin-retention-limit-ip = Redukowane po { $days } dniach
admin-retention-limit-forever = Przechowywane bezterminowo
admin-retention-limit-fixed = { $days } dni (stałe)
admin-retention-limit-policy = Według polityki
admin-retention-forever-warning = Limit 0 zachowuje te dane do ręcznego usunięcia.
admin-retention-edit = Edytuj
admin-retention-error = Ostatnie czyszczenie tego magazynu nie powiodło się: { $error }
admin-retention-limits = Limity
admin-retention-limits-note = Zmiany są zapisywane osobno dla każdego ustawienia. Następne czyszczenie z nich skorzysta.
admin-retention-charts = Wykresy
admin-retention-chart-rows = Wiersze na magazyn
admin-retention-chart-size = Rozmiar na magazyn
admin-retention-chart-purged = Wiersze usunięte łącznie
admin-retention-chart-empty = Nie ma jeszcze nic do pokazania.
admin-retention-logs = Rotacja dzienników
admin-retention-logs-intro = Dzienniki serwera trafiają na standardowe wyjście, które platforma kontenerowa zbiera i rotuje; ustaw tam jej limity. Opcjonalne pliki poniżej są rotowane przez serwer. Zaczernianie i poziomy dotyczą obu.
admin-retention-logs-status = Katalog dzienników { $directory }: bieżący plik { $current }, plików zrotowanych: { $files }, { $rotated }.
admin-retention-logs-off = Zapisywanie dzienników do plików jest wyłączone; serwer pisze tylko na standardowe wyjście.
admin-retention-logs-files = Pliki dzienników
admin-retention-logs-redaction = Zaczernianie
admin-retention-logs-levels = Poziomy
admin-retention-store-passwordChangeAudit = Zmiany haseł
admin-retention-data-passwordChangeAudit = Konto, metoda, wynik, czas
admin-retention-store-ssoLoginAudit = Logowania jednokrotne
admin-retention-data-ssoLoginAudit = Dostawca, zahaszowany podmiot, wynik, czas
admin-retention-store-dlpAudit = Dopasowania zapobiegania utracie danych
admin-retention-data-dlpAudit = Konto, reguła, akcja, czas
admin-retention-store-assistAudit = Dostęp asystenta
admin-retention-data-assistAudit = Wykonawca, uprawnienie, podsumowanie zakresu, czas
admin-retention-store-alertEvents = Uruchomione alerty
admin-retention-data-alertEvents = Podsumowanie alertu i cele dostarczenia
admin-retention-store-jobRuns = Historia zadań w tle
admin-retention-data-jobRuns = Kto uruchomił zadanie, podsumowanie
admin-retention-store-outbox = Rekordy wysyłania
admin-retention-data-outbox = Konto, identyfikator wiadomości, tożsamość, czas, ostatni błąd
admin-retention-store-sessions = Sesje przeglądarki
admin-retention-data-sessions = Konto, user-agent, adres IP, urządzenie, ostatnie użycie
admin-retention-store-nativeSessions = Sesje klientów natywnych
admin-retention-data-nativeSessions = Konto, typ klienta, ostatnie użycie
admin-retention-store-rememberedDevices = Zapamiętane urządzenia
admin-retention-data-rememberedDevices = Konto, etykieta urządzenia, hasz tokenu, wygaśnięcie
admin-retention-store-signinChallenges = Wyzwania logowania
admin-retention-data-signinChallenges = Zahaszowany klucz peera, nonce, wygaśnięcie
admin-retention-store-oidcTokens = Tokeny dostawcy logowania
admin-retention-data-oidcTokens = Hasz tokenu, przyznanie, wygaśnięcie
admin-retention-store-oidcCodes = Kody dostawcy logowania
admin-retention-data-oidcCodes = Hasz kodu, adres przekierowania, wygaśnięcie
admin-retention-store-oauthTokens = Tokeny OAuth
admin-retention-data-oauthTokens = Hasz tokenu, klient, konto, zakresy
admin-retention-store-webhookNonces = Nonce webhooków
admin-retention-data-webhookNonces = Identyfikator webhooka, nonce, czas
admin-retention-store-sourceFailures = Niepowodzenia według adresu źródłowego
admin-retention-data-sourceFailures = Źródłowy adres IP, czasy niepowodzeń, wygaśnięcie blokady
admin-retention-store-imageHandles = Uchwyty linków do obrazów
admin-retention-data-imageHandles = Roszczenia dla jednego obrazu przez proxy
admin-retention-store-authHistoryIp = IP w historii uwierzytelniania
admin-retention-data-authHistoryIp = Adres IP przy każdym zdarzeniu uwierzytelniania
admin-retention-store-auditLogIp = IP we wpisach audytu
admin-retention-data-auditLogIp = Adres IP przy każdym wpisie audytu
admin-retention-store-auditLog = Dziennik audytu
admin-retention-data-auditLog = Akcje administratorów i bezpieczeństwa, wykonawcy, adres IP
admin-retention-store-authHistory = Historia uwierzytelniania
admin-retention-data-authHistory = Próbowana nazwa użytkownika, wynik, adres IP, user-agent, kraj
admin-retention-store-requestMetrics = Metryki żądań
admin-retention-data-requestMetrics = Histogramy opóźnień według klasy trasy
admin-retention-store-clientTiming = Czasy ładowania w przeglądarce
admin-retention-data-clientTiming = Anonimowe histogramy czasów ładowania
admin-retention-store-protectionEvents = Decyzje ochrony żądań
admin-retention-data-protectionEvents = Decyzje na zahaszowanego klienta
admin-retention-store-protectionSubjects = Liczniki ochrony żądań
admin-retention-data-protectionSubjects = Liczniki na zahaszowanego klienta, konto lub administratora
admin-retention-store-sessionWatch = Nadzór sesji
admin-retention-data-sessionWatch = Odciski sesji do wykrywania kradzieży
admin-retention-store-dsrRequests = Wnioski o dane
admin-retention-data-dsrRequests = Wnioski i ich ślad
admin-retention-store-openTracking = Śledzenie otwarć
admin-retention-data-openTracking = Tokeny śledzenia i zdarzenia otwarcia
admin-retention-store-diagnostics = Przebiegi diagnostyki
admin-retention-data-diagnostics = Wyniki diagnostyki
admin-retention-store-securityNotices = Powiadomienia bezpieczeństwa
admin-retention-data-securityNotices = Powiadomienia w aplikacji na konto
admin-retention-store-usageCounters = Liczniki użycia
admin-retention-data-usageCounters = Liczniki na konto
admin-retention-store-accountGeo = Kraje logowania
admin-retention-data-accountGeo = Kraje, z których konto się logowało
admin-retention-store-uploads = Niepowiązane przesłane pliki
admin-retention-data-uploads = Przesłane pliki jeszcze niepowiązane
admin-retention-store-logFiles = Pliki dzienników serwera
admin-retention-data-logFiles = Wiersze dziennika zapisane przez serwer
admin-retention-classes = Klasy retencji
admin-retention-classes-intro = Każdy magazyn należy do klasy. Klasa ustala górną granicę w dniach; przy włączonym limicie klasy własny limit magazynu jest do niej ograniczany. Długa nie może być niższa niż średnia, a średnia niż krótka.
admin-retention-class-short = Krótka: dane operacyjne
admin-retention-class-medium = Średnia: historia bezpieczeństwa i logowania
admin-retention-class-long = Długa: rekordy audytu i rekordy wniosków
admin-retention-class-short-about = Sesje, tokeny, limity szybkości, historia zadań i metryki.
admin-retention-class-medium-about = Historia logowania, historia ochrony żądań, powiadomienia bezpieczeństwa i liczniki użycia.
admin-retention-class-long-about = Audyt bezpieczeństwa, akcje administratorów, wnioski o dane, rekordy zgód i nagrobki. Można je przenosić do zaszyfrowanego archiwum.
admin-retention-class-days = Górna granica: { $days } dni.
admin-retention-class-days-forever = Przechowywane bezterminowo.
admin-retention-class-enforce-on = Limit klasy jest włączony: własny limit każdego magazynu jest ograniczany do górnej granicy jego klasy, a 0 oznacza górną granicę.
admin-retention-class-enforce-off = Limit klasy jest wyłączony: każdy magazyn zachowuje ustawiony dla niego limit. Górne granice są pokazane dla porównania.
admin-retention-exceeds-class = jego własny limit przekracza górną granicę klasy
admin-retention-archivable = można archiwizować
admin-retention-warn-mediumBelowShort = Klasa średnia jest ustawiona poniżej krótkiej. Zostaje podniesiona do jej wartości.
admin-retention-warn-longBelowMedium = Klasa długa jest ustawiona poniżej średniej. Zostaje podniesiona do jej wartości.
admin-retention-warn-longForever = Klasa długa jest przechowywana bezterminowo. Wiersze nigdy nie są usuwane z archiwum.
admin-retention-age-charts = Wiek zapisanych wierszy
admin-retention-age-chart = { $class }
admin-retention-age-under = Poniżej { $days } dni
admin-retention-age-between = Od { $from } do { $to } dni
admin-retention-age-over = Ponad { $days } dni
admin-retention-archive = Archiwum długoterminowe
admin-retention-archive-intro = Gdy archiwum jest włączone, wiersze klasy długiej, które przekroczą limit swojego magazynu, trafiają do skompresowanych, zapieczętowanych plików zamiast być usuwane. Każdy plik jest powiązany łańcuchowo z poprzednim, więc zmieniony lub brakujący plik wykrywa kontrola. Pliki są usuwane po przekroczeniu limitu klasy długiej, chyba że archiwum jest objęte blokadą prawną.
admin-retention-archive-stats = Archiwum
admin-retention-archive-state = Archiwum
admin-retention-archive-segments = Pliki
admin-retention-archive-rows = Wiersze
admin-retention-archive-size = Rozmiar
admin-retention-archive-verified = Ostatnia kontrola
admin-retention-archive-failing = Pliki, które nie przeszły kontroli
admin-retention-archive-dir-invalid = Katalog archiwum jest nieprawidłowy. Nie może zawierać segmentów katalogu nadrzędnego.
admin-retention-archive-hold = Archiwum jest objęte blokadą prawną. Żaden plik nie jest usuwany.
admin-retention-archive-key = Nowe pliki są pieczętowane kluczem w generacji { $generation } i zapisywane w { $directory }. Podnieś generację, aby zrotować klucz; wcześniejsze pliki nadal są sprawdzane według własnej generacji.
admin-retention-archive-verify = Sprawdź archiwum teraz
admin-retention-verify-ok = Wszystkie pliki ({ $count }) przeszły kontrolę.
admin-retention-verify-failed = Pliki, które nie przeszły kontroli: { $failed } z { $count }.
admin-retention-archive-search = Wyszukaj zarchiwizowane wiersze
admin-retention-archive-store = Magazyn
admin-retention-archive-row-key = Identyfikator wiersza
admin-retention-archive-account = Identyfikator konta
admin-retention-archive-find = Znajdź
admin-retention-archive-nohits = Żaden zarchiwizowany wiersz nie pasuje.
admin-retention-archive-restore = Przywróć plik
admin-retention-restored = Przywrócone wiersze: { $count }.
admin-retention-archive-seq = Nr
admin-retention-archive-range = Zakres dat
admin-retention-archive-check = Kontrola
admin-retention-archive-ok = Zaliczona
admin-retention-archive-purged = Usunięto
admin-retention-archive-export = Pobierz
admin-retention-userrules = Reguły ustawione przez użytkowników
admin-retention-userrules-intro = Użytkownicy mogą ustawiać reguły retencji dla własnych folderów i poczty. Te limity obowiązują dla każdej reguły; reguły użytkownika działają jako codzienne zadanie przez silnik poczty.
admin-retention-userrules-state = Reguły użytkowników
admin-retention-userrules-users = Użytkownicy z regułami
admin-retention-userrules-rules = Aktywne reguły
admin-retention-userrules-changed = Zmienione wiadomości, ostatnie 30 dni
admin-retention-userrules-lastjob = Ostatnie zadanie
admin-retention-title = Retencja i rotacja dzienników
admin-retention-intro = Jak długo każdy magazyn przechowuje dane osobowe i behawioralne oraz jak rotują pliki dzienników serwera. Codzienne czyszczenie usuwa wiersze starsze niż poniższe limity. To konfigurowalne mechanizmy kontroli; same w sobie nie czynią wdrożenia zgodnym z żadnym prawem.
admin-retention-loading = Wczytywanie retencji…
admin-retention-unavailable = Retencja nie jest dostępna na tym serwerze.
admin-retention-never = Nigdy

admin-retention-store-complianceMail = Powiadomienia e-mail
admin-retention-data-complianceMail = Powiadomienia e-mail

admin-retention-store-operationalIncidents = Incydenty operacyjne
admin-retention-data-operationalIncidents = Incydenty operacyjne

# Scheduled retention jobs.
admin-retention-jobs = Zaplanowane zadania przechowywania
admin-retention-jobs-intro = Serwer sam planuje te trzy zadania. Na serwerze, który miał już konta w chwili aktualizacji, każde zadanie najpierw przez 7 dni działa jako podgląd, który niczego nie zmienia i zapisuje, co by zmienił. Wyłączone zadanie pozostaje wyłączone po ponownym uruchomieniu.
admin-retention-jobs-col-job = Zadanie
admin-retention-jobs-col-state = Stan
admin-retention-jobs-col-next = Następne uruchomienie
admin-retention-jobs-col-preview = Ostatni podgląd
admin-retention-jobs-starts = Tylko podgląd; usuwanie od { $date }
admin-retention-jobs-no-preview = Brak podglądu
admin-retention-jobs-would = Zmieniłoby: { $count } (podgląd z { $date })
admin-retention-job-user_retention = Reguły przechowywania osób
admin-retention-job-user_retention-what = Wykonuje własne reguły każdej osoby dla poczty, kalendarza i notatek oraz reguły poczty całej organizacji.
admin-retention-job-retention_archive = Kontrola archiwum
admin-retention-job-retention_archive-what = Sprawdza pliki archiwum i usuwa te starsze niż długa klasa przechowywania.
admin-retention-job-gc_uploads = Czyszczenie przesłanych plików
admin-retention-job-gc_uploads-what = Usuwa przesłane pliki starsze niż 30 dni, do których nie odwołuje się żaden zapisany szkic, zdjęcie kontaktu ani wysyłka.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Utwórz sprawę dowodową

admin-retention-evidence-create-confirm = Zarejestruj przypadek dla wybranych segmentów archiwum. Sprawa i sumy kontrolne będą widoczne dla globalnych administratorów dowodów.

admin-retention-evidence-download-confirm = Pobierz dowody w tej sprawie. Pobieranie jest rejestrowane w dzienniku audytu.

admin-retention-evidence-empty = Żadnych przypadków dowodowych

admin-retention-evidence-failed = Niektórych segmentów nie udało się zweryfikować.

admin-retention-evidence-intro = Wybierz segmenty archiwum, aby zapisać ich metadane i sumy kontrolne w manifeście dowodowym. Istniejące zasady przechowywania archiwalnego i zabezpieczenia prawne w dalszym ciągu regulują pliki.

admin-retention-evidence-loading = Ładowanie spraw dowodowych…

admin-retention-evidence-manifest = Pobierz manifest

admin-retention-evidence-match = Wszystkie segmenty pasują do manifestu.

admin-retention-evidence-more = Załaduj więcej skrzynek

admin-retention-evidence-reference = Odniesienie do sprawy

admin-retention-evidence-select = Wybierz segment { $store } { $sequence } jako dowód

admin-retention-evidence-selected = Wybrano { $count } z 16 segmentów

admin-retention-evidence-status-changed = Zmieniono sumę kontrolną lub metadane

admin-retention-evidence-status-match = Zweryfikowano

admin-retention-evidence-status-unavailable = Niedostępne lub nieczytelne

admin-retention-evidence-title = Sprawy dowodowe

admin-retention-evidence-verify = Zweryfikuj dowody
