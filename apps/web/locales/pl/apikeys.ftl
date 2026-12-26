# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pl · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Klucze API
apikeys-heading = Klucze API
apikeys-intro = Twórz klucze o ograniczonym zakresie dla skryptów i integracji. Każdy klucz jest przechowywany jako skrót, wyświetlany tylko raz i może zostać odwołany osobno. Przyznawaj najmniejszy zakres, który wystarcza.

apikeys-label = Etykieta
apikeys-label-aria = Etykieta klucza
apikeys-label-placeholder = np. skrypt kopii zapasowej

apikeys-create = Utwórz klucz
apikeys-saved = Sekret jest zapisany

apikeys-reveal-warning = Skopiuj ten sekret teraz — jest wyświetlany tylko raz i nie można go później odzyskać.
apikeys-copy = Kopiuj
apikeys-copy-aria = Kopiuj sekret do schowka
apikeys-copied = Skopiowano do schowka

apikeys-error-need-label = nadaj kluczowi etykietę, aby móc go później rozpoznać
apikeys-error-create = nie udało się utworzyć klucza
apikeys-error-revoke = nie udało się odwołać klucza

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Istniejące klucze
apikeys-existing = Istniejące klucze
apikeys-none = Brak kluczy.
apikeys-created = utworzono { $date }
apikeys-last-used = ostatnio użyto { $date }
apikeys-never-used = nigdy nie użyto
apikeys-revoked-at = odwołano { $date }
apikeys-revoke = Odwołaj
apikeys-status-active = Aktywny
apikeys-status-revoked = Odwołany

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Zakres
apikeys-capabilities = Uprawnienia
apikeys-cap-read = Odczyt
apikeys-cap-send = Wysyłanie
apikeys-cap-delete = Usuwanie
apikeys-surface = Obszar
apikeys-surface-mail-label = Poczta
apikeys-surface-pim-label = PIM (kalendarz / zadania / notatki / kontakty)
apikeys-accounts = Konta
apikeys-all-accounts = Wszystkie konta
apikeys-folders = Foldery
apikeys-all-folders = Wszystkie foldery
apikeys-folder-ids = Identyfikatory folderów (rozdzielone przecinkami)
apikeys-folder-subset-aria = Wybrane foldery
apikeys-constraints = Ograniczenia
apikeys-expiry = Okres ważności (dni)
apikeys-expiry-recommended = Ustaw krótki okres ważności, aby ograniczyć czas, przez jaki skradziony klucz może być używany.
apikeys-expiry-policy = Administrator wymaga terminu wygaśnięcia. Maksymalna liczba dni to { $days }.
apikeys-expiry-never = Bez terminu wygaśnięcia (niezalecane)
apikeys-expiry-invalid = Wpisz dodatnią liczbę całkowitą dni.
apikeys-expiry-too-long = Wpisz całkowitą liczbę dni od 1 do { $days }.
apikeys-rate-limit = Limit żądań (żądań/min, puste = bez limitu)
apikeys-rate-limit-aria = Limit żądań
apikeys-ip-allowlist = Lista dozwolonych IP (CIDR/IP, rozdzielone przecinkami; puste = dowolne)
apikeys-ip-allowlist-aria = Lista dozwolonych IP
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = odczyt
apikeys-verb-send = wysyłanie
apikeys-verb-delete = usuwanie
apikeys-summary-mail = poczta
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = brak operacji
apikeys-summary-nothing = nic
apikeys-summary-none = brak
apikeys-summary-verbs-on = { $verbs } w: { $surfaces }
apikeys-summary-all-accounts = wszystkie konta
apikeys-summary-accounts = konta: { $ids }
apikeys-summary-all-folders = wszystkie foldery
apikeys-summary-folders = foldery: { $ids }
apikeys-summary-expires = wygasa { $date }
apikeys-summary-rate = { $n } żąd./min
apikeys-summary-ips = IP: { $ips }
apikeys-summary-mcp-tools = Narzędzia MCP: { $tools }
apikeys-summary-unattended = Wysyłanie BEZ NADZORU

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Klucze MCP
apikeys-mcp-heading = Klucze MCP
apikeys-mcp-intro = Przyznaj agentowi AI (przez Model Context Protocol) dokładnie te narzędzia, które wybierzesz. Treści wiadomości zwracane agentowi są oznaczane jako niezaufane dane wejściowe. Każde narzędzie jest przyznawane osobno.
apikeys-mcp-label-aria = Etykieta klucza MCP
apikeys-mcp-label-placeholder = np. agent asystenta
apikeys-mcp-create = Utwórz klucz MCP
apikeys-mcp-reveal-warning = Skopiuj ten sekret teraz — jest wyświetlany tylko raz.
apikeys-mcp-error-need-label = nadaj kluczowi MCP etykietę
apikeys-mcp-error-need-tool = przyznaj co najmniej jedno narzędzie
apikeys-mcp-error-create = nie udało się utworzyć klucza MCP

