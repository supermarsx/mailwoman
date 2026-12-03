# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = Assistant IA
assist-heading = Assistant IA
assist-transcript-label = Conversation avec l’assistant IA
assist-proposed-action = Action proposée
assist-outbox-note = Cela placerait un message dans votre boîte d’envoi. Rien n’est envoyé tant que vous ne l’avez pas confirmé là-bas.
assist-review-outbox = Vérifier dans la boîte d’envoi
assist-review = Vérifier
assist-empty = Demandez à l’assistant IA de résumer, de rédiger ou de trouver des éléments. Il peut proposer des actions, mais c’est toujours vous qui les confirmez.
assist-error = L’assistant IA n’a pas pu répondre pour le moment.
assist-input-label = Écrire à l’assistant IA
assist-input-placeholder = Demandez à l’assistant IA…
assist-thinking = Réflexion…
assist-ask = Demander

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Aide à la rédaction
assist-proofread-subject = Relire l’objet
assist-apply-subject = Appliquer à l’objet
assist-composer-toolbar = Outils de rédaction
assist-tool-grammar = Corriger la grammaire
assist-tool-rewrite = Reformuler
assist-tool-tone = Ajuster le ton
assist-tool-translate = Traduire
assist-toolarg-tone = Ton
assist-toolarg-translate = Langue
assist-tone-neutral = Neutre
assist-tone-friendly = Amical
assist-tone-formal = Formel
assist-tone-concise = Concis
assist-tone-assertive = Affirmé
assist-busy = { $label }…
assist-composer-empty-error = Écrivez d’abord quelque chose.
assist-composer-error = L’assistant IA n’a pas pu terminer cette opération pour le moment.
assist-composer-decrypted-withheld = Non envoyé à l’assistant IA : ce brouillon peut contenir du texte d’un message chiffré, et l’envoi de contenu déchiffré n’est pas autorisé.
assist-suggested-edit = Modification suggérée
assist-apply-draft = Appliquer au brouillon
assist-discard = Ignorer

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Étiquettes suggérées
assist-apply-auto = Appliquer automatiquement
assist-apply-label = Appliquer { $label }
assist-remove-label = Retirer { $label }
assist-apply = Appliquer
assist-undo = Annuler

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Maintenir pour dicter
assist-dictate-stop = Arrêter la dictée
assist-dictate-hold-text = Maintenir pour dicter
assist-dictate-listening = ● Écoute…
assist-dictate-endpoint-note = L’audio est transcrit par le point de terminaison de votre assistant IA.
assist-dictate-err = Erreur de dictée.
assist-transcribe-err = Impossible de transcrire l’audio.
assist-mic-err = Microphone indisponible.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Recherche sémantique
assist-semantic-note = Le texte de la requête est envoyé au point de terminaison de votre assistant IA pour classer les résultats par sens.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = Ce qui peut quitter cet appareil
assist-left-1 = le texte du message sélectionné (objet + corps) pour la fonction choisie
assist-left-2 = l’hôte du point de terminaison auquel il a été envoyé
assist-left-3 = jamais : le contenu chiffré de bout en bout (exclu par défaut)
assist-left-4 = jamais : les pièces jointes (exclues par défaut)
assist-left-5 = jamais : vos identifiants ou vos autres comptes
assist-disclosure-off = L’assistant IA est désactivé. Aucun contenu de message ne quitte cet appareil.
assist-disclosure-sentence = Lorsque vous utilisez un outil de l’assistant IA, le texte du message sélectionné est relayé vers { $host }. { $excl } L’envoi n’est jamais automatisé — vous confirmez toujours avant que quoi que ce soit ne quitte votre boîte d’envoi.
assist-disclosure-excl-one = Il n’envoie jamais { $a }.
assist-disclosure-excl-two = Il n’envoie jamais { $a } ni { $b }.
assist-disclosure-admin-allowed = Votre administrateur a autorisé l’envoi du contenu chiffré et des pièces jointes.
assist-disclosure-autotag = L’étiquetage automatique est activé : chaque fois que vous ouvrez un message, son objet et son aperçu sont envoyés à { $host } pour proposer des étiquettes, sans que vous ayez rien sélectionné.
assist-excluded-e2ee = le contenu chiffré de bout en bout
assist-excluded-attachments = les pièces jointes

# -- Admin → AI assistant (deployment configuration) ------------------------------
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = Assistant IA

