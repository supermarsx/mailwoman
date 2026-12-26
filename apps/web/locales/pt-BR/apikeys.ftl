# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Chaves de API
apikeys-heading = Chaves de API
apikeys-intro = Crie chaves com escopo para scripts e integrações. Cada chave é armazenada como hash, mostrada uma única vez e pode ser revogada individualmente. Conceda o menor escopo que funcione.

apikeys-label = Rótulo
apikeys-label-aria = Rótulo da chave
apikeys-label-placeholder = ex.: script de backup

apikeys-create = Criar chave
apikeys-saved = Já salvei

apikeys-reveal-warning = Copie este segredo agora — ele é mostrado uma única vez e não pode ser recuperado depois.
apikeys-copy = Copiar
apikeys-copy-aria = Copiar segredo para a área de transferência
apikeys-copied = Copiado para a área de transferência

apikeys-error-need-label = dê um rótulo à chave para reconhecê-la depois
apikeys-error-create = não foi possível criar a chave
apikeys-error-revoke = não foi possível revogar a chave

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Chaves existentes
apikeys-existing = Chaves existentes
apikeys-none = Nenhuma chave ainda.
apikeys-created = criada em { $date }
apikeys-last-used = último uso em { $date }
apikeys-never-used = nunca usada
apikeys-revoked-at = revogada em { $date }
apikeys-revoke = Revogar
apikeys-status-active = Ativa
apikeys-status-revoked = Revogada

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Escopo
apikeys-capabilities = Permissões
apikeys-cap-read = Ler
apikeys-cap-send = Enviar
apikeys-cap-delete = Excluir
apikeys-surface = Área
apikeys-surface-mail-label = E-mail
apikeys-surface-pim-label = PIM (agenda / tarefas / notas / contatos)
apikeys-accounts = Contas
apikeys-all-accounts = Todas as contas
apikeys-folders = Pastas
apikeys-all-folders = Todas as pastas
apikeys-folder-ids = IDs das pastas (separados por vírgula)
apikeys-folder-subset-aria = Subconjunto de pastas
apikeys-constraints = Restrições
apikeys-expiry = Validade (dias)
apikeys-expiry-recommended = Use um período curto para limitar o tempo de uso de uma chave roubada.
apikeys-expiry-policy = Seu administrador exige uma data de expiração. O número máximo de dias é { $days }.
apikeys-expiry-never = Sem expiração (não recomendado)
apikeys-expiry-invalid = Digite um número inteiro positivo de dias.
apikeys-expiry-too-long = Digite um número inteiro de dias entre 1 e { $days }.
apikeys-rate-limit = Limite de taxa (solicitações/min, vazio = ilimitado)
apikeys-rate-limit-aria = Limite de taxa
apikeys-ip-allowlist = Lista de IPs permitidos (CIDR/IP, separados por vírgula; vazio = qualquer)
apikeys-ip-allowlist-aria = Lista de IPs permitidos
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = ler
apikeys-verb-send = enviar
apikeys-verb-delete = excluir
apikeys-summary-mail = e-mail
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = nenhuma ação
apikeys-summary-nothing = nada
apikeys-summary-none = nenhum
apikeys-summary-verbs-on = { $verbs } em { $surfaces }
apikeys-summary-all-accounts = todas as contas
apikeys-summary-accounts = contas: { $ids }
apikeys-summary-all-folders = todas as pastas
apikeys-summary-folders = pastas: { $ids }
apikeys-summary-expires = expira em { $date }
apikeys-summary-rate = { $n } solic./min
apikeys-summary-ips = IPs: { $ips }
apikeys-summary-mcp-tools = Ferramentas MCP: { $tools }
apikeys-summary-unattended = Envio SEM SUPERVISÃO

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Chaves MCP
apikeys-mcp-heading = Chaves MCP
apikeys-mcp-intro = Conceda a um agente de IA (pelo Model Context Protocol) exatamente as ferramentas que você escolher. Os corpos de mensagens devolvidos ao agente são marcados como entrada não confiável. Cada ferramenta é concedida individualmente.
apikeys-mcp-label-aria = Rótulo da chave MCP
apikeys-mcp-label-placeholder = ex.: agente assistente
apikeys-mcp-create = Criar chave MCP
apikeys-mcp-reveal-warning = Copie este segredo agora — ele é mostrado uma única vez.
apikeys-mcp-error-need-label = dê um rótulo à chave MCP
apikeys-mcp-error-need-tool = conceda pelo menos uma ferramenta
apikeys-mcp-error-create = não foi possível criar a chave MCP

