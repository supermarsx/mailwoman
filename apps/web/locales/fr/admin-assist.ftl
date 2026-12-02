# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = Assistant IA
assist-admin-intro = L’assistant IA envoie du contenu de courrier au point de terminaison IA configuré ici lorsqu’un utilisateur utilise l’un de ses outils : le brouillon pour les outils d’écriture, l’objet et l’aperçu du message ouvert pour le chat et, pour la recherche sémantique, le texte recherché ainsi que l’objet et le corps de certains résultats. Tant que l’étiquetage automatique est accordé, l’objet et l’aperçu de chaque message qu’un utilisateur ouvre sont envoyés à chaque ouverture, sans que l’utilisateur le demande. Il ne peut ni envoyer, ni supprimer, ni accepter de courrier. Le contenu chiffré de bout en bout et les pièces jointes sont retenus sauf si vous les autorisez ci-dessous.
assist-admin-load-unreadable = La configuration enregistrée de l’assistant IA ne peut pas être lue : sa clé d’API ne s’ouvre pas avec la clé de ce serveur (MW_SERVER_KEY). Elle a été enregistrée avec une autre clé ou a été modifiée. L’assistant IA est désactivé. Remplissez le formulaire, y compris la clé d’API, et enregistrez pour la remplacer.
assist-admin-load-error = Impossible de charger la configuration de l’assistant IA. L’enregistrement est désactivé afin de ne pas écraser la configuration enregistrée.
assist-admin-status-running = L’assistant IA est en cours d’exécution. Les requêtes sont envoyées à { $host }.
assist-admin-status-running-pending = L’assistant IA fonctionne avec la configuration chargée au démarrage du serveur. Les modifications enregistrées prendront effet au redémarrage du serveur.
assist-admin-status-off = L’assistant IA est désactivé. Toutes les requêtes à l’assistant IA sont refusées.
assist-admin-status-pending = L’assistant IA n’est pas en cours d’exécution. La configuration enregistrée prendra effet au redémarrage du serveur.
assist-admin-status-local-program-not-allowed = L’assistant IA n’est pas en cours d’exécution. Le programme configuré { $program } ne figure pas dans MW_ASSIST_LOCAL_PROGRAMS sur le serveur ; le serveur ne l’a donc pas lancé.
assist-admin-status-no-endpoint = L’assistant IA est activé mais ne fonctionne pas, car aucun point de terminaison utilisable n’est configuré.
assist-admin-stop = Arrêter l’assistant IA maintenant
assist-admin-stop-note = L’arrêt prend effet immédiatement pour tous les utilisateurs et est conservé après un redémarrage.
assist-admin-resume = Activer l’assistant IA
assist-admin-resume-note = Si le serveur a démarré avec l’assistant IA désactivé, l’activation prendra effet au redémarrage du serveur.
assist-admin-kill-error = Impossible de modifier l’activation de l’assistant IA.
assist-admin-endpoint = Point de terminaison
assist-admin-endpoint-note = Le serveur contacte ce point de terminaison ; les navigateurs ne le font jamais. Les modifications prennent effet au redémarrage du serveur.
assist-admin-kind = Type de point de terminaison
assist-admin-kind-none = Aucun
assist-admin-kind-open-ai-compatible = Compatible OpenAI
assist-admin-kind-anthropic = Anthropic
assist-admin-kind-local-process = Programme local
assist-admin-local-program-enable = Pour que l’assistant IA exécute un programme sur ce serveur, définissez MW_ASSIST_LOCAL_PROGRAMS avec le chemin absolu du programme là où le serveur est lancé (séparez plusieurs chemins par des virgules), puis redémarrez le serveur.
assist-admin-local-program-note = Le serveur lance ce programme pour chaque requête à l’assistant IA et lui transmet la requête sur l’entrée standard, y compris le texte du message sélectionné par l’utilisateur. Il lit la réponse sur la sortie standard du programme. Seuls les programmes listés dans MW_ASSIST_LOCAL_PROGRAMS sur le serveur peuvent être choisis.
assist-admin-local-program = Programme
assist-admin-local-program-unlisted = { $program } (non listé)
assist-admin-local-program-unlisted-note = Ce programme ne figure pas dans MW_ASSIST_LOCAL_PROGRAMS ; le serveur ne l’exécute donc pas et ne l’acceptera pas à l’enregistrement. Choisissez un programme listé ou un autre type de point de terminaison.
assist-admin-local-program-required = Choisissez le programme à exécuter.
assist-admin-local-args = Arguments, un par ligne
assist-admin-local-args-note = Chaque ligne est transmise au programme comme un argument. Aucun shell n’intervient.
assist-admin-base-url = URL de base
assist-admin-base-url-required = Saisissez l’URL de base du point de terminaison, commençant par http:// ou https://.
assist-admin-api-key = Clé d’API
assist-admin-api-key-stored = Une clé est enregistrée. Le serveur ne l’affiche plus.
assist-admin-api-key-replace = Remplacer la clé d’API
assist-admin-api-key-replace-placeholder = Laisser vide pour conserver la clé enregistrée
assist-admin-api-key-remove = Supprimer la clé enregistrée
assist-admin-api-key-keep = Conserver la clé enregistrée
assist-admin-api-key-remove-pending = La clé enregistrée sera supprimée lors de l’enregistrement.
assist-admin-chat-model = Modèle de conversation
assist-admin-embed-model = Modèle d’embeddings
assist-admin-stt-model = Modèle de reconnaissance vocale
assist-admin-model = Modèle
assist-admin-anthropic-version = Version de l’API
assist-admin-max-tokens = Nombre maximal de jetons par réponse
assist-admin-default-placeholder = Valeur par défaut du serveur
assist-admin-grants = Fonctions
assist-admin-grants-note = Seules les fonctions cochées ici peuvent être utilisées.
assist-admin-cap-summarize = Résumer
assist-admin-cap-draft = Rédiger et reformuler
assist-admin-cap-grammar = Grammaire
assist-admin-cap-dictation = Dictée
assist-admin-cap-search-semantic = Recherche sémantique
assist-admin-cap-auto-tag = Étiquetage automatique
assist-admin-cap-recap = Récapitulatif
assist-admin-cap-assistant = Conversation avec l’assistant IA
assist-admin-ceilings = Limites de données
assist-admin-ceilings-note = Ces limites s’appliquent à chaque requête, quelle que soit la fonction.
assist-admin-accounts = Identifiants des comptes dont le courrier peut être envoyé, un par ligne
assist-admin-accounts-note = Si aucun compte n’est listé, aucun contenu de courrier n’est envoyé au point de terminaison.
assist-admin-folders = Identifiants des dossiers auxquels limiter l’envoi, un par ligne
assist-admin-folders-note = Si aucun dossier n’est listé, tous les dossiers des comptes listés sont autorisés.
assist-admin-allow-e2ee = Autoriser l’envoi du contenu chiffré de bout en bout
assist-admin-allow-attachments = Autoriser l’envoi des pièces jointes
assist-admin-save = Enregistrer la configuration
assist-admin-saved = Enregistré.
assist-admin-saved-pending = Enregistré. La modification prendra effet au redémarrage du serveur.
assist-admin-save-error = La configuration n’a pas été enregistrée.
assist-admin-save-not-allowed = La configuration n’a pas été enregistrée car le serveur n’autorise pas ce programme. Seuls les programmes listés dans MW_ASSIST_LOCAL_PROGRAMS peuvent être utilisés.

