# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pl · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = Asystent AI
assist-heading = Asystent AI
assist-transcript-label = Rozmowa z asystentem AI
assist-proposed-action = Proponowana akcja
assist-outbox-note = Spowoduje to umieszczenie wiadomości w Skrzynce nadawczej. Nic nie zostanie wysłane, dopóki tego tam nie potwierdzisz.
assist-review-outbox = Przejrzyj w Skrzynce nadawczej
assist-review = Przejrzyj
assist-empty = Poproś asystenta AI o podsumowanie, szkic lub wyszukanie czegoś. Może proponować akcje, ale zawsze potwierdzasz je samodzielnie.
assist-error = Asystent AI nie mógł teraz odpowiedzieć.
assist-input-label = Napisz do asystenta AI
assist-input-placeholder = Zapytaj asystenta AI…
assist-thinking = Myślę…
assist-ask = Zapytaj

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Pomoc w pisaniu
assist-proofread-subject = Sprawdź temat
assist-apply-subject = Zastosuj do tematu
assist-composer-toolbar = Narzędzia edytora
assist-tool-grammar = Popraw gramatykę
assist-tool-rewrite = Przeredaguj
assist-tool-tone = Dostosuj ton
assist-tool-translate = Przetłumacz
assist-toolarg-tone = Ton
assist-toolarg-translate = Język
assist-tone-neutral = Neutralny
assist-tone-friendly = Przyjazny
assist-tone-formal = Formalny
assist-tone-concise = Zwięzły
assist-tone-assertive = Stanowczy
assist-busy = { $label }…
assist-composer-empty-error = Najpierw coś napisz.
assist-composer-error = Asystent AI nie mógł teraz tego wykonać.
assist-composer-decrypted-withheld = Nie wysłano do asystenta AI: ta wersja robocza może zawierać tekst z zaszyfrowanej wiadomości, a wysyłanie odszyfrowanej treści jest niedozwolone.
assist-suggested-edit = Sugerowana zmiana
assist-apply-draft = Zastosuj w wersji roboczej
assist-discard = Odrzuć

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Sugerowane etykiety
assist-apply-auto = Stosuj automatycznie
assist-apply-label = Zastosuj { $label }
assist-remove-label = Usuń { $label }
assist-apply = Zastosuj
assist-undo = Cofnij

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Przytrzymaj, aby dyktować
assist-dictate-stop = Zatrzymaj dyktowanie
assist-dictate-hold-text = Przytrzymaj, aby dyktować
assist-dictate-listening = ● Słucham…
assist-dictate-endpoint-note = Dźwięk jest transkrybowany przez punkt końcowy Twojego asystenta AI.
assist-dictate-err = Błąd dyktowania.
assist-transcribe-err = Nie udało się przetranskrybować dźwięku.
assist-mic-err = Mikrofon niedostępny.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Wyszukiwanie semantyczne
assist-semantic-note = Tekst zapytania jest wysyłany do punktu końcowego Twojego asystenta AI w celu uszeregowania wyników według znaczenia.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Co może opuścić to urządzenie
assist-left-1 = zaznaczony tekst wiadomości (temat + treść) dla wybranej funkcji
assist-left-2 = host punktu końcowego, do którego został wysłany
assist-left-3 = nigdy: treść szyfrowana end-to-end (domyślnie wykluczona)
assist-left-4 = nigdy: załączniki (domyślnie wykluczone)
assist-left-5 = nigdy: Twoje dane logowania ani inne konta
assist-disclosure-off = Asystent AI jest wyłączony. Żadna treść wiadomości nie opuszcza tego urządzenia.
assist-disclosure-sentence = Gdy używasz narzędzia asystenta AI, zaznaczony tekst wiadomości jest przekazywany przez serwer pośredniczący do { $host }. { $excl } Wysyłanie nigdy nie jest automatyczne — zawsze potwierdzasz, zanim cokolwiek opuści Skrzynkę nadawczą.
assist-disclosure-excl-one = Nigdy nie wysyła { $a }.
assist-disclosure-excl-two = Nigdy nie wysyła { $a } ani { $b }.
assist-disclosure-admin-allowed = Administrator zezwolił na wysyłanie treści szyfrowanych i załączników.
assist-disclosure-autotag = Automatyczne tagowanie jest włączone: za każdym razem, gdy otwierasz wiadomość, jej temat i podgląd są wysyłane do { $host }, aby zaproponować etykiety, bez wybierania czegokolwiek przez Ciebie.
assist-excluded-e2ee = treści szyfrowanej end-to-end
assist-excluded-attachments = załączników

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = Asystent AI

assist-settings-help = Wybierz, do czego może się dostąpić asystent i zaproponuj. Wszystkie działania wymagają przeglądu. Administratorowe deficyty i blokady obowiązują. Profily dostawcy i placówki udostępniania danych są zarządzane przez administratora.