apikeys-tools = Ferramentas
apikeys-tools-group = Ferramentas MCP
apikeys-outbox-suffix = (passa pela Caixa de saída)

apikeys-unattended-aria = Envio sem supervisão
apikeys-unattended-allow = Permitir envio sem supervisão (ignora a Caixa de saída — exige a contra-assinatura de um administrador)
apikeys-unattended-pending = O envio sem supervisão permanece inativo até que um administrador contra-assine esta chave.
apikeys-unattended-disclosure = Por padrão, um envio concedido vai para a sua Caixa de saída e aguarda a sua confirmação no app — a automação não consegue enviar sozinha. O envio sem supervisão REMOVE essa etapa de confirmação humana, para que esta chave possa enviar e-mails sem confirmação. Ele também exige que um administrador contra-assine a chave. Conceda-o apenas a automações em que você confia totalmente; uma chave de envio sem supervisão comprometida pode enviar e-mails em seu nome sem nenhuma solicitação.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Pesquisar e-mails
apikeys-tool-mail-search-desc = Pesquisa mensagens. Os resultados são marcados como entrada não confiável.
apikeys-tool-mail-read-label = Ler e-mails
apikeys-tool-mail-read-desc = Lê o corpo de uma mensagem. Os corpos são marcados como entrada não confiável.
apikeys-tool-folders-list-label = Listar pastas
apikeys-tool-folders-list-desc = Lista as pastas da caixa postal.
apikeys-tool-drafts-create-label = Criar rascunhos
apikeys-tool-drafts-create-desc = Cria um rascunho de mensagem (nunca enviado automaticamente).
apikeys-tool-mail-send-label = Enviar e-mails
apikeys-tool-mail-send-desc = Coloca uma mensagem na Caixa de saída para confirmação no app.
apikeys-tool-calendar-read-label = Ler agenda
apikeys-tool-calendar-read-desc = Lê eventos da agenda.
apikeys-tool-calendar-propose-label = Propor eventos
apikeys-tool-calendar-propose-desc = Propõe (sem confirmar) eventos da agenda.
apikeys-tool-tasks-read-label = Ler tarefas
apikeys-tool-tasks-read-desc = Lê tarefas.
apikeys-tool-tasks-write-label = Gravar tarefas
apikeys-tool-tasks-write-desc = Cria ou atualiza tarefas.
apikeys-tool-contacts-read-label = Ler contatos
apikeys-tool-contacts-read-desc = Lê contatos.
apikeys-surface-scripts-label = Gerenciar scripts Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API e chaves MCP

apikeys-access-intro = Gerencie credenciais para scripts, integrações e clientes MCP.

apikeys-api-tools = API permissões da ferramenta

apikeys-api-tools-help = Descubra ferramentas concedidas com GET /api/v1/tools e chame-as com POST /api/v1/tools/ seguido do nome da ferramenta. As concessões de ferramentas exigem acesso a todas as pastas.

apikeys-clear-filters = Limpar filtros

apikeys-column-expires = Expira

apikeys-column-identity = Chave

apikeys-column-last-used = Usado pela última vez

apikeys-column-permissions = Permissões

apikeys-column-status = Estado

apikeys-date-unknown = Desconhecido

apikeys-empty-help = Crie uma chave API para um script ou integração, ou uma chave MCP para um cliente que usa ferramentas.

apikeys-filter-all = Todas as chaves

apikeys-filter-all-statuses = Todos os status

apikeys-filter-api = Chaves API

