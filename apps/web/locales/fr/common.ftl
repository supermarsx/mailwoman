# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: common. Source: ../en/common.ftl

# -- Generic actions ---------------------------------------------------------
common-ok = OK
common-cancel = Annuler
common-close = Fermer
common-save = Enregistrer
common-delete = Supprimer
common-remove = Retirer
common-edit = Modifier
common-add = Ajouter
common-back = Retour
common-next = Suivant
common-done = Terminé
common-apply = Appliquer
common-confirm = Confirmer
common-retry = Réessayer
common-contact-administrator = Si le problème persiste, contactez votre administrateur.
common-shell-not-configured = Cette application n’a pas été configurée pour un serveur. Contactez votre administrateur.
common-copy = Copier
common-search = Rechercher
common-more = Plus
common-yes = Oui
common-no = Non

# -- Generic states ----------------------------------------------------------
common-loading = Chargement…
common-saving = Enregistrement…
common-empty = Rien pour l’instant
common-error = Une erreur s’est produite
common-error-network = Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.
common-offline = Vous êtes hors ligne

# -- Connection banner (realtime/ConnectionToast.tsx). Shown for a signed-in
#    session only; mounted in the app shell, so it rides the entry bundle. ------
common-conn-connecting = Connexion…
common-conn-degraded = Mises à jour en temps réel suspendues — reconnexion
common-conn-offline = Vous êtes hors ligne — les modifications seront synchronisées à la reconnexion
common-conn-auth-expired = Votre session a expiré — veuillez vous reconnecter
common-conn-reconnect = Se reconnecter
common-conn-sign-in-again = Se reconnecter
common-conn-reconnected = Reconnecté

# -- New-mail notification (App.tsx). The native desktop or mobile notification
#    shown while the app is in the background; the body is the message subject. --
common-notify-new-message = Nouveau message
common-notify-no-subject = (sans objet)

# -- Generic labels ----------------------------------------------------------
common-required = Obligatoire
common-optional = Facultatif

# -- Narrow-viewport shell (the top bar renders with the entry bundle, before
#    any module catalog has loaded) -------------------------------------------
common-nav-open = Ouvrir les dossiers et applications
common-nav-close = Fermer les dossiers et applications

# -- Attachments (global, cross-account view; rides the entry bundle so the
#    account-wide attachments screen needs no extra catalog fetch) ------------
common-attach-title = Pièces jointes
common-attach-search = Rechercher des pièces jointes
common-attach-search-placeholder = filename:rapport type:pdf larger:1mb from:alice
common-attach-filter-type = Filtrer par type
common-attach-loading = Chargement des pièces jointes…
common-attach-empty = Aucune pièce jointe ne correspond.
common-attach-cat-all = toutes
common-attach-cat-image = image
common-attach-cat-pdf = pdf
common-attach-cat-text = texte
common-attach-cat-audio = audio
common-attach-cat-video = vidéo
common-attach-cat-other = autre

# -- Password fields (components/PasswordInput.tsx): the button at the end of
common-password-show = Afficher le mot de passe
common-password-hide = Masquer le mot de passe

# -- App modules: the nav-rail names of the modules beside mail (shell/modules.ts)
common-module-mail = Courrier
common-module-calendar = Agenda
common-module-tasks = Tâches
common-module-notes = Notes
common-module-contacts = Contacts
common-module-keys = Clés

# -- Attachment viewers (viewers/): the in-app preview of one attachment and the
common-viewer-loading = Chargement de la visionneuse…
common-viewer-loading-audio = Chargement de l’audio…
common-viewer-loading-image = Chargement de l’image…
common-viewer-loading-video = Chargement de la vidéo…
common-viewer-rendering-pdf = Rendu du PDF…
common-viewer-pdf-failed = Impossible d’afficher ce PDF.
common-viewer-no-preview = Aucun aperçu intégré pour ce type de fichier.
common-viewer-unknown-type = type inconnu
common-viewer-download = Télécharger
common-viewer-attachments = Pièces jointes