assist-setting-instructions = Instrukcje asystentów

assist-setting-instructions-help = Twoje preferencje dla tonu, przepływu pracy i odpowiedzi. do 8000 znaków. Te instrukcje są wysyłane do konfigurowanego dostawcy.

assist-setting-includeMessageContext = Podziel się wybraną wiadomość Preview

assist-setting-includeMessageContext-help = Pozwól, aby wybrane przedmioty, nadawcy i prognozy dotarły do konfigurowanego dostawcy. Ciała i załączniki są wykluczone z tego interfejsu.

assist-setting-contextLimit = Przegląd wiadomości na prośbę

assist-setting-contextLimit-help = Ogranicz liczbę wiadomości przesyłanych na prośbę, od 1 do 50.

assist-setting-historyLimit = Poprzedni wpisPoprzedni Odpowiedź

assist-setting-historyLimit-help = Włącz do 30 poprzednich przekształcenia w tym samym koncie i granicy folderu. Zero zakłóca historię. Clear chat usuwa historię tej sesji.

assist-setting-allowSearch = Znajdź i otwórz wiadomości

assist-setting-allowSearch-help = Oferuj wyszukiwanie wiadomości, otwieranie wiadomości i listowanie folderów. Wyniki wyszukiwania pozostają w Twojej skrzynce pocztowej, aż wyraźnie wybierzesz je jako kontekst.

assist-setting-allowArchive = Zaproponuj gdzie archiwizować wiadomości

assist-setting-allowArchive-help = Pozwala przeglądane działania archiwum i strategii kontekstu AI w Archiwum Inteligentnym. zablokowane w oparciu o podany standard.

assist-setting-allowSettings = Zmiany w ustawieniach

assist-setting-allowSettings-help = Pozwalają przeglądane zmiany na ograniczony zestaw preferencji czytania, wyglądu i Archiwum Inteligentnego. asystent nie może udzielić sobie zezwoleń lub zmienić kontrolę bezpieczeństwa.

assist-setting-allowIndexing = Poprawa wyszukiwania mailbox

assist-setting-allowIndexing-help = Pozwala na potwierdzone odbudowę lokalnego indeksu wyszukiwania tego pudełka pocztowego w trybie silnika. może to zająć czas; nie przesyła wiadomości pocztowej do dostawcy AI ani nie odbudowuje indeksów innych użytkowników.

assist-setting-allowTriggers = Przepisy automatyzacji

assist-setting-allowTriggers-help = Wprowadź zasady natychmiastowe ręcznie lub na poczcie przychodzącej, podczas gdy przestrzeń robocza asystenta jest otwarta. wyniki są propozycjami; wyzwalacze nigdy nie stosują działań automatycznie.

assist-setting-archiveInstructions = Archiwizacja instrukcji

assist-setting-archiveInstructions-help = Wyjaśnij, jak organizujesz pocztę. Strategia kontekstu AI łączy te instrukcje z regułami nadawcy i powiązanych przeglądów wiadomości. Podstawowe foldery nigdy nie są celami.

assist-setting-archiveRules = Zasady przesyłania i domen

assist-setting-archiveRules-help = Dodaj instrukcje dla wszystkich nadawców, jednego dokładnego nadawcy lub jednego dokładnego obszaru. zasady dopasowania obowiązują w porządku listy, po ogólnych instrukcjach.

assist-setting-triggers = Zasady automatyzacji

assist-setting-triggers-help = Każdy wyzwalacz zaczyna się niepełnosprawny. zasady poczty wstępnej działają tylko wtedy, gdy ten obszar roboczy jest otwarty, maksymalnie raz na cooldown. Jeśli kilka spotka się z przybyciem, pierwsza dostępna zasada działa. zasady wstępne przerwy podczas gdy odpowiedź jest w postępie. Działania zawsze wymagają przeglądu.

assist-archive-rule = Archiwum zasady

assist-rule-enabled = Włączone

assist-rule-match = mecz

assist-match-all = Wszystkie wysłanniki

assist-match-sender = Dokładna adres wysyłający

assist-match-domain = Dokładna domena wysyłająca

assist-rule-pattern = Adres lub domena

assist-rule-prompt = instrukcje

assist-remove-rule = Usuń regułę

assist-add-archive-rule = Dodaj zasady archiwizacji

assist-rule-default-prompt = Preferuje folder używany do powiązanych wiadomości.

assist-trigger-name = Nazwa reguły

assist-trigger-event = Bieg kiedy

assist-trigger-manual = Ruch ręcznie

assist-trigger-incoming = Nowy mail przychodzi

assist-trigger-cooldown = Wystarczy czekać między wyścigami (minuty)

