# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: security. Source: ../en/security.ftl

# -- Security panel: sections + empty states --------------------------------
security-panel-region = Sicherheitsdetails der Nachricht
security-section-auth = Authentifizierung
security-section-received = Zustellweg
security-section-signature = Signatur
security-section-attachments = Anhänge
security-section-warnings = Warnungen
security-section-controls = Absender-Steuerung
security-received-empty = Keine Received-Kette verfügbar.
security-attachments-empty = Keine Anhänge.
security-hop-unknown = unbekannt
security-unknown = unbekannt

# -- Authentication (DKIM/SPF/DMARC/ARC) results ----------------------------
security-auth-pass = bestanden
security-auth-fail = fehlgeschlagen
security-auth-none = nicht vorhanden
security-auth-neutral = neutral
security-auth-temperror = vorübergehender Fehler
security-auth-permerror = dauerhafter Fehler

security-detail-domain = Domain
security-detail-selector = Selektor
security-detail-policy = Richtlinie
security-detail-alignment = Ausrichtung
security-detail-chain-length = Kettenlänge
security-aligned = ausgerichtet
security-not-aligned = nicht ausgerichtet

# -- Signature / certificate ------------------------------------------------
security-sig-verified = Signatur verifiziert
security-sig-unverified-key = Signiert — Schlüssel des Unterzeichners nicht verifiziert
security-sig-invalid = Signatur ist ungültig
security-sig-none = Nicht signiert
security-chain-trusted = Vertrauenswürdige Kette
security-chain-untrusted = Nicht vertrauenswürdige Kette
security-chain-expired = Kette abgelaufen
security-chain-unknown = Kette unbekannt
security-revocation-good = Nicht widerrufen
security-revocation-revoked = Schlüssel widerrufen
security-revocation-unknown = Widerrufsstatus unbekannt
security-key-changed = Schlüssel des Unterzeichners hat sich seit dem letzten Mal geändert
security-fact-signer-key = Schlüssel des Unterzeichners
security-fact-algorithm = Algorithmus
security-fact-key-created = Schlüssel erstellt
security-fact-key-expires = Schlüssel läuft ab
security-fact-chain = Kette
security-fact-revocation = Widerruf
security-fact-key-change = Schlüsselwechsel

# -- Attachment risk --------------------------------------------------------
security-attach-none = Kein bekanntes Risiko
security-attach-macro = Enthält Makros
security-attach-executable = Ausführbare Datei
security-attach-encrypted-archive = Verschlüsseltes Archiv
security-attach-double-extension = Doppelte Dateiendung
security-attach-mismatch = Typ stimmt nicht überein (angegeben { $declared }, erkannt { $detected })

# -- Anomalies --------------------------------------------------------------
security-anomaly-replyToMismatch = Reply-To-Adresse weicht vom Absender ab
security-anomaly-envelopeFromDivergence = Envelope-Absender weicht von der From-Adresse ab
security-anomaly-messageIdDomainAnomaly = Domain der Message-ID passt nicht zum Absender
security-anomaly-dateSkew = Sendedatum scheint verschoben
security-anomaly-punycodeSender = Absender verwendet Punycode (mögliche Doppelgänger-Domain)
security-anomalies-detected = { $count ->
    [one] { $count } Auffälligkeit in den Kopfzeilen erkannt.
   *[other] { $count } Auffälligkeiten in den Kopfzeilen erkannt.
}

# -- Sender controls --------------------------------------------------------
security-control-block = Absender blockieren
security-control-silence = Absender stummschalten
security-control-ignore-conversation = Unterhaltung ignorieren
security-control-report-phishing = Phishing melden
security-control-report-junk = Junk melden
security-control-done-block = Absender blockiert
security-control-done-silence = Absender stummgeschaltet
security-control-done-ignore-conversation = Unterhaltung ignoriert
security-control-done-report-phishing = Als Phishing gemeldet
security-control-done-report-junk = Als Junk gemeldet

