# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Pièces jointes
compose-attachments-summary-label = Résumé des pièces jointes
compose-attachments-summary =
    { $count ->
        [one] { $count } fichier
       *[other] { $count } fichiers
    } · { $size } sur { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } fichier
       *[other] { $count } fichiers
    } · au moins { $size } sur { $limit }
compose-attachments-summary-inline = Images dans le corps : { $count } ({ $size })
compose-attachments-limit-near = Proche de la limite de { $limit } par message.
compose-attachments-limit-over = Au-delà de la limite de { $limit } par message ; l’envoi sera refusé.
compose-attachments-row-over = Dépasse à lui seul la limite de { $limit } par message.
compose-attachments-size-unknown = taille inconnue
compose-attachments-selected = Sélection : { $count } · { $size }
compose-attachments-clear-selection = Effacer la sélection
compose-attachments-view-chips = Vue compacte
compose-attachments-view-list = Vue en liste

# Row controls.
compose-attachments-select-row = Sélectionner { $name }
compose-attachments-remove-row = Retirer { $name }
compose-attachments-row-menu = Actions pour { $name }
compose-attachments-list-menu = Actions de la liste des pièces jointes
compose-attachments-menu-label = Actions sur les pièces jointes

# Menu items.
compose-attachments-menu-open = Ouvrir
compose-attachments-menu-download = Télécharger
compose-attachments-menu-archive = Tout télécharger dans une archive
compose-attachments-menu-archive-cancel = Annuler le téléchargement
compose-attachments-menu-download-selected = Télécharger la sélection dans une archive
compose-attachments-menu-rename = Renommer…
compose-attachments-menu-replace = Remplacer le fichier…
compose-attachments-menu-copy-name = Copier le nom
compose-attachments-menu-copy-names = Copier les noms
compose-attachments-menu-move = Déplacer
compose-attachments-menu-move-selection = Déplacer la sélection
compose-attachments-menu-move-earlier = D’une place vers le début
compose-attachments-menu-move-later = D’une place vers la fin
compose-attachments-menu-move-first = Au début
compose-attachments-menu-move-last = À la fin
compose-attachments-menu-sort = Tout trier
compose-attachments-menu-sort-selection = Trier la sélection
compose-attachments-menu-sort-name-asc = Nom, de A à Z
compose-attachments-menu-sort-name-desc = Nom, de Z à A
compose-attachments-menu-sort-size-asc = Taille, les plus petits d’abord
compose-attachments-menu-sort-size-desc = Taille, les plus grands d’abord
compose-attachments-menu-sort-type-asc = Type, de A à Z
compose-attachments-menu-sort-type-desc = Type, de Z à A
compose-attachments-menu-sort-added = Ordre d’ajout
compose-attachments-menu-sort-added-unavailable = La date d’ajout n’est pas enregistrée pour tous les fichiers.
compose-attachments-menu-sort-reverse = Inverser l’ordre
compose-attachments-menu-view = Affichage
compose-attachments-menu-attach = Joindre des fichiers…
compose-attachments-menu-select = Sélectionner
compose-attachments-menu-select-all = Tout sélectionner
compose-attachments-menu-remove = Retirer
compose-attachments-menu-remove-all = Tout retirer
compose-attachments-menu-remove-selected = Retirer la sélection
compose-attachments-menu-properties = Propriétés…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Déjà en premier.
compose-attachments-reason-at-end = Déjà en dernier.
compose-attachments-reason-single = Il n’y a qu’un seul fichier.
compose-attachments-reason-all-selected = Tous les fichiers sont sélectionnés.
compose-attachments-reason-unavailable = Indisponible pour ce fichier pour le moment.
compose-attachments-reason-download-off = Les téléchargements sont désactivés par une règle.
compose-attachments-reason-nothing-to-archive = Aucun fichier ne peut être téléchargé.

