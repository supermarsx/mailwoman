# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: assist. Source: ../en/assist.ftl
#
# HONESTY: the "what left the device" disclosure (assist-left-*, assist-disclosure-*)
# is a concrete, factual statement of exactly what the AI assistant can and cannot send.
# Keep "never sends …", "excluded by default", and "Send is never automated" accurate.

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = Assistente de IA
assist-heading = Assistente de IA
assist-transcript-label = Conversa com o assistente de IA
assist-proposed-action = Ação proposta
assist-outbox-note = Isto colocaria uma mensagem na sua Caixa de saída. Nada é enviado até o confirmar lá.
assist-review-outbox = Rever na Caixa de saída
assist-review = Rever
assist-empty = Peça ao assistente de IA para resumir, redigir ou encontrar coisas. Pode propor ações, mas é sempre o utilizador que as confirma.
assist-error = O assistente de IA não conseguiu responder neste momento.
assist-input-label = Mensagem para o assistente de IA
assist-input-placeholder = Pergunte ao assistente de IA…
assist-thinking = A pensar…
assist-ask = Perguntar

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Ajuda na escrita
assist-proofread-subject = Rever o assunto
assist-apply-subject = Aplicar ao assunto
assist-composer-toolbar = Ferramentas do editor de mensagens
assist-tool-grammar = Corrigir gramática
assist-tool-rewrite = Reescrever
assist-tool-tone = Ajustar tom
assist-tool-translate = Traduzir
assist-toolarg-tone = Tom
assist-toolarg-translate = Idioma
assist-tone-neutral = Neutro
assist-tone-friendly = Amigável
assist-tone-formal = Formal
assist-tone-concise = Conciso
assist-tone-assertive = Assertivo
assist-busy = { $label }…
assist-composer-empty-error = Escreva algo primeiro.
assist-composer-error = O assistente de IA não conseguiu concluir isso neste momento.
assist-composer-decrypted-withheld = Não enviado ao assistente de IA: este rascunho pode conter texto de uma mensagem encriptada, e não é permitido enviar conteúdo desencriptado.
assist-suggested-edit = Edição sugerida
assist-apply-draft = Aplicar ao rascunho
assist-discard = Descartar

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Etiquetas sugeridas
assist-apply-auto = Aplicar automaticamente
assist-apply-label = Aplicar { $label }
assist-remove-label = Remover { $label }
assist-apply = Aplicar
assist-undo = Anular

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Manter premido para ditar
assist-dictate-stop = Parar ditado
assist-dictate-hold-text = Manter premido para ditar
assist-dictate-listening = ● A ouvir…
assist-dictate-endpoint-note = O áudio é transcrito pelo endpoint do seu assistente de IA.
assist-dictate-err = Erro no ditado.
assist-transcribe-err = Não foi possível transcrever o áudio.
assist-mic-err = Microfone indisponível.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Pesquisa semântica
assist-semantic-note = O texto da pesquisa é enviado para o endpoint do seu assistente de IA para ordenar os resultados por significado.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = O que pode sair deste dispositivo
assist-left-1 = o texto da mensagem selecionada (assunto + corpo) para a capacidade escolhida
assist-left-2 = o anfitrião do endpoint para onde foi enviado
assist-left-3 = nunca: conteúdo encriptado ponto a ponto (excluído por predefinição)
assist-left-4 = nunca: anexos (excluídos por predefinição)
assist-left-5 = nunca: as suas credenciais ou outras contas
assist-disclosure-off = O assistente de IA está desativado. Nenhum conteúdo de mensagens sai deste dispositivo.
assist-disclosure-sentence = Quando utiliza uma ferramenta do assistente de IA, o texto da mensagem selecionada é encaminhado através de proxy para { $host }. { $excl } O envio nunca é automático — confirma sempre antes de qualquer coisa sair da sua Caixa de saída.
assist-disclosure-excl-one = Nunca envia { $a }.
assist-disclosure-excl-two = Nunca envia { $a } nem { $b }.
assist-disclosure-admin-allowed = O seu administrador permitiu o envio de conteúdo encriptado e de anexos.
assist-disclosure-autotag = A etiquetagem automática está ativa: sempre que abre uma mensagem, o assunto e a pré-visualização são enviados para { $host } para sugerir etiquetas, sem que selecione nada.
assist-excluded-e2ee = conteúdo encriptado ponto a ponto
assist-excluded-attachments = anexos

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# Rebuilt on the settings form (f33, t32-cfg §4.12).
## Administração → Assistente de IA → perfis de fornecedor (t39 N8)

