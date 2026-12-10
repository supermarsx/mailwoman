# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pl · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Konto pocztowe
linked-accounts-primary = Konto logowania
linked-accounts-unavailable = Niedostępne
linked-accounts-title = Połączone skrzynki
linked-accounts-description = Uzyskaj dostęp do innej skrzynki, zachowując główne logowanie. Każda skrzynka ma własne preferencje, tożsamości, podpisy, foldery i wersje robocze.
linked-accounts-add = Połącz skrzynkę
linked-accounts-address = Nazwa użytkownika lub adres e-mail
linked-accounts-password = Hasło
linked-accounts-name = Nazwa wyświetlana (opcjonalnie)
linked-accounts-verify-help = Zweryfikuj dane logowania do skrzynki. Jeśli to konto wymaga drugiego składnika, ukończ go w następnym kroku. Twoje główne logowanie pozostaje bez zmian.
linked-accounts-fields-required = Podaj nazwę użytkownika i hasło. Opcjonalna nazwa wyświetlana może mieć mniej niż 129 znaków.
linked-accounts-submit = Zweryfikuj i połącz
linked-accounts-cancel = Anuluj
linked-accounts-disabled = Łączenie skrzynek jest wyłączone przez zasady Twojego konta.
linked-accounts-limit = Osiągnięto maksymalną liczbę połączonych skrzynek dozwoloną przez zasady.
linked-accounts-reauth = Dostęp do tej skrzynki wygasł. Odnów dostęp, aby dalej z niej korzystać.
linked-accounts-unlink = Odłącz skrzynkę
linked-accounts-unlink-confirm = Potwierdź odłączenie
linked-accounts-open = Otwórz skrzynkę
linked-accounts-unlink-help = To usuwa dostęp przez Twoje konto główne. Nie usuwa skrzynki ani jej wiadomości.
linked-accounts-switch-failed = Nie udało się otworzyć skrzynki. Poprzednia skrzynka nie została po cichu podstawiona.
linked-accounts-changed = Twoje logowanie uległo zmianie. Otwórz połączone skrzynki ponownie, zanim przejdziesz dalej.
linked-accounts-factor-title = Zweryfikuj tę skrzynkę
linked-accounts-factor-help = Ukończ drugi składnik połączonej skrzynki. To nie zmienia Twojego głównego logowania.
linked-accounts-error = Nie udało się zrealizować żądania dotyczącego skrzynki. Spróbuj ponownie po sprawdzeniu konta i połączenia.
linked-accounts-failed-reason = Żądanie dotyczące skrzynki nie zostało zrealizowane. { $reason }
linked-accounts-switch-failed-reason = Nie udało się otworzyć skrzynki. { $reason }
linked-accounts-unlink-failed = Nie udało się odłączyć skrzynki. { $reason }
linked-accounts-renew-gone = Ta skrzynka nie jest już połączona.
linked-accounts-enrollment-required = Skonfiguruj wymagany drugi składnik, logując się osobno do tej skrzynki, a następnie spróbuj ją połączyć ponownie.
linked-accounts-password-change-required = Zmień hasło tej skrzynki przez jej własne logowanie, a następnie spróbuj ją połączyć ponownie.
linked-accounts-challenge-expired = Weryfikacja wygasła. Rozpocznij łączenie skrzynki od nowa.
linked-accounts-use = Używaj połączonych skrzynek
linked-accounts-use-help = Zezwól na dostęp do połączonych skrzynek, gdy pozwala na to administrator. Wyłączenie tej opcji nie usuwa połączeń ani ich skrzynek.
linked-accounts-primary-preference = Przełącz się na konto główne, aby zmienić tę preferencję.
linked-accounts-backend-unsupported = Połączone skrzynki obsługują obecnie zweryfikowane natywne konta IMAP, POP3 i EWS. Konta proxy i SSO nie są obsługiwane.
linked-accounts-verification-required = Ukończ weryfikację logowania, a następnie spróbuj ponownie.
linked-accounts-retry = Spróbuj ponownie
linked-accounts-first = Główna
linked-accounts-first-help = Otwierana jako pierwsza po zalogowaniu
linked-accounts-set-first = Ustaw { $address } jako główną
linked-accounts-set-first-short = Ustaw jako główną
linked-accounts-unread = { $count ->
    [one] { $count } nieprzeczytana wiadomość
    [few] { $count } nieprzeczytane wiadomości
    [many] { $count } nieprzeczytanych wiadomości
   *[other] { $count } nieprzeczytanej wiadomości
}
linked-accounts-first-fallback = Twoja główna skrzynka nie jest już dostępna, więc otwarto konto logowania.
linked-accounts-restore-fallback = Skrzynka otwarta przed przeładowaniem strony nie jest już połączona lub jest wyłączona, więc otwarto konto logowania.
linked-accounts-moved = Skrzynkę { $name } przeniesiono na pozycję { $position } z { $total }.
linked-accounts-drag = Przeciągnij, aby zmienić kolejność
linked-accounts-reorder-help = Przeciągnij skrzynkę za uchwyt, aby zmienić kolejność. Kolejność jest taka sama na każdym urządzeniu.
linked-accounts-move-handle = Zmień kolejność: { $name }
linked-accounts-reorder-keys = Naciśnij Alt i strzałkę w górę lub w dół, aby przenieść tę skrzynkę.
linked-accounts-rename = Zmień nazwę: { $address }
linked-accounts-rename-short = Zmień nazwę…
linked-accounts-nickname = Pseudonim (widzisz go tylko Ty)
linked-accounts-nickname-for = Pseudonim dla { $address }
linked-accounts-nickname-invalid = Użyj do { $max } znaków, bez znaków sterujących i kierunku tekstu.
linked-accounts-nickname-failed = Nie udało się zapisać pseudonimu. Spróbuj ponownie.
linked-accounts-primary-mailbox = Skrzynka główna
linked-accounts-primary-mailbox-for = { $address } jest Twoją skrzynką główną
linked-accounts-expired = Dostęp wygasł
linked-accounts-renew = Odnów dostęp
linked-accounts-renew-tooltip = Dostęp wygasł — odnów
linked-accounts-renew-for = Dostęp do { $address } wygasł. Odnów dostęp
linked-accounts-renew-title = Odnów dostęp do: { $name }
linked-accounts-renew-help = Zaloguj się do tej skrzynki ponownie. Połączenie pozostaje bez zmian: ten sam pseudonim, kolejność i wybór skrzynki głównej.
linked-accounts-renew-submit = Odnów dostęp
linked-accounts-renew-done = Odnowiono dostęp do: { $name }.
linked-accounts-renew-mismatch = To logowanie dotyczy innej skrzynki. Zaloguj się jako skrzynka, dla której utworzono to połączenie.
linked-accounts-renew-password-rejected = Hasło nie zostało zaakceptowane. Sprawdź je i spróbuj ponownie.
linked-accounts-renew-password-only = Wpisz hasło dla { $address }. Połączenie pozostaje bez zmian: ten sam pseudonim, kolejność i wybór skrzynki głównej.
linked-accounts-renew-other-name = Zaloguj się inną nazwą
linked-accounts-renew-unreachable = Nie udało się połączyć z serwerem skrzynki, więc hasło nie zostało sprawdzone. Spróbuj ponownie później.
linked-accounts-renew-limit = Zbyt wiele prób odnowienia tej skrzynki. Poczekaj kilka minut i spróbuj ponownie.
linked-accounts-renew-credential-rejected = Serwer skrzynki nie akceptuje już zapisanego hasła. Mogło zostać zmienione.
linked-accounts-renew-factor = Ta skrzynka korzysta z weryfikacji dwuetapowej, więc jej dostęp nie może odnawiać się samodzielnie. Odnów go tutaj, gdy wygaśnie.
linked-accounts-renew-zero-access = Tryb zerowego dostępu jest włączony, więc serwer nie przechowuje hasła tej skrzynki. Odnów dostęp tutaj, gdy wygaśnie.
linked-accounts-renew-policy = Administrator nie zezwala na zapisane hasła skrzynek, więc odnów dostęp tutaj, gdy wygaśnie.
linked-accounts-renew-unsupported = Ten rodzaj skrzynki nie może odnawiać dostępu samodzielnie. Odnów go tutaj, gdy wygaśnie.
linked-accounts-store-help = Hasło skrzynki jest przechowywane na tym serwerze w postaci zaszyfrowanej, więc dostęp odnawia się samodzielnie i przetrwa restarty. Nigdy nie jest ponownie pokazywane ani wysyłane do przeglądarki. Skrzynki z weryfikacją dwuetapową odnawia się przez ponowne zalogowanie, gdy dostęp wygaśnie.
linked-accounts-store-zero-access = Tryb zerowego dostępu jest włączony, więc ten serwer nie będzie przechowywać hasła skrzynki. Odnów dostęp, gdy wygaśnie.
linked-accounts-store-policy = Administrator nie zezwala na zapisane hasła skrzynek. Odnów dostęp, gdy wygaśnie.
linked-accounts-open-for = Otwórz { $address }
linked-accounts-unlink-for = Odłącz { $address }
linked-accounts-unlink-title = Odłączyć { $address }?
linked-accounts-renew-revoked = Sesje tej skrzynki zostały wylogowane, więc jej dostęp nie odnawia się już samodzielnie, dopóki nie zalogujesz się tutaj ponownie.
linked-accounts-empty = Brak połączonych skrzynek. Połącz jedną, aby otwierać ją z selektora skrzynek bez wylogowywania.
linked-accounts-avatar-change = Zmień awatar
linked-accounts-avatar-change-for = Zmień awatar dla: { $name }
linked-accounts-avatar-title = Awatar
linked-accounts-avatar-kind = Typ awatara
linked-accounts-avatar-letter = Litera
linked-accounts-avatar-icon = Ikona
linked-accounts-avatar-letter-label = Litera
linked-accounts-avatar-letter-help = Jeden lub { $max } znaków. Pozostaw puste, aby pokazać inicjały.
linked-accounts-avatar-letter-invalid = Użyj do { $max } znaków, bez spacji i ukrytych znaków.
linked-accounts-avatar-icon-choose = Ikona
linked-accounts-avatar-background = Tło
linked-accounts-avatar-background-lower = tło
linked-accounts-avatar-letter-colour = Kolor litery
linked-accounts-avatar-icon-colour = Kolor ikony
linked-accounts-avatar-default = Domyślny
linked-accounts-avatar-auto = Automatyczny
linked-accounts-avatar-auto-note = Kolor automatyczny: { $ratio }:1 względem tła, co spełnia WCAG AA.
linked-accounts-avatar-contrast-ok = Kontrast { $ratio }:1 względem tła, co spełnia WCAG AA.
linked-accounts-avatar-contrast-low = Niski kontrast: { $ratio }:1 względem tła. WCAG AA wymaga 4,5:1.
linked-accounts-avatar-use-auto = Użyj automatycznego
linked-accounts-avatar-reset = Resetuj
linked-accounts-avatar-save = Zapisz
linked-accounts-avatar-failed = Nie udało się zapisać awatara. Spróbuj ponownie.
linked-accounts-avatar-icon-briefcase = Aktówka
linked-accounts-avatar-icon-office = Budynek biurowy
linked-accounts-avatar-icon-laptop = Laptop
linked-accounts-avatar-icon-team = Zespół
linked-accounts-avatar-icon-store = Sklep
linked-accounts-avatar-icon-chart = Wykres
linked-accounts-avatar-icon-house = Dom
linked-accounts-avatar-icon-heart-home = Dom z sercem
linked-accounts-avatar-icon-family = Rodzina
linked-accounts-avatar-icon-person = Osoba
linked-accounts-avatar-icon-smile = Uśmiech
linked-accounts-avatar-icon-star = Gwiazdka
linked-accounts-avatar-icon-lock = Kłódka
linked-accounts-avatar-icon-shield = Tarcza
linked-accounts-avatar-icon-eye-off = Ukryte oko
linked-accounts-avatar-icon-key = Klucz
linked-accounts-avatar-icon-gear = Koło zębate
linked-accounts-avatar-icon-crown = Korona
linked-accounts-avatar-icon-wrench = Klucz maszynowy
linked-accounts-avatar-icon-bolt = Błyskawica
linked-accounts-avatar-icon-inbox = Skrzynka odbiorcza
linked-accounts-avatar-icon-receipt = Paragon
linked-accounts-avatar-icon-bell = Dzwonek
linked-accounts-avatar-icon-cart = Koszyk
linked-accounts-avatar-icon-plane = Samolot
linked-accounts-avatar-icon-school = Szkoła
linked-accounts-go-to = Przejdź do konta: { $address }
linked-accounts-go-to-short = Przejdź do konta