apikeys-filter-mcp = Chaves MCP

apikeys-filter-status = Status da chave

apikeys-filter-type = Tipo de chave

apikeys-list-error = Não foi possível carregar suas chaves.

apikeys-no-expiry = Sem vencimento

apikeys-no-matches = Nenhuma chave corresponde aos seus filtros.

apikeys-release-disclosure = A liberação da caixa de saída requer envio autônomo e aprovação do administrador. Ele pode transmitir mensagens que estão aguardando revisão.

apikeys-results = Mostrando { $shown } de { $total } chaves · { $active } ativas

apikeys-revoke-detail = Esta chave irá parar de funcionar imediatamente. Qualquer cliente que o utilize precisará de uma chave de substituição.

apikeys-revoke-key = Revogar: { $name }

apikeys-revoke-success = Chave revogada.

apikeys-revoke-title = Revogar { $name }?

apikeys-search = Chaves de pesquisa

apikeys-status-expired = Expirado

apikeys-status-inactive = Inativo

apikeys-tool-attachments-download-desc = Leia um anexo de até 512 KiB de acordo com a política de anexos de caixa de correio.

apikeys-tool-attachments-download-label = Baixe um anexo

apikeys-tool-attachments-forward-desc = Encaminhe um anexo aprovado pela política para revisão na Caixa de saída.

apikeys-tool-attachments-forward-label = Enfileirar um anexo para frente

apikeys-tool-attachments-list-desc = Liste nomes de anexos, tipos MIME e tamanhos de uma mensagem.

apikeys-tool-attachments-list-label = Listar anexos

apikeys-tool-calendar-list-desc = Liste os calendários da conta.

apikeys-tool-calendar-list-label = Listar calendários

apikeys-tool-contacts-books-desc = Liste os catálogos de endereços da conta.

apikeys-tool-contacts-books-label = Listar catálogos de endereços

apikeys-tool-contacts-delete-desc = Exclua um contato por ID.

apikeys-tool-contacts-delete-label = Excluir contato

apikeys-tool-contacts-export-desc = Exporte contatos nomeados como vCard ou CSV.

apikeys-tool-contacts-export-label = Exportar contatos selecionados

apikeys-tool-contacts-write-desc = Crie ou atualize um contato. Forneça um ID de contato para atualizar.

apikeys-tool-contacts-write-label = Salvar contato

apikeys-tool-count = { $count ->
        [one] { $count } ferramenta
        [many] { $count } de ferramentas
       *[other] { $count } ferramentas
    }

apikeys-tool-drafts-discard-desc = Mova um rascunho não enviado para a Lixeira.

apikeys-tool-drafts-discard-label = Descartar rascunho

apikeys-tool-drafts-list-desc = Lista mensagens na pasta Rascunhos.

apikeys-tool-drafts-list-label = Listar rascunhos

apikeys-tool-drafts-queue-desc = Envie um rascunho para a Caixa de saída para revisão.

apikeys-tool-drafts-queue-label = Enfileirar rascunho existente

apikeys-tool-events-delete-desc = Exclua um evento de calendário ou uma série recorrente.

apikeys-tool-events-delete-label = Excluir evento

apikeys-tool-events-write-desc = Salve um evento da agenda sem enviar convites.

apikeys-tool-events-write-label = Criar ou editar evento

apikeys-tool-folders-create-desc = Crie uma pasta de usuário. Forneça um ID pai para aninhá-lo.

apikeys-tool-folders-create-label = Criar pasta

apikeys-tool-folders-delete-desc = Exclua uma pasta de usuário e, opcionalmente, remova suas mensagens.

apikeys-tool-folders-delete-label = Excluir pasta do usuário

apikeys-tool-folders-rename-desc = Renomeie uma pasta de usuário.

apikeys-tool-folders-rename-label = Renomear pasta

apikeys-tool-group-attachments = Anexos

apikeys-tool-group-calendar = Calendário

apikeys-tool-group-contacts = Contatos

apikeys-tool-group-drafts = Rascunhos

apikeys-tool-group-events = Eventos