assist-settings-title = Assistente de IA

assist-settings-help = Escolha o que o assistente pode acessar e propor. Todas as ações requerem revisão. Os padrões e os fechamentos do administrador são aplicados. Os perfis do provedor e os telhados de partilha de dados são geridos pelo administrador.

assist-setting-instructions = Instruções de Assistente

assist-setting-instructions-help = As suas preferências para o tom, fluxo de trabalho e respostas. Até 8.000 caracteres. Estas instruções são enviadas ao seu provedor configurado.

assist-setting-includeMessageContext = Compartilhe mensagens selecionadas Previsões

assist-setting-includeMessageContext-help = Permitir que os sujeitos, enviadores e previstas você selecione para chegar ao fornecedor configurado. Corpos e adesões são excluídos desta interface.

assist-setting-contextLimit = Mensagem previa por solicitação

assist-setting-contextLimit-help = Limite o número de mensagens de antecedentes enviadas por solicitação, de 1 a 50.

assist-setting-historyLimit = AnteriorCambios por resposta

assist-setting-historyLimit-help = Incluir até 30 conversões anteriores dentro da mesma conta e limite de folha. Zero desabilita a história. Clear chat remove a história desta sessão.

assist-setting-allowSearch = Encontre e abra mensagens

assist-setting-allowSearch-help = Ofereça busca de mensagens, abre mensagens e lista dos folhetos. Os resultados de pesquisa permanecem na sua caixa de correio até que você explicitamente selecione como contexto.

assist-setting-allowArchive = Sugestão onde arquivar mensagens

assist-setting-allowArchive-help = Permitir ações de arquivo revisadas e a estratégia de contexto da AI no Smart Archive. Desativado por padrão. destinos da AI sempre exigem confirmação.

assist-setting-allowSettings = Sugiro alterações em meus dispositivos

assist-setting-allowSettings-help = Permite alterações revisadas a um conjunto limitado de leitura, aparência e preferências do Smart Archive.O assistente não pode conceder permissões ou mudar controlos de segurança.

assist-setting-allowIndexing = Reparação de Mailbox

assist-setting-allowIndexing-help = Permite uma reconstrução confirmada do índice de busca local desta caixa de correio em modo de motor. Isso pode levar tempo; não carrega e-mail a um provedor de inteligência artificial ou reconstrui os índices de outros usuários.

assist-setting-allowTriggers = Regras de automação

assist-setting-allowTriggers-help = Execute as regras ativadas de imediato manualmente ou no e-mail de entrada enquanto o espaço de trabalho do assistente está aberto. Resultados são propostas; os triggers nunca aplicam ações automaticamente.

assist-setting-archiveInstructions = Arquivo de instruções

assist-setting-archiveInstructions-help = Explica como você organiza o e-mail. A estratégia de contexto AI combina estas instruções com as regras de envio e as previsões de mensagens relacionadas. Folhas padrão nunca são destinos concluídos.

assist-setting-archiveRules = Regras de envio e domínio

assist-setting-archiveRules-help = Adicione instruções para todos os envio, um envio exato ou um domínio exato. regras de ajustamento permitidas aplicam-se em ordem de lista, após as instruções gerais.

assist-setting-triggers = Regras de automação

assist-setting-triggers-help = Cada trigger começa com deficiência. regras de e-mail de entrada só funcionam enquanto este espaço de trabalho é aberto, no máximo uma vez por cooldown. Se várias coincidem com uma chegada, a primeira regra disponível funciona. regras de entrada se pausa enquanto uma resposta está em andamento. ações sempre precisam de revisão.

assist-archive-rule = Regra de arquivo

assist-rule-enabled = Ativada

assist-rule-match = Jogo

assist-match-all = Todos os Enviados

assist-match-sender = Endereço de Envio Exato

assist-match-domain = Dómen de Envio Exato

assist-rule-pattern = Endereço de Envio ou Domínio

assist-rule-prompt = Instruções

assist-remove-rule = Remover a regra

assist-add-archive-rule = Adicionar a regra de arquivo