linked-settings-inheritance-title = Dziedzicz preferencje konta głównego
linked-settings-inheritance-help = Wybrane grupy używają wartości konta głównego bez lokalnego nadpisania. Lokalne wybory i zasady administratora mają pierwszeństwo. Motywy, podpisy, dane logowania i identyfikatory folderów nie są dziedziczone.
linked-settings-inherited = Odziedziczone z konta głównego
linked-settings-primary-title = Zarządzane przez konto logowania
linked-settings-primary-help = Ta sekcja zarządza kontem logowania. Przełącz się na konto główne, aby ją skonfigurować. Preferencje skrzynek pozostają oddzielne.
linked-settings-primary-open = Otwórz ustawienia konta głównego

linked-login-title = Logowanie bezpośrednie
linked-login-inherit = Użyj ustawienia administratora
linked-login-allow = Zezwalaj na logowanie bezpośrednie
linked-login-block = Tylko dostęp przez powiązanie
linked-login-enforced = Kontrolowane przez administratora

linked-accounts-preload = Wczytuj połączone skrzynki z wyprzedzeniem
linked-accounts-preload-help = Przechowuje foldery i najnowsze wiadomości połączonych skrzynek w pamięci sesji, aby szybciej je przełączać. Pamięć podręczna poczty również musi być włączona.