apikeys-tools = Narzędzia
apikeys-tools-group = Narzędzia MCP
apikeys-outbox-suffix = (przez Skrzynkę nadawczą)

apikeys-unattended-aria = Wysyłanie bez nadzoru
apikeys-unattended-allow = Zezwól na wysyłanie bez nadzoru (z pominięciem Skrzynki nadawczej — wymaga kontrasygnaty administratora)
apikeys-unattended-pending = Wysyłanie bez nadzoru pozostaje nieaktywne, dopóki administrator nie kontrasygnuje tego klucza.
apikeys-unattended-disclosure = Domyślnie przyznane wysyłanie trafia do Twojej Skrzynki nadawczej i czeka, aż potwierdzisz je w aplikacji — automatyzacja nie może wysyłać samodzielnie. Wysyłanie bez nadzoru USUWA ten krok z udziałem człowieka, więc ten klucz może wysyłać pocztę bez potwierdzenia. Dodatkowo wymaga to kontrasygnaty klucza przez administratora. Przyznawaj je tylko automatyzacji, której w pełni ufasz; przejęty klucz z wysyłaniem bez nadzoru może wysyłać pocztę w Twoim imieniu bez żadnego pytania.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Wyszukiwanie poczty
apikeys-tool-mail-search-desc = Wyszukiwanie wiadomości. Wyniki są oznaczane jako niezaufane dane wejściowe.
apikeys-tool-mail-read-label = Odczyt poczty
apikeys-tool-mail-read-desc = Odczyt treści wiadomości. Treści są oznaczane jako niezaufane dane wejściowe.
apikeys-tool-folders-list-label = Lista folderów
apikeys-tool-folders-list-desc = Wyświetlanie folderów skrzynki pocztowej.
apikeys-tool-drafts-create-label = Tworzenie wersji roboczych
apikeys-tool-drafts-create-desc = Tworzenie wersji roboczej wiadomości (nigdy nie jest wysyłana automatycznie).
apikeys-tool-mail-send-label = Wysyłanie poczty
apikeys-tool-mail-send-desc = Umieszczenie wiadomości w Skrzynce nadawczej do potwierdzenia w aplikacji.
apikeys-tool-calendar-read-label = Odczyt kalendarza
apikeys-tool-calendar-read-desc = Odczyt wydarzeń z kalendarza.
apikeys-tool-calendar-propose-label = Proponowanie wydarzeń
apikeys-tool-calendar-propose-desc = Proponowanie (bez zatwierdzania) wydarzeń w kalendarzu.
apikeys-tool-tasks-read-label = Odczyt zadań
apikeys-tool-tasks-read-desc = Odczyt zadań.
apikeys-tool-tasks-write-label = Zapis zadań
apikeys-tool-tasks-write-desc = Tworzenie lub aktualizowanie zadań.
apikeys-tool-contacts-read-label = Odczyt kontaktów
apikeys-tool-contacts-read-desc = Odczyt kontaktów.
apikeys-surface-scripts-label = Zarządzaj skryptami Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API i klucze MCP

apikeys-access-intro = Zarządzaj poświadczeniami dla skryptów, integracji i klientów MCP.

apikeys-api-tools = API uprawnienia narzędzia

apikeys-api-tools-help = Odkryj przyznane narzędzia za pomocą GET /api/v1/tools i wywołaj je za pomocą POST /api/v1/tools/ i nazwy narzędzia. Dotacje narzędzi wymagają dostępu do wszystkich folderów.

apikeys-clear-filters = Wyczyść filtry

apikeys-column-expires = Wygasa

apikeys-column-identity = Klucz

apikeys-column-last-used = Ostatnio używany

apikeys-column-permissions = Uprawnienia

apikeys-column-status = Stan

apikeys-date-unknown = Nieznany

apikeys-empty-help = Utwórz klucz API dla skryptu lub integracji lub klucz MCP dla klienta korzystającego z narzędzi.

apikeys-filter-all = Wszystkie klucze

apikeys-filter-all-statuses = Wszystkie statusy

apikeys-filter-api = Klucze API

apikeys-filter-mcp = Klucze MCP