assist-rule-default-prompt = Preferir o folheto usado para mensagens relacionadas.

assist-trigger-name = Nome da regra

assist-trigger-event = Correndo quando

assist-trigger-manual = Correndo Manual

assist-trigger-incoming = Novo e-mail chega

assist-trigger-cooldown = Espere entre as corridas (minutos)

assist-add-trigger = Adicionar o trigger rápido

assist-trigger-default-name = Nova regra de automação

assist-trigger-default-prompt = Receba essas mensagens e sugere quaisquer passos úteis para a próxima.

assist-save-rules = Salva as regras

assist-invalid-rules = Verifique campos de regra, IDs únicos e limites antes de economizar.

assist-action-unavailable = Esta ação não está disponível, está desativada por políticas ou tem parâmetros inadequados.

assist-action-completed = Pedidos processados pela sua caixa de correio. Verifique a lista de mensagens para alterações. Ações de arquivo concluídas têm um controle Undo.

assist-search-opened = Os resultados da pesquisa estão prontos na caixa de correio. selecione mensagens no picker de contexto antes de compartilhá-las com o assistente.

assist-index-completed = O índice de recuperação está concluído: { $indexed } Mensagens indexadas, { $failed } falhou .

assist-run-trigger = Correndo { $name }

assist-dismiss-result = Resultado de dismissão

assist-review-action-title = Ação de Assistente de Revisão

assist-review-action-help = Verifique a ferramenta e os parâmetros exatos abaixo.Confirmação realiza esta ação usando as permissões da caixa de correio.O conteúdo de e-mail pode influenciar sugestões; Verifique o destino e as mensagens afetadas.

assist-confirm-action = Confirmando a ação

assist-action-failed = A ação não poderia ser concluída. Pode não estar disponível, bloqueado ou pertencer a uma caixa de correio que mudou. Verifique a caixa de correio antes de se retirar.

assist-include-context = Apresentação de um contexto ({ $count })

assist-clear-chat = Conversação clara

assist-stop = Parar a resposta

assist-context-picker = Apresentação de mensagens ({ $count } seleção)

assist-context-picker-help = Escolha temas e previsões da lista atual de correio ou resultados de pesquisa. Só os itens selecionados são compartilhados. Corpos e adesões são excluídos.

assist-tools-title = Ferramentas e permissões disponíveis

assist-tool-enabled = Permitido com revisão

assist-tool-disabled = Disabilidades em instalações

assist-setting-enabled = Possui assistente

assist-setting-enabled-help = Desligue ou desligue o Assistente para a caixa de correio. Você pode desligá-lo de volta na Aparição.

assist-enable-section = A assistente

assist-enable-help = Volte o Assistente para usá-lo e veja as suas configurações.

assist-index-status = Indice de busca: { $documents } Documentos / { $messages } Mensagens indexáveis. { $busy }

assist-index-busy = Uma reconstrução está em andamento.

assist-index-idle = Não há reconstrução em curso.

assist-tool-drafts-create = Crie um projeto para revisão

assist-tool-mail-search = Pesquisa Mensagens

assist-tool-mail-read = Abra uma mensagem

assist-tool-folders-list = Lista os meus folhetos

assist-tool-mail-archive = Arquivo Mensagens

assist-tool-mail-smartArchive = Arquivos inteligentes

assist-tool-settings-list = Mostrar preferências suportadas

assist-tool-settings-set = Mude uma preferência

assist-tool-index-status = Veja o meu índice de pesquisa

assist-tool-index-rebuild = Faça o meu índice de busca

assist-tool-triggers-list = Mostrar os meus triggers rápidos

assist-tool-triggers-run = Funciona com um trigger rápido

assist-review-messages = Mensagens afetadas: { $count }

assist-review-current-value = Valor atual: { $value }

assist-review-new-value = Novo valor: { $value }

assist-review-draft-help = Isso abre um projeto no compositor. Revise os destinatários e conteúdo antes de enviar.

assist-review-parameters = Parâmetros de ação exatos

assist-share-result = Continue com estes resultados

assist-share-result-help = Continue a compartilhar esses resultados com o seu provedor configurado. resultados de pesquisa e mensagem incluem tópicos limitados, enviadores e previsões. Não há mais ação sem revisão.

assist-trigger-wait = Este trigger está esperando seu intervalo mínimo ou para a resposta atual para terminar.