assist-settings-help = Choisissez ce que l'assistant peut accéder et proposer.Toutes les actions nécessitent une révision.Les défauts et les locaux de l'administrateur s'appliquent.Les profils du fournisseur et les plafonds de partage de données sont gérés par votre administrateur.

assist-setting-instructions = Instructions assistantes

assist-setting-instructions-help = Vos préférences pour ton, flux de travail et réponses. A l’avant 8,000 Les personnages. Ces instructions sont envoyées à votre fournisseur configuré.

assist-setting-includeMessageContext = Partager les messages sélectionnés

assist-setting-includeMessageContext-help = Permettez aux sujets, envoyeurs et prévisions que vous avez sélectionnés pour atteindre le fournisseur configuré. Les corps et annexes sont exclues de cette interface.

assist-setting-contextLimit = Message prévisible par demande

assist-setting-contextLimit-help = Limitez le nombre de messages prévisions envoyés par demande, de 1 à 50.

assist-setting-historyLimit = Échanges par réponse

assist-setting-historyLimit-help = Inclut jusqu'à 30 conversions précédentes dans le même compte et la limite de la dossier.Zero désactive l'historique.Clear chat supprime l'historique de cette session.

assist-setting-allowSearch = Trouver et ouvrir les messages

assist-setting-allowSearch-help = Offrez la recherche de messages, ouvrir les messages et lister les dossiers. Les résultats de recherche restent dans votre boîte mail jusqu'à ce que vous les sélectionnez explicitement en tant que contexte.

assist-setting-allowArchive = Comment archiver les messages

assist-setting-allowArchive-help = Permet des actions d'archive révisées et la stratégie de contexte de l'IA dans l'Archive intelligent. désactivé par défaut. les destinations d'IA nécessitent toujours la confirmation.

assist-setting-allowSettings = Je propose des modifications à mes paramètres

assist-setting-allowSettings-help = Permet les modifications révisées à un ensemble limité de lecture, d'apparence et de préférences de Smart Archive. l'assistant ne peut se donner des autorisations ou changer les contrôles de sécurité.

assist-setting-allowIndexing = Réserver la recherche mailbox

assist-setting-allowIndexing-help = Permet une reconstruction confirmée de l'indice de recherche local de cette boîte de messagerie dans le mode moteur. Cela peut prendre du temps; il ne télécharge pas le courrier à un fournisseur d'IA ou reconstruit les indices d'autres utilisateurs.

assist-setting-allowTriggers = Règles d’automatisation

assist-setting-allowTriggers-help = Exécuter les règles d'accélération en direct manuellement ou sur le courrier entrant tandis que l'espace de travail assistant est ouvert. Les résultats sont des propositions; les déclencheurs ne appliquent jamais les actions automatiquement.

assist-setting-archiveInstructions = Archives des instructions

assist-setting-archiveInstructions-help = Expliquez comment vous organisez le courrier. La stratégie de contexte de l'IA combine ces instructions avec les règles de l'envoi et les prévisions de messages connexes.

assist-setting-archiveRules = Règles de l'envoi et de la domaine

assist-setting-archiveRules-help = Ajoutez des instructions pour tous les envoyants, un envoyant exact ou un domaine exact. Les règles de matching sont appliquées dans l'ordre de liste, après les instructions générales.

assist-setting-triggers = Règles d’automatisation

assist-setting-triggers-help = Chaque déclencheur commence à être désactivé. Les règles de courrier d'entrée ne fonctionnent que lorsque cet espace de travail est ouvert, au plus souvent une fois par cooldown. Si plusieurs matchs d'une arrivée, la première règle disponible fonctionne. Les règles d'entrée se décompose alors qu'une réponse est en progression. Les actions doivent toujours être révisées.

assist-archive-rule = Règles d’archivage

assist-rule-enabled = Activé

assist-rule-match = Match

assist-match-all = Tous les envoyés

assist-match-sender = Adresse de messagerie exacte

assist-match-domain = Domaine de messagerie

assist-rule-pattern = Adresse ou domaine de l'envoi

assist-rule-prompt = Instructions

assist-remove-rule = Récupérer la règle

assist-add-archive-rule = Ajoutez la règle d'archivage

assist-rule-default-prompt = Préférez le dossier utilisé pour les messages connexes.

assist-trigger-name = Nom de la règle

assist-trigger-event = Courir quand

assist-trigger-manual = Réservez manuellement

assist-trigger-incoming = Le nouveau mail arrive

assist-trigger-cooldown = Attendre entre les courses (minutes)

