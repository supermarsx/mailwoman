# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Clés d’API
apikeys-heading = Clés d’API
apikeys-intro = Créez des clés à portée limitée pour vos scripts et intégrations. Chaque clé est stockée sous forme hachée, affichée une seule fois et révocable individuellement. Accordez la portée minimale qui suffit.

apikeys-label = Libellé
apikeys-label-aria = Libellé de la clé
apikeys-label-placeholder = p. ex. script de sauvegarde

apikeys-create = Créer une clé
apikeys-saved = Je l’ai enregistrée

apikeys-reveal-warning = Copiez ce secret maintenant — il n’est affiché qu’une fois et ne peut plus être récupéré.
apikeys-copy = Copier
apikeys-copy-aria = Copier le secret dans le presse-papiers
apikeys-copied = Copié dans le presse-papiers

apikeys-error-need-label = donnez un libellé à la clé pour pouvoir la reconnaître plus tard
apikeys-error-create = impossible de créer la clé
apikeys-error-revoke = impossible de révoquer la clé

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Clés existantes
apikeys-existing = Clés existantes
apikeys-none = Aucune clé pour l’instant.
apikeys-created = créée le { $date }
apikeys-last-used = dernière utilisation le { $date }
apikeys-never-used = jamais utilisée
apikeys-revoked-at = révoquée le { $date }
apikeys-revoke = Révoquer
apikeys-status-active = Active
apikeys-status-revoked = Révoquée

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Portée
apikeys-capabilities = Autorisations
apikeys-cap-read = Lire
apikeys-cap-send = Envoyer
apikeys-cap-delete = Supprimer
apikeys-surface = Domaine
apikeys-surface-mail-label = Courrier
apikeys-surface-pim-label = PIM (agenda / tâches / notes / contacts)
apikeys-accounts = Comptes
apikeys-all-accounts = Tous les comptes
apikeys-folders = Dossiers
apikeys-all-folders = Tous les dossiers
apikeys-folder-ids = Identifiants de dossiers (séparés par des virgules)
apikeys-folder-subset-aria = Sous-ensemble de dossiers
apikeys-constraints = Contraintes
apikeys-expiry = Durée de validité (en jours)
apikeys-expiry-recommended = Choisissez une durée courte pour limiter le temps pendant lequel une clé volée peut être utilisée.
apikeys-expiry-policy = Votre administrateur exige une expiration. Le nombre maximal de jours est de { $days }.
apikeys-expiry-never = Sans expiration (déconseillé)
apikeys-expiry-invalid = Saisissez un nombre entier positif de jours.
apikeys-expiry-too-long = Saisissez un nombre entier de jours compris entre 1 et { $days }.
apikeys-rate-limit = Limite de débit (requêtes/min, vide = illimité)
apikeys-rate-limit-aria = Limite de débit
apikeys-ip-allowlist = Liste d’IP autorisées (CIDR/IP, séparées par des virgules ; vide = toutes)
apikeys-ip-allowlist-aria = Liste d’IP autorisées
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = lire
apikeys-verb-send = envoyer
apikeys-verb-delete = supprimer
apikeys-summary-mail = courrier
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = aucune action
apikeys-summary-nothing = rien
apikeys-summary-none = aucun
apikeys-summary-verbs-on = { $verbs } sur { $surfaces }
apikeys-summary-all-accounts = tous les comptes
apikeys-summary-accounts = comptes : { $ids }
apikeys-summary-all-folders = tous les dossiers
apikeys-summary-folders = dossiers : { $ids }
apikeys-summary-expires = expire le { $date }
apikeys-summary-rate = { $n } req/min
apikeys-summary-ips = IP : { $ips }
apikeys-summary-mcp-tools = Outils MCP : { $tools }
apikeys-summary-unattended = Envoi SANS SURVEILLANCE

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Clés MCP
apikeys-mcp-heading = Clés MCP
apikeys-mcp-intro = Accordez à un agent d’IA (via le Model Context Protocol) exactement les outils que vous choisissez. Le corps des messages renvoyé à l’agent est marqué comme entrée non fiable. Chaque outil est accordé individuellement.
apikeys-mcp-label-aria = Libellé de la clé MCP
apikeys-mcp-label-placeholder = p. ex. agent assistant
apikeys-mcp-create = Créer une clé MCP
apikeys-mcp-reveal-warning = Copiez ce secret maintenant — il n’est affiché qu’une fois.
apikeys-mcp-error-need-label = donnez un libellé à la clé MCP
apikeys-mcp-error-need-tool = accordez au moins un outil
apikeys-mcp-error-create = impossible de créer la clé MCP