apikeys-filter-status = Stan klucza

apikeys-filter-type = Typ klucza

apikeys-list-error = Nie udało się załadować kluczy.

apikeys-no-expiry = Brak wygaśnięcia

apikeys-no-matches = Żaden klucz nie pasuje do Twoich filtrów.

apikeys-release-disclosure = Zwolnienie skrzynki nadawczej wymaga wysyłania bez nadzoru i zgody administratora. Może przesyłać pocztę oczekującą na sprawdzenie.

apikeys-results = Wyświetlanie { $shown } z { $total } kluczy · { $active } aktywne

apikeys-revoke-detail = Ten klucz natychmiast przestanie działać. Każdy klient korzystający z niego będzie potrzebował klucza zastępczego.

apikeys-revoke-key = Unieważnij: { $name }

apikeys-revoke-success = Klucz unieważniony.

apikeys-revoke-title = Unieważnić { $name }?

apikeys-search = Szukaj kluczy

apikeys-status-expired = Wygasło

apikeys-status-inactive = Nieaktywny

apikeys-tool-attachments-download-desc = Przeczytaj załącznik o rozmiarze do 512 KiB zgodnie z zasadami załączników do skrzynek pocztowych.

apikeys-tool-attachments-download-label = Pobierz załącznik

apikeys-tool-attachments-forward-desc = Prześlij jeden załącznik zatwierdzony zgodnie z zasadami do sprawdzenia w skrzynce nadawczej.

apikeys-tool-attachments-forward-label = Kolejkuj załącznik dalej

apikeys-tool-attachments-list-desc = Lista nazw załączników, typów i rozmiarów MIME wiadomości.

apikeys-tool-attachments-list-label = Lista załączników

apikeys-tool-calendar-list-desc = Lista kalendarzy konta.

apikeys-tool-calendar-list-label = Lista kalendarzy

apikeys-tool-contacts-books-desc = Wyświetl książki adresowe konta.

apikeys-tool-contacts-books-label = Lista książek adresowych

apikeys-tool-contacts-delete-desc = Usuń jeden kontakt według identyfikatora.

apikeys-tool-contacts-delete-label = Usuń kontakt

apikeys-tool-contacts-export-desc = Eksportuj nazwane kontakty jako vCard lub CSV.

apikeys-tool-contacts-export-label = Eksportuj wybrane kontakty

apikeys-tool-contacts-write-desc = Utwórz lub zaktualizuj jeden kontakt. Podaj identyfikator kontaktu, aby zaktualizować.

apikeys-tool-contacts-write-label = Zapisz kontakt

apikeys-tool-count = { $count ->
        [one] { $count } narzędzie
        [few] { $count } narzędzia
        [many] { $count } narzędzi
       *[other] { $count } narzędzia
    }

apikeys-tool-drafts-discard-desc = Przenieś niewysłaną wersję roboczą do Kosza.

apikeys-tool-drafts-discard-label = Odrzuć wersję roboczą

apikeys-tool-drafts-list-desc = Lista wiadomości w folderze Wersje robocze.

apikeys-tool-drafts-list-label = Lista wersji roboczych

apikeys-tool-drafts-queue-desc = Prześlij wersję roboczą do skrzynki nadawczej do sprawdzenia.

apikeys-tool-drafts-queue-label = Kolejkuj istniejącą wersję roboczą

apikeys-tool-events-delete-desc = Usuń wydarzenie kalendarza lub serię cykliczną.

apikeys-tool-events-delete-label = Usuń wydarzenie

apikeys-tool-events-write-desc = Zapisz wydarzenie w kalendarzu bez wysyłania zaproszeń.

apikeys-tool-events-write-label = Utwórz lub edytuj wydarzenie

apikeys-tool-folders-create-desc = Utwórz folder użytkownika. Podaj identyfikator elementu nadrzędnego, aby go zagnieździć.

apikeys-tool-folders-create-label = Utwórz folder

apikeys-tool-folders-delete-desc = Usuń folder użytkownika i opcjonalnie usuń zawarte w nim wiadomości.

apikeys-tool-folders-delete-label = Usuń folder użytkownika

apikeys-tool-folders-rename-desc = Zmień nazwę jednego folderu użytkownika.

apikeys-tool-folders-rename-label = Zmień nazwę folderu

apikeys-tool-group-attachments = Załączniki

apikeys-tool-group-calendar = Kalendarz

apikeys-tool-group-contacts = Kontakty

apikeys-tool-group-drafts = Szkice

apikeys-tool-group-events = Wydarzenia

