# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pl · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Załączniki
compose-attachments-summary-label = Podsumowanie załączników
compose-attachments-summary =
    { $count ->
        [one] { $count } plik
        [few] { $count } pliki
        [many] { $count } plików
       *[other] { $count } pliku
    } · { $size } z { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } plik
        [few] { $count } pliki
        [many] { $count } plików
       *[other] { $count } pliku
    } · co najmniej { $size } z { $limit }
compose-attachments-summary-inline = Obrazy w treści: { $count } ({ $size })
compose-attachments-limit-near = Blisko limitu { $limit } na wiadomość.
compose-attachments-limit-over = Powyżej limitu { $limit } na wiadomość; wysłanie zostanie odrzucone.
compose-attachments-row-over = Sam przekracza limit { $limit } na wiadomość.
compose-attachments-size-unknown = rozmiar nieznany
compose-attachments-selected = Zaznaczono: { $count } · { $size }
compose-attachments-clear-selection = Wyczyść zaznaczenie
compose-attachments-view-chips = Widok zwarty
compose-attachments-view-list = Widok listy

# Row controls.
compose-attachments-select-row = Zaznacz { $name }
compose-attachments-remove-row = Usuń { $name }
compose-attachments-row-menu = Czynności dla { $name }
compose-attachments-list-menu = Czynności listy załączników
compose-attachments-menu-label = Czynności załączników

# Menu items.
compose-attachments-menu-open = Otwórz
compose-attachments-menu-download = Pobierz
compose-attachments-menu-archive = Pobierz wszystko jako archiwum
compose-attachments-menu-archive-cancel = Anuluj pobieranie
compose-attachments-menu-download-selected = Pobierz zaznaczone jako archiwum
compose-attachments-menu-rename = Zmień nazwę…
compose-attachments-menu-replace = Zastąp plik…
compose-attachments-menu-copy-name = Kopiuj nazwę
compose-attachments-menu-copy-names = Kopiuj nazwy
compose-attachments-menu-move = Przenieś
compose-attachments-menu-move-selection = Przenieś zaznaczone
compose-attachments-menu-move-earlier = O jedno miejsce wcześniej
compose-attachments-menu-move-later = O jedno miejsce dalej
compose-attachments-menu-move-first = Na początek
compose-attachments-menu-move-last = Na koniec
compose-attachments-menu-sort = Sortuj wszystko
compose-attachments-menu-sort-selection = Sortuj zaznaczone
compose-attachments-menu-sort-name-asc = Nazwa, od A do Z
compose-attachments-menu-sort-name-desc = Nazwa, od Z do A
compose-attachments-menu-sort-size-asc = Rozmiar, od najmniejszych
compose-attachments-menu-sort-size-desc = Rozmiar, od największych
compose-attachments-menu-sort-type-asc = Typ, od A do Z
compose-attachments-menu-sort-type-desc = Typ, od Z do A
compose-attachments-menu-sort-added = Kolejność dodania
compose-attachments-menu-sort-added-unavailable = Nie każdy plik ma zapisany czas dodania.
compose-attachments-menu-sort-reverse = Odwróć kolejność
compose-attachments-menu-view = Widok
compose-attachments-menu-attach = Załącz pliki…
compose-attachments-menu-select = Zaznacz
compose-attachments-menu-select-all = Zaznacz wszystko
compose-attachments-menu-remove = Usuń
compose-attachments-menu-remove-all = Usuń wszystko
compose-attachments-menu-remove-selected = Usuń zaznaczone
compose-attachments-menu-properties = Właściwości…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Już na początku.
compose-attachments-reason-at-end = Już na końcu.
compose-attachments-reason-single = Jest tylko jeden plik.
compose-attachments-reason-all-selected = Wszystkie pliki są zaznaczone.
compose-attachments-reason-unavailable = Obecnie niedostępne dla tego pliku.
compose-attachments-reason-download-off = Pobieranie jest wyłączone przez zasady.
compose-attachments-reason-nothing-to-archive = Żadnego pliku nie można pobrać.

# Rename.
compose-attachments-rename-label = Nowa nazwa dla { $name }
compose-attachments-rename-refused-empty = Wpisz nazwę.
compose-attachments-rename-refused-control = Nazwa zawiera znak sterujący.
compose-attachments-rename-refused-separator = Nazwa nie może zawierać / ani \.
compose-attachments-rename-refused-reserved = Nazwa nie może zawierać znaków : * ? " < > |
compose-attachments-rename-refused-bidi = Nazwa zawiera znak kierunku tekstu, który może ukryć prawdziwe rozszerzenie.
compose-attachments-rename-refused-long = Nazwa jest dłuższa niż { $max } bajtów.
compose-attachments-rename-refused-blocked = Zasady załączników nie zezwalają na tę nazwę.
compose-attachments-rename-extension-warning = Zmiana rozszerzenia nie konwertuje pliku. Typ pozostaje { $type }.
compose-attachments-rename-extension-keep = Zachowaj { $extension }
compose-attachments-rename-extension-change = Zmień na { $extension }
compose-attachments-rename-extension-remove = Usuń rozszerzenie