assist-add-trigger = Dodaj szybki trigger

assist-trigger-default-name = Nowe zasady automatyzacji

assist-trigger-default-prompt = Odzyskaj te wiadomości i proponuj wszelkie przydatne kroki.

assist-save-rules = Zbaw zasady

assist-invalid-rules = Sprawdź pola zasady, unikalne identyfikatory i limity przed oszczędzaniem.

assist-action-unavailable = Ta akcja jest niedostępna, nie jest włączona polityką lub ma nieprawidłowe parametry. sprawdź ustawienia asystenta AI.

assist-action-completed = Zapytania przetwarzane przez Twoje skrzynki pocztowe. sprawdź listę wiadomości na potrzeby zmian. Dokonane działania archiwalne mają kontrolę Undo.

assist-search-opened = Wyniki wyszukiwania są gotowe w Twojej skrzynce pocztowej. Wybierz wiadomości w kontekście picker przed udostępnianiem ich asystentowi.

assist-index-completed = Indeks odbudowy został zakończony: { $indexed } wskaźnik indeksowany, { $failed } Niepowodzenie .

assist-run-trigger = bieg { $name }

assist-dismiss-result = Wynik rozkładu

assist-review-action-title = Przegląd działań asystentów

assist-review-action-help = Sprawdź narzędzie i dokładne parametry poniżej. potwierdzenie wykonuje tę akcję za pomocą zezwoleń skrzynki pocztowej. zawartość poczty e-mail może wpływać na sugestie; sprawdź cel i dotknięte wiadomości.

assist-confirm-action = Potwierdzenie działania

assist-action-failed = Akcja nie mogła zostać zakończona. może być niedostępna, zamknięta lub należeć do przesyłki, która się zmieniła. sprawdź przesyłkę przed rezygnacją.

assist-include-context = Wprowadzenie do wybranego kontekstu ({ $count })

assist-clear-chat = jasna rozmowa

assist-stop = Zatrzymaj reakcję

assist-context-picker = Informacje o kontekście ({ $count } wybrane )

assist-context-picker-help = Wybierz tematy i prognozy z bieżącego listy skrzynki pocztowej lub wyników wyszukiwania. udostępniane są tylko wybrane elementy.

assist-tools-title = Dostępne narzędzia i pozwolenia

assist-tool-enabled = Pozwolone przez recenzję

assist-tool-disabled = Niepełnosprawność w ustawieniach

assist-setting-enabled = Umożliwia asystent

assist-setting-enabled-help = Włącz lub wyłącz Asystent dla skrzynki pocztowej. można go wwrócić z Appearance.

assist-enable-section = A asystent

assist-enable-help = Włącz asystent, aby go używać i zobaczyć jego ustawienia.

assist-index-status = Wskaźnik wyszukiwania: { $documents } dokumenty / { $messages } Indeksowane wiadomości { $busy }

assist-index-busy = Wciąż trwa odbudowy.

assist-index-idle = Żadna odbudowla nie działa.

assist-tool-drafts-create = Tworzenie projektu do przeglądu

assist-tool-mail-search = wyszukiwanie wiadomości

assist-tool-mail-read = Otwórz wiadomość

assist-tool-folders-list = Wypisz moje foldery

assist-tool-mail-archive = Archiwum wiadomości

assist-tool-mail-smartArchive = Smart Archive wiadomości

assist-tool-settings-list = Wyświetlanie popieranych preferencji

assist-tool-settings-set = Zmiana preferencji

assist-tool-index-status = Sprawdź mój indeks wyszukiwania

assist-tool-index-rebuild = Odtworz indeks wyszukiwania

assist-tool-triggers-list = Wyświetl moje szybkie triggers

assist-tool-triggers-run = Wprowadź szybki trigger

assist-review-messages = Pismo dotknięte jest: { $count }

assist-review-current-value = Aktualna wartość : { $value }

assist-review-new-value = Nowe wartości : { $value }

assist-review-draft-help = To otwiera projekt w kompozytorze. przeglądaj odbiorców i treści przed wysłaniem.

assist-review-parameters = Dokładne parametry działania

assist-share-result = Kontynuuj te wyniki

assist-share-result-help = Kontynuuj udostępnianie tych wyników z konfigurowanym dostawcą. Wyniki wyszukiwania i wiadomości obejmują ograniczone tematy, wysyłające i przeglądy. Nie ma dalszych działań bez przeglądu.

assist-trigger-wait = Ten wyzwalacz czeka na jego minimalny czas lub na bieżący odpowiedź do zakończenia. spróbuj ponownie później.

assist-turn-context = Kontekst elementów wybranych na ten kierunek: { $count }

assist-turn-disclosure = Co zostało udostępnione dla tej odpowiedzi

assist-turn-withheld = Zatrzymany przez bramę

