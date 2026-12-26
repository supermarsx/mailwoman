# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Administração > Retenção: áreas, limites de retenção, estado da limpeza e rotação de registos.
# São controlos configuráveis; se uma configuração cumpre determinada lei cabe ao operador avaliar.

admin-retention-title = Retenção e rotação de registos
admin-retention-intro = Durante quanto tempo cada área guarda dados pessoais e comportamentais, e como rodam os ficheiros de registo do servidor. Uma limpeza diária elimina os registos mais antigos do que os limites abaixo. São controlos configuráveis; por si só não tornam uma instalação conforme com nenhuma lei.
admin-retention-docs = Cada área, o que guarda e o que a limpa está listado em docs/admin/retention.md.
admin-retention-loading = A carregar retenção…
admin-retention-unavailable = A retenção não está disponível neste servidor.
admin-retention-stats = Limpeza
admin-retention-tile-last = Última limpeza
admin-retention-tile-next = Próxima limpeza
admin-retention-tile-removed = Registos removidos na última limpeza
admin-retention-tile-state = Estado
admin-retention-state-on = Ativa
admin-retention-state-off = Desativada
admin-retention-state-running = Em curso
admin-retention-never = Nunca
admin-retention-none = Não agendada
admin-retention-run-heading = Executar a limpeza
admin-retention-dry-run = Pré-visualizar (simulação)
admin-retention-dry-running = A contar…
admin-retention-dry-result = Registos que seriam removidos ou reduzidos: { $total }
admin-retention-dry-none = Nada é mais antigo do que o respetivo limite.
admin-retention-run-confirm = Executar agora
admin-retention-run-started = A limpeza começou. As contagens atualizam quando terminar.
admin-retention-run-refresh = Atualizar
admin-retention-held = { $count } conta(s) estão sob retenção legal e são ignoradas.
admin-retention-stores = Áreas
admin-retention-col-store = Área
admin-retention-col-data = Guarda
admin-retention-col-limit = Retenção
admin-retention-col-rows = Registos
admin-retention-col-size = Tamanho
admin-retention-col-last = Última limpeza
admin-retention-col-purged = Removidos no total
admin-retention-col-owner = Removido por
admin-retention-owner-sweeper = Limpeza de retenção
admin-retention-owner-existing = Tarefa própria
admin-retention-limit-days = { $days } dias
admin-retention-limit-grace = { $days } dias após expirar
admin-retention-limit-ip = Reduzido após { $days } dias
admin-retention-limit-forever = Mantido para sempre
admin-retention-limit-fixed = { $days } dias (fixo)
admin-retention-limit-policy = Conforme a política
admin-retention-forever-warning = Um limite de 0 mantém estes dados até serem eliminados manualmente.
admin-retention-edit = Editar
admin-retention-error = A última limpeza falhou nesta área: { $error }
admin-retention-limits = Limites
admin-retention-limits-note = As alterações são guardadas por definição. A próxima limpeza usa-as.
admin-retention-charts = Gráficos
admin-retention-chart-rows = Registos por área
admin-retention-chart-size = Tamanho por área
admin-retention-chart-purged = Registos removidos no total
admin-retention-chart-empty = Ainda nada para mostrar.
admin-retention-logs = Rotação de registos
admin-retention-logs-intro = Os registos do servidor vão para a saída padrão, que uma plataforma de contentores recolhe e roda; defina aí os limites. Os ficheiros opcionais abaixo são rodados pelo servidor. A redação e os níveis aplicam-se a ambos.
admin-retention-logs-status = Diretório de registos { $directory }: ficheiro atual { $current }, { $files } ficheiro(s) rodado(s), { $rotated }.
admin-retention-logs-off = O registo em ficheiros está desativado; o servidor escreve apenas na saída padrão.
admin-retention-logs-files = Ficheiros de registo
admin-retention-logs-redaction = Redação
admin-retention-logs-levels = Níveis
admin-retention-store-passwordChangeAudit = Alterações de palavra-passe
admin-retention-data-passwordChangeAudit = Conta, método, resultado, hora
admin-retention-store-ssoLoginAudit = Inícios de sessão SSO
admin-retention-data-ssoLoginAudit = Fornecedor, identificador com hash, resultado, hora
admin-retention-store-dlpAudit = Correspondências de prevenção de perda de dados
admin-retention-data-dlpAudit = Conta, regra, ação, hora
admin-retention-store-assistAudit = Acesso do assistente
admin-retention-data-assistAudit = Autor, capacidade, resumo do âmbito, hora
admin-retention-store-alertEvents = Alertas disparados
admin-retention-data-alertEvents = Resumo do alerta e destinos de entrega
admin-retention-store-jobRuns = Histórico de tarefas
admin-retention-data-jobRuns = Quem iniciou uma execução, resumo
admin-retention-store-outbox = Registos de envio
admin-retention-data-outbox = Conta, id da mensagem, identidade, hora, último erro
admin-retention-store-sessions = Sessões do navegador
admin-retention-data-sessions = Conta, agente de utilizador, endereço IP, dispositivo, última utilização
admin-retention-store-nativeSessions = Sessões de clientes nativos
admin-retention-data-nativeSessions = Conta, tipo de cliente, última utilização
admin-retention-store-rememberedDevices = Dispositivos memorizados
admin-retention-data-rememberedDevices = Conta, nome do dispositivo, hash do token, validade
admin-retention-store-signinChallenges = Desafios de início de sessão
admin-retention-data-signinChallenges = Chave do par com hash, nonce, validade
admin-retention-store-oidcTokens = Tokens do fornecedor de identidade
admin-retention-data-oidcTokens = Hash do token, concessão, validade
admin-retention-store-oidcCodes = Códigos do fornecedor de identidade
admin-retention-data-oidcCodes = Hash do código, endereço de redirecionamento, validade
admin-retention-store-oauthTokens = Tokens OAuth
admin-retention-data-oauthTokens = Hash do token, cliente, conta, âmbitos
admin-retention-store-webhookNonces = Nonces de webhook
admin-retention-data-webhookNonces = Id do webhook, nonce, hora
admin-retention-store-sourceFailures = Falhas por endereço de origem
admin-retention-data-sourceFailures = Endereço IP de origem, horas das falhas, validade do bloqueio
admin-retention-store-imageHandles = Ligações de imagem
admin-retention-data-imageHandles = Dados de uma imagem servida pelo proxy
admin-retention-store-authHistoryIp = IP no histórico de autenticação
admin-retention-data-authHistoryIp = Endereço IP em cada evento de autenticação
admin-retention-store-auditLogIp = IP nas entradas de auditoria
admin-retention-data-auditLogIp = Endereço IP em cada entrada de auditoria
admin-retention-store-auditLog = Registo de auditoria
admin-retention-data-auditLog = Ações de administração e segurança, autores, endereço IP
admin-retention-store-authHistory = Histórico de autenticação
admin-retention-data-authHistory = Nome de utilizador tentado, resultado, endereço IP, agente de utilizador, país
admin-retention-store-requestMetrics = Métricas de pedidos
admin-retention-data-requestMetrics = Histogramas de latência por classe de rota
admin-retention-store-clientTiming = Tempos de carregamento no navegador
admin-retention-data-clientTiming = Histogramas anónimos de tempos de carregamento
admin-retention-store-protectionEvents = Decisões de proteção de pedidos
admin-retention-data-protectionEvents = Decisões por cliente com hash
admin-retention-store-protectionSubjects = Contadores de proteção de pedidos
admin-retention-data-protectionSubjects = Contadores por cliente, conta ou administrador com hash
admin-retention-store-sessionWatch = Vigilância de sessões
admin-retention-data-sessionWatch = Impressões digitais de sessões para deteção de roubo
admin-retention-store-dsrRequests = Pedidos de dados
admin-retention-data-dsrRequests = Pedidos e o respetivo histórico
admin-retention-store-openTracking = Rastreio de abertura
admin-retention-data-openTracking = Tokens de rastreio e eventos de abertura
admin-retention-store-diagnostics = Execuções de diagnóstico
admin-retention-data-diagnostics = Resultados de diagnóstico
admin-retention-store-securityNotices = Avisos de segurança
admin-retention-data-securityNotices = Avisos na aplicação por conta
admin-retention-store-usageCounters = Contadores de utilização
admin-retention-data-usageCounters = Contadores por conta
admin-retention-store-accountGeo = Países de início de sessão
admin-retention-data-accountGeo = Países a partir dos quais uma conta iniciou sessão
admin-retention-store-uploads = Carregamentos não anexados
admin-retention-data-uploads = Ficheiros carregados ainda não anexados
admin-retention-store-logFiles = Ficheiros de registo do servidor
admin-retention-data-logFiles = Linhas de registo escritas pelo servidor