assist-turn-context = Elementos de contexto selecionados para esta turnê: { $count }

assist-turn-disclosure = O que foi compartilhado para esta resposta

assist-turn-withheld = Apenas a porta da porta

assist-tab-general = Chat e privacidade

assist-tab-permissions = O que pode fazer

assist-tab-archive = Arquivo

assist-tab-admin-policy = Políticas de implantação

assist-tab-profiles = Provedores, atribuições e limites

assist-limits-title = Solicitar e token orçamentos

assist-limits-help = Zero significa ilimitado. cinco horas janelas usam buckets UTC fixos; semanas reset segunda-feira às 00:00 UTC. ambos os perfis e limites do usuário aplicam. tokens incluem entrada e saída. pedidos reservam entrada estimada plus a permissão de resposta planejada; falta do provedor uso ou fluxos abandonados mantêm essa reserva. Clientes de assinatura oficial não cumpram a captura de resposta: certos excedentes são carregados posteriormente e podem exceder um orçamento. Estes orçamentos são separados de provedor permissões de assinatura.

assist-limits-invalid = Verifique os limites de pedido e token inteiros e o limite de output positivo.

assist-limit-requestsPerMinute = Pedidos por minuto

assist-limit-requestsPer5h = Pedidos por 5 horas

assist-limit-requestsPerWeek = Pedidos por semana

assist-limit-tokensPer5h = Toca de chat por 5 horas

assist-limit-tokensPerWeek = Toca de chat por semana

assist-limit-maxOutputTokens = Tópico de desempenho máximo por resposta

assist-usage-title = Profilo e uso

assist-usage-refresh = Refrigerar uso

assist-usage-unavailable = O uso não pode ser carregado para esta caixa de correio.

assist-usage-profile = Profilo atribuído: { $profile }

assist-usage-deployment = Predefinição da instalação

assist-usage-unlimited = Ilimitada

assist-usage-assist-requests-minute = Pedimos neste minuto: { $used } / { $limit }Resetando { $reset }.

assist-usage-assist-requests-fivehour = Exige esta janela de cinco horas: { $used } / { $limit }Resetando { $reset }.

assist-usage-assist-requests-week = Pedidos desta semana: { $used } / { $limit }Resetando { $reset }.

assist-usage-assist-tokens-fivehour = Tokens usados ou reservados nesta janela de cinco horas: { $used } / { $limit }Resetando { $reset }.

assist-usage-assist-tokens-week = Os tokens usados ou reservados nesta semana: { $used } / { $limit }Resetando { $reset }.

assist-streaming-toggle = A corrente responde quando chega

assist-chat-new-title = Novo chat

assist-chat-new = Novo chat

assist-chat-float = Navegando ou reatacando o chat

assist-chat-tabs = Conversações de Assistente

assist-chat-rename = Mudar o nome de { $name }

assist-chat-rename-short = Mudar o nome

assist-chat-close = perto { $name }

assist-chat-title = Título da conversa

assist-chat-save-title = Salve o título

assist-chat-history = História do chat privado

assist-chat-reopen = Reabrir

assist-chat-delete-history = Eliminar a conversa salvida

assist-chat-history-help = A história é criptografada neste dispositivo e deslocada para esta caixa de correio. Conversação expira depois { $days } dias de inatividade. Encerrar uma tab mantém a conversa salvida.

assist-chat-loading-history = A história do chat privado...

assist-chat-tab-limit = Feche uma caixa de conversa antes de abrir outra. seu limite é { $count } Os TABS.

assist-history-unavailable = História privada não pode ser salvo ou aberto. esta conversa permanece em memória; nenhuma cópia de texto de reclamação é armazenada.

assist-agent-settings-title = Tarefas e aprovações

assist-agent-admin-allows-bypass = Seu administrador permite que você desista de confirmação para as ações que você permitiu.

assist-agent-admin-forbids-bypass = Seu administrador requer confirmações de ação. você não pode superar esta restrição.

assist-agent-admin-allows-destructive = Seu administrador permite que você ativar ferramentas de assistente destrutivas.

assist-agent-admin-forbids-destructive = Eliminar e ferramentas de assistente de folha vazia são desativadas pelo seu administrador.

assist-agent-active = Modo de Agente: { $steps } de { $max } Os resultados de ferramentas permitidas podem ser compartilhados com o seu provedor configurado.