# Rename.
compose-attachments-rename-label = Nouveau nom pour { $name }
compose-attachments-rename-refused-empty = Saisissez un nom.
compose-attachments-rename-refused-control = Le nom contient un caractère de contrôle.
compose-attachments-rename-refused-separator = Le nom ne peut contenir ni / ni \.
compose-attachments-rename-refused-reserved = Le nom ne peut pas contenir : * ? " < > |
compose-attachments-rename-refused-bidi = Le nom contient un caractère de sens d’écriture qui peut masquer la véritable extension.
compose-attachments-rename-refused-long = Le nom dépasse { $max } octets.
compose-attachments-rename-refused-blocked = Ce nom n’est pas autorisé par la règle sur les pièces jointes.
compose-attachments-rename-extension-warning = Changer l’extension ne convertit pas le fichier. Le type reste { $type }.
compose-attachments-rename-extension-keep = Garder { $extension }
compose-attachments-rename-extension-change = Remplacer par { $extension }
compose-attachments-rename-extension-remove = Supprimer l’extension

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } renommé en { $new }.
compose-attachments-renamed-duplicate = Un autre fichier de la liste porte ce nom.
compose-attachments-renamed-flagged = La règle sur les pièces jointes signale ce nom.
compose-attachments-stale = La liste a changé ; rien n’a été fait.
compose-attachments-moved = { $name } déplacé en position { $position } sur { $total }.
compose-attachments-moved-block = Sélection déplacée aux positions { $from } à { $to } sur { $total }.
compose-attachments-sorted = Trié : { $order }.
compose-attachments-sorted-selection = Sélection triée : { $order }.
compose-attachments-reversed = Ordre inversé.
compose-attachments-removed = { $name } retiré.
compose-attachments-removed-count = Fichiers retirés : { $count }.
compose-attachments-selected-count = Sélection : { $count }.
compose-attachments-selection-cleared = Sélection effacée.
compose-attachments-undo = Annuler
compose-attachments-undone = Action annulée.
compose-attachments-undo-stale = La liste a changé ; rien n’a été annulé.
compose-attachments-copied = Copié.
compose-attachments-copy-failed = Impossible de copier dans le presse-papiers.
compose-attachments-replaced = { $old } remplacé par { $new }.
compose-attachments-replace-failed = Impossible d’envoyer { $name } ; le fichier a été conservé.
compose-attachments-replace-refused-empty = { $name } est vide.
compose-attachments-replace-refused-size = { $name } dépasse { $limit }.
compose-attachments-replace-refused-blocked = { $name } n’est pas autorisé par la règle sur les pièces jointes.

# Archive download.
compose-attachments-archive-busy = Préparation du téléchargement…
compose-attachments-archive-done = Fichiers enregistrés dans { $name } : { $count }.
compose-attachments-archive-single = { $name } enregistré.
compose-attachments-archive-left-out = Écartés par la règle sur les pièces jointes : { $count }.
compose-attachments-archive-refused-files = Plus de { $max } fichiers ; rien n’a été téléchargé.
compose-attachments-archive-refused-bytes = Plus de { $size } au total ; rien n’a été téléchargé.
compose-attachments-archive-refused-none = Aucun fichier ne peut être téléchargé ; rien n’a été enregistré.
compose-attachments-archive-failed-file = Impossible de lire { $name } ; rien n’a été enregistré.
compose-attachments-archive-failed = Le téléchargement a échoué ; rien n’a été enregistré.
compose-attachments-archive-cancelled = Téléchargement annulé.

# Properties dialog.
compose-attachments-props-title = Propriétés de la pièce jointe
compose-attachments-props-title-selection = Propriétés de la sélection ({ $count })
compose-attachments-props-name = Nom
compose-attachments-props-size = Taille
compose-attachments-props-size-value = { $size } ({ $bytes } octets)
compose-attachments-props-size-at-least = au moins { $size }
compose-attachments-props-encoded = Taille dans le message
compose-attachments-props-encoded-value = environ { $size } (estimation)
compose-attachments-props-type = Type déclaré
compose-attachments-props-types = Types
compose-attachments-props-kind = Nature
compose-attachments-props-kind-attachment = Pièce jointe
compose-attachments-props-position = Position
compose-attachments-props-position-value = { $position } sur { $total }
compose-attachments-props-storage = Stockage
compose-attachments-props-storage-local = En attente sur cet appareil jusqu’à la reconnexion
compose-attachments-props-storage-server = Stocké sur le serveur
compose-attachments-props-policy = Règle sur les pièces jointes
compose-attachments-props-policy-allowed = Autorisé
compose-attachments-props-policy-flagged = Signalé
compose-attachments-props-policy-blocked = Bloqué
compose-attachments-props-policy-unknown = Non disponible
compose-attachments-props-source = Origine
compose-attachments-props-source-upload = Envoyé depuis cet appareil
compose-attachments-props-source-drop = Déposé par glisser-déposer
compose-attachments-props-source-paste = Collé
compose-attachments-props-source-forward = Transféré depuis { $subject }
compose-attachments-props-source-forward-plain = Transféré depuis un message
compose-attachments-props-source-message = Du message { $subject }
compose-attachments-props-source-message-plain = D’un message
compose-attachments-props-source-missing = un message qui n’est plus disponible
compose-attachments-props-source-cloud = Depuis Nextcloud
compose-attachments-props-source-replace = Fichier remplacé
compose-attachments-props-source-import = Brouillon importé
compose-attachments-props-source-none = Non enregistrée
compose-attachments-props-source-open = Ouvrir ce message
compose-attachments-props-added = Ajouté
compose-attachments-props-detected = Type détecté
compose-attachments-props-detected-none = Non reconnu
compose-attachments-props-detected-zip = Archive ZIP ou document Office
compose-attachments-props-detected-exe = Programme ou bibliothèque Windows
compose-attachments-props-mismatch = Le contenu ne correspond pas à l’extension { $extension }.
compose-attachments-props-dimensions = Dimensions
compose-attachments-props-dimensions-value = { $width } × { $height } pixels
compose-attachments-props-show-details = Afficher les détails
compose-attachments-props-details-loading = Lecture du fichier…
compose-attachments-props-details-failed = Impossible de lire le fichier.
compose-attachments-props-count = Nombre de fichiers
compose-attachments-props-files = Fichiers
compose-attachments-props-close = Fermer