# ===========================================================================
# Zero-access storage
# ===========================================================================
security-za-title = Zero-Access-Speicherung
security-za-on = An
security-za-off = Aus
security-za-protects = Zero-Access hält die E-Mails dieses Kontos aus dem Suchindex des Servers heraus und hält daraus gewonnenen Text aus gemeinsamen Caches heraus. Beim Einschalten werden außerdem die gespeicherten Passwörter verknüpfter Postfächer gelöscht. An der Speicherung der E-Mails ändert sich nichts: Nachrichtentexte und Umschläge werden mit dem Schlüssel des Servers versiegelt, ob dieser Modus ein- oder ausgeschaltet ist, und der Server kann sie öffnen. Eine Kopie der Datenbank ist nur geschützt, wenn der Serverschlüssel getrennt von ihr aufbewahrt wird; bei einer Standardinstallation mit SQLite liegt die Schlüsseldatei neben der Datenbank.

security-za-server-sees-title = Was der Server weiterhin sieht
security-za-sees-1 = Nachrichtentexte und Umschläge — mit dem eigenen Schlüssel des Servers versiegelt, mit dem der Server sie öffnen kann.
security-za-sees-2 = E-Mails bei der Übertragung — der Server verbindet sich für Sie mit Ihrem E-Mail-Anbieter und verarbeitet jede Nachricht, die er abruft oder sendet.
security-za-sees-3 = Größen — die Größe jeder Nachricht und jedes Anhangs.
security-za-sees-4 = Zeitstempel — wann Zeilen geschrieben und aktualisiert werden.
security-za-sees-5 = Envelope-Routing-Metadaten, die zum Weiterleiten von IMAP/SMTP nötig sind — der Server verbindet sich weiterhin in Ihrem Namen mit Ihrem vorgelagerten E-Mail-Anbieter, daher laufen Verbindungsmetadaten und der zum Senden und Empfangen nötige Routing-Envelope über ihn.

security-za-active-server-caveat = Zero-Access schützt Ihre E-Mails NICHT vor dem Server oder vor dem, der ihn betreibt. Der Server hält den Schlüssel, mit dem gespeicherte E-Mails versiegelt werden; sein Betreiber, ein Angreifer, der in den Server eindringt, oder jeder mit einer Kopie der Datenbank und dem Serverschlüssel kann sie daher lesen. Der Server sitzt außerdem auf der laufenden Verbindung zu Ihrem E-Mail-Anbieter und könnte E-Mails beim Durchlaufen beobachten oder verändern. Wählen Sie Zero-Access, um dieses Konto aus dem Suchindex des Servers herauszuhalten; es ist keine Verschlüsselung, die der Server nicht lesen kann.

security-za-no-search-claim = Wenn Zero-Access eingeschaltet wird, entfernt der Server die Dokumente dieses Kontos aus seinem Suchindex und schreibt keine neuen, solange der Modus eingeschaltet bleibt. Es gibt keine serverseitige durchsuchbare Verschlüsselung, und dies wird auch nicht behauptet.

security-za-recovery-tradeoff = Beim Einschalten von Zero-Access wird auf diesem Gerät aus Ihrer Passphrase oder Ihrem Passkey ein Schlüssel erzeugt; der Server speichert nur eine verpackte Kopie und erhält den Schlüssel selbst nie. Gespeicherte E-Mails werden noch nicht mit diesem Schlüssel verschlüsselt, daher entscheidet der Schlüssel nicht darüber, wer Ihre E-Mails lesen kann. Bewahren Sie die Wiederherstellungsphrase offline auf: Wer sie hat, kann den Schlüssel neu erzeugen.