# -- Machine translation (2026-11): added to match en ---------------------
common-retrying = Nouvelle tentative…
common-waiting-online = En attente d’une connexion…
common-failure-offline = Vous êtes hors ligne. Reconnectez-vous, puis réessayez.
common-failure-network = Le serveur est injoignable.
common-failure-server = Le serveur n’a pas répondu à temps.
common-failure-rate = Trop de requêtes en peu de temps. Patientez un instant, puis réessayez.
common-failure-conflict = Cet élément a été modifié ailleurs en même temps. Rechargez, puis réessayez.
common-failure-account = Le compte connecté a changé. Rechargez la page.
common-failure-linked = Indisponible tant qu’une boîte aux lettres liée est ouverte.
common-failure-refused = Le serveur a refusé la modification.
common-new-version = Une nouvelle version de Mailwoman est disponible. Si vous fermez ce message, il vous sera rappelé dans une heure.
common-new-version-reload = Recharger maintenant
common-toast-close = Fermer la notification
common-toast-seconds = { $seconds } s
common-attach-refresh = Actualiser les pièces jointes
common-attach-open-message = Ouvrir le message contenant cette pièce jointe
common-attach-page-filter-note = Les filtres s’appliquent à cette page. Utilisez Suivant pour parcourir les messages plus anciens avec pièces jointes.
common-attach-pages = Pages de pièces jointes
common-attach-previous = Précédent
common-attach-next = Suivant
common-attach-page = Page { $page }
common-attach-column-name = Fichier
common-attach-column-type = Type
common-attach-column-size = Taille
common-attach-column-sender = Expéditeur
common-attach-column-subject = Objet
common-attach-column-date = Reçu
common-pdf-preview = Aperçu PDF
common-pdf-link-title = Ouvrir le lien de ce PDF ?
common-pdf-link-help = La destination s’ouvre dans un nouvel onglet, en dehors de Mailwoman.
common-pdf-link-open = Ouvrir le lien
common-open-event = Ouvrir l’événement
common-message-preview-too-large = L’aperçu des pièces jointes de type message est limité à 4 Mio. Vous pouvez toujours télécharger la pièce jointe d’origine.
common-message-preview-failed = L’aperçu de cette pièce jointe de type message est impossible. Le fichier n’est peut-être pas pris en charge ou est endommagé, ou le service d’aperçu est indisponible. Vous pouvez toujours télécharger l’original.
common-message-preview-attachments = Fichiers contenus dans ce message
common-message-preview-download = Télécharger le fichier
common-message-preview-size-bytes = { $count } octets
common-attach-cat-message = Messages / pièces jointes Outlook
common-error-retry-help = Cette section est temporairement indisponible. Réessayez pour la recharger.
common-error-network-help = Vérifiez votre connexion, puis réessayez. Le serveur est peut-être temporairement indisponible.
common-error-page = Cette page n’a pas pu se charger
common-error-page-help = Une ressource de la page n’a pas pu être téléchargée. Réessayez. Si le problème persiste, rechargez l’application pour obtenir la dernière version.
common-reload-app = Recharger l’application
common-new-version-reloading = Une nouvelle version est disponible, rechargement…
common-attach-account-changed = Le compte a changé pendant le chargement des pièces jointes. Rouvrez les pièces jointes pour le compte actuel.
common-attach-search-account = Rechercher dans tout le compte
common-attach-scanning =
    Searching all attachments… { $count ->
        [one] 1 fichier trouvé
       *[other] { $count } Fichiers trouvés
    }
common-attach-scan-cancelled =
    Search cancelled · { $count ->
        [one] 1 fichier trouvé. les résultats sont incomplets.
       *[other] { $count } Les résultats sont incomplets.
    }
common-attach-scan-incomplete = Recherche interrompue · { $count } fichiers trouvés. Relancez la recherche pour parcourir tout le compte.
common-attach-scan-limited = Affichage des 1 000 premiers fichiers correspondants. Affinez vos filtres pour trouver des fichiers plus précis.
common-attach-scan-complete =
    Search complete · { $count ->
        [one] 1 fichier trouvé
       *[other] { $count } Fichiers trouvés
    }
common-attach-browse-pages = Parcourir les pages
common-attach-cancel-search = Annuler la recherche
multiselect-selected = Sélectionné : { $label }
multiselect-remove = Supprimer { $label }
multiselect-no-match = Aucune option correspondante
common-notification-permission-title = Autoriser les notifications ?
common-notification-permission-help = Soyez averti des nouveaux messages sur cet appareil. Vous pouvez modifier ce réglage dans les paramètres.
common-notification-permission-allow = Autoriser les notifications
common-notification-permission-later = Pas maintenant
common-notification-permission-error = Les notifications n’ont pas pu être activées. Vérifiez les autorisations et les paramètres de notification, puis réessayez.
common-notifications-enabled = Notifications activées sur cet appareil.

# -- Machine translation (2026-11): added to match en ---------------------
multiselect-count = { $count ->
    [one] 1 sélectionné
   *[other] { $count } sélectionnés
}

# -- Machine translation (2026-11): added to match en ---------------------
common-rate-limited = Le serveur est occupé. Patientez quelques secondes, puis réessayez.

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
combobox-empty = Aucune correspondance

combobox-toggle = Afficher les options pour { $label }

common-attach-cat-archive = Archives

common-attach-cat-document = Documents

common-attach-cat-spreadsheet = Feuilles de calcul

common-conn-reconnecting = Reconnexion…

common-viewer-pdf-details = Détails techniques