assist-tab-general = Chat i prywatność

assist-tab-permissions = Co może zrobić

assist-tab-archive = Archiwum

assist-tab-admin-policy = Polityka wdrażania

assist-tab-profiles = Dostawcy, zadania i limity

assist-limits-title = Popyt i token budżetów

assist-limits-help = Zero oznacza nieograniczone. pięciogodzinne okna używają stałych buckets UTC; tygodni ponownie ustawione poniedziałek o 00:00 UTC. Obie profile i limity użytkownika obowiązują. Tokeny obejmują wejście i wyjście. Wnioski rezerwują szacowany wejście plus planowane zwrot odpowiedzi; brakujące dostawcy użycie lub opuszczone strumienia utrzymują tę rezerwację. Oficjalne subskrypcje klienci nie wykonują odpowiedzi: pewne nadwyżki są pobierane później i mogą przekraczać budżet.

assist-limits-invalid = Sprawdź całe zapotrzebowanie i limity tokenów oraz pozytywny limit wyjścia.

assist-limit-requestsPerMinute = Żądania na minutę

assist-limit-requestsPer5h = Wnioski na 5 godzin

assist-limit-requestsPerWeek = Wnioski tygodniowe

assist-limit-tokensPer5h = Taksówki czatowe na 5 godzin

assist-limit-tokensPerWeek = Taksówki czatu w tygodniu

assist-limit-maxOutputTokens = Maksymalny wydajność tokenów na odpowiedź

assist-usage-title = Profil i wykorzystanie

assist-usage-refresh = Odświeżanie użytkowania

assist-usage-unavailable = Nie można było używać tego pudełka.

assist-usage-profile = Przyznany profil : { $profile }

assist-usage-deployment = Domyślny dla wdrożenia

assist-usage-unlimited = Bez limitu

assist-usage-assist-requests-minute = W tym momencie zapraszamy: { $used } / { $limit }- odtworzenie { $reset }.

assist-usage-assist-requests-fivehour = Wymagamy tego pięciogodzinnego okna: { $used } / { $limit }- odtworzenie { $reset }.

assist-usage-assist-requests-week = Wnioski w tym tygodniu: { $used } / { $limit }- odtworzenie { $reset }.

assist-usage-assist-tokens-fivehour = Tokeny używane lub rezerwowane w tym pięciogodnim oknie: { $used } / { $limit }- odtworzenie { $reset }.

assist-usage-assist-tokens-week = W tym tygodniu używane lub rezerwowane tokeny: { $used } / { $limit }- odtworzenie { $reset }.

assist-streaming-toggle = Stream odpowiada, gdy przybywa

assist-chat-new-title = Nowy czat

assist-chat-new = Nowy czat

assist-chat-float = Flot lub reattach chat

assist-chat-tabs = Asystent rozmów

assist-chat-rename = Zmień nazwę { $name }

assist-chat-rename-short = Zmień nazwę

assist-chat-close = blisko { $name }

assist-chat-title = Tytuł rozmowy

assist-chat-save-title = Zostaw tytuł

assist-chat-history = Historia prywatnego czatu

assist-chat-reopen = Otwórz ponownie

assist-chat-delete-history = Usuń zachowany rozmowa

assist-chat-history-help = Historia jest szyfrowana na tym urządzeniu i rozklejana do tego skrzynki pocztowej. Rozmowa kończy się po { $days } dni nieaktywności. Zamknięcie karty zachowuje jego zachowany rozmowa.

assist-chat-loading-history = Otwarcie prywatnej historii czatu...

assist-chat-tab-limit = Zamknij kartę rozmowy przed otwarciem innej. { $count } Z TABS

assist-history-unavailable = Historia prywatna nie może być zapisywana ani otwarta. ta rozmowa pozostaje w pamięci; nie przechowywana jest kopia skarg.

assist-agent-settings-title = Zadania i zatwierdzenia

assist-agent-admin-allows-bypass = Twój administrator pozwala na przeniesienie potwierdzenia za działania, które zezwoliłeś.

assist-agent-admin-forbids-bypass = Administrator wymaga potwierdzenia działań. nie można wykraczać tej ograniczenia.

assist-agent-admin-allows-destructive = Twój administrator pozwala na włączenie narzędzi destrukcyjnych asystentów.

assist-agent-admin-forbids-destructive = Narzędzia do usuwania i pomocy w pustej folderze są wyłączone przez administratora.

assist-agent-active = W trybie agenta: { $steps } z { $max } Dozwolone wyniki narzędzia mogą być udostępniane z konfigurowanym dostawcą.

assist-agent-review-mode = Tryb czatu: propozycje czekają na Twoją recenzję. Umożliwia ustawienia trybu agenta dla ograniczonych, wielostopniowych przepływów pracy.

