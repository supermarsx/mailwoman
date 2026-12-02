# Translation is awaiting native review.

admin-cache-title = Maintenance du cache
admin-cache-help = Par défaut, le contenu des courriels en cache expire après 60 jours sans utilisation. Ouvrir un message expiré télécharge à nouveau son contenu. Les messages originaux, brouillons et contenus locaux protégés sont conservés.
admin-cache-expiry = Durée de vie des messages en cache
admin-cache-orphans = Corps non référencés et récupération d’espace
admin-cache-advanced = Limites et planification des lots
admin-cache-settings-help = Les modifications suivent les règles, validations et journaux d’audit habituels des paramètres d’administration.
admin-cache-expiry-enabled = Faire expirer automatiquement les corps des messages en cache
admin-cache-retention-days = Jours sans utilisation avant expiration
admin-cache-expiry-status = Expiration des corps en cache
admin-cache-expiry-result = Analysés : { $scanned } · Références de cache détachées : { $detached } · Protégés : { $protected }
admin-cache-expiry-help = Seuls les corps dont la récupération depuis une boîte aux lettres source est confirmée sont admissibles. Les analyses et actualisations des en-têtes ne renouvellent pas le délai d’inactivité.
admin-cache-inspect = Inspecter le stockage du cache
admin-cache-inspect-help = Ouvrez l’observabilité de la base de données pour mesurer le contenu en cache, les corps référencés et les copies orphelines.
admin-cache-no-status = Aucun lot d’expiration ne s’est terminé dans ce processus serveur.
admin-cache-settings-unavailable = Impossible de charger les paramètres du cache.
admin-cache-change-log = Historique de synchronisation
admin-cache-change-log-help = Par défaut, les anciens enregistrements de modification expirent après 60 jours. Les clients utilisant des jetons de synchronisation plus anciens reçoivent une réponse de resynchronisation complète.
admin-cache-no-sources = Aucune boîte aux lettres connectée ne dispose actuellement d’un chemin de récupération confirmé. Le contenu protégé est conservé.
admin-cache-wal-recycled = L’espace WAL alloué a été recyclé ; le nettoyage peut continuer.
admin-cache-wal-recovery = Le nettoyage attend la récupération ou un point de contrôle du WAL. Les données du journal en attente sont conservées.

admin-cache-removed-payload = Contenu en cache supprimé
admin-cache-oversized = Nettoyage des corps volumineux reporté
admin-cache-change-removed = Entrées d’historique de synchronisation supprimées

admin-cache-parsed-copies = Copies du corps analysé supprimées
admin-cache-parsed-bytes = Données du corps analysé supprimées
admin-cache-change-chunked = États de synchronisation nettoyés par lots

# Public static representations only; process-local counters.
admin-cache-assets-title = Cache RAM des ressources statiques publiques
admin-cache-assets-clear = Vider le cache statique
admin-cache-assets-help = Conserve uniquement les ressources publiques. Le budget couvre les données résidentes propres, pas les réponses en cours ni la mémoire totale du processus. La page initiale et le service worker déployés peuvent rester en cache pendant le délai de revalidation.
admin-cache-assets-clear-help = Le vidage libère les entrées retenues ; les réponses actives se terminent normalement. Le préchargement actif peut remplir à nouveau le cache. Les compteurs concernent ce processus serveur.
admin-cache-assets-stale = Échec de l’actualisation de la politique ; la dernière configuration appliquée reste active.
admin-cache-assets-applied = Configuration appliquée : { $time }
admin-cache-assets-resident = Données propres / budget
admin-cache-assets-entries = Entrées / limite
admin-cache-assets-file = Limite effective par fichier propre
admin-cache-assets-loads = Actifs / limite ; en attente / limite
admin-cache-assets-hits = Succès / chargements acceptés / attentes partagées
admin-cache-assets-evictions = Évincées / expirées / trop grandes
admin-cache-assets-failures = Refus pour saturation / tâches échouées
admin-cache-assets-preload = Mode de préchargement ; retenues / ignorées

admin-cache-assets-encoded = Données compressées / part détenue
admin-cache-assets-encoding-loads = Fichiers vérifiés / encodages générés
admin-cache-assets-encoding-help = Les fichiers publics compressés partagent le budget du cache. Ils sont vérifiés contre les octets bruts ; les fichiers adaptés peuvent être encodés une fois lors d’un chargement limité du cache. Courriels, données API et HTML privé sont exclus.
admin-cache-prepared-title = Cache de métadonnées de courrier préparées
admin-cache-prepared-help = Métadonnées uniquement ; chaque réponse exige des contrôles actuels des sources et des autorisations.
admin-cache-prepared-enabled = Activer les métadonnées préparées
admin-cache-prepared-budgetMiB = Budget RAM (Mio)
admin-cache-prepared-maxEntries = Pages en cache au maximum
admin-cache-prepared-maxAccounts = Comptes au maximum
admin-cache-prepared-idleSeconds = Conservation inactive (secondes)
admin-cache-prepared-limits = Les résultats retenus ou évincés restent comptabilisés. La mémoire du parseur, SQL et RSS est distincte. Les valeurs par défaut ne sont pas dimensionnées pour 10 000 utilisateurs.
admin-cache-prepared-refresh = Après publication, la politique enregistrée s’applique avant la prochaine préparation admissible. La désactivation invalide les anciens candidats ; actualisez le statut de ce processus.
admin-cache-prepared-refresh-status = Actualiser le statut
admin-cache-prepared-memory = RAM comptabilisée / budget
admin-cache-prepared-residents = Pages / limite ; comptes / limite
admin-cache-prepared-work = Admis / 16 ; actifs / 2 ; en attente
admin-cache-prepared-results = Succès / échecs / constructions / évictions
admin-cache-prepared-seeds = Initialisations / lignes ; erreurs d’invalidation
admin-cache-prepared-unknown = Non observé