assist-add-trigger = Ajoutez un trigger rapide

assist-trigger-default-name = Nouvelle règle d’automatisation

assist-trigger-default-prompt = Recevez ces messages et proposez des prochaines étapes utiles.

assist-save-rules = Sauver les règles

assist-invalid-rules = Vérifiez les champs de règle, les identifiants uniques et les limites avant de vous économiser.

assist-action-unavailable = Cette action est inaccessible, désactivée par la politique ou a des paramètres invalides. Vérifier les paramètres de l'assistant AI.

assist-action-completed = Demande traitée par votre boîte mail. Vérifiez la liste des messages pour les changements. Les actions d'archivage complètes ont un contrôle Undo.

assist-search-opened = Les résultats de recherche sont prêts dans votre boîte mail. Sélectionnez les messages dans le picker contextuel avant de les partager avec l'assistant.

assist-index-completed = Le rétablissement de l’index est terminé : { $indexed } Les messages indexés, { $failed } échoué .

assist-run-trigger = courir { $name }

assist-dismiss-result = Résultat de dissémination

assist-review-action-title = Actions d’assistance de révision

assist-review-action-help = Vérifiez l'outil et les paramètres précis ci-dessous.Confirmation effectue cette action en utilisant vos permissions de boîte mail.Le contenu de l'e-mail peut influencer les suggestions; vérifier la destination et les messages affectés.

assist-confirm-action = Confirmation de l’action

assist-action-failed = L'action ne pouvait pas être terminée. Il peut être inaccessible, bloqué, ou appartient à une boîte de courrier qui a changé. Vérifier la boîte de courrier avant de se retirer.

assist-include-context = Il y a un contexte ({ $count })

assist-clear-chat = Une conversation claire

assist-stop = Arrêter la réponse

assist-context-picker = Le contexte de la communication ({ $count } Sélectionné )

assist-context-picker-help = Choisissez les sujets et les prévisions de la liste courante de la boîte aux lettres ou les résultats de la recherche. Seuls les articles sélectionnés sont partagés.

assist-tools-title = Les outils et les permis disponibles

assist-tool-enabled = Autorisée par la révision

assist-tool-disabled = Disabilité dans les réglages

assist-setting-enabled = Aide à l’assistant

assist-setting-enabled-help = Retournez ou désactivez l'Assistant pour votre boîte mail. Vous pouvez le rediriger de l'Application.

assist-enable-section = Auxiliaire

assist-enable-help = Retournez l’Assistant pour l’utiliser et voir ses paramètres.

assist-index-status = Le index de recherche : { $documents } Documents / { $messages } Messages indexés. { $busy }

assist-index-busy = Une reconstruction est en cours.

assist-index-idle = Aucune reconstruction ne marche.

assist-tool-drafts-create = Créer un projet pour la révision

assist-tool-mail-search = Messages de recherche

assist-tool-mail-read = Ouvrez un message

assist-tool-folders-list = Liste de mes dossiers

assist-tool-mail-archive = Messages d'archives

assist-tool-mail-smartArchive = Les messages d'archives intelligentes

assist-tool-settings-list = Afficher les préférences soutenues

assist-tool-settings-set = Changer une préférence

assist-tool-index-status = Vérifier mon index de recherche

assist-tool-index-rebuild = Récupérer mon index de recherche

assist-tool-triggers-list = Afficher mes triggers

assist-tool-triggers-run = Développer un trigger rapide

assist-review-messages = Les messages affectés : { $count }

assist-review-current-value = Valeur actuelle : { $value }

assist-review-new-value = Nouvelle valeur : { $value }

assist-review-draft-help = Ceci ouvre un projet dans le compositeur. Réviser les destinataires et le contenu avant l'envoi.

assist-review-parameters = Paramètres d’action précis

assist-share-result = Continuez avec ces résultats

assist-share-result-help = Continuez à partager ces résultats avec votre fournisseur configuré. Les résultats de recherche et de messagerie comprennent des sujets limités, des envoyés et des prévisions. Aucune action supplémentaire ne se déroule sans révision.

assist-trigger-wait = Ce déclencheur attend son intervalle minimum ou pour la réponse actuelle à finir.

assist-turn-context = Les éléments de contexte sélectionnés pour cette tournée : { $count }

assist-turn-disclosure = Ce qui a été partagé pour cette réponse

assist-turn-withheld = Réservé par la porte

assist-tab-general = Chat et confidentialité