assist-agent-next-step = Kontynuuj przepływ pracy agenta z wynikami narzędzi

assist-agent-limit = Agent osiągnął ustawiony limit kroku działania. rozpocząć nową prośbę o kontynuację.

assist-agent-stop = Zatrzymaj przepływ pracy agenta

assist-agent-stopped = Akcja już w postępie może się skończyć; nie będzie dalszych działań.

assist-selection-changed = Wybrane wiadomości : { $count }

assist-empty-review-opened = Potwierdzenie folderu poczty jest otwarte. nic nie jest wstrząśnięte, dopóki nie potwierdzisz bieżącego liczby i wyniku.

assist-empty-completed = Operacja w pobliżu folderu jest zakończona. sprawdź skrzynkę pocztową dla ostatecznego wyniku.

assist-unsubscribe-one-click = Wniosek o odwołanie się od subskrypcji jednego kliknięcia zakończył się sukcesem.

assist-unsubscribe-draft = W kompozytorze otwiera się projekt odpisów. przegląda go i wysyła go za pomocą normalnych sterowania Outbox.

assist-unsubscribe-reader = Ten list wymaga potwierdzenia na swojej stronie internetowej. czytelnik wiadomości jest otwarty; użyj kontrolek Unsubscribe, aby przeglądać link.

assist-review-destructive = Może to przenieść wiadomości do Trash lub, gdy wyłącza pewne foldery, trwale je usunąć. Sprawdź dotknięte wiadomości i potwierdzenie native uważnie.

assist-review-unsubscribe = Destinacja unsubscribe jest odczytana z autentycznych danych poczty. jedno kliknięcie zapytania wykorzystuje proxy aplikacji. Unsubscribe oparty na poczcie otwiera projekt do wysłania.

assist-tool-mail-related = Znajdź powiązane wiadomości z tego nadawcy

assist-tool-mail-move = Przenieś wiadomości do folderu

assist-tool-mail-markRead = Zaznacz wiadomości czytane lub nie czytane

assist-tool-mail-delete = Usuń wiadomości do Trash

assist-tool-mail-unsubscribe = Odstąp od subskrypcji za pomocą tego wiadomości

assist-tool-selection-set = Wybierz konkretne wiadomości

assist-tool-selection-all = Wybierz wszystkie wiadomości w obecnym widoku

assist-tool-selection-clear = jasne wybór wiadomości

assist-tool-folders-empty = Wypuszczanie folderu z potwierdzeniem native

assist-tool-outbox-list = Sprawdź mój outbox

assist-setting-streaming = Wyświetla odpowiedzi, gdy przychodzą

assist-setting-streaming-help = Wyłącz to, aby wyświetlić każdą odpowiedź, gdy jest ona zakończona.

assist-setting-chatHistory = Zachowaj historię prywatnego czatu

assist-setting-chatHistory-help = Zapisz zakończone rozmowy w szyfrowanym prywatnym urządzeniu. Wyłączenie tego wyczyści zapisać historię dla tego skrzynki pocztowej. Nie ma zwrotu zapasów plików.

assist-setting-chatHistoryDays = Zachowaj historię czatu na (dni)

assist-setting-chatHistoryDays-help = Utrzymuj szyfrowaną historię rozmowy przez 1 do 3650 dni nieaktywności.

assist-setting-maxChatTabs = Otwarte czaty od razu

assist-setting-maxChatTabs-help = Umożliwia 1 do 20 niezależnych zakładek rozmowy. zamknięcie zakładki zatrzymuje jego czekającą odpowiedź i zachowuje zapisany historyczny po uruchomieniu.

assist-setting-allowDictation = Diktatorzy chat wiadomości

assist-setting-allowDictation-help = Deklaracja push-to-talk. Transcription serwer nadal wymaga zdolności dyktacji przydzielonej bramy; rozpoznawanie mowy przeglądarki następuje zezwolenie na mikrofon przeglądarka.

assist-setting-allowFloating = Otwarte czaty w oddzielnym oknie

assist-setting-allowFloating-help = Użyj istniejącego okna oddzielonego miejsca roboczego aplikacji, z tą samą tematyką, granicą konta i stanem rozmowy.

assist-setting-agentMode = Praca poprzez kilka kroków

assist-setting-agentMode-help = Kontynuuj ograniczony przepływ pracy za pomocą dopuszczonych wyników narzędzia. Wyniki mogą być automatycznie udostępniane z konfigurowanym dostawcą. Działania nadal wymagają potwierdzenia, chyba że zarówno administrator i polityka użytkownika wyraźnie pozwalają na jego przeniesienie.

assist-setting-skipConfirmations = Mniej często prosimy o zgodę

