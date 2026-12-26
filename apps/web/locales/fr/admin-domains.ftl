# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Configurez la façon dont les utilisateurs se connectent et s'authentifient pour chaque domaine de messagerie.
domain-editor-create = Créer et configurer
domain-editor-host = Hôte
domain-editor-port = Port
domain-editor-tls = Sécurité de la connexion
domain-editor-implicit = TLS dès le début de la connexion
domain-editor-no-tls = Aucun chiffrement
domain-editor-plaintext-warning = Cette connexion envoie les identifiants et le courrier sans chiffrement du transport.
domain-editor-auth = Authentification
domain-editor-password = Mot de passe (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — pas encore pris en charge
domain-editor-private = Autoriser les adresses de réseau privé pour { $protocol }
domain-editor-enabled = Activé
domain-editor-disabled = Désactivé
domain-editor-preferred = Préféré
domain-editor-mode = Mode du serveur : { $mode } (défini pour tout le serveur)
domain-editor-reload = Recharger la version du serveur
domain-editor-enable = Activer le domaine
domain-editor-disable = Désactiver le domaine
domain-editor-clear-preferred = Retirer le domaine préféré
domain-editor-set-preferred = Définir comme domaine préféré
domain-editor-configure = Configurer { $name }
domain-editor-upstream = Paramètres de connexion
domain-editor-jmap = URL de session JMAP
domain-editor-mail-protocol = Protocole de réception
domain-editor-default = Utiliser la valeur par défaut du serveur
domain-editor-caldav-url = URL CalDAV
domain-editor-carddav-url = URL CardDAV
domain-editor-use-protocol = Configurer { $protocol }
domain-editor-detect = Détecter les paramètres de connexion
domain-editor-proposal = Paramètres découverts depuis { $source }. Vérifiez-les avant de les appliquer.
domain-editor-oauth-warning = Ce fournisseur exige OAuth, qui n'est pas pris en charge par cette configuration de connexion. Cette proposition ne peut pas être appliquée.
domain-editor-apply-proposal = Utiliser la proposition dans l'éditeur
domain-editor-discovery = Politique de découverte
domain-editor-discovery-off = Désactivée
domain-editor-discovery-request = Détecter à la demande de l'administrateur
domain-editor-signin = Politique de connexion
domain-editor-policy-help = Saisissez un motif d'adresse par ligne. Les règles de la liste de blocage sont prioritaires.
domain-editor-allowlist = Liste d'autorisation
domain-editor-blocklist = Liste de blocage
domain-editor-preview = Vérifier les modifications
domain-editor-preview-error = Le serveur n'a pas fourni d'aperçu des modifications. Rien n'a été enregistré.
domain-editor-saved = Domaine mis à jour.
domain-editor-aliases = Alias de domaine
domain-editor-aliases-help = Les alias partagent la configuration de ce domaine. Les noms d'utilisateur sont envoyés en amont tels que saisis.
domain-editor-hosts = Correspondances d'hôtes de connexion
domain-editor-hosts-help = Les noms d'utilisateur simples sur ces hôtes de connexion sont complétés avec ce domaine de messagerie.
domain-editor-add-aliases = Nouvel alias de domaine
domain-editor-add-hosts = Nouvel hôte de connexion
domain-editor-remove-mapping = Supprimer { $value }
domain-editor-remove = Supprimer
domain-editor-add = Ajouter
domain-editor-review = Appliquer les modifications du domaine ?
domain-editor-review-help = Les paramètres suivants vont changer pour { $name }. Les paramètres actuels du serveur restent en vigueur jusqu'à l'application.
domain-editor-apply = Appliquer les modifications
domain-editor-change-upstream = Paramètres de connexion
domain-editor-change-settings = Politique de découverte
domain-editor-change-allowlist = Liste d'autorisation de connexion
domain-editor-change-blocklist = Liste de blocage de connexion
domain-editor-confirm-delete = Supprimer { $name } ?
domain-editor-confirm-disable = Désactiver { $name } ?
domain-editor-confirm-switch = Abandonner les modifications non enregistrées et ouvrir un autre domaine ?
domain-editor-confirm-reload = Abandonner les modifications non enregistrées et recharger ?
domain-editor-continue = Continuer
domain-editor-delete-help = La suppression retire la configuration et les correspondances de ce domaine. Les domaines utilisés ou marqués comme préférés sont protégés, sauf si vous forcez explicitement la suppression.
domain-editor-force = Forcer la suppression même si ce domaine est préféré ou compte des comptes connectés
domain-editor-stale = Ce domaine a été modifié sur le serveur. Votre brouillon est conservé. Rechargez la version du serveur avant de réessayer.
domain-editor-none = Aucun
domain-editor-private-summary = adresses privées autorisées
domain-editor-before = Avant
domain-editor-after = Après
domain-editor-diagnostics = Vérifications de connexion et de DNS
domain-editor-probe-help = Les tests utilisent les paramètres de connexion enregistrés. Aucun identifiant ni courrier n'est envoyé. Six vérifications par minute au maximum sont autorisées.
domain-editor-save-before-probe = Appliquez ou abandonnez votre brouillon avant de tester les paramètres enregistrés.
domain-editor-test-connection = Tester les connexions enregistrées
domain-editor-test-dns = Vérifier le DNS
domain-editor-probe-ran = Dernière vérification de connexion : { $time }
domain-editor-no-endpoints = Aucun point de terminaison propre au domaine n'est configuré. Cette vérification ne teste pas la valeur par défaut du serveur.
domain-editor-reachable = Vérification de connexion réussie
domain-editor-unreachable = Vérification de connexion échouée
domain-editor-tls-unavailable = Détails TLS du pair indisponibles
domain-editor-cert-expiry = Le certificat expire le { $date } ({ $days } jours restants).
domain-editor-capabilities = Capacités annoncées
domain-editor-dns-absent = Aucun enregistrement DNS correspondant n'a été trouvé.
domain-editor-srv-order = priorité { $priority }, poids { $weight }
domain-editor-blocked-title = Comptes bloqués par des paramètres de connexion manquants
domain-editor-blocked-count = { $count } comptes nécessitent une configuration du domaine avant de pouvoir se connecter.
domain-editor-blocked-domain-count = { $count } comptes concernés
domain-editor-import-host = Serveur utilisé précédemment : { $host }
domain-editor-upstream-choices = Origines JMAP configurées précédemment
domain-editor-choose-upstream = Choisir une origine à examiner
domain-editor-back-list = Retour aux domaines
domain-editor-pages = Pages de configuration du domaine
domain-page-overview = Vue d'ensemble
domain-page-connections = Connexions et découverte
domain-page-policy = Politique de connexion
domain-page-aliases = Alias de domaine
domain-page-hosts = Noms d'hôtes de connexion
domain-page-diagnostics = Diagnostics
domain-editor-overview-help = Ouvrez une page de configuration pour modifier les connexions, l'authentification, les règles d'accès ou les correspondances de domaine. Chaque connexion a son propre éditeur dédié.
domain-list-edit = Modifier
domain-list-clone = Cloner
domain-clone-help = Copie les connexions, les paramètres de découverte et les règles de connexion vers un nouveau domaine désactivé. Les alias de domaine, les noms d'hôtes de connexion et l'attribution du domaine préféré restent avec l'original. Vérifiez le nouveau domaine avant de l'activer.
domain-list-quick-add = Ajout rapide
domain-list-guided-add = Ajout guidé
domain-list-search = Rechercher un domaine
domain-list-no-match = Aucun domaine ne correspond à cette recherche.
domain-list-status = Statut
domain-list-connections = Connexions
domain-list-actions = Actions
domain-list-connections-enabled = Connexions activées ({ $active } sur { $total })
domain-list-actions-for = Actions pour { $name }
domain-policy-how-title = Comment ces règles décident de l'accès
domain-policy-how = Ces règles contrôlent la connexion aux boîtes aux lettres de ce domaine. Le service de messagerie doit d'abord accepter les identifiants. Un domaine désactivé refuse la connexion ; sinon, toute règle de la liste de blocage correspondante l'emporte, même si une règle de la liste d'autorisation correspond aussi.
domain-policy-pattern-title = Motifs d'adresse et exemples
domain-policy-patterns = Saisissez une adresse e-mail ou un motif par ligne. La correspondance ignore la casse. Utilisez * pour toute suite de caractères : alice@example.com correspond à une seule adresse, *@example.com correspond à ce domaine et sales*@example.com correspond aux adresses commençant par sales. Ce sont de simples motifs à caractères génériques, pas des expressions régulières ; ? n'a pas de signification particulière.
domain-policy-empty-title = Signification des listes vides
domain-policy-empty = Une liste d'autorisation vide n'ajoute aucune restriction d'adresse. Dès qu'elle contient une règle, une adresse doit correspondre à au moins une règle de la liste d'autorisation. Une liste de blocage vide ne bloque aucune adresse supplémentaire. Ces listes ne contournent jamais les comptes désactivés ni les autres protections de connexion.
domain-policy-alias-title = Alias et noms d'utilisateur simples
domain-policy-alias = Les adresses d'alias sont comparées via leur domaine parent : alice@alias.example est vérifiée comme alice@parent.example. Les noms d'utilisateur simples sont complétés avec la correspondance d'hôte de connexion configurée ou le domaine préféré. Ces contrôles de politique ne modifient pas le format du nom d'authentification configuré pour le serveur de messagerie.
domain-policy-limits-title = Portée, enregistrement et dépannage
domain-policy-limits = Ce sont des règles d'adresse, pas des listes d'autorisation d'IP ou de noms d'hôte, et elles n'accordent aucun accès administrateur. Vérifiez et appliquez les modifications pour les enregistrer. Un refus peut tout de même apparaître comme des identifiants invalides lorsque les messages de refus détaillés sont désactivés. Utilisez les journaux de connexion pour distinguer un rejet par la politique d'un échec du fournisseur, du réseau ou de l'authentification. La politique par pays, les restrictions d'IP source, le rythme des nouvelles tentatives et l'authentification supplémentaire restent des contrôles distincts.
domain-alias-new = Ajouter un alias
domain-alias-edit = Modifier l'alias
domain-alias-clone = Cloner l'alias
domain-alias-name = Domaine d'alias
domain-alias-editor-help = Les alias héritent de la configuration du domaine parent. Saisissez le nom complet du domaine d'alias. La modification renomme l'alias de façon atomique ; le clonage crée un autre alias pour le même parent.
domain-alias-forbidden = Vous n'avez pas l'autorisation de modifier les alias de domaine.

domain-overview-accounts = Comptes connectés

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = Ouvrir les paramètres des pièces jointes

domain-attachments-scope = Teste les règles de connexion de serveur et de domaine enregistrées pour { $domain }. Les remplacements de boîtes aux lettres individuelles sont en dehors de cet aperçu.

domain-login-test-address = Adresse de la boîte aux lettres

domain-login-test-address-invalid = Saisissez une adresse de boîte aux lettres complète dans ce domaine ou l'un de ses alias configurés.

domain-login-test-checking = Test de connexion…

domain-login-test-egress = Connexions sortantes

domain-login-test-ews-grants = Vérifiez que bridge-ews est approuvé, activé et accordé à la fois l'accès au réseau et au backend du compte.

domain-login-test-ews-missing = Le pont EWS n'est pas enregistré. Un administrateur doit enregistrer Bridge-ews, l'approuver et accorder l'accès au réseau et au compte avant de l'activer.

domain-login-test-ews-policy = Examiner la politique SAP

domain-login-test-ews-register = Enregistrer le pont EWS

domain-login-test-ews-review = Vérifiez le pont EWS, les autorisations des fonctionnalités de boîte aux lettres et l'accès sortant à Exchange. Demandez à un administrateur si vous n'avez pas accès.

domain-login-test-failed = Le serveur { $protocol } n'a pas terminé la vérification d'authentification.

domain-login-test-features = Autorisations des fonctionnalités

domain-login-test-help = Vérifiez un mot de passe à l'aide de celui enregistré en amont pour ce domaine. Cela teste l'authentification cryptée IMAP, POP3, JMAP ou EWS. Le chèque ne crée aucun compte ou session Mailwoman et n'enregistre aucun mot de passe.

domain-login-test-password = Mot de passe en amont

domain-login-test-policy = L'authentification { $protocol } a été refusée par la politique actuelle.

domain-login-test-rejected = Le serveur { $protocol } a rejeté les informations d'identification.

domain-login-test-run = Tester la connexion

domain-login-test-success = Le serveur { $protocol } a accepté les informations d'identification en { $ms } ms.

domain-login-test-timeout = Le serveur { $protocol } n'a pas répondu à temps.

domain-login-test-title = Tester une connexion à un compte

domain-login-test-tls = { $protocol } n'a pas pu établir une connexion TLS fiable.

domain-login-test-unavailable = Enregistrez et activez un backend de messagerie pris en charge pour ce domaine avant de tester sa connexion.

domain-login-test-unsupported = Cette configuration { $protocol } ne prend pas en charge la vérification d'un mot de passe protégé.
