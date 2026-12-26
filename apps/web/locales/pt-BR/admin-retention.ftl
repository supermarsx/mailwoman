# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-title = Retenção e rotação de logs
admin-retention-intro = Por quanto tempo cada armazenamento guarda dados pessoais e comportamentais, e como os arquivos de log do servidor são rotacionados. Uma limpeza diária exclui as linhas mais antigas que os limites abaixo. São controles configuráveis; por si só, eles não tornam uma instalação compatível com nenhuma lei.
admin-retention-docs = Cada armazenamento, o que ele guarda e o que o limpa estão listados em docs/admin/retention.md.
admin-retention-loading = Carregando a retenção…
admin-retention-unavailable = A retenção não está disponível neste servidor.
admin-retention-stats = Limpeza
admin-retention-tile-last = Última limpeza
admin-retention-tile-next = Próxima limpeza
admin-retention-tile-removed = Linhas removidas na última limpeza
admin-retention-tile-state = Estado
admin-retention-state-on = Ligada
admin-retention-state-off = Desligada
admin-retention-state-running = Em execução
admin-retention-never = Nunca
admin-retention-none = Não agendada
admin-retention-run-heading = Executar a limpeza
admin-retention-dry-run = Prévia (simulação)
admin-retention-dry-running = Contando…
admin-retention-dry-result = Linhas que seriam removidas ou reduzidas: { $total }
admin-retention-dry-none = Nada é mais antigo que o limite.
admin-retention-run-confirm = Executar agora
admin-retention-run-started = A limpeza foi iniciada. As contagens são atualizadas quando ela terminar.
admin-retention-run-refresh = Atualizar
admin-retention-held = { $count } conta(s) estão sob retenção legal e são ignoradas.
admin-retention-stores = Armazenamentos
admin-retention-col-store = Armazenamento
admin-retention-col-data = Contém
admin-retention-col-limit = Retenção
admin-retention-col-rows = Linhas
admin-retention-col-size = Tamanho
admin-retention-col-last = Última limpeza
admin-retention-col-purged = Total removido
admin-retention-col-owner = Removido por
admin-retention-owner-sweeper = Limpeza de retenção
admin-retention-owner-existing = Tarefa própria
admin-retention-limit-days = { $days } dias
admin-retention-limit-grace = { $days } dias após o vencimento
admin-retention-limit-ip = Reduzido após { $days } dias
admin-retention-limit-forever = Mantido para sempre
admin-retention-limit-fixed = { $days } dias (fixo)
admin-retention-limit-policy = Conforme a política
admin-retention-forever-warning = Um limite de 0 mantém estes dados até que sejam excluídos manualmente.
admin-retention-edit = Editar
admin-retention-error = A última limpeza falhou para este armazenamento: { $error }
admin-retention-limits = Limites
admin-retention-limits-note = As alterações são salvas por configuração. A próxima limpeza as usa.
admin-retention-charts = Gráficos
admin-retention-chart-rows = Linhas por armazenamento
admin-retention-chart-size = Tamanho por armazenamento
admin-retention-chart-purged = Total de linhas removidas
admin-retention-chart-empty = Nada para mostrar ainda.
admin-retention-logs = Rotação de logs
admin-retention-logs-intro = Os logs do servidor vão para a saída padrão, que uma plataforma de contêineres coleta e rotaciona; defina os limites lá. Os arquivos opcionais abaixo são rotacionados pelo servidor. A ocultação e os níveis valem para ambos.
admin-retention-logs-status = Diretório de logs { $directory }: arquivo atual { $current }, { $files } arquivo(s) rotacionado(s), { $rotated }.
admin-retention-logs-off = O registro em arquivo está desligado; o servidor grava apenas na saída padrão.
admin-retention-logs-files = Arquivos de log
admin-retention-logs-redaction = Ocultação
admin-retention-logs-levels = Níveis
admin-retention-store-passwordChangeAudit = Alterações de senha
admin-retention-data-passwordChangeAudit = Conta, método, resultado, hora
admin-retention-store-ssoLoginAudit = Logins com login único
admin-retention-data-ssoLoginAudit = Provedor, sujeito com hash, resultado, hora
admin-retention-store-dlpAudit = Ocorrências de prevenção contra perda de dados
admin-retention-data-dlpAudit = Conta, regra, ação, hora
admin-retention-store-assistAudit = Acessos do assistente
admin-retention-data-assistAudit = Ator, recurso, resumo do escopo, hora
admin-retention-store-alertEvents = Alertas disparados
admin-retention-data-alertEvents = Resumo do alerta e destinos de entrega
admin-retention-store-jobRuns = Histórico de tarefas em segundo plano
admin-retention-data-jobRuns = Quem acionou uma execução, resumo
admin-retention-store-outbox = Registros de envio
admin-retention-data-outbox = Conta, id da mensagem, identidade, hora, último erro
admin-retention-store-sessions = Sessões do navegador
admin-retention-data-sessions = Conta, user agent, endereço IP, dispositivo, último uso
admin-retention-store-nativeSessions = Sessões de clientes nativos
admin-retention-data-nativeSessions = Conta, tipo de cliente, último uso
admin-retention-store-rememberedDevices = Dispositivos lembrados
admin-retention-data-rememberedDevices = Conta, rótulo do dispositivo, hash do token, validade
admin-retention-store-signinChallenges = Desafios de login
admin-retention-data-signinChallenges = Chave do par com hash, nonce, validade
admin-retention-store-oidcTokens = Tokens do provedor de login
admin-retention-data-oidcTokens = Hash do token, grant, validade
admin-retention-store-oidcCodes = Códigos do provedor de login
admin-retention-data-oidcCodes = Hash do código, endereço de redirecionamento, validade
admin-retention-store-oauthTokens = Tokens OAuth
admin-retention-data-oauthTokens = Hash do token, cliente, conta, escopos
admin-retention-store-webhookNonces = Nonces de webhooks
admin-retention-data-webhookNonces = Id do webhook, nonce, hora
admin-retention-store-sourceFailures = Falhas por endereço de origem
admin-retention-data-sourceFailures = Endereço IP de origem, horários das falhas, validade do bloqueio
admin-retention-store-imageHandles = Identificadores de links de imagem
admin-retention-data-imageHandles = Declarações para uma única imagem passada pelo proxy
admin-retention-store-authHistoryIp = IP no histórico de autenticação
admin-retention-data-authHistoryIp = Endereço IP em cada evento de autenticação
admin-retention-store-auditLogIp = IP nas entradas de auditoria
admin-retention-data-auditLogIp = Endereço IP em cada entrada de auditoria
admin-retention-store-auditLog = Log de auditoria
admin-retention-data-auditLog = Ações de administradores e de segurança, atores, endereço IP
admin-retention-store-authHistory = Histórico de autenticação
admin-retention-data-authHistory = Nome de usuário tentado, resultado, endereço IP, user agent, país
admin-retention-store-requestMetrics = Métricas de requisições
admin-retention-data-requestMetrics = Histogramas de latência por classe de rota
admin-retention-store-clientTiming = Tempos de carregamento do navegador
admin-retention-data-clientTiming = Histogramas anônimos de tempo de carregamento
admin-retention-store-protectionEvents = Decisões de proteção de requisições
admin-retention-data-protectionEvents = Decisões por cliente com hash
admin-retention-store-protectionSubjects = Contadores de proteção de requisições
admin-retention-data-protectionSubjects = Contadores por cliente com hash, conta ou administrador
admin-retention-store-sessionWatch = Vigilância de sessões
admin-retention-data-sessionWatch = Impressões digitais de sessões para detecção de roubo
admin-retention-store-dsrRequests = Solicitações de dados
admin-retention-data-dsrRequests = Solicitações e seu histórico
admin-retention-store-openTracking = Rastreamento de abertura
admin-retention-data-openTracking = Tokens de rastreamento e eventos de abertura
admin-retention-store-diagnostics = Execuções de diagnóstico
admin-retention-data-diagnostics = Resultados de diagnóstico
admin-retention-store-securityNotices = Avisos de segurança
admin-retention-data-securityNotices = Avisos no app por conta
admin-retention-store-usageCounters = Contadores de uso
admin-retention-data-usageCounters = Contadores por conta
admin-retention-store-accountGeo = Países de login
admin-retention-data-accountGeo = Países de onde uma conta fez login
admin-retention-store-uploads = Uploads não anexados
admin-retention-data-uploads = Arquivos enviados ainda não anexados
admin-retention-store-logFiles = Arquivos de log do servidor
admin-retention-data-logFiles = Linhas de log gravadas pelo servidor
admin-retention-classes = Classes de retenção
admin-retention-classes-intro = Cada armazenamento pertence a uma classe. Uma classe define um teto em dias; com o limite da classe ativado, o limite próprio de um armazenamento fica restrito a ele. Longa não pode ficar abaixo de média, e média não pode ficar abaixo de curta.
admin-retention-class-short = Curta: dados operacionais
admin-retention-class-medium = Média: histórico de segurança e de login
admin-retention-class-long = Longa: registros de auditoria e registros de solicitações
admin-retention-class-short-about = Sessões, tokens, limites de taxa, histórico de tarefas e métricas.
admin-retention-class-medium-about = Histórico de login, histórico de proteção de requisições, avisos de segurança e contadores de uso.
admin-retention-class-long-about = Auditoria de segurança, ações de administradores, solicitações de dados, registros de consentimento e marcadores de exclusão. Pode ser movida para o arquivo selado.
admin-retention-class-days = Teto: { $days } dias.
admin-retention-class-days-forever = Mantida para sempre.
admin-retention-class-enforce-on = O limite da classe está ligado: o limite próprio de cada armazenamento fica restrito ao teto da sua classe, e 0 conta como o teto.
admin-retention-class-enforce-off = O limite da classe está desligado: cada armazenamento mantém o limite definido para ele. Os tetos são mostrados para comparação.
admin-retention-exceeds-class = o limite próprio está acima do teto da classe
admin-retention-archivable = pode ser arquivado
admin-retention-warn-mediumBelowShort = A classe média está definida abaixo da classe curta. Ela é elevada para igualar.
admin-retention-warn-longBelowMedium = A classe longa está definida abaixo da classe média. Ela é elevada para igualar.
admin-retention-warn-longForever = A classe longa é mantida para sempre. As linhas nunca são removidas do arquivo.
admin-retention-age-charts = Idade das linhas armazenadas
admin-retention-age-chart = { $class }
admin-retention-age-under = Menos de { $days } dias
admin-retention-age-between = De { $from } a { $to } dias
admin-retention-age-over = Mais de { $days } dias
admin-retention-archive = Arquivo de longo prazo
admin-retention-archive-intro = Com o arquivo ligado, as linhas da classe longa que passam do limite do seu armazenamento são movidas para arquivos compactados e selados em vez de excluídas. Cada arquivo é encadeado ao anterior, de modo que um arquivo alterado ou ausente é encontrado por uma verificação. Os arquivos são removidos quando passam do limite da classe longa, a menos que o arquivo esteja sob retenção legal.
admin-retention-archive-stats = Arquivo
admin-retention-archive-state = Arquivo
admin-retention-archive-segments = Arquivos
admin-retention-archive-rows = Linhas
admin-retention-archive-size = Tamanho
admin-retention-archive-verified = Última verificação
admin-retention-archive-failing = Arquivos que falham na verificação
admin-retention-archive-dir-invalid = O diretório do arquivo não é válido. Ele não pode conter segmentos de diretório pai.
admin-retention-archive-hold = O arquivo está sob retenção legal. Nenhum arquivo é removido.
admin-retention-archive-key = Os novos arquivos são selados com a geração de chave { $generation } e gravados em { $directory }. Aumente a geração para rotacionar a chave; os arquivos anteriores continuam sendo verificados com a própria geração.
admin-retention-archive-verify = Verificar o arquivo agora
admin-retention-verify-ok = Todos os { $count } arquivo(s) passaram na verificação.
admin-retention-verify-failed = { $failed } de { $count } arquivo(s) falharam na verificação.
admin-retention-archive-search = Buscar linhas arquivadas
admin-retention-archive-store = Armazenamento
admin-retention-archive-row-key = Id da linha
admin-retention-archive-account = Id da conta
admin-retention-archive-find = Buscar
admin-retention-archive-nohits = Nenhuma linha arquivada corresponde.
admin-retention-archive-restore = Restaurar o arquivo
admin-retention-restored = { $count } linha(s) restaurada(s).
admin-retention-archive-seq = Nº
admin-retention-archive-range = Intervalo de datas
admin-retention-archive-check = Verificação
admin-retention-archive-ok = Aprovado
admin-retention-archive-purged = Removido
admin-retention-archive-export = Baixar
admin-retention-userrules = Regras definidas pelos usuários
admin-retention-userrules-intro = Os usuários podem definir regras de retenção para as próprias pastas e e-mails. Estes limites valem para todas as regras; as regras do usuário rodam como uma tarefa diária pelo mecanismo de e-mail.
admin-retention-userrules-state = Regras de usuários
admin-retention-userrules-users = Usuários com regras
admin-retention-userrules-rules = Regras ativas
admin-retention-userrules-changed = Mensagens alteradas, últimos 30 dias
admin-retention-userrules-lastjob = Última tarefa