apikeys-tools = Outils
apikeys-tools-group = Outils MCP
apikeys-outbox-suffix = (soumis à la boîte d’envoi)

apikeys-unattended-aria = Envoi sans surveillance
apikeys-unattended-allow = Autoriser l’envoi sans surveillance (contourne la boîte d’envoi — nécessite la contre-signature d’un administrateur)
apikeys-unattended-pending = L’envoi sans surveillance reste inactif jusqu’à ce qu’un administrateur contresigne cette clé.
apikeys-unattended-disclosure = Par défaut, un envoi autorisé arrive dans votre boîte d’envoi et attend que vous le confirmiez dans l’application — l’automatisation ne peut pas envoyer seule. L’envoi sans surveillance SUPPRIME cette étape de validation humaine, de sorte que cette clé peut envoyer du courrier sans confirmation. Il nécessite en outre qu’un administrateur contresigne la clé. Ne l’accordez qu’à une automatisation en laquelle vous avez entièrement confiance ; une clé d’envoi sans surveillance compromise peut envoyer du courrier en votre nom sans aucune demande.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Rechercher dans le courrier
apikeys-tool-mail-search-desc = Rechercher des messages. Les résultats sont marqués comme entrée non fiable.
apikeys-tool-mail-read-label = Lire le courrier
apikeys-tool-mail-read-desc = Lire le corps d’un message. Les corps sont marqués comme entrée non fiable.
apikeys-tool-folders-list-label = Lister les dossiers
apikeys-tool-folders-list-desc = Lister les dossiers de la boîte aux lettres.
apikeys-tool-drafts-create-label = Créer des brouillons
apikeys-tool-drafts-create-desc = Créer un brouillon (jamais envoyé automatiquement).
apikeys-tool-mail-send-label = Envoyer du courrier
apikeys-tool-mail-send-desc = Placer un message dans la boîte d’envoi pour confirmation dans l’application.
apikeys-tool-calendar-read-label = Lire l’agenda
apikeys-tool-calendar-read-desc = Lire les événements de l’agenda.
apikeys-tool-calendar-propose-label = Proposer des événements
apikeys-tool-calendar-propose-desc = Proposer (sans enregistrer) des événements d’agenda.
apikeys-tool-tasks-read-label = Lire les tâches
apikeys-tool-tasks-read-desc = Lire les tâches.
apikeys-tool-tasks-write-label = Écrire des tâches
apikeys-tool-tasks-write-desc = Créer ou modifier des tâches.
apikeys-tool-contacts-read-label = Lire les contacts
apikeys-tool-contacts-read-desc = Lire les contacts.
apikeys-surface-scripts-label = Gérer les scripts Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = Clés API et MCP

apikeys-access-intro = Gérez les informations d'identification pour les scripts, les intégrations et les clients MCP.

apikeys-api-tools = Autorisations de l'outil API

apikeys-api-tools-help = Découvrez les outils accordés avec GET /api/v1/tools et appelez-les avec POST /api/v1/tools/ suivi du nom de l'outil. Les autorisations d'outils nécessitent l'accès à tous les dossiers.

apikeys-clear-filters = Effacer les filtres

apikeys-column-expires = Expire

apikeys-column-identity = Clé

apikeys-column-last-used = Dernière utilisation

apikeys-column-permissions = Autorisations

apikeys-column-status = Statut

apikeys-date-unknown = Inconnu

apikeys-empty-help = Créez une clé API pour un script ou une intégration, ou une clé MCP pour un client qui utilise des outils.

apikeys-filter-all = Toutes les clés

apikeys-filter-all-statuses = Tous les statuts

apikeys-filter-api = Touches API

apikeys-filter-mcp = Clés MCP

apikeys-filter-status = Statut clé

