# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = Conformidade
compliance-title = Conformidade
compliance-intro = Os controles de proteção de dados em um só lugar: solicitações de dados, consentimento de cookies, retenção e os registros que você mantém. Cada aba descreve o que pode ser configurado; cabe ao operador decidir se uma configuração atende a determinada lei.
compliance-card-data-requests = Exporte e apague os dados de um usuário mediante solicitação, com o registro de cada pedido.
compliance-card-cookies = Inventário de cookies, categorias, banner de consentimento e registro de consentimentos.
compliance-card-retention = Por quanto tempo cada armazenamento guarda dados, a limpeza diária e a rotação de logs.
admin-crumb-data-requests = Solicitações de dados
admin-crumb-cookies = Cookies
admin-crumb-retention = Retenção
admin-crumb-breaches = Registro de incidentes
admin-crumb-restrictions = Restrições
admin-crumb-processing-records = Registro de tratamento
admin-crumb-dpia = Avaliações de impacto
admin-crumb-erasure-coverage = Cobertura de exclusão
admin-crumb-encryption = Criptografia
admin-nav-restrictions = Restrições
admin-nav-consents = Consentimentos
admin-crumb-consents = Consentimentos
compliance-card-restrictions = Contas com o tratamento pausado; aplique e remova a restrição informando um motivo.
compliance-card-consents = Consentimento por finalidade, taxa de revogação, base legal e exportação do registro de consentimentos.
compliance-tab-policy = Política
compliance-tab-processing-records = Registro de tratamento
compliance-tab-dpia = Avaliações de impacto
compliance-card-policy = Política de privacidade e de cookies gerada a partir da sua configuração, com histórico de versões.
compliance-card-processing-records = Atividades de tratamento, destinatários e suboperadores, exportáveis.
compliance-card-dpia = Registro de avaliações de impacto sobre a proteção de dados, com pontuação de risco e datas de revisão.
compliance-status-policy-missing = { $count } campos do operador ainda em branco
compliance-status-policy-pending = { $count } alterações ainda fora de uma versão
compliance-status-policy-ok = A versão { $version } está atual
compliance-status-records = { $activities } atividades, { $processors } destinatários
compliance-status-dpia-due = { $count } avaliações com revisão pendente
compliance-status-dpia-suggested = { $count } avaliações sugeridas
compliance-status-dpia = { $count } avaliações
compliance-cancel = Cancelar
compliance-close = Fechar
compliance-policy-intro = A política de privacidade e a de cookies são escritas a partir das configurações atuais, do inventário de cookies, dos limites de retenção e das classes de tráfego de saída. Você pode substituir o texto de qualquer seção por idioma. O texto descreve como este servidor está configurado; decidir se isso atende a determinada lei cabe a você.
compliance-policy-status = Status
compliance-policy-none = Nenhuma versão foi registrada ainda.
compliance-policy-version = Versão { $version }, registrada em { $date }
compliance-policy-pending = { $count } configurações alteradas desde a versão atual:
compliance-policy-publish = Publicar uma nova versão
compliance-policy-open = Abrir página pública
compliance-policy-md = Baixar Markdown
compliance-policy-published = Versão { $version } publicada.
compliance-policy-unchanged = Nada mudou desde a versão atual.
compliance-policy-required = Campos do operador
compliance-policy-required-note = A política não consegue informar estes dados por você. Enquanto não forem preenchidos, a página pública mostra um texto provisório.
compliance-policy-required-ok = Todos os campos obrigatórios do operador estão preenchidos.
compliance-policy-options = Opções de publicação
compliance-policy-preview = Prévia e substituições
compliance-policy-preview-note = A prévia acompanha a configuração ativa. A página pública mostra a última versão registrada.
compliance-policy-document = Documento
compliance-policy-doc-privacy = Política de privacidade
compliance-policy-doc-cookies = Política de cookies
compliance-policy-language = Idioma
compliance-policy-overridden = Texto personalizado
compliance-policy-needs = Requer:
compliance-policy-override = Substituir texto
compliance-policy-override-label = Texto substituto para este idioma
compliance-policy-override-save = Salvar texto
compliance-policy-override-remove = Usar o texto gerado
compliance-policy-history = Histórico de versões
compliance-policy-history-row = Versão { $version }, { $date } ({ $kind })
compliance-policy-kind-auto = registrada automaticamente
compliance-policy-kind-published = publicada
compliance-policy-first = Primeira versão.
compliance-records-intro = As atividades são geradas a partir da configuração (são desativadas junto com o recurso que descrevem); adicione as suas para tratamentos que o servidor não consegue ver. Os suboperadores são listados a partir das classes de tráfego de saída, mais os que você adicionar.
compliance-records-activities = Atividades de tratamento
compliance-records-processors = Destinatários e suboperadores
compliance-records-processors-note = Classes que chegam a terceiros quando o recurso correspondente está em uso. Adicione os nomes dos provedores que você usa.
compliance-records-name = Nome
compliance-records-source = Origem
compliance-records-generated = Gerada
compliance-records-custom = Adicionada por você
compliance-records-off = desativada
compliance-records-actions = Ações
compliance-records-enabled = Incluir nas exportações e na visão do usuário
compliance-records-save = Salvar
compliance-records-edit = Editar
compliance-records-delete = Excluir
compliance-records-add-activity = Adicionar atividade
compliance-records-add-processor = Adicionar suboperador
compliance-records-export-csv = Exportar CSV
compliance-records-export-json = Exportar JSON
compliance-records-export-html = Exportar HTML
compliance-records-field-purpose = Finalidade
compliance-records-field-legalBasis = Base legal
compliance-records-field-subjects = Categorias de pessoas
compliance-records-field-categories = Categorias de dados
compliance-records-field-recipients = Destinatários
compliance-records-field-transfers = Transferências
compliance-records-field-retention = Retenção
compliance-records-field-security = Medidas de segurança
compliance-records-field-location = Local
compliance-records-field-safeguards = Salvaguardas
compliance-records-field-url = Link
compliance-records-field-notes = Observações
compliance-dpia-intro = Registre uma avaliação de impacto para um recurso ou atividade de tratamento: descreva-o, pontue cada risco por probabilidade e gravidade, anote o que o reduz e acompanhe a revisão. Este registro guarda a sua avaliação; ele não decide se uma é necessária.
compliance-dpia-suggested = Avaliações sugeridas
compliance-dpia-suggested-note = Estes recursos estão ativados e não têm avaliação no registro.
compliance-dpia-start = Começar a partir de um modelo
compliance-dpia-feature-assistant = Assistente de IA
compliance-dpia-feature-openTracking = Rastreamento de abertura
compliance-dpia-feature-analytics = Análises
compliance-dpia-register = Registro
compliance-dpia-empty = Nenhuma avaliação ainda.
compliance-dpia-title = Título
compliance-dpia-status = Status
compliance-dpia-version = Versão
compliance-dpia-review-date = Data de revisão
compliance-dpia-due = Revisão pendente
compliance-dpia-overdue = Atrasada
compliance-dpia-new = Nova avaliação
compliance-dpia-template = Modelo
compliance-dpia-create = Criar
compliance-dpia-saved = Salvo.
compliance-dpia-status-draft = Rascunho
compliance-dpia-status-review = Em revisão
compliance-dpia-status-approved = Aprovada
compliance-dpia-status-needs-prior-consultation = Requer consulta prévia
compliance-dpia-template-generic = Genérico
compliance-dpia-template-assistant = Assistente de IA
compliance-dpia-template-email-tracking = Rastreamento de e-mail
compliance-dpia-template-large-scale-monitoring = Monitoramento em larga escala
compliance-dpia-template-new-processor = Novo operador
compliance-dpia-field-description = Descrição do tratamento
compliance-dpia-field-purposes = Finalidades
compliance-dpia-field-necessity = Necessidade
compliance-dpia-field-proportionality = Proporcionalidade
compliance-dpia-field-mitigations = Mitigações gerais
compliance-dpia-field-dpoOpinion = Parecer do encarregado de proteção de dados
compliance-dpia-field-consultation = Consulta (pessoas consultadas, autoridade de controle)
compliance-dpia-field-notes = Observações
compliance-dpia-risks = Riscos
compliance-dpia-matrix = Matriz de riscos, números dos riscos por probabilidade e gravidade
compliance-dpia-risk = Risco
compliance-dpia-risk-description = Descrição do risco
compliance-dpia-likelihood = Probabilidade
compliance-dpia-severity = Gravidade
compliance-dpia-score = Pontuação
compliance-dpia-mitigations = Mitigações
compliance-dpia-residual-likelihood = Probabilidade residual
compliance-dpia-residual-severity = Gravidade residual
compliance-dpia-residual = Risco residual
compliance-dpia-add-risk = Adicionar risco
compliance-dpia-level-low = baixo
compliance-dpia-level-medium = médio
compliance-dpia-level-high = alto
compliance-dpia-level-veryHigh = muito alto
compliance-dpia-attachments = Anexos (links ou texto)
compliance-dpia-link-label = Rótulo
compliance-dpia-link-url = Link
compliance-dpia-link-text = Texto
compliance-dpia-add-link = Adicionar anexo
compliance-dpia-history-row = Versão { $version }: { $status } por { $by }, { $date }
compliance-dpia-export-html = Exportar HTML
compliance-dpia-export-json = Exportar JSON
compliance-card-breaches = Registre incidentes de dados pessoais, acompanhe o prazo de notificação e prepare o aviso à autoridade e a mensagem às pessoas afetadas.
admin-nav-breaches = Registro de incidentes
compliance-card-encryption = O que está criptografado em repouso, como isso foi verificado, a chave do banco de dados e uma verificação que você pode executar.

