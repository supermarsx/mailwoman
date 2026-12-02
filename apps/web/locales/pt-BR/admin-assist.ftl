# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = Assistente de IA
assist-admin-intro = O assistente de IA envia conteúdo de e-mail para o endpoint de IA configurado aqui quando um usuário usa uma de suas ferramentas: o rascunho nas ferramentas de escrita, o assunto e a prévia da mensagem aberta no chat e, na busca semântica, o texto buscado e o assunto e o corpo de alguns resultados. Enquanto a marcação automática estiver concedida, o assunto e a prévia de cada mensagem que um usuário abre são enviados a cada abertura, sem que o usuário peça. Ele não pode enviar, excluir nem aceitar e-mails. Conteúdo criptografado de ponta a ponta e anexos são retidos, a menos que você os permita abaixo.
assist-admin-load-unreadable = A configuração armazenada do assistente de IA não pode ser lida: a chave de API dela não abre com a chave deste servidor (MW_SERVER_KEY). Ela foi salva com outra chave ou foi alterada. O assistente de IA está desativado. Preencha o formulário, incluindo a chave de API, e salve para substituí-la.
assist-admin-load-error = Não foi possível carregar a configuração do assistente de IA. O salvamento está desativado para que a configuração armazenada não seja sobrescrita.
assist-admin-status-running = O assistente de IA está em execução. As solicitações vão para { $host }.
assist-admin-status-running-pending = O assistente de IA está em execução com a configuração com que o servidor iniciou. As alterações salvas entram em vigor quando o servidor reiniciar.
assist-admin-status-off = O assistente de IA está desativado. Todas as solicitações ao assistente de IA são recusadas.
assist-admin-status-pending = O assistente de IA não está em execução. A configuração salva entra em vigor quando o servidor reiniciar.
assist-admin-status-local-program-not-allowed = O assistente de IA não está em execução. O programa configurado { $program } não está listado em MW_ASSIST_LOCAL_PROGRAMS no servidor, então o servidor não o iniciou.
assist-admin-status-no-endpoint = O assistente de IA está ativado, mas não está em execução porque nenhum endpoint utilizável está configurado.
assist-admin-stop = Parar o assistente de IA agora
assist-admin-stop-note = A parada entra em vigor imediatamente para todos os usuários e é mantida entre reinicializações.
assist-admin-resume = Ativar o assistente de IA
assist-admin-resume-note = Se o servidor iniciou com o assistente de IA desativado, ativá-lo entra em vigor quando o servidor reiniciar.
assist-admin-kill-error = Não foi possível alterar se o assistente de IA está ativado.
assist-admin-endpoint = Endpoint
assist-admin-endpoint-note = O servidor contata este endpoint; os navegadores nunca o fazem. As alterações entram em vigor quando o servidor reiniciar.
assist-admin-kind = Tipo de endpoint
assist-admin-kind-none = Nenhum
assist-admin-kind-open-ai-compatible = Compatível com OpenAI
assist-admin-kind-anthropic = Anthropic
assist-admin-kind-local-process = Programa local
assist-admin-local-program-enable = Para que o assistente de IA execute um programa neste servidor, defina MW_ASSIST_LOCAL_PROGRAMS com o caminho absoluto do programa no ambiente onde o servidor é iniciado (separe vários caminhos com vírgulas) e reinicie o servidor.
assist-admin-local-program-note = O servidor inicia este programa a cada solicitação ao assistente de IA e passa a solicitação para ele pela entrada padrão, incluindo o texto da mensagem que o usuário selecionou. Ele lê a resposta da saída padrão do programa. Só podem ser escolhidos programas listados em MW_ASSIST_LOCAL_PROGRAMS no servidor.
assist-admin-local-program = Programa
assist-admin-local-program-unlisted = { $program } (não listado)
assist-admin-local-program-unlisted-note = Este programa não está listado em MW_ASSIST_LOCAL_PROGRAMS, então o servidor não o executa e não o aceitará quando você salvar. Escolha um programa listado ou outro tipo de endpoint.
assist-admin-local-program-required = Escolha o programa a executar.
assist-admin-local-args = Argumentos, um por linha
assist-admin-local-args-note = Cada linha é passada ao programa como um argumento. Nenhum shell é usado.
assist-admin-base-url = URL base
assist-admin-base-url-required = Informe a URL base do endpoint, começando com http:// ou https://.
assist-admin-api-key = Chave de API
assist-admin-api-key-stored = Há uma chave armazenada. O servidor não a mostra novamente.
assist-admin-api-key-replace = Substituir a chave de API
assist-admin-api-key-replace-placeholder = Deixe vazio para manter a chave armazenada
assist-admin-api-key-remove = Remover a chave armazenada
assist-admin-api-key-keep = Manter a chave armazenada
assist-admin-api-key-remove-pending = A chave armazenada será removida quando você salvar.
assist-admin-chat-model = Modelo de chat
assist-admin-embed-model = Modelo de embeddings
assist-admin-stt-model = Modelo de fala para texto
assist-admin-model = Modelo
assist-admin-anthropic-version = Versão da API
assist-admin-max-tokens = Máximo de tokens na resposta
assist-admin-default-placeholder = Padrão do servidor
assist-admin-grants = Recursos
assist-admin-grants-note = Somente os recursos marcados aqui podem ser usados.
assist-admin-cap-summarize = Resumir
assist-admin-cap-draft = Redigir e reescrever
assist-admin-cap-grammar = Gramática
assist-admin-cap-dictation = Ditado
assist-admin-cap-search-semantic = Pesquisa semântica
assist-admin-cap-auto-tag = Marcação automática
assist-admin-cap-recap = Recapitulação
assist-admin-cap-assistant = Chat com o assistente de IA
assist-admin-ceilings = Limites de dados
assist-admin-ceilings-note = Estes limites se aplicam a todas as solicitações, qualquer que seja o recurso.
assist-admin-accounts = IDs das contas cujos e-mails podem ser enviados, um por linha
assist-admin-accounts-note = Sem nenhuma conta listada, nenhum conteúdo de e-mail é enviado ao endpoint.
assist-admin-folders = IDs das pastas às quais limitar o envio, um por linha
assist-admin-folders-note = Sem nenhuma pasta listada, todas as pastas das contas listadas são permitidas.
assist-admin-allow-e2ee = Permitir o envio de conteúdo com criptografia de ponta a ponta
assist-admin-allow-attachments = Permitir o envio de anexos
assist-admin-save = Salvar configuração
assist-admin-saved = Salvo.
assist-admin-saved-pending = Salvo. A alteração entra em vigor quando o servidor reiniciar.
assist-admin-save-error = A configuração não foi salva.
assist-admin-save-not-allowed = A configuração não foi salva porque o servidor não permite este programa. Só podem ser usados programas listados em MW_ASSIST_LOCAL_PROGRAMS.