# Classes de retenção, nível de arquivo da classe longa e resumo das regras dos utilizadores.
admin-retention-classes = Classes de retenção
admin-retention-classes-intro = Cada área pertence a uma classe. Uma classe define um limite máximo em dias; com o limite de classe ativo, o limite próprio de cada área fica sujeito a ele. A classe longa não pode ser inferior à média, nem a média inferior à curta.
admin-retention-class-short = Curta: dados operacionais
admin-retention-class-medium = Média: histórico de segurança e de inícios de sessão
admin-retention-class-long = Longa: registos de auditoria e de pedidos
admin-retention-class-short-about = Sessões, tokens, limites de pedidos, histórico de tarefas e métricas.
admin-retention-class-medium-about = Histórico de inícios de sessão, proteção de pedidos, avisos de segurança e contadores de utilização.
admin-retention-class-long-about = Auditoria de segurança, ações de administradores, pedidos de dados, registos de consentimento e marcas de eliminação. Pode passar para o arquivo selado.
admin-retention-class-days = Limite máximo: { $days } dias.
admin-retention-class-days-forever = Guardada para sempre.
admin-retention-class-enforce-on = O limite de classe está ativo: o limite próprio de cada área fica sujeito ao máximo da classe, e 0 conta como o máximo.
admin-retention-class-enforce-off = O limite de classe está desativado: cada área mantém o limite definido para ela. Os máximos são mostrados para comparação.
admin-retention-exceeds-class = o limite próprio está acima do máximo da classe
admin-retention-archivable = pode ser arquivada
admin-retention-warn-mediumBelowShort = A classe média está definida abaixo da curta. É elevada para coincidir.
admin-retention-warn-longBelowMedium = A classe longa está definida abaixo da média. É elevada para coincidir.
admin-retention-warn-longForever = A classe longa é guardada para sempre. Nunca se removem registos do arquivo.
admin-retention-age-charts = Idade dos registos guardados
admin-retention-age-chart = { $class }
admin-retention-age-under = Menos de { $days } dias
admin-retention-age-between = De { $from } a { $to } dias
admin-retention-age-over = Mais de { $days } dias

