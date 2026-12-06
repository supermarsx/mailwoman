# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Bijlagen
compose-attachments-summary-label = Overzicht van bijlagen
compose-attachments-summary =
    { $count ->
        [one] { $count } bestand
       *[other] { $count } bestanden
    } · { $size } van { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } bestand
       *[other] { $count } bestanden
    } · ten minste { $size } van { $limit }
compose-attachments-summary-inline = Afbeeldingen in de tekst: { $count } ({ $size })
compose-attachments-limit-near = Dicht bij de berichtlimiet van { $limit }.
compose-attachments-limit-over = Boven de berichtlimiet van { $limit }; verzenden wordt geweigerd.
compose-attachments-row-over = Op zichzelf al groter dan de berichtlimiet van { $limit }.
compose-attachments-size-unknown = grootte onbekend
compose-attachments-selected = Geselecteerd: { $count } · { $size }
compose-attachments-clear-selection = Selectie wissen
compose-attachments-view-chips = Compacte weergave
compose-attachments-view-list = Lijstweergave

# Row controls.
compose-attachments-select-row = { $name } selecteren
compose-attachments-remove-row = { $name } verwijderen
compose-attachments-row-menu = Acties voor { $name }
compose-attachments-list-menu = Acties voor de bijlagenlijst
compose-attachments-menu-label = Acties voor bijlagen

# Menu items.
compose-attachments-menu-open = Openen
compose-attachments-menu-download = Downloaden
compose-attachments-menu-archive = Alles als archief downloaden
compose-attachments-menu-archive-cancel = Download annuleren
compose-attachments-menu-download-selected = Selectie als archief downloaden
compose-attachments-menu-rename = Naam wijzigen…
compose-attachments-menu-replace = Bestand vervangen…
compose-attachments-menu-copy-name = Naam kopiëren
compose-attachments-menu-copy-names = Namen kopiëren
compose-attachments-menu-move = Verplaatsen
compose-attachments-menu-move-selection = Selectie verplaatsen
compose-attachments-menu-move-earlier = Eén plaats eerder
compose-attachments-menu-move-later = Eén plaats later
compose-attachments-menu-move-first = Naar het begin
compose-attachments-menu-move-last = Naar het einde
compose-attachments-menu-sort = Alles sorteren
compose-attachments-menu-sort-selection = Selectie sorteren
compose-attachments-menu-sort-name-asc = Naam, A tot Z
compose-attachments-menu-sort-name-desc = Naam, Z tot A
compose-attachments-menu-sort-size-asc = Grootte, kleinste eerst
compose-attachments-menu-sort-size-desc = Grootte, grootste eerst
compose-attachments-menu-sort-type-asc = Type, A tot Z
compose-attachments-menu-sort-type-desc = Type, Z tot A
compose-attachments-menu-sort-added = Volgorde van toevoegen
compose-attachments-menu-sort-added-unavailable = Niet voor elk bestand is vastgelegd wanneer het is toegevoegd.
compose-attachments-menu-sort-reverse = Volgorde omkeren
compose-attachments-menu-view = Weergave
compose-attachments-menu-attach = Bestanden bijvoegen…
compose-attachments-menu-select = Selecteren
compose-attachments-menu-select-all = Alles selecteren
compose-attachments-menu-remove = Verwijderen
compose-attachments-menu-remove-all = Alles verwijderen
compose-attachments-menu-remove-selected = Selectie verwijderen
compose-attachments-menu-properties = Eigenschappen…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Staat al vooraan.
compose-attachments-reason-at-end = Staat al achteraan.
compose-attachments-reason-single = Er is maar één bestand.
compose-attachments-reason-all-selected = Alle bestanden zijn geselecteerd.
compose-attachments-reason-unavailable = Nu niet beschikbaar voor dit bestand.
compose-attachments-reason-download-off = Downloads zijn door het beleid uitgeschakeld.
compose-attachments-reason-nothing-to-archive = Geen enkel bestand mag worden gedownload.