assist-admin-unavailable = ce serveur ne propose pas les paramètres de l'assistant IA.
assist-admin-off = Désactivé
assist-admin-kind-help = Destination des requêtes de l'assistant IA envoyées par le serveur ; Aucun désactive le point de terminaison sans arrêter l'assistant.
assist-admin-kind-help-no-local = Destination des requêtes de l'assistant IA envoyées par le serveur. Un programme local peut être choisi dès que MW_ASSIST_LOCAL_PROGRAMS en liste un au démarrage du serveur.
assist-admin-base-url-help = L'adresse de l'API du point de terminaison ; obligatoire pour un point de terminaison compatible OpenAI, facultative pour Anthropic.
assist-admin-api-key-help = En écriture seule : le serveur la stocke scellée et ne la montre plus jamais ; modifier le type ou l'URL de base supprime une clé stockée.
assist-admin-chat-model-help = Le modèle utilisé pour les résumés, les brouillons et la discussion ; vide utilise la valeur par défaut du serveur.
assist-admin-embed-model-help = Le modèle utilisé pour la recherche sémantique ; vide utilise la valeur par défaut du serveur.
assist-admin-stt-model-help = Le modèle utilisé pour la dictée ; vide utilise la valeur par défaut du serveur.
assist-admin-model-help = Le modèle Anthropic ; vide utilise la valeur par défaut du serveur.
assist-admin-anthropic-version-help = L'en-tête anthropic-version envoyé avec chaque requête ; vide utilise la valeur par défaut du serveur.
assist-admin-max-tokens-help = La réponse la plus longue demandée ; vide utilise la valeur par défaut du serveur.
assist-admin-local-args-label = Arguments
assist-admin-accounts-label = Identifiants des comptes dont les e-mails peuvent être envoyés
assist-admin-accounts-none = Aucun compte : aucun contenu d'e-mail n'est envoyé.
assist-admin-folders-label = Identifiants des dossiers auxquels limiter l'envoi
assist-admin-folders-none = Aucun dossier : tous les dossiers des comptes listés.
assist-admin-allow-e2ee-help = Désactivé retient le contenu chiffré de bout en bout dans chaque requête.
assist-admin-allow-attachments-help = Désactivé retient les pièces jointes dans chaque requête.
assist-admin-rate-heading = Limite de débit
assist-admin-rate-group-help = Requêtes par minute que chaque compte peut envoyer au point de terminaison de l’assistant IA ; une recherche sémantique peut compter jusqu’à 33 requêtes. Le serveur lit cette valeur au démarrage ; MW_ASSIST_RATE_LIMIT_PER_MIN, si elle est définie, l’emporte.
assist-admin-rate-unavailable = Ce serveur ne propose pas encore la limite de débit dans la console ; elle se définit avec MW_ASSIST_RATE_LIMIT_PER_MIN au démarrage du serveur.
assist-admin-rate-limit = Requêtes par minute
assist-admin-rate-limit-help = 0 signifie aucune limite. Au plus 10000.
assist-admin-rate-none = 0 (aucune limite)
assist-admin-stop-title = Arrêter l'assistant IA pour tout le monde ?
assist-admin-stop-body = Toute requête à l'assistant IA est refusée dès maintenant, pour tous les utilisateurs, jusqu'à sa réactivation. La configuration est conservée.
assist-admin-stopped-done = L'assistant IA est arrêté.
assist-admin-resumed-done = L'assistant IA est activé.
assist-profiles-title = Profils de fournisseur
assist-profiles-intro = Un profil correspond à un point de terminaison de fournisseur d'IA, un modèle, une clé d'API et des options de requête. Attribuez un profil à l'ensemble du déploiement, à un domaine ou à un utilisateur. Sans profil attribué, le point de terminaison ci-dessus est utilisé. Chaque requête de profil passe par les contrôles d'adresses sortantes : un profil ne peut pas atteindre une adresse privée ou locale sauf si elle est autorisée ci-dessous.
assist-profiles-loading = Chargement des profils…
assist-profiles-empty = Aucun profil pour l'instant.
assist-profiles-col-name = Nom
assist-profiles-col-provider = Fournisseur
assist-profiles-col-endpoint = Point de terminaison
assist-profiles-col-model = Modèle
assist-profiles-col-key = Clé d'API
assist-profiles-col-egress = Accès aux adresses
assist-profiles-col-actions = Actions
assist-profiles-key-stored = Stockée
assist-profiles-key-none = Aucune
assist-profiles-egress-granted = Adresse locale autorisée
assist-profiles-egress-public = Adresses publiques uniquement
assist-profiles-test = Tester le profil
assist-profiles-test-running = Test en cours…
assist-profiles-test-ok-in = Réponse en { $duration }.
assist-profiles-test-failed-after = Échec après { $duration } : { $reason } { $detail }
assist-profiles-edit = Modifier
assist-profiles-delete = Supprimer
assist-profiles-delete-confirm = Supprimer { $name } ? Les utilisateurs auxquels il est attribué perdent l'assistant IA jusqu'à ce qu'un autre profil leur soit attribué.
assist-profiles-cancel = Annuler
assist-profiles-add = Ajouter un profil
assist-profiles-new-title = Nouveau profil
assist-profiles-edit-title = Modifier { $name }
assist-profiles-preset = Préréglage
assist-profiles-verified-mock = Testé avec une simulation locale de ce format de requête, et non avec le service réel du fournisseur.
assist-profiles-unverified = Non testé. Vérifiez le point de terminaison et le nom du modèle auprès du fournisseur, puis utilisez Tester le profil.
assist-profiles-name = Nom
assist-profiles-endpoint = URL du point de terminaison
assist-profiles-needs-grant = Ce point de terminaison se trouve sur cette machine ou sur le réseau local. Les requêtes vers { $destination } sont refusées tant qu'il n'est pas autorisé sous Points de terminaison locaux.
assist-profiles-model = Modèle
assist-profiles-api-key = Clé d'API
assist-profiles-key-stored-help = Une clé est stockée. Laissez le champ vide pour la conserver, ou saisissez une nouvelle clé pour la remplacer. La clé stockée n'est jamais affichée.
assist-profiles-remove-key = Supprimer la clé stockée
assist-profiles-options = Options de requête
assist-profiles-options-help = Laissez un champ vide pour utiliser la valeur par défaut du fournisseur. La limite de temps couvre toute la requête, de la connexion au dernier mot de la réponse ; la valeur par défaut est 60000 ms.
assist-profiles-max-tokens = Nombre maximal de tokens de réponse
assist-profiles-temperature = Température (0 à 2)
assist-profiles-timeout = Limite de temps (ms)
assist-profiles-save = Enregistrer le profil
assist-profiles-assign-title = Qui utilise quel profil
assist-profiles-assign-help = Une valeur pour un utilisateur l'emporte sur celle de son domaine, qui l'emporte sur la valeur par défaut du déploiement, sauf si une valeur plus large est verrouillée. Un utilisateur auquel est attribué un profil qui n'existe plus n'a pas d'assistant IA ; ses requêtes ne sont envoyées nulle part ailleurs.
assist-profiles-assign-unavailable = Ce serveur ne propose pas encore l'attribution de profils.
assist-profiles-default = Valeur par défaut du déploiement
assist-profiles-default-none = Aucun (utiliser le point de terminaison ci-dessus)
assist-profiles-default-lock = Verrouillé : les domaines et les utilisateurs ne peuvent pas utiliser un autre profil
assist-profiles-default-save = Enregistrer la valeur par défaut
assist-profiles-default-saved = La valeur par défaut du déploiement est enregistrée.
assist-profiles-assign-ids = Identifiants de profil pour les tableaux ci-dessous : { $ids }
assist-profiles-assign-label = Profil de fournisseur d'IA
assist-profiles-by-domain = Par domaine
assist-profiles-by-user = Par utilisateur
assist-profiles-grants-title = Points de terminaison locaux
assist-profiles-grants-help = Un profil ne peut atteindre une adresse de bouclage ou du réseau local (Ollama, LM Studio, vLLM) que si son hôte et son port exacts sont listés ici. Les adresses de lien local et de métadonnées cloud ne peuvent jamais être autorisées. L'ajout ou la suppression demande de confirmer que c'est bien vous.
assist-profiles-grants-empty = Aucun point de terminaison local n'est autorisé.
assist-profiles-grant-destination = Hôte et port
assist-profiles-grant-note = Note
assist-profiles-grant-add = Autoriser
assist-profiles-grant-remove = Supprimer { $destination }
assist-profiles-error-egress-refused = l'adresse n'est pas autorisée (autorisez-la sous Points de terminaison locaux si elle vous appartient)
assist-profiles-error-timeout = la limite de temps est dépassée
assist-profiles-error-connect = aucune connexion n'a pu être établie
assist-profiles-error-unauthorized = le fournisseur a refusé la clé d'API
assist-profiles-error-not-found = le point de terminaison ou le modèle est introuvable
assist-profiles-error-rate-limited = la limite de débit du fournisseur a été atteinte
assist-profiles-error-rejected = le fournisseur a refusé la requête
assist-profiles-error-upstream = le fournisseur a signalé une erreur
assist-profiles-error-bad-response = la réponse n'était pas au format attendu
assist-profiles-error-declined = le fournisseur a refusé de répondre
assist-profiles-error-unsupported = ce profil ne peut pas faire cela

