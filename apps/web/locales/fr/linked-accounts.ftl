# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Compte de messagerie
linked-accounts-primary = Compte de connexion
linked-accounts-unavailable = Indisponible
linked-accounts-title = Boîtes aux lettres associées
linked-accounts-description = Accédez à une autre boîte aux lettres tout en conservant votre connexion principale. Chaque boîte garde ses propres préférences, identités, signatures, dossiers et brouillons.
linked-accounts-add = Associer une boîte aux lettres
linked-accounts-address = Nom d'utilisateur ou adresse e-mail
linked-accounts-password = Mot de passe
linked-accounts-name = Nom d'affichage (facultatif)
linked-accounts-verify-help = Vérifiez les identifiants de la boîte aux lettres. Si ce compte exige un second facteur, terminez-le à l'étape suivante. Votre connexion principale reste inchangée.
linked-accounts-fields-required = Saisissez un nom d'utilisateur et un mot de passe. Le nom d'affichage facultatif doit comporter 128 caractères au maximum.
linked-accounts-submit = Vérifier et associer
linked-accounts-cancel = Annuler
linked-accounts-disabled = L'association de boîtes aux lettres est désactivée par la politique de votre compte.
linked-accounts-limit = Vous avez atteint le nombre maximal de boîtes aux lettres associées autorisé par la politique.
linked-accounts-reauth = L'accès à cette boîte aux lettres a expiré. Renouvelez l'accès pour continuer à l'utiliser.
linked-accounts-unlink = Dissocier la boîte aux lettres
linked-accounts-unlink-confirm = Confirmer la dissociation
linked-accounts-open = Ouvrir la boîte aux lettres
linked-accounts-unlink-help = Cela supprime l'accès via votre compte principal. La boîte aux lettres et ses messages ne sont pas supprimés.
linked-accounts-switch-failed = Impossible d'ouvrir la boîte aux lettres. Votre boîte précédente n'a pas été remplacée silencieusement.
linked-accounts-changed = Votre connexion a changé. Rouvrez les boîtes aux lettres associées avant de continuer.
linked-accounts-factor-title = Vérifier cette boîte aux lettres
linked-accounts-factor-help = Terminez le second facteur de la boîte aux lettres associée. Cela ne modifie pas votre connexion principale.
linked-accounts-error = La requête de la boîte aux lettres n'a pas pu aboutir. Réessayez après avoir vérifié votre compte et votre connexion.
linked-accounts-failed-reason = La requête de la boîte aux lettres n'a pas abouti. { $reason }
linked-accounts-switch-failed-reason = Impossible d'ouvrir la boîte aux lettres. { $reason }
linked-accounts-unlink-failed = Impossible de dissocier la boîte aux lettres. { $reason }
linked-accounts-renew-gone = Cette boîte aux lettres n'est plus associée.
linked-accounts-enrollment-required = Configurez le second facteur requis en vous connectant séparément à cette boîte aux lettres, puis réessayez de l'associer.
linked-accounts-password-change-required = Changez le mot de passe de cette boîte aux lettres via sa propre connexion, puis réessayez de l'associer.
linked-accounts-challenge-expired = La vérification a expiré. Recommencez l'association de la boîte aux lettres.
linked-accounts-use = Utiliser les boîtes aux lettres associées
linked-accounts-use-help = Autorise l'accès à vos boîtes aux lettres associées lorsque votre administrateur le permet. La désactivation ne supprime ni les liaisons ni les boîtes aux lettres.
linked-accounts-primary-preference = Passez à votre compte principal pour modifier cette préférence.
linked-accounts-backend-unsupported = Les boîtes aux lettres associées prennent actuellement en charge les comptes IMAP, POP3 et EWS natifs vérifiés. Les comptes proxy et SSO ne sont pas pris en charge.
linked-accounts-verification-required = Terminez la vérification de connexion, puis réessayez.
linked-accounts-retry = Réessayer
linked-accounts-first = Principal
linked-accounts-first-help = S'ouvre en premier après la connexion
linked-accounts-set-first = Définir { $address } comme principal
linked-accounts-set-first-short = Définir comme principal
linked-accounts-unread = { $count ->
    [one] { $count } message non lu
   *[other] { $count } messages non lus
}
linked-accounts-first-fallback = Votre boîte aux lettres principale n'est plus disponible ; votre compte de connexion s'est donc ouvert à la place.
linked-accounts-restore-fallback = La boîte aux lettres ouverte avant le rechargement de la page n'est plus associée ou est désactivée ; votre compte de connexion s'est donc ouvert à la place.
linked-accounts-moved = { $name } a été déplacé à la position { $position } sur { $total }.
linked-accounts-drag = Faire glisser pour réorganiser
linked-accounts-reorder-help = Faites glisser une boîte aux lettres par sa poignée pour changer l'ordre. L'ordre est le même sur tous les appareils.
linked-accounts-move-handle = Réorganiser { $name }
linked-accounts-reorder-keys = Appuyez sur Alt et sur la flèche Haut ou Bas pour déplacer cette boîte aux lettres.
linked-accounts-rename = Renommer { $address }
linked-accounts-rename-short = Renommer…
linked-accounts-nickname = Surnom (visible par vous seul)
linked-accounts-nickname-for = Surnom pour { $address }
linked-accounts-nickname-invalid = Utilisez { $max } caractères au maximum, sans caractères de contrôle ni de direction du texte.
linked-accounts-nickname-failed = Impossible d'enregistrer le surnom. Réessayez.
linked-accounts-primary-mailbox = Boîte aux lettres principale
linked-accounts-primary-mailbox-for = { $address } est votre boîte aux lettres principale
linked-accounts-expired = Accès expiré
linked-accounts-renew = Renouveler l'accès
linked-accounts-renew-tooltip = Accès expiré – renouveler
linked-accounts-renew-for = L'accès à { $address } a expiré. Renouveler l'accès
linked-accounts-renew-title = Renouveler l'accès à { $name }
linked-accounts-renew-help = Reconnectez-vous à cette boîte aux lettres. La liaison reste telle quelle : même surnom, même ordre et même choix de boîte principale.
linked-accounts-renew-submit = Renouveler l'accès
linked-accounts-renew-done = L'accès à { $name } a été renouvelé.
linked-accounts-renew-mismatch = Cette connexion correspond à une autre boîte aux lettres. Connectez-vous avec la boîte pour laquelle cette liaison a été créée.
linked-accounts-renew-password-rejected = Le mot de passe n'a pas été accepté. Vérifiez-le et réessayez.
linked-accounts-renew-password-only = Saisissez le mot de passe de { $address }. La liaison reste telle quelle : même surnom, même ordre et même choix de boîte principale.
linked-accounts-renew-other-name = Se connecter avec un autre nom
linked-accounts-renew-unreachable = Le serveur de la boîte aux lettres est injoignable ; le mot de passe n'a donc pas été vérifié. Réessayez plus tard.
linked-accounts-renew-limit = Trop de tentatives de renouvellement de cette boîte aux lettres. Patientez quelques minutes et réessayez.
linked-accounts-renew-credential-rejected = Le serveur de la boîte aux lettres n'accepte plus le mot de passe enregistré. Il a peut-être été modifié.
linked-accounts-renew-factor = Cette boîte aux lettres utilise la vérification en deux étapes ; son accès ne peut donc pas se renouveler seul. Renouvelez-le ici à son expiration.
linked-accounts-renew-zero-access = Le mode zéro accès est activé ; le serveur ne conserve donc pas le mot de passe de cette boîte aux lettres. Renouvelez l'accès ici à son expiration.
linked-accounts-renew-policy = Votre administrateur n'autorise pas l'enregistrement des mots de passe de boîtes aux lettres ; renouvelez donc l'accès ici à son expiration.
linked-accounts-renew-unsupported = Ce type de boîte aux lettres ne peut pas renouveler son accès seul. Renouvelez-le ici à son expiration.
linked-accounts-store-help = Le mot de passe de la boîte aux lettres est conservé chiffré sur ce serveur ; l'accès se renouvelle donc seul et survit aux redémarrages. Il n'est jamais affiché de nouveau ni envoyé à votre navigateur. Les boîtes aux lettres avec vérification en deux étapes se renouvellent par une nouvelle connexion à l'expiration de l'accès.
linked-accounts-store-zero-access = Le mode zéro accès est activé ; ce serveur ne conservera donc pas le mot de passe de la boîte aux lettres. Renouvelez l'accès à son expiration.
linked-accounts-store-policy = Votre administrateur n'autorise pas l'enregistrement des mots de passe de boîtes aux lettres. Renouvelez l'accès à son expiration.
linked-accounts-open-for = Ouvrir { $address }
linked-accounts-unlink-for = Dissocier { $address }
linked-accounts-unlink-title = Dissocier { $address } ?
linked-accounts-renew-revoked = Les sessions de cette boîte aux lettres ont été déconnectées ; son accès ne se renouvelle donc plus seul tant que vous ne vous reconnectez pas ici.
linked-accounts-empty = Aucune boîte aux lettres associée pour l'instant. Associez-en une pour l'ouvrir depuis le sélecteur de boîtes aux lettres sans vous déconnecter.
linked-accounts-avatar-change = Changer l'avatar
linked-accounts-avatar-change-for = Changer l'avatar de { $name }
linked-accounts-avatar-title = Avatar
linked-accounts-avatar-kind = Type d'avatar
linked-accounts-avatar-letter = Lettre
linked-accounts-avatar-icon = Icône
linked-accounts-avatar-letter-label = Lettre
linked-accounts-avatar-letter-help = De un à { $max } caractères. Laissez vide pour afficher les initiales.
linked-accounts-avatar-letter-invalid = Utilisez { $max } caractères au maximum, sans espaces ni caractères cachés.
linked-accounts-avatar-icon-choose = Icône
linked-accounts-avatar-background = Arrière-plan
linked-accounts-avatar-background-lower = l'arrière-plan
linked-accounts-avatar-letter-colour = Couleur de la lettre
linked-accounts-avatar-icon-colour = Couleur de l'icône
linked-accounts-avatar-default = Par défaut
linked-accounts-avatar-auto = Auto
linked-accounts-avatar-auto-note = Couleur auto : { $ratio }:1 par rapport à l'arrière-plan, ce qui respecte WCAG AA.
linked-accounts-avatar-contrast-ok = Contraste de { $ratio }:1 par rapport à l'arrière-plan, ce qui respecte WCAG AA.
linked-accounts-avatar-contrast-low = Contraste faible : { $ratio }:1 par rapport à l'arrière-plan. WCAG AA exige 4,5:1.
linked-accounts-avatar-use-auto = Utiliser Auto
linked-accounts-avatar-reset = Réinitialiser
linked-accounts-avatar-save = Enregistrer
linked-accounts-avatar-failed = Impossible d'enregistrer l'avatar. Réessayez.
linked-accounts-avatar-icon-briefcase = Mallette
linked-accounts-avatar-icon-office = Immeuble de bureaux
linked-accounts-avatar-icon-laptop = Ordinateur portable
linked-accounts-avatar-icon-team = Équipe
linked-accounts-avatar-icon-store = Boutique
linked-accounts-avatar-icon-chart = Graphique
linked-accounts-avatar-icon-house = Maison
linked-accounts-avatar-icon-heart-home = Maison avec un cœur
linked-accounts-avatar-icon-family = Famille
linked-accounts-avatar-icon-person = Personne
linked-accounts-avatar-icon-smile = Sourire
linked-accounts-avatar-icon-star = Étoile
linked-accounts-avatar-icon-lock = Cadenas
linked-accounts-avatar-icon-shield = Bouclier
linked-accounts-avatar-icon-eye-off = Œil barré
linked-accounts-avatar-icon-key = Clé
linked-accounts-avatar-icon-gear = Engrenage
linked-accounts-avatar-icon-crown = Couronne
linked-accounts-avatar-icon-wrench = Clé à molette
linked-accounts-avatar-icon-bolt = Éclair
linked-accounts-avatar-icon-inbox = Boîte de réception
linked-accounts-avatar-icon-receipt = Reçu
linked-accounts-avatar-icon-bell = Cloche
linked-accounts-avatar-icon-cart = Panier
linked-accounts-avatar-icon-plane = Avion
linked-accounts-avatar-icon-school = École
linked-accounts-go-to = Accéder au compte : { $address }
linked-accounts-go-to-short = Accéder au compte

