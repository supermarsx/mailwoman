# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: fr · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Conformité
compliance-title = Conformité
compliance-intro = Les contrôles de protection des données au même endroit : demandes de données, consentement aux cookies, conservation et registres que vous tenez. Chaque onglet décrit ce qui peut être configuré ; savoir si une configuration respecte une loi donnée relève de l'opérateur.
compliance-card-data-requests = Exporter et effacer les données d'un utilisateur sur demande, avec un enregistrement de chaque demande.
compliance-card-cookies = Inventaire des cookies, catégories, bandeau de consentement et journal des consentements.
compliance-card-retention = Durée de conservation des données par chaque stockage, nettoyage quotidien et rotation des journaux.
admin-crumb-data-requests = Demandes de données
admin-crumb-cookies = Cookies
admin-crumb-retention = Conservation
admin-crumb-breaches = Registre des violations
admin-crumb-restrictions = Limitations
admin-crumb-processing-records = Registre des traitements
admin-crumb-dpia = Analyses d'impact
admin-crumb-erasure-coverage = Couverture de l'effacement
admin-crumb-encryption = Chiffrement
admin-nav-restrictions = Limitations
admin-nav-consents = Consentements
admin-crumb-consents = Consentements
compliance-card-restrictions = Comptes dont le traitement est suspendu ; appliquer et lever avec un motif.
compliance-card-consents = Consentement par finalité, taux de retrait, base légale et export du registre des consentements.
compliance-tab-policy = Politique
compliance-tab-processing-records = Registre des traitements
compliance-tab-dpia = Analyses d'impact
compliance-card-policy = Politique de confidentialité et de cookies générée à partir de votre configuration, avec historique des versions.
compliance-card-processing-records = Activités de traitement, destinataires et sous-traitants, exportables.
compliance-card-dpia = Registre des analyses d'impact relatives à la protection des données, avec notation des risques et dates de revue.
compliance-status-policy-missing = { $count } champs opérateur encore vides
compliance-status-policy-pending = { $count } modifications pas encore dans une version
compliance-status-policy-ok = La version { $version } est à jour
compliance-status-records = { $activities } activités, { $processors } destinataires
compliance-status-dpia-due = { $count } analyses à revoir
compliance-status-dpia-suggested = { $count } analyses suggérées
compliance-status-dpia = { $count } analyses
compliance-cancel = Annuler
compliance-close = Fermer
compliance-policy-intro = La politique de confidentialité et la politique de cookies sont rédigées à partir des paramètres actuels, de l'inventaire des cookies, des durées de conservation et des classes de trafic sortant. Vous pouvez remplacer le texte de chaque section par langue. Le texte décrit comment ce serveur est configuré ; savoir s'il satisfait une loi donnée vous appartient.
compliance-policy-status = Statut
compliance-policy-none = Aucune version n'a encore été enregistrée.
compliance-policy-version = Version { $version }, enregistrée le { $date }
compliance-policy-pending = { $count } paramètres modifiés depuis la version actuelle :
compliance-policy-publish = Publier une nouvelle version
compliance-policy-open = Ouvrir la page publique
compliance-policy-md = Télécharger en Markdown
compliance-policy-published = Version { $version } publiée.
compliance-policy-unchanged = Rien n'a changé depuis la version actuelle.
compliance-policy-required = Champs opérateur
compliance-policy-required-note = La politique ne peut pas les nommer à votre place. Tant qu'ils ne sont pas renseignés, la page publique affiche un espace réservé.
compliance-policy-required-ok = Tous les champs opérateur requis sont renseignés.
compliance-policy-options = Options de publication
compliance-policy-preview = Aperçu et remplacements
compliance-policy-preview-note = L'aperçu suit la configuration en cours. La page publique affiche la dernière version enregistrée.
compliance-policy-document = Document
compliance-policy-doc-privacy = Politique de confidentialité
compliance-policy-doc-cookies = Politique de cookies
compliance-policy-language = Langue
compliance-policy-overridden = Texte personnalisé
compliance-policy-needs = Nécessite :
compliance-policy-override = Remplacer le texte
compliance-policy-override-label = Texte de remplacement pour cette langue
compliance-policy-override-save = Enregistrer le texte
compliance-policy-override-remove = Utiliser le texte généré
compliance-policy-history = Historique des versions
compliance-policy-history-row = Version { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = enregistrée automatiquement
compliance-policy-kind-published = publiée
compliance-policy-first = Première version.
compliance-records-intro = Les activités sont générées à partir de la configuration (elles s'éteignent avec la fonctionnalité qu'elles décrivent) ; ajoutez les vôtres pour les traitements que le serveur ne peut pas voir. Les sous-traitants sont listés à partir des classes de trafic sortant, plus ceux que vous ajoutez.
compliance-records-activities = Activités de traitement
compliance-records-processors = Destinataires et sous-traitants
compliance-records-processors-note = Classes qui atteignent des tiers lorsque la fonctionnalité correspondante est utilisée. Ajoutez les noms des fournisseurs que vous utilisez.
compliance-records-name = Nom
compliance-records-source = Source
compliance-records-generated = Générée
compliance-records-custom = Ajoutée par vous
compliance-records-off = désactivée
compliance-records-actions = Actions
compliance-records-enabled = Inclure dans les exports et la vue utilisateur
compliance-records-save = Enregistrer
compliance-records-edit = Modifier
compliance-records-delete = Supprimer
compliance-records-add-activity = Ajouter une activité
compliance-records-add-processor = Ajouter un sous-traitant
compliance-records-export-csv = Exporter en CSV
compliance-records-export-json = Exporter en JSON
compliance-records-export-html = Exporter en HTML
compliance-records-field-purpose = Finalité
compliance-records-field-legalBasis = Base légale
compliance-records-field-subjects = Catégories de personnes
compliance-records-field-categories = Catégories de données
compliance-records-field-recipients = Destinataires
compliance-records-field-transfers = Transferts
compliance-records-field-retention = Conservation
compliance-records-field-security = Mesures de sécurité
compliance-records-field-location = Localisation
compliance-records-field-safeguards = Garanties
compliance-records-field-url = Lien
compliance-records-field-notes = Notes
compliance-dpia-intro = Consignez une analyse d'impact pour une fonctionnalité ou une activité de traitement : décrivez-la, évaluez chaque risque selon sa vraisemblance et sa gravité, notez ce qui le réduit et suivez la revue. Ce registre consigne votre analyse ; il ne décide pas si elle est requise.
compliance-dpia-suggested = Analyses suggérées
compliance-dpia-suggested-note = Ces fonctionnalités sont activées et n'ont aucune analyse dans le registre.
compliance-dpia-start = Partir d'un modèle
compliance-dpia-feature-assistant = Assistant IA
compliance-dpia-feature-openTracking = Suivi des ouvertures
compliance-dpia-feature-analytics = Statistiques
compliance-dpia-register = Registre
compliance-dpia-empty = Aucune analyse pour l'instant.
compliance-dpia-title = Titre
compliance-dpia-status = Statut
compliance-dpia-version = Version
compliance-dpia-review-date = Date de revue
compliance-dpia-due = Revue à faire
compliance-dpia-overdue = En retard
compliance-dpia-new = Nouvelle analyse
compliance-dpia-template = Modèle
compliance-dpia-create = Créer
compliance-dpia-saved = Enregistré.
compliance-dpia-status-draft = Brouillon
compliance-dpia-status-review = En revue
compliance-dpia-status-approved = Approuvée
compliance-dpia-status-needs-prior-consultation = Consultation préalable requise
compliance-dpia-template-generic = Générique
compliance-dpia-template-assistant = Assistant IA
compliance-dpia-template-email-tracking = Suivi des e-mails
compliance-dpia-template-large-scale-monitoring = Surveillance à grande échelle
compliance-dpia-template-new-processor = Nouveau sous-traitant
compliance-dpia-field-description = Description du traitement
compliance-dpia-field-purposes = Finalités
compliance-dpia-field-necessity = Nécessité
compliance-dpia-field-proportionality = Proportionnalité
compliance-dpia-field-mitigations = Mesures d'atténuation globales
compliance-dpia-field-dpoOpinion = Avis du délégué à la protection des données
compliance-dpia-field-consultation = Consultation (personnes consultées, autorité de contrôle)
compliance-dpia-field-notes = Notes
compliance-dpia-risks = Risques
compliance-dpia-matrix = Matrice des risques, numéros de risque par vraisemblance et gravité
compliance-dpia-risk = Risque
compliance-dpia-risk-description = Description du risque
compliance-dpia-likelihood = Vraisemblance
compliance-dpia-severity = Gravité
compliance-dpia-score = Score
compliance-dpia-mitigations = Mesures d'atténuation
compliance-dpia-residual-likelihood = Vraisemblance résiduelle
compliance-dpia-residual-severity = Gravité résiduelle
compliance-dpia-residual = Risque résiduel
compliance-dpia-add-risk = Ajouter un risque
compliance-dpia-level-low = faible
compliance-dpia-level-medium = moyen
compliance-dpia-level-high = élevé
compliance-dpia-level-veryHigh = très élevé
compliance-dpia-attachments = Pièces jointes (liens ou texte)
compliance-dpia-link-label = Libellé
compliance-dpia-link-url = Lien
compliance-dpia-link-text = Texte
compliance-dpia-add-link = Ajouter une pièce jointe
compliance-dpia-history-row = Version { $version } : { $status } par { $by }, { $date }
compliance-dpia-export-html = Exporter en HTML
compliance-dpia-export-json = Exporter en JSON
compliance-card-breaches = Consigner les violations de données personnelles, suivre le délai de notification et préparer la notification à l'autorité et le message aux personnes concernées.
admin-nav-breaches = Registre des violations
compliance-card-encryption = Ce qui est chiffré au repos, comment cela a été vérifié, la clé de la base de données et un contrôle que vous pouvez exécuter.

compliance-record-guide-step-0 = Décrivez le record

compliance-record-guide-step-1 = Documents les détails

compliance-record-guide-step-2 = Révision et sauvegarde

compliance-record-guide-activity-0 = Décrivez une activité de traitement et pourquoi votre organisation la poursuit.

compliance-record-guide-activity-1 = Enregistrez les données que vous traitez, où elles vont et combien de temps vous les conservez. Utilisez les politiques réelles de votre organisation.

compliance-record-guide-activity-2 = Vérifiez l'activité avant de l'ajouter au registre. les champs blancs sont affichés comme des panneaux.

compliance-record-guide-processor-0 = Identifier le fournisseur et le service qu’il fournit pour votre organisation.

compliance-record-guide-processor-1 = Documente les garanties et liens aux termes ou documents de confidentialité pertinents du fournisseur.

compliance-record-guide-processor-2 = Vérifiez les détails du fournisseur avant de l'ajouter au registre. les champs blancs sont affichés comme des panneaux.

compliance-record-guide-name-activity = Utilisez un titre spécifique, comme la livraison de la newsletter.

compliance-record-guide-name-processor = Entrez le nom légal ou enregistré du fournisseur.

compliance-record-guide-field-purpose = Expliquez pourquoi le traitement est nécessaire ou ce que le fournisseur fait.

compliance-record-guide-field-legalBasis = Enregistrez la base juridique que votre organisation a établi pour cette activité.

compliance-record-guide-field-subjects = Liste des groupes de personnes touchées, tels que les employés ou les abonnés.

compliance-record-guide-field-categories = Liste des types de données personnelles impliquées, telles que les adresses e-mail ou les identifiants de compte.

compliance-record-guide-field-recipients = Identifier les équipes ou les organisations externes qui reçoivent les données.

compliance-record-guide-field-transfers = Décrivez les transferts internationaux et les garanties applicables.

compliance-record-guide-field-retention = Donnez une période de retenue ou l'événement qui déclenche la suppression.

compliance-record-guide-field-security = Décrivez les mesures telles que les contrôles d’accès, la cryptage et le logage d’audit.

compliance-record-guide-field-location = Liste des lieux où le fournisseur traite ou stocke les données.

compliance-record-guide-field-safeguards = Résumez les garanties contractuelles et techniques que vous avez vérifiées.

compliance-record-guide-field-url = Fournir un lien vers la documentation ou les termes du fournisseur pertinents.

compliance-record-guide-field-notes = Ajouter un contexte pour les futures révisions, telles que le propriétaire ou la date de révision.