assist-agent-review-mode = Modo de bate-papo: sugestões esperam para a sua revisão. Ative o modo de agente em Configurações para fluxos de trabalho limitados e multi-step.

assist-agent-next-step = Continue o fluxo de trabalho do agente com resultados de ferramentas

assist-agent-limit = O agente chegou ao seu limite de ação-chave configurado. iniciar uma nova solicitação para continuar.

assist-agent-stop = Stop Agent Workflow, a agência de trabalho

assist-agent-stopped = A ação já em andamento pode terminar; nenhuma ação mais começa.

assist-selection-changed = Mensagens selecionadas: { $count }

assist-empty-review-opened = A confirmação de folha da caixa de correio está aberta. Nada é emptiado até que você confirme seu número atual e resultado.

assist-empty-completed = A operação nativa de folha-escapa terminou. Verifique a caixa de correio para o resultado final.

assist-unsubscribe-one-click = A solicitação de desabonamento de um clique da lista foi bem sucedida.

assist-unsubscribe-draft = Um projeto de desabonamento está aberto no compositor. Revise-o e envie-o usando os controles de Outbox normais.

assist-unsubscribe-reader = Esta lista requer confirmação no seu site.O leitor de mensagens está aberto; use seus controles de desabonamento para revisar o link.

assist-review-destructive = Isso pode mover mensagens para Trash ou, quando apagar certas pastas, excluí-las permanentemente. Verifique cuidadosamente as mensagens afetadas e confirmação nativa.

assist-review-unsubscribe = O destino de desabonamento é lido a partir dos dados da caixa de correio autenticada da mensagem. pedidos de um clique usam o proxy da aplicação. um desabonamento baseado em correio abre um projeto para você enviar.

assist-tool-mail-related = Encontre mensagens relacionadas a este remetente

assist-tool-mail-move = Mover mensagens para um folder

assist-tool-mail-markRead = Marcando mensagens leitura ou não leitura

assist-tool-mail-delete = Remover mensagens para trash

assist-tool-mail-unsubscribe = Desabonamento usando esta mensagem

assist-tool-selection-set = Escolha mensagens específicas

assist-tool-selection-all = Selecione todas as mensagens na visualização atual

assist-tool-selection-clear = Selecção de mensagens claras

assist-tool-folders-empty = Emprego de um folheto com confirmação nativa

assist-tool-outbox-list = Veja o meu outbox

assist-setting-streaming = Mostrar respostas quando eles chegam

assist-setting-streaming-help = Desligue isso para exibir cada resposta quando concluída.

assist-setting-chatHistory = Manter história de chat privado

assist-setting-chatHistory-help = Salve conversas concluídas no cripto de dispositivo privado. Desligar isso desligar a história salvida para esta caixa de correio. Não há nenhum recorte de armazenamento de texto.

assist-setting-chatHistoryDays = Manter a história do chat para (días)

assist-setting-chatHistoryDays-help = Manter a história de conversa criptografada por 1 a 3.650 dias de inatividade.

assist-setting-maxChatTabs = Chats abertos de uma vez

assist-setting-maxChatTabs-help = Permitir 1 a 20 tabas de conversa independentes.Closando uma tabela, a resposta pendente é detida e retém a história salvida quando ativada.

assist-setting-allowDictation = Dictado mensagens de chat

assist-setting-allowDictation-help = Transcrição do servidor ainda requer a capacidade de ditadura da porta atribuída; o reconhecimento da fala do navegador segue a permissão do microfone do navegador.

assist-setting-allowFloating = Abre as chats em uma janela separada

assist-setting-allowFloating-help = Use a janela de espaço de trabalho desligado existente da aplicação, com o mesmo tema, limite de conta e estado de conversa.

assist-setting-agentMode = Trabalhar através de várias etapas

assist-setting-agentMode-help = Continue um fluxo de trabalho limitado usando resultados de ferramentas permitidas. Os resultados podem ser compartilhados automaticamente com o seu provedor configurado. As ações ainda exigem confirmação a menos que tanto o administrador quanto as políticas do usuário explicitamente permita que o seu provedor seja excluído.

assist-setting-skipConfirmations = Peça menos vezes para aprovação