security-za-setup-key = Schlüssel einrichten
security-za-key-source = Schlüsselquelle
security-za-passphrase = Passphrase
security-za-passkey = Passkey (ohne Passwort)
security-za-passkey-unavailable = Passkeys sind in diesem Browser nicht verfügbar
security-za-passphrase-label = Zero-Access-Passphrase
security-za-enable = Zero-Access aktivieren
security-za-recovery-title = Wiederherstellungsphrase
security-za-recovery-heading = Wiederherstellungsphrase — jetzt offline sichern
security-za-recovery-note = Dies ist die einzige Kopie. Wer sie besitzt, kann Ihren Zero-Access-Schlüssel neu erzeugen. Gespeicherte E-Mails werden noch nicht mit diesem Schlüssel verschlüsselt.
security-za-disable-section = Zero-Access deaktivieren
security-za-disable-heading = Zero-Access ausschalten
security-za-disable-note = Der Server kann die E-Mails dieses Kontos wieder in seinen Suchindex aufnehmen. An der Speicherung ändert sich nichts: E-Mails bleiben in beiden Fällen mit dem Schlüssel des Servers versiegelt.
security-za-disable-btn = Zero-Access deaktivieren
security-za-err-passphrase-len = Verwenden Sie eine Passphrase mit mindestens 8 Zeichen
security-za-err-enable = Zero-Access konnte nicht aktiviert werden
security-za-err-disable = Zero-Access konnte nicht deaktiviert werden

# ===========================================================================
# Device pairing (QR + SAS)
# ===========================================================================
security-pair-title = Gerätekopplung
security-pair-heading = Gerät koppeln
security-pair-intro = Übertragen Sie Ihre Schlüssel auf ein anderes Gerät, ohne sie über den Server zu senden — er leitet nur einen undurchsichtigen versiegelten Umschlag weiter. Vergleichen Sie die sechs Wörter auf beiden Bildschirmen, bevor Sie der Kopplung vertrauen.
security-pair-role = Rolle bei der Kopplung
security-pair-new-role = Dies ist das neue Gerät
security-pair-existing-role = Von hier aus ein anderes Gerät koppeln
security-pair-show-qr = Kopplungs-QR-Code anzeigen
security-pair-scan = Scannen Sie dies auf Ihrem vorhandenen Gerät
security-pair-qr-label = QR-Code zur Gerätekopplung
security-pair-qr-default = Kopplungs-QR-Code
security-pair-copy-code = Oder kopieren Sie diesen Kopplungscode
security-pair-paste-envelope = Fügen Sie den versiegelten Umschlag vom anderen Gerät ein
security-pair-envelope-placeholder = Umschlag…
security-pair-envelope-label = Versiegelter Umschlag
security-pair-complete = Kopplung abschließen
security-pair-code-from-new = Kopplungscode vom neuen Gerät
security-pair-code-placeholder = Kopplungscode…
security-pair-code-label = Kopplungscode
security-pair-seal = Meine Schlüssel für dieses Gerät versiegeln
security-pair-envelope-out = Versiegelter Umschlag — fügen Sie ihn auf dem neuen Gerät ein
security-pair-compare = Vergleichen Sie diese Wörter auf beiden Geräten
security-pair-sas-label = Kurze Authentifizierungszeichenfolge
security-pair-match = Die Wörter stimmen überein
security-pair-abort = Sie unterscheiden sich — abbrechen
security-pair-confirmed = Kopplung bestätigt. Dieser Kanal ist authentifiziert.
security-pair-err-start = Kopplung konnte nicht gestartet werden
security-pair-err-complete = Kopplung konnte nicht abgeschlossen werden
security-pair-err-unlock = Entsperren Sie zuerst Zero-Access, um ein anderes Gerät zu koppeln
security-pair-err-seal = Der Root-Schlüssel konnte nicht versiegelt werden