compliance-record-guide-step-0 = Descreva o recorde

compliance-record-guide-step-1 = Documentar os detalhes

compliance-record-guide-step-2 = Revisão e Save

compliance-record-guide-activity-0 = Descreva uma atividade de processamento e por que sua organização a realiza.

compliance-record-guide-activity-1 = Recordar quais dados você processou, onde ele vai e por quanto tempo você mantém. Use as políticas reais da sua organização.

compliance-record-guide-activity-2 = Verifique a atividade antes de adicioná-la ao registo. os campos brancos são exibidos como painéis.

compliance-record-guide-processor-0 = Identificar o fornecedor e o serviço que ele presta para a sua organização.

compliance-record-guide-processor-1 = Documentar as garantias e ligar-se aos termos relevantes do fornecedor ou à documentação de privacidade.

compliance-record-guide-processor-2 = Verifique os detalhes do fornecedor antes de adicioná-lo ao registo. os campos brancos são exibidos como painéis.

compliance-record-guide-name-activity = Use um título específico, como a entrega de notícias.

compliance-record-guide-name-processor = Entre o nome legal ou registrado do fornecedor.

compliance-record-guide-field-purpose = Explique por que o processamento é necessário ou o que o fornecedor faz.

compliance-record-guide-field-legalBasis = Regista a base legal que a sua organização estabeleceu para esta atividade.

compliance-record-guide-field-subjects = Lista os grupos de pessoas afetadas, como funcionários ou assinantes.

compliance-record-guide-field-categories = Lista os tipos de dados pessoais envolvidos, como endereços de e-mail ou identificadores de conta.

compliance-record-guide-field-recipients = Identificar as equipes ou organizações externas que recebem os dados.

compliance-record-guide-field-transfers = Descreva quaisquer transferências internacionais e as garantias aplicáveis.

compliance-record-guide-field-retention = Dê um período de retenção ou o evento que desencadeia a eliminação.

compliance-record-guide-field-security = Descreva medidas como controles de acesso, criptografia e logging auditoria.

compliance-record-guide-field-location = Lista onde o fornecedor processará ou armazena os dados.

compliance-record-guide-field-safeguards = Confira as garantias técnicas e contratuais que você comproveu.

compliance-record-guide-field-url = Fornecer um link para a documentação ou termos do fornecedor relevantes.

compliance-record-guide-field-notes = Adicione contexto para futuras avaliações, como o proprietário ou data de avaliação.