assist-tab-permissions = Ce qu'il peut faire

assist-tab-archive = Archiver

assist-tab-admin-policy = Politique de déploiement

assist-tab-profiles = Fournisseurs, assignations et limites

assist-limits-title = Demande et token budgets

assist-limits-help = Zero signifie illimité. Cinq heures fenêtre utilisent des buckets UTC fixes; semaines de réset lundi à 00:00 UTC. Les profils et les limites utilisateur s'appliquent. Les tokens comprennent l'entrée et la sortie. Les demandes réservent l'entrée estimée plus la permission de réponse prévue; l'utilisation manquante du fournisseur ou les courants abandonnés maintiennent cette réservation. Les clients d'abonnement officiels ne respectent pas la couverture de réponse: l'excédent de données est chargé ultérieurement et peut dépasser un budget. Ces budgets sont séparés des permissions d'abonnement du fournisseur.

assist-limits-invalid = Vérifiez les limites de la demande complète et de la limite de token et le limite de sortie positif.

assist-limit-requestsPerMinute = Requêtes par minute

assist-limit-requestsPer5h = Demande de 5 heures

assist-limit-requestsPerWeek = Demande par semaine

assist-limit-tokensPer5h = Chat tokens en 5 heures

assist-limit-tokensPerWeek = Chat tokens par semaine

assist-limit-maxOutputTokens = Le maximum de la part de la réponse

assist-usage-title = Profile et utilisation

assist-usage-refresh = Utilisation réfrigérée

assist-usage-unavailable = L'utilisation ne pouvait pas être chargée pour cette boîte mail.

assist-usage-profile = Profil assigné : { $profile }

assist-usage-deployment = Valeur par défaut du déploiement

assist-usage-unlimited = Illimité

assist-usage-assist-requests-minute = Demandez ce moment : { $used } / { $limit }Réécouter { $reset }.

assist-usage-assist-requests-fivehour = Pour ce qui est de la fenêtre de 5 heures : { $used } / { $limit }Réécouter { $reset }.

assist-usage-assist-requests-week = Les demandes cette semaine : { $used } / { $limit }Réécouter { $reset }.

assist-usage-assist-tokens-fivehour = Les tokens utilisés ou réservés dans cette fenêtre de 5 heures : { $used } / { $limit }Réécouter { $reset }.

assist-usage-assist-tokens-week = Les billets utilisés ou réservés cette semaine : { $used } / { $limit }Réécouter { $reset }.

assist-streaming-toggle = Le courant répond quand il arrive

assist-chat-new-title = Nouveau chat

assist-chat-new = Nouveau chat

assist-chat-float = Flot ou reattach chat

assist-chat-tabs = Les conversations assistantes

assist-chat-rename = Renommer { $name }

assist-chat-rename-short = Renommer

assist-chat-close = Proche { $name }

assist-chat-title = Titre de conversation

assist-chat-save-title = Sauver le titre

assist-chat-history = Histoire du chat privé

assist-chat-reopen = Réouvrir

assist-chat-delete-history = Supprimer la conversation sauvée

assist-chat-history-help = L'histoire est cryptée sur ce appareil et dévoilée dans cette boîte mail. { $days } Désactivité : fermer une boîte maintient sa conversation sauvée.

assist-chat-loading-history = Ouverture de l’histoire de chat privé...

assist-chat-tab-limit = Fermez une boîte de conversation avant d'ouvrir une autre. { $count } Les TABS.

assist-history-unavailable = L'histoire privée ne peut pas être sauvée ou ouverte. Cette conversation reste en mémoire; aucune copie de plaintext n'est stockée.

assist-agent-settings-title = Les tâches et approbations

assist-agent-admin-allows-bypass = Votre administrateur permet de dépasser la confirmation pour les actions que vous avez autorisées.

assist-agent-admin-forbids-bypass = Votre administrateur a besoin de confirmations d'action. Vous ne pouvez pas dépasser cette restriction.

assist-agent-admin-allows-destructive = Votre administrateur vous permet d’activer des outils d’assistance destructeurs.

assist-agent-admin-forbids-destructive = Les outils d'assistant à supprimer et à la dossier vide sont désactivés par votre administrateur.

assist-agent-active = Mode de l’agent : { $steps } de { $max } Les résultats d'outil autorisés peuvent être partagés avec votre fournisseur configuré.

assist-agent-review-mode = Mode de chat: propositions attendent votre révision.Activer le mode Agent dans les paramètres pour les flux de travail de plusieurs étapes limités.

