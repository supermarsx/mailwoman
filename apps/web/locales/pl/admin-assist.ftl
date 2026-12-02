# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pl · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = Asystent AI
assist-admin-intro = Asystent AI wysyła treść poczty do skonfigurowanego tutaj punktu końcowego AI, gdy użytkownik korzysta z jednego z jego narzędzi: wersję roboczą przy narzędziach do pisania, temat i podgląd otwartej wiadomości w czacie, a przy wyszukiwaniu semantycznym tekst wyszukiwania oraz temat i treść niektórych wyników. Dopóki automatyczne tagowanie jest przyznane, temat i podgląd każdej wiadomości otwieranej przez użytkownika są wysyłane przy każdym otwarciu, bez prośby użytkownika. Nie może wysyłać, usuwać ani przyjmować poczty. Treści szyfrowane end-to-end i załączniki są wstrzymywane, chyba że zezwolisz na nie poniżej.
assist-admin-load-unreadable = Nie można odczytać zapisanej konfiguracji asystenta AI: jej klucza API nie da się odszyfrować kluczem tego serwera (MW_SERVER_KEY). Została zapisana z innym kluczem lub została zmieniona. Asystent AI jest wyłączony. Wypełnij formularz, łącznie z kluczem API, i zapisz, aby ją zastąpić.
assist-admin-load-error = Nie udało się wczytać konfiguracji asystenta AI. Zapisywanie jest wyłączone, aby nie nadpisać zapisanej konfiguracji.
assist-admin-status-running = Asystent AI działa. Żądania trafiają do { $host }.
assist-admin-status-running-pending = Asystent AI działa z konfiguracją, z którą uruchomiono serwer. Zapisane zmiany zaczną obowiązywać po ponownym uruchomieniu serwera.
assist-admin-status-off = Asystent AI jest wyłączony. Każde żądanie do asystenta AI jest odrzucane.
assist-admin-status-pending = Asystent AI nie działa. Zapisana konfiguracja zacznie obowiązywać po ponownym uruchomieniu serwera.
assist-admin-status-local-program-not-allowed = Asystent AI nie działa. Skonfigurowany program { $program } nie jest wymieniony w MW_ASSIST_LOCAL_PROGRAMS na serwerze, więc serwer go nie uruchomił.
assist-admin-status-no-endpoint = Asystent AI jest włączony, ale nie działa, ponieważ nie skonfigurowano użytecznego punktu końcowego.
assist-admin-stop = Zatrzymaj asystenta AI teraz
assist-admin-stop-note = Zatrzymanie działa natychmiast dla wszystkich użytkowników i jest zachowywane po ponownym uruchomieniu.
assist-admin-resume = Włącz asystenta AI
assist-admin-resume-note = Jeśli serwer uruchomiono z wyłączonym asystentem AI, włączenie zacznie obowiązywać po ponownym uruchomieniu serwera.
assist-admin-kill-error = Nie udało się zmienić stanu włączenia asystenta AI.
assist-admin-endpoint = Punkt końcowy
assist-admin-endpoint-note = Z tym punktem końcowym łączy się serwer, nigdy przeglądarki. Zmiany zaczną obowiązywać po ponownym uruchomieniu serwera.
assist-admin-kind = Typ punktu końcowego
assist-admin-kind-none = Brak
assist-admin-kind-open-ai-compatible = Zgodny z OpenAI
assist-admin-kind-anthropic = Anthropic
assist-admin-kind-local-process = Program lokalny
assist-admin-local-program-enable = Aby asystent AI uruchamiał program na tym serwerze, ustaw MW_ASSIST_LOCAL_PROGRAMS na bezwzględną ścieżkę programu w środowisku, w którym uruchamiany jest serwer (kilka ścieżek rozdziel przecinkami), a następnie uruchom serwer ponownie.
assist-admin-local-program-note = Serwer uruchamia ten program przy każdym żądaniu do asystenta AI i przekazuje mu żądanie na standardowe wejście, łącznie z tekstem wiadomości zaznaczonym przez użytkownika. Odpowiedź odczytuje ze standardowego wyjścia programu. Można wybrać tylko programy wymienione w MW_ASSIST_LOCAL_PROGRAMS na serwerze.
assist-admin-local-program = Program
assist-admin-local-program-unlisted = { $program } (niewymieniony)
assist-admin-local-program-unlisted-note = Ten program nie jest wymieniony w MW_ASSIST_LOCAL_PROGRAMS, więc serwer go nie uruchamia i nie zaakceptuje go przy zapisie. Wybierz wymieniony program lub inny typ punktu końcowego.
assist-admin-local-program-required = Wybierz program do uruchomienia.
assist-admin-local-args = Argumenty, po jednym w wierszu
assist-admin-local-args-note = Każdy wiersz jest przekazywany programowi jako jeden argument. Powłoka nie jest używana.
assist-admin-base-url = Bazowy URL
assist-admin-base-url-required = Wpisz bazowy URL punktu końcowego, zaczynający się od http:// lub https://.
assist-admin-api-key = Klucz API
assist-admin-api-key-stored = Klucz jest zapisany. Serwer nie wyświetli go ponownie.
assist-admin-api-key-replace = Zastąp klucz API
assist-admin-api-key-replace-placeholder = Pozostaw puste, aby zachować zapisany klucz
assist-admin-api-key-remove = Usuń zapisany klucz
assist-admin-api-key-keep = Zachowaj zapisany klucz
assist-admin-api-key-remove-pending = Zapisany klucz zostanie usunięty po zapisaniu.
assist-admin-chat-model = Model czatu
assist-admin-embed-model = Model osadzeń (embedding)
assist-admin-stt-model = Model zamiany mowy na tekst
assist-admin-model = Model
assist-admin-anthropic-version = Wersja API
assist-admin-max-tokens = Maksymalna liczba tokenów odpowiedzi
assist-admin-default-placeholder = Domyślne ustawienie serwera
assist-admin-grants = Funkcje
assist-admin-grants-note = Można używać tylko funkcji zaznaczonych tutaj.
assist-admin-cap-summarize = Podsumowanie
assist-admin-cap-draft = Szkic i przeredagowanie
assist-admin-cap-grammar = Gramatyka
assist-admin-cap-dictation = Dyktowanie
assist-admin-cap-search-semantic = Wyszukiwanie semantyczne
assist-admin-cap-auto-tag = Automatyczne etykiety
assist-admin-cap-recap = Streszczenie
assist-admin-cap-assistant = Czat z asystentem AI
assist-admin-ceilings = Limity danych
assist-admin-ceilings-note = Te limity dotyczą każdego żądania, niezależnie od funkcji.
assist-admin-accounts = Identyfikatory kont, których poczta może być wysyłana, po jednym w wierszu
assist-admin-accounts-note = Jeśli nie wymieniono żadnego konta, żadna treść poczty nie jest wysyłana do punktu końcowego.
assist-admin-folders = Identyfikatory folderów, do których ograniczyć wysyłanie, po jednym w wierszu
assist-admin-folders-note = Jeśli nie wymieniono żadnego folderu, dozwolony jest każdy folder wymienionych kont.
assist-admin-allow-e2ee = Zezwól na wysyłanie treści szyfrowanej end-to-end
assist-admin-allow-attachments = Zezwól na wysyłanie załączników
assist-admin-save = Zapisz konfigurację
assist-admin-saved = Zapisano.
assist-admin-saved-pending = Zapisano. Zmiana zacznie obowiązywać po ponownym uruchomieniu serwera.
assist-admin-save-error = Konfiguracja nie została zapisana.
assist-admin-save-not-allowed = Konfiguracja nie została zapisana, ponieważ serwer nie zezwala na ten program. Można używać tylko programów wymienionych w MW_ASSIST_LOCAL_PROGRAMS.

