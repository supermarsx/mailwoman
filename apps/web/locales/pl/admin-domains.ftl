# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pl · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Skonfiguruj sposób łączenia się i logowania użytkowników dla każdej domeny poczty.
domain-editor-create = Utwórz i skonfiguruj
domain-editor-host = Host
domain-editor-port = Port
domain-editor-tls = Zabezpieczenie połączenia
domain-editor-implicit = TLS od początku połączenia
domain-editor-no-tls = Bez szyfrowania
domain-editor-plaintext-warning = To połączenie wysyła dane uwierzytelniające i pocztę bez szyfrowania transportu.
domain-editor-auth = Uwierzytelnianie
domain-editor-password = Hasło (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — jeszcze nieobsługiwany
domain-editor-private = Zezwól na adresy sieci prywatnej dla { $protocol }
domain-editor-enabled = Włączona
domain-editor-disabled = Wyłączona
domain-editor-preferred = Preferowana
domain-editor-mode = Tryb serwera: { $mode } (ustawiany dla całego serwera)
domain-editor-reload = Wczytaj wersję z serwera
domain-editor-enable = Włącz domenę
domain-editor-disable = Wyłącz domenę
domain-editor-clear-preferred = Usuń domenę preferowaną
domain-editor-set-preferred = Ustaw domenę preferowaną
domain-editor-configure = Skonfiguruj { $name }
domain-editor-upstream = Ustawienia połączenia
domain-editor-jmap = Adres URL sesji JMAP
domain-editor-mail-protocol = Protokół poczty przychodzącej
domain-editor-default = Użyj ustawienia domyślnego serwera
domain-editor-caldav-url = Adres URL CalDAV
domain-editor-carddav-url = Adres URL CardDAV
domain-editor-use-protocol = Skonfiguruj { $protocol }
domain-editor-detect = Wykryj ustawienia połączenia
domain-editor-proposal = Wykryte ustawienia ze źródła { $source }. Przejrzyj przed zastosowaniem.
domain-editor-oauth-warning = Ten dostawca wymaga OAuth, którego ta konfiguracja połączenia nie obsługuje. Tej propozycji nie można zastosować.
domain-editor-apply-proposal = Użyj propozycji w edytorze
domain-editor-discovery = Zasady wykrywania
domain-editor-discovery-off = Wyłączone
domain-editor-discovery-request = Wykrywaj na żądanie administratora
domain-editor-signin = Zasady logowania
domain-editor-policy-help = Wpisz jeden wzorzec adresu w wierszu. Reguły listy blokowanych mają pierwszeństwo.
domain-editor-allowlist = Lista dozwolonych
domain-editor-blocklist = Lista blokowanych
domain-editor-preview = Przejrzyj zmiany
domain-editor-preview-error = Serwer nie udostępnił podglądu zmian. Nic nie zapisano.
domain-editor-saved = Domena zaktualizowana.
domain-editor-aliases = Aliasy domeny
domain-editor-aliases-help = Aliasy współdzielą konfigurację tej domeny. Nazwy użytkowników są wysyłane do serwera nadrzędnego tak, jak zostały wpisane.
domain-editor-hosts = Mapowania hostów logowania
domain-editor-hosts-help = Same nazwy użytkowników na tych hostach logowania są rozszerzane do tej domeny poczty.
domain-editor-add-aliases = Nowy alias domeny
domain-editor-add-hosts = Nowy host logowania
domain-editor-remove-mapping = Usuń { $value }
domain-editor-remove = Usuń
domain-editor-add = Dodaj
domain-editor-review = Zastosować zmiany domeny?
domain-editor-review-help = Poniższe ustawienia zostaną zmienione dla { $name }. Istniejące ustawienia serwera obowiązują do czasu zastosowania zmian.
domain-editor-apply = Zastosuj zmiany
domain-editor-change-upstream = Ustawienia połączenia
domain-editor-change-settings = Zasady wykrywania
domain-editor-change-allowlist = Lista dozwolonych logowania
domain-editor-change-blocklist = Lista blokowanych logowania
domain-editor-confirm-delete = Usunąć { $name }?
domain-editor-confirm-disable = Wyłączyć { $name }?
domain-editor-confirm-switch = Odrzucić niezapisane zmiany i otworzyć inną domenę?
domain-editor-confirm-reload = Odrzucić niezapisane zmiany i wczytać ponownie?
domain-editor-continue = Kontynuuj
domain-editor-delete-help = Usunięcie kasuje konfigurację i mapowania tej domeny. Domeny w użyciu lub oznaczone jako preferowane są chronione, chyba że jawnie wymusisz usunięcie.
domain-editor-force = Wymuś usunięcie, nawet jeśli ta domena jest preferowana lub ma zalogowane konta
domain-editor-stale = Ta domena zmieniła się na serwerze. Twoja wersja robocza została zachowana. Wczytaj wersję z serwera, zanim spróbujesz ponownie.
domain-editor-none = Brak
domain-editor-private-summary = dozwolone adresy prywatne
domain-editor-before = Przed
domain-editor-after = Po
domain-editor-diagnostics = Sprawdzanie połączenia i DNS
domain-editor-probe-help = Testy używają zapisanych ustawień połączenia. Nie są wysyłane dane logowania ani poczta. Dozwolone jest najwyżej sześć sprawdzeń na minutę.
domain-editor-save-before-probe = Zastosuj lub odrzuć wersję roboczą przed testowaniem zapisanych ustawień.
domain-editor-test-connection = Przetestuj zapisane połączenia
domain-editor-test-dns = Sprawdź DNS
domain-editor-probe-ran = Ostatnie sprawdzenie połączenia: { $time }
domain-editor-no-endpoints = Nie skonfigurowano punktów końcowych specyficznych dla domeny. To sprawdzenie nie testuje ustawienia domyślnego serwera.
domain-editor-reachable = Sprawdzenie połączenia zakończone powodzeniem
domain-editor-unreachable = Sprawdzenie połączenia nie powiodło się
domain-editor-tls-unavailable = Szczegóły TLS drugiej strony niedostępne
domain-editor-cert-expiry = Certyfikat wygasa { $date } (pozostało dni: { $days }).
domain-editor-capabilities = Zgłaszane możliwości
domain-editor-dns-absent = Nie znaleziono pasujących rekordów DNS.
domain-editor-srv-order = priorytet { $priority }, waga { $weight }
domain-editor-blocked-title = Konta zablokowane przez brakujące ustawienia połączenia
domain-editor-blocked-count = Konta wymagające konfiguracji domeny, zanim będą mogły się zalogować: { $count }.
domain-editor-blocked-domain-count = Dotkniętych kont: { $count }
domain-editor-import-host = Wcześniej używany serwer: { $host }
domain-editor-upstream-choices = Wcześniej skonfigurowane źródła JMAP
domain-editor-choose-upstream = Wybierz źródło do przeglądu
domain-editor-back-list = Wróć do domen
domain-editor-pages = Strony konfiguracji domeny
domain-page-overview = Przegląd
domain-page-connections = Połączenia i wykrywanie
domain-page-policy = Zasady logowania
domain-page-aliases = Aliasy domeny
domain-page-hosts = Nazwy hostów logowania
domain-page-diagnostics = Diagnostyka
domain-editor-overview-help = Otwórz stronę konfiguracji, aby zmienić połączenia, uwierzytelnianie, reguły dostępu lub mapowania domen. Każde połączenie ma własny, osobny edytor.
domain-list-edit = Edytuj
domain-list-clone = Sklonuj
domain-clone-help = Skopiuj połączenia, ustawienia wykrywania i reguły logowania do nowej, wyłączonej domeny. Aliasy domeny, nazwy hostów logowania i przypisanie domeny preferowanej pozostają przy oryginale. Przejrzyj nową domenę przed jej włączeniem.
domain-list-quick-add = Szybkie dodawanie
domain-list-guided-add = Dodawanie z przewodnikiem
domain-list-search = Znajdź domenę
domain-list-no-match = Żadna domena nie pasuje do tego wyszukiwania.
domain-list-status = Stan
domain-list-connections = Połączenia
domain-list-actions = Akcje
domain-list-connections-enabled = Włączone połączenia ({ $active } z { $total })
domain-list-actions-for = Działania dla { $name }
domain-policy-how-title = Jak te reguły decydują o dostępie
domain-policy-how = Te reguły kontrolują logowanie do skrzynek w tej domenie. Najpierw usługa poczty musi zaakceptować dane uwierzytelniające. Wyłączona domena odrzuca logowanie; w przeciwnym razie wygrywa każda pasująca reguła listy blokowanych, nawet jeśli pasuje też reguła listy dozwolonych.
domain-policy-pattern-title = Wzorce adresów i przykłady
domain-policy-patterns = Wpisz jeden adres e-mail lub wzorzec w wierszu. Dopasowanie nie rozróżnia wielkości liter. Użyj *, aby oznaczyć dowolny ciąg znaków: alice@example.com pasuje do jednego adresu, *@example.com pasuje do całej domeny, a sales*@example.com pasuje do adresów zaczynających się od sales. To proste wzorce z symbolem wieloznacznym, a nie wyrażenia regularne; ? nie ma specjalnego znaczenia.
domain-policy-empty-title = Co oznaczają puste listy
domain-policy-empty = Pusta lista dozwolonych nie dodaje ograniczenia adresów. Gdy zawiera regułę, adres musi pasować do co najmniej jednej reguły listy dozwolonych. Pusta lista blokowanych nie blokuje dodatkowych adresów. Te listy nigdy nie omijają wyłączonych kont ani innych zabezpieczeń logowania.
domain-policy-alias-title = Aliasy i same nazwy użytkowników
domain-policy-alias = Adresy aliasów są dopasowywane według domeny nadrzędnej: alice@alias.example jest sprawdzany jako alice@parent.example. Same nazwy użytkowników są rozszerzane przy użyciu skonfigurowanego mapowania hosta logowania lub domeny preferowanej. Te kontrole zasad nie zmieniają formatu nazwy uwierzytelniania skonfigurowanego dla backendu poczty.
domain-policy-limits-title = Zakres, zapisywanie i rozwiązywanie problemów
domain-policy-limits = To reguły adresów, a nie listy dozwolonych adresów IP lub nazw hostów, i nie przyznają dostępu administratora. Aby je zapisać, przejrzyj i zastosuj zmiany. Odmowa może nadal wyglądać jak nieprawidłowe dane uwierzytelniające, gdy szczegółowe komunikaty o odmowie są wyłączone. Użyj dzienników logowania, aby odróżnić odrzucenie przez zasady od awarii dostawcy, sieci lub uwierzytelniania. Zasady dotyczące krajów, ograniczenia źródłowych adresów IP, spowalnianie ponowień i dodatkowe uwierzytelnianie pozostają osobnymi mechanizmami kontroli.
domain-alias-new = Dodaj alias
domain-alias-edit = Edytuj alias
domain-alias-clone = Sklonuj alias
domain-alias-name = Domena aliasu
domain-alias-editor-help = Aliasy dziedziczą konfigurację domeny nadrzędnej. Wpisz pełną nazwę domeny aliasu. Edycja zmienia nazwę aliasu atomowo; klonowanie tworzy kolejny alias tej samej domeny nadrzędnej.
domain-alias-forbidden = Nie masz uprawnień do zmiany aliasów domen.

domain-overview-accounts = Połączone konta

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Otwórz ustawienia załączników

domain-attachments-scope = Testuje zapisane reguły przyłączania serwera i domeny dla { $domain }. Indywidualne zastąpienia skrzynek pocztowych nie są dostępne w tym podglądzie.

domain-login-test-address = Adres skrzynki pocztowej

domain-login-test-address-invalid = Wprowadź pełny adres skrzynki pocztowej w tej domenie lub jeden ze skonfigurowanych aliasów.

domain-login-test-checking = Testuję logowanie…

domain-login-test-egress = Połączenia wychodzące

domain-login-test-ews-grants = Sprawdź, czy Bridge-ews jest zatwierdzony, włączony i ma przyznany dostęp zarówno do sieci, jak i do zaplecza konta.

domain-login-test-ews-missing = Most EWS nie jest zarejestrowany. Administrator musi zarejestrować Bridge-ew, zatwierdzić go i przyznać dostęp do sieci i konta, zanim go włączy.

domain-login-test-ews-policy = Zapoznaj się z polityką EWS

domain-login-test-ews-register = Zarejestruj most EWS

domain-login-test-ews-review = Sprawdź most EWS, uprawnienia do funkcji skrzynki pocztowej i dostęp wychodzący do Exchange. Zapytaj administratora, jeśli nie masz dostępu.

domain-login-test-failed = Serwer { $protocol } nie zakończył sprawdzania uwierzytelnienia.

domain-login-test-features = Uprawnienia funkcji

domain-login-test-help = Sprawdź hasło, korzystając z zapisanego źródła dla tej domeny. Testuje zaszyfrowane uwierzytelnianie IMAP, POP3, JMAP lub EWS. Czek nie tworzy konta ani sesji Mailwoman i nie zapisuje hasła.

domain-login-test-password = Hasło nadrzędne

domain-login-test-policy = Bieżąca polityka odrzuciła uwierzytelnienie { $protocol }.

domain-login-test-rejected = Serwer { $protocol } odrzucił poświadczenia.

domain-login-test-run = Testowe logowanie

domain-login-test-success = Serwer { $protocol } zaakceptował poświadczenia w { $ms } ms.

domain-login-test-timeout = Serwer { $protocol } nie odpowiedział na czas.

domain-login-test-title = Przetestuj logowanie do konta

domain-login-test-tls = { $protocol } nie mógł ustanowić zaufanego połączenia TLS.

domain-login-test-unavailable = Zapisz i włącz obsługiwany backend poczty dla tej domeny przed przetestowaniem jej logowania.

domain-login-test-unsupported = Ta konfiguracja { $protocol } nie obsługuje sprawdzania chronionego hasła.