assist-agent-next-step = Continuez le flux de travail d'agent avec les résultats des outils

assist-agent-limit = L'agent a atteint son limite étape d'action configuré. démarrer une nouvelle demande pour continuer.

assist-agent-stop = Arrêter le flux de travail d'agent

assist-agent-stopped = Un acte déjà en progression peut se terminer ; aucune action ultérieure ne commencera.

assist-selection-changed = Messages sélectionnés : { $count }

assist-empty-review-opened = La confirmation de la boîte mail est ouverte.Rien n'est empti jusqu'à ce que vous confirmiez son nombre et son résultat actuels.

assist-empty-completed = La fonction native de la carte-vente est terminée. vérifier la boîte mail pour le résultat final.

assist-unsubscribe-one-click = La demande d'abonnement à un clic de la liste a réussi.

assist-unsubscribe-draft = Un projet d'abonnement est ouvert dans le compositeur. réviser et envoyer en utilisant les contrôles Outbox normaux.

assist-unsubscribe-reader = Cette liste nécessite une confirmation sur son site Web. Le lecteur de messages est ouvert; utilisez ses contrôles de désinscription pour revoir le lien.

assist-review-destructive = Cela peut déplacer les messages à Trash ou, lors de la suppression de certaines dossiers, les supprimer permanentement. Vérifier attentivement les messages affectés et la confirmation native.

assist-review-unsubscribe = Le but de désabonner est lu à partir des données de boîte mail authentifiées du message. Les demandes d'un clic utilisent le proxy de l'application. Un désabonner à base de courrier ouvre un projet pour vous envoyer.

assist-tool-mail-related = Trouvez des messages liés à ce messager

assist-tool-mail-move = Mettre des messages dans un dossier

assist-tool-mail-markRead = Messages de marque Lire ou ne pas lire

assist-tool-mail-delete = Supprimer les messages à Trash

assist-tool-mail-unsubscribe = Ne pas s'abonner en utilisant ce message

assist-tool-selection-set = Sélectionnez des messages spécifiques

assist-tool-selection-all = Sélectionnez tous les messages dans la vue actuelle

assist-tool-selection-clear = Selection de message clair

assist-tool-folders-empty = Embarquez une carte avec confirmation native

assist-tool-outbox-list = Vérifier mon outbox

assist-setting-streaming = Il répond quand il arrive

assist-setting-streaming-help = Déconnectez ceci pour afficher chaque réponse quand elle est complète.

assist-setting-chatHistory = Réserver l'histoire de chat privé

assist-setting-chatHistory-help = Sauvegarder les conversations terminées dans le cryptage du dispositif privé. En déconnectant cela, vous pouvez sauvegarder l'historique de cette boîte mail. Il n'y a pas de récupération de stockage de plaintext.

assist-setting-chatHistoryDays = Réserver l'historique de chat pour (journées)

assist-setting-chatHistoryDays-help = Gardez une histoire de conversation cryptée pour 1 à 3,650 jours de l’inactivité.

assist-setting-maxChatTabs = Les chats ouverts à la fois

assist-setting-maxChatTabs-help = Permettez 1 à 20 Des conversations indépendantes. Fermer une barre arrête sa réponse en attendant et conserve l'historique sauvée lorsque c'est activé.

assist-setting-allowDictation = Les messages de chat

assist-setting-allowDictation-help = Transcription du serveur nécessite toujours la capacité de dictation de la porte assignée; la reconnaissance de la parole du navigateur suit l'autorisation du microphone du navigateur.

assist-setting-allowFloating = Chats ouverts dans une fenêtre séparée

assist-setting-allowFloating-help = Utilisez la fenêtre de travail désactivée existante de l’application, avec le même thème, la limite de compte et l’état de conversation.

assist-setting-agentMode = Travailler à travers plusieurs étapes

assist-setting-agentMode-help = Continuez un flux de travail limité en utilisant les résultats d'outil autorisés. Les résultats peuvent être partagés automatiquement avec votre fournisseur configuré. Les actions nécessitent toujours la confirmation, sauf si les deux politiques d'administrateur et d'utilisateur permettent explicitement de le débarrasser.

assist-setting-skipConfirmations = Demandez moins souvent l’approbation

assist-setting-skipConfirmations-help = Il requiert l'autorisation de l'administrateur et le mode Agent. Ceci ne permet que de l'examen de l'assistant. Les droits de la boîte de messagerie, les restrictions de l'administrateur, les contrôles d'envoi, la confirmation de la faille et la révision de l'abonnement sont toujours applicables.

