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