# Rename.
compose-attachments-rename-label = Nieuwe naam voor { $name }
compose-attachments-rename-refused-empty = Voer een naam in.
compose-attachments-rename-refused-control = De naam bevat een stuurteken.
compose-attachments-rename-refused-separator = De naam mag geen / of \ bevatten.
compose-attachments-rename-refused-reserved = De naam mag deze tekens niet bevatten: : * ? " < > |
compose-attachments-rename-refused-bidi = De naam bevat een tekstrichtingsteken dat de echte extensie kan verbergen.
compose-attachments-rename-refused-long = De naam is langer dan { $max } bytes.
compose-attachments-rename-refused-blocked = Deze naam is volgens het bijlagenbeleid niet toegestaan.
compose-attachments-rename-extension-warning = De extensie wijzigen zet het bestand niet om. Het type blijft { $type }.
compose-attachments-rename-extension-keep = { $extension } behouden
compose-attachments-rename-extension-change = Wijzigen in { $extension }
compose-attachments-rename-extension-remove = Extensie verwijderen

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } heet nu { $new }.
compose-attachments-renamed-duplicate = Een ander bestand in de lijst heeft deze naam.
compose-attachments-renamed-flagged = Het bijlagenbeleid markeert deze naam.
compose-attachments-stale = De lijst is gewijzigd; er is niets gedaan.
compose-attachments-moved = { $name } verplaatst naar positie { $position } van { $total }.
compose-attachments-moved-block = Selectie verplaatst naar posities { $from } tot { $to } van { $total }.
compose-attachments-sorted = Gesorteerd: { $order }.
compose-attachments-sorted-selection = Selectie gesorteerd: { $order }.
compose-attachments-reversed = Volgorde omgekeerd.
compose-attachments-removed = { $name } verwijderd.
compose-attachments-removed-count = Verwijderde bestanden: { $count }.
compose-attachments-selected-count = Geselecteerd: { $count }.
compose-attachments-selection-cleared = Selectie gewist.
compose-attachments-undo = Ongedaan maken
compose-attachments-undone = Ongedaan gemaakt.
compose-attachments-undo-stale = De lijst is gewijzigd; er is niets ongedaan gemaakt.
compose-attachments-copied = Gekopieerd.
compose-attachments-copy-failed = Kopiëren naar het klembord is mislukt.
compose-attachments-replaced = { $old } vervangen door { $new }.
compose-attachments-replace-failed = { $name } kon niet worden geüpload; het bestand is behouden.
compose-attachments-replace-refused-empty = { $name } is leeg.
compose-attachments-replace-refused-size = { $name } is groter dan { $limit }.
compose-attachments-replace-refused-blocked = { $name } is volgens het bijlagenbeleid niet toegestaan.

# Archive download.
compose-attachments-archive-busy = Download wordt voorbereid…
compose-attachments-archive-done = Bestanden opgeslagen in { $name }: { $count }.
compose-attachments-archive-single = { $name } opgeslagen.
compose-attachments-archive-left-out = Weggelaten door het bijlagenbeleid: { $count }.
compose-attachments-archive-refused-files = Meer dan { $max } bestanden; er is niets gedownload.
compose-attachments-archive-refused-bytes = In totaal meer dan { $size }; er is niets gedownload.
compose-attachments-archive-refused-none = Geen enkel bestand mag worden gedownload; er is niets opgeslagen.
compose-attachments-archive-failed-file = { $name } kon niet worden gelezen; er is niets opgeslagen.
compose-attachments-archive-failed = De download is mislukt; er is niets opgeslagen.
compose-attachments-archive-cancelled = Download geannuleerd.

# Properties dialog.
compose-attachments-props-title = Eigenschappen van de bijlage
compose-attachments-props-title-selection = Eigenschappen van de selectie ({ $count })
compose-attachments-props-name = Naam
compose-attachments-props-size = Grootte
compose-attachments-props-size-value = { $size } ({ $bytes } bytes)
compose-attachments-props-size-at-least = ten minste { $size }
compose-attachments-props-encoded = Grootte in het bericht
compose-attachments-props-encoded-value = ongeveer { $size } (schatting)
compose-attachments-props-type = Opgegeven type
compose-attachments-props-types = Typen
compose-attachments-props-kind = Soort
compose-attachments-props-kind-attachment = Bijlage
compose-attachments-props-position = Positie
compose-attachments-props-position-value = { $position } van { $total }
compose-attachments-props-storage = Opslag
compose-attachments-props-storage-local = Op dit apparaat klaargezet tot er verbinding is
compose-attachments-props-storage-server = Opgeslagen op de server
compose-attachments-props-policy = Bijlagenbeleid
compose-attachments-props-policy-allowed = Toegestaan
compose-attachments-props-policy-flagged = Gemarkeerd
compose-attachments-props-policy-blocked = Geblokkeerd
compose-attachments-props-policy-unknown = Niet beschikbaar
compose-attachments-props-source = Herkomst
compose-attachments-props-source-upload = Geüpload vanaf dit apparaat
compose-attachments-props-source-drop = Gesleept en neergezet
compose-attachments-props-source-paste = Geplakt
compose-attachments-props-source-forward = Doorgestuurd uit { $subject }
compose-attachments-props-source-forward-plain = Doorgestuurd uit een bericht
compose-attachments-props-source-message = Uit het bericht { $subject }
compose-attachments-props-source-message-plain = Uit een bericht
compose-attachments-props-source-missing = een bericht dat niet meer beschikbaar is
compose-attachments-props-source-cloud = Uit Nextcloud
compose-attachments-props-source-replace = Vervangen bestand
compose-attachments-props-source-import = Geïmporteerd concept
compose-attachments-props-source-none = Niet vastgelegd
compose-attachments-props-source-open = Dat bericht openen
compose-attachments-props-added = Toegevoegd
compose-attachments-props-detected = Gedetecteerd type
compose-attachments-props-detected-none = Niet herkend
compose-attachments-props-detected-zip = ZIP-archief of Office-document
compose-attachments-props-detected-exe = Windows-programma of -bibliotheek
compose-attachments-props-mismatch = De inhoud komt niet overeen met de extensie { $extension }.
compose-attachments-props-dimensions = Afmetingen
compose-attachments-props-dimensions-value = { $width } × { $height } pixels
compose-attachments-props-show-details = Details tonen
compose-attachments-props-details-loading = Bestand wordt gelezen…
compose-attachments-props-details-failed = Het bestand kon niet worden gelezen.
compose-attachments-props-count = Aantal bestanden
compose-attachments-props-files = Bestanden
compose-attachments-props-close = Sluiten