assist-setting-skipConfirmations-help = Requer permissão do administrador e modo de agente. Isso só exige a revisão do assistente. direitos da caixa de correio, restrições do administrador, controlos de envio, confirmação de vazio de folha e revisão de não assinatura ainda se aplicam.

assist-setting-allowDelete = Mover mensagens para Trash e pastas vazias

assist-setting-allowDelete-help = Requer permissão do administrador para ferramentas de assistente destrutivas.Message deletion usa Trash e normal Undo; apagar um folder mantém sua conta nativa e confirmação de deletion permanente.

assist-setting-allowOrganize = Move, marque e selecione mensagens

assist-setting-allowOrganize-help = Permite movimentos revisados, marcando leitura ou não leitura, selecionando mensagens específicas, selecionandos a visualização atual e selecionando o clearing. As argumentações de instrumentos em massa estão vinculadas a 50 Identificação expresa.

assist-setting-allowUnsubscribe = Ajuda a desabonar das listas de correio

assist-setting-allowUnsubscribe-help = Derive desabonse destinos de um mensagem de listas de cabeças. um clique passa através do aplicativo proxy; métodos baseados em correio abrir um projeto, e métodos do site usar o leitor link review.

assist-setting-allowDraft = Escrever e-mails de projetos

assist-setting-allowDraft-help = O texto proposto por assistente aberta no compositor normal.O assistente nunca apresenta um projeto para enviar.

assist-setting-allowOutbox = Verifique mensagens que

assist-setting-allowOutbox-help = Leia o status e os sujeitos de apresentação limitados. esta ferramenta não pode liberar, retirar, cancelar ou enviar mensagens queixadas.

assist-setting-allowReadBody = Leia texto com aprovação

assist-setting-allowReadBody-help = Quando você revisar uma ação de mensagem de leitura, inclui até 12.000 caracteres de texto plano do servidor em seu resultado. partilha de contexto selecionado e telhados de dados de gateway ainda aplicam. conteúdo decripto cliente-somente não é capturado.

assist-setting-agentMaxSteps = Ações por solicitação

assist-setting-agentMaxSteps-help = Parar após 1 a 20 passos de ação de ferramentas por pedido. Uma nova solicitação explícita começa um novo limite.

assist-subscription-title = Subscrição ligação

assist-subscription-help = Conecte sua própria assinatura através do cliente oficial atribuído. os limites do plano do provedor são separados dos orçamentos de aplicação da Mailwoman.

assist-subscription-codex = Assinatura do ChatGPT / Codex

assist-subscription-claude = Apresentação de Claude Code

assist-subscription-own-account = Sua conta autenticada

assist-subscription-connected = conectado como { $account }.

assist-subscription-disconnected = Não há assinatura autenticada ligada.

assist-subscription-client-unavailable = O cliente oficial não está disponível ou não autenticado. verificar seu perfil atribuído e aprovado executável com o seu administrador.

assist-subscription-failed = A conexão de assinatura não poderia ser atualizada. Verifique o perfil e o cliente atribuídos, depois refresque.

assist-subscription-device-help = Abra a página oficial de inscrição e entre o código do dispositivo.A aplicação verifica a conclusão até que o código expira.

assist-subscription-open-login = Inscrições oficiais abertas

assist-subscription-expires = Código de dispositivo expira { $date }.

assist-subscription-window = { $percent }% utilizados no { $minutes }-Fonte de fornecedor de minutos. resets { $reset }.

assist-subscription-claude-token-help = Execute o token de configuração de claude em seu próprio terminal autenticado, em seguida, coloque o token de configuração resultante. É criptografado no servidor, nunca retornado, e removido desta entrada após a apresentação.

assist-subscription-setup-token = Claude, o token

assist-subscription-connect = CONNECTE A SUBSCRIPÇÃO

assist-subscription-refresh = Refrigeração de conexão

assist-subscription-disconnect = Desconectar a assinatura

assist-subscription-disconnect-title = Desligue esta assinatura?

assist-subscription-disconnect-help = Limpe apenas as credenciais isoladas deste usuário e do perfil e o login pendente.O usuário pode se conectar novamente mais tarde.

assist-stats-title = Atividade e desempenho

assist-stats-help = Conteúdo-free pedidos totais e tendências. conteúdo de mensagens, promptes e respostas nunca são incluídos nestas estatísticas.

assist-stats-loading = Avaliação de estatísticas...

