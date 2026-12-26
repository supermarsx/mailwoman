# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-title = Conservation du journal d'audit
admin-retention-intro = Durée de conservation des entrées d'audit, par catégorie. Une catégorie sans valeur propre suit la valeur par défaut ; sans valeur par défaut, toutes les entrées sont conservées. Une conservation légale arrête le nettoyage de sa catégorie, et une conservation légale sur la valeur par défaut l'arrête pour toutes. Les modifications et les nettoyages sont consignés dans le journal d'audit.
admin-retention-loading = Chargement de la politique de conservation…
admin-retention-unavailable = La conservation du journal d'audit n'est pas disponible sur ce serveur.
admin-retention-never = Aucune entrée n'a encore été nettoyée.

# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = Chaque stockage, ce qu'il contient et ce qui le nettoie sont décrits dans docs/admin/retention.md.
admin-retention-stats = Nettoyeur
admin-retention-tile-last = Dernier nettoyage
admin-retention-tile-next = Prochain nettoyage
admin-retention-tile-removed = Lignes supprimées au dernier nettoyage
admin-retention-tile-state = État
admin-retention-state-on = Activé
admin-retention-state-off = Désactivé
admin-retention-state-running = En cours
admin-retention-none = Non planifié
admin-retention-run-heading = Lancer le nettoyage
admin-retention-dry-run = Aperçu (essai à blanc)
admin-retention-dry-running = Comptage…
admin-retention-dry-result = Lignes qui seraient supprimées ou réduites : { $total }
admin-retention-dry-none = Rien n'est plus ancien que sa limite.
admin-retention-run-confirm = Lancer maintenant
admin-retention-run-started = Le nettoyage a démarré. Les comptes sont mis à jour à sa fin.
admin-retention-run-refresh = Actualiser
admin-retention-held = { $count } compte(s) sont sous conservation légale et sont ignorés.
admin-retention-stores = Stockages
admin-retention-col-store = Stockage
admin-retention-col-data = Contient
admin-retention-col-limit = Conservation
admin-retention-col-rows = Lignes
admin-retention-col-size = Taille
admin-retention-col-last = Dernier nettoyage
admin-retention-col-purged = Total supprimé
admin-retention-col-owner = Supprimé par
admin-retention-owner-sweeper = Nettoyage de conservation
admin-retention-owner-existing = Sa propre tâche
admin-retention-limit-days = { $days } jours
admin-retention-limit-grace = { $days } jours après expiration
admin-retention-limit-ip = Réduit après { $days } jours
admin-retention-limit-forever = Conservé indéfiniment
admin-retention-limit-fixed = { $days } jours (fixe)
admin-retention-limit-policy = Selon la politique
admin-retention-forever-warning = Une limite de 0 conserve ces données jusqu'à leur suppression manuelle.
admin-retention-edit = Modifier
admin-retention-error = Le dernier nettoyage a échoué pour ce stockage : { $error }
admin-retention-limits = Limites
admin-retention-limits-note = Les modifications sont enregistrées par paramètre. Le prochain nettoyage les utilise.
admin-retention-charts = Graphiques
admin-retention-chart-rows = Lignes par stockage
admin-retention-chart-size = Taille par stockage
admin-retention-chart-purged = Total des lignes supprimées
admin-retention-chart-empty = Rien à afficher pour l'instant.
admin-retention-logs = Rotation des journaux
admin-retention-logs-intro = Les journaux du serveur vont vers la sortie standard, qu'une plateforme de conteneurs collecte et fait tourner ; définissez-y ses limites. Les fichiers facultatifs ci-dessous sont tournés par le serveur. Le masquage et les niveaux s'appliquent aux deux.
admin-retention-logs-status = Répertoire de journaux { $directory } : fichier actuel { $current }, { $files } fichier(s) archivé(s), { $rotated }.
admin-retention-logs-off = La journalisation dans des fichiers est désactivée ; le serveur écrit uniquement vers la sortie standard.
admin-retention-logs-files = Fichiers journaux
admin-retention-logs-redaction = Masquage
admin-retention-logs-levels = Niveaux
admin-retention-store-passwordChangeAudit = Changements de mot de passe
admin-retention-data-passwordChangeAudit = Compte, méthode, résultat, heure
admin-retention-store-ssoLoginAudit = Connexions par authentification unique
admin-retention-data-ssoLoginAudit = Fournisseur, sujet haché, résultat, heure
admin-retention-store-dlpAudit = Correspondances de prévention des pertes de données
admin-retention-data-dlpAudit = Compte, règle, action, heure
admin-retention-store-assistAudit = Accès de l'assistant
admin-retention-data-assistAudit = Acteur, capacité, résumé du périmètre, heure
admin-retention-store-alertEvents = Alertes déclenchées
admin-retention-data-alertEvents = Résumé de l'alerte et cibles de livraison
admin-retention-store-jobRuns = Historique des tâches en arrière-plan
admin-retention-data-jobRuns = Qui a déclenché une exécution, résumé
admin-retention-store-outbox = Enregistrements d'envoi
admin-retention-data-outbox = Compte, identifiant du message, identité, heure, dernière erreur
admin-retention-store-sessions = Sessions de navigateur
admin-retention-data-sessions = Compte, agent utilisateur, adresse IP, appareil, dernière utilisation
admin-retention-store-nativeSessions = Sessions des clients natifs
admin-retention-data-nativeSessions = Compte, type de client, dernière utilisation
admin-retention-store-rememberedDevices = Appareils mémorisés
admin-retention-data-rememberedDevices = Compte, libellé de l'appareil, hachage du jeton, expiration
admin-retention-store-signinChallenges = Défis de connexion
admin-retention-data-signinChallenges = Clé du pair hachée, nonce, expiration
admin-retention-store-oidcTokens = Jetons du fournisseur de connexion
admin-retention-data-oidcTokens = Hachage du jeton, octroi, expiration
admin-retention-store-oidcCodes = Codes du fournisseur de connexion
admin-retention-data-oidcCodes = Hachage du code, adresse de redirection, expiration
admin-retention-store-oauthTokens = Jetons OAuth
admin-retention-data-oauthTokens = Hachage du jeton, client, compte, périmètres
admin-retention-store-webhookNonces = Nonces de webhook
admin-retention-data-webhookNonces = Identifiant du webhook, nonce, heure
admin-retention-store-sourceFailures = Échecs par adresse source
admin-retention-data-sourceFailures = Adresse IP source, heures des échecs, expiration du verrouillage
admin-retention-store-imageHandles = Identifiants de liens d'images
admin-retention-data-imageHandles = Revendications pour une image passée par proxy
admin-retention-store-authHistoryIp = IP dans l'historique d'authentification
admin-retention-data-authHistoryIp = Adresse IP de chaque événement d'authentification
admin-retention-store-auditLogIp = IP dans les entrées d'audit
admin-retention-data-auditLogIp = Adresse IP de chaque entrée d'audit
admin-retention-store-auditLog = Journal d'audit
admin-retention-data-auditLog = Actions d'administrateur et de sécurité, acteurs, adresse IP
admin-retention-store-authHistory = Historique d'authentification
admin-retention-data-authHistory = Nom d'utilisateur essayé, résultat, adresse IP, agent utilisateur, pays
admin-retention-store-requestMetrics = Métriques de requêtes
admin-retention-data-requestMetrics = Histogrammes de latence par classe de route
admin-retention-store-clientTiming = Temps de chargement du navigateur
admin-retention-data-clientTiming = Histogrammes anonymes de temps de chargement
admin-retention-store-protectionEvents = Décisions de protection des requêtes
admin-retention-data-protectionEvents = Décisions par client haché
admin-retention-store-protectionSubjects = Compteurs de protection des requêtes
admin-retention-data-protectionSubjects = Compteurs par client haché, compte ou administrateur
admin-retention-store-sessionWatch = Surveillance des sessions
admin-retention-data-sessionWatch = Empreintes de sessions pour la détection de vol
admin-retention-store-dsrRequests = Demandes de données
admin-retention-data-dsrRequests = Demandes et leur historique
admin-retention-store-openTracking = Suivi des ouvertures
admin-retention-data-openTracking = Jetons de suivi et événements d'ouverture
admin-retention-store-diagnostics = Exécutions de diagnostic
admin-retention-data-diagnostics = Résultats de diagnostic
admin-retention-store-securityNotices = Avis de sécurité
admin-retention-data-securityNotices = Avis dans l'application par compte
admin-retention-store-usageCounters = Compteurs d'utilisation
admin-retention-data-usageCounters = Compteurs par compte
admin-retention-store-accountGeo = Pays de connexion
admin-retention-data-accountGeo = Pays depuis lesquels un compte s'est connecté
admin-retention-store-uploads = Téléversements non joints
admin-retention-data-uploads = Fichiers téléversés pas encore joints
admin-retention-store-logFiles = Fichiers journaux du serveur
admin-retention-data-logFiles = Lignes de journal écrites par le serveur
admin-retention-classes = Classes de conservation
admin-retention-classes-intro = Chaque stockage appartient à une classe. Une classe fixe un plafond en jours ; lorsque la limite de classe est activée, la limite propre à un stockage y est ramenée. Long ne doit pas être inférieur à moyen, et moyen pas inférieur à court.
admin-retention-class-short = Court : données opérationnelles
admin-retention-class-medium = Moyen : historique de sécurité et de connexion
admin-retention-class-long = Long : enregistrements d'audit et de demandes
admin-retention-class-short-about = Sessions, jetons, limites de débit, historique des tâches et métriques.
admin-retention-class-medium-about = Historique de connexion, historique de protection des requêtes, avis de sécurité et compteurs d'utilisation.
admin-retention-class-long-about = Audit de sécurité, actions d'administrateur, demandes de données, enregistrements de consentement et pierres tombales. Peut être déplacé vers l'archive scellée.
admin-retention-class-days = Plafond : { $days } jours.
admin-retention-class-days-forever = Conservé indéfiniment.
admin-retention-class-enforce-on = La limite de classe est activée : la limite propre à chaque stockage est ramenée au plafond de sa classe, et 0 compte comme le plafond.
admin-retention-class-enforce-off = La limite de classe est désactivée : chaque stockage garde la limite qui lui est définie. Les plafonds sont affichés à titre de comparaison.
admin-retention-exceeds-class = sa propre limite dépasse le plafond de la classe
admin-retention-archivable = peut être archivé
admin-retention-warn-mediumBelowShort = La classe moyenne est définie en dessous de la classe courte. Elle est relevée pour correspondre.
admin-retention-warn-longBelowMedium = La classe longue est définie en dessous de la classe moyenne. Elle est relevée pour correspondre.
admin-retention-warn-longForever = La classe longue est conservée indéfiniment. Les lignes ne sont jamais supprimées de l'archive.
admin-retention-age-charts = Âge des lignes stockées
admin-retention-age-chart = { $class }
admin-retention-age-under = Moins de { $days } jours
admin-retention-age-between = De { $from } à { $to } jours
admin-retention-age-over = Plus de { $days } jours
admin-retention-archive = Archive à long terme
admin-retention-archive-intro = Lorsque l'archive est activée, les lignes de la classe longue qui dépassent la limite de leur stockage sont déplacées vers des fichiers compressés et scellés au lieu d'être supprimées. Chaque fichier est chaîné au précédent : un fichier modifié ou manquant est détecté par un contrôle. Les fichiers sont supprimés une fois la limite de la classe longue dépassée, sauf si l'archive est sous conservation légale.
admin-retention-archive-stats = Archive
admin-retention-archive-state = Archive
admin-retention-archive-segments = Fichiers
admin-retention-archive-rows = Lignes
admin-retention-archive-size = Taille
admin-retention-archive-verified = Dernier contrôle
admin-retention-archive-failing = Fichiers en échec au contrôle
admin-retention-archive-dir-invalid = Le répertoire d'archive n'est pas valide. Il ne peut pas contenir de segments de répertoire parent.
admin-retention-archive-hold = L'archive est sous conservation légale. Aucun fichier n'est supprimé.
admin-retention-archive-key = Les nouveaux fichiers sont scellés avec la génération de clé { $generation } et écrits dans { $directory }. Augmentez la génération pour faire tourner la clé ; les fichiers antérieurs sont toujours contrôlés avec leur propre génération.
admin-retention-archive-verify = Contrôler l'archive maintenant
admin-retention-verify-ok = Les { $count } fichier(s) ont réussi le contrôle.
admin-retention-verify-failed = { $failed } fichier(s) sur { $count } ont échoué au contrôle.
admin-retention-archive-search = Rechercher des lignes archivées
admin-retention-archive-store = Stockage
admin-retention-archive-row-key = Identifiant de ligne
admin-retention-archive-account = Identifiant de compte
admin-retention-archive-find = Rechercher
admin-retention-archive-nohits = Aucune ligne archivée ne correspond.
admin-retention-archive-restore = Restaurer le fichier
admin-retention-restored = { $count } ligne(s) remise(s) en place.
admin-retention-archive-seq = N°
admin-retention-archive-range = Plage de dates
admin-retention-archive-check = Contrôle
admin-retention-archive-ok = Réussi
admin-retention-archive-purged = Supprimé
admin-retention-archive-export = Télécharger
admin-retention-userrules = Règles définies par les utilisateurs
admin-retention-userrules-intro = Les utilisateurs peuvent définir des règles de conservation pour leurs propres dossiers et courriers. Ces limites s'appliquent à chaque règle ; les règles de l'utilisateur s'exécutent comme une tâche quotidienne via le moteur de messagerie.
admin-retention-userrules-state = Règles des utilisateurs
admin-retention-userrules-users = Utilisateurs avec des règles
admin-retention-userrules-rules = Règles actives
admin-retention-userrules-changed = Messages modifiés, 30 derniers jours
admin-retention-userrules-lastjob = Dernière tâche