assist-admin-unavailable = ten serwer nie oferuje ustawień asystenta AI.
assist-admin-off = Wyłączone
assist-admin-kind-help = Dokąd serwer wysyła żądania asystenta AI; Brak wyłącza punkt końcowy, nie zatrzymując asystenta.
assist-admin-kind-help-no-local = Dokąd serwer wysyła żądania asystenta AI. Program lokalny można wybrać, gdy MW_ASSIST_LOCAL_PROGRAMS wymienia jakiś przy uruchamianiu serwera.
assist-admin-base-url-help = Adres API punktu końcowego; wymagany dla punktu końcowego zgodnego z OpenAI, opcjonalny dla Anthropic.
assist-admin-api-key-help = Tylko do zapisu: serwer przechowuje go zapieczętowanego i nigdy więcej nie pokazuje; zmiana typu lub bazowego adresu URL usuwa zapisany klucz.
assist-admin-chat-model-help = Model używany do streszczeń, szkiców i czatu; puste pole oznacza domyślny model serwera.
assist-admin-embed-model-help = Model używany do wyszukiwania semantycznego; puste pole oznacza domyślny model serwera.
assist-admin-stt-model-help = Model używany do dyktowania; puste pole oznacza domyślny model serwera.
assist-admin-model-help = Model Anthropic; puste pole oznacza domyślny model serwera.
assist-admin-anthropic-version-help = Nagłówek anthropic-version wysyłany z każdym żądaniem; puste pole oznacza wartość domyślną serwera.
assist-admin-max-tokens-help = Najdłuższa żądana odpowiedź; puste pole oznacza wartość domyślną serwera.
assist-admin-local-args-label = Argumenty
assist-admin-accounts-label = Identyfikatory kont, których poczta może być wysyłana
assist-admin-accounts-none = Brak konta: treść poczty nie jest wysyłana.
assist-admin-folders-label = Identyfikatory folderów, do których ograniczyć wysyłanie
assist-admin-folders-none = Brak folderu: wszystkie foldery wymienionych kont.
assist-admin-allow-e2ee-help = Wyłączone wstrzymuje treści szyfrowane end-to-end we wszystkich żądaniach.
assist-admin-allow-attachments-help = Wyłączone wstrzymuje załączniki we wszystkich żądaniach.
assist-admin-rate-heading = Limit żądań
assist-admin-rate-group-help = Liczba żądań na minutę, które każde konto może wysłać do punktu końcowego asystenta AI; wyszukiwanie semantyczne może liczyć się jako do 33 żądań. Serwer odczytuje tę wartość przy uruchomieniu; ustawiona zmienna MW_ASSIST_RATE_LIMIT_PER_MIN ma pierwszeństwo.
assist-admin-rate-unavailable = Ten serwer nie oferuje jeszcze limitu żądań w konsoli; ustawia się go przez MW_ASSIST_RATE_LIMIT_PER_MIN przy uruchamianiu serwera.
assist-admin-rate-limit = Żądania na minutę
assist-admin-rate-limit-help = 0 oznacza brak limitu. Najwyżej 10000.
assist-admin-rate-none = 0 (brak limitu)
assist-admin-stop-title = Zatrzymać asystenta AI dla wszystkich?
assist-admin-stop-body = Każde żądanie asystenta AI będzie odrzucane od teraz, dla wszystkich użytkowników, dopóki nie zostanie ponownie włączony. Konfiguracja zostaje zachowana.
assist-admin-stopped-done = Asystent AI został zatrzymany.
assist-admin-resumed-done = Asystent AI został włączony.
assist-profiles-title = Profile dostawców
assist-profiles-intro = Profil to jeden punkt końcowy dostawcy AI, model, klucz API i opcje żądań. Przypisz profil do całego wdrożenia, do domeny lub do jednego użytkownika. Gdy żaden profil nie jest przypisany, używany jest punkt końcowy powyżej. Każde żądanie profilu przechodzi przez kontrole adresów wychodzących: profil nie może połączyć się z adresem prywatnym ani lokalnym, chyba że ten adres zostanie przyznany poniżej.
assist-profiles-loading = Wczytywanie profili…
assist-profiles-empty = Brak profili.
assist-profiles-col-name = Nazwa
assist-profiles-col-provider = Dostawca
assist-profiles-col-endpoint = Punkt końcowy
assist-profiles-col-model = Model
assist-profiles-col-key = Klucz API
assist-profiles-col-egress = Dostęp do adresów
assist-profiles-col-actions = Akcje
assist-profiles-key-stored = Zapisany
assist-profiles-key-none = Brak
assist-profiles-egress-granted = Przyznano adres lokalny
assist-profiles-egress-public = Tylko adresy publiczne
assist-profiles-test = Przetestuj profil
assist-profiles-test-running = Testowanie…
assist-profiles-test-ok-in = Odpowiedziano w { $duration }.
assist-profiles-test-failed-after = Niepowodzenie po { $duration }: { $reason } { $detail }
assist-profiles-edit = Edytuj
assist-profiles-delete = Usuń
assist-profiles-delete-confirm = Usunąć { $name }? Użytkownicy przypisani do tego profilu stracą asystenta AI, dopóki nie zostanie im przypisany inny profil.
assist-profiles-cancel = Anuluj
assist-profiles-add = Dodaj profil
assist-profiles-new-title = Nowy profil
assist-profiles-edit-title = Edytuj: { $name }
assist-profiles-preset = Wzorzec
assist-profiles-verified-mock = Przetestowano względem lokalnej makiety tego formatu żądań, a nie działającej usługi dostawcy.
assist-profiles-unverified = Nie przetestowano. Sprawdź punkt końcowy i nazwę modelu u dostawcy, a następnie użyj Przetestuj profil.
assist-profiles-name = Nazwa
assist-profiles-endpoint = Adres URL punktu końcowego
assist-profiles-needs-grant = Ten punkt końcowy znajduje się na tym komputerze lub w sieci lokalnej. Żądania do { $destination } są odrzucane, dopóki nie zostanie przyznany w sekcji Punkty końcowe lokalne.
assist-profiles-model = Model
assist-profiles-api-key = Klucz API
assist-profiles-key-stored-help = Klucz jest zapisany. Pozostaw pole puste, aby go zachować, lub wpisz nowy klucz, aby go zastąpić. Zapisany klucz nigdy nie jest pokazywany.
assist-profiles-remove-key = Usuń zapisany klucz
assist-profiles-options = Opcje żądań
assist-profiles-options-help = Pozostaw pole puste, aby użyć wartości domyślnej dostawcy. Limit czasu obejmuje całe żądanie, od połączenia do ostatniego słowa odpowiedzi; wartość domyślna to 60000 ms.
assist-profiles-max-tokens = Maksymalna liczba tokenów odpowiedzi
assist-profiles-temperature = Temperatura (od 0 do 2)
assist-profiles-timeout = Limit czasu (ms)
assist-profiles-save = Zapisz profil
assist-profiles-assign-title = Kto używa którego profilu
assist-profiles-assign-help = Wartość dla użytkownika ma pierwszeństwo przed wartością dla jego domeny, a ta przed domyślną wartością wdrożenia, chyba że szersza wartość jest zablokowana. Użytkownik przypisany do nieistniejącego już profilu nie ma asystenta AI; jego żądania nie są wysyłane nigdzie indziej.
assist-profiles-assign-unavailable = Ten serwer nie oferuje jeszcze przypisywania profili.
assist-profiles-default = Domyślny dla wdrożenia
assist-profiles-default-none = Brak (użyj punktu końcowego powyżej)
assist-profiles-default-lock = Zablokowane: domeny i użytkownicy nie mogą używać innego profilu
assist-profiles-default-save = Zapisz wartość domyślną
assist-profiles-default-saved = Zapisano wartość domyślną wdrożenia.
assist-profiles-assign-ids = Identyfikatory profili dla poniższych tabel: { $ids }
assist-profiles-assign-label = Profil dostawcy AI
assist-profiles-by-domain = Według domeny
assist-profiles-by-user = Według użytkownika
assist-profiles-grants-title = Punkty końcowe lokalne
assist-profiles-grants-help = Profil może łączyć się z adresem pętli zwrotnej lub sieci lokalnej (Ollama, LM Studio, vLLM) tylko wtedy, gdy jego dokładny host i port są tutaj wymienione. Adresów link-local i metadanych chmury nigdy nie można przyznać. Dodanie lub usunięcie wymaga potwierdzenia, że to Ty.
assist-profiles-grants-empty = Nie przyznano żadnych lokalnych punktów końcowych.
assist-profiles-grant-destination = Host i port
assist-profiles-grant-note = Notatka
assist-profiles-grant-add = Przyznaj
assist-profiles-grant-remove = Usuń { $destination }
assist-profiles-error-egress-refused = adres nie jest dozwolony (przyznaj go w sekcji Punkty końcowe lokalne, jeśli jest Twój)
assist-profiles-error-timeout = upłynął limit czasu
assist-profiles-error-connect = nie udało się nawiązać połączenia
assist-profiles-error-unauthorized = dostawca odrzucił klucz API
assist-profiles-error-not-found = nie znaleziono punktu końcowego lub modelu
assist-profiles-error-rate-limited = osiągnięto limit żądań dostawcy
assist-profiles-error-rejected = dostawca odrzucił żądanie
assist-profiles-error-upstream = dostawca zgłosił błąd
assist-profiles-error-bad-response = odpowiedź nie miała oczekiwanego formatu
assist-profiles-error-declined = dostawca odmówił odpowiedzi
assist-profiles-error-unsupported = ten profil nie może tego zrobić

