# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = Chaves de API
apikeys-heading = Chaves de API
apikeys-intro = Crie chaves com âmbito limitado para scripts e integrações. Cada chave é guardada como hash, mostrada uma única vez e pode ser revogada individualmente. Conceda o âmbito mínimo que funcione.

apikeys-label = Etiqueta
apikeys-label-aria = Etiqueta da chave
apikeys-label-placeholder = p. ex. script de cópia de segurança

apikeys-create = Criar chave
apikeys-saved = Já a guardei

apikeys-reveal-warning = Copie este segredo agora — é mostrado uma única vez e não pode ser recuperado.
apikeys-copy = Copiar
apikeys-copy-aria = Copiar o segredo para a área de transferência
apikeys-copied = Copiado para a área de transferência

apikeys-error-need-label = atribua uma etiqueta à chave para a poder reconhecer mais tarde
apikeys-error-create = não foi possível criar a chave
apikeys-error-revoke = não foi possível revogar a chave

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Chaves existentes
apikeys-existing = Chaves existentes
apikeys-none = Ainda não há chaves.
apikeys-created = criada em { $date }
apikeys-last-used = última utilização em { $date }
apikeys-never-used = nunca utilizada
apikeys-revoked-at = revogada em { $date }
apikeys-revoke = Revogar
apikeys-status-active = Ativa
apikeys-status-revoked = Revogada

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Âmbito
apikeys-capabilities = Capacidades
apikeys-cap-read = Ler
apikeys-cap-send = Enviar
apikeys-cap-delete = Eliminar
apikeys-surface = Área
apikeys-surface-mail-label = Correio
apikeys-surface-pim-label = PIM (calendário / tarefas / notas / contactos)
apikeys-accounts = Contas
apikeys-all-accounts = Todas as contas
apikeys-folders = Pastas
apikeys-all-folders = Todas as pastas
apikeys-folder-ids = Ids das pastas (separados por vírgulas)
apikeys-folder-subset-aria = Subconjunto de pastas
apikeys-constraints = Restrições
apikeys-expiry = Validade (dias)
apikeys-expiry-recommended = Escolha um prazo curto para limitar o tempo de utilização de uma chave roubada.
apikeys-expiry-policy = O administrador exige uma data de expiração. O número máximo de dias é { $days }.
apikeys-expiry-never = Sem expiração (não recomendado)
apikeys-expiry-invalid = Introduza um número inteiro positivo de dias.
apikeys-expiry-too-long = Introduza um número inteiro de dias entre 1 e { $days }.
apikeys-rate-limit = Limite de pedidos (pedidos/min, vazio = ilimitado)
apikeys-rate-limit-aria = Limite de pedidos
apikeys-ip-allowlist = Lista de permissões de IP (CIDR/IP, separados por vírgulas; vazio = qualquer)
apikeys-ip-allowlist-aria = Lista de permissões de IP
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = ler
apikeys-verb-send = enviar
apikeys-verb-delete = eliminar
apikeys-summary-mail = correio
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = sem ações
apikeys-summary-nothing = nada
apikeys-summary-none = nenhum
apikeys-summary-verbs-on = { $verbs } em { $surfaces }
apikeys-summary-all-accounts = todas as contas
apikeys-summary-accounts = contas: { $ids }
apikeys-summary-all-folders = todas as pastas
apikeys-summary-folders = pastas: { $ids }
apikeys-summary-expires = expira em { $date }
apikeys-summary-rate = { $n } pedidos/min
apikeys-summary-ips = IPs: { $ips }
apikeys-summary-mcp-tools = Ferramentas MCP: { $tools }
apikeys-summary-unattended = Envio SEM SUPERVISÃO

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = Chaves MCP
apikeys-mcp-heading = Chaves MCP
apikeys-mcp-intro = Conceda a um agente de IA (através do Model Context Protocol) exatamente as ferramentas que escolher. Os corpos das mensagens devolvidos ao agente são marcados como entrada não fidedigna. Cada ferramenta é concedida individualmente.
apikeys-mcp-label-aria = Etiqueta da chave MCP
apikeys-mcp-label-placeholder = p. ex. agente assistente
apikeys-mcp-create = Criar chave MCP
apikeys-mcp-reveal-warning = Copie este segredo agora — é mostrado uma única vez.
apikeys-mcp-error-need-label = atribua uma etiqueta à chave MCP
apikeys-mcp-error-need-tool = conceda pelo menos uma ferramenta
apikeys-mcp-error-create = não foi possível criar a chave MCP