assist-setting-skipConfirmations-help = Wymaga pozwolenia administratora i trybu agenta. To skipsuje tylko przegląd asystenta. prawa pocztowe, ograniczenia administratora, kontroly wysyłki, potwierdzenie opóźnienia folderu i przegląd nieubszystania nadal obowiązują.

assist-setting-allowDelete = Przenieś wiadomości do Trash i pustych folderów

assist-setting-allowDelete-help = Wymaga zezwolenia administratora na destrukcyjne narzędzia pomocnicze. usunięcie wiadomości wykorzystuje Trash i normalne Undo; wyłączanie folderu utrzymuje swój numer native i potwierdzenie permanentnego usunięcia.

assist-setting-allowOrganize = Wyświetla, wyświetla i wybiera wiadomości

assist-setting-allowOrganize-help = Pozwala przeglądane poruszanie się, oznaczanie czytania lub nieczytania, wybieranie konkretnych wiadomości, wybierając bieżący widok i wyjaśnienie wyboru. Argumenty narzędzi masowych są wiążące z 50 Wyraźne identyfikacje .

assist-setting-allowUnsubscribe = Pomóż odłączyć się od list pocztowych

assist-setting-allowUnsubscribe-help = Jeden kliknięcie przechodzi przez proxy aplikacji; metody oparte na poczcie otwierają projekt, a metody strony internetowej używają recenzji linków czytelników.

assist-setting-allowDraft = Napisz projekt e-mail

assist-setting-allowDraft-help = Otwarte tekst proponowany przez asystenta w zwykłym kompozytorze. asystent nigdy nie przedstawia projektu do wysyłki.

assist-setting-allowOutbox = Sprawdź wiadomości

assist-setting-allowOutbox-help = Czytaj status i tematy ograniczonej subskrypcji. narzędzie to nie może uwalniać, odwoływać, anulować lub wysyłać wiadomości oskarżone.

assist-setting-allowReadBody = Czytaj tekst z zatwierdzeniem

assist-setting-allowReadBody-help = Kiedy przeglądasz działanie Read message, należy dodać do 12,000 W wyniku tego znaky serwera-trzymane są płaskim tekstem. Wybrane podział kontekstu i dach danych portów nadal obowiązują. Wystarczy, że klienci nie będą w stanie odnaleźć tylko treści.

assist-setting-agentMaxSteps = Działania na żądanie

assist-setting-agentMaxSteps-help = Po 1 do 20 krokach działania narzędzia na prośbę.Nowy wyraźny prośbę rozpoczyna się świeży limit.

assist-subscription-title = Podpisy łączności

assist-subscription-help = Podłącz swoją subskrypcję za pośrednictwem przyznanego oficjalnego klienta. granice planu dostawcy są oddzielone od budżetów aplikacji Mailwoman.

assist-subscription-codex = ChatGPT / Kodeks subskrypcji

assist-subscription-claude = Podpisy Claude przez Claude Code

assist-subscription-own-account = Twój autentyczny rachunek

assist-subscription-connected = Połączony jako { $account }.

assist-subscription-disconnected = Nie ma autentycznej subskrypcji.

assist-subscription-client-unavailable = Oficjalny klient nie jest dostępny lub nie jest zweryfikowany. sprawdź przydzielony profil i zatwierdzony wykonawczy z administratorem.

assist-subscription-failed = Połączenie abonamentu nie mogło być aktualizowane. sprawdź przypisany profil i klienta, a następnie odśwież.

assist-subscription-device-help = Otwórz oficjalną stronę rejestracyjną i wprowadź ten kod urządzenia. aplikacja sprawdza zakończenie, aż kod wygasnie.

assist-subscription-open-login = Oficjalna otwarta podpisy

assist-subscription-expires = Kod urządzenia wygasł { $date }.

assist-subscription-window = { $percent }% wykorzystywanych w { $minutes }-minutowe okno dostawcy. resets { $reset }.

assist-subscription-claude-token-help = Wprowadź klauzulę ustawienia-token w swoim autentyfikowanym terminalu, a następnie wklej wynikający ustawienia token. Jest szyfrowana na serwerze, nigdy nie zwraca się, i usunięty z tego wpisu po złożeniu.

assist-subscription-setup-token = Claude Setup token

assist-subscription-connect = Podłącz subskrypcję

assist-subscription-refresh = Odświeżanie połączenia

assist-subscription-disconnect = Odłącz subskrypcję

assist-subscription-disconnect-title = Wyłącz tę subskrypcję?

assist-subscription-disconnect-help = Wyczyści tylko to oddzielone uwierzytelnienia użytkownika i profilu oraz wciąż trwający login.

assist-stats-title = Aktywność i wydajność

assist-stats-help = Bezpłatne zapytania i trendy. Zawartość wiadomości, sugestie i odpowiedzi nigdy nie są zawarte w tych statystykach.

assist-stats-loading = Wskaźnik statystyki AI...