provider-oauth-title = Połączenie z dostawcą
provider-oauth-help = Połącz tę skrzynkę z Microsoft Graph lub Gmail API przez własną rejestrację aplikacji. Administrator musi najpierw włączyć most. Autoryzuj ten sam adres e-mail co skrzynka.
provider-oauth-provider = Dostawca
provider-oauth-client-id = Identyfikator klienta aplikacji
provider-oauth-tenant = Dzierżawa Microsoft (opcjonalna)
provider-oauth-connect = Połącz bezpiecznie
provider-oauth-device = Użyj kodu urządzenia
provider-oauth-device-help = Otwórz stronę dostawcy i wpisz ten kod. Ta strona automatycznie sprawdza zatwierdzenie.
provider-oauth-connected = Dostawca połączony. Odśwież, aby użyć nowego połączenia.
provider-oauth-failed = Nie udało się połączyć. Sprawdź rejestrację aplikacji, uprawnienia mostu i tożsamość skrzynki, a następnie spróbuj ponownie.
provider-oauth-migration = Ta skrzynka zawiera już pocztę z innego backendu. Przed zmianą dostawcy wymagana jest migracja. Poczta i połączenie zostały zachowane.

linked-accounts-connection-indicator = Pokazuj ikony połączenia skrzynek
linked-accounts-connection-indicator-help = Pokazuj małą ikonę stanu obok nazw skrzynek. Stan połączenia jest zawsze dostępny w ustawieniach połączonych skrzynek. Administratorzy mogą ustawić lub zablokować tę preferencję.
linked-accounts-connection-unknown = Jeszcze nie sprawdzono

linked-accounts-preferences-title = Preferencje skrzynek pocztowych

linked-accounts-selector-visible = pokazy { $address } w rachunku selektor

linked-accounts-show-selector = Wyświetlanie w koncie Selektor

linked-accounts-hide-selector = Ukrycie się od konta selektora

linked-accounts-hover-folder-counts = Wyświetlanie folderów liczy na mailbox hover

linked-accounts-hover-folder-counts-help = Przerwanie przez skrzynkę pocztową w pikselu konta, aby zobaczyć nieprzeczytane i całkowite liczby dla skrzynki pocztowej, spam i folderów powiadomienia.

linked-accounts-folder-inbox = Skrzynka odbiorcza

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } Nie czyta { $total } całkowity
linked-accounts-backend-unavailable = Serwer poczty nie mógł dokończyć logowania. Poproś administratora o sprawdzenie ustawień połączenia skrzynki.