admin-retention-archive = Arquivo de longo prazo
admin-retention-archive-intro = Com o arquivo ativo, os registos da classe longa que ultrapassam o limite da sua área passam para ficheiros comprimidos e selados em vez de serem eliminados. Cada ficheiro está ligado ao anterior, pelo que um ficheiro alterado ou em falta é detetado numa verificação. Os ficheiros são removidos depois de passarem o limite da classe longa, exceto se o arquivo estiver sob retenção legal.
admin-retention-archive-stats = Arquivo
admin-retention-archive-state = Arquivo
admin-retention-archive-segments = Ficheiros
admin-retention-archive-rows = Registos
admin-retention-archive-size = Tamanho
admin-retention-archive-verified = Última verificação
admin-retention-archive-failing = Ficheiros que falham a verificação
admin-retention-archive-dir-invalid = A pasta do arquivo não é válida. Não pode conter segmentos de pasta superior.
admin-retention-archive-hold = O arquivo está sob retenção legal. Nenhum ficheiro é removido.
admin-retention-archive-key = Os novos ficheiros são selados com a geração de chave { $generation } e escritos em { $directory }. Aumente a geração para rodar a chave; os ficheiros anteriores continuam a verificar-se com a sua própria geração.
admin-retention-archive-verify = Verificar o arquivo agora
admin-retention-verify-ok = Todos os { $count } ficheiro(s) passaram a verificação.
admin-retention-verify-failed = { $failed } de { $count } ficheiro(s) falharam a verificação.
admin-retention-archive-search = Procurar registos arquivados
admin-retention-archive-store = Área
admin-retention-archive-row-key = Id do registo
admin-retention-archive-account = Id da conta
admin-retention-archive-find = Procurar
admin-retention-archive-nohits = Nenhum registo arquivado corresponde.
admin-retention-archive-restore = Restaurar o ficheiro
admin-retention-restored = { $count } registo(s) repostos.
admin-retention-archive-seq = N.º
admin-retention-archive-range = Intervalo de datas
admin-retention-archive-check = Verificação
admin-retention-archive-ok = Passou
admin-retention-archive-purged = Removido
admin-retention-archive-export = Transferir