assist-profiles-tab-profiles = Profile dostawców

assist-profiles-tab-assignments = Użytkownik i domena

assist-profiles-tab-limits = Polityka użytkownika i ograniczenia

assist-profiles-tab-egress = Punkty końcowe lokalne

assist-user-profiles-title = Użytkownicy powiązani z profili dostawcy

assist-user-profiles-help = Wybierz użytkownika i profil dostawcy. rozmieszczenie i blokady domen nadal obowiązują. usunąć zadania, aby odziedziczyć wybór rozmieszczenia lub domeny.

assist-user-limits-title = Wymagania użytkownika i limity tokenów

assist-user-limits-help = Ustaw indywidualne zasady użytkowania dla użytkownika. Oba te limity i limity profilu udostępnionego dostawcy mają zastosowanie. Rozmieszczenie i blokady domen pozostają autoryzowane.

assist-user-directory-unavailable = Dyskusja użytkownika nie jest dostępna z bieżącym zezwoleniem.Wprowadź dokładny identyfikator konta, jeśli masz uprawnienia do zarządzania jego ustawieniami.

assist-policy-user = Konto użytkownika

assist-policy-profile = Profil dostawcy

assist-policy-locked = Zakrycie lub zamknięcie domeny kontroluje politykę tego użytkownika. zmienić tę politykę przed przechowywaniem użytkownika.

