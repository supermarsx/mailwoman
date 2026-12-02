# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Source: ../en/admin-cache.ftl

admin-cache-title = Cacheonderhoud
admin-cache-help = E-mailinhoud in de cache verloopt standaard na 60 dagen zonder gebruik. Bij het openen van een verlopen bericht wordt de inhoud opnieuw gedownload. Oorspronkelijke berichten, concepten en beschermde lokale inhoud blijven behouden.
admin-cache-expiry = Levensduur van berichten in de cache
admin-cache-orphans = Bodies zonder verwijzing en ruimte vrijmaken
admin-cache-advanced = Batchlimieten en planning
admin-cache-settings-help = Wijzigingen volgen het gebruikelijke beleid, de validatie en het auditspoor voor beheerdersinstellingen.
admin-cache-expiry-enabled = Berichtinhoud in de cache automatisch laten verlopen
admin-cache-retention-days = Dagen zonder gebruik vóór verval
admin-cache-expiry-status = Verval van bodies in de cache
admin-cache-expiry-result = Gescand: { $scanned } · Losgekoppelde cacheverwijzingen: { $detached } · Beschermd: { $protected }
admin-cache-expiry-help = Alleen bodies waarvan herstel vanuit een bronpostvak is bevestigd, komen in aanmerking. Scans en het vernieuwen van berichtkoppen verlengen de inactiviteitstermijn niet.
admin-cache-inspect = Cacheopslag inspecteren
admin-cache-inspect-help = Open database-observatie om cache-inhoud, bodies met verwijzingen en verweesde kopieën te meten.
admin-cache-no-status = In dit serverproces is nog geen vervalbatch voltooid.
admin-cache-settings-unavailable = De cache-instellingen konden niet worden geladen.
admin-cache-change-log = Synchronisatiegeschiedenis
admin-cache-change-log-help = Oude wijzigingsrecords verlopen standaard na 60 dagen. Clients met oudere synchronisatietokens ontvangen een antwoord voor volledige hersynchronisatie.
admin-cache-no-sources = Geen verbonden postvak heeft momenteel een bevestigde route om inhoud opnieuw op te halen. Beschermde inhoud blijft behouden.
admin-cache-wal-recycled = Toegewezen WAL-ruimte is hergebruikt; het opruimen kan doorgaan.
admin-cache-wal-recovery = Het opruimen wacht op WAL-herstel of een checkpoint. Openstaande journaalgegevens blijven behouden.

admin-cache-removed-payload = Verwijderde cache-inhoud
admin-cache-oversized = Opschonen van grote berichtinhoud uitgesteld
admin-cache-change-removed = Verwijderde synchronisatiegeschiedenisregels

admin-cache-parsed-copies = Gewiste kopieën van verwerkte berichtinhoud
admin-cache-parsed-bytes = Verwijderde gegevens van verwerkte berichtinhoud
admin-cache-change-chunked = In delen opgeschoonde synchronisatiestatussen

# Public static representations only; process-local counters.
admin-cache-assets-title = RAM-cache voor openbare statische bestanden
admin-cache-assets-clear = Statische cache legen
admin-cache-assets-help = Bewaart alleen openbare bestanden. Het budget omvat eigen residente gegevens, geen lopende antwoorden of het totale procesgeheugen. De uitgerolde startpagina en service worker kunnen gedurende het hercontrole-interval in de cache blijven.
admin-cache-assets-clear-help = Legen maakt bewaarde items vrij; actieve antwoorden worden normaal afgerond. Actief vooraf laden kan de cache opnieuw vullen. De tellers gelden voor dit serverproces.
admin-cache-assets-stale = Het vernieuwen van het beleid is mislukt; de laatst toegepaste configuratie blijft actief.
admin-cache-assets-applied = Configuratie toegepast: { $time }
admin-cache-assets-resident = Eigen gegevens / budget
admin-cache-assets-entries = Items / limiet
admin-cache-assets-file = Effectieve limiet per eigen bestand
admin-cache-assets-loads = Actief / limiet; wachtend / limiet
admin-cache-assets-hits = Treffers / aanvaarde laadacties / gedeelde wachters
admin-cache-assets-evictions = Verwijderd / verlopen / te groot
admin-cache-assets-failures = Weigeringen bij drukte / mislukte taken
admin-cache-assets-preload = Voorlaadmodus; bewaard / overgeslagen

admin-cache-assets-encoded = Gecodeerde gegevens / eigen deel
admin-cache-assets-encoding-loads = Gecontroleerde bestanden / gemaakte coderingen
admin-cache-assets-encoding-help = Gecomprimeerde openbare bestanden delen het cachebudget. Ze worden met de bronbytes vergeleken; aangepaste bestanden kunnen eenmaal bij een begrensde cachemisser worden gecodeerd. E-mail, API-gegevens en privé-HTML zijn uitgesloten.
admin-cache-prepared-title = Cache voor voorbereide e-mailmetadata
admin-cache-prepared-help = Alleen metadata; elk antwoord vereist actuele bron- en autorisatiecontroles.
admin-cache-prepared-enabled = Voorbereide metadata inschakelen
admin-cache-prepared-budgetMiB = RAM-budget (MiB)
admin-cache-prepared-maxEntries = Maximum pagina’s in cache
admin-cache-prepared-maxAccounts = Maximale rekeningen
admin-cache-prepared-idleSeconds = Bewaren bij inactiviteit (seconden)
admin-cache-prepared-limits = Vastgehouden en verwijderde resultaten blijven meetellen. Parser-, SQL- en RSS-geheugen staan apart. De standaardwaarden zijn niet afgestemd op 10.000 gebruikers.
admin-cache-prepared-refresh = Na publicatie geldt het opgeslagen beleid vóór de volgende geschikte voorbereiding. Uitschakelen maakt oude kandidaten ongeldig; vernieuw de status van dit proces.
admin-cache-prepared-refresh-status = Status vernieuwen
admin-cache-prepared-memory = Meegeteld RAM / budget
admin-cache-prepared-residents = Pagina’s / limiet; accounts / limiet
admin-cache-prepared-work = Toegelaten / 16; actief / 2; wachtend
admin-cache-prepared-results = Treffers / missers / opbouwen / verwijderingen
admin-cache-prepared-seeds = Initialisaties / rijen; invalidatiefouten
admin-cache-prepared-unknown = Niet waargenomen
