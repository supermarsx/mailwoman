# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: admin-users. Source: ../en/admin-users.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-userlist-caption = Benutzer. Spaltenüberschriften sortieren die Liste.
admin-userlist-search = Benutzer suchen
admin-userlist-search-placeholder = Name, Adresse, Alias oder Domain
admin-userlist-count = { $count ->
    [one] { $count } Benutzer
   *[other] { $count } Benutzer
}
admin-userlist-count-filtered = { $count ->
    [one] { $count } von { $total } Benutzern passt
   *[other] { $count } von { $total } Benutzern passen
}
admin-userlist-range = { $from }–{ $to } von { $total }
admin-userlist-loading = Benutzer werden geladen…
admin-userlist-retry = Erneut versuchen
admin-userlist-empty-filtered = Kein Benutzer entspricht dieser Suche und diesen Filtern.
admin-userlist-compact = Kompakte Zeilen
admin-userlist-columns = Spalten
admin-userlist-columns-legend = Spalten anzeigen
admin-userlist-actions = Aktionen
admin-userlist-paging = Seiten der Benutzerliste
admin-userlist-page-size = Zeilen pro Seite
admin-userlist-prev = Zurück
admin-userlist-next = Weiter
admin-userlist-sort-by = Sortieren nach
admin-userlist-sort-asc = { $column }, aufsteigend
admin-userlist-sort-desc = { $column }, absteigend
admin-userlist-col-user = Benutzer
admin-userlist-col-domain = Domain
admin-userlist-col-status = Status
admin-userlist-col-2fa = Zwei-Faktor
admin-userlist-col-role = Konsolenrolle
admin-userlist-col-last-signin = Letzte Anmeldung
admin-userlist-col-last-seen = Zuletzt gesehen
admin-userlist-col-created = Erstellt
admin-userlist-col-quota = Kontingent
admin-userlist-col-profile = Funktionsprofil
admin-userlist-col-linked = Verknüpfte Postfächer
admin-userlist-state-active = Aktiv
admin-userlist-state-pending = Nie angemeldet
admin-userlist-state-blocked = Gesperrt
admin-userlist-state-disabled = Deaktiviert
admin-userlist-state-deleted = Gelöscht
admin-userlist-2fa-passkey = Passkey
admin-userlist-2fa-totp = Authenticator-App
admin-userlist-2fa-none = Keine
admin-userlist-signin-never = Nie
admin-userlist-signin-at = { $relative } ({ $exact })
admin-userlist-seen-never = Keine Aktivität erfasst
admin-userlist-seen-at = Zuletzt gesehen { $relative } ({ $exact })
admin-userlist-quota-unlimited = Unbegrenzt
admin-userlist-profile-default = Standard
admin-userlist-profile-via-user = Diesem Benutzer zugewiesen
admin-userlist-profile-via-group = Aus einer Gruppe
admin-userlist-profile-via-domain = Aus der Domain
admin-userlist-more = Weitere Aktionen
admin-userlist-more-for = Weitere Aktionen für { $account }
admin-userlist-select = { $account } auswählen
admin-userlist-select-page = Alle Benutzer dieser Seite auswählen
admin-userlist-filters = Filter
admin-userlist-add-filter = Filter hinzufügen
admin-userlist-clear-all = Alle löschen
admin-userlist-chip-edit = Filter { $label } bearbeiten
admin-userlist-chip-remove = Filter { $label } entfernen
admin-userlist-filter-domain = Domain
admin-userlist-filter-status = Status
admin-userlist-filter-tfa = Zwei-Faktor
admin-userlist-filter-role = Konsolenrolle
admin-userlist-filter-profile = Funktionsprofil
admin-userlist-filter-signin = Letzte Anmeldung
admin-userlist-filter-created = Erstellt
admin-userlist-filter-no-choices = Noch nichts zur Auswahl.
admin-userlist-filter-remove = Filter entfernen
admin-userlist-apply = Anwenden
admin-userlist-cancel = Abbrechen
admin-userlist-role-any = Beliebige Konsolenrolle
admin-userlist-role-none = Keine Konsolenrolle
admin-userlist-profile-none = Kein Profil (Standard)
admin-userlist-signin-older = { $days ->
    [one] Vor mehr als { $days } Tag
   *[other] Vor mehr als { $days } Tagen
}
admin-userlist-signin-within = { $days ->
    [one] Am letzten { $days } Tag
   *[other] In den letzten { $days } Tagen
}
admin-userlist-signin-custom = Vor mehr als dieser Anzahl Tage:
admin-userlist-signin-days = Tage
admin-userlist-days-invalid = Geben Sie eine ganze Zahl von Tagen zwischen 1 und 36500 ein.
admin-userlist-created-from = Von
admin-userlist-created-to = Bis
admin-userlist-created-between = { $from } bis { $to }
admin-userlist-created-since = seit { $date }
admin-userlist-created-until = bis { $date }
admin-userlist-dates-invalid = Das Startdatum liegt nach dem Enddatum.
admin-userlist-views = Gespeicherte Ansichten
admin-userlist-view-save = Diese Ansicht speichern…
admin-userlist-view-name = Name der Ansicht
admin-userlist-view-save-confirm = Ansicht speichern
admin-userlist-view-delete = Ansicht „{ $name }“ löschen
admin-userlist-bulk = Aktionen für die ausgewählten Benutzer
admin-userlist-selected = { $count ->
    [one] { $count } ausgewählt
   *[other] { $count } ausgewählt
}
admin-userlist-clear-selection = Auswahl aufheben
admin-userlist-block = Anmeldung sperren
admin-userlist-unblock = Anmeldung entsperren
admin-userlist-sign-out = Überall abmelden
admin-userlist-delete = Lokalen Zugang löschen
admin-userlist-bulk-profile = Funktionsprofil zuweisen
admin-userlist-bulk-profile-clear = Eigenes Profil des Benutzers entfernen
admin-userlist-confirm-skipped = { $count ->
    [one] { $count } ausgewählter Benutzer wird übersprungen: Die Aktion trifft auf ihn nicht zu.
   *[other] { $count } ausgewählte Benutzer werden übersprungen: Die Aktion trifft auf sie nicht zu.
}
admin-userlist-confirm-block = { $count ->
    [one] Anmeldung für { $count } Benutzer sperren?
   *[other] Anmeldung für { $count } Benutzer sperren?
}
admin-userlist-confirm-block-one = Anmeldung für { $account } sperren?
admin-userlist-confirm-block-body = Neue Anmeldungen werden abgelehnt und aktuelle Mailwoman-Sitzungen enden. Das Upstream-Postfach bleibt unverändert.
admin-userlist-confirm-block-action = Anmeldung sperren
admin-userlist-confirm-unblock = { $count ->
    [one] Anmeldung für { $count } Benutzer entsperren?
   *[other] Anmeldung für { $count } Benutzer entsperren?
}
admin-userlist-confirm-unblock-one = Anmeldung für { $account } entsperren?
admin-userlist-confirm-unblock-body = Die lokale Anmeldesperre wird aufgehoben. Andere Sicherheitsbeschränkungen gelten weiterhin.
admin-userlist-confirm-unblock-action = Anmeldung entsperren
admin-userlist-confirm-signout = { $count ->
    [one] { $count } Benutzer überall abmelden?
   *[other] { $count } Benutzer überall abmelden?
}
admin-userlist-confirm-signout-one = { $account } überall abmelden?
admin-userlist-confirm-signout-body = Jede offene Mailwoman-Sitzung dieser Benutzer endet. Sie können sich erneut anmelden.
admin-userlist-confirm-signout-action = Abmelden
admin-userlist-confirm-delete = { $count ->
    [one] Lokalen Zugang für { $count } Benutzer löschen?
   *[other] Lokalen Zugang für { $count } Benutzer löschen?
}
admin-userlist-confirm-delete-one = Lokalen Zugang für { $account } löschen?
admin-userlist-confirm-delete-body = Ein gelöschter Zugangseintrag bleibt erhalten, damit der Benutzer nicht automatisch erneut registriert wird. Mailwoman-Einstellungen, Verlauf und das Upstream-Postfach bleiben gespeichert. Geben Sie zur Bestätigung die Adresse ein.
admin-userlist-confirm-delete-action = Lokalen Zugang löschen
admin-userlist-confirm-profile = { $count ->
    [one] Funktionsprofil von { $count } Benutzer ändern?
   *[other] Funktionsprofil von { $count } Benutzern ändern?
}
admin-userlist-confirm-profile-one = Funktionsprofil von { $account } ändern?
admin-userlist-confirm-profile-body = Das Profil wird jedem Benutzer direkt zugewiesen und gilt ab dessen nächster Anfrage. Native, Proxy- und SSO-Postfachidentitäten werden unterstützt.
admin-users-profile-help = Wählen Sie Standard, um die direkte Zuweisung dieses Benutzers zu entfernen und die von seinen Gruppen oder seiner Domain geerbten Profile zu verwenden.
admin-users-profile-ambiguous = Dieser Benutzer hat mehrere Anmeldeidentitäten. Wählen Sie die gewünschte Identität unter Funktionsprofile.
admin-users-profile-unavailable = Keine verifizierte Postfachidentität verfügbar. Dieser Benutzer muss sich anmelden, bevor ein Profil zugewiesen werden kann.
admin-userlist-confirm-profile-action = Profil ändern
admin-userlist-bulk-done-block = { $count ->
    [one] Anmeldung für { $count } Benutzer gesperrt.
   *[other] Anmeldung für { $count } Benutzer gesperrt.
}
admin-userlist-bulk-done-unblock = { $count ->
    [one] Anmeldung für { $count } Benutzer entsperrt.
   *[other] Anmeldung für { $count } Benutzer entsperrt.
}
admin-userlist-bulk-done-signout = { $count ->
    [one] { $count } Benutzer abgemeldet.
   *[other] { $count } Benutzer abgemeldet.
}
admin-userlist-bulk-done-delete = { $count ->
    [one] Lokalen Zugang für { $count } Benutzer gelöscht.
   *[other] Lokalen Zugang für { $count } Benutzer gelöscht.
}
admin-userlist-bulk-done-profile = { $count ->
    [one] Funktionsprofil von { $count } Benutzer geändert.
   *[other] Funktionsprofil von { $count } Benutzern geändert.
}
admin-userlist-bulk-failed = { $done } erledigt, { $failed } fehlgeschlagen: { $reason }

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
admin-user-compliance-due = fällig { $date }