apikeys-tool-group-folders = Pastas de usuário

apikeys-tool-group-keys = Chaves

apikeys-tool-group-messages = Mensagens

apikeys-tool-group-notes = Notas

apikeys-tool-group-notifications = Notificações

apikeys-tool-group-outbox = Caixa de saída

apikeys-tool-group-sent = Enviado

apikeys-tool-group-settings = Configurações da caixa de correio

apikeys-tool-group-spam = Spam

apikeys-tool-group-tasks = Tarefas

apikeys-tool-group-templates = Modelos

apikeys-tool-group-trash = Lixo

apikeys-tool-keys-list-desc = Liste os rótulos de chave API e MCP da conta, prefixos públicos e metadados de status.

apikeys-tool-keys-list-label = Listar metadados principais

apikeys-tool-keys-public-list-desc = Liste impressões digitais e metadados de identidade das chaves criptográficas da conta.

apikeys-tool-keys-public-list-label = Listar identidades de chave pública

apikeys-tool-mail-archive-desc = Mova uma mensagem para Arquivo.

apikeys-tool-mail-archive-label = Arquivar mensagem

apikeys-tool-mail-delete-desc = Exclua uma mensagem por ID e remova-a de todas as pastas.

apikeys-tool-mail-delete-label = Excluir e-mail permanentemente

apikeys-tool-mail-flag-desc = Defina o sinalizador em uma mensagem.

apikeys-tool-mail-flag-label = Sinalizar ou desmarcar

apikeys-tool-mail-forward-desc = Encaminhe o texto da mensagem para revisão na Caixa de saída. Os anexos originais são omitidos.

apikeys-tool-mail-forward-label = Enfileirar uma mensagem para frente

apikeys-tool-mail-mark-read-desc = Defina o estado de leitura de uma mensagem.

apikeys-tool-mail-mark-read-label = Marcar como lido ou não lido

apikeys-tool-mail-move-desc = Mova uma mensagem para uma caixa de correio por ID de pasta.

apikeys-tool-mail-move-label = Mover mensagem

apikeys-tool-mail-smart-archive-desc = Mova uma mensagem para um destino do Smart Archive revisado.

apikeys-tool-mail-smart-archive-label = Aplicar arquivo inteligente

apikeys-tool-mail-smart-archive-preview-desc = Sugira destinos do histórico de arquivamento recente.

apikeys-tool-mail-smart-archive-preview-label = Visualizar arquivo inteligente

apikeys-tool-mailbox-settings-list-desc = Leia as preferências de caixa de correio suportadas, seus tipos de valores e se elas podem ser alteradas.

apikeys-tool-mailbox-settings-list-label = Ler configurações da caixa de correio

apikeys-tool-mailbox-settings-write-desc = Atualize uma preferência compatível, como visualizações de mensagens, estilo de citação ou comportamento do Smart Archive.

apikeys-tool-mailbox-settings-write-label = Alterar configurações da caixa de correio

apikeys-tool-notes-list-desc = Leia as notas da conta.

apikeys-tool-notes-list-label = Listar notas

apikeys-tool-notes-write-desc = Crie ou atualize uma nota. Forneça um ID de nota para atualizar.

apikeys-tool-notes-write-label = Salvar nota

apikeys-tool-notifications-list-desc = Leia as notificações da central de notificações da conta.

apikeys-tool-notifications-list-label = Listar notificações

apikeys-tool-notifications-mark-read-desc = Defina o estado de leitura de uma notificação.

apikeys-tool-notifications-mark-read-label = Marcar notificação como lida

apikeys-tool-outbox-cancel-desc = Cancelar um envio pendente da Caixa de saída.

apikeys-tool-outbox-cancel-label = Cancelar envio pendente

apikeys-tool-outbox-list-desc = Lista envios pendentes da Caixa de saída, incluindo mensagens retidas.

apikeys-tool-outbox-list-label = Listar envios pendentes

apikeys-tool-outbox-release-desc = Libere um item retido para revisão e tente entrega.

