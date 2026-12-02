# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Compliance
compliance-title = Compliance
compliance-intro = Controles voor gegevensbescherming op één plek: gegevensverzoeken, cookietoestemming, bewaartermijnen en de registers die u bijhoudt. Elk tabblad beschrijft wat kan worden ingesteld; of een configuratie aan een bepaalde wet voldoet, beoordeelt de beheerder.
compliance-card-data-requests = Exporteer en wis de gegevens van een gebruiker op verzoek, met een registratie van elk verzoek.
compliance-card-cookies = Cookie-overzicht, categorieën, toestemmingsbanner en toestemmingslogboek.
compliance-card-retention = Hoelang elk archief gegevens bewaart, de dagelijkse opschoning en logrotatie.
admin-crumb-data-requests = Gegevensverzoeken
admin-crumb-cookies = Cookies
admin-crumb-retention = Bewaartermijnen
admin-crumb-breaches = Datalekregister
admin-crumb-restrictions = Beperkingen
admin-crumb-processing-records = Verwerkingsregister
admin-crumb-dpia = Effectbeoordelingen
admin-crumb-erasure-coverage = Dekking van wissen
admin-crumb-encryption = Versleuteling
admin-nav-restrictions = Beperkingen
admin-nav-consents = Toestemmingen
admin-crumb-consents = Toestemmingen
compliance-card-restrictions = Accounts waarvan de verwerking is gepauzeerd; toepassen en opheffen met opgave van een reden.
compliance-card-consents = Toestemming per doel, intrekkingspercentage, rechtsgrond en export van het toestemmingsregister.
compliance-tab-policy = Beleid
compliance-tab-processing-records = Verwerkingsregister
compliance-tab-dpia = Effectbeoordelingen
compliance-card-policy = Privacy- en cookiebeleid gegenereerd uit uw configuratie, met versiegeschiedenis.
compliance-card-processing-records = Verwerkingsactiviteiten, ontvangers en subverwerkers, exporteerbaar.
compliance-card-dpia = Register van gegevensbeschermingseffectbeoordelingen met risicoscore en beoordelingsdatum.
compliance-status-policy-missing = { $count } velden van de beheerder nog leeg
compliance-status-policy-pending = { $count } wijzigingen nog niet in een versie
compliance-status-policy-ok = Versie { $version } is actueel
compliance-status-records = { $activities } activiteiten, { $processors } ontvangers
compliance-status-dpia-due = { $count } beoordelingen moeten worden herzien
compliance-status-dpia-suggested = { $count } beoordelingen voorgesteld
compliance-status-dpia = { $count } beoordelingen
compliance-cancel = Annuleren
compliance-close = Sluiten
compliance-policy-intro = Het privacybeleid en het cookiebeleid worden opgesteld op basis van de huidige instellingen, het cookie-overzicht, de bewaartermijnen en de klassen uitgaand verkeer. U kunt de tekst van elke sectie per taal vervangen. De tekst beschrijft hoe deze server is geconfigureerd; of dat aan een bepaalde wet voldoet, beoordeelt u zelf.
compliance-policy-status = Status
compliance-policy-none = Er is nog geen versie vastgelegd.
compliance-policy-version = Versie { $version }, vastgelegd op { $date }
compliance-policy-pending = { $count } instellingen gewijzigd sinds de huidige versie:
compliance-policy-publish = Nieuwe versie publiceren
compliance-policy-open = Openbare pagina openen
compliance-policy-md = Markdown downloaden
compliance-policy-published = Versie { $version } gepubliceerd.
compliance-policy-unchanged = Er is niets gewijzigd sinds de huidige versie.
compliance-policy-required = Velden van de beheerder
compliance-policy-required-note = Het beleid kan deze gegevens niet zelf invullen. Zolang ze leeg zijn, toont de openbare pagina een tijdelijke aanduiding.
compliance-policy-required-ok = Alle verplichte velden van de beheerder zijn ingevuld.
compliance-policy-options = Publicatieopties
compliance-policy-preview = Voorbeeld en aanpassingen
compliance-policy-preview-note = Het voorbeeld volgt de actuele configuratie. De openbare pagina toont de laatst vastgelegde versie.
compliance-policy-document = Document
compliance-policy-doc-privacy = Privacybeleid
compliance-policy-doc-cookies = Cookiebeleid
compliance-policy-language = Taal
compliance-policy-overridden = Aangepaste tekst
compliance-policy-needs = Vereist:
compliance-policy-override = Tekst vervangen
compliance-policy-override-label = Vervangende tekst voor deze taal
compliance-policy-override-save = Tekst opslaan
compliance-policy-override-remove = Gegenereerde tekst gebruiken
compliance-policy-history = Versiegeschiedenis
compliance-policy-history-row = Versie { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = automatisch vastgelegd
compliance-policy-kind-published = gepubliceerd
compliance-policy-first = Eerste versie.
compliance-records-intro = Activiteiten worden gegenereerd uit de configuratie (ze verdwijnen samen met de functie die ze beschrijven); voeg uw eigen toe voor verwerkingen die de server niet kan zien. Subverwerkers worden afgeleid uit de klassen uitgaand verkeer plus de partijen die u toevoegt.
compliance-records-activities = Verwerkingsactiviteiten
compliance-records-processors = Ontvangers en subverwerkers
compliance-records-processors-note = Klassen die derden bereiken wanneer de bijbehorende functie in gebruik is. Voeg de namen toe van de aanbieders die u gebruikt.
compliance-records-name = Naam
compliance-records-source = Bron
compliance-records-generated = Gegenereerd
compliance-records-custom = Door u toegevoegd
compliance-records-off = uit
compliance-records-actions = Acties
compliance-records-enabled = Opnemen in exports en in de weergave voor gebruikers
compliance-records-save = Opslaan
compliance-records-edit = Bewerken
compliance-records-delete = Verwijderen
compliance-records-add-activity = Activiteit toevoegen
compliance-records-add-processor = Subverwerker toevoegen
compliance-records-export-csv = CSV exporteren
compliance-records-export-json = JSON exporteren
compliance-records-export-html = HTML exporteren
compliance-records-field-purpose = Doel
compliance-records-field-legalBasis = Rechtsgrond
compliance-records-field-subjects = Categorieën personen
compliance-records-field-categories = Categorieën gegevens
compliance-records-field-recipients = Ontvangers
compliance-records-field-transfers = Doorgiften
compliance-records-field-retention = Bewaartermijn
compliance-records-field-security = Beveiligingsmaatregelen
compliance-records-field-location = Locatie
compliance-records-field-safeguards = Waarborgen
compliance-records-field-url = Link
compliance-records-field-notes = Notities
compliance-dpia-intro = Leg een effectbeoordeling vast voor een functie of verwerkingsactiviteit: beschrijf deze, geef elk risico een score naar waarschijnlijkheid en ernst, noteer wat het vermindert en volg de herziening. Dit register legt uw beoordeling vast; het bepaalt niet of er een vereist is.
compliance-dpia-suggested = Voorgestelde beoordelingen
compliance-dpia-suggested-note = Deze functies staan aan en hebben geen beoordeling in het register.
compliance-dpia-start = Beginnen met sjabloon
compliance-dpia-feature-assistant = AI-assistent
compliance-dpia-feature-openTracking = Openingen bijhouden
compliance-dpia-feature-analytics = Analyse
compliance-dpia-register = Register
compliance-dpia-empty = Nog geen beoordelingen.
compliance-dpia-title = Titel
compliance-dpia-status = Status
compliance-dpia-version = Versie
compliance-dpia-review-date = Beoordelingsdatum
compliance-dpia-due = Herziening vereist
compliance-dpia-overdue = Verlopen
compliance-dpia-new = Nieuwe beoordeling
compliance-dpia-template = Sjabloon
compliance-dpia-create = Aanmaken
compliance-dpia-saved = Opgeslagen.
compliance-dpia-status-draft = Concept
compliance-dpia-status-review = In beoordeling
compliance-dpia-status-approved = Goedgekeurd
compliance-dpia-status-needs-prior-consultation = Voorafgaande raadpleging vereist
compliance-dpia-template-generic = Algemeen
compliance-dpia-template-assistant = AI-assistent
compliance-dpia-template-email-tracking = E-mailtracking
compliance-dpia-template-large-scale-monitoring = Grootschalige monitoring
compliance-dpia-template-new-processor = Nieuwe verwerker
compliance-dpia-field-description = Beschrijving van de verwerking
compliance-dpia-field-purposes = Doeleinden
compliance-dpia-field-necessity = Noodzaak
compliance-dpia-field-proportionality = Evenredigheid
compliance-dpia-field-mitigations = Algemene beperkende maatregelen
compliance-dpia-field-dpoOpinion = Advies van de functionaris voor gegevensbescherming
compliance-dpia-field-consultation = Raadpleging (geraadpleegde personen, toezichthouder)
compliance-dpia-field-notes = Notities
compliance-dpia-risks = Risico's
compliance-dpia-matrix = Risicomatrix, risiconummers naar waarschijnlijkheid en ernst
compliance-dpia-risk = Risico
compliance-dpia-risk-description = Risicobeschrijving
compliance-dpia-likelihood = Waarschijnlijkheid
compliance-dpia-severity = Ernst
compliance-dpia-score = Score
compliance-dpia-mitigations = Beperkende maatregelen
compliance-dpia-residual-likelihood = Resterende waarschijnlijkheid
compliance-dpia-residual-severity = Resterende ernst
compliance-dpia-residual = Restrisico
compliance-dpia-add-risk = Risico toevoegen
compliance-dpia-level-low = laag
compliance-dpia-level-medium = gemiddeld
compliance-dpia-level-high = hoog
compliance-dpia-level-veryHigh = zeer hoog
compliance-dpia-attachments = Bijlagen (links of tekst)
compliance-dpia-link-label = Label
compliance-dpia-link-url = Link
compliance-dpia-link-text = Tekst
compliance-dpia-add-link = Bijlage toevoegen
compliance-dpia-history-row = Versie { $version }: { $status } door { $by }, { $date }
compliance-dpia-export-html = HTML exporteren
compliance-dpia-export-json = JSON exporteren
compliance-card-breaches = Leg datalekken vast, volg de meldtermijn en bereid de melding aan de toezichthouder en het bericht aan de getroffenen voor.
admin-nav-breaches = Datalekregister
compliance-card-encryption = Wat in rust is versleuteld, hoe dat is gecontroleerd, de databasesleutel en een controle die u zelf kunt uitvoeren.

compliance-record-guide-step-0 = Beschrijf het record

compliance-record-guide-step-1 = Documenteren de details

compliance-record-guide-step-2 = Review en Save

compliance-record-guide-activity-0 = Beschrijf een verwerkingsactiviteit en waarom uw organisatie het uitvoert.

compliance-record-guide-activity-1 = Record welke gegevens u verwerkt, waar het gaat en hoe lang u het behoudt. Gebruik de werkelijke beleidsmaatregelen van uw organisatie.

compliance-record-guide-activity-2 = Controleer de activiteit voordat u deze toevoegt aan het register. Blank-veldjes worden weergegeven als dashes.

compliance-record-guide-processor-0 = Identificeer de aanbieder en de dienst die hij voor uw organisatie verricht.

compliance-record-guide-processor-1 = Documenteren de beveiligingen en koppelen naar de relevante voorwaarden of privacy documentatie van de aanbieder.

compliance-record-guide-processor-2 = Controleer de details van de provider voordat u deze toevoegt aan het register. Blank-veldjes worden weergegeven als schijven.

compliance-record-guide-name-activity = Gebruik een specifieke titel, zoals de levering van nieuwsbrieven.

compliance-record-guide-name-processor = Voer de juridische of geregistreerde naam van de aanbieder in.

compliance-record-guide-field-purpose = Verduidelijk waarom de verwerking nodig is of wat de provider doet.

compliance-record-guide-field-legalBasis = De juridische basis die uw organisatie heeft opgericht voor deze activiteit.

compliance-record-guide-field-subjects = Lijst de groepen van mensen die getroffen zijn, zoals werknemers of abonnees.

compliance-record-guide-field-categories = Verwijder de typen van persoonsgegevens die betrokken zijn, zoals e-mailadressen of account-identificatoren.

compliance-record-guide-field-recipients = Identificeer de teams of externe organisaties die de gegevens ontvangen.

compliance-record-guide-field-transfers = Beschrijft alle internationale overdrachten en de toepasselijke waarborgen.

compliance-record-guide-field-retention = Geef een retentieperiode of het evenement dat verwijdering veroorzaakt.

compliance-record-guide-field-security = Beschrijf maatregelen zoals toegangscontrole, encryptie en auditlogging.

compliance-record-guide-field-location = Lijst waar de aanbieder de gegevens verwerkt of opslaat.

compliance-record-guide-field-safeguards = Verwijder de contractuele en technische beveiligingen die u hebt gecontroleerd.

compliance-record-guide-field-url = Een link naar de relevante documentatie of voorwaarden van de aanbieder te verstrekken.

compliance-record-guide-field-notes = Voeg context toe voor toekomstige beoordelingen, zoals de eigenaar of beoordelingsdatum.