apikeys-tools = Ferramentas
apikeys-tools-group = Ferramentas MCP
apikeys-outbox-suffix = (sujeito à Caixa de saída)

apikeys-unattended-aria = Envio sem supervisão
apikeys-unattended-allow = Permitir envio sem supervisão (ignora a Caixa de saída — exige a contra-assinatura de um administrador)
apikeys-unattended-pending = O envio sem supervisão fica inativo até um administrador contra-assinar esta chave.
apikeys-unattended-disclosure = Por predefinição, um envio concedido fica na sua Caixa de saída e aguarda que o confirme na aplicação — a automatização não pode enviar sozinha. O envio sem supervisão REMOVE esse passo de confirmação humana, para que esta chave possa enviar correio sem confirmação. Exige ainda que um administrador contra-assine a chave. Conceda-o apenas a automatizações em que confie totalmente; uma chave de envio sem supervisão comprometida pode enviar correio em seu nome sem qualquer aviso.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Pesquisar correio
apikeys-tool-mail-search-desc = Pesquisar mensagens. Os resultados são marcados como entrada não fidedigna.
apikeys-tool-mail-read-label = Ler correio
apikeys-tool-mail-read-desc = Ler o corpo de uma mensagem. Os corpos são marcados como entrada não fidedigna.
apikeys-tool-folders-list-label = Listar pastas
apikeys-tool-folders-list-desc = Listar as pastas da caixa de correio.
apikeys-tool-drafts-create-label = Criar rascunhos
apikeys-tool-drafts-create-desc = Criar um rascunho de mensagem (nunca enviado automaticamente).
apikeys-tool-mail-send-label = Enviar correio
apikeys-tool-mail-send-desc = Colocar uma mensagem na Caixa de saída para confirmação na aplicação.
apikeys-tool-calendar-read-label = Ler calendário
apikeys-tool-calendar-read-desc = Ler eventos do calendário.
apikeys-tool-calendar-propose-label = Propor eventos
apikeys-tool-calendar-propose-desc = Propor (sem confirmar) eventos do calendário.
apikeys-tool-tasks-read-label = Ler tarefas
apikeys-tool-tasks-read-desc = Ler tarefas.
apikeys-tool-tasks-write-label = Escrever tarefas
apikeys-tool-tasks-write-desc = Criar ou atualizar tarefas.
apikeys-tool-contacts-read-label = Ler contactos
apikeys-tool-contacts-read-desc = Ler contactos.
apikeys-surface-scripts-label = Gerir scripts Sieve

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API e interruptores MCP

apikeys-access-intro = Gira credenciais para scripts, integrações e clientes MCP.

apikeys-api-tools = API permissões da ferramenta

apikeys-api-tools-help = Descubra ferramentas concedidas com GET /api/v1/tools e chame-as com POST /api/v1/tools/ seguido do nome da ferramenta. As concessões de ferramentas requerem acesso a todas as pastas.

apikeys-clear-filters = Limpar filtros

apikeys-column-expires = Expira

apikeys-column-identity = Chave

apikeys-column-last-used = Usado pela última vez

apikeys-column-permissions = Permissões

apikeys-column-status = Estado

apikeys-date-unknown = Desconhecido

apikeys-empty-help = Crie uma chave API para um script ou integração, ou uma chave MCP para um cliente que utilize ferramentas.

apikeys-filter-all = Todas as chaves

apikeys-filter-all-statuses = Todos os estados

apikeys-filter-api = Chaves API

apikeys-filter-mcp = Chaves MCP

apikeys-filter-status = Estado da chave