assist-admin-unavailable = este servidor não oferece as configurações do assistente de IA.
assist-admin-off = Desativado
assist-admin-kind-help = Para onde o servidor envia as solicitações do assistente de IA; Nenhum desativa o endpoint sem parar o assistente.
assist-admin-kind-help-no-local = Para onde o servidor envia as solicitações do assistente de IA. Um programa local pode ser escolhido quando MW_ASSIST_LOCAL_PROGRAMS listar um onde o servidor inicia.
assist-admin-base-url-help = O endereço da API do endpoint; obrigatório para um endpoint compatível com OpenAI, opcional para Anthropic.
assist-admin-api-key-help = Somente gravação: o servidor a armazena selada e nunca a mostra novamente; mudar o tipo ou a URL base descarta uma chave armazenada.
assist-admin-chat-model-help = O modelo usado para resumos, rascunhos e chat; vazio usa o padrão do servidor.
assist-admin-embed-model-help = O modelo usado para a busca semântica; vazio usa o padrão do servidor.
assist-admin-stt-model-help = O modelo usado para o ditado; vazio usa o padrão do servidor.
assist-admin-model-help = O modelo da Anthropic; vazio usa o padrão do servidor.
assist-admin-anthropic-version-help = O cabeçalho anthropic-version enviado com cada solicitação; vazio usa o padrão do servidor.
assist-admin-max-tokens-help = A resposta mais longa solicitada; vazio usa o padrão do servidor.
assist-admin-local-args-label = Argumentos
assist-admin-accounts-label = IDs das contas cujos e-mails podem ser enviados
assist-admin-accounts-none = Nenhuma conta: nenhum conteúdo de e-mail é enviado.
assist-admin-folders-label = IDs das pastas às quais limitar o envio
assist-admin-folders-none = Nenhuma pasta: todas as pastas das contas listadas.
assist-admin-allow-e2ee-help = Desativado retém de cada solicitação o conteúdo com criptografia de ponta a ponta.
assist-admin-allow-attachments-help = Desativado retém os anexos de cada solicitação.
assist-admin-rate-heading = Limite de taxa
assist-admin-rate-group-help = Solicitações por minuto que cada conta pode enviar ao endpoint do assistente de IA; uma busca semântica pode contar como até 33 solicitações. O servidor lê este valor ao iniciar; MW_ASSIST_RATE_LIMIT_PER_MIN, quando definida, prevalece.
assist-admin-rate-unavailable = Este servidor ainda não oferece o limite de taxa no console; ele é definido com MW_ASSIST_RATE_LIMIT_PER_MIN onde o servidor inicia.
assist-admin-rate-limit = Solicitações por minuto
assist-admin-rate-limit-help = 0 significa sem limite. No máximo 10000.
assist-admin-rate-none = 0 (sem limite)
assist-admin-stop-title = Parar o assistente de IA para todos?
assist-admin-stop-body = Todas as solicitações ao assistente de IA serão recusadas a partir de agora, para todos os usuários, até que ele seja ativado novamente. A configuração é mantida.
assist-admin-stopped-done = O assistente de IA está parado.
assist-admin-resumed-done = O assistente de IA está ativado.
assist-profiles-title = Perfis de provedor
assist-profiles-intro = Um perfil é um endpoint de provedor de IA com modelo, chave de API e opções de solicitação. Atribua um perfil a toda a implantação, a um domínio ou a um usuário. Sem perfil atribuído, o endpoint acima é usado. Toda solicitação de perfil passa pelas verificações de endereços de saída: um perfil não pode alcançar um endereço privado ou local, a menos que esse endereço seja concedido abaixo.
assist-profiles-loading = Carregando perfis…
assist-profiles-empty = Nenhum perfil ainda.
assist-profiles-col-name = Nome
assist-profiles-col-provider = Provedor
assist-profiles-col-endpoint = Endpoint
assist-profiles-col-model = Modelo
assist-profiles-col-key = Chave de API
assist-profiles-col-egress = Acesso a endereços
assist-profiles-col-actions = Ações
assist-profiles-key-stored = Armazenada
assist-profiles-key-none = Nenhuma
assist-profiles-egress-granted = Endereço local concedido
assist-profiles-egress-public = Somente endereços públicos
assist-profiles-test = Testar perfil
assist-profiles-test-running = Testando…
assist-profiles-test-ok-in = Respondeu em { $duration }.
assist-profiles-test-failed-after = Falhou após { $duration }: { $reason } { $detail }
assist-profiles-edit = Editar
assist-profiles-delete = Excluir
assist-profiles-delete-confirm = Excluir { $name }? Os usuários atribuídos a ele perdem o assistente de IA até que outro perfil seja atribuído.
assist-profiles-cancel = Cancelar
assist-profiles-add = Adicionar perfil
assist-profiles-new-title = Novo perfil
assist-profiles-edit-title = Editar { $name }
assist-profiles-preset = Predefinição
assist-profiles-verified-mock = Testado contra uma simulação local deste formato de solicitação, não contra o serviço real do provedor.
assist-profiles-unverified = Não testado. Confira o endpoint e o nome do modelo com o provedor e use Testar perfil.
assist-profiles-name = Nome
assist-profiles-endpoint = URL do endpoint
assist-profiles-needs-grant = Este endpoint está nesta máquina ou na rede local. As solicitações para { $destination } são recusadas até que ele seja concedido em Endpoints locais.
assist-profiles-model = Modelo
assist-profiles-api-key = Chave de API
assist-profiles-key-stored-help = Há uma chave armazenada. Deixe o campo vazio para mantê-la ou digite uma nova chave para substituí-la. A chave armazenada nunca é exibida.
assist-profiles-remove-key = Remover a chave armazenada
assist-profiles-options = Opções de solicitação
assist-profiles-options-help = Deixe um campo vazio para usar o padrão do provedor. O limite de tempo cobre a solicitação inteira, da conexão à última palavra da resposta; o padrão é 60000 ms.
assist-profiles-max-tokens = Máximo de tokens da resposta
assist-profiles-temperature = Temperatura (0 a 2)
assist-profiles-timeout = Limite de tempo (ms)
assist-profiles-save = Salvar perfil
assist-profiles-assign-title = Quem usa qual perfil
assist-profiles-assign-help = Um valor para um usuário prevalece sobre o valor do domínio dele, que prevalece sobre o padrão da implantação, a menos que um valor mais amplo esteja bloqueado. Um usuário atribuído a um perfil que não existe mais fica sem assistente de IA; as solicitações dele não são enviadas a nenhum outro lugar.
assist-profiles-assign-unavailable = Este servidor ainda não oferece a atribuição de perfis.
assist-profiles-default = Padrão da implantação
assist-profiles-default-none = Nenhum (usar o endpoint acima)
assist-profiles-default-lock = Bloqueado: domínios e usuários não podem usar outro perfil
assist-profiles-default-save = Salvar padrão
assist-profiles-default-saved = O padrão da implantação foi salvo.
assist-profiles-assign-ids = IDs de perfil para as tabelas abaixo: { $ids }
assist-profiles-assign-label = Perfil do provedor de IA
assist-profiles-by-domain = Por domínio
assist-profiles-by-user = Por usuário
assist-profiles-grants-title = Endpoints locais
assist-profiles-grants-help = Um perfil só pode alcançar um endereço de loopback ou da rede local (Ollama, LM Studio, vLLM) quando o host e a porta exatos estão listados aqui. Endereços link-local e de metadados de nuvem nunca podem ser concedidos. Adicionar ou remover um pede que você confirme que é você.
assist-profiles-grants-empty = Nenhum endpoint local concedido.
assist-profiles-grant-destination = Host e porta
assist-profiles-grant-note = Observação
assist-profiles-grant-add = Conceder
assist-profiles-grant-remove = Remover { $destination }
assist-profiles-error-egress-refused = o endereço não é permitido (conceda-o em Endpoints locais se for seu)
assist-profiles-error-timeout = o limite de tempo passou
assist-profiles-error-connect = não foi possível estabelecer conexão
assist-profiles-error-unauthorized = o provedor recusou a chave de API
assist-profiles-error-not-found = o endpoint ou o modelo não foi encontrado
assist-profiles-error-rate-limited = o limite de taxa do provedor foi atingido
assist-profiles-error-rejected = o provedor recusou a solicitação
assist-profiles-error-upstream = o provedor informou um erro
assist-profiles-error-bad-response = a resposta não estava no formato esperado
assist-profiles-error-declined = o provedor se recusou a responder
assist-profiles-error-unsupported = este perfil não pode fazer isso