# Announcements (live region) and toasts.
compose-attachments-renamed = Zmieniono nazwę { $old } na { $new }.
compose-attachments-renamed-duplicate = Inny plik na liście ma tę nazwę.
compose-attachments-renamed-flagged = Zasady załączników oznaczają tę nazwę.
compose-attachments-stale = Lista się zmieniła; nic nie zrobiono.
compose-attachments-moved = { $name } przeniesiono na pozycję { $position } z { $total }.
compose-attachments-moved-block = Zaznaczone przeniesiono na pozycje od { $from } do { $to } z { $total }.
compose-attachments-sorted = Posortowano: { $order }.
compose-attachments-sorted-selection = Posortowano zaznaczone: { $order }.
compose-attachments-reversed = Odwrócono kolejność.
compose-attachments-removed = Usunięto { $name }.
compose-attachments-removed-count = Usunięte pliki: { $count }.
compose-attachments-selected-count = Zaznaczono: { $count }.
compose-attachments-selection-cleared = Wyczyszczono zaznaczenie.
compose-attachments-undo = Cofnij
compose-attachments-undone = Cofnięto.
compose-attachments-undo-stale = Lista się zmieniła; niczego nie cofnięto.
compose-attachments-copied = Skopiowano.
compose-attachments-copy-failed = Nie udało się skopiować do schowka.
compose-attachments-replaced = Zastąpiono { $old } plikiem { $new }.
compose-attachments-replace-failed = Nie udało się przesłać { $name }; plik pozostał bez zmian.
compose-attachments-replace-refused-empty = { $name } jest pusty.
compose-attachments-replace-refused-size = { $name } jest większy niż { $limit }.
compose-attachments-replace-refused-blocked = Zasady załączników nie zezwalają na { $name }.

# Archive download.
compose-attachments-archive-busy = Przygotowywanie pobierania…
compose-attachments-archive-done = Pliki zapisane w { $name }: { $count }.
compose-attachments-archive-single = Zapisano { $name }.
compose-attachments-archive-left-out = Pominięte przez zasady załączników: { $count }.
compose-attachments-archive-refused-files = Ponad { $max } plików; niczego nie pobrano.
compose-attachments-archive-refused-bytes = Łącznie ponad { $size }; niczego nie pobrano.
compose-attachments-archive-refused-none = Żadnego pliku nie można pobrać; niczego nie zapisano.
compose-attachments-archive-failed-file = Nie udało się odczytać { $name }; niczego nie zapisano.
compose-attachments-archive-failed = Pobieranie nie powiodło się; niczego nie zapisano.
compose-attachments-archive-cancelled = Anulowano pobieranie.

# Properties dialog.
compose-attachments-props-title = Właściwości załącznika
compose-attachments-props-title-selection = Właściwości zaznaczenia ({ $count })
compose-attachments-props-name = Nazwa
compose-attachments-props-size = Rozmiar
compose-attachments-props-size-value = { $size } ({ $bytes } B)
compose-attachments-props-size-at-least = co najmniej { $size }
compose-attachments-props-encoded = Rozmiar w wiadomości
compose-attachments-props-encoded-value = około { $size } (szacunek)
compose-attachments-props-type = Zadeklarowany typ
compose-attachments-props-types = Typy
compose-attachments-props-kind = Rodzaj
compose-attachments-props-kind-attachment = Załącznik
compose-attachments-props-position = Pozycja
compose-attachments-props-position-value = { $position } z { $total }
compose-attachments-props-storage = Miejsce przechowywania
compose-attachments-props-storage-local = Przechowywany na tym urządzeniu do czasu połączenia
compose-attachments-props-storage-server = Przechowywany na serwerze
compose-attachments-props-policy = Zasady załączników
compose-attachments-props-policy-allowed = Dozwolony
compose-attachments-props-policy-flagged = Oznaczony
compose-attachments-props-policy-blocked = Zablokowany
compose-attachments-props-policy-unknown = Niedostępne
compose-attachments-props-source = Źródło
compose-attachments-props-source-upload = Przesłany z tego urządzenia
compose-attachments-props-source-drop = Przeciągnięty i upuszczony
compose-attachments-props-source-paste = Wklejony
compose-attachments-props-source-forward = Przekazany z { $subject }
compose-attachments-props-source-forward-plain = Przekazany z wiadomości
compose-attachments-props-source-message = Z wiadomości { $subject }
compose-attachments-props-source-message-plain = Z wiadomości
compose-attachments-props-source-missing = wiadomości, która nie jest już dostępna
compose-attachments-props-source-cloud = Z Nextcloud
compose-attachments-props-source-replace = Zastąpiony plik
compose-attachments-props-source-import = Zaimportowany szkic
compose-attachments-props-source-none = Nie zapisano
compose-attachments-props-source-open = Otwórz tę wiadomość
compose-attachments-props-added = Dodano
compose-attachments-props-detected = Wykryty typ
compose-attachments-props-detected-none = Nie rozpoznano
compose-attachments-props-detected-zip = Archiwum ZIP lub dokument Office
compose-attachments-props-detected-exe = Program lub biblioteka systemu Windows
compose-attachments-props-mismatch = Zawartość nie odpowiada rozszerzeniu { $extension }.
compose-attachments-props-dimensions = Wymiary
compose-attachments-props-dimensions-value = { $width } × { $height } pikseli
compose-attachments-props-show-details = Pokaż szczegóły
compose-attachments-props-details-loading = Odczytywanie pliku…
compose-attachments-props-details-failed = Nie udało się odczytać pliku.
compose-attachments-props-count = Liczba plików
compose-attachments-props-files = Pliki
compose-attachments-props-close = Zamknij