# -- Machine translation (2026-11): added to match en ---------------------
security-stepup-title = Bestätigen Sie, dass Sie es sind
security-stepup-body = Bestätigen Sie Ihre Identität, um diese Aktion fortzusetzen. Die Bestätigung gilt fünf Minuten in dieser Sitzung.
security-stepup-password = Passwort
security-stepup-code = Authenticator-Code
security-stepup-confirm = Bestätigen und fortfahren
security-stepup-passkey = Passkey verwenden
security-stepup-cancel = Abbrechen
security-stepup-failed = Die Bestätigung ist fehlgeschlagen. Bitte versuchen Sie es erneut.
security-stepup-unavailable = Für diese Sitzung ist keine Bestätigungsmethode verfügbar.
security-center-title = Sicherheitscenter
security-center-history = Anmeldeverlauf
security-center-result = Ergebnis
security-center-all = Alle Ergebnisse
security-center-success = Erfolgreich
security-center-failure = Fehlgeschlagen
security-center-blocked = Blockiert
security-center-refresh = Aktualisieren
security-center-export = Verlauf exportieren
security-center-devices = Gemerkte Geräte
security-center-remember-help = Wenn Ihre Administration es erlaubt, merken Sie sich dieses Gerät nach der Überprüfung Ihrer Identität. Für sensible Änderungen ist weiterhin eine neue Überprüfung erforderlich.
security-center-label = Gerätename
security-center-remember = Dieses Gerät merken
security-center-revoke = Widerrufen
security-center-activity = Kontoaktivität
security-center-error = Die Sicherheitsinformationen konnten nicht geladen oder geändert werden. Möglicherweise hat Ihre Administration diese Aktion deaktiviert.
security-center-first-seen = Zuerst gesehen: { $when }
security-center-passkey-mode = Im Engine-Modus können Sie sich per Passkey ohne Passwort anmelden. Im Proxy-Modus verifizieren sie nach Ihrem Mail-Passwort einen zweiten Faktor.
security-stepup-recovery = Wiederherstellungscode (zusammen mit Ihrem Passwort, anstelle eines Authenticator-Codes)
security-center-signin = Anmeldung & Passkeys
security-center-sessions = Sitzungen & Zugriff
security-center-encryption = Verschlüsselung
signin-geo-title = Richtlinie für Anmeldeländer
signin-geo-help = Optional können neue Anmeldungen an Ihrem Konto aus Ländern abgelehnt werden, die Sie bisher nicht genutzt haben, oder aus jedem Land außerhalb Ihrer Liste erlaubter Länder. Die Funktion ist standardmäßig aus und betrifft nie bereits angemeldete Sitzungen. Erlaubte IPs und Länder bestehen diese Prüfung immer; Passwort und zweiter Faktor sind weiterhin erforderlich.
signin-geo-accuracy = Die Ländererkennung nutzt eine IP-Geolokalisierungsdatenbank, die falsch oder veraltet sein kann. VPNs, Mobilfunkanbieter, Proxys und Reisen können eine berechtigte Anmeldung blockieren oder eine ausländische durchlassen. Fügen Sie vertrauenswürdige IP-Adressen oder Länder zur Positivliste hinzu.
signin-geo-locked = Eine Administratorin oder ein Administrator steuert diese Einstellung für Ihr Konto.
signin-geo-mode = Richtlinie
signin-geo-mode-off = Aus
signin-geo-mode-block-unusual-countries = Länder blockieren, aus denen ich mich noch nicht angemeldet habe
signin-geo-mode-block-foreign-countries = Länder außerhalb meiner Liste erlaubter Länder blockieren
signin-geo-countries = Erlaubte Länder (zweistellige Codes, durch Kommas getrennt)
signin-geo-ips = Erlaubte IP-Adressen oder Netzwerke (eine pro Zeile)
signin-geo-current = Ihre aktuelle Adresse ist { $ip } (erkanntes Land: { $country }).
signin-geo-no-context = Ihre aktuelle Adresse konnte nicht ermittelt werden.
signin-geo-unknown-country = unbekannt
signin-geo-add-ip = Meine aktuelle IP hinzufügen
signin-geo-add-country = Mein aktuelles Land hinzufügen
signin-geo-save = Speichern
signin-geo-saved = Gespeichert.
signin-geo-invalid = Prüfen Sie die Ländercodes und IP-Adressen.
signin-geo-self-lockout = Dadurch würde die Anmeldung von Ihrer aktuellen Adresse oder Ihrem aktuellen Land blockiert. Fügen Sie zuerst Ihre aktuelle IP-Adresse oder Ihr Land zur Positivliste hinzu.
signin-geo-error = Die Richtlinie für Anmeldeländer konnte nicht gespeichert werden.
session-alerts-title = Sicherheitshinweise zu Sitzungen
session-alerts-help = Warnungen vor ungewöhnlicher Nutzung Ihrer angemeldeten Sitzungen. Jeder Hinweis zeigt, was der Server gesehen und was er getan hat.
session-alerts-none = Keine Sicherheitshinweise zu Sitzungen.
session-alerts-banner = { $count ->
    [one] Sie haben 1 ungelesenen Sicherheitshinweis zu Sitzungen.
   *[other] Sie haben { $count } ungelesene Sicherheitshinweise zu Sitzungen.
}
session-alerts-banner-review = Prüfen
session-alerts-kind-countryChange = Eine Sitzung wurde aus einem anderen Land verwendet ({ $from } nach { $to }).
session-alerts-kind-impossibleTravel = Eine Sitzung tauchte in einem anderen Land auf ({ $from } nach { $to }), schneller als eine Reise möglich wäre.
session-alerts-kind-concurrentUse = Eine Sitzung wurde gleichzeitig aus verschiedenen Ländern oder Netzwerken verwendet ({ $from } und { $to }).
session-alerts-kind-fingerprintMismatch = Eine Sitzung wurde von einem Browser oder Gerät verwendet, das nicht mit dem übereinstimmt, mit dem die Anmeldung erfolgte.
session-alerts-kind-rotationReuse = Eine alte Sitzungskennung wurde erneut vorgelegt, nachdem die Sitzung erneuert worden war.
session-alerts-action-alerted = Maßnahme: Sie wurden benachrichtigt.
session-alerts-action-step-up = Aktion: Die Sitzung wurde aufgefordert, Ihre Identität zu bestätigen.
session-alerts-action-revoked = Maßnahme: Die Sitzung wurde abgemeldet.
session-alerts-countries = Länder: { $from } nach { $to }
session-alerts-unknown-country = unbekannt
session-alerts-session = Sitzung { $id }
session-alerts-caveat = Die Ländererkennung kann ungenau sein; VPNs und Mobilfunknetze können falsche Wechsel verursachen.
session-alerts-not-me = Das war ich nicht
session-alerts-dismiss = Ausblenden
session-alerts-dismiss-all = Alle ausblenden
session-alerts-revoked = Ihre anderen Sitzungen wurden abgemeldet. Ändern Sie jetzt Ihr Passwort im Abschnitt „Passwort“ unter Anmeldung & Passkeys.
session-alerts-error = Die Sicherheitshinweise zu Sitzungen konnten nicht aktualisiert werden.
session-alerts-prefs = Benachrichtigungseinstellungen
session-alerts-country = Warnen, wenn eine Sitzung aus einem neuen Land verwendet wird
session-alerts-country-help = Wenn die Administration das Stummschalten nicht erlaubt, warnt der Server weiterhin, auch wenn dies ausgeschaltet ist.
session-alerts-channels = Wo Warnungen eingehen sollen
session-alerts-channel-app = In der App
session-alerts-channel-email = In meinem Postfach
session-alerts-channel-both = In der App und in meinem Postfach
session-alerts-sensitivity = Empfindlichkeit
session-alerts-sensitivity-low = Niedrig: nur Standortbefunde, keine erzwungene Abmeldung
session-alerts-sensitivity-normal = Normal
session-alerts-sensitivity-high = Hoch: strengere Reiseprüfung, vergleicht auch Netzwerke
session-alerts-reset = Standardwerte der Administration verwenden
session-alerts-pref-error = Die Einstellung konnte nicht gespeichert werden.
signin-geo-history-title = Gesehene Länder
signin-geo-history-help = Die Länder, aus denen Sie sich erfolgreich angemeldet haben, werden { $days } Tage lang gespeichert. Der Modus „Ungewöhnliche Länder“ nutzt diese Liste. Gespeichert werden nur Ländercodes, Daten und Anzahlen, nie Adressen.
signin-geo-history-empty = Noch keine Länder erfasst.
signin-geo-history-entry = { $country }: erstmals { $first }, zuletzt { $last }, { $count } Anmeldungen
signin-geo-history-forget = Gesehene Länder vergessen
security-severity-info = Zur Information
security-severity-caution = Vorsicht
security-severity-suspicious = Verdächtig
security-explain-toggle = Was bedeutet das?
security-explain-label-checked = Was geprüft wurde
security-explain-label-legit = Häufige harmlose Ursachen
security-explain-label-risk = Worauf es hindeuten kann
security-explain-label-action = Empfohlene Maßnahme
security-explain-messageIdDomainAnomaly-severity = { security-severity-caution }
security-explain-messageIdDomainAnomaly-meaning = Die Domain nach dem @ im Message-ID-Header wurde mit der Domain der Von-Adresse verglichen. Sie unterscheiden sich.
security-explain-messageIdDomainAnomaly-legit = Mailinglisten, Marketing- und Newsletter-Plattformen, Weiterleitungsdienste, Unternehmens-Gateways und Webmail-Anbieter erzeugen die Message-ID oft mit ihrem eigenen Servernamen.
security-explain-messageIdDomainAnomaly-risk = Ein gefälschter Absender oder eine Nachricht, die von Software erstellt wurde, die nicht das eigene Mailsystem des Absenders ist. Für sich genommen ist dies ein schwaches Signal.
security-explain-messageIdDomainAnomaly-action = Sehen Sie sich die oben angezeigten SPF-, DKIM- und DMARC-Ergebnisse an. Wurden sie für die Domain des Absenders bestanden, ist dies sehr wahrscheinlich normal. Sind sie fehlgeschlagen oder fehlen sie, vermeiden Sie Links und Anhänge und bestätigen Sie die Nachricht beim Absender auf anderem Weg.
security-explain-replyToMismatch-severity = { security-severity-caution }
security-explain-replyToMismatch-meaning = Die Antwortadresse (Reply-To) wurde mit der Von-Adresse verglichen. Antworten würden an eine andere Adresse gehen.
security-explain-replyToMismatch-legit = Mailinglisten, Support-Desks, Assistenzen, die im Namen anderer schreiben, und Kontaktformulare setzen absichtlich ein anderes Reply-To.
security-explain-replyToMismatch-risk = Antworten werden an eine Adresse umgeleitet, die der Angreifer kontrolliert – ein häufiges Muster bei Identitätsbetrug und Rechnungsbetrug.
security-explain-replyToMismatch-action = Prüfen Sie die Reply-To-Adresse, bevor Sie antworten. Verlangt die Nachricht Geld, Zugangsdaten oder eine Änderung von Angaben, bestätigen Sie dies über einen Kanal, dem Sie bereits vertrauen.
security-explain-envelopeFromDivergence-severity = { security-severity-info }
security-explain-envelopeFromDivergence-meaning = Der Umschlagabsender (Return-Path), an den Unzustellbarkeitsmeldungen gehen, wurde mit der Von-Adresse verglichen. Sie unterscheiden sich.
security-explain-envelopeFromDivergence-legit = Massenversanddienste, Ticketsysteme und Mailinglisten nutzen ihre eigene Rücklaufadresse und zeigen im Von-Feld die Adresse Ihres Kontakts.
security-explain-envelopeFromDivergence-risk = Absenderfälschung, wenn auch SPF oder DMARC fehlschlägt. Für sich genommen ist dies häufig und meist harmlos.
security-explain-envelopeFromDivergence-action = Prüfen Sie, ob DMARC mit Alignment bestanden wurde. Wenn ja, ist keine Maßnahme nötig.
security-explain-dateSkew-severity = { security-severity-info }
security-explain-dateSkew-meaning = Der Date-Header wurde mit dem Zeitpunkt des Empfangs der Nachricht verglichen. Beide liegen weit auseinander.
security-explain-dateSkew-legit = Ein Absendercomputer mit falscher Uhr, eine Nachricht, die lange in einer Warteschlange lag oder wiederholt zugestellt wurde, oder ein zeitgesteuerter Versand.
security-explain-dateSkew-risk = Eine wiedereingespielte oder rückdatierte Nachricht. Das ist ungewöhnlich und für sich genommen selten schädlich.
security-explain-dateSkew-action = Gehen Sie mit zeitkritischen Anforderungen in der Nachricht vorsichtig um und bestätigen Sie sie, wenn sie wichtig sind.
security-explain-punycodeSender-severity = { security-severity-suspicious }
security-explain-punycodeSender-meaning = Die Absender-Domain enthält Punycode (ein xn--Label), mit dem nichtlateinische Zeichen in Domainnamen geschrieben werden.
security-explain-punycodeSender-legit = Echte Domains in Sprachen wie Arabisch, Chinesisch, Kyrillisch oder Portugiesisch mit Akzenten werden auf diese Weise kodiert.
security-explain-punycodeSender-risk = Eine täuschend ähnliche Domain, die Zeichen aus anderen Alphabeten mischt, um einer bekannten Marke oder Person zu ähneln.
security-explain-punycodeSender-action = Vergleichen Sie die Absender-Domain Zeichen für Zeichen mit der erwarteten. Klicken Sie keine Links an und öffnen Sie keine Anhänge, bevor Sie den Absender auf anderem Weg bestätigt haben, und melden Sie die Nachricht, falls sie nicht echt ist.
security-explain-auth-fail-severity = { security-severity-suspicious }
security-explain-auth-fail-meaning = Der empfangende Server hat diese Methode geprüft, und das Ergebnis stimmte nicht mit dem überein, was die Domain des Absenders veröffentlicht.
security-explain-auth-fail-legit = Weiterleitungen und Mailinglisten können SPF oder DKIM beeinträchtigen, und ein falsch konfigurierter Versanddienst kann bei beiden durchfallen.
security-explain-auth-fail-risk = Die Nachricht stammt möglicherweise nicht von dem angegebenen Absender oder wurde unterwegs verändert.
security-explain-auth-fail-action = Vertrauen Sie dem Absender aufgrund dieses Hinweises nicht. Vermeiden Sie Links und Anhänge und prüfen Sie über einen anderen Kanal.
security-explain-auth-permerror-severity = { security-severity-caution }
security-explain-auth-permerror-meaning = Die Prüfung konnte nicht abgeschlossen werden, weil der veröffentlichte Eintrag der Domain ungültig oder zu komplex ist.
security-explain-auth-permerror-legit = Ein Fehler in den DNS-Einträgen des Absenders.
security-explain-auth-permerror-risk = Nichts an der Nachricht selbst, aber die Domain des Absenders lässt sich nicht verifizieren.
security-explain-auth-permerror-action = Behandeln Sie dies wie ein fehlendes Ergebnis und prüfen Sie die anderen Methoden.
security-explain-auth-none-severity = { security-severity-info }
security-explain-auth-none-meaning = In den Nachrichtenheadern wurde kein Ergebnis für diese Methode gefunden.
security-explain-auth-none-legit = Die Domain des Absenders veröffentlicht diese Methode nicht, oder der empfangende Server protokolliert sie nicht.
security-explain-auth-none-risk = Die Domain bietet keine Möglichkeit, den Absender zu verifizieren; Fälschung lässt sich daher nicht ausschließen.
security-explain-auth-none-action = Stützen Sie sich auf die anderen Methoden und darauf, ob Sie diese Nachricht erwarten.
security-explain-auth-neutral-severity = { security-severity-info }
security-explain-auth-neutral-meaning = Die Domain hat einen Eintrag für diese Methode veröffentlicht, aber keine Aussage zu dieser Nachricht gemacht.
security-explain-auth-neutral-legit = Eine Domain, die ihre Richtlinie noch einrichtet.
security-explain-auth-neutral-risk = Wenig. Der Absender konnte weder bestätigt noch abgelehnt werden.
security-explain-auth-neutral-action = Stützen Sie sich auf die anderen Methoden und darauf, ob Sie diese Nachricht erwarten.
security-explain-auth-temperror-severity = { security-severity-info }
security-explain-auth-temperror-meaning = Die Prüfung konnte wegen eines vorübergehenden Problems nicht abgeschlossen werden, meist wegen einer fehlgeschlagenen DNS-Abfrage.
security-explain-auth-temperror-legit = Ein kurzer Ausfall des DNS beim Absender oder Empfänger.
security-explain-auth-temperror-risk = Nichts an der Nachricht selbst.
security-explain-auth-temperror-action = In der Regel ist keine Maßnahme nötig. Prüfen Sie später erneut, wenn die Nachricht wichtig ist.
breach-notice-heading = Mitteilung über eine Verletzung des Schutzes personenbezogener Daten
breach-notice-reference = Referenz { $reference }
breach-notice-ack = Zur Kenntnis genommen