assist-stats-unavailable = As estatísticas de AI não estão disponíveis. tente refrescar.

assist-stats-window = Última { $days } Os dias · solicitações ativas refletem apenas este processo do servidor.

assist-stats-accounting = Total de tokens usa reservas estimadas ou usadas. pedidos estimados identificam o último. percentil de atraso são os limites de cima do bucket histograma.

assist-stats-empty = Não há solicitações neste período.

assist-stats-profiles = Profissões mais ativas

assist-stats-users = Os usuários mais ativos

assist-stats-tokens = Total de tokens

assist-stats-requests = Pedidos

assist-stats-completed = Concluída

assist-stats-errors = Erros

assist-stats-cancelled = Cancelada

assist-stats-blocked = Bloqueados

assist-stats-active = Ativa neste processo

assist-stats-inputTokens = Introdução Tokens

assist-stats-outputTokens = TOCENS DE EXIT

assist-stats-estimatedRequests = Precauções de utilização estimadas

assist-stats-latencyMeanMs = A LATENÇÃO

assist-stats-latencyP50Ms = P50 latência (limite superior)

assist-stats-latencyP95Ms = P95 latência (limite superior)

assist-review-unsubscribe-target = Revisão do método de desabonamento: { $method }Se essa meta for alterada, a ação é rejeitada.

assist-stats-latency-tail = Mais de 10 minutos

assist-stats-profile = Perfil

assist-stats-user = Utilizador

assist-goal-title = Objetivos e tarefas

assist-goal-help = Execute cadeias de ação limitadas com suas permissões existentes. objetivos descansados ou restaurados requerem Resumo. parar impede passos posteriores; uma mudança na caixa de correio de voo pode terminar.

assist-goal-objective = Objetivo

assist-goal-start = Início Objetivo

assist-goal-pause = Pausar

assist-goal-resume = Retomar

assist-goal-cancel = Cancelar o objetivo

assist-goal-progress = { $turns } Modelo de conversão; { $steps } tentativas de ação; { $retries } Retiro

assist-goal-tasks = Cadeia de tarefas

assist-goal-activity = Resumo da atividade

assist-goal-activity-help = Acções e resultados registados hospedado. raciocínio modelo privado nunca é mostrado ou armazenado aqui.

assist-goal-saved = Objetivos salvos

assist-goal-storage-error = O armazenamento de metas criptografado não está disponível. o progresso só está disponível enquanto este espaço de trabalho permanece aberto.

assist-goal-source-error = Uma caixa de correio verificada e autoridade de armazenamento são necessários para salvar esse objetivo.

assist-goal-retrying = Retirar a solicitação de modelo interrompida

assist-task-dependencies = Depois de: { $tasks }

assist-config-title = Predefinições

assist-tool-todo-list = Lista de tarefas de objetivo

assist-tool-todo-plan = Planejar uma cadeia de tarefas

assist-tool-todo-update = Atualização de uma tarefa

assist-tool-goal-status = Leia o progresso do objetivo

assist-setting-configurations = Cadeia um preset

assist-setting-configurations-help = Escolha como o Assistente responde e quais ações permitidas ele pode usar.

assist-setting-activeConfiguration = Preset em uso

assist-setting-activeConfiguration-help = Escolha um pré-sete incorporado ou um que você tenha personalizado.

assist-goal-status-running = Em execução

assist-goal-status-waiting-permission = A aguardar aprovação

assist-goal-status-paused = Em pausa

assist-goal-status-blocked = Bloqueado; revisão ou reenvio exigido

assist-goal-status-completed = Concluída

assist-goal-status-cancelled = Cancelada

assist-goal-status-limited = Limite alcançado

assist-task-status-pending = Pendente

assist-task-status-running = Em curso

assist-task-status-completed = Concluída

assist-task-status-blocked = Bloqueados

assist-goal-event-started = O objetivo começou ou reiniciado

assist-goal-event-turn = O modelo turn começou

assist-goal-event-review = Ação à espera da aprovação

assist-goal-event-tool = Ação tentada

assist-goal-event-retry = Modelo de solicitação retração

assist-goal-event-paused = Objetivo Pausa

assist-goal-event-blocked = Objetivo bloqueado ou diminuído

assist-goal-event-completed = Objetivo concluído

assist-goal-event-cancelled = Objetivo cancelado