assist-profile-missing = Niezgodne z informacjami ({ $id })

assist-profile-selection-invalid = Wybierz dostępny profil lub punkt końcowy wdrożenia.

assist-user-policy-saved = Zostawił politykę dla { $user }.

assist-user-policy-removed = Usuń przewód dla { $user }.

assist-user-policy-save = Zasady oszczędzania użytkowników

assist-user-policy-remove = Usuń nadmiar

assist-user-policy-remove-title = Usuń nadmiar dla { $user }?

assist-user-policy-remove-help = Użytkownik będzie dziedziczył politykę rozmieszczenia lub domen. ich dane pocztowe są niezmienione.

assist-user-policy-empty = Nie przechowywane są indywidualne przesyłki użytkownika.

assist-user-limits-summary = Indywidualne żądanie i polityka tokenów

assist-profile-include-usage = Wymagania dotyczące używania tokenów

assist-profile-include-usage-help = Umożliwia tylko wtedy, gdy ten dostawca obsługuje OpenAI stream_options.include_usage. dostawca zgłasza liczbę zastępuje szacowane rezerwacje po pełnej odpowiedzi.

assist-profile-discover-models = Odkryj modele

assist-profile-discover-models-help = Przeczytaj identyfikatory modeli za pomocą tego zapisanej punktu końcowego profilu i przechowywanej kluczy. Przeczytaj zmiany punktu końcowego najpierw.