assist-stats-unavailable = Statystyki AI nie są dostępne. spróbuj odświeżyć.

assist-stats-window = Ostatni { $days } Dni · aktywne zapytania odzwierciedlają tylko ten proces serwera.

assist-stats-accounting = Totale tokenów używają danych użytkowania lub szacowanych rezerwacji. szacowane żądania identyfikują ostatnie. procenty opóźnienia są górnymi granicami histogramowego bucket.

assist-stats-empty = W tym okresie nie ma żadnych wniosków.

assist-stats-profiles = Najbardziej aktywne profily

assist-stats-users = Najbardziej aktywni użytkownicy

assist-stats-tokens = Total tokenów

assist-stats-requests = Wnioski

assist-stats-completed = Ukończono

assist-stats-errors = Błędy

assist-stats-cancelled = Anulowano

assist-stats-blocked = Zablokowany

assist-stats-active = Aktywny w tym procesie

assist-stats-inputTokens = Wprowadzenie tokenów

assist-stats-outputTokens = Wyjście tokenów

assist-stats-estimatedRequests = Szacowane żądania użytkowania

assist-stats-latencyMeanMs = Znacząca latencja

assist-stats-latencyP50Ms = P50 latencja (wyższa granica)

assist-stats-latencyP95Ms = P95 latencja (wyższa granica)

assist-review-unsubscribe-target = Recenzja metody unsubscribe: { $method }Jeżeli zmiana tego miejsca docelowego, działanie jest odrzucone.

assist-stats-latency-tail = ponad 10 minut

assist-stats-profile = Profil

assist-stats-user = Użytkownik

assist-goal-title = Cele i zadania

assist-goal-help = Wykonaj ograniczone łańcuchy działania z istniejącymi uprawnieniami. przerwane lub przywrócone cele wymagają odtwarzania. zatrzymanie zapobiega późniejszym krokom; zmiana w polu pocztowym może się skończyć.

assist-goal-objective = Obiektyw

assist-goal-start = Start cel

assist-goal-pause = Wstrzymaj

assist-goal-resume = Wznów

assist-goal-cancel = Zniesienie celu

assist-goal-progress = { $turns } Modele zwrotne { $steps } próby działania; { $retries } Retoryzacja

assist-goal-tasks = Źródło zadań

assist-goal-activity = Podsumowanie aktywności

assist-goal-activity-help = Akcje i wyniki zapisane przez host. prywatny model rozważania nigdy nie jest wyświetlany lub przechowywany tutaj.

assist-goal-saved = Zbawione cele

assist-goal-storage-error = Kryptowane przechowywanie docelowe nie jest dostępne. Progress jest dostępny tylko wtedy, gdy ten obszar roboczy pozostaje otwarty.

assist-goal-source-error = Potrzebny jest sprawdzony skrzynka pocztowa i organ przechowywania, aby zapisać ten cel.

assist-goal-retrying = Odwołanie z przerwanego wniosku o model

assist-task-dependencies = Po tym: { $tasks }

assist-config-title = Ustawienia gotowe

assist-tool-todo-list = Lista zadań celowych

assist-tool-todo-plan = Planowanie łańcucha zadań

assist-tool-todo-update = Aktualizacja zadań

assist-tool-goal-status = Czytaj dalej Cel postęp

assist-setting-configurations = Zestawienie precepty

assist-setting-configurations-help = Wybierz, jak Asystent reaguje i jakie dopuszczone działania może używać.

assist-setting-activeConfiguration = Precedent w użyciu

assist-setting-activeConfiguration-help = Wybierz wbudowany prezydent lub jeden, który masz dostosowany.

assist-goal-status-running = Trwa

assist-goal-status-waiting-permission = Oczekuje na zatwierdzenie

assist-goal-status-paused = Wstrzymane

assist-goal-status-blocked = Blokowany; wymagane przeglądy lub ponowne

assist-goal-status-completed = Ukończono

assist-goal-status-cancelled = Anulowano

assist-goal-status-limited = Limit osiągnięty

assist-task-status-pending = Oczekujące

assist-task-status-running = W toku

assist-task-status-completed = Ukończono

assist-task-status-blocked = Zablokowany

assist-goal-event-started = Cel rozpoczął lub ponownie

assist-goal-event-turn = Model turn rozpoczął się

assist-goal-event-review = Działania czekają na zatwierdzenie

assist-goal-event-tool = Działania próbowane

assist-goal-event-retry = Modele żądania Retry

assist-goal-event-paused = Cel przerwany

assist-goal-event-blocked = Obiektyw blokowany lub zaniedbywany

assist-goal-event-completed = Cel zakończony

assist-goal-event-cancelled = Cel odwołany

assist-goal-event-limited = Złożony limit osiągnięty