assist-goal-event-limited = Limite definido alcançado

assist-setting-agentGoals = Trabalhar para um objetivo

assist-setting-agentGoals-help = Continue ativos até que um objetivo seja concluído, bloqueado, interrompido ou um limite configurado seja alcançado.

assist-setting-agentPersistence = Salve metas para reiniciar mais tarde

assist-setting-agentPersistence-help = Mantenha o objetivo e o estado de tarefa limitados em armazenamento de navegador criptografado. Objetivos restaurados sempre exigem um resumo explícito.

assist-setting-activitySummaries = Mostrar progressos e ações concluídas

assist-setting-activitySummaries-help = Mostrar ações e resultados registados por host, sem raciocínio de modelo privado.

assist-setting-allowTaskTools = Plano e trajeto de tarefas

assist-setting-allowTaskTools-help = Permitir planos de tarefas revisados, cadeias de dependência, atualizações de tarefas e consultas de progresso.

assist-setting-agentGoalMaxTurns = A demanda por objetivo

assist-setting-agentGoalMaxTurns-help = permita 1 Para 100 Pedidos de modelo por objetivo, incluindo pedidos falhados. Default em: 20.

assist-setting-agentGoalMaxRetries = Retorno por objetivo

assist-setting-agentGoalMaxRetries-help = Permitir 0 a 3 retrases de pedidos de modelo falhados. mutações da caixa de correio nunca são automaticamente retrasadas.

assist-setting-agentGoalRetentionDays = Manter metas salvas para (días)

assist-setting-agentGoalRetentionDays-help = Manter metas criptografadas para 1 Para 3650 dias de dia. Default em: 30.

assist-config-help = Um pré-set define o estilo de resposta e as ações que o Assistente pode usar dentro de suas permissões.

assist-config-active = Preset em uso

assist-config-edit = Preset para editar

assist-config-copy = Copiar e personalizar

assist-config-copy-name = { $name } Copia

assist-config-delete = Remover o predecessor

assist-config-preset-help = Os preços construídos são apenas leitura. copiar um para personalizar.

assist-config-name = Nome prévio

assist-config-mode = Como funciona

assist-config-mode-chat = Chate e revisar cada ação

assist-config-mode-agent = Trabalhar através de várias etapas

assist-config-personality = Responder ao estilo

assist-config-personality-balanced = Equilibrada

assist-config-personality-concise = Conciso

assist-config-personality-friendly = Amigável

assist-config-personality-analytical = Analítica

assist-config-personality-custom = Instruções personalizadas

assist-config-instructions = Instruções para este pré-sete

assist-config-profile = Referência do Provedor Profilo

assist-config-profile-help = Esta referência não altera o seu provedor atribuído pelo administrador ou seus limites de acesso.

assist-config-profile-unresolved = O perfil de referência não foi verificado aqui.

assist-config-confirmation = Ação confirmação

assist-config-confirm-policy = Use aprovações de default

assist-config-confirm-always = Sempre pedir confirmação

assist-config-tools = Ações permitidas

assist-config-tools-mail = Mensagens e projetos

assist-config-tools-folders = Folhas e seleção

assist-config-tools-preferences = Settings e manutenção de pesquisa

assist-config-tools-tasks = Tarefas e automação

assist-config-tool-confirmation = Peça aprovação

assist-config-tool-confirmation-label = Aprovação para { $tool }

assist-config-preset-chat = Chat

assist-config-preset-triage = Triagem

assist-config-preset-drafting = Planejamento

assist-config-preset-research = Investigação

assist-config-preset-organizing = Organização

assist-translate-message = Traduzir mensagem com IA
assist-translate-message-share = Ao traduzir, o assunto e o texto da mensagem são partilhados com o fornecedor de IA configurado.
assist-translate-message-unavailable = O texto da mensagem está indisponível. Tente novamente quando a mensagem terminar de carregar.
assist-translate-message-withheld = A política de partilha atual impede que o fornecedor de IA receba esta mensagem.

assist-automatic-translation = Tradução por IA
assist-setting-autoTranslateMessages = Traduzir mensagens automaticamente ao abrir
assist-setting-autoTranslateMessages-help = Ative para traduzir as mensagens abertas para o idioma da aplicação. Quando a partilha é permitida, o assunto e o corpo são enviados ao fornecedor de IA configurado.