admin-user-compliance-empty = Keine Datenanfragen für dieses Konto.

admin-user-compliance-help = Für die Adressen dieses Kontos wurden Anträge eingereicht. Öffnen Sie eine unter Datenanfragen, um darauf zu reagieren.

admin-user-compliance-open-all = Öffnen Sie alle Datenanfragen

admin-user-compliance-title = Datenanfragen für dieses Konto

admin-user-never = Niemals

admin-user-overview-last-signin = Letzte Anmeldung

admin-user-overview-status = Status

admin-user-status-active = Aktiv

admin-user-status-deleted = Gelöscht

admin-user-status-deleting = Löschen

admin-user-status-disabled = Blockiert

admin-user-tab-access = Zugriff und Entfernung

admin-user-tab-compliance = Compliance

admin-user-tab-overview = Übersicht

admin-user-tab-profile = Funktionsprofil

admin-user-tab-security = Sicherheit

admin-user-tab-sessions = Sitzungen

admin-user-tabs-label = Kontoabschnitte

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-senders-address-help = Eine vollständige Adresse pro Zeile, zum Beispiel billing@example.org.

admin-senders-addresses = Genaue E-Mail-Adressen

admin-senders-builder = Regelvoreinstellungen und Builder

admin-senders-builder-add = Regel hinzufügen