session-evidence-ip = IP-Adresse
session-evidence-location = Standort
session-evidence-device = Gerätetyp
session-evidence-recognized = Geräteerkennung
session-evidence-browser = Browser
session-evidence-engine = Browser-Engine
session-evidence-os = Betriebssystem
session-evidence-client = Clienttyp
session-evidence-version = Clientversion
session-evidence-authentication = Authentifizierung
session-evidence-fingerprint = Gerätefingerabdruck
session-evidence-agent = User-Agent
session-evidence-unavailable = Nicht verfügbar
session-evidence-known = Erkanntes Gerät
session-evidence-new = Nicht erkanntes Gerät
session-evidence-technical = Technische Details
session-evidence-legacy = Für diesen älteren Hinweis wurden keine Gerätedetails aufgezeichnet.
session-evidence-help = Geräte- und Browserdetails stammen vom Client. Die Erkennung dient nur zur Information und beweist keine Sicherheit. Der Fingerabdruck ist eine kontospezifische Referenz, keine Hardwarekennung.
session-evidence-device-desktop = Computer
session-evidence-device-phone = Telefon
session-evidence-device-tablet = Tablet
session-evidence-device-unknown = Unbekanntes Gerät
session-evidence-client-browser = Webbrowser
session-alerts-kind-countryUnavailable = Das Land einer Sitzungsanfrage konnte nicht bestimmt werden.
session-alerts-kind-unknown = Ungewöhnliche Sitzungsaktivität muss geprüft werden.