apikeys-filter-type = Tipo de chave

apikeys-list-error = Não foi possível carregar as suas chaves.

apikeys-no-expiry = Sem vencimento

apikeys-no-matches = Nenhuma chave corresponde aos seus filtros.

apikeys-release-disclosure = A libertação da caixa de saída requer o envio autónomo e a aprovação do administrador. Pode transmitir mensagens que estão a aguardar revisão.

apikeys-results = Mostrando { $shown } de { $total } chaves · { $active } ativas

apikeys-revoke-detail = Esta chave irá parar de funcionar imediatamente. Qualquer cliente que o utilize necessitará de uma chave de substituição.

apikeys-revoke-key = Revogar: { $name }

apikeys-revoke-success = Chave revogada.

apikeys-revoke-title = Revogar { $name }?

apikeys-search = Chaves de pesquisa

apikeys-status-expired = Expirado

apikeys-status-inactive = Inativo

apikeys-tool-attachments-download-desc = Leia um anexo até 512 KiB de acordo com a política de anexos de caixas de correio.

apikeys-tool-attachments-download-label = Descarregue um anexo

apikeys-tool-attachments-forward-desc = Remeta um anexo aprovado pela política para revisão na Caixa de saída.

apikeys-tool-attachments-forward-label = Enfileirar um anexo para a frente

apikeys-tool-attachments-list-desc = Liste os nomes dos anexos, os tipos MIME e os tamanhos de uma mensagem.

apikeys-tool-attachments-list-label = Listar anexos

apikeys-tool-calendar-list-desc = Liste os calendários da conta.

apikeys-tool-calendar-list-label = Listar calendários

apikeys-tool-contacts-books-desc = Liste os catálogos de endereços da conta.

apikeys-tool-contacts-books-label = Listar catálogos de endereços

apikeys-tool-contacts-delete-desc = Apague um contacto por ID.

apikeys-tool-contacts-delete-label = Apagar contato

apikeys-tool-contacts-export-desc = Exporte contactos nomeados como vCard ou CSV.

apikeys-tool-contacts-export-label = Exportar contactos selecionados

apikeys-tool-contacts-write-desc = Crie ou atualize um contacto. Forneça um ID de contacto para atualizar.

apikeys-tool-contacts-write-label = Guardar contato

apikeys-tool-count = { $count ->
        [one] { $count } ferramenta
        [many] { $count } de ferramentas
       *[other] { $count } ferramentas
    }

apikeys-tool-drafts-discard-desc = Mover um rascunho não enviado para a Reciclagem.

apikeys-tool-drafts-discard-label = Descartar rascunho

apikeys-tool-drafts-list-desc = Lista as mensagens na pasta Rascunhos.

apikeys-tool-drafts-list-label = Listar rascunhos

apikeys-tool-drafts-queue-desc = Envie um rascunho para a Caixa de saída para revisão.

apikeys-tool-drafts-queue-label = Enfileirar rascunho existente

apikeys-tool-events-delete-desc = Apague um evento de calendário ou uma série recorrente.

apikeys-tool-events-delete-label = Apagar evento

apikeys-tool-events-write-desc = Guarde um evento da agenda sem enviar convites.

apikeys-tool-events-write-label = Criar ou editar evento

apikeys-tool-folders-create-desc = Crie uma pasta de utilizador. Forneça um ID pai para o aninhar.

apikeys-tool-folders-create-label = Criar pasta

apikeys-tool-folders-delete-desc = Apague uma pasta de utilizador e, opcionalmente, remova as suas mensagens.

apikeys-tool-folders-delete-label = Apagar pasta do utilizador

apikeys-tool-folders-rename-desc = Renomeie uma pasta de utilizador.

apikeys-tool-folders-rename-label = Renomear pasta

apikeys-tool-group-attachments = Anexos

apikeys-tool-group-calendar = Calendário

apikeys-tool-group-contacts = Contatos

apikeys-tool-group-drafts = Rascunhos

apikeys-tool-group-events = Eventos

apikeys-tool-group-folders = Pastas de utilizador