admin-senders-builder-address = Genaue Adresse oder gemeinsamer Alias

admin-senders-builder-domain = Exakte Domäne

admin-senders-builder-domain-invalid = Geben Sie eine Domäne wie example.org ein.

admin-senders-builder-plus = Plus-Tags für eine Adresse

admin-senders-builder-template = Regeltyp

admin-senders-builder-value = E-Mail-Adresse

admin-senders-candidate-invalid = Geben Sie eine vollständige E-Mail-Adresse ein.

admin-senders-confirm = Absenderrichtlinie für { $account } speichern?

admin-senders-confirm-help = Das Postfach verwendet diese Richtlinie für zukünftige Versendungen.

admin-senders-domain-help = Eine ASCII- oder Punycode-Domäne pro Zeile, zum Beispiel example.org. Subdomains benötigen separate Regeln.

admin-senders-domains = Genaue Domänen

admin-senders-effective = Aktive Politik

admin-senders-effective-upstream = Es gilt die Upstream-Richtlinie „Senden als“.

admin-senders-empty = Fügen Sie mindestens eine Adresse, Domäne oder einen Ausdruck hinzu oder wählen Sie „Nur Upstream-Senden als folgen“ aus.

admin-senders-help = Beschränken Sie optional, welche Absenderadressen dieses Postfach verwenden darf. Der Mailprovider entscheidet weiterhin, an welche Adressen das Postfach versendet werden kann.