notification-center-help = Wichtige Kontoaktivitäten und Updates prüfen. Ausblenden und Archivieren ordnen die Liste; Sicherheitsprobleme werden dadurch nicht behoben.
notification-center-active = Aktiv
notification-center-archived = Archiviert
notification-center-dismissed = Ausgeblendet
notification-center-type = Typ
notification-center-type-all = Alle Typen
notification-center-type-security = Sicherheit
notification-center-type-session = Sitzungswarnungen
notification-center-type-login = Anmeldungen
notification-center-type-update = App-Updates
notification-center-login = Erfolgreiche Anmeldung
notification-center-security = Kontosicherheitsaktivität
notification-center-newDevice = Anmeldung von einem nicht erkannten Gerät
notification-center-newCountry = Anmeldung aus einem neuen Land
notification-center-twoFactorChanged = Zwei-Faktor-Authentifizierung geändert
notification-center-delegateAdded = Die Freigabeberechtigungen des Postfachs wurden geändert
notification-center-linkedMailboxChanged = Verknüpfte Postfächer geändert
notification-center-forwardingAdded = Die Mailregeln oder Weiterleitungseinstellungen wurden geändert
notification-center-apiKeyCreated = API-Schlüssel erstellt
notification-center-error = Benachrichtigungen konnten nicht geladen oder aktualisiert werden. Bitte aktualisieren.
notification-center-empty = Keine Benachrichtigungen in dieser Ansicht.
notification-center-open = Zugehörige Aktion öffnen
notification-center-dismiss = Ausblenden
notification-center-archive = Archivieren
notification-center-restore = Wiederherstellen