assist-profiles-tab-profiles = Perfis de provedor

assist-profiles-tab-assignments = Usuaria e Domínio

assist-profiles-tab-limits = Política de usuário e limites

assist-profiles-tab-egress = Endpoints locais

assist-user-profiles-title = Asociar usuários com perfis de provedor

assist-user-profiles-help = Escolha um usuário e um perfil de provedor nomeado. A implementação e os bloqueio de domínio ainda se aplicam. Remova uma tarefa para herdar a implementação ou a escolha de domínio.

assist-user-limits-title = Pedido por usuário e limites de token

assist-user-limits-help = Defina políticas de uso individuais para um usuário.Tanto esses limites quanto os limites do perfil do provedor compartilhado se aplicam.O desempenho e os bloqueio de domínio permanecem autorizados.

assist-user-directory-unavailable = O directorio de usuário não está disponível com as suas permissões atuais.Entre o ID da conta exato se você estiver autorizado a gerenciar as suas configurações.

assist-policy-user = Conta do usuário

assist-policy-profile = Provedor Profilo

assist-policy-locked = Um despliegue ou bloqueio de domínio controla a política deste usuário. Mude essa política antes de salvar um usuário sobre a linha.

assist-profile-missing = O perfil não está disponível ({ $id })

assist-profile-selection-invalid = Escolha um perfil disponível ou o ponto final de implementação.