admin-senders-locked = Für dieses Postfach ist eine übergeordnete Richtlinie gesperrt. Es gilt vor Postfachüberschreibungen.

admin-senders-mode = Postfachrichtlinie

admin-senders-mode-inherit = Server- oder Domänenrichtlinie erben

admin-senders-mode-restrict = Beschränken Sie sich auf übereinstimmende Regeln

admin-senders-mode-upstream = Nur Upstream-Senden als folgen

admin-senders-native-required = Dieses Postfach verwendet ein Proxykonto. Konfigurieren Sie Absenderbeschränkungen für seine Domäne oder für den Server in den Einstellungen.

admin-senders-pattern-help = Ein Ausdruck pro Zeile, bei dem die Groß-/Kleinschreibung nicht berücksichtigt wird. Sie muss mit der vollständigen Absenderadresse übereinstimmen, zum Beispiel billing[0-9]+@example[.]org.

admin-senders-patterns = Reguläre Ausdrücke

admin-senders-preset-domain = Fügen Sie diese Postfachdomäne hinzu

admin-senders-preset-mailbox = Fügen Sie diese Postfachadresse hinzu

admin-senders-preset-plus = Fügen Sie die Plus-Tags dieses Postfachs hinzu

admin-senders-reset = Änderungen zurücksetzen

admin-senders-review = Überprüfen und speichern

admin-senders-saved = Absenderrichtlinie gespeichert.

admin-senders-source-admin-user = Postfachüberschreibung

admin-senders-source-default = Integrierte Standardeinstellung

admin-senders-source-domain = Domänenrichtlinie

admin-senders-source-global = Serverrichtlinie

admin-senders-source-managed = Verwaltete Richtlinie

admin-senders-test = Testen Sie eine Absenderadresse

admin-senders-test-address = Beispiel einer Absenderadresse

admin-senders-test-fail = Entspricht nicht den vorgeschlagenen Einschränkungen.

admin-senders-test-help = Der Server überprüft Ihre nicht gespeicherten Regeln. Eine Übereinstimmung erfüllt eine beliebige Regel. Der E-Mail-Anbieter prüft weiterhin die Berechtigung „Senden als“, wenn E-Mails gesendet werden.

admin-senders-test-pass = Entspricht den vorgeschlagenen Einschränkungen.

admin-senders-testing = Adresse wird überprüft…

admin-senders-too-many = Jede Liste kann bis zu 64 Regeln enthalten.

admin-user-tab-senders = Absenderbeschränkungen