common-viewer-pdf-details-help = Incluez ces lignes lorsque vous signalez le problème. Ils ne contiennent aucun contenu de document.

timezone-group-other = Autre

timezone-use-browser = Utiliser le fuseau horaire du navigateur ({ $zone })

common-context-actions = Actions pour { $name }
common-open = Ouvrir
common-new = Nouvel élément
common-refresh = Actualiser
common-duplicate = Dupliquer
common-copy-fingerprint = Copier l’empreinte
common-export-public-key = Exporter la clé publique ou le certificat
common-context-show = Afficher
common-context-show-only = Afficher uniquement ce calendrier
common-context-color = Couleur
common-context-import = Importer
common-context-export = Exporter
common-context-pinned = Éléments épinglés
common-context-unpin = Désépingler
common-context-my-day = Ajouter à Ma journée
common-context-remove-my-day = Retirer de Ma journée
common-notify-new-count = Nouveaux messages : { $count }
common-network-internal = Réseau interne
common-module-notifications = Notifications
common-actions = Actions

attach-action-forward-files = Transférer les fichiers
attach-action-forward-messages = Transférer les messages associés
attach-action-delete-messages = Supprimer les messages associés
attach-action-locate = Localiser le message
attach-action-select = Sélectionner des pièces jointes

workspace-view-properties = Propriétés des vues
workspace-view-help = Choisissez la visibilité, les noms et les compteurs de la barre latérale. Les restrictions administratives restent applicables.
workspace-view-visibility = Visibilité
workspace-view-mode-visible = Toujours afficher
workspace-view-mode-hidden = Masquée
workspace-view-mode-notable = Si du contenu est à signaler
workspace-view-name = Nom affiché
workspace-view-count = Afficher le compteur
workspace-view-notable-notifications = Visible avec des notifications non lues.
workspace-view-notable-calendar = Visible avec des événements dans les sept prochains jours.
workspace-view-notable-tasks = Visible avec des tâches inachevées.
workspace-view-notable-notes = Visible avec des notes enregistrées.
workspace-view-notable-contacts = Visible avec des contacts.
workspace-view-notable-keys = Visible avec des clés enregistrées.
workspace-view-notable-attachments = Visible avec des pièces jointes.
workspace-view-notable-outbox = Visible avec des messages à envoyer.
workspace-view-notable-templates = Visible avec des modèles enregistrés.

common-conn-accounts = Connexions des boîtes mail
common-conn-account-online = À jour
common-conn-account-syncing = Synchronisation
common-conn-account-offline = Hors ligne
common-conn-account-degraded = Temporairement indisponible
common-conn-account-auth-expired = Connexion requise
common-conn-account-retry = Nouvelle tentative dans { $seconds } s
common-conn-account-recovered = { $account } : connexion rétablie
common-conn-offline-queued = Hors ligne — { $count } modifications en attente
common-conn-account-problem = { $account }: { $status }

common-conn-background-unavailable = Gardez Mailwoman ouvert pour synchroniser les modifications en attente sur cet appareil.

notification-center-action-success = { $action } · { $count }

common-loading-still = Cette page est toujours en cours de chargement. Veuillez patienter…

attach-action-open-split = Ouvrir en vue fractionnée
attach-action-forward-new = Transférer dans un nouvel email

common-conn-unstable = Connexion instable — déconnexions fréquentes. En attente d’une connexion stable.
common-conn-account-unstable = Connexion instable
common-conn-account-instability = La connexion à { $account } est instable et se reconnecte sans cesse.

# Error reporting controls must work even when a lazy page/catalog cannot load.
ce-copied = Copié
ce-copy = Copier les détails
ce-ref = Référence d'erreur
ce-status-failed = Rapport non envoyé
ce-status-off = Le rapport est désactivé
ce-status-pending = Envoi du rapport…
ce-status-reported = Signalé
ce-send = Envoyer le rapport
ce-send-retry = Réessayer l’envoi
ce-report-help = Les administrateurs peuvent retrouver les rapports envoyés dans Observabilité → Erreurs du client à l’aide de cette référence.
common-signed-out = Déconnexion réussie

common-toast-expand = Expansion de la notification

common-toast-collapse = Notification de défaillance

common-toast-count = { $count } Notifications

common-toast-dismiss-all = Tout ignorer

common-toast-dismiss-all-label = Démission de toutes les notifications

common-module-assistant = Assistant IA

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
common-message-preview-back = Retour au message

common-message-preview-date = Date

common-message-preview-file-failed = Ce fichier n'a pas pu être ouvert dans l'aperçu.

common-message-preview-from = De

common-message-preview-open-file = Ouvrir { $name }

common-message-preview-save-file = Télécharger { $name }

common-message-preview-show-formatted = Message formaté

common-message-preview-show-text = Texte brut

common-message-preview-to = À