assist-user-policy-saved = salvou a política para { $user }.

assist-user-policy-removed = Remover o supermercado para { $user }.

assist-user-policy-save = Proteja a política de usuário

assist-user-policy-remove = Remover o supermercado

assist-user-policy-remove-title = Remova o supermercado para { $user }?

assist-user-policy-remove-help = O usuário herdará a política de implementação ou domínio. seus dados de caixa de correio são inalterados.

assist-user-policy-empty = Não são armazenados sobrecargas individuais de usuário.

assist-user-limits-summary = Solicitação individual e política de token

assist-profile-include-usage = Requer uso do token streaming

assist-profile-include-usage-help = Ative apenas quando este provedor suporta o OpenAI stream_options.include_usage. os números relatados pelo provedor substituem reservas estimadas após uma resposta completa.

assist-profile-discover-models = Descubra os modelos

assist-profile-discover-models-help = Leia IDs de modelo usando o ponto final do perfil salvo e a chave armazenada. Salve as alterações do ponto final primeiro. Você sempre pode inserir um modelo manualmente.

assist-profile-capabilities = Capacidades de Preset: { $capabilities }

assist-profile-documentation = Documentação do provedor

assist-profile-transcription-model = Modelo de Dictadura (Opcional)

assist-profile-transcription-help = Configura-se apenas se o provedor suporta áudio/transcrições compatíveis com OpenAI. A API de Mensagens Antropicas não fornece ditadura.

assist-profile-api-version = Versão do Azure API (opcional)

assist-profile-anthropic-version = Versão Antropica API (opcional)

assist-profile-auth-mode = Authenticação e Faturamento

assist-profile-auth-api = API Key / Endpoint Local

assist-profile-subscription-help = Utilize um cliente oficial não modificado aprovado pelo administrador. Cada perfil está ligado a uma conta com credenciais isoladas; que o usuário conecta sua própria assinatura em configurações de IA. Não se utiliza qualquer falha de faturamento API.

assist-profile-subscription-program = Cliente aprovado executável (caminho absoluto)

assist-profile-subscription-home = Direção de base de credenciais privadas (caminho absoluto)

assist-profile-subscription-owner = ID de conta do proprietário

assist-profiles-tab-statistics = Estatísticas