assist-profiles-tab-profiles = Profils de fournisseur

assist-profiles-tab-assignments = Utilisateur et Domain

assist-profiles-tab-limits = Politiques et limites d’utilisateurs

assist-profiles-tab-egress = Points de terminaison locaux

assist-user-profiles-title = Associer les utilisateurs avec les profils de fournisseur

assist-user-profiles-help = Choisissez un utilisateur et un profil de fournisseur nommé. Déploiement et blocs de domaine sont toujours applicables. Supprimer une tâche pour hériter de la déploiement ou de la sélection de domaine.

assist-user-limits-title = Demande par utilisateur et limites de token

assist-user-limits-help = Définissez des politiques d'utilisation individuelles pour un utilisateur. Ces limites et les limites du profil du fournisseur partagé s'appliquent. Les locks de déploiement et de domaine restent autorisés.

assist-user-directory-unavailable = Le catalogue d'utilisateurs n'est pas disponible avec vos autorisations actuelles.Encrivez l'ID de compte exact si vous êtes autorisé à gérer ses paramètres.

assist-policy-user = compte utilisateur

assist-policy-profile = Profil de fournisseur

assist-policy-locked = Un déploiement ou un blocage de domaine contrôle la politique de cet utilisateur. modifier cette politique avant de sauvegarder un utilisateur surride.