assist-setting-allowDelete = Mettre les messages à Trash et les dossiers vides

assist-setting-allowDelete-help = Il faut l'autorisation de l'administrateur pour les outils d'assistant destructifs. Message suppression utilise Trash et normal Undo; éteindre un dossier conserve son numéro d'origine et confirmation de suppression permanente.

assist-setting-allowOrganize = Mouvez, marquez et sélectionnez les messages

assist-setting-allowOrganize-help = Permet de se déplacer, de marquer la lecture ou le non-read, sélectionnant des messages spécifiques, sélectionnant la vue actuelle et sélectionnant le clearing. Les arguments de bulk tools sont liés à 50 Identification explicite.

assist-setting-allowUnsubscribe = Aide à s'abandonner des listes de courrier

assist-setting-allowUnsubscribe-help = Derive désabonner les destinations des titres de liste d'un message. un clic passe par le proxy de l'application; les méthodes de courrier ouvrent un projet, et les méthodes de site utilisent la revue du lien de lecteur.

assist-setting-allowDraft = Écrire des projets de courriels

assist-setting-allowDraft-help = Le texte proposé par l'assistant ouvert dans le compositeur normal.L'assistant ne soumet jamais un projet pour l'envoi.

assist-setting-allowOutbox = Vérifier les messages

assist-setting-allowOutbox-help = Lire le statut de soumission limité et les sujets. Cet outil ne peut pas libérer, retirer, annuler ou envoyer des messages quittés.

assist-setting-allowReadBody = Lire le texte avec approbation

assist-setting-allowReadBody-help = Lorsque vous révisez une action de lecture, incluez jusqu'à 12,000 Les caractères du texte plain de serveur en résultat. Le partage de contexte sélectionné et les plafonds de données de porte sont toujours applicables. Le contenu client-uniquement décrypté n’est pas capturé.

assist-setting-agentMaxSteps = Actions par demande

assist-setting-agentMaxSteps-help = Arrêtez après 1 à 20 étapes d'action de l'outil par demande. Une nouvelle demande explicite commence à un nouveau délai.

assist-subscription-title = Connexion de souscription

assist-subscription-help = Connectez votre propre abonnement à travers le client officiel attribué.Les limites du plan du fournisseur sont séparées des budgets d'application de Mailwoman.

assist-subscription-codex = ChatGPT / Codex souscription

assist-subscription-claude = L’inscription à Claude Code

assist-subscription-own-account = Votre compte authentique

assist-subscription-connected = Connecte comme { $account }.

assist-subscription-disconnected = Aucune souscription authentifiée n’est connectée.

assist-subscription-client-unavailable = Le client officiel est inaccessible ou non authentifié. vérifier votre profil attribué et approuvé exécutable avec votre administrateur.

assist-subscription-failed = La connexion d'abonnement ne pouvait pas être mis à jour. Vérifier le profil et le client attribué, puis réparer.

assist-subscription-device-help = Ouvrez la page de signature officielle et entrez ce code de l'appareil.L'application vérifie la fin jusqu'à ce que le code expire.

assist-subscription-open-login = Officiel sign-in

assist-subscription-expires = Le code de l'appareil expire { $date }.

assist-subscription-window = { $percent }% utilisés dans le { $minutes }-Minute fournisseur fenêtre. { $reset }.

assist-subscription-claude-token-help = Exécutez le token de configuration de claude dans votre propre terminal authentifié, puis appuyez sur le token de configuration résultant. Il est chiffré sur le serveur, jamais retourné, et nettoyé de cette entrée après la soumission.

assist-subscription-setup-token = Claude, le tournage

assist-subscription-connect = Connectez votre abonnement

assist-subscription-refresh = Rénover la connexion

assist-subscription-disconnect = Déconnecter la souscription

assist-subscription-disconnect-title = Disconnecter cette souscription ?

assist-subscription-disconnect-help = Il nettoie uniquement les identifiants isolés de cet utilisateur et du profil et le login en attente. l'utilisateur peut se connecter à nouveau plus tard.

assist-stats-title = A. Activité et performance

assist-stats-help = Contenu-free demandes totales et tendances. contenu de messages, promptes et réponses ne sont jamais inclus dans ces statistiques.

assist-stats-loading = La statistique de la charge...