assist-profile-capabilities = Przedstawione możliwości: { $capabilities }

assist-profile-documentation = Dokumentacja dostawcy

assist-profile-transcription-model = Model dyktacji (opcjonalny)

assist-profile-transcription-help = Ustaw tylko wtedy, gdy dostawca obsługuje audio/transcriptions zgodne z OpenAI. API Antropic Messages nie zapewnia dyktacji.

assist-profile-api-version = Wersja Azure API (opcjonalna)

assist-profile-anthropic-version = Antropic API wersja (opcjonalna)

assist-profile-auth-mode = Autentyzacja i fakturowanie

assist-profile-auth-api = Klucz API / lokalne punkty końcowe

assist-profile-subscription-help = Używa nieodmienionego oficjalnego klienta zatwierdzonego przez administratora. Każdy profil jest połączony z jednym kontem z izolowanymi zaufaniami; użytkownik łączy swoją subskrypcję w ustawieniach AI. Nie stosuje się zwrotu rachunkowego API.

assist-profile-subscription-program = Autorizowany klient wykonawczy (absolutny ścieżka)

assist-profile-subscription-home = Prywatny katalog bazy kredytowej (absolutny ścieżka)

assist-profile-subscription-owner = Podpisy z konto właściciela ID

assist-profiles-tab-statistics = Statystyki