assist-setting-agentGoals = Praca w kierunku celu

assist-setting-agentGoals-help = Kontynuuj aktywne cele, aż zostaną ukończone, zablokowane, zatrzymane lub osiągnięte ustawione granice.

assist-setting-agentPersistence = Zostaw cele, aby ponownie wznowić później

assist-setting-agentPersistence-help = Utrzymuj ograniczony cel i stan zadań w ukryte przechowywanie przeglądarki. przywrócone cele zawsze wymagają wyraźnego CV.

assist-setting-activitySummaries = Pokazuje postępy i zakończone działania

assist-setting-activitySummaries-help = Wyświetlanie nagrań i wyników bez prywatnego motywacji modelu.

assist-setting-allowTaskTools = Planowanie i śledzenie zadań

assist-setting-allowTaskTools-help = Pozwól przeglądane plany zadań, łańcuchy zależności, aktualizacje zadań i zapytania o postęp. To nie przyznaje pozwoleń pocztowej.

assist-setting-agentGoalMaxTurns = Wnioski na cel

assist-setting-agentGoalMaxTurns-help = Pozwolenie 1 do 100 Wymagania modelowe na cel, w tym nieudane wnioski. Podstawowe → 20.

assist-setting-agentGoalMaxRetries = Powrót do celu

assist-setting-agentGoalMaxRetries-help = Pozwól 0 do 3 wycofania się z nieudanych wniosków o model. Mutacje pocztowe nigdy nie są automatycznie wycofane.

assist-setting-agentGoalRetentionDays = Zachowaj zastrzeżone cele na (dni)

assist-setting-agentGoalRetentionDays-help = Utrzymuj szyfrowane cele przez 1 do 3650 dni. standard: 30.

assist-config-help = Pre-set określa styl odpowiedzi i działania, które Asystent może używać w ramach Twoich zezwoleń.

assist-config-active = Precedent w użyciu

assist-config-edit = Przeczytaj Edit

assist-config-copy = Kopiuj i dostosuj

assist-config-copy-name = { $name } Kopiowanie

assist-config-delete = Usuń precept

assist-config-preset-help = Wbudowane przedstawienia są czytane tylko. kopiować jeden, aby go dostosować.

assist-config-name = Nazwa precyzyjna

assist-config-mode = Jak działa

assist-config-mode-chat = Rozmawiaj i przeglądaj każdą akcję

assist-config-mode-agent = Praca poprzez kilka kroków

assist-config-personality = Odpowiedz styl

assist-config-personality-balanced = Wyważone

assist-config-personality-concise = Zwięzły

assist-config-personality-friendly = Przyjazny

assist-config-personality-analytical = Analityka

assist-config-personality-custom = Custom instrukcje

assist-config-instructions = Instrukcje dla tego precepty

assist-config-profile = Profil dostawcy referencyjny

assist-config-profile-help = Niniejsza referencja nie zmienia administratora wyznaczonego przez administratora dostawcy ani jego ograniczeń dostępu.

assist-config-profile-unresolved = Referencje profilowe nie zostały tutaj zweryfikowane.

assist-config-confirmation = Potwierdzenie działania

assist-config-confirm-policy = Użyj zgody default

assist-config-confirm-always = Zawsze proszę o potwierdzenie

assist-config-tools = Dozwolone akcje

assist-config-tools-mail = Pismo i projekt

assist-config-tools-folders = foldery i selekcja

assist-config-tools-preferences = Ustawienia i utrzymanie wyszukiwania

assist-config-tools-tasks = Zadania i automatyzacja

assist-config-tool-confirmation = Poproś o zatwierdzenie

assist-config-tool-confirmation-label = zatwierdzenie dla { $tool }

assist-config-preset-chat = czat

assist-config-preset-triage = Triage

assist-config-preset-drafting = projektowanie

assist-config-preset-research = Badania

assist-config-preset-organizing = Organizacja

assist-translate-message = Przetłumacz wiadomość za pomocą AI
assist-translate-message-share = Tłumaczenie udostępnia temat i treść wiadomości skonfigurowanemu dostawcy AI.
assist-translate-message-unavailable = Treść wiadomości jest niedostępna. Spróbuj ponownie po zakończeniu wczytywania wiadomości.
assist-translate-message-withheld = Obecne zasady udostępniania uniemożliwiają dostawcy AI otrzymanie tej wiadomości.

assist-automatic-translation = Tłumaczenie przez AI
assist-setting-autoTranslateMessages = Automatycznie tłumacz otwierane wiadomości
assist-setting-autoTranslateMessages-help = Włącz tę opcję, aby tłumaczyć otwierane wiadomości na język aplikacji. Jeśli udostępnianie jest dozwolone, temat i treść wiadomości trafiają do skonfigurowanego dostawcy AI.