linked-settings-inheritance-title = Hériter des préférences du compte principal
linked-settings-inheritance-help = Les groupes sélectionnés utilisent les valeurs du compte principal sans remplacement local. Les choix locaux et les politiques administrateur sont prioritaires. Thèmes, signatures, identifiants et références de dossiers ne sont pas hérités.
linked-settings-inherited = Hérité du compte principal
linked-settings-primary-title = Géré par le compte de connexion
linked-settings-primary-help = Cette section gère le compte de connexion. Passez au compte principal pour la configurer. Les préférences de boîte restent distinctes.
linked-settings-primary-open = Ouvrir les réglages du compte principal

linked-login-title = Connexion directe
linked-login-inherit = Utiliser le choix de l’administrateur
linked-login-allow = Autoriser la connexion directe
linked-login-block = Accès lié uniquement
linked-login-enforced = Géré par l’administrateur

linked-accounts-preload = Précharger les boîtes liées
linked-accounts-preload-help = Garde en mémoire les dossiers et messages récents des boîtes liées pour accélérer les changements. Le cache de courrier doit aussi être activé.

provider-oauth-title = Connexion au fournisseur
provider-oauth-help = Connectez cette boîte à Microsoft Graph ou à Gmail API avec votre inscription d’application. Un administrateur doit d’abord activer le pont. Autorisez la même adresse que cette boîte.
provider-oauth-provider = Fournisseur
provider-oauth-client-id = ID client de l’application
provider-oauth-tenant = Locataire Microsoft (facultatif)
provider-oauth-connect = Se connecter en sécurité
provider-oauth-device = Utiliser un code appareil
provider-oauth-device-help = Ouvrez la page du fournisseur et saisissez ce code. Cette page vérifie automatiquement l’approbation.
provider-oauth-connected = Fournisseur connecté. Rechargez pour utiliser la nouvelle connexion.
provider-oauth-failed = La connexion a échoué. Vérifiez l’inscription de l’application, les autorisations du pont et l’identité de la boîte, puis réessayez.
provider-oauth-migration = Cette boîte contient déjà du courrier d’un autre backend. Une migration est nécessaire avant de changer de fournisseur. Le courrier et la connexion ont été conservés.

linked-accounts-connection-indicator = Afficher les icônes de connexion des boîtes mail
linked-accounts-connection-indicator-help = Afficher une petite icône d’état à côté du nom des boîtes mail. L’état reste disponible dans les paramètres des boîtes liées. Les administrateurs peuvent définir ou verrouiller cette préférence.
linked-accounts-connection-unknown = Pas encore vérifié

linked-accounts-preferences-title = Préférences des boîtes aux lettres

linked-accounts-selector-visible = Show à { $address } Dans le compte de sélection

linked-accounts-show-selector = Afficher le compte Selector

linked-accounts-hide-selector = Écrivez-vous à partir du sélectionneur de compte

linked-accounts-hover-folder-counts = Afficher les comptes de la boîte à mailbox hover

linked-accounts-hover-folder-counts-help = Partez sur une boîte mail dans le picteur de compte pour voir les comptes non lus et total pour les dossiers de la boîte d'entrée, de spam et de notification.

linked-accounts-folder-inbox = Boîte de réception

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } Non lire { $total } Total
linked-accounts-backend-unavailable = Le serveur de messagerie n’a pas pu terminer la connexion. Demandez à votre administrateur de vérifier les paramètres de connexion de la boîte aux lettres.