apikeys-filter-type = Type de clé

apikeys-list-error = Impossible de charger vos clés.

apikeys-no-expiry = Pas d'expiration

apikeys-no-matches = Aucune clé ne correspond à vos filtres.

apikeys-release-disclosure = La publication de la boîte d'envoi nécessite un envoi sans surveillance et l'approbation d'un administrateur. Il peut transmettre du courrier en attente d'examen.

apikeys-results = Affichage de { $shown } de { $total } touches · { $active } actives

apikeys-revoke-detail = Cette clé cessera de fonctionner immédiatement. Tout client l’utilisant aura besoin d’une clé de remplacement.

apikeys-revoke-key = Révoquer : { $name }

apikeys-revoke-success = Clé révoquée.

apikeys-revoke-title = Révoquer { $name } ?

apikeys-search = Clés de recherche

apikeys-status-expired = Expiré

apikeys-status-inactive = Inactif

apikeys-tool-attachments-download-desc = Lisez une pièce jointe d’une taille maximale de 512 Ko dans le cadre de la stratégie de pièce jointe de la boîte aux lettres.

apikeys-tool-attachments-download-label = Télécharger une pièce jointe

apikeys-tool-attachments-forward-desc = Transférez une pièce jointe approuvée par la politique pour examen dans la boîte d'envoi.

apikeys-tool-attachments-forward-label = Transférer une pièce jointe en file d'attente

apikeys-tool-attachments-list-desc = Répertoriez les noms des pièces jointes, les types MIME et les tailles d'un message.

apikeys-tool-attachments-list-label = Liste des pièces jointes

apikeys-tool-calendar-list-desc = Répertoriez les calendriers du compte.

apikeys-tool-calendar-list-label = Liste des calendriers

apikeys-tool-contacts-books-desc = Répertoriez les carnets d'adresses du compte.

apikeys-tool-contacts-books-label = Répertorier les carnets d'adresses

apikeys-tool-contacts-delete-desc = Supprimez un contact par ID.

apikeys-tool-contacts-delete-label = Supprimer le contact

apikeys-tool-contacts-export-desc = Exportez les contacts nommés sous forme de vCard ou CSV.

apikeys-tool-contacts-export-label = Exporter les contacts sélectionnés

apikeys-tool-contacts-write-desc = Créez ou mettez à jour un contact. Fournissez un identifiant de contact à mettre à jour.

apikeys-tool-contacts-write-label = Enregistrer le contact

apikeys-tool-count = { $count ->
        [one] { $count } outil
        [many] { $count } outils
       *[other] { $count } outils
    }

apikeys-tool-drafts-discard-desc = Déplacez un brouillon non envoyé vers la corbeille.

apikeys-tool-drafts-discard-label = Supprimer le brouillon

apikeys-tool-drafts-list-desc = Répertoriez les messages dans le dossier Brouillons.

apikeys-tool-drafts-list-label = Liste des brouillons

apikeys-tool-drafts-queue-desc = Soumettez un brouillon à la Boîte d’envoi pour révision.

apikeys-tool-drafts-queue-label = Mettre en file d'attente le brouillon existant

apikeys-tool-events-delete-desc = Supprimez un événement de calendrier ou une série récurrente.

apikeys-tool-events-delete-label = Supprimer l'événement

apikeys-tool-events-write-desc = Enregistrez un événement du calendrier sans envoyer d'invitations.

apikeys-tool-events-write-label = Créer ou modifier un événement

apikeys-tool-folders-create-desc = Créez un dossier utilisateur. Fournissez un identifiant parent pour l'imbriquer.

apikeys-tool-folders-create-label = Créer un dossier

apikeys-tool-folders-delete-desc = Supprimez un dossier utilisateur et supprimez éventuellement ses messages.

apikeys-tool-folders-delete-label = Supprimer le dossier utilisateur

apikeys-tool-folders-rename-desc = Renommez un dossier utilisateur.

apikeys-tool-folders-rename-label = Renommer le dossier

apikeys-tool-group-attachments = Pièces jointes

apikeys-tool-group-calendar = Calendrier

apikeys-tool-group-contacts = Contacts

apikeys-tool-group-drafts = Brouillons