apikeys-tool-group-keys = Chaves

apikeys-tool-group-messages = Mensagens

apikeys-tool-group-notes = Notas

apikeys-tool-group-notifications = Notificações

apikeys-tool-group-outbox = Caixa de saída

apikeys-tool-group-sent = Enviado

apikeys-tool-group-settings = Definições da caixa de correio

apikeys-tool-group-spam = Spam

apikeys-tool-group-tasks = Tarefas

apikeys-tool-group-templates = Modelos

apikeys-tool-group-trash = Lixo

apikeys-tool-keys-list-desc = Liste os rótulos de chave API e MCP da conta, os prefixos públicos e os metadados de estado.

apikeys-tool-keys-list-label = Listar metadados principais

apikeys-tool-keys-public-list-desc = Liste as impressões digitais e os metadados de identidade das chaves criptográficas da conta.

apikeys-tool-keys-public-list-label = Listar identidades de chave pública

apikeys-tool-mail-archive-desc = Mova uma mensagem para Ficheiro.

apikeys-tool-mail-archive-label = Arquivar mensagem

apikeys-tool-mail-delete-desc = Apague uma mensagem por ID e remova-a de todas as pastas.

apikeys-tool-mail-delete-label = Apagar e-mail permanentemente

apikeys-tool-mail-flag-desc = Defina o sinalizador numa mensagem.

apikeys-tool-mail-flag-label = Sinalizar ou desmarcar

apikeys-tool-mail-forward-desc = Reencaminhe o texto da mensagem para revisão na Caixa de saída. Os anexos originais são omitidos.

apikeys-tool-mail-forward-label = Enfileirar uma mensagem para a frente

apikeys-tool-mail-mark-read-desc = Defina o estado de leitura de uma mensagem.

apikeys-tool-mail-mark-read-label = Marcar como lido ou não lido

apikeys-tool-mail-move-desc = Mover uma mensagem para uma caixa de correio por ID de pasta.

apikeys-tool-mail-move-label = Mover mensagem

apikeys-tool-mail-smart-archive-desc = Mover uma mensagem para um destino Smart Archive revisto.

apikeys-tool-mail-smart-archive-label = Aplicar ficheiro inteligente

apikeys-tool-mail-smart-archive-preview-desc = Sugira destinos do histórico de arquivo recente.

apikeys-tool-mail-smart-archive-preview-label = Visualizar ficheiro inteligente

apikeys-tool-mailbox-settings-list-desc = Leia as preferências de caixa de correio suportadas, os seus tipos de valores e se podem ser alterados.

apikeys-tool-mailbox-settings-list-label = Ler as definições da caixa de correio

apikeys-tool-mailbox-settings-write-desc = Atualize uma preferência compatível, como as visualizações de mensagens, o estilo de citação ou o comportamento do Smart Archive.

apikeys-tool-mailbox-settings-write-label = Alterar as definições da caixa de correio

apikeys-tool-notes-list-desc = Leia as notas da conta.

apikeys-tool-notes-list-label = Listar notas

apikeys-tool-notes-write-desc = Crie ou atualize uma nota. Forneça um ID de nota para atualizar.

apikeys-tool-notes-write-label = Guardar nota

apikeys-tool-notifications-list-desc = Leia as notificações da central de notificações da conta.

apikeys-tool-notifications-list-label = Listar notificações

apikeys-tool-notifications-mark-read-desc = Defina o estado de leitura de uma notificação.

apikeys-tool-notifications-mark-read-label = Marcar notificação como lida

apikeys-tool-outbox-cancel-desc = Cancelar um envio pendente da Caixa de saída.

apikeys-tool-outbox-cancel-label = Cancelar envio pendente

apikeys-tool-outbox-list-desc = Lista os envios pendentes da Caixa de saída, incluindo as mensagens retidas.

apikeys-tool-outbox-list-label = Listar envios pendentes

apikeys-tool-outbox-release-desc = Liberte um item retido para revisão e tente a entrega.

apikeys-tool-outbox-release-label = Libertar e-mail retido

