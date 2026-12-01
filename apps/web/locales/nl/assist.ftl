# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: nl · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = AI-assistent
assist-heading = AI-assistent
assist-transcript-label = Gesprek met de AI-assistent
assist-proposed-action = Voorgestelde actie
assist-outbox-note = Hiermee wordt een bericht in uw Outbox geplaatst. Er wordt niets verzonden totdat u het daar bevestigt.
assist-review-outbox = Bekijken in Outbox
assist-review = Bekijken
assist-empty = Vraag de AI-assistent om samen te vatten, op te stellen of dingen te zoeken. De assistent kan acties voorstellen, maar u bevestigt ze altijd zelf.
assist-error = De AI-assistent kon nu niet reageren.
assist-input-label = Bericht aan de AI-assistent
assist-input-placeholder = Vraag het de AI-assistent…
assist-thinking = Bezig met nadenken…
assist-ask = Vragen

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Schrijfhulp
assist-proofread-subject = Onderwerp nakijken
assist-apply-subject = Op onderwerp toepassen
assist-composer-toolbar = Schrijftools
assist-tool-grammar = Grammatica verbeteren
assist-tool-rewrite = Herschrijven
assist-tool-tone = Toon aanpassen
assist-tool-translate = Vertalen
assist-toolarg-tone = Toon
assist-toolarg-translate = Taal
assist-tone-neutral = Neutraal
assist-tone-friendly = Vriendelijk
assist-tone-formal = Formeel
assist-tone-concise = Beknopt
assist-tone-assertive = Stellig
assist-busy = { $label }…
assist-composer-empty-error = Schrijf eerst iets.
assist-composer-error = De AI-assistent kon dat nu niet voltooien.
assist-composer-decrypted-withheld = Niet naar de AI-assistent verzonden: dit concept kan tekst uit een versleuteld bericht bevatten, en ontsleutelde inhoud mag niet worden verzonden.
assist-suggested-edit = Voorgestelde wijziging
assist-apply-draft = Toepassen op concept
assist-discard = Negeren

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Voorgestelde labels
assist-apply-auto = Automatisch toepassen
assist-apply-label = { $label } toepassen
assist-remove-label = { $label } verwijderen
assist-apply = Toepassen
assist-undo = Ongedaan maken

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Ingedrukt houden om te dicteren
assist-dictate-stop = Dicteren stoppen
assist-dictate-hold-text = Ingedrukt houden om te dicteren
assist-dictate-listening = ● Luisteren…
assist-dictate-endpoint-note = Audio wordt omgezet naar tekst door het endpoint van uw AI-assistent.
assist-dictate-err = Fout bij dicteren.
assist-transcribe-err = De audio kon niet worden omgezet naar tekst.
assist-mic-err = Microfoon niet beschikbaar.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Semantisch zoeken
assist-semantic-note = De zoektekst wordt naar het endpoint van uw AI-assistent gestuurd om op betekenis te rangschikken.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Wat dit apparaat kan verlaten
assist-left-1 = de geselecteerde berichttekst (onderwerp + inhoud) voor de gekozen functie
assist-left-2 = de endpointhost waarnaar die is verzonden
assist-left-3 = nooit: end-to-end versleutelde inhoud (standaard uitgesloten)
assist-left-4 = nooit: bijlagen (standaard uitgesloten)
assist-left-5 = nooit: uw inloggegevens of andere accounts
assist-disclosure-off = De AI-assistent staat uit. Er verlaat geen berichtinhoud dit apparaat.
assist-disclosure-sentence = Wanneer u een tool van de AI-assistent gebruikt, wordt de geselecteerde berichttekst via de server doorgestuurd naar { $host }. { $excl } Verzenden gebeurt nooit automatisch — u bevestigt altijd voordat er iets uw Outbox verlaat.
assist-disclosure-excl-one = Er wordt nooit { $a } verzonden.
assist-disclosure-excl-two = Er wordt nooit { $a } of { $b } verzonden.
assist-disclosure-admin-allowed = Uw beheerder heeft toegestaan dat versleutelde inhoud en bijlagen worden verzonden.
assist-disclosure-autotag = Automatisch labelen staat aan: telkens wanneer u een bericht opent, worden het onderwerp en de voorvertoning naar { $host } verzonden om labels voor te stellen, zonder dat u iets selecteert.
assist-excluded-e2ee = end-to-end versleutelde inhoud
assist-excluded-attachments = bijlagen

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# -- Machine translation (2026-11): added to match en ---------------------