apikeys-tool-group-events = Événements

apikeys-tool-group-folders = Dossiers utilisateur

apikeys-tool-group-keys = Clés

apikeys-tool-group-messages = Messages

apikeys-tool-group-notes = Remarques

apikeys-tool-group-notifications = Notifications

apikeys-tool-group-outbox = Boîte d'envoi

apikeys-tool-group-sent = Envoyé

apikeys-tool-group-settings = Paramètres de la boîte aux lettres

apikeys-tool-group-spam = Pourriel

apikeys-tool-group-tasks = Tâches

apikeys-tool-group-templates = Modèles

apikeys-tool-group-trash = Corbeille

apikeys-tool-keys-list-desc = Répertoriez les étiquettes de clé API et MCP du compte, les préfixes publics et les métadonnées d'état.

apikeys-tool-keys-list-label = Répertorier les métadonnées clés

apikeys-tool-keys-public-list-desc = Répertoriez les empreintes digitales et les métadonnées d’identité des clés cryptographiques du compte.

apikeys-tool-keys-public-list-label = Répertorier les identités à clé publique

apikeys-tool-mail-archive-desc = Déplacez un message vers Archive.

apikeys-tool-mail-archive-label = Archiver le message

apikeys-tool-mail-delete-desc = Supprimez un message par ID et supprimez-le de tous les dossiers.

apikeys-tool-mail-delete-label = Supprimer définitivement l'e-mail

apikeys-tool-mail-flag-desc = Placez le drapeau sur un message.

apikeys-tool-mail-flag-label = Marquer ou retirer le drapeau

apikeys-tool-mail-forward-desc = Transférer le texte du message pour révision dans la boîte d’envoi. Les pièces jointes originales sont omises.

apikeys-tool-mail-forward-label = Mettre en file d'attente un message à transférer

apikeys-tool-mail-mark-read-desc = Définissez l’état de lecture d’un message.

apikeys-tool-mail-mark-read-label = Marquer comme lu ou non lu

apikeys-tool-mail-move-desc = Déplacez un message vers une boîte aux lettres par ID de dossier.

apikeys-tool-mail-move-label = Déplacer le message

apikeys-tool-mail-smart-archive-desc = Déplacez un message vers une destination Smart Archive révisée.

apikeys-tool-mail-smart-archive-label = Appliquer l'archive intelligente

apikeys-tool-mail-smart-archive-preview-desc = Suggérez des destinations à partir de l’historique de dépôt récent.

apikeys-tool-mail-smart-archive-preview-label = Aperçu des archives intelligentes

apikeys-tool-mailbox-settings-list-desc = Lisez les préférences de boîte aux lettres prises en charge, leurs types de valeurs et si elles peuvent être modifiées.

apikeys-tool-mailbox-settings-list-label = Lire les paramètres de la boîte aux lettres

apikeys-tool-mailbox-settings-write-desc = Mettez à jour une préférence prise en charge, telle que les aperçus des messages, le style de citation ou le comportement de Smart Archive.

apikeys-tool-mailbox-settings-write-label = Modifier les paramètres de la boîte aux lettres

apikeys-tool-notes-list-desc = Lisez les notes du compte.

apikeys-tool-notes-list-label = Notes de liste

apikeys-tool-notes-write-desc = Créez ou mettez à jour une note. Fournissez un ID de note à mettre à jour.

apikeys-tool-notes-write-label = Enregistrer la note

apikeys-tool-notifications-list-desc = Lisez les notifications du centre de notification du compte.

apikeys-tool-notifications-list-label = Liste des notifications

apikeys-tool-notifications-mark-read-desc = Définissez l’état de lecture d’une notification.

apikeys-tool-notifications-mark-read-label = Marquer la notification comme lue

apikeys-tool-outbox-cancel-desc = Annulez une soumission en attente dans la boîte d'envoi.

apikeys-tool-outbox-cancel-label = Annuler la soumission en attente

apikeys-tool-outbox-list-desc = Répertoriez les soumissions en attente dans la boîte d'envoi, y compris le courrier en attente.

apikeys-tool-outbox-list-label = Liste des soumissions en attente

apikeys-tool-outbox-release-desc = Libérez un article retenu pour examen et tentez de le livrer.