apikeys-tool-group-folders = Foldery użytkownika

apikeys-tool-group-keys = Klucze

apikeys-tool-group-messages = Wiadomości

apikeys-tool-group-notes = Notatki

apikeys-tool-group-notifications = Powiadomienia

apikeys-tool-group-outbox = Skrzynka nadawcza

apikeys-tool-group-sent = Wysłane

apikeys-tool-group-settings = Ustawienia skrzynki pocztowej

apikeys-tool-group-spam = Spam

apikeys-tool-group-tasks = Zadania

apikeys-tool-group-templates = Szablony

apikeys-tool-group-trash = Kosz

apikeys-tool-keys-list-desc = Wypisz etykiety kluczy API i MCP konta, prefiksy publiczne i metadane statusu.

apikeys-tool-keys-list-label = Lista kluczowych metadanych

apikeys-tool-keys-public-list-desc = Lista odcisków palców i metadanych tożsamości kluczy kryptograficznych konta.

apikeys-tool-keys-public-list-label = Lista tożsamości klucza publicznego

apikeys-tool-mail-archive-desc = Przenieś jedną wiadomość do Archiwum.

apikeys-tool-mail-archive-label = Archiwizuj wiadomość

apikeys-tool-mail-delete-desc = Usuń wiadomość według identyfikatora i usuń ją ze wszystkich folderów.

apikeys-tool-mail-delete-label = Trwale usuń e-mail

apikeys-tool-mail-flag-desc = Ustaw flagę na jednej wiadomości.

apikeys-tool-mail-flag-label = Oznacz lub usuń flagę

apikeys-tool-mail-forward-desc = Przekaż tekst wiadomości do sprawdzenia w skrzynce nadawczej. Oryginalne załączniki zostały pominięte.

apikeys-tool-mail-forward-label = Kolejkuj wiadomość dalej

apikeys-tool-mail-mark-read-desc = Ustaw stan przeczytania jednej wiadomości.

apikeys-tool-mail-mark-read-label = Oznacz jako przeczytane lub nieprzeczytane

apikeys-tool-mail-move-desc = Przenieś jedną wiadomość do skrzynki pocztowej według identyfikatora folderu.

apikeys-tool-mail-move-label = Przenieś wiadomość

apikeys-tool-mail-smart-archive-desc = Przenieś jedną wiadomość do sprawdzonego miejsca docelowego Smart Archive.

apikeys-tool-mail-smart-archive-label = Zastosuj inteligentne archiwum

apikeys-tool-mail-smart-archive-preview-desc = Zaproponuj miejsca docelowe na podstawie najnowszej historii zgłoszeń.

apikeys-tool-mail-smart-archive-preview-label = Podgląd inteligentnego archiwum

apikeys-tool-mailbox-settings-list-desc = Przeczytaj obsługiwane preferencje skrzynek pocztowych, ich typy wartości i to, czy można je zmienić.

apikeys-tool-mailbox-settings-list-label = Przeczytaj ustawienia skrzynki pocztowej

apikeys-tool-mailbox-settings-write-desc = Zaktualizuj obsługiwane preferencje, takie jak podgląd wiadomości, styl cytatu lub zachowanie Smart Archive.

apikeys-tool-mailbox-settings-write-label = Zmień ustawienia skrzynki pocztowej

apikeys-tool-notes-list-desc = Przeczytaj uwagi do konta.

apikeys-tool-notes-list-label = Lista notatek

apikeys-tool-notes-write-desc = Utwórz lub zaktualizuj jedną notatkę. Podaj identyfikator notatki, aby ją zaktualizować.

apikeys-tool-notes-write-label = Zapisz notatkę

apikeys-tool-notifications-list-desc = Czytaj powiadomienia z centrum powiadomień konta.

apikeys-tool-notifications-list-label = Lista powiadomień

apikeys-tool-notifications-mark-read-desc = Ustaw stan odczytu jednego powiadomienia.

apikeys-tool-notifications-mark-read-label = Oznacz powiadomienie jako przeczytane

apikeys-tool-outbox-cancel-desc = Anuluj oczekujące przesłanie do skrzynki nadawczej.

apikeys-tool-outbox-cancel-label = Anuluj oczekujące przesłanie

apikeys-tool-outbox-list-desc = Wyświetl listę oczekujących przesyłek w skrzynce nadawczej, w tym wstrzymanych wiadomości.

apikeys-tool-outbox-list-label = Lista oczekujących zgłoszeń

apikeys-tool-outbox-release-desc = Zwolnij przedmiot przeznaczony do sprawdzenia i spróbuj go dostarczyć.