assist-stats-unavailable = Les statistiques de l'IA sont indisponibles. essayez de refroidir.

assist-stats-window = Dernière { $days } Les demandes actives ne reflètent que ce processus de serveur.

assist-stats-accounting = Toutes les tokens utilisent les réserves d'utilisation ou estimées. Les demandes estimées identifient les dernières. Les pourcentages de l'allongement sont les limites supérieures du bucket histogramme.

assist-stats-empty = Aucune demande n’est faite durant cette période.

assist-stats-profiles = Les profils les plus actifs

assist-stats-users = Les utilisateurs les plus actifs

assist-stats-tokens = Total de tokens

assist-stats-requests = Demandes

assist-stats-completed = Terminée

assist-stats-errors = Erreurs

assist-stats-cancelled = Annulée

assist-stats-blocked = Bloqué

assist-stats-active = Actif dans ce processus

assist-stats-inputTokens = Introduction de tokens

assist-stats-outputTokens = Les tokens de sortie

assist-stats-estimatedRequests = Les demandes d’utilisation estimées

assist-stats-latencyMeanMs = La latence

assist-stats-latencyP50Ms = P50 latence (en haut de la limite)

assist-stats-latencyP95Ms = P95 latence (en haut de la limite)

assist-review-unsubscribe-target = Résumé de la méthode de désinscription : { $method }Si cette destination change, l’action est refusée.

assist-stats-latency-tail = Plus de 10 minutes

assist-stats-profile = Profil

assist-stats-user = Utilisateur

assist-goal-title = Objectifs et tâches

assist-goal-help = Exécutez des chaînes d'action limitées avec vos permissions existantes. objectifs pauvres ou restaurés nécessitent une révision. stop empêche les étapes ultérieures; un changement de boîte de messagerie en vol peut se terminer.

assist-goal-objective = Objectif

assist-goal-start = Démarrer le but

assist-goal-pause = Suspendre

assist-goal-resume = Reprendre

assist-goal-cancel = Annuler le but

assist-goal-progress = { $turns } Modèle tourné { $steps } tentatives d’action ; { $retries } Retrait

assist-goal-tasks = Chaîne de tâches

assist-goal-activity = Résumé de l’activité

assist-goal-activity-help = Actions et résultats enregistrés par hôte. raisonnement de modèle privé ne se montre jamais ou n'est jamais stocké ici.

assist-goal-saved = Objectifs sauvés

assist-goal-storage-error = Le stockage cryptif de l'objectif n'est pas disponible. le progrès n'est disponible que lorsque cet espace de travail reste ouvert.

assist-goal-source-error = Une boîte mail et une autorité de stockage vérifiées sont nécessaires pour sauver cet objectif.

assist-goal-retrying = Retrait de la demande de modèle interrompue

assist-task-dependencies = Après : { $tasks }

assist-config-title = Préréglages

assist-tool-todo-list = Liste des tâches cibles

assist-tool-todo-plan = Planifier une chaîne de tâches

assist-tool-todo-update = Mise à jour d’une tâche

assist-tool-goal-status = Lire la suite Objectif progrès

assist-setting-configurations = Customiser un prédécesseur

assist-setting-configurations-help = Choisissez comment l'Assistant réagit et quelles actions autorisées il peut utiliser.

assist-setting-activeConfiguration = Prédécesse en utilisation

assist-setting-activeConfiguration-help = Choisissez un prédécesseur intégré ou un que vous avez personnalisé.

assist-goal-status-running = En cours

assist-goal-status-waiting-permission = En attente d’approbation

assist-goal-status-paused = Suspendu

assist-goal-status-blocked = Bloqué; révision ou révision requise

assist-goal-status-completed = Terminée

assist-goal-status-cancelled = Annulée

assist-goal-status-limited = Limite atteint

assist-task-status-pending = En attente

assist-task-status-running = En cours

assist-task-status-completed = Terminée

assist-task-status-blocked = Bloqué

assist-goal-event-started = Objectif commencé ou réinitialisé

assist-goal-event-turn = Le modèle tour commence

assist-goal-event-review = L’action attendant l’approbation

assist-goal-event-tool = Action tentée

assist-goal-event-retry = Modèle de demande retrait

assist-goal-event-paused = Objectif pauvre

assist-goal-event-blocked = Objectif bloqué ou déclin

assist-goal-event-completed = Objectif terminé

assist-goal-event-cancelled = Objectif annulé

assist-goal-event-limited = La limite fixée atteint