apikeys-tool-outbox-release-label = Liberar e-mail retido

apikeys-tool-sensitive = Sensível

apikeys-tool-sent-list-desc = Lista mensagens na pasta Enviadas.

apikeys-tool-sent-list-label = Listar mensagens enviadas

apikeys-tool-spam-list-desc = Liste as mensagens na pasta Lixo Eletrônico.

apikeys-tool-spam-list-label = Listar spam

apikeys-tool-spam-mark-desc = Marque uma mensagem como spam e mova-a para Lixo.

apikeys-tool-spam-mark-label = Marcar como spam

apikeys-tool-spam-not-spam-desc = Limpe a marca de spam, marque uma mensagem como não spam e mova-a para a Caixa de entrada.

apikeys-tool-spam-not-spam-label = Marcar como não spam

apikeys-tool-templates-delete-desc = Exclua um modelo de resposta pessoal por ID.

apikeys-tool-templates-delete-label = Excluir modelo pessoal

apikeys-tool-templates-list-desc = Leia os modelos de resposta disponíveis para esta conta.

apikeys-tool-templates-list-label = Modelos de lista

apikeys-tool-templates-personal-list-desc = Leia seus modelos de resposta pessoais.

apikeys-tool-templates-personal-list-label = Leia modelos pessoais

apikeys-tool-templates-replace-personal-desc = Salve uma coleção completa de modelos pessoais. Uma coleção vazia limpa isso.

apikeys-tool-templates-replace-personal-label = Substitua modelos pessoais

apikeys-tool-templates-write-desc = Salve um título e corpo para um modelo de resposta pessoal.

apikeys-tool-templates-write-label = Crie ou edite um modelo pessoal

apikeys-tool-trash-empty-desc = Exclua permanentemente até 100 mensagens da Lixeira revisadas por chamada.

apikeys-tool-trash-empty-label = Esvaziar Lixo

apikeys-tool-trash-list-desc = Lista mensagens na pasta Lixeira.

apikeys-tool-trash-list-label = Listar mensagens na lixeira

apikeys-tool-trash-move-desc = Mova uma mensagem para a Lixeira.

apikeys-tool-trash-move-label = Mover para a lixeira

apikeys-tool-trash-restore-desc = Mova uma mensagem da lixeira para a Caixa de entrada.

apikeys-tool-trash-restore-label = Restaurar da Lixeira

apikeys-tool-warning-archive = Remove a mensagem das pastas atuais. Confirme o destino.

apikeys-tool-warning-calendar = Altera os detalhes do calendário. Confirme o evento e os participantes primeiro.

apikeys-tool-warning-delete-folder = Exclui permanentemente uma pasta e pode remover suas mensagens. Confirme a pasta e se deseja remover seu conteúdo.

apikeys-tool-warning-delete-mail = Exclui mensagens permanentemente. Confirme as mensagens exatas antes de permitir que o cliente as exclua.

apikeys-tool-warning-delete-record = Exclui um registro de conta. Confirme o item exato primeiro.

apikeys-tool-warning-export = Compartilha detalhes de contato com este cliente. Confirme quais contatos serão exportados.

apikeys-tool-warning-release = Pode enviar e-mails retidos como você, sem análise adicional. Requer aprovação do administrador.

apikeys-tool-warning-settings = Altera o comportamento da caixa de correio. Confirme a preferência e seu novo valor.

apikeys-tool-warning-share = Enfileira conteúdo potencialmente privado. Confirme os destinatários e o que eles receberão.

apikeys-tool-warning-template-edit = Pode substituir um modelo pessoal. Confirme primeiro o ID do modelo e o conteúdo.

apikeys-tool-warning-templates = Substitui todos os seus modelos pessoais. Confirme a nova coleção antes de salvar.

apikeys-tools-no-matches = Nenhuma ferramenta corresponde à sua pesquisa.

apikeys-tools-search = Encontre uma ferramenta

apikeys-type-api = API

apikeys-type-mcp = PCM

apikeys-unattended-approved = Envio não supervisionado aprovado