admin-retention-store-complianceMail = Notificações por email
admin-retention-data-complianceMail = Notificações por email

admin-retention-store-operationalIncidents = Incidentes operacionais
admin-retention-data-operationalIncidents = Incidentes operacionais

# Scheduled retention jobs.
admin-retention-jobs = Tarefas de retenção agendadas
admin-retention-jobs-intro = O servidor agenda essas três tarefas sozinho. Em um servidor que já tinha contas quando foi atualizado, cada tarefa roda primeiro por 7 dias como prévia, que não altera nada e registra o que alteraria. Uma tarefa desativada continua desativada após reiniciar.
admin-retention-jobs-col-job = Tarefa
admin-retention-jobs-col-state = Estado
admin-retention-jobs-col-next = Próxima execução
admin-retention-jobs-col-preview = Última prévia
admin-retention-jobs-starts = Somente prévia; começa a excluir em { $date }
admin-retention-jobs-no-preview = Nenhuma prévia ainda
admin-retention-jobs-would = Alteraria { $count } (prévia de { $date })
admin-retention-job-user_retention = Regras de retenção das pessoas
admin-retention-job-user_retention-what = Executa as regras próprias de cada pessoa para e-mail, agenda e notas e as regras de e-mail de toda a organização.
admin-retention-job-retention_archive = Verificação do arquivo
admin-retention-job-retention_archive-what = Verifica os arquivos do arquivo morto e remove os mais antigos que a classe de retenção longa.
admin-retention-job-gc_uploads = Limpeza de uploads
admin-retention-job-gc_uploads-what = Remove arquivos enviados com mais de 30 dias aos quais nenhum rascunho salvo, foto de contato ou envio faz referência.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = Criar caso de evidência

admin-retention-evidence-create-confirm = Registre um caso para os segmentos de arquivo selecionados. O caso e as somas de verificação ficarão visíveis para administradores de evidências globais.

admin-retention-evidence-download-confirm = Baixe as evidências deste caso. O download é registrado no log de auditoria.

admin-retention-evidence-empty = Sem casos de evidência

admin-retention-evidence-failed = Alguns segmentos não puderam ser verificados.

admin-retention-evidence-intro = Selecione segmentos de arquivo para registrar seus metadados e somas de verificação em um manifesto de evidências. A retenção de arquivos e as retenções legais existentes ainda regem os arquivos.

admin-retention-evidence-loading = Carregando casos de evidências…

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