apikeys-tool-outbox-release-label = Zwolnij wstrzymaną pocztę

apikeys-tool-sensitive = Wrażliwy

apikeys-tool-sent-list-desc = Wyświetl listę wiadomości w folderze Wysłane.

apikeys-tool-sent-list-label = Lista wysłanych wiadomości

apikeys-tool-spam-list-desc = Wyświetl listę wiadomości w folderze Śmieci.

apikeys-tool-spam-list-label = Lista spamu

apikeys-tool-spam-mark-desc = Oznacz jedną wiadomość jako spam i przenieś ją do Śmieci.

apikeys-tool-spam-mark-label = Oznacz jako spam

apikeys-tool-spam-not-spam-desc = Usuń oznaczenie spamu, oznacz jedną wiadomość jako niespamową i przenieś ją do skrzynki odbiorczej.

apikeys-tool-spam-not-spam-label = Oznacz jako nie spam

apikeys-tool-templates-delete-desc = Usuń szablon odpowiedzi osobistej według identyfikatora.

apikeys-tool-templates-delete-label = Usuń szablon osobisty

apikeys-tool-templates-list-desc = Przeczytaj szablony odpowiedzi dostępne dla tego konta.

apikeys-tool-templates-list-label = Szablony list

apikeys-tool-templates-personal-list-desc = Przeczytaj swoje osobiste szablony odpowiedzi.

apikeys-tool-templates-personal-list-label = Przeczytaj szablony osobiste

apikeys-tool-templates-replace-personal-desc = Zapisz całą osobistą kolekcję szablonów. Pusta kolekcja czyści to.

apikeys-tool-templates-replace-personal-label = Zastąp szablony osobiste

apikeys-tool-templates-write-desc = Zapisz tytuł i treść jednego szablonu odpowiedzi osobistej.

apikeys-tool-templates-write-label = Utwórz lub edytuj szablon osobisty

apikeys-tool-trash-empty-desc = Trwale usuwaj do 100 sprawdzonych wiadomości w Koszu na każde połączenie.

apikeys-tool-trash-empty-label = Opróżnij kosz

apikeys-tool-trash-list-desc = Lista wiadomości w folderze Kosz.

apikeys-tool-trash-list-label = Wyświetl listę wiadomości znajdujących się w koszu

apikeys-tool-trash-move-desc = Przenieś jedną wiadomość do Kosza.

apikeys-tool-trash-move-label = Przenieś do Kosza

apikeys-tool-trash-restore-desc = Przenieś jedną wiadomość umieszczoną w koszu do skrzynki odbiorczej.

apikeys-tool-trash-restore-label = Przywróć z Kosza

apikeys-tool-warning-archive = Przenosi wiadomość poza jej bieżące foldery. Potwierdź miejsce docelowe.

apikeys-tool-warning-calendar = Zmienia szczegóły kalendarza. Najpierw potwierdź wydarzenie i uczestników.

apikeys-tool-warning-delete-folder = Trwale usuwa folder i może usunąć zawarte w nim wiadomości. Potwierdź folder i zdecyduj, czy usunąć jego zawartość.

apikeys-tool-warning-delete-mail = Trwale usuwa wiadomości. Potwierdź dokładne wiadomości, zanim pozwolisz klientowi je usunąć.

apikeys-tool-warning-delete-record = Usuwa zapis konta. Najpierw potwierdź dokładny element.

apikeys-tool-warning-export = Udostępnia dane kontaktowe temu klientowi. Potwierdź, które kontakty chcesz wyeksportować.

apikeys-tool-warning-release = Może wysłać wstrzymaną wiadomość e-mail bez dalszego sprawdzania. Wymaga zgody administratora.

apikeys-tool-warning-settings = Zmienia zachowanie skrzynki pocztowej. Potwierdź preferencję i jej nową wartość.

apikeys-tool-warning-share = Kolejkuje potencjalnie prywatną zawartość. Potwierdź odbiorców i to, co otrzymają.

apikeys-tool-warning-template-edit = Może zastąpić szablon osobisty. Najpierw potwierdź identyfikator szablonu i treść.

apikeys-tool-warning-templates = Zastępuje wszystkie Twoje osobiste szablony. Potwierdź nową kolekcję przed zapisaniem.

apikeys-tools-no-matches = Żadne narzędzia nie pasują do Twojego wyszukiwania.

apikeys-tools-search = Znajdź narzędzie

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = Wysyłanie bez nadzoru zostało zatwierdzone