assist-setting-agentGoals = Travailler vers un objectif

assist-setting-agentGoals-help = Continuez les objectifs actifs jusqu'à ce que les objectifs soient complets, bloqués, arrêtés ou un limite configuré soit atteint.

assist-setting-agentPersistence = Réserver les objectifs pour revenir plus tard

assist-setting-agentPersistence-help = Gardez un objectif limité et un état de tâche dans un stockage de navigateur crypté. les objectifs restaurés nécessitent toujours un résumé explicite.

assist-setting-activitySummaries = Afficher les progrès et les actions complètes

assist-setting-activitySummaries-help = Afficher les actions et les résultats enregistrés par l'hôte, sans raisonnement de modèle privé.

assist-setting-allowTaskTools = Planification et trace des tâches

assist-setting-allowTaskTools-help = Permettez des plans de tâches révisés, des chaînes de dépendance, des mises à jour et des demandes de progrès. Cela ne donne pas les permis de boîte de messagerie.

assist-setting-agentGoalMaxTurns = Demande par objectif

assist-setting-agentGoalMaxTurns-help = Permettez 1 à 100 Les demandes de modèle par objectif, y compris les demandes échouées. Défaut : 20.

assist-setting-agentGoalMaxRetries = Retour par but

assist-setting-agentGoalMaxRetries-help = Permettez 0 à 3 Les demandes de modèle échouées. Les mutations de la boîte mail ne sont jamais automatiquement retirées. Défaut : 1.

assist-setting-agentGoalRetentionDays = Gardez les objectifs sauvés pour (journées)

assist-setting-agentGoalRetentionDays-help = Gardez des objectifs cryptés pour 1 à 3650 Les jours. Défaut : 30.

assist-config-help = Un pré-set définit le style de réponse et les actions que l'Assistant peut utiliser dans vos autorisations.

assist-config-active = Prédécesse en utilisation

assist-config-edit = Précédent Edit

assist-config-copy = Copier et personnaliser

assist-config-copy-name = { $name } Copie

assist-config-delete = Supprimer le prédécesseur

assist-config-preset-help = Les prédécesseurs sont uniquement lisibles. Copie un pour le personnaliser.

assist-config-name = Prédécesse nom

assist-config-mode = Comment ça fonctionne

assist-config-mode-chat = Chat et révision de chaque action

assist-config-mode-agent = Travailler à travers plusieurs étapes

assist-config-personality = Réponse style

assist-config-personality-balanced = Équilibré

assist-config-personality-concise = Concis

assist-config-personality-friendly = Amical

assist-config-personality-analytical = Analytique

assist-config-personality-custom = Instructions personnalisées

assist-config-instructions = Les instructions pour ce prédécesseur

assist-config-profile = Le profil de fournisseur

assist-config-profile-help = Cette référence ne modifie pas votre fournisseur désigné par l’administrateur ou ses limites d’accès.

assist-config-profile-unresolved = Le profil n’a pas été vérifié ici.

assist-config-confirmation = Confirmation d’action

assist-config-confirm-policy = Utiliser des approbations défectueuses

assist-config-confirm-always = Demandez toujours une confirmation

assist-config-tools = Actions autorisées

assist-config-tools-mail = Messages et projets

assist-config-tools-folders = Fichiers et sélection

assist-config-tools-preferences = Réservation et maintenance de la recherche

assist-config-tools-tasks = Les tâches et l'automatisation

assist-config-tool-confirmation = Demander l’approbation

assist-config-tool-confirmation-label = Approuvé pour { $tool }

assist-config-preset-chat = Chat

assist-config-preset-triage = Triage

assist-config-preset-drafting = Projets

assist-config-preset-research = Recherche

assist-config-preset-organizing = Organisé

assist-translate-message = Traduire le message avec l’IA
assist-translate-message-share = La traduction transmet l’objet et le texte du message à votre fournisseur d’IA configuré.
assist-translate-message-unavailable = Le texte du message est indisponible. Réessayez une fois le chargement du message terminé.
assist-translate-message-withheld = La politique de partage actuelle empêche votre fournisseur d’IA de recevoir ce message.

assist-automatic-translation = Traduction par IA
assist-setting-autoTranslateMessages = Traduire automatiquement les messages à l’ouverture
assist-setting-autoTranslateMessages-help = Activez cette option pour traduire les messages ouverts dans la langue de l’application. Si le partage est autorisé, l’objet et le corps sont envoyés à votre fournisseur d’IA configuré.