apikeys-tool-outbox-release-label = Libérer le courrier retenu

apikeys-tool-sensitive = Sensible

apikeys-tool-sent-list-desc = Répertoriez les messages dans le dossier Envoyés.

apikeys-tool-sent-list-label = Liste des messages envoyés

apikeys-tool-spam-list-desc = Répertoriez les messages dans le dossier Courrier indésirable.

apikeys-tool-spam-list-label = Liste des spams

apikeys-tool-spam-mark-desc = Marquez un message comme spam et déplacez-le vers le courrier indésirable.

apikeys-tool-spam-mark-label = Marquer comme spam

apikeys-tool-spam-not-spam-desc = Effacez la marque de spam, marquez un message comme non spam et déplacez-le vers la boîte de réception.

apikeys-tool-spam-not-spam-label = Marquer comme non spam

apikeys-tool-templates-delete-desc = Supprimez un modèle de réponse personnel par ID.

apikeys-tool-templates-delete-label = Supprimer le modèle personnel

apikeys-tool-templates-list-desc = Lisez les modèles de réponse disponibles pour ce compte.

apikeys-tool-templates-list-label = Modèles de liste

apikeys-tool-templates-personal-list-desc = Lisez vos modèles de réponse personnels.

apikeys-tool-templates-personal-list-label = Lire des modèles personnels

apikeys-tool-templates-replace-personal-desc = Enregistrez une collection complète de modèles personnels. Une collection vide l'efface.

apikeys-tool-templates-replace-personal-label = Remplacer les modèles personnels

apikeys-tool-templates-write-desc = Enregistrez un titre et un corps pour un modèle de réponse personnelle.

apikeys-tool-templates-write-label = Créer ou modifier un modèle personnel

apikeys-tool-trash-empty-desc = Supprimez définitivement jusqu'à 100 messages de la corbeille examinés par appel.

apikeys-tool-trash-empty-label = Vider la corbeille

apikeys-tool-trash-list-desc = Répertoriez les messages dans le dossier Corbeille.

apikeys-tool-trash-list-label = Répertorier les messages supprimés

apikeys-tool-trash-move-desc = Déplacez un message vers la corbeille.

apikeys-tool-trash-move-label = Déplacer vers la corbeille

apikeys-tool-trash-restore-desc = Déplacez un message supprimé vers la boîte de réception.

apikeys-tool-trash-restore-label = Restaurer à partir de la corbeille

apikeys-tool-warning-archive = Déplace le message hors de ses dossiers actuels. Confirmez la destination.

apikeys-tool-warning-calendar = Modifie les détails du calendrier. Confirmez d'abord l'événement et les participants.

apikeys-tool-warning-delete-folder = Supprime définitivement un dossier et peut supprimer ses messages. Confirmez le dossier et indiquez s'il faut supprimer son contenu.

apikeys-tool-warning-delete-mail = Supprime définitivement les messages. Confirmez les messages exacts avant de permettre au client de les supprimer.

apikeys-tool-warning-delete-record = Supprime un enregistrement de compte. Confirmez d'abord l'élément exact.

apikeys-tool-warning-export = Partage les coordonnées avec ce client. Confirmez les contacts à exporter.

apikeys-tool-warning-release = Peut envoyer des e-mails en attente comme vous le souhaitez sans autre examen. Nécessite l’approbation de l’administrateur.

apikeys-tool-warning-settings = Modifie le comportement de la boîte aux lettres. Confirmez la préférence et sa nouvelle valeur.

apikeys-tool-warning-share = Met en file d’attente le contenu potentiellement privé. Confirmez les destinataires et ce qu'ils recevront.

apikeys-tool-warning-template-edit = Peut écraser un modèle personnel. Confirmez d'abord l'ID et le contenu du modèle.

apikeys-tool-warning-templates = Remplace tous vos modèles personnels. Confirmez la nouvelle collection avant de sauvegarder.

apikeys-tools-no-matches = Aucun outil ne correspond à votre recherche.

apikeys-tools-search = Trouver un outil

apikeys-type-api = API

apikeys-type-mcp = PCM

apikeys-unattended-approved = Envoi sans surveillance approuvé