apikeys-tool-sensitive = Sensível

apikeys-tool-sent-list-desc = Lista as mensagens na pasta Enviadas.

apikeys-tool-sent-list-label = Listar mensagens enviadas

apikeys-tool-spam-list-desc = Liste as mensagens na pasta Lixo Eletrónico.

apikeys-tool-spam-list-label = Listar spam

apikeys-tool-spam-mark-desc = Marque uma mensagem como spam e mova-a para o Lixo.

apikeys-tool-spam-mark-label = Marcar como spam

apikeys-tool-spam-not-spam-desc = Limpe a marca de spam, marque uma mensagem como não spam e mova-a para a Caixa de Entrada.

apikeys-tool-spam-not-spam-label = Marcar como não spam

apikeys-tool-templates-delete-desc = Apague um modelo de resposta pessoal por ID.

apikeys-tool-templates-delete-label = Apagar modelo pessoal

apikeys-tool-templates-list-desc = Leia os modelos de resposta disponíveis para esta conta.

apikeys-tool-templates-list-label = Modelos de lista

apikeys-tool-templates-personal-list-desc = Leia os seus modelos de resposta pessoais.

apikeys-tool-templates-personal-list-label = Leia modelos pessoais

apikeys-tool-templates-replace-personal-desc = Guarde uma coleção completa de modelos pessoais. Uma coleção vazia limpa isso.

apikeys-tool-templates-replace-personal-label = Substitua os modelos pessoais

apikeys-tool-templates-write-desc = Guarde um título e um corpo para um modelo de resposta pessoal.

apikeys-tool-templates-write-label = Crie ou edite um modelo pessoal

apikeys-tool-trash-empty-desc = Apague permanentemente até 100 mensagens da Reciclagem revistas por chamada.

apikeys-tool-trash-empty-label = Esvaziar Lixo

apikeys-tool-trash-list-desc = Lista as mensagens na pasta Reciclagem.

apikeys-tool-trash-list-label = Listar mensagens na reciclagem

apikeys-tool-trash-move-desc = Mova uma mensagem para a Reciclagem.

apikeys-tool-trash-move-label = Mover para a lixeira

apikeys-tool-trash-restore-desc = Mova uma mensagem da reciclagem para a Caixa de entrada.

apikeys-tool-trash-restore-label = Restaurar da Lixeira

apikeys-tool-warning-archive = Remove a mensagem das pastas atuais. Confirme o destino.

apikeys-tool-warning-calendar = Altera os detalhes do calendário. Confirme primeiro o evento e os participantes.

apikeys-tool-warning-delete-folder = Elimina permanentemente uma pasta e pode remover as suas mensagens. Confirme a pasta e se pretende remover o seu conteúdo.

apikeys-tool-warning-delete-mail = Apaga as mensagens permanentemente. Confirme as mensagens exatas antes de permitir que o cliente as apague.

apikeys-tool-warning-delete-record = Elimina um registo de conta. Confirme primeiro o item exato.

apikeys-tool-warning-export = Partilha os detalhes de contacto com este cliente. Confirme quais os contactos que serão exportados.

apikeys-tool-warning-release = Pode enviar e-mails retidos como você, sem análise adicional. Requer a aprovação do administrador.

apikeys-tool-warning-settings = Altera o comportamento da caixa de correio. Confirme a preferência e o seu novo valor.

apikeys-tool-warning-share = Enfileira conteúdo potencialmente privado. Confirme os destinatários e o que vão receber.

apikeys-tool-warning-template-edit = Pode substituir um modelo pessoal. Confirme primeiro o ID do modelo e o conteúdo.

apikeys-tool-warning-templates = Substitui todos os seus modelos pessoais. Confirme a nova coleção antes de guardar.

apikeys-tools-no-matches = Nenhuma ferramenta corresponde à sua pesquisa.

apikeys-tools-search = Encontre uma ferramenta

apikeys-type-api = API

apikeys-type-mcp = PCM

apikeys-unattended-approved = Envio não supervisionado aprovado
