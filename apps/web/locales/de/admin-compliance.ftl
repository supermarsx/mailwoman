# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: de · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Compliance
compliance-title = Compliance
compliance-intro = Datenschutzkontrollen an einem Ort: Datenanfragen, Cookie-Einwilligung, Aufbewahrung und die Aufzeichnungen, die Sie führen. Jeder Tab beschreibt, was konfiguriert werden kann; ob eine Konfiguration ein bestimmtes Gesetz erfüllt, entscheidet der Betreiber.
compliance-card-data-requests = Daten eines Benutzers auf Anfrage exportieren und löschen, mit Protokoll jeder Anfrage.
compliance-card-cookies = Cookie-Inventar, Kategorien, Einwilligungsbanner und Einwilligungsprotokoll.
compliance-card-retention = Wie lange jeder Speicher Daten aufbewahrt, die tägliche Bereinigung und die Protokollrotation.
admin-crumb-data-requests = Datenanfragen
admin-crumb-cookies = Cookies
admin-crumb-retention = Aufbewahrung
admin-crumb-breaches = Verletzungsregister
admin-crumb-restrictions = Einschränkungen
admin-crumb-processing-records = Verarbeitungsverzeichnis
admin-crumb-dpia = Folgenabschätzungen
admin-crumb-erasure-coverage = Löschabdeckung
admin-crumb-encryption = Verschlüsselung
admin-nav-restrictions = Einschränkungen
admin-nav-consents = Einwilligungen
admin-crumb-consents = Einwilligungen
compliance-card-restrictions = Konten, deren Verarbeitung pausiert ist; mit Begründung anwenden und aufheben.
compliance-card-consents = Einwilligung nach Zweck, Widerrufsquote, Rechtsgrundlage und Export des Einwilligungsprotokolls.
compliance-tab-policy = Richtlinie
compliance-tab-processing-records = Verarbeitungsverzeichnis
compliance-tab-dpia = Folgenabschätzungen
compliance-card-policy = Aus Ihrer Konfiguration erzeugte Datenschutz- und Cookie-Richtlinie, mit Versionsverlauf.
compliance-card-processing-records = Verarbeitungstätigkeiten, Empfänger und Unterauftragsverarbeiter, exportierbar.
compliance-card-dpia = Register der Datenschutz-Folgenabschätzungen mit Risikobewertung und Überprüfungsterminen.
compliance-status-policy-missing = { $count } Betreiberfelder noch leer
compliance-status-policy-pending = { $count } Änderungen noch nicht in einer Version
compliance-status-policy-ok = Version { $version } ist aktuell
compliance-status-records = { $activities } Tätigkeiten, { $processors } Empfänger
compliance-status-dpia-due = { $count } Abschätzungen zur Überprüfung fällig
compliance-status-dpia-suggested = { $count } Abschätzungen vorgeschlagen
compliance-status-dpia = { $count } Abschätzungen
compliance-cancel = Abbrechen
compliance-close = Schließen
compliance-policy-intro = Die Datenschutz- und die Cookie-Richtlinie werden aus den aktuellen Einstellungen, dem Cookie-Inventar, den Aufbewahrungsgrenzen und den ausgehenden Datenverkehrsklassen erstellt. Sie können den Text jedes Abschnitts pro Sprache ersetzen. Der Text beschreibt, wie dieser Server konfiguriert ist; ob er ein bestimmtes Gesetz erfüllt, entscheiden Sie.
compliance-policy-status = Status
compliance-policy-none = Es wurde noch keine Version erfasst.
compliance-policy-version = Version { $version }, erfasst am { $date }
compliance-policy-pending = { $count } Einstellungen seit der aktuellen Version geändert:
compliance-policy-publish = Neue Version veröffentlichen
compliance-policy-open = Öffentliche Seite öffnen
compliance-policy-md = Markdown herunterladen
compliance-policy-published = Version { $version } veröffentlicht.
compliance-policy-unchanged = Seit der aktuellen Version hat sich nichts geändert.
compliance-policy-required = Betreiberfelder
compliance-policy-required-note = Die Richtlinie kann diese Angaben nicht selbst bestimmen. Bis sie ausgefüllt sind, zeigt die öffentliche Seite einen Platzhalter.
compliance-policy-required-ok = Alle erforderlichen Betreiberfelder sind ausgefüllt.
compliance-policy-options = Veröffentlichungsoptionen
compliance-policy-preview = Vorschau und Überschreibungen
compliance-policy-preview-note = Die Vorschau folgt der aktuellen Konfiguration. Die öffentliche Seite zeigt die zuletzt erfasste Version.
compliance-policy-document = Dokument
compliance-policy-doc-privacy = Datenschutzrichtlinie
compliance-policy-doc-cookies = Cookie-Richtlinie
compliance-policy-language = Sprache
compliance-policy-overridden = Eigener Text
compliance-policy-needs = Benötigt:
compliance-policy-override = Text ersetzen
compliance-policy-override-label = Ersatztext für diese Sprache
compliance-policy-override-save = Text speichern
compliance-policy-override-remove = Erzeugten Text verwenden
compliance-policy-history = Versionsverlauf
compliance-policy-history-row = Version { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = automatisch erfasst
compliance-policy-kind-published = veröffentlicht
compliance-policy-first = Erste Version.
compliance-records-intro = Tätigkeiten werden aus der Konfiguration erzeugt (sie werden mit der Funktion, die sie beschreiben, abgeschaltet); fügen Sie eigene für Verarbeitungen hinzu, die der Server nicht sehen kann. Unterauftragsverarbeiter werden aus den ausgehenden Datenverkehrsklassen plus den von Ihnen hinzugefügten aufgelistet.
compliance-records-activities = Verarbeitungstätigkeiten
compliance-records-processors = Empfänger und Unterauftragsverarbeiter
compliance-records-processors-note = Klassen, die Dritte erreichen, wenn die entsprechende Funktion genutzt wird. Fügen Sie die Namen der Anbieter hinzu, die Sie nutzen.
compliance-records-name = Name
compliance-records-source = Quelle
compliance-records-generated = Erzeugt
compliance-records-custom = Von Ihnen hinzugefügt
compliance-records-off = aus
compliance-records-actions = Aktionen
compliance-records-enabled = In Exporte und die Benutzeransicht aufnehmen
compliance-records-save = Speichern
compliance-records-edit = Bearbeiten
compliance-records-delete = Löschen
compliance-records-add-activity = Tätigkeit hinzufügen
compliance-records-add-processor = Unterauftragsverarbeiter hinzufügen
compliance-records-export-csv = CSV exportieren
compliance-records-export-json = JSON exportieren
compliance-records-export-html = HTML exportieren
compliance-records-field-purpose = Zweck
compliance-records-field-legalBasis = Rechtsgrundlage
compliance-records-field-subjects = Kategorien betroffener Personen
compliance-records-field-categories = Datenkategorien
compliance-records-field-recipients = Empfänger
compliance-records-field-transfers = Übermittlungen
compliance-records-field-retention = Aufbewahrung
compliance-records-field-security = Sicherheitsmaßnahmen
compliance-records-field-location = Standort
compliance-records-field-safeguards = Garantien
compliance-records-field-url = Link
compliance-records-field-notes = Notizen
compliance-dpia-intro = Erfassen Sie eine Folgenabschätzung für eine Funktion oder Verarbeitungstätigkeit: beschreiben Sie sie, bewerten Sie jedes Risiko nach Wahrscheinlichkeit und Schwere, vermerken Sie, was es verringert, und verfolgen Sie die Überprüfung. Dieses Register hält Ihre Abschätzung fest; es entscheidet nicht, ob eine erforderlich ist.
compliance-dpia-suggested = Vorgeschlagene Abschätzungen
compliance-dpia-suggested-note = Diese Funktionen sind aktiviert und haben keine Abschätzung im Register.
compliance-dpia-start = Aus Vorlage beginnen
compliance-dpia-feature-assistant = KI-Assistent
compliance-dpia-feature-openTracking = Öffnungsverfolgung
compliance-dpia-feature-analytics = Analysen
compliance-dpia-register = Register
compliance-dpia-empty = Noch keine Abschätzungen.
compliance-dpia-title = Titel
compliance-dpia-status = Status
compliance-dpia-version = Version
compliance-dpia-review-date = Überprüfungsdatum
compliance-dpia-due = Überprüfung fällig
compliance-dpia-overdue = Überfällig
compliance-dpia-new = Neue Abschätzung
compliance-dpia-template = Vorlage
compliance-dpia-create = Erstellen
compliance-dpia-saved = Gespeichert.
compliance-dpia-status-draft = Entwurf
compliance-dpia-status-review = In Prüfung
compliance-dpia-status-approved = Genehmigt
compliance-dpia-status-needs-prior-consultation = Vorherige Konsultation erforderlich
compliance-dpia-template-generic = Allgemein
compliance-dpia-template-assistant = KI-Assistent
compliance-dpia-template-email-tracking = E-Mail-Tracking
compliance-dpia-template-large-scale-monitoring = Umfangreiche Überwachung
compliance-dpia-template-new-processor = Neuer Auftragsverarbeiter
compliance-dpia-field-description = Beschreibung der Verarbeitung
compliance-dpia-field-purposes = Zwecke
compliance-dpia-field-necessity = Erforderlichkeit
compliance-dpia-field-proportionality = Verhältnismäßigkeit
compliance-dpia-field-mitigations = Gesamtmaßnahmen zur Risikominderung
compliance-dpia-field-dpoOpinion = Stellungnahme des Datenschutzbeauftragten
compliance-dpia-field-consultation = Konsultation (befragte Personen, Aufsichtsbehörde)
compliance-dpia-field-notes = Notizen
compliance-dpia-risks = Risiken
compliance-dpia-matrix = Risikomatrix, Risikonummern nach Wahrscheinlichkeit und Schwere
compliance-dpia-risk = Risiko
compliance-dpia-risk-description = Risikobeschreibung
compliance-dpia-likelihood = Wahrscheinlichkeit
compliance-dpia-severity = Schwere
compliance-dpia-score = Wert
compliance-dpia-mitigations = Maßnahmen zur Risikominderung
compliance-dpia-residual-likelihood = Restwahrscheinlichkeit
compliance-dpia-residual-severity = Restschwere
compliance-dpia-residual = Restrisiko
compliance-dpia-add-risk = Risiko hinzufügen
compliance-dpia-level-low = niedrig
compliance-dpia-level-medium = mittel
compliance-dpia-level-high = hoch
compliance-dpia-level-veryHigh = sehr hoch
compliance-dpia-attachments = Anhänge (Links oder Text)
compliance-dpia-link-label = Bezeichnung
compliance-dpia-link-url = Link
compliance-dpia-link-text = Text
compliance-dpia-add-link = Anhang hinzufügen
compliance-dpia-history-row = Version { $version }: { $status } von { $by }, { $date }
compliance-dpia-export-html = HTML exportieren
compliance-dpia-export-json = JSON exportieren
compliance-card-breaches = Verletzungen des Schutzes personenbezogener Daten erfassen, die Meldefrist verfolgen und die Meldung an die Behörde sowie die Nachricht an die Betroffenen vorbereiten.
admin-nav-breaches = Verletzungsregister
compliance-card-encryption = Was im Ruhezustand verschlüsselt ist, wie das geprüft wurde, der Datenbankschlüssel und eine Prüfung, die Sie ausführen können.

compliance-record-guide-step-0 = Beschreiben Sie den Rekord

compliance-record-guide-step-1 = Dokumentieren Sie die Details

compliance-record-guide-step-2 = Überprüfen und speichern

compliance-record-guide-activity-0 = Beschreiben Sie eine Verarbeitung und warum Ihre Organisation es durchführt.

compliance-record-guide-activity-1 = Halten Sie fest, wessen Daten Sie verarbeiten, wohin sie übermittelt werden und wie lange Sie sie aufbewahren. Orientieren Sie sich an den geltenden Richtlinien Ihrer Organisation.

compliance-record-guide-activity-2 = Überprüfen Sie die Aktivität, bevor Sie sie in das Register hinzufügen. Blank-Fälte werden als Schaltflächen angezeigt.

compliance-record-guide-processor-0 = Identifizieren Sie den Anbieter und den Dienst, den er für Ihre Organisation ausführt.

compliance-record-guide-processor-1 = Dokumentieren Sie die Sicherheiten und verweisen Sie sich auf die relevanten Bedingungen oder die Datenschutzdokumentation des Anbieters.

compliance-record-guide-processor-2 = Überprüfen Sie die Angaben des Anbieters, bevor Sie sie in das Register hinzufügen.

compliance-record-guide-name-activity = Verwenden Sie einen bestimmten Titel, wie z. B. Newsletter-Sendung.

compliance-record-guide-name-processor = Geben Sie den gesetzlichen oder registrierten Namen des Anbieters ein.

compliance-record-guide-field-purpose = Erklären Sie, warum die Verarbeitung erforderlich ist oder was der Anbieter tut.

compliance-record-guide-field-legalBasis = Erzählen Sie die gesetzliche Grundlage, die Ihre Organisation für diese Aktivität errichtet hat.

compliance-record-guide-field-subjects = Liste der betroffenen Gruppen, wie z. B. Mitarbeiter oder Abonnenten.

compliance-record-guide-field-categories = Liste der Art der betroffenen personenbezogenen Daten, wie z. B. E-Mail-Adressen oder Konto-IDs.

compliance-record-guide-field-recipients = Identifizieren Sie die Teams oder externen Organisationen, die die Daten erhalten.

compliance-record-guide-field-transfers = Beschreiben Sie alle internationalen Übermittlungen und die geltenden Sicherheiten.

compliance-record-guide-field-retention = Geben Sie eine Aufbewahrungszeit oder das Ereignis, das die Löschung auslöst.

compliance-record-guide-field-security = Beschreiben Sie Maßnahmen wie Zugriffskontrolle, Verschlüsselung und Audit-Logging.

compliance-record-guide-field-location = Liste, wo der Anbieter die Daten verarbeitet oder speichert.

compliance-record-guide-field-safeguards = Erzählen Sie die vertraglichen und technischen Sicherheiten, die Sie überprüft haben.

compliance-record-guide-field-url = Angeben Sie einen Link zu den relevanten Anbieter-Dokumentationen oder Bedingungen.

compliance-record-guide-field-notes = Fügen Sie einen Kontext für zukünftige Bewertungen hinzu, wie zum Beispiel den Eigentümer oder die Bewertungsdatum.