admin-retention-store-complianceMail = Notifications par e-mail
admin-retention-data-complianceMail = Notifications par e-mail

admin-retention-store-operationalIncidents = Incidents opérationnels
admin-retention-data-operationalIncidents = Incidents opérationnels

# Scheduled retention jobs.
admin-retention-jobs = Tâches de conservation planifiées
admin-retention-jobs-intro = Le serveur planifie lui-même ces trois tâches. Sur un serveur qui avait déjà des comptes lors de la mise à niveau, chaque tâche s'exécute d'abord pendant 7 jours en aperçu : elle ne modifie rien et enregistre ce qu'elle modifierait. Une tâche désactivée le reste après un redémarrage.
admin-retention-jobs-col-job = Tâche
admin-retention-jobs-col-state = État
admin-retention-jobs-col-next = Prochaine exécution
admin-retention-jobs-col-preview = Dernier aperçu
admin-retention-jobs-starts = Aperçu seulement ; commence à supprimer le { $date }
admin-retention-jobs-no-preview = Pas encore d'aperçu
admin-retention-jobs-would = Modifierait { $count } (aperçu du { $date })
admin-retention-job-user_retention = Règles de conservation des personnes
admin-retention-job-user_retention-what = Exécute les règles propres à chaque personne pour le courrier, le calendrier et les notes, ainsi que les règles de courrier de toute l'organisation.
admin-retention-job-retention_archive = Vérification de l'archive
admin-retention-job-retention_archive-what = Vérifie les fichiers d'archive et supprime ceux qui dépassent la classe de conservation longue.
admin-retention-job-gc_uploads = Nettoyage des téléversements
admin-retention-job-gc_uploads-what = Supprime les fichiers téléversés de plus de 30 jours auxquels aucun brouillon enregistré, photo de contact ou envoi ne fait référence.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Créer un dossier de preuve