assist-profile-missing = Un profil non disponible ({ $id })

assist-profile-selection-invalid = Choisissez un profil disponible ou le point de déploiement.

assist-user-policy-saved = Il a sauvé la politique pour { $user }.

assist-user-policy-removed = Supprimer la surrange pour { $user }.

assist-user-policy-save = Réserver la politique d'utilisateur

assist-user-policy-remove = Supprimer la surride

assist-user-policy-remove-title = Supprimer la surrange pour { $user }?

assist-user-policy-remove-help = L'utilisateur hérite de la politique de déploiement ou de domaine. leurs données de boîte mail sont inchangées.

assist-user-policy-empty = Aucun surplus d’utilisateur individuel n’est stocké.

assist-user-limits-summary = Politique de demande individuelle et de token

assist-profile-include-usage = Utilisation de token streaming

assist-profile-include-usage-help = Seulement lorsque ce fournisseur prend en charge OpenAI stream_options.include_usage. Les comptes rapportés par le fournisseur remplacent les réservations estimées après une réponse complète.

assist-profile-discover-models = Découvrir les modèles

assist-profile-discover-models-help = Lire les identifiants de modèle en utilisant le point de fin de ce profil sauvé et la clé stockée. Sauver les changements de point de fin d'abord. Vous pouvez toujours entrer un modèle manuellement.

assist-profile-capabilities = Les capacités de prévision : { $capabilities }

assist-profile-documentation = Documentation du fournisseur

assist-profile-transcription-model = Modèle de dictation (optionnel)

assist-profile-transcription-help = Seulement si le fournisseur prend en charge les audio/transcriptions compatibles avec OpenAI. L'API Anthropic Messages ne fournit pas de dictation.

assist-profile-api-version = Version de l’API Azure (optionnelle)

assist-profile-anthropic-version = Version API Anthropic (optionnelle)

assist-profile-auth-mode = Authentication et facturation

assist-profile-auth-api = Clé / Point de fin local

assist-profile-subscription-help = Utilisez un client officiel non modifié approuvé par l'administrateur. Chaque profil est lié à un compte avec des créances isolées; que l'utilisateur connecte sa propre souscription dans les paramètres de l'IA.

assist-profile-subscription-program = Client approuvé exécutable (path absolu)

assist-profile-subscription-home = Directoire de base de crédit privée (path absolu)

assist-profile-subscription-owner = L’identité du compte de propriétaire

assist-profiles-tab-statistics = Statistiques