admin-retention-userrules = Regras definidas pelos utilizadores
admin-retention-userrules-intro = Os utilizadores podem definir regras de retenção para as suas pastas e mensagens. Estes limites aplicam-se a todas as regras; as regras dos utilizadores correm numa tarefa diária através do motor de correio.
admin-retention-userrules-state = Regras de utilizador
admin-retention-userrules-users = Utilizadores com regras
admin-retention-userrules-rules = Regras ativas
admin-retention-userrules-changed = Mensagens alteradas, últimos 30 dias
admin-retention-userrules-lastjob = Última tarefa

admin-retention-store-complianceMail = Notificações por email
admin-retention-data-complianceMail = Notificações por email

admin-retention-store-operationalIncidents = Incidentes operacionais
admin-retention-data-operationalIncidents = Incidentes operacionais

# Scheduled retention jobs.
admin-retention-jobs = Tarefas de retenção agendadas
admin-retention-jobs-intro = O servidor agenda estas três tarefas sozinho. Num servidor que já tinha contas quando foi atualizado, cada tarefa corre primeiro durante 7 dias como pré-visualização, que não altera nada e regista o que alteraria. Uma tarefa desativada continua desativada após reiniciar.
admin-retention-jobs-col-job = Tarefa
admin-retention-jobs-col-state = Estado
admin-retention-jobs-col-next = Próxima execução
admin-retention-jobs-col-preview = Última pré-visualização
admin-retention-jobs-starts = Apenas pré-visualização; começa a eliminar em { $date }
admin-retention-jobs-no-preview = Ainda sem pré-visualização
admin-retention-jobs-would = Alteraria { $count } (pré-visualização de { $date })
admin-retention-job-user_retention = Regras de retenção das pessoas
admin-retention-job-user_retention-what = Executa as regras próprias de cada pessoa para correio, calendário e notas e as regras de correio de toda a organização.
admin-retention-job-retention_archive = Verificação do arquivo
admin-retention-job-retention_archive-what = Verifica os ficheiros do arquivo e remove os mais antigos do que a classe de retenção longa.
admin-retention-job-gc_uploads = Limpeza de carregamentos
admin-retention-job-gc_uploads-what = Remove ficheiros carregados com mais de 30 dias aos quais nenhum rascunho guardado, fotografia de contacto ou envio faz referência.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Criar caso de prova

admin-retention-evidence-create-confirm = Registe um caso para os segmentos de ficheiro selecionados. O caso e as somas de verificação serão visíveis para os administradores de provas globais.

admin-retention-evidence-download-confirm = Descarregue as provas deste caso. O download é registado no registo de auditoria.

admin-retention-evidence-empty = Sem casos de evidência

admin-retention-evidence-failed = Alguns segmentos não puderam ser verificados.

admin-retention-evidence-intro = Selecione segmentos de ficheiro para registar os seus metadados e somas de verificação num manifesto de provas. A retenção de ficheiros e as retenções legais existentes ainda regem os ficheiros.

admin-retention-evidence-loading = Carregando casos de evidência…

admin-retention-evidence-manifest = Baixar manifesto

admin-retention-evidence-match = Todos os segmentos correspondem ao manifesto.

admin-retention-evidence-more = Carregar mais casos

admin-retention-evidence-reference = Referência de caso

admin-retention-evidence-select = Selecione { $store } segmento { $sequence } para evidência

admin-retention-evidence-selected = { $count } de 16 segmentos selecionados

admin-retention-evidence-status-changed = Soma de verificação ou metadados alterados

admin-retention-evidence-status-match = Verificado

admin-retention-evidence-status-unavailable = Indisponível ou ilegível

admin-retention-evidence-title = Casos de evidência

admin-retention-evidence-verify = Verifique as evidências