admin-retention-evidence-create-confirm = Enregistrez un cas pour les segments d'archives sélectionnés. Le cas et les sommes de contrôle seront visibles pour les administrateurs de preuves mondiaux.

admin-retention-evidence-download-confirm = Téléchargez les preuves de cette affaire. Le téléchargement est enregistré dans le journal d'audit.

admin-retention-evidence-empty = Aucun cas de preuve

admin-retention-evidence-failed = Certains segments n'ont pas pu être vérifiés.

admin-retention-evidence-intro = Sélectionnez des segments d'archive pour enregistrer leurs métadonnées et sommes de contrôle dans un manifeste de preuves. La conservation des archives et les conservations légales existantes régissent toujours les fichiers.

admin-retention-evidence-loading = Chargement des dossiers de preuve…

admin-retention-evidence-manifest = Télécharger le manifeste

admin-retention-evidence-match = Tous les segments correspondent au manifeste.

admin-retention-evidence-more = Charger plus de cas

admin-retention-evidence-reference = Référence du cas

admin-retention-evidence-select = Sélectionnez { $store } segment { $sequence } pour preuve

admin-retention-evidence-selected = { $count } sur 16 segments sélectionnés

admin-retention-evidence-status-changed = Somme de contrôle ou métadonnées modifiées

admin-retention-evidence-status-match = Vérifié

admin-retention-evidence-status-unavailable = Indisponible ou illisible

admin-retention-evidence-title = Cas de preuve

admin-retention-evidence-verify = Vérifier les preuves
