# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: admin-settings. Source: ../en/admin-settings.ftl

admin-settings-title = Definições
admin-settings-description = Valores para todo o servidor, por domínio e por utilizador. Um valor bloqueado não pode ser alterado pelos utilizadores nem por âmbitos mais específicos.
admin-settings-list-caption = Definições
admin-settings-search = Pesquisar definições
admin-settings-empty = Nenhuma definição corresponde à pesquisa.
admin-settings-unavailable = Este servidor ainda não disponibiliza o modelo de definições.
admin-settings-col-setting = Definição
admin-settings-col-value = Valor
admin-settings-col-source = Origem
admin-settings-col-overrides = Valores específicos
admin-settings-open = Abrir
admin-settings-overrides-none = Nenhum
admin-settings-overrides = { $domains } domínios, { $users } utilizadores
admin-settings-not-found = Não existe nenhuma definição com o nome { $key }.

# Value display
admin-settings-value-on = Ativado
admin-settings-value-off = Desativado
admin-settings-value-empty = Não definido
admin-settings-value-list = { $count ->
    [one] { $count } item
   *[other] { $count } itens
}

# Detail
admin-settings-detail-key = Chave: { $key }
admin-settings-global = Para todo o servidor
admin-settings-global-help = Este valor aplica-se a todos os utilizadores, exceto se um domínio ou um utilizador tiver um valor mais específico ou se o utilizador escolher o seu próprio valor, quando tal é permitido.
admin-settings-value-label = Valor
admin-settings-json-hint = JSON. O servidor verifica o valor e indica a parte que recusa.
admin-settings-json-invalid = Isto não é JSON válido.
admin-settings-user-override = Os utilizadores podem alterá-lo
admin-settings-user-override-help = Quando ativado, os utilizadores podem escolher o seu próprio valor nas respetivas Definições. Quando desativado, aplica-se-lhes o valor definido aqui ou para o seu domínio.
admin-settings-lock-help = Quando bloqueado, os valores dos domínios e as escolhas dos utilizadores são ignorados e este valor aplica-se a todos.
admin-settings-save = Guardar
admin-settings-saved = Guardado. Aplica-se no prazo de 30 segundos em todos os processos do servidor.
admin-settings-saved-restart = Guardado. Aplica-se após um reinício.
admin-settings-dedicated = Esta definição é alterada em { $section }, que verifica primeiro o seu efeito.
admin-settings-dedicated-link = Abrir { $section }
admin-settings-pinned = Definido pela variável de ambiente { $name }. O valor guardado aqui aplica-se quando a variável não está definida.
admin-settings-lock-title = Bloquear { $setting }?
admin-settings-lock-body = O bloqueio ignora os valores mais específicos listados abaixo. Estes são mantidos e voltam a aplicar-se quando desbloquear.
admin-settings-lock-confirm = Bloquear
admin-settings-impact-domain = { $count ->
    [one] { $count } valor de domínio é ignorado
   *[other] { $count } valores de domínio são ignorados
}
admin-settings-impact-user = { $count ->
    [one] { $count } escolha própria de utilizador é ignorada
   *[other] { $count } escolhas próprias de utilizadores são ignoradas
}
admin-settings-impact-admin-user = { $count ->
    [one] { $count } valor por utilizador é ignorado
   *[other] { $count } valores por utilizador são ignorados
}
admin-settings-impact-profile = { $count ->
    [one] { $count } valor de perfil de funcionalidades é ignorado
   *[other] { $count } valores de perfil de funcionalidades são ignorados
}
admin-settings-impact-group = { $count ->
    [one] { $count } valor de grupo é ignorado
   *[other] { $count } valores de grupo são ignorados
}

# Domain values
admin-settings-domains = Valores por domínio
admin-settings-domains-help = Um valor de domínio aplica-se aos utilizadores desse domínio em vez do valor para todo o servidor.
admin-settings-domains-caption = Valores por domínio de { $setting }
admin-settings-domains-empty = Nenhum domínio tem um valor próprio.
admin-settings-domain = Domínio
admin-settings-domain-value = Valor para este domínio
admin-settings-domain-locked = Bloqueado para os utilizadores do domínio
admin-settings-domain-add = Adicionar um valor de domínio
admin-settings-domain-save = Guardar valor de domínio
admin-settings-domain-remove = Remover
admin-settings-domain-remove-title = Remover o valor de { $domain }?
admin-settings-domain-remove-body = Os utilizadores de { $domain } voltam a receber o valor para todo o servidor.
admin-settings-domain-required = Introduza um nome de domínio.
admin-settings-locked-yes = Bloqueado
admin-settings-locked-no = Não bloqueado

# Per-user values
admin-settings-users = Valores por utilizador
admin-settings-users-help = Um valor que um administrador definiu para um utilizador. Nos limites, o utilizador é identificado pelo endereço.
admin-settings-users-caption = Valores por utilizador de { $setting }
admin-settings-users-empty = Nenhum utilizador tem um valor definido por um administrador.
admin-settings-user = Utilizador
admin-settings-user-hint = ID da conta ou, nos limites, o endereço.
admin-settings-user-value = Valor para este utilizador
admin-settings-user-add = Adicionar um valor por utilizador
admin-settings-user-save = Guardar valor do utilizador
admin-settings-user-required = Introduza um utilizador.
admin-settings-user-remove-title = Remover o valor de { $user }?
admin-settings-user-remove-body = O utilizador passa a receber o valor do seu domínio ou o valor para todo o servidor.

# Sources (what decides the value now)
admin-settings-source-default = Predefinição incorporada
admin-settings-source-envFallback = Variável de ambiente (sem valor guardado)
admin-settings-source-envPin = Variável de ambiente
admin-settings-source-global = Guardado para todo o servidor

# Categories
admin-settings-cat-interface = Interface
admin-settings-cat-appearance = Aspeto
admin-settings-cat-folders = Disposição das pastas
admin-settings-cat-mail = Correio
admin-settings-cat-notifications = Notificações
admin-settings-cat-offline = Utilização offline
admin-settings-cat-assistant = Assistente de IA
admin-settings-cat-upstream = Servidor de correio
admin-settings-cat-signin = Início de sessão
admin-settings-cat-admin = Consola de administração
admin-settings-cat-passwords = Palavras-passe
admin-settings-cat-limits = Limites e utilização
admin-settings-cat-plugins = Plugins
admin-settings-cat-features = Permissões de funcionalidades
admin-settings-cat-integrations = Permissões de integrações
admin-settings-key-cap-integration-nextcloud = Nextcloud
admin-settings-help-cap-integration-nextcloud = Permitir ficheiros, partilha e operações de calendário, contactos e tarefas do Nextcloud associados à conta.
admin-settings-key-cap-integration-google = Ponte Google
admin-settings-help-cap-integration-google = Permitir operações da ponte Google, entre as quais a obtenção e renovação de tokens.
admin-settings-key-cap-integration-microsoft = Ponte Microsoft
admin-settings-help-cap-integration-microsoft = Permitir operações da ponte Microsoft, entre as quais a obtenção e renovação de tokens.
admin-settings-key-cap-integration-family = Integração individual
admin-settings-help-cap-integration-family = Permissão para um identificador de integração individual; a cobertura em execução está listada no catálogo de funcionalidades.
admin-settings-key-cap-ui-plugin-family = Plugin de interface individual
admin-settings-help-cap-ui-plugin-family = Permissão para um plugin de interface. Utilize a chave de política exata do catálogo de integrações.
admin-settings-key-cap-ai-assistant = Assistente de IA
admin-settings-help-cap-ai-assistant = Permitir a configuração e a invocação do assistente.
admin-settings-key-cap-plugins = Plugins
admin-settings-help-cap-plugins = Permitir operações de plugins de interface e do motor.
admin-settings-key-cap-pim-calendar = Calendário
admin-settings-help-cap-pim-calendar = Permitir métodos e subscrições de calendário.
admin-settings-key-cap-pim-contacts = Contactos
admin-settings-help-cap-pim-contacts = Permitir métodos de contactos e de livros de endereços.
admin-settings-key-cap-pim-tasks = Tarefas
admin-settings-help-cap-pim-tasks = Permitir métodos de tarefas.
admin-settings-key-cap-pim-notes = Notas
admin-settings-help-cap-pim-notes = Permitir métodos de notas.
admin-settings-key-cap-export = Exportar
admin-settings-help-cap-export = Permitir exportações de correio e PIM.
admin-settings-key-cap-import = Importar
admin-settings-help-cap-import = Permitir importações de correio e PIM.
admin-settings-key-cap-api-keys = Chaves de API
admin-settings-help-cap-api-keys = Política de chaves de API. Consulte o catálogo de funcionalidades para conhecer a cobertura da aplicação.
admin-settings-key-security-api-keys-max-lifetime-days = Validade máxima das chaves de API e MCP (dias)
admin-settings-help-security-api-keys-max-lifetime-days = Um valor positivo obriga as novas chaves a expirar dentro desse prazo. Zero permite chaves sem validade definida. As chaves existentes mantêm a data de expiração.
admin-settings-key-cap-oauth-apps = Aplicações OAuth
admin-settings-help-cap-oauth-apps = Política de aplicações OAuth. Consulte o catálogo de funcionalidades para conhecer a cobertura da aplicação.
admin-settings-key-cap-rules = Regras de correio
admin-settings-help-cap-rules = Permitir métodos geridos de regras de correio e de resposta automática de ausência.
admin-settings-key-cap-rules-forward = Reencaminhamento por regras
admin-settings-help-cap-rules-forward = Política de reencaminhamento. Consulte o catálogo de funcionalidades para conhecer a cobertura da aplicação.
admin-settings-key-cap-remote-images = Imagens remotas
admin-settings-help-cap-remote-images = Capacidade de imagens remotas. As definições de privacidade existentes continuam a reger os pedidos; consulte a cobertura da funcionalidade.
admin-settings-key-limit-attachment-bytes = Limite de tamanho dos anexos
admin-settings-help-limit-attachment-bytes = Política de anexos em bytes, predefinição 50000000. A aplicação em execução continua pendente.
admin-settings-key-limit-send-per-hour = Limite de envio por hora
admin-settings-help-limit-send-per-hour = Política de submissão por hora; zero significa ilimitado. A aplicação em execução continua pendente.
admin-settings-key-limit-recipients-per-message = Destinatários por mensagem
admin-settings-help-limit-recipients-per-message = Política do número de destinatários; zero significa ilimitado. A aplicação em execução continua pendente.
admin-settings-cat-import = Importação
admin-settings-cat-webhooks = Webhooks
admin-settings-cat-realtime = Atualizações em direto
admin-settings-cat-privacy = Privacidade
admin-settings-cat-observability = Observabilidade
admin-settings-cat-egress = Ligações de saída
admin-settings-cat-about = Acerca de
admin-settings-cat-jobs = Tarefas agendadas
admin-settings-cat-maintenance = Manutenção
admin-settings-cat-health = Verificações de estado
admin-settings-cat-diagnostics = Diagnóstico
admin-settings-cat-users = Utilizadores
admin-settings-cat-server-text = Textos do servidor

# One label and one help sentence per setting (UX4). Keys: crates/mw-server/src/settings_registry.rs
admin-settings-key-ui-language = Idioma
admin-settings-help-ui-language = O idioma do cliente de correio para os utilizadores que não escolheram nenhum. «Igual ao navegador» segue os idiomas de cada navegador.
admin-settings-key-ui-notify-new-version = Aviso de nova versão
admin-settings-help-ui-notify-new-version = Ativo (predefinição) mostra aos utilizadores com sessão iniciada um aviso com «Recarregar agora» e «Mais tarde» quando foi instalada uma versão mais recente da aplicação web desde que a página foi carregada. Desligado nunca o mostra; os utilizadores recebem o código novo no próximo recarregamento.
admin-settings-key-ui-undo-history-size = Tamanho do histórico de anular e refazer
admin-settings-help-ui-undo-history-size = Quantas ações recentes de correio (arquivar, eliminar, mover, marcar como lida, assinalar, etiquetar e semelhantes) os botões Anular e Refazer memorizam, de 0 a 200. 0 desliga os botões e o atalho Ctrl+Z. A predefinição é 50. Os utilizadores podem escolher o seu tamanho, nunca acima do máximo abaixo, exceto se um administrador o bloquear.
admin-settings-key-folders-hide-empty = Ocultar pastas vazias
admin-settings-help-folders-hide-empty = Oculta as pastas vazias na barra lateral. Os utilizadores podem alterar a predefinição ou substituí-la por pasta, exceto se esta definição estiver bloqueada. Não elimina mensagens.
admin-settings-key-folders-reorder-enabled = Arrastar e largar pastas
admin-settings-help-folders-reorder-enabled = Permite reorganizar as pastas arrastando-as na barra lateral e nas Definições. Desligado, esconde as pegas de arrasto e os comandos Mover. Os utilizadores podem desligar para si, a menos que esteja bloqueado.
admin-settings-key-folders-reorder-allow-nesting = Aninhar pastas
admin-settings-help-folders-reorder-allow-nesting = Permite largar uma pasta sobre outra para a aninhar, ou de volta ao nível superior. Desligado, cada pasta fica sob a pasta atual e só se reordena entre irmãs.
admin-settings-key-folders-reorder-allow-server-move = Mover pastas no servidor
admin-settings-help-folders-reorder-allow-server-move = Permite que aninhar ou desaninhar altere a pasta-mãe real no servidor de correio, e portanto em todo o lado. Desligado, estas mudanças ficam apenas como organização nesta aplicação.
admin-settings-key-folders-reorder-allow-system-folders = Mover pastas do sistema
admin-settings-help-folders-reorder-allow-system-folders = Permite arrastar Caixa de entrada, Rascunhos, Enviados, Spam, Lixo e Arquivo para as reordenar. Desligado, ficam fixas no topo. Só são reordenadas nesta aplicação, nunca renomeadas nem movidas no servidor.
admin-settings-key-folders-reorder-max-depth = Profundidade das pastas
admin-settings-help-folders-reorder-max-depth = O nível mais fundo de aninhamento que um arrasto pode criar, de 1 a 16. Uma mudança que ponha uma pasta ou uma das suas subpastas mais fundo é recusada.
admin-settings-key-folders-order-locked = Fixar a ordem das pastas
admin-settings-help-folders-order-locked = Fixa a ordem das pastas para todos no âmbito. O arrasto e os comandos Mover ficam desligados e os utilizadores veem uma dica de bloqueio. As fixações e a ordem definida pelo administrador mantêm-se.
admin-settings-key-folders-pinned-admin = Pastas fixadas pelo administrador
admin-settings-help-folders-pinned-admin = Pastas mostradas num grupo Fixadas no topo da barra lateral de todos os utilizadores. Uma entrada por linha, como role:inbox ou um caminho como Shared/Support. Os utilizadores não as podem desafixar nem mover. Uma entrada sem pasta correspondente é ignorada.
admin-settings-key-folders-pinned-hide-from-tree = Ocultar as pastas fixadas da árvore
admin-settings-help-folders-pinned-hide-from-tree = As pastas fixadas aparecem num grupo Fixadas acima da árvore de pastas e mantêm também o seu lugar na árvore. Ativado oculta da árvore uma pasta fixada sem subpastas, que fica só no grupo Fixadas. Uma pasta fixada com subpastas fica na árvore.
admin-settings-key-folders-order-default = Ordem predefinida das pastas
admin-settings-help-folders-order-default = A ordem em que as pastas começam para quem ainda não as organizou, da primeira à última. Uma entrada por linha, como role:<função> ou um caminho. As pastas não listadas seguem na ordem do servidor. A ordem própria do utilizador substitui esta.
admin-settings-key-folders-new-folder-placement = Posição de pastas novas
admin-settings-help-folders-new-folder-placement = Onde fica uma pasta que surge no servidor entre as suas irmãs: no fim, ou por ordem alfabética.
admin-settings-key-ui-undo-history-max = Máximo do histórico de anular e refazer
admin-settings-help-ui-undo-history-max = O maior número de ações que qualquer utilizador pode manter no histórico de Anular e Refazer, de 0 a 200. O tamanho escolhido pelo utilizador é reduzido a este valor. 0 desliga o histórico para todos. O histórico vive no separador do navegador e é limpo ao terminar a sessão.
admin-settings-key-ui-bar-mail-top-bar = Barra de ferramentas do correio
admin-settings-help-ui-bar-mail-top-bar = «pinned» mantém sempre visível a barra de ferramentas do correio com os controlos de disposição. «auto» oculta-a atrás de uma pega fina que a abre quando o utilizador aponta, toca ou navega até ela com a tecla Tab.
admin-settings-key-ui-bar-workspace-tabs = Separadores da área de trabalho
admin-settings-help-ui-bar-workspace-tabs = «pinned» mantém sempre visível a faixa de separadores da área de trabalho. «auto» mostra apenas uma pega fina com o nome do separador ativo até o utilizador a abrir.
admin-settings-key-ui-bar-mail-ribbon = Friso do correio
admin-settings-help-ui-bar-mail-ribbon = Para a disposição com friso. «pinned» mantém o friso aberto. «auto» mostra apenas os nomes dos separadores; um separador abre o friso sobre a lista de mensagens.
admin-settings-key-ui-bar-composer-ribbon = Friso do editor
admin-settings-help-ui-bar-composer-ribbon = Para todos os editores de mensagens. «pinned» mantém o friso do editor aberto. «auto» mostra apenas os nomes dos separadores; abrir um separador empurra o corpo da mensagem para baixo em vez de o tapar.
admin-settings-key-appearance-theme = Tema
admin-settings-help-appearance-theme = O tema de cores que os utilizadores veem até escolherem o seu. Bloqueá-lo impõe este tema a todos os utilizadores.
admin-settings-key-appearance-accent = Cor de destaque
admin-settings-help-appearance-accent = A cor de destaque do tema. Vazio significa a cor de destaque do próprio tema.
admin-settings-key-appearance-badge-color = Cor do contador de não lidas
admin-settings-help-appearance-badge-color = A cor dos contadores de não lidas. «Predefinição» mantém a cor do tema; «Destaque» segue a cor de destaque; accent-lighter e accent-darker usam a cor de destaque 20% mais clara ou mais escura, com o número a preto ou branco. Um bloqueio substitui a escolha da conta.
admin-settings-key-appearance-density = Densidade
admin-settings-help-appearance-density = O espaço ocupado pelas listas e controlos: compacta, confortável ou espaçosa.
admin-settings-key-appearance-font = Tipo de letra da interface
admin-settings-key-packages-allowed = Seguimento de encomendas permitido
admin-settings-help-packages-allowed = Permitir o seguimento de encomendas para as contas abrangidas. O fornecedor também tem de estar ativado em «Seguimento de encomendas» e cada utilizador tem de aderir. Desativar esta definição impede de imediato novas chamadas ao fornecedor.
admin-settings-help-appearance-font = Escolha um tipo de letra incluído para as contas sem preferência de tipo de letra ou bloqueie a escolha para todas as contas abrangidas. Os tipos de letra são carregados a partir deste servidor; não é feito nenhum pedido ao Google Fonts. «Predefinição» utiliza o tipo de letra do tema.
admin-settings-key-appearance-brand-name = Nome do produto
admin-settings-help-appearance-brand-name = O nome apresentado na página de início de sessão e no separador do navegador.
admin-settings-key-login-notice = Aviso de início de sessão
admin-settings-help-login-notice = Um texto curto apresentado na página de início de sessão, por exemplo um contacto de suporte. Deixe vazio para não apresentar nenhum.
admin-settings-key-mail-read-receipts = Confirmações de leitura
admin-settings-key-receipts-dsn-allowed = Pedidos de estado da entrega
admin-settings-help-receipts-dsn-allowed = Permitir que as contas peçam notificações SMTP do estado da entrega. Isto não pede nem prova que uma mensagem foi lida.
admin-settings-help-mail-read-receipts = O que acontece quando uma mensagem aberta pede uma confirmação de leitura: perguntar ao utilizador, nunca enviar ou enviar sempre.
admin-settings-key-notifications-enabled = Notificações de correio novo
admin-settings-help-notifications-enabled = Se os utilizadores recebem notificações de correio novo. Não altera as respetivas regras de notificação.
admin-settings-key-offline-retention-days = Idade da cache offline
admin-settings-help-offline-retention-days = Durante quantos dias um dispositivo guarda mensagens para utilização offline. 0 significa sem limite de idade.
admin-settings-key-offline-budget-mb = Tamanho da cache offline
admin-settings-help-offline-budget-mb = Quantos megabytes um dispositivo pode utilizar para correio offline. 0 significa sem cache offline.
admin-settings-key-assistant-enabled = Assistente de IA
admin-settings-help-assistant-enabled = Se os utilizadores veem o assistente de IA. O interruptor de implementação em «Assistente de IA» continua a ter precedência.
admin-settings-key-assist-profile = Perfil de fornecedor de IA
admin-settings-help-assist-profile = O id do perfil de fornecedor que serve estes utilizadores (Assistente de IA > Perfis de fornecedor). Vazio usa o endpoint da instalação. Um id de perfil que não existe desliga o assistente de IA para estes utilizadores.
admin-settings-key-upstream-default = Servidor de correio predefinido
admin-settings-help-upstream-default = O servidor de correio no qual um endereço inicia sessão quando nenhum domínio indica outro. A tabela de domínios tem precedência sobre este valor.
admin-settings-key-upstream-proxy-timeout-secs = Tempo limite do servidor de correio
admin-settings-help-upstream-proxy-timeout-secs = Quanto tempo pode demorar um pedido ao servidor de correio, em segundos.
admin-settings-key-signin-new-users = Novos utilizadores
admin-settings-help-signin-new-users = Quem pode criar uma conta no primeiro início de sessão: qualquer pessoa (aberto), só endereços adicionados antecipadamente (pré-aprovisionado), esses e utilizadores importados (aprovisionado) ou ninguém novo (fechado). As contas existentes nunca são afetadas. Alterado em «Política de início de sessão».
admin-settings-key-signin-new-users-mail = Início de sessão com palavra-passe: novos utilizadores
admin-settings-help-signin-new-users-mail = Regra para um novo utilizador de caixa de correio que inicia sessão com palavra-passe (IMAP, POP3, Exchange). «Herdar» usa «Novos utilizadores».
admin-settings-key-signin-new-users-sso = Início de sessão único: novos utilizadores
admin-settings-help-signin-new-users-sso = Regra para um novo utilizador que inicia sessão por início de sessão único ou cabeçalho de confiança. «Herdar» usa «Novos utilizadores».
admin-settings-key-signin-new-users-linked = Caixas ligadas: novos utilizadores
admin-settings-help-signin-new-users-linked = Regra para ligar uma caixa de correio que ainda não tem conta aqui, avaliada pelo domínio da própria caixa ligada. «Herdar» usa «Novos utilizadores».
admin-settings-key-signin-new-users-linked-imap = Caixas IMAP ligadas: novos utilizadores
admin-settings-help-signin-new-users-linked-imap = Regra apenas para caixas IMAP ligadas. «Herdar» usa «Caixas ligadas».
admin-settings-key-signin-new-users-linked-pop3 = Caixas POP3 ligadas: novos utilizadores
admin-settings-help-signin-new-users-linked-pop3 = Regra apenas para caixas POP3 ligadas. «Herdar» usa «Caixas ligadas».
admin-settings-key-signin-new-users-linked-ews = Caixas Exchange ligadas: novos utilizadores
admin-settings-help-signin-new-users-linked-ews = Regra apenas para caixas Exchange (EWS) ligadas. «Herdar» usa «Caixas ligadas».
admin-settings-key-signin-preprovision-ttl-days = Validade de utilizadores pré-adicionados (dias)
admin-settings-help-signin-preprovision-ttl-days = Durante quanto tempo um utilizador pendente adicionado antecipadamente continua válido quando não é indicada outra validade.
admin-settings-key-signin-preprovision-max-ttl-days = Validade máxima de utilizadores pré-adicionados (dias)
admin-settings-help-signin-preprovision-max-ttl-days = A validade mais longa que um administrador pode dar a um utilizador pendente adicionado antecipadamente.
admin-settings-key-signin-preprovision-domain-wide = Permitir entradas antecipadas para todo o domínio
admin-settings-help-signin-preprovision-domain-wide = Permite entradas que admitem qualquer pessoa de um domínio inteiro, até um limite de utilizações. Desativado por predefinição.
admin-settings-key-signin-preprovision-retention-days = Manter utilizadores pendentes expirados (dias)
admin-settings-help-signin-preprovision-retention-days = Durante quanto tempo um utilizador pendente expirado é mantido antes de ser removido.
admin-settings-key-signin-domain-mode = Domínios de início de sessão
admin-settings-help-signin-domain-mode = Se qualquer domínio pode iniciar sessão ou apenas os domínios listados. Alterado em «Política de início de sessão».
admin-settings-key-signin-refusal-detail = Mensagens de recusa
admin-settings-help-signin-refusal-detail = Se um início de sessão recusado indica o motivo (conta desativada, endereço não permitido) ou dá a mesma resposta que uma palavra-passe errada. Alterado em «Política de início de sessão».
admin-settings-key-signin-ldap-bind-precheck = Verificação LDAP antes do início de sessão
admin-settings-help-signin-ldap-bind-precheck = Verificar a palavra-passe no diretório antes do servidor de correio. Alterado em «Integrações», após um bind de teste.
admin-settings-key-twofa-pending-ttl-secs = Tempo limite do segundo fator
admin-settings-help-twofa-pending-ttl-secs = Quanto tempo o utilizador tem para introduzir o segundo fator após a palavra-passe, em segundos.
admin-settings-key-twofa-max-attempts = Tentativas do segundo fator
admin-settings-help-twofa-max-attempts = Quantos códigos de segundo fator errados são permitidos antes de o início de sessão recomeçar.
admin-settings-key-admin-session-idle-secs = Tempo limite de inatividade da consola
admin-settings-help-admin-session-idle-secs = Quanto tempo dura uma sessão da consola de administração sem pedidos, em segundos.
admin-settings-key-admin-session-absolute-secs = Limite da sessão da consola
admin-settings-help-admin-session-absolute-secs = A duração máxima de uma sessão da consola de administração, em segundos, ativa ou não.
admin-settings-key-admin-session-rotate-secs = Rotação do identificador da sessão da consola
admin-settings-help-admin-session-rotate-secs = De quantos em quantos segundos a consola de administração substitui o identificador da sessão enquanto está em uso (0 = apenas após uma confirmação reforçada). A rotação nunca prolonga os limites de inatividade ou absoluto.
admin-settings-key-passwd-policy-min-length = Comprimento mínimo da palavra-passe
admin-settings-help-passwd-policy-min-length = O número mínimo de carateres que uma nova palavra-passe pode ter.
admin-settings-key-passwd-policy-require-upper = Exigir uma letra maiúscula
admin-settings-help-passwd-policy-require-upper = Uma nova palavra-passe tem de conter uma letra maiúscula.
admin-settings-key-passwd-policy-require-lower = Exigir uma letra minúscula
admin-settings-help-passwd-policy-require-lower = Uma nova palavra-passe tem de conter uma letra minúscula.
admin-settings-key-passwd-policy-require-digit = Exigir um algarismo
admin-settings-help-passwd-policy-require-digit = Uma nova palavra-passe tem de conter um algarismo.
admin-settings-key-passwd-policy-require-symbol = Exigir um símbolo
admin-settings-help-passwd-policy-require-symbol = Uma nova palavra-passe tem de conter um caráter que não seja uma letra nem um algarismo.
admin-settings-key-limit-storage-bytes = Limite de armazenamento
admin-settings-help-limit-storage-bytes = No modo motor, o número máximo de bytes que um utilizador pode ocupar neste servidor: mensagens em cache mais carregamentos. Um carregamento que o ultrapassaria é recusado. No modo proxy não se aplica; aplica-se a quota do servidor de correio. 0 significa sem limite.
admin-settings-key-limit-send-per-day = Mensagens enviadas por dia
admin-settings-help-limit-send-per-day = O número máximo de mensagens que um utilizador pode enviar num dia. 0 significa sem limite.
admin-settings-key-limit-ai-calls-per-day = Chamadas ao assistente de IA por dia
admin-settings-help-limit-ai-calls-per-day = Destina-se a limitar os pedidos ao assistente de IA que um utilizador pode fazer num dia (0 para sem limite). O servidor ainda não aplica este limite, pelo que guardar um valor não tem efeito de momento.
admin-settings-key-quota-warn-thresholds = Níveis de aviso de utilização
admin-settings-help-quota-warn-thresholds = As percentagens de um limite a partir das quais os utilizadores são avisados, da mais baixa para a mais alta.
admin-settings-key-quota-warn-enabled = Avisos de utilização
admin-settings-help-quota-warn-enabled = Se os utilizadores são avisados quando se aproximam de um limite.
admin-settings-key-usage-retention-days = Histórico de utilização
admin-settings-help-usage-retention-days = Durante quantos dias são mantidas as contagens diárias de utilização.
admin-settings-key-assistant-rate-limit-per-min = Limite de pedidos do assistente de IA
admin-settings-help-assistant-rate-limit-per-min = O número máximo de pedidos ao assistente de IA por minuto para todo o servidor. 0 significa sem limite.
admin-settings-key-plugins-kv-max-key-bytes = Tamanho da chave de plugin
admin-settings-help-plugins-kv-max-key-bytes = O comprimento máximo de uma chave que um plugin pode armazenar, em bytes.
admin-settings-key-plugins-kv-max-value-bytes = Tamanho do valor de plugin
admin-settings-help-plugins-kv-max-value-bytes = O maior valor que um plugin pode armazenar numa chave, em bytes.
admin-settings-key-plugins-kv-max-total-bytes = Armazenamento de plugins
admin-settings-help-plugins-kv-max-total-bytes = O número máximo de bytes que um plugin pode armazenar no total.
admin-settings-key-plugins-kv-max-keys = Chaves de plugin
admin-settings-help-plugins-kv-max-keys = O número máximo de chaves que um plugin pode armazenar.
admin-settings-key-import-max-messages = Número de mensagens por importação
admin-settings-help-import-max-messages = O número máximo de mensagens que uma importação pode trazer.
admin-settings-key-import-max-message-bytes = Tamanho das mensagens importadas
admin-settings-help-import-max-message-bytes = A maior mensagem que uma importação aceita, em bytes.
admin-settings-key-webhooks-max-attempts = Tentativas de webhook
admin-settings-help-webhooks-max-attempts = Sem efeito: cada entrega de webhook é tentada 3 vezes, seja qual for este valor.
admin-settings-key-webhooks-timeout-secs = Tempo limite de webhook
admin-settings-help-webhooks-timeout-secs = Sem efeito: cada tentativa de entrega de webhook expira ao fim de 10 segundos, seja qual for este valor.
admin-settings-key-outbox-max-attempts = Tentativas de envio
admin-settings-help-outbox-max-attempts = Quantas vezes uma mensagem é entregue ao servidor de correio antes de ser comunicada como não enviada.
admin-settings-key-realtime-recheck-secs = Reverificação das atualizações em direto
admin-settings-help-realtime-recheck-secs = Com que frequência uma ligação de atualizações em direto aberta verifica se a sua sessão continua válida, em segundos.
admin-settings-key-privacy-open-tracking-retention-days = Histórico do rastreio de aberturas
admin-settings-help-privacy-open-tracking-retention-days = Durante quantos dias são mantidos os registos de rastreio de leitura.
admin-settings-key-privacy-open-tracking-unbound-ttl-hours = Tokens de rastreio não enviados
admin-settings-help-privacy-open-tracking-unbound-ttl-hours = Durante quantas horas um token de rastreio aguarda o envio da sua mensagem antes de ser eliminado.
admin-settings-key-masked-email-domain = Domínio dos endereços mascarados
admin-settings-help-masked-email-domain = O domínio sob o qual são criados os endereços mascarados. Deixe vazio para desativar os endereços mascarados.
admin-settings-key-abuse-report-address = Endereço para denúncias de abuso
admin-settings-help-abuse-report-address = Para onde são enviadas as denúncias de spam e abuso.
admin-settings-key-dlp-admin-address = Avisos de perda de dados
admin-settings-help-dlp-admin-address = Para onde são enviados os avisos de prevenção de perda de dados.
admin-settings-key-push-vapid-contact = Contacto push
admin-settings-help-push-vapid-contact = O contacto (mailto: ou https:) fornecido aos serviços push com cada notificação.
admin-settings-key-push-quiet-hours = Horas de silêncio push
admin-settings-help-push-quiet-hours = Horas (UTC) em que não é enviada nenhuma notificação push. Deixe vazio para nenhuma.
admin-settings-key-about-security-contact = Contacto de segurança
admin-settings-help-about-security-contact = O contacto em security.txt (mailto: ou https:).
admin-settings-key-about-security-policy-url = Política de segurança
admin-settings-help-about-security-policy-url = O endereço da sua política de segurança, listado em security.txt.
admin-settings-key-health-disk-free-min-percent = Mínimo de espaço livre em disco
admin-settings-help-health-disk-free-min-percent = A verificação de prontidão falha quando o espaço livre em disco desce abaixo desta percentagem.
admin-settings-key-metrics-rollup-days = Histórico de métricas
admin-settings-help-metrics-rollup-days = Durante quantos dias são mantidos os resumos horários de métricas.
admin-settings-key-metrics-persist-enabled = Manter estatísticas após reinícios
admin-settings-help-metrics-persist-enabled = Guardar as estatísticas de desempenho (velocidade do proxy de imagens, tempos de carregamento no navegador, contagens de limites de pedidos e de proteção de pedidos) na base de dados em cada intervalo e quando o servidor pára, para que os gráficos mantenham o histórico depois de um reinício. Nada identifica uma pessoa, um endereço ou uma mensagem. Desative para as manter apenas em memória.
admin-settings-key-metrics-persist-flush-seconds = Intervalo de gravação das estatísticas (segundos)
admin-settings-help-metrics-persist-flush-seconds = Com que frequência as estatísticas de desempenho são gravadas na base de dados (5 a 3600 segundos). Um servidor terminado sem aviso perde, no máximo, este intervalo.
admin-settings-key-metrics-dimensions-enabled = Dividir estatísticas por tipo de cliente e classe de dispositivo
admin-settings-help-metrics-dimensions-enabled = Guardar as estatísticas divididas por tipo de cliente (web) e classe de dispositivo (computador, telemóvel). Desative para guardar uma única linha combinada por métrica e minuto.
admin-settings-key-retention-metrics-minute-buckets-hours = Estatísticas por minuto mantidas (horas)
admin-settings-help-retention-metrics-minute-buckets-hours = Horas de estatísticas de desempenho por minuto mantidas antes de serem fundidas em linhas horárias (pelo menos 1).
admin-settings-key-retention-metrics-hour-buckets-days = Estatísticas por hora mantidas (dias)
admin-settings-help-retention-metrics-hour-buckets-days = Dias de estatísticas de desempenho por hora mantidos antes de serem fundidos em linhas diárias (pelo menos 1).
admin-settings-key-retention-metrics-day-buckets-days = Estatísticas por dia mantidas (dias)
admin-settings-help-retention-metrics-day-buckets-days = Dias de estatísticas de desempenho por dia mantidos antes de serem eliminados. 0 mantém-nos sem limite, o que faz a tabela crescer lentamente enquanto o servidor funcionar.
admin-settings-key-observability-client-timing-enabled = Tempos de carregamento no navegador
admin-settings-help-observability-client-timing-enabled = Recolher os tempos de carregamento de navegadores com sessão iniciada como histogramas agregados e anónimos. Nada identifica uma pessoa, sessão ou página. Desative para parar a recolha.
admin-settings-key-observability-client-timing-sample-rate-percent = Amostragem dos tempos de carregamento
admin-settings-help-observability-client-timing-sample-rate-percent = Percentagem de sessões de navegador que comunicam tempos de carregamento (1 a 100).
admin-settings-key-observability-client-timing-min-samples = Amostras mínimas dos tempos de carregamento
admin-settings-help-observability-client-timing-min-samples = A mediana e o percentil 95 dos tempos de carregamento ficam ocultos até o período ter pelo menos este número de amostras.
admin-settings-key-observability-client-timing-folder-loads = Tempos de carregamento de pastas
admin-settings-help-observability-client-timing-folder-loads = Mede quanto tempo uma pasta demora a mostrar a lista de mensagens, separando o que veio da cache do navegador do que veio da rede. Ativado por predefinição. Os utilizadores podem desativá-lo para si, salvo se esta definição estiver bloqueada. Requer os tempos de carregamento do navegador ativos.
admin-settings-key-observability-client-timing-message-loads = Tempos de carregamento de mensagens
admin-settings-help-observability-client-timing-message-loads = Mede quanto tempo uma mensagem demora a mostrar os cabeçalhos e o corpo limpo, separando a que estava em cache ou pré-carregada da que veio da rede. Ativado por predefinição. Os utilizadores podem desativá-lo para si, salvo se esta definição estiver bloqueada. Requer os tempos de carregamento do navegador ativos.
admin-settings-key-observability-client-enabled = Relatórios de erros do navegador
admin-settings-help-observability-client-enabled = Recolhe relatórios de erros da aplicação web (limites de erro, erros não tratados, pacotes que falham, erros de workers, violações de CSP) com stack traces limpas, mostrados em Observabilidade > Erros do navegador. Ativado por predefinição. Os relatórios não contêm conteúdo de mensagens, endereços, tokens, nomes de anexos nem parâmetros de URL. Desative para parar a recolha; os relatórios existentes expiram com a retenção.
admin-settings-key-observability-client-sample-rate = Amostragem dos relatórios de erros
admin-settings-help-observability-client-sample-rate = Fração de relatórios de erros que um navegador envia, de 0 a 1. Predefinição 1 (todos). Cada carregamento de página continua limitado pelo máximo por sessão.
admin-settings-key-observability-client-max-per-session = Relatórios de erros por carregamento
admin-settings-help-observability-client-max-per-session = Máximo de relatórios de erros que um carregamento de página pode enviar (1 a 1000). As repetições do mesmo erro em 60 segundos contam uma vez. Predefinição 20.
admin-settings-key-observability-client-include-account-hash = Incluir hash da conta nos relatórios de erros
admin-settings-help-observability-client-include-account-hash = Acrescenta aos relatórios de uma sessão iniciada um hash unidirecional com chave da conta, para distinguir relatórios da mesma conta sem a nomear. Desativado por predefinição. O hash muda quando a chave de privacidade roda.
admin-settings-key-observability-client-capture-console = Comunicar erros da consola
admin-settings-help-observability-client-capture-console = Comunica também chamadas a console.error, no máximo cinco por minuto por página. Desativado por predefinição porque as bibliotecas registam situações esperadas.
admin-settings-key-observability-client-capture-csp = Comunicar violações de CSP
admin-settings-help-observability-client-capture-csp = Comunica as violações da Content-Security-Policy detetadas pelo navegador, apenas com a diretiva e a origem bloqueadas. Ativado por predefinição.
admin-settings-key-observability-client-source-maps = Resolver stack traces com source maps
admin-settings-help-observability-client-source-maps = Resolve as posições do pacote nas stack traces para ficheiros de origem quando a versão incluiu source maps ocultos (compilada com MW_SOURCEMAP=hidden). Os mapas só são lidos pelo servidor e nunca servidos aos navegadores. Ativado por predefinição; sem mapas, mostram-se as frames em bruto.
admin-settings-key-observability-client-forward = Reencaminhar relatórios de erros
admin-settings-help-observability-client-forward = Envia também cada relatório limpo para o destino de erros configurado em MW_ERROR_FORWARD_URL. Desativado por predefinição. Sem destino configurado, nada é enviado.
admin-settings-key-retention-client-errors-event-days = Ocorrências de erros guardadas (dias)
admin-settings-help-retention-client-errors-event-days = Dias durante os quais uma ocorrência individual de erro do navegador (stack trace e tipo de navegador) é guardada. Predefinição 30. Um grupo é guardado mais tempo, ver a definição seguinte.
admin-settings-key-retention-client-errors-group-days = Grupos de erros guardados (dias)
admin-settings-help-retention-client-errors-group-days = Dias durante os quais um grupo de erros do navegador (nome, mensagem, contagens) é guardado depois de visto pela última vez. Predefinição 180. Nunca inferior à retenção das ocorrências.
admin-settings-key-privacy-error-reports = Enviar relatórios de erros
admin-settings-help-privacy-error-reports = Se um navegador envia um relatório de erro quando uma parte da aplicação falha. Ativado por predefinição. Âmbito global, de domínio e de utilizador: defina aqui a predefinição ou bloqueie-a; as pessoas podem desativá-la para si em Definições > Privacidade, salvo se estiver bloqueada.
admin-settings-key-diagnostics-retention-days = Histórico de diagnóstico
admin-settings-help-diagnostics-retention-days = Durante quantos dias são mantidas as execuções de diagnóstico.
admin-settings-key-data-export-link-hours = Prazo de transferência da exportação de dados
admin-settings-help-data-export-link-hours = Durante quantas horas uma exportação de dados pode ser transferida antes de ser eliminada.
admin-settings-key-dsr-enabled = Pedidos de dados
admin-settings-help-dsr-enabled = Se as pessoas podem submeter pedidos de dados (acesso, transferência, retificação, apagamento, limitação, oposição) nas Definições.
admin-settings-key-dsr-type-access = Aceitar pedidos de acesso
admin-settings-help-dsr-type-access = Se o tipo de pedido de acesso é oferecido aos utilizadores.
admin-settings-key-dsr-type-portability = Aceitar pedidos de transferência (cópia portátil)
admin-settings-help-dsr-type-portability = Se o tipo de pedido de transferência (cópia portátil) é oferecido aos utilizadores.
admin-settings-key-dsr-type-rectification = Aceitar pedidos de retificação
admin-settings-help-dsr-type-rectification = Se o tipo de pedido de retificação é oferecido aos utilizadores.
admin-settings-key-dsr-type-erasure = Aceitar pedidos de apagamento
admin-settings-help-dsr-type-erasure = Se o tipo de pedido de apagamento é oferecido aos utilizadores.
admin-settings-key-dsr-type-restriction = Aceitar pedidos de limitação
admin-settings-help-dsr-type-restriction = Se o tipo de pedido de limitação é oferecido aos utilizadores.
admin-settings-key-dsr-type-objection = Aceitar pedidos de oposição
admin-settings-help-dsr-type-objection = Se o tipo de pedido de oposição é oferecido aos utilizadores.
admin-settings-key-dsr-type-other = Aceitar outros pedidos
admin-settings-help-dsr-type-other = Se o tipo de pedido genérico é oferecido aos utilizadores.
admin-settings-key-dsr-approval-export = Aprovação de pedidos de acesso e transferência
admin-settings-help-dsr-approval-export = auto inicia a exportação quando o pedido é confirmado. admin aguarda a aprovação de um administrador.
admin-settings-key-dsr-approval-erasure = Aprovação de pedidos de apagamento
admin-settings-help-dsr-approval-erasure = auto agenda o apagamento quando o pedido é confirmado. admin aguarda a aprovação de um administrador.
admin-settings-key-dsr-approval-other = Tratamento de outros pedidos
admin-settings-help-dsr-approval-other = auto marca o pedido como em curso depois de confirmado. admin aguarda a aprovação de um administrador.
admin-settings-key-dsr-reauth-required = Reautenticação nos pedidos
admin-settings-help-dsr-reauth-required = Exige uma nova confirmação de identidade (palavra-passe e segundo fator, ou uma chave de acesso) para registar um pedido de exportação ou eliminação e para criar uma ligação de transferência.
admin-settings-key-dsr-confirmation-required = Mensagem de confirmação
admin-settings-help-dsr-confirmation-required = Enviar uma mensagem de confirmação com um código para a caixa de entrada de quem pede; o pedido só avança depois de o código ser introduzido.
admin-settings-key-dsr-admin-step-up = Confirmar de novo antes de aprovar
admin-settings-help-dsr-admin-step-up = Ativado (predefinição): um administrador que aprove um pedido de dados, execute um apagamento ou aprove em lote tem primeiro de confirmar que é ele (palavra-passe e segundo fator, ou uma chave de acesso). A confirmação dura cinco minutos. Desativado remove a verificação adicional; a decisão continua registada no histórico do pedido.
admin-settings-key-dsr-identity-verification-required = Passo de verificação de identidade
admin-settings-help-dsr-identity-verification-required = Um administrador tem de registar que a identidade de quem pede foi verificada antes de o pedido ser aprovado.
admin-settings-key-dsr-erasure-grace-days = Período de tolerância do apagamento
admin-settings-help-dsr-erasure-grace-days = Dias entre a aprovação e o apagamento. Quem pede pode cancelar durante este período. 0 executa o apagamento na passagem seguinte.
admin-settings-key-dsr-sla-days = Dias para responder a um pedido
admin-settings-help-dsr-sla-days = O número de dias entre a submissão e a data limite mostrada a utilizadores e administradores.
admin-settings-key-dsr-sla-max-extension-days = Prorrogação máxima
admin-settings-help-dsr-sla-max-extension-days = O máximo de dias que um administrador pode acrescentar à data limite de um pedido, com um motivo registado.
admin-settings-key-dsr-sla-reminder-days = Avisos de data limite
admin-settings-help-dsr-sla-reminder-days = Dias antes da data limite em que um pedido é assinalado como a vencer na fila.
admin-settings-key-dsr-export-mail-allowed = Correio nas exportações
admin-settings-help-dsr-export-mail-allowed = Permitir que quem pede inclua mensagens numa exportação. Só são incluídas as mensagens da cache deste servidor; o correio que fica no servidor de correio a montante não é incluído.
admin-settings-key-dsr-export-mail-format = Formato do correio nas exportações
admin-settings-help-dsr-export-mail-format = mbox escreve um ficheiro por pasta; eml escreve um ficheiro por mensagem.
admin-settings-key-dsr-export-include-settings = Exportação: definições
admin-settings-help-dsr-export-include-settings = Incluir definições numa exportação.
admin-settings-key-dsr-export-include-identities = Exportação: identidades
admin-settings-help-dsr-export-include-identities = Incluir identidades numa exportação.
admin-settings-key-dsr-export-include-contacts = Exportação: contactos
admin-settings-help-dsr-export-include-contacts = Incluir contactos numa exportação.
admin-settings-key-dsr-export-include-calendars = Exportação: calendários
admin-settings-help-dsr-export-include-calendars = Incluir calendários numa exportação.
admin-settings-key-dsr-export-include-notes = Exportação: notas
admin-settings-help-dsr-export-include-notes = Incluir notas numa exportação.
admin-settings-key-dsr-export-include-rules = Exportação: filtros e regras
admin-settings-help-dsr-export-include-rules = Incluir filtros e regras numa exportação.
admin-settings-key-dsr-export-include-sessions = Exportação: sessões, dispositivos e histórico de início de sessão
admin-settings-help-dsr-export-include-sessions = Incluir sessões, dispositivos e histórico de início de sessão numa exportação.
admin-settings-key-dsr-export-include-consent = Exportação: registos de consentimento
admin-settings-help-dsr-export-include-consent = Incluir registos de consentimento numa exportação.
admin-settings-key-dsr-export-include-audit = Exportação: entradas de auditoria sobre a pessoa
admin-settings-help-dsr-export-include-audit = Incluir entradas de auditoria sobre a pessoa numa exportação.
admin-settings-key-dsr-export-include-mailstate = Exportação: etiquetas, pesquisas guardadas e registos de envio
admin-settings-help-dsr-export-include-mailstate = Incluir etiquetas, pesquisas guardadas e registos de envio numa exportação.
admin-settings-key-dsr-export-include-tasks = Exportação: tarefas
admin-settings-help-dsr-export-include-tasks = Incluir tarefas numa exportação.
admin-settings-key-dsr-export-include-security = Exportação: registos de segurança
admin-settings-help-dsr-export-include-security = Incluir registos de segurança numa exportação.
admin-settings-key-dsr-export-include-integrations = Exportação: contas ligadas e webhooks
admin-settings-help-dsr-export-include-integrations = Incluir contas ligadas e webhooks numa exportação.
admin-settings-key-dsr-export-include-delegation = Exportação: delegações e caixas partilhadas
admin-settings-help-dsr-export-include-delegation = Incluir delegações e caixas partilhadas numa exportação.
admin-settings-key-dsr-export-include-usage = Exportação: registos de utilização e quota
admin-settings-help-dsr-export-include-usage = Incluir registos de utilização e quota numa exportação.
admin-settings-key-dsr-export-include-records = Exportação: restrições, regras de retenção e outros registos
admin-settings-help-dsr-export-include-records = Incluir restrições, regras de retenção e outros registos numa exportação.
admin-settings-key-dsr-export-max-megabytes = Limite de tamanho da exportação
admin-settings-help-dsr-export-max-megabytes = Maior exportação em megabytes. As secções que a excederiam ficam de fora e são listadas no manifesto.
admin-settings-key-dsr-export-format = Formatos da exportação
admin-settings-help-dsr-export-format = json escreve ficheiros JSON. jsonCsv escreve também ficheiros CSV para dados em lista.
admin-settings-key-dsr-export-encrypt = Cifrar exportações em repouso
admin-settings-help-dsr-export-encrypt = Guardar as exportações criadas cifradas com a chave do servidor até serem transferidas ou expirarem.
admin-settings-key-dsr-download-link-minutes = Validade da ligação de transferência
admin-settings-help-dsr-download-link-minutes = Minutos durante os quais uma ligação de transferência funciona depois de criada. A exportação em si é mantida durante o prazo de transferência de exportações de dados.
admin-settings-key-dsr-download-single-use = Ligação de transferência de uso único
admin-settings-help-dsr-download-single-use = Uma ligação de transferência deixa de funcionar depois de usada uma vez.
admin-settings-key-dsr-retention-completed-days = Retenção de pedidos concluídos
admin-settings-help-dsr-retention-completed-days = Dias durante os quais um pedido concluído e o seu histórico são mantidos antes de serem eliminados.
admin-settings-key-dsr-notify-admins = Registar novos pedidos para administradores
admin-settings-help-dsr-notify-admins = Registar cada novo pedido como evento de segurança no registo de auditoria, onde administradores e destinos de alertas o veem.
admin-settings-key-dsr-notify-requester = Mensagens de progresso a quem pede
admin-settings-help-dsr-notify-requester = Colocar uma mensagem na caixa de entrada de quem pede quando o estado de um pedido muda.
admin-settings-key-dsr-contact-name = Nome do contacto de proteção de dados
admin-settings-help-dsr-contact-name = Nome mostrado aos utilizadores na página de pedidos de dados.
admin-settings-key-dsr-contact-email = Endereço do contacto de proteção de dados
admin-settings-help-dsr-contact-email = Endereço de correio eletrónico mostrado aos utilizadores na página de pedidos de dados.
admin-settings-key-dsr-contact-url = Página do contacto de proteção de dados
admin-settings-help-dsr-contact-url = Ligação mostrada aos utilizadores na página de pedidos de dados.
admin-settings-key-dsr-on-behalf-allowed = Pedidos em nome de um utilizador
admin-settings-help-dsr-on-behalf-allowed = Permitir que um administrador submeta um pedido em nome de um utilizador, por exemplo um recebido por correio.
admin-settings-key-dsr-rate-limit-per-day = Pedidos por pessoa por dia
admin-settings-help-dsr-rate-limit-per-day = O máximo de pedidos que uma pessoa pode submeter em 24 horas.
admin-settings-key-dsr-legal-hold-subjects = Retenções legais
admin-settings-help-dsr-legal-hold-subjects = Endereços, ou entradas @domínio, cujo apagamento é bloqueado. Um pedido de apagamento para eles fica na fila como bloqueado até a entrada ser removida.
admin-settings-key-scrub-enabled = Anonimização de pessoas
admin-settings-help-scrub-enabled = Permite a ação Anonimizar pessoa e a anonimização que pode seguir-se a um apagamento. Desligada, nenhuma é executada.
admin-settings-key-scrub-pseudonym-algorithm = Comprimento do pseudónimo
admin-settings-help-scrub-pseudonym-algorithm = Como é feito o pseudónimo com chave que substitui um identificador: HMAC-SHA256 com a geração de chave atual, cortado em 16 ou 32 caracteres hexadecimais.
admin-settings-key-scrub-include-logs = Anonimizar ficheiros de registo
admin-settings-help-scrub-include-logs = Uma anonimização reescreve também o identificador nos ficheiros de registo rodados, incluindo os comprimidos.
admin-settings-key-scrub-auto-run-on-erasure = Anonimizar após apagamento
admin-settings-help-scrub-auto-run-on-erasure = Um apagamento concluído substitui também os identificadores da pessoa no histórico de auditoria e nos registos pelo pseudónimo. Desligado por omissão.
admin-settings-key-scrub-key-retention-days = Retenção da chave de pseudónimo
admin-settings-help-scrub-key-retention-days = Dias durante os quais uma chave de pseudónimo é mantida depois de rodada. 0 mantém-na. Depois de apagada, os pseudónimos antigos já não podem ser recalculados e as lápides feitas com a chave já não podem ser repetidas.
admin-settings-key-backup-propagate-erasure = Repetir apagamentos no restauro
admin-settings-help-backup-propagate-erasure = Um restauro repete as lápides de apagamento posteriores à cópia de segurança, para que as pessoas apagadas entretanto sejam removidas de novo.
admin-settings-key-backup-tombstone-retention-days = Retenção das lápides de apagamento
admin-settings-help-backup-tombstone-retention-days = Dias durante os quais uma lápide de apagamento é mantida. 0 mantém-nas para sempre.
admin-settings-key-dsr-text-intro = Introdução dos pedidos de dados
admin-settings-help-dsr-text-intro = Texto mostrado acima do formulário de pedido. Um valor por idioma.
admin-settings-key-dsr-text-confirmation = Texto da mensagem de confirmação
admin-settings-help-dsr-text-confirmation = Texto acrescentado à mensagem de confirmação. Um valor por idioma.
admin-settings-key-dsr-text-completion = Texto da mensagem de conclusão
admin-settings-help-dsr-text-completion = Texto acrescentado à mensagem enviada quando um pedido é concluído. Um valor por idioma.
admin-settings-key-compose-layout-default-font = Tipo de letra predefinido
admin-settings-help-compose-layout-default-font = Tipo de letra, tamanho e cor com que uma mensagem nova começa, como família|tamanho|#cor. Vazio usa o tipo de letra do tema.
admin-settings-key-compose-insert-max-inline-image-mb = Maior imagem no corpo (MB)
admin-settings-help-compose-insert-max-inline-image-mb = As imagens maiores do que isto não são colocadas no corpo da mensagem; podem ser anexadas. De 1 a 50.
admin-settings-key-compose-insert-image-resize-default = Tamanho predefinido das imagens
admin-settings-help-compose-insert-image-resize-default = O tamanho com que o diálogo Imagem de ficheiro começa: original, grande (1600 px) ou médio (1024 px).
admin-settings-key-compose-reply-to-show = Linha Reply-To
admin-settings-help-compose-reply-to-show = Se o editor mostra a linha Reply-To: só quando uma identidade ou a mensagem original tem uma, sempre ou nunca.
admin-settings-key-compose-reply-to-allow-override = Permitir alterar o Reply-To
admin-settings-help-compose-reply-to-allow-override = Quando desligado, usa-se o Reply-To da identidade como está e os utilizadores não o podem editar nem remover.
admin-settings-key-compose-sent-folder-mode = Cópia enviada: regra de pasta
admin-settings-help-compose-sent-folder-mode = Onde fica a cópia de uma mensagem enviada: a pasta Enviados normal, uma pasta fixa, por domínio do destinatário, por identidade ou por regras de assunto.
admin-settings-key-compose-sent-folder-fixed-id = Cópia enviada: pasta fixa
admin-settings-help-compose-sent-folder-fixed-id = Função ou identificador da pasta usada quando a regra é "pasta fixa".
admin-settings-key-compose-sent-folder-per-identity = Cópia enviada: pasta por identidade
admin-settings-help-compose-sent-folder-per-identity = Um par identidade=pasta por linha. Usado quando a regra é "por identidade".
admin-settings-key-compose-sent-folder-rules = Cópia enviada: regras
admin-settings-help-compose-sent-folder-rules = Uma regra por linha, domain:exemplo.pt=pasta ou subject:texto=pasta. Vence a primeira correspondência.
admin-settings-key-compose-sent-folder-skip-copy = Cópia enviada: não guardar
admin-settings-help-compose-sent-folder-skip-copy = Nunca guardar uma cópia da mensagem enviada. Um administrador pode forçar ligado ou desligado.
admin-settings-key-compose-headers-allow-auto-submitted = Permitir Auto-Submitted
admin-settings-help-compose-headers-allow-auto-submitted = Permite definir Auto-Submitted (RFC 3834) numa mensagem. Desligado por predefinição: indica a outros sistemas que não respondam.
admin-settings-key-compose-headers-allow-threading-edit = Permitir editar cabeçalhos de conversa
admin-settings-help-compose-headers-allow-threading-edit = Permite editar In-Reply-To e References, ou iniciar uma conversa nova a partir de uma resposta.
admin-settings-key-compose-headers-allow-custom = Permitir cabeçalhos personalizados
admin-settings-help-compose-headers-allow-custom = Permite aos utilizadores juntar cabeçalhos próprios (até 20, nomes validados, cabeçalhos protegidos recusados).
admin-settings-key-compose-headers-allow-return-receipt-to = Permitir Return-Receipt-To
admin-settings-help-compose-headers-allow-return-receipt-to = Permite pedir recibos com o cabeçalho antigo Return-Receipt-To. Desligado por predefinição.
admin-settings-key-compose-headers-forced = Cabeçalhos forçados
admin-settings-help-compose-headers-forced = Um par Nome=valor por linha, juntado a cada mensagem enviada do domínio e substituindo o valor do utilizador. Cabeçalhos protegidos são recusados.
admin-settings-key-mail-expiry-hide-expired = Mensagens expiradas
admin-settings-help-mail-expiry-hide-expired = O que fazer a uma mensagem cuja data Expires já passou: nada, mostrar esbatida ou sugerir arquivá-la.
admin-settings-key-mail-badge-headers = Emblemas de cabeçalhos
admin-settings-help-mail-badge-headers = Mostra no leitor um emblema para os cabeçalhos Expires, Reply-By, Sensitivity e Supersedes de uma mensagem.
admin-settings-key-compose-feature-family = Funcionalidades do editor
admin-settings-help-compose-feature-family = Ativa ou desativa um controlo do editor por identificador. Ativo por predefinição; bloqueie para impedir os utilizadores de o alterar.
admin-settings-key-compose-styles-max-custom = Estilos personalizados por utilizador
admin-settings-help-compose-styles-max-custom = O máximo de estilos personalizados que um utilizador pode guardar no editor. 0 desativa Criar estilo.
admin-settings-key-compose-styles-default-set = Conjunto de estilos
admin-settings-help-compose-styles-default-set = O aspeto da galeria de estilos do editor: predefinido, moderno, clássico ou compacto.
admin-settings-key-compose-styles-custom = Estilos personalizados
admin-settings-help-compose-styles-custom = Os estilos próprios de um utilizador, em JSON, escritos pela galeria de estilos. São definidos pelos utilizadores; não há nada a configurar aqui.
admin-settings-key-server-text-family = Textos do servidor
admin-settings-help-server-text-family = Texto que o servidor escreve no correio e nas notificações, por idioma e domínio.
admin-settings-cat-sieve = Filtros de correio
admin-settings-key-sieve-max-script-bytes = Tamanho máximo do script de filtro
admin-settings-help-sieve-max-script-bytes = Número máximo de bytes num único script de filtro Sieve.
admin-settings-key-sieve-max-scripts = Número máximo de scripts de filtro
admin-settings-help-sieve-max-scripts = Número máximo de scripts guardados por conta.
admin-settings-key-sieve-max-redirects = Número máximo de redirecionamentos
admin-settings-help-sieve-max-redirects = Número máximo de comandos de redirecionamento num script.
admin-settings-key-sieve-vacation-allowed = Ações de resposta automática nos filtros
admin-settings-help-sieve-vacation-allowed = Permitir que os scripts enviem respostas automáticas de ausência quando o back-end o suporta.
admin-settings-key-sieve-allowed-extensions = Extensões de filtro permitidas
admin-settings-help-sieve-allowed-extensions = Uma lista opcional de nomes de extensões Sieve em minúsculas. O back-end também tem de suportar cada extensão.
admin-settings-key-cap-sieve-raw-edit = Editar o código-fonte do script de filtro
admin-settings-help-cap-sieve-raw-edit = Permitir a edição em bruto de scripts Sieve para as contas selecionadas.
admin-settings-key-cap-sieve-forward-external = Reencaminhar para fora do domínio da conta
admin-settings-help-cap-sieve-forward-external = Permitir o reencaminhamento externo nos scripts. Guardar estes scripts também exige uma verificação recente.
admin-settings-key-session-max-concurrent = Sessões simultâneas
admin-settings-help-session-max-concurrent = Número máximo de sessões por conta. As sessões mais antigas são revogadas quando um novo início de sessão excede este limite.
admin-settings-key-session-idle-secs = Tempo limite de inatividade da sessão
admin-settings-help-session-idle-secs = Manter as sessões durante este número de segundos desde a utilização em primeiro plano (predefinição: sete dias). Abrir ou utilizar o correio renova o prazo; a consulta em segundo plano não o renova.
admin-settings-key-session-absolute-secs = Duração da sessão
admin-settings-help-session-absolute-secs = 0 permite sessões renováveis sem limite fixo. Defina 300–1296000 segundos para impor uma duração total; os limites de implementação diferentes de zero continuam a aplicar-se.
admin-settings-key-session-persist-across-restarts = Manter sessões entre reinícios
admin-settings-help-session-persist-across-restarts = Quando ativa, as sessões de correio, de aplicação e da consola continuam válidas depois de o servidor reiniciar. Quando desativada, todas as sessões terminam no arranque do servidor. Aplica-se no próximo arranque.
admin-settings-key-session-last-activity-flush-seconds = Intervalo de escrita da última atividade
admin-settings-help-session-last-activity-flush-seconds = A hora da última atividade de uma sessão é gravada no máximo com esta frequência, em segundos. Zero grava em todos os pedidos. Não altera os limites de inatividade nem absoluto. Aplica-se no próximo arranque.
admin-settings-key-server-shutdown-grace-seconds = Período de tolerância no encerramento
admin-settings-help-server-shutdown-grace-seconds = Durante quanto tempo um servidor que está a parar deixa os pedidos em curso terminar antes de fechar as ligações, em segundos. A variável MW_HTTP_SHUTDOWN_TIMEOUT_MS tem precedência. Aplica-se no próximo arranque.
admin-settings-key-server-http-max-connections = Máximo de ligações
admin-settings-help-server-http-max-connections = Ligações HTTP abertas que este processo do servidor aceita, incluindo WebSockets. Auto deriva o valor no arranque a partir do limite de ficheiros abertos e da memória, no mínimo 1024. Uma alteração aplica-se a novas ligações; as abertas mantêm-se. Nunca acima do limite de segurança de ficheiros abertos. Cada processo do servidor aplica-o separadamente. MW_HTTP_MAX_CONNECTIONS prevalece quando definida.
admin-settings-key-server-http-max-requests = Máximo de pedidos em simultâneo
admin-settings-help-server-http-max-requests = Pedidos em curso ao mesmo tempo, cada um até a resposta ser enviada. Auto: 64 por CPU ou 16 por ligação à base de dados, de 256 a 16384, limitado pela memória. Aumentar aplica-se de imediato; diminuir aplica-se à medida que os pedidos terminam, e nenhum é interrompido. Cada processo do servidor aplica-o separadamente. MW_HTTP_MAX_REQUESTS prevalece quando definida.
admin-settings-key-server-http-http2-max-streams = Fluxos HTTP/2 por ligação
admin-settings-help-server-http-http2-max-streams = Pedidos HTTP/2 que uma ligação pode executar ao mesmo tempo. Auto: um oitavo do limite de pedidos, de 32 a 100. Aplica-se a novas ligações. MW_HTTP2_MAX_STREAMS prevalece quando definida.
admin-settings-key-server-http-request-queue-ms = Espera por uma vaga
admin-settings-help-server-http-request-queue-ms = Quanto tempo um pedido espera por uma vaga quando o limite de pedidos é atingido, em milissegundos; depois recebe 503 com Retry-After. 0 recusa de imediato. Aplica-se de imediato. MW_HTTP_REQUEST_QUEUE_MS prevalece quando definida.
admin-settings-key-server-http-request-queue-max = Pedidos que podem esperar
admin-settings-help-server-http-request-queue-max = Pedidos que podem esperar por uma vaga ao mesmo tempo; os restantes são recusados de imediato. Auto: o limite de pedidos. Aplica-se de imediato. MW_HTTP_REQUEST_QUEUE_MAX prevalece quando definida.
admin-settings-key-server-http-adaptive-concurrency = Limite de pedidos adaptativo
admin-settings-help-server-http-adaptive-concurrency = Baixar o limite de pedidos enquanto os pedidos ficam mais lentos e voltar a subi-lo quando recuperam; nunca acima do limite de pedidos. Aplica-se de imediato. MW_HTTP_ADAPTIVE_CONCURRENCY prevalece quando definida.
admin-settings-key-server-http-adaptive-floor = Mínimo do limite adaptativo
admin-settings-help-server-http-adaptive-floor = O limite de pedidos mais baixo que o modo adaptativo pode definir. Auto: 256 ou 16 por CPU, o que for maior. Nunca acima do limite de pedidos.
admin-settings-key-server-http-raise-open-file-limit = Aumentar o limite de ficheiros abertos
admin-settings-help-server-http-raise-open-file-limit = No arranque, aumentar o limite flexível de ficheiros abertos até ao limite rígido (no máximo 1048576) quando o limite de ligações é Auto. O limite rígido nunca é alterado. É necessário reiniciar. MW_HTTP_RAISE_OPEN_FILES prevalece quando definida.
admin-settings-key-twofa-remember-days = Validade dos dispositivos memorizados
admin-settings-help-twofa-remember-days = Dias até um dispositivo memorizado ter de verificar novamente um segundo fator. Zero desativa esta funcionalidade.
admin-settings-key-twofa-passkeys-enabled = Permitir chaves de acesso
admin-settings-help-twofa-passkeys-enabled = Permitir chaves de acesso como fator de autenticação.
admin-settings-key-twofa-required = Exigir autenticação de dois fatores
admin-settings-help-twofa-required = Exigir um segundo fator registado antes de emitir uma sessão.
admin-settings-key-twofa-passkey-attachment = Tipo de autenticador da chave de acesso
admin-settings-help-twofa-passkey-attachment = any (predefinição): qualquer autenticador. platform: chaves de acesso guardadas no dispositivo (Windows Hello, Touch ID, bloqueio de ecrã do Android). cross-platform: chaves de segurança e telemóveis. É o navegador que o indica; o autenticador não o assina.
admin-settings-key-twofa-passkey-user-verification = Verificação do utilizador na chave de acesso
admin-settings-help-twofa-passkey-user-verification = required: a chave de acesso tem de verificar um PIN ou biometria quando é adicionada e em cada início de sessão; sem isso é recusada. preferred (predefinição) e discouraged só mudam o que é pedido ao navegador.
admin-settings-key-twofa-passkey-resident-key = Chaves de acesso detetáveis
admin-settings-help-twofa-passkey-resident-key = required: a credencial tem de ficar guardada no autenticador. discouraged (predefinição) ou preferred. No modo motor as chaves de acesso são sempre detetáveis, porque também iniciam sessão sem palavra-passe.
admin-settings-key-twofa-passkey-legacy = Chaves de acesso anteriores à política atual
admin-settings-help-twofa-passkey-legacy = allow (predefinição): uma chave de acesso antiga que não cumpre a política continua a funcionar e o utilizador é convidado a substituí-la. refuse: é recusada no início de sessão com uma mensagem; o utilizador entra com outro fator ou um código de recuperação.
admin-settings-key-twofa-last-factor-removal = Remover o último segundo fator
admin-settings-help-twofa-last-factor-removal = Quando remover uma chave de acesso ou aplicação de autenticação deixaria a conta sem nenhuma. allow (predefinição): é removida e o início de sessão passa a pedir só a palavra-passe. block: o utilizador tem de adicionar primeiro outro método de início de sessão (os códigos de recuperação não contam). Onde a autenticação de dois fatores é obrigatória, a última é sempre mantida.
admin-settings-key-privacy-remote-content = Conteúdo remoto
admin-settings-help-privacy-remote-content = Bloquear imagens, perguntar primeiro, utilizar o proxy ou carregar diretamente quando permitido.
admin-settings-key-privacy-trackers = Bloquear rastreadores
admin-settings-help-privacy-trackers = Bloquear imagens de rastreio de e-mail conhecidas.
admin-settings-key-privacy-clean-links = Limpar ligações
admin-settings-help-privacy-clean-links = Remover parâmetros de rastreio das ligações das mensagens.
admin-settings-key-privacy-max-bytes = Limite de imagens remotas
admin-settings-help-privacy-max-bytes = Número máximo de bytes obtidos para uma imagem remota.
admin-settings-key-privacy-cache-bytes = Cache de imagens remotas
admin-settings-help-privacy-cache-bytes = Número máximo de bytes mantidos na cache de imagens remotas.
admin-settings-key-privacy-rate-per-min = Ritmo de pedidos de imagens remotas
admin-settings-help-privacy-rate-per-min = Número máximo de obtenções de imagens remotas por conta e por minuto.
admin-settings-privacy-fetch-title = Obtenção de imagens remotas
admin-settings-privacy-fetch-help = Tempos limite, redirecionamentos e transferências em simultâneo das imagens que o servidor obtém para o leitor. Uma imagem que exceda um limite mostra um marcador de posição.
admin-settings-key-privacy-fetch-connect-timeout-ms = Tempo limite de ligação de imagens remotas
admin-settings-help-privacy-fetch-connect-timeout-ms = Milissegundos permitidos para abrir a ligação ao servidor da imagem, incluindo o handshake TLS. Predefinição 5000.
admin-settings-key-privacy-fetch-headers-timeout-ms = Tempo limite de resposta de imagens remotas
admin-settings-help-privacy-fetch-headers-timeout-ms = Milissegundos permitidos desde o início do pedido até o servidor da imagem responder com os cabeçalhos. Predefinição 10000.
admin-settings-key-privacy-fetch-idle-timeout-ms = Tempo limite de pausa de imagens remotas
admin-settings-help-privacy-fetch-idle-timeout-ms = Pausa máxima, em milissegundos, entre duas partes da transferência de uma imagem antes de esta ser interrompida. Predefinição 10000.
admin-settings-key-privacy-fetch-total-timeout-ms = Tempo limite total de imagens remotas
admin-settings-help-privacy-fetch-total-timeout-ms = Milissegundos permitidos para obter uma imagem, incluindo redirecionamentos. A espera na fila tem um prazo separado, para não consumir o tempo de rede antes do início da transferência. Predefinição 20000.
admin-settings-key-privacy-fetch-queue-timeout-ms = Tempo limite da fila de imagens remotas
admin-settings-help-privacy-fetch-queue-timeout-ms = Milissegundos máximos de espera por capacidade, além do prazo de transferência. A fila limitada suporta grandes conjuntos de pedidos autenticados, mantendo os limites de transferências e descodificação ativas. Predefinição 60000.
admin-settings-key-privacy-max-redirects = Redirecionamentos de imagens remotas
admin-settings-help-privacy-max-redirects = Redirecionamentos seguidos para uma imagem. Cada um é verificado com as mesmas regras de endereço do primeiro pedido. Predefinição 3.
admin-settings-key-privacy-max-concurrent-per-message = Transferências de imagens por mensagem
admin-settings-help-privacy-max-concurrent-per-message = Imagens de uma mensagem obtidas em simultâneo. As restantes aguardam uma vaga livre. Intervalo 1–128; predefinição 30.
admin-settings-key-privacy-max-concurrent-per-account = Transferências de imagens por conta
admin-settings-help-privacy-max-concurrent-per-account = Imagens obtidas em simultâneo para uma conta, em todas as mensagens abertas. Intervalo 1–256; predefinição 128.
admin-settings-key-privacy-allow-direct = Permitir imagens diretas
admin-settings-key-cap-remote-content-direct = Permissão de imagens diretas
admin-settings-help-cap-remote-content-direct = Permitir que esta conta selecione imagens diretas quando o servidor o permite.
admin-settings-help-privacy-allow-direct = Permitir o carregamento direto de imagens para as contas com a capacidade necessária.
admin-settings-key-logs-auth-retention-days = Retenção do histórico de autenticação
admin-settings-help-logs-auth-retention-days = Dias de metadados de autenticação mantidos, independentemente da identidade duradoura da conta.
admin-settings-key-logs-auth-max-entries = Limite de entradas do histórico de autenticação
admin-settings-help-logs-auth-max-entries = Número máximo de entradas mantidas. As falhas repetidas correspondentes num intervalo de um minuto partilham uma entrada.

admin-settings-key-reader-color-mode = Cores das mensagens
admin-settings-cat-reader = Apresentação das mensagens
admin-settings-key-mail-row-actions-mode = Ações rápidas da lista de mensagens
admin-settings-help-mail-row-actions-mode = Como aparecem as ações rápidas em cada linha de mensagem: abertas (sempre disponíveis, reveladas ao passar o rato ou com foco), ao passar o rato (três controlos e um botão Mais), ao clicar (um botão que os abre) ou desativadas (retiradas das linhas; o menu de contexto e a barra de ferramentas mantêm todas as ações). Passar o rato comporta-se como clicar em ecrãs táteis. Os utilizadores podem escolher o seu valor, exceto se um administrador o bloquear.
admin-settings-key-mail-quick-reply = Resposta rápida
admin-settings-help-mail-quick-reply = Oferecer um separador de resposta compacto com os destinatários já preenchidos. Desativado por predefinição; os utilizadores podem ativá-lo, exceto se um administrador o bloquear. As proteções normais de envio continuam a aplicar-se.
admin-settings-key-mail-request-read-receipt = Pedir confirmação de leitura por predefinição
admin-settings-help-mail-request-read-receipt = Iniciar as mensagens enviadas suportadas com o pedido de confirmação selecionado. Trata-se de uma predefinição de escrita, não de uma garantia de que o destinatário enviará uma confirmação.
admin-settings-help-reader-color-mode = «Automático» segue os temas escuros. Escolha a apresentação original, adaptativa ou invertida dentro da moldura isolada da mensagem.
admin-settings-key-reader-font-size = Tamanho do texto das mensagens
admin-settings-help-reader-font-size = Tamanho de leitura predefinido em píxeis, de 12 a 24.
admin-settings-key-reader-line-height = Altura de linha das mensagens
admin-settings-help-reader-line-height = Espaçamento entre linhas de leitura, de 1.2 a 2.2.
admin-settings-key-reader-content-width = Largura de leitura das mensagens
admin-settings-help-reader-content-width = Conteúdo da mensagem com largura confortável, larga ou em todo o painel.
admin-settings-key-reader-loading = Aspeto do carregamento das mensagens
admin-settings-help-reader-loading = Linhas de marcação de posição, um indicador de texto ou nenhum indicador visual. Os anúncios de acessibilidade continuam disponíveis.
admin-settings-key-reader-loading-delay-ms = Atraso do carregamento das mensagens
admin-settings-help-reader-loading-delay-ms = Atrasar apenas o indicador de carregamento, entre 0 e 1000 milissegundos. A apresentação da mensagem nunca é atrasada.
admin-settings-key-reader-zoom = Zoom das mensagens
admin-settings-help-reader-zoom = Zoom predefinido do corpo da mensagem em percentagem, de 50 a 500; o leitor usa o passo de zoom mais próximo. Só a mensagem muda de escala e a impressão usa 100%.
admin-settings-key-reader-attachments-collapsed = Barra de anexos recolhida
admin-settings-help-reader-attachments-collapsed = Define se a barra de anexos do leitor começa recolhida, mostrando apenas o número e o tamanho total. O último abrir ou fechar do utilizador é guardado aqui. Ativado por predefinição: a barra começa recolhida.

admin-settings-key-login-show-domain-hint = Mostrar o domínio preferido no início de sessão
admin-settings-help-login-show-domain-hint = Mostrar qual o domínio que aceita um nome de utilizador sem sufixo de e-mail. Oculto por predefinição. Isto só altera a sugestão; iniciar sessão com um nome de utilizador continua a funcionar.

admin-settings-key-signin-retry-cooldown-secs = Intervalo entre tentativas de início de sessão
admin-settings-help-signin-retry-cooldown-secs = Número mínimo de segundos entre tentativas de início de sessão com palavra-passe a partir de uma rede cliente. Predefinição 3; 0 desativa o intervalo. Os bloqueios por falhas existentes continuam a aplicar-se.

admin-settings-key-mail-quote-style = Estilo do cabeçalho de resposta e reencaminhamento
admin-settings-key-mail-external-recipient-warning = Aviso de destinatário externo
admin-settings-help-mail-external-recipient-warning = Desativado, avisar ou exigir confirmação no editor de mensagens. Abrange Para, Cc e Bcc. É uma salvaguarda do editor de mensagens, não uma restrição de entrega no servidor.
admin-settings-key-mail-trusted-recipient-domains = Domínios de destinatários fidedignos
admin-settings-help-mail-trusted-recipient-domains = Até 100 domínios de destinatários exatos. O domínio da identidade de envio selecionada também é considerado fidedigno. As entradas inválidas nunca concedem confiança. Bloqueie esta definição para impedir substituições pelos utilizadores.
admin-settings-help-mail-quote-style = Defina o estilo de cabeçalho para novas respostas e reencaminhamentos. Bloqueie esta definição para impor o estilo. Os rascunhos existentes conservam o texto.

admin-settings-key-signin-anti-bot-mode = Proteção contra bots no início de sessão
admin-settings-help-signin-anti-bot-mode = Verificação de prova de trabalho alojada localmente: desativada, caixa de correio, administração ou todos. Não é contactado nenhum serviço de verificação externo.
admin-settings-key-signin-anti-bot-difficulty = Trabalho de verificação no início de sessão
admin-settings-help-signin-anti-bot-difficulty = Contador máximo do resolvedor, 100–20000. Valores mais altos exigem mais trabalho do navegador; predefinição 2000.
admin-settings-key-signin-anti-bot-expiry-secs = Validade da verificação de início de sessão
admin-settings-help-signin-anti-bot-expiry-secs = Segundos durante os quais uma verificação de utilização única permanece válida, 60–600; predefinição 180. É necessária uma nova verificação após cada tentativa com credenciais.

admin-settings-key-attachments-preview-allowed = Permitir pré-visualizações de anexos
admin-settings-help-attachments-preview-allowed = Desative para impedir a apresentação de pré-visualizações de anexos; as transferências originais têm o seu próprio controlo.

admin-settings-key-attachments-download-allowed = Permitir a entrega dos anexos originais
admin-settings-help-attachments-download-allowed = Desativar também impede as pré-visualizações que exigem os bytes originais. As pré-visualizações no navegador não são uma proteção contra cópia.

admin-settings-key-attachments-max-bytes = Bytes máximos por anexo
admin-settings-help-attachments-max-bytes = Zero significa ilimitado. Aplica-se aos bytes originais entregues, também nos pedidos de intervalo.

admin-settings-key-attachments-allowed-extensions = Extensões de ficheiro permitidas
admin-settings-help-attachments-allowed-extensions = Matriz JSON de extensões em minúsculas sem ponto, como ["pdf","tar.gz"]. Vazio permite qualquer extensão; as regras de bloqueio prevalecem.

admin-settings-key-attachments-blocked-extensions = Extensões de ficheiro bloqueadas
admin-settings-help-attachments-blocked-extensions = Matriz JSON de extensões em minúsculas. Avaliadas em relação aos nomes de ficheiro MIME guardados, nunca ao nome no URL de transferência.

admin-settings-key-attachments-warn-extensions = Avisar para extensões de ficheiro
admin-settings-help-attachments-warn-extensions = Matriz JSON de extensões que exigem confirmação explícita antes da entrega do original.

admin-settings-key-attachments-allowed-mime-types = Tipos MIME permitidos
admin-settings-help-attachments-allowed-mime-types = Matriz JSON de tipos em minúsculas ou de carateres universais de nível superior, como ["image/*","application/pdf"]. Vazio permite qualquer tipo.

admin-settings-key-attachments-blocked-mime-types = Tipos MIME bloqueados
admin-settings-help-attachments-blocked-mime-types = Matriz JSON de tipos em minúsculas ou de carateres universais de nível superior. As regras de bloqueio têm precedência.

admin-settings-key-attachments-warn-mime-types = Avisar para tipos MIME
admin-settings-help-attachments-warn-mime-types = Matriz JSON de tipos em minúsculas ou de carateres universais de nível superior que exigem confirmação. Os metadados MIME não são deteção de malware.

admin-settings-cat-shortcuts = Atalhos de teclado
admin-settings-cat-time = Fusos horários
admin-settings-key-time-display-zone = Fuso horário de apresentação
admin-settings-help-time-display-zone = Fuso horário IANA, como Europe/Lisbon, ou local para seguir o dispositivo atual. As horas das mensagens continuam guardadas como os instantes originais.
admin-settings-key-time-comparison-zone = Fuso horário de comparação
admin-settings-help-time-comparison-zone = Segundo fuso horário IANA opcional para os auxiliares de mensagens e calendário. Deixe vazio para ocultar a comparação; nenhuma localização é inferida a partir de um endereço de e-mail.
admin-settings-key-time-show-helpers = Mostrar auxiliares de fuso horário
admin-settings-help-time-show-helpers = Mostrar comparações entre a hora local e a do fuso selecionado nas horas das mensagens e nos eventos do calendário. Os bloqueios de administrador podem impor esta escolha.
admin-settings-key-shortcuts-enabled = Ativar atalhos de teclado
admin-settings-help-shortcuts-enabled = Permitir os atalhos da aplicação. Os bloqueios podem desativá-los globalmente ou para um domínio. Os campos de texto e as caixas de diálogo modais mantêm o seu tratamento normal do teclado.
admin-settings-key-shortcuts-compose = Atalho de escrever
admin-settings-help-shortcuts-compose = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-archive = Atalho de arquivar
admin-settings-help-shortcuts-archive = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-reply = Atalho de responder
admin-settings-help-shortcuts-reply = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-reply-all = Atalho de responder a todos
admin-settings-help-shortcuts-reply-all = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-forward = Atalho de reencaminhar
admin-settings-help-shortcuts-forward = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-next = Atalho da mensagem seguinte
admin-settings-help-shortcuts-next = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-previous = Atalho da mensagem anterior
admin-settings-help-shortcuts-previous = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-search = Atalho de focar a pesquisa
admin-settings-help-shortcuts-search = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-refresh = Atalho de atualizar mensagens
admin-settings-help-shortcuts-refresh = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-settings = Atalho de abrir definições
admin-settings-help-shortcuts-settings = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-trash = Atalho de mover para o lixo
admin-settings-help-shortcuts-trash = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-mark-read = Atalho de marcar como lida
admin-settings-help-shortcuts-mark-read = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-mark-unread = Atalho de marcar como não lida
admin-settings-help-shortcuts-mark-unread = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-spam = Atalho de marcar como spam
admin-settings-help-shortcuts-spam = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-zoom-in = Atalho de ampliar mensagem
admin-settings-help-shortcuts-zoom-in = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-zoom-out = Atalho de reduzir mensagem
admin-settings-help-shortcuts-zoom-out = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-zoom-reset = Atalho de repor zoom da mensagem
admin-settings-help-shortcuts-zoom-reset = Utilize inherit para a predefinição selecionada, disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.
admin-settings-key-shortcuts-open-in-tab = Atalho de abrir a mensagem no seu próprio separador
admin-settings-help-shortcuts-open-in-tab = Utilize inherit para a predefinição selecionada (Shift+Enter), disabled para remover esta ação ou uma combinação como Ctrl+Shift+K. As combinações em conflito ou inválidas não são executadas.

admin-settings-key-notifications-push-allowed = Notificações push em segundo plano permitidas
admin-settings-help-notifications-push-allowed = Permitir que as notificações ativadas desta conta se registem e recebam push em segundo plano. A permissão do navegador continua a ser necessária.
admin-settings-key-offline-persistent-storage-allowed = Pedidos de armazenamento persistente no navegador permitidos
admin-settings-help-offline-persistent-storage-allowed = Permitir um pedido explícito para proteger os dados locais em cache contra a remoção automática pelo navegador. O navegador pode recusar; isto não concede a permissão automaticamente.

admin-settings-key-security-signin-mailbox-failure-limit = Limite de credenciais falhadas da caixa de correio
admin-settings-help-security-signin-mailbox-failure-limit = As credenciais rejeitadas a partir de um IP de origem dentro da janela de contagem desencadeiam um bloqueio temporário do início de sessão na caixa de correio. As falhas de rede e de configuração não contam.
admin-settings-key-security-signin-admin-failure-limit = Limite de credenciais falhadas de administrador
admin-settings-help-security-signin-admin-failure-limit = As credenciais de administrador rejeitadas a partir de um IP de origem desencadeiam um bloqueio temporário separado do início de sessão de administração. A sessão de administração curta e os requisitos de prova recente mantêm-se inalterados.
admin-settings-key-security-signin-failure-window-secs = Janela de contagem de credenciais falhadas
admin-settings-help-security-signin-failure-window-secs = Janela deslizante em segundos para rejeições de credenciais e MFA. Um início de sessão concluído com êxito repõe essa origem e essa área.
admin-settings-key-security-signin-lock-secs = Duração do bloqueio temporário do início de sessão
admin-settings-help-security-signin-lock-secs = Duração do bloqueio em segundos. As tentativas repetidas durante o bloqueio não prolongam a sua expiração original. As proibições manuais globais de IP são independentes.

admin-settings-key-security-signin-geo-scope = Âmbito da política de países no início de sessão
admin-settings-help-security-signin-geo-scope = Desativado por predefinição. Aplica-se apenas a novos inícios de sessão de caixa de correio, de administrador ou a todos. As sessões existentes não são revogadas. Verifique o diagnóstico da origem atual antes de ativar; sem uma base de dados GeoIP local utilizável, o início de sessão é recusado, a menos que a política de início de sessão sem base de dados esteja definida como permitir.
admin-settings-key-security-signin-geo-mode = Lista de países permitidos ou negados
admin-settings-help-security-signin-geo-mode = «Permitir» admite apenas os países listados; «negar» recusa os países listados. Os endereços desconhecidos utilizam a sua própria política explícita.
admin-settings-key-security-signin-geo-countries = Códigos de país do início de sessão
admin-settings-help-security-signin-geo-countries = Matriz JSON de códigos de país de duas letras maiúsculas, por exemplo ["PT", "GB"]. Utiliza apenas a base de dados local de países (Segurança > Base de dados de países, ou MW_GEOIP_DB); os endereços nunca são enviados para um serviço de localização.
admin-settings-key-security-signin-geo-unknown = Política para endereços de origem sem correspondência
admin-settings-help-security-signin-geo-unknown = Permitir ou negar endereços ausentes de uma base de dados local legível, endereços privados incluídos. Bases de dados em falta ou ilegíveis recusam sempre os inícios de sessão com a política ativa, mesmo quando os endereços desconhecidos são permitidos.

admin-settings-key-contacts-avatar-mode = Fotografias de contactos e avatares gerados
admin-settings-help-contacts-avatar-mode = Gerar iniciais localmente, ocultar avatares ou utilizar fotografias incorporadas dos livros de endereços de cada conta. Não são contactados URLs de fotografias remotas nem serviços de avatares externos. A política de utilizador e de domínio pode ser fixada por um administrador.
admin-settings-cat-contacts = Fotografias de contactos

admin-settings-key-reader-actions-reply = Posição da ação: Responder
admin-settings-help-reader-actions-reply = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-reply-all = Posição da ação: Responder a todos
admin-settings-help-reader-actions-reply-all = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-forward = Posição da ação: Reencaminhar
admin-settings-help-reader-actions-forward = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-edit-draft = Posição da ação: Editar rascunho
admin-settings-help-reader-actions-edit-draft = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-open-draft = Posição da ação: Abrir rascunho de resposta
admin-settings-help-reader-actions-open-draft = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-delete = Posição da ação: Eliminar
admin-settings-help-reader-actions-delete = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-archive = Posição da ação: Arquivar
admin-settings-help-reader-actions-archive = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-move = Posição da ação: Mover
admin-settings-help-reader-actions-move = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-conversation = Posição da ação: Ver conversa
admin-settings-help-reader-actions-conversation = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-links = Posição da ação: Rever ligações
admin-settings-help-reader-actions-links = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-attachments = Ver anexos em tabela
admin-settings-help-reader-actions-attachments = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-read = Posição da ação: Lida / não lida
admin-settings-help-reader-actions-read = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-flag = Posição da ação: Sinalizar / remover sinalizador
admin-settings-help-reader-actions-flag = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-pin = Posição da ação: Fixar / desafixar
admin-settings-help-reader-actions-pin = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-spam = Posição da ação: Marcar como spam
admin-settings-help-reader-actions-spam = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-security = Posição da ação: Modo de segurança
admin-settings-help-reader-actions-security = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-headers = Posição da ação: Cabeçalhos originais
admin-settings-help-reader-actions-headers = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-sweep = Posição da ação: Limpar mensagens do remetente
admin-settings-help-reader-actions-sweep = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-print = Posição da ação: Imprimir
admin-settings-help-reader-actions-print = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-export = Posição da ação: Exportar
admin-settings-help-reader-actions-export = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-properties = Posição da ação: Propriedades da mensagem
admin-settings-help-reader-actions-properties = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-zoom = Posição da ação: Zoom
admin-settings-help-reader-actions-zoom = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-search = Posição da ação: Pesquisa relacionada
admin-settings-help-reader-actions-search = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-colors = Posição da ação: Cores da mensagem
admin-settings-help-reader-actions-colors = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-save-sender = Posição da ação: Guardar remetente
admin-settings-help-reader-actions-save-sender = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-save-contacts = Posição da ação: Guardar contactos da mensagem
admin-settings-help-reader-actions-save-contacts = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-focus-focused = Posição da ação: Mover para Prioritárias
admin-settings-help-reader-actions-focus-focused = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-focus-other = Posição da ação: Mover para Outras
admin-settings-help-reader-actions-focus-other = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-not-spam = Posição da ação: Não é spam
admin-settings-help-reader-actions-not-spam = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-view-source = Posição da ação: Ver fonte da mensagem
admin-settings-help-reader-actions-view-source = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-create-filter = Posição da ação: Criar filtro
admin-settings-help-reader-actions-create-filter = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-actions-block-sender = Posição da ação: Bloquear remetente
admin-settings-help-reader-actions-block-sender = Escolha barra de ferramentas, menu Mais ou oculta. Continuam a aplicar-se as restrições das funcionalidades, permissões e contexto da mensagem. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-reader-action-style = Friso de ações da mensagem
admin-settings-help-reader-action-style = Os ícones compactos são a predefinição. Escolha etiquetas para ícones com texto visível; ambos mantêm os nomes das ações e as dicas com o tema. Suporta bloqueios de política globais, de domínio e de utilizador.
admin-settings-key-nextcloud-sync-interval-secs = Intervalo de atualização automática do Nextcloud
admin-settings-help-nextcloud-sync-interval-secs = Segundos entre atualizações das coleções em segundo plano para as contas associadas com o motor nativo. Zero significa apenas manual; os valores positivos têm um mínimo de sessenta segundos. As falhas aumentam o intervalo. Não é tentado nenhum início de sessão em segundo plano.
admin-settings-key-mail-folder-role-inbox = Mapeamento da pasta Caixa de entrada
admin-settings-help-mail-folder-role-inbox = Null utiliza a deteção automática. Utilize um objeto com o caminho exato para predefinições partilhadas ou um objeto com o ID de uma caixa de correio própria para uma conta. Destinos em falta ou em conflito desativam esta função; aplicam-se os bloqueios de administrador.
admin-settings-key-mail-folder-role-drafts = Mapeamento da pasta Rascunhos
admin-settings-help-mail-folder-role-drafts = Null utiliza a deteção automática. Utilize um objeto com o caminho exato para predefinições partilhadas ou um objeto com o ID de uma caixa de correio própria para uma conta. Destinos em falta ou em conflito desativam esta função; aplicam-se os bloqueios de administrador.
admin-settings-key-mail-folder-role-sent = Mapeamento da pasta Enviados
admin-settings-help-mail-folder-role-sent = Null utiliza a deteção automática. Utilize um objeto com o caminho exato para predefinições partilhadas ou um objeto com o ID de uma caixa de correio própria para uma conta. Destinos em falta ou em conflito desativam esta função; aplicam-se os bloqueios de administrador.
admin-settings-key-mail-folder-role-trash = Mapeamento da pasta Lixo
admin-settings-help-mail-folder-role-trash = Null utiliza a deteção automática. Utilize um objeto com o caminho exato para predefinições partilhadas ou um objeto com o ID de uma caixa de correio própria para uma conta. Destinos em falta ou em conflito desativam esta função; aplicam-se os bloqueios de administrador.
admin-settings-key-mail-folder-role-junk = Mapeamento da pasta Correio indesejado
admin-settings-help-mail-folder-role-junk = Null utiliza a deteção automática. Utilize um objeto com o caminho exato para predefinições partilhadas ou um objeto com o ID de uma caixa de correio própria para uma conta. Destinos em falta ou em conflito desativam esta função; aplicam-se os bloqueios de administrador.
admin-settings-key-mail-folder-role-archive = Mapeamento da pasta Arquivo
admin-settings-help-mail-folder-role-archive = Null utiliza a deteção automática. Utilize um objeto com o caminho exato para predefinições partilhadas ou um objeto com o ID de uma caixa de correio própria para uma conta. Destinos em falta ou em conflito desativam esta função; aplicam-se os bloqueios de administrador.

admin-settings-key-mail-request-delivery-receipt = Pedir notificações de entrega por predefinição
admin-settings-help-mail-request-delivery-receipt = Selecionar notificações de entrega para as novas mensagens quando a conta suporta SMTP DSN. O bloqueio controla esta predefinição guardada; receipts.dsnAllowed determina separadamente se os pedidos são permitidos. A entrega não prova a leitura.

admin-settings-key-security-signin-geo-enforce-sessions = Aplicar a política de países às sessões existentes
admin-settings-help-security-signin-geo-enforce-sessions = Desativado por predefinição. Aplicar o âmbito configurado da política de países do início de sessão aos pedidos autenticados, ao acesso nativo por bearer e ao conteúdo assinado do leitor. Os clientes bloqueados continuam a poder terminar sessão. Os fluxos já abertos são verificados quando voltam a ligar-se; isto não termina as ligações existentes.

admin-settings-key-security-protection-rate-mode = Orçamentos agregados de pedidos
admin-settings-help-security-protection-rate-mode = Desativado por predefinição. «Observe» regista o esgotamento do orçamento sem recusar; «enforce» devolve um 429 temporário. Os limites de concorrência dos protocolos existentes mantêm-se independentes.
admin-settings-key-security-protection-adaptive-mode = Proteção adaptativa de pedidos
admin-settings-help-security-protection-adaptive-mode = Desativado por predefinição. «Observe» regista anomalias tipificadas explicáveis e as ações propostas; «enforce» aplica limitações ou bloqueios temporários delimitados. É uma política determinística de contadores, não um classificador de IA.
admin-settings-key-security-protection-client-requests = Pedidos por cliente e por janela
admin-settings-help-security-protection-client-requests = Pedidos por período a partir de um endereço sem sessão iniciada, e todos os pedidos de início de sessão. Um pedido com uma sessão válida de correio ou de administração usa o seu próprio limite, maior. Zero desativa este limite.
admin-settings-key-security-protection-account-requests = Pedidos por conta e por janela
admin-settings-help-security-protection-account-requests = Pedidos por período para uma caixa de correio com sessão iniciada, em todas as suas sessões, dispositivos e endereços. Mantido acima do limite anónimo, para que o uso com sessão tenha mais margem. Zero desativa este limite.
admin-settings-key-rate-limit-diagnostics-burst = Diagnósticos de seguida
admin-settings-help-rate-limit-diagnostics-burst = Execuções de diagnóstico e verificações de backends que uma sessão de administrador pode iniciar de seguida. Iniciar uma verificação que já está a decorrer devolve essa verificação sem contar outra vez.
admin-settings-key-rate-limit-diagnostics-per-minute = Diagnósticos por minuto
admin-settings-help-rate-limit-diagnostics-per-minute = Execuções de diagnóstico e verificações de backends por minuto que uma sessão de administrador recupera.
admin-settings-key-security-protection-admin-requests = Pedidos de administrador por janela
admin-settings-help-security-protection-admin-requests = Pedidos por período para um administrador com sessão iniciada. Mantido acima do limite anónimo. Zero desativa este limite.
admin-settings-key-security-protection-rate-window-secs = Janela do orçamento de pedidos (segundos)
admin-settings-help-security-protection-rate-window-secs = Intervalo fixo do orçamento de pedidos. A rejeição de carga por capacidade e as respostas comuns de não encontrado não são prova adaptativa.
admin-settings-key-security-protection-adaptive-clients = Observar clientes para a proteção adaptativa
admin-settings-help-security-protection-adaptive-clients = Ativar esta dimensão de sujeito quando o modo adaptativo está ativo. As contas e os administradores só são contabilizados depois de a sua identidade ser verificada.
admin-settings-key-security-protection-adaptive-accounts = Observar contas para a proteção adaptativa
admin-settings-help-security-protection-adaptive-accounts = Ativar esta dimensão de sujeito quando o modo adaptativo está ativo. As contas e os administradores só são contabilizados depois de a sua identidade ser verificada.
admin-settings-key-security-protection-adaptive-admins = Observar administradores para a proteção adaptativa
admin-settings-help-security-protection-adaptive-admins = Ativar esta dimensão de sujeito quando o modo adaptativo está ativo. As contas e os administradores só são contabilizados depois de a sua identidade ser verificada.
admin-settings-key-security-protection-short-window-secs = Janela curta de anomalias (segundos)
admin-settings-help-security-protection-short-window-secs = Janela de observação deslizante. As janelas longas suportam de horas até trinta dias; o arredondamento por buckets pode reter, no máximo, um sexagésimo quarto adicional de uma janela.
admin-settings-key-security-protection-short-minimum-samples = Amostras mínimas da proporção curta
admin-settings-help-security-protection-short-minimum-samples = Número mínimo de pedidos normais e anómalos observados antes de se aplicar o acionador por proporção. O limiar absoluto de anomalias é independente deste mínimo.
admin-settings-key-security-protection-short-absolute-anomalies = Orçamento absoluto curto de anomalias
admin-settings-help-security-protection-short-absolute-anomalies = Acionar quando se acumula este número de anomalias selecionadas, mesmo quando os pedidos normais diluem a proporção. Zero desativa este acionador.
admin-settings-key-security-protection-short-ratio-percent = Proporção curta de anomalias (percentagem)
admin-settings-help-security-protection-short-ratio-percent = Acionar quando as anomalias selecionadas atingem esta percentagem após o número mínimo de amostras. Basta o acionador absoluto ou o acionador por proporção. Zero desativa este acionador.
admin-settings-key-security-protection-long-window-secs = Janela longa de anomalias (segundos)
admin-settings-help-security-protection-long-window-secs = Janela de observação deslizante. As janelas longas suportam de horas até trinta dias; o arredondamento por buckets pode reter, no máximo, um sexagésimo quarto adicional de uma janela.
admin-settings-key-security-protection-long-minimum-samples = Amostras mínimas da proporção longa
admin-settings-help-security-protection-long-minimum-samples = Número mínimo de pedidos normais e anómalos observados antes de se aplicar o acionador por proporção. O limiar absoluto de anomalias é independente deste mínimo.
admin-settings-key-security-protection-long-absolute-anomalies = Orçamento absoluto longo de anomalias
admin-settings-help-security-protection-long-absolute-anomalies = Acionar quando se acumula este número de anomalias selecionadas, mesmo quando os pedidos normais diluem a proporção. Zero desativa este acionador.
admin-settings-key-security-protection-long-ratio-percent = Proporção longa de anomalias (percentagem)
admin-settings-help-security-protection-long-ratio-percent = Acionar quando as anomalias selecionadas atingem esta percentagem após o número mínimo de amostras. Basta o acionador absoluto ou o acionador por proporção. Zero desativa este acionador.
admin-settings-key-security-protection-normal-cap-per-bucket = Limite da base normal por bucket
admin-settings-help-security-protection-normal-cap-per-bucket = Limitar a base normal aprendida em cada bucket da janela deslizante. Os orçamentos absolutos de anomalias independentes impedem que o enchimento ilimitado com pedidos válidos oculte abusos.
admin-settings-key-security-protection-signals = Sinais de prova adaptativa
admin-settings-help-security-protection-signals = Selecione observações fidedignas de pedidos malformados, demasiado grandes, credenciais rejeitadas, permissões negadas, prazo do corpo excedido ou, opcionalmente, rotas de administração inexistentes. A sondagem de rotas de administração exclui as respostas de entidade não encontrada e os recursos estáticos; códigos de estado genéricos, recusas por capacidade e cadeias de user-agent não comprovam abuso.
admin-settings-key-security-protection-throttle-secs = Limitação temporária inicial (segundos)
admin-settings-help-security-protection-throttle-secs = A primeira ultrapassagem do limiar inicia um prazo de limitação fixo. Os pedidos durante esse prazo não o prolongam.
admin-settings-key-security-protection-block-secs = Bloqueio temporário agravado (segundos)
admin-settings-help-security-protection-block-secs = Uma ultrapassagem posterior do limiar antes da recuperação pode agravar-se para este bloqueio delimitado. Não é criado nenhum bloqueio permanente de conta.
admin-settings-key-security-protection-decay-secs = Intervalo de recuperação sem atividade (segundos)
admin-settings-help-security-protection-decay-secs = Após este intervalo sem anomalias e a expiração da ação atual, o agravamento regressa à fase inicial. A prova acumulada expira de acordo com as janelas configuradas.
admin-settings-key-security-protection-exempt-clients = Endereços e redes de clientes isentos
admin-settings-help-security-protection-exempt-clients = Endereços IP exatos ou redes CIDR que isentam apenas a dimensão de cliente. Os limites de contas verificadas continuam a aplicar-se. Utilize deliberadamente para redes NAT partilhadas; os endereços reencaminhados só são considerados fidedignos através dos proxies configurados.
admin-settings-key-security-protection-exempt-accounts = IDs de contas verificadas isentas
admin-settings-help-security-protection-exempt-accounts = IDs exatos de contas de caixa de correio verificados pelo servidor que isentam apenas a sua dimensão de conta, nunca a dimensão de cliente de origem. Os endereços de e-mail e os parâmetros de conta fornecidos pelo chamador não constituem prova de identidade.
admin-settings-key-security-protection-exempt-admins = IDs de administradores isentos
admin-settings-help-security-protection-exempt-admins = IDs exatos de administradores autenticados que isentam apenas a sua dimensão de administrador. Os bloqueios existentes por falhas de início de sessão e os prazos estritos das sessões de administrador mantêm-se inalterados.
admin-settings-key-security-protection-storage-failure = Política para falhas do armazenamento de aplicação
admin-settings-help-security-protection-storage-failure = «Closed» recusa o trabalho protegido quando não é possível verificar um orçamento de aplicação ativado. «Open» permite-o temporariamente com um aviso operacional delimitado. As falhas em modo só de observação nunca impõem uma ação de aplicação.
admin-settings-key-security-admin-probe-enabled = Proteção contra sondagem
admin-settings-help-security-admin-probe-enabled = Contar, por rede de cliente (endereço IPv4, /64 IPv6), os pedidos que procuram a consola de administração, abrandar uma origem que continua e depois bloqueá-la. Erros de escrita e marcadores antigos ficam dentro da tolerância. Altera-se em Segurança > Proteção adaptativa.
admin-settings-key-security-admin-probe-grace-allowance = Tolerância (falhas por janela)
admin-settings-help-security-admin-probe-grace-allowance = Falhas ignoradas por janela. A pontuação diminui continuamente a este ritmo por janela.
admin-settings-key-security-admin-probe-window-secs = Janela de tolerância (segundos)
admin-settings-help-security-admin-probe-window-secs = A janela a que a tolerância se aplica.
admin-settings-key-security-admin-probe-block-after = Falhas acima da tolerância antes de bloquear
admin-settings-help-security-admin-probe-block-after = Falhas acima da tolerância que iniciam um bloqueio. As falhas intermédias são respondidas após o atraso de contenção.
admin-settings-key-security-admin-probe-tarpit-delay-ms = Atraso de contenção (ms)
admin-settings-help-security-admin-probe-tarpit-delay-ms = Atraso acrescentado a cada falha contada acima da tolerância. 0 desliga a contenção. Os outros pedidos nunca são atrasados.
admin-settings-key-security-admin-probe-block-secs = Primeiro bloqueio (segundos)
admin-settings-help-security-admin-probe-block-secs = Duração do primeiro bloqueio. Uma origem bloqueada recebe a mesma resposta em todos os caminhos.
admin-settings-key-security-admin-probe-max-block-secs = Bloqueio mais longo (segundos)
admin-settings-help-security-admin-probe-max-block-secs = Um bloqueio repetido duplica a duração anterior, até este limite.
admin-settings-key-security-admin-probe-repeat-window-secs = Janela de repetição (segundos)
admin-settings-help-security-admin-probe-repeat-window-secs = Um bloqueio que começa até este tempo depois do fim do anterior conta como repetição.
admin-settings-key-security-admin-probe-block-status = Estado da resposta de bloqueio
admin-settings-help-security-admin-probe-block-status = Estado HTTP enviado a uma origem bloqueada, com Retry-After: 429 ou 403.
admin-settings-key-security-admin-probe-signals = Falhas contadas
admin-settings-help-security-admin-probe-signals = probe-path, slug-guess (um 404 à profundidade do caminho da consola), admin-signin-failed e admin-unauthenticated.
admin-settings-key-security-admin-probe-probe-paths = Caminhos de sondagem
admin-settings-help-security-admin-probe-probe-paths = Caminhos que os scanners pedem, como /wp-admin ou /.env. Um caminho que contenha um deles em segmentos completos conta como falha. O caminho da própria consola nunca conta.
admin-settings-key-security-admin-probe-allowlist = Redes nunca bloqueadas
admin-settings-help-security-admin-probe-allowlist = Endereços IP ou redes CIDR (escritório, VPN) que nunca são contados nem bloqueados.
admin-settings-key-security-admin-probe-audit-ip = Endereço de origem no registo de auditoria
admin-settings-help-security-admin-probe-audit-ip = masked mostra IPv4 /24 e IPv6 /48; full mostra o endereço. A linha do fail2ban tem o endereço completo apenas quando «Endereços IP nos registos» está em Completo.
admin-settings-key-security-admin-probe-fail2ban-log = Linha de registo fail2ban ao bloquear
admin-settings-help-security-admin-probe-fail2ban-log = Escrever uma linha mailwoman[admin-probe] com rhost=<endereço> quando uma origem é bloqueada.

admin-settings-key-appearance-custom-css-enabled = Permitir CSS de aspeto pessoal
admin-settings-help-appearance-custom-css-enabled = Permitir estilos visuais restritos na área de trabalho do proprietário. Desativado por predefinição; os bloqueios de aspeto impostos à caixa de correio suspendem estes estilos.
admin-settings-key-appearance-custom-js-enabled = Permitir scripts de aspeto pessoal
admin-settings-help-appearance-custom-js-enabled = Permitir scripts isolados que só podem pedir alterações de aspeto. Desativado por predefinição; os scripts não conseguem aceder ao correio, aos dados da conta nem ao DOM da aplicação.

admin-settings-key-mail-modifier-selection = Seleção de mensagens com teclas modificadoras
admin-settings-help-mail-modifier-selection = Permitir a seleção de intervalos com Ctrl, Command e Shift. Bloqueie este valor para o impor; os controlos de seleção visíveis continuam disponíveis.
admin-settings-key-mail-drag-to-folder = Arrastar mensagens para pastas
admin-settings-help-mail-drag-to-folder = Permitir arrastar mensagens da conta para pastas reais. Isto não concede permissão de escrita na caixa de correio; o servidor continua a autorizar cada movimentação.

admin-settings-key-admin-allow-last-superadmin-loss = Permitir perder o último Super admin
admin-settings-help-admin-allow-last-superadmin-loss = Desativado por predefinição. Ativar isto permite que alterações posteriores removam o último acesso de Super admin. Um Super admin completo tem de confirmar a consequência com uma autenticação recente.
admin-settings-last-superadmin-title = Permitir perder todo o acesso de Super admin?
admin-settings-last-superadmin-body = Alterações posteriores às contas podem deixar ninguém capaz de administrar esta implementação. A recuperação exigiria administração local da implementação. Escreva ALLOW LAST SUPERADMIN LOSS para ativar esta exceção.
admin-settings-last-superadmin-confirm = Permitir a perda de acesso

admin-settings-key-mail-folder-counts = Contagens das pastas
admin-settings-help-mail-folder-counts = Escolha ocultas, não lidas, não lidas apenas quando existirem, total ou ambas as contagens junto às pastas. Defina predefinições globais, de domínio ou de utilizador e bloqueie a escolha quando necessário. Aplica-se a todas as caixas de correio associadas de uma conta.
admin-settings-key-mail-folder-count-scope = Pastas com contagens
admin-settings-help-mail-folder-count-scope = Todas as pastas, ou apenas as pastas principais (Caixa de entrada, Rascunhos, Enviados, Arquivo, Lixo eletrónico, Reciclagem, Caixa de saída e outras pastas de utilização especial). Só com as pastas principais, as pastas personalizadas e as respetivas subpastas não mostram contagem. Aplica-se a todas as caixas de correio associadas de uma conta.
admin-settings-key-mail-compact-folder-badges = Contadores compactos nas pastas secundárias
admin-settings-help-mail-compact-folder-badges = Mostrar contadores mais pequenos fora da Caixa de entrada. Os utilizadores podem escolher o seu próprio tamanho, exceto se esta definição estiver bloqueada.
admin-settings-key-mail-focused-inbox = Caixa de entrada destacada
admin-settings-help-mail-focused-inbox = Dividir a Caixa de entrada nos separadores Destaques e Outras; as newsletters e os remetentes automáticos vão para Outras. Desativada por predefinição. Os utilizadores podem ativá-la ou desativá-la em Definições > Pastas e barra lateral, exceto se esta definição estiver bloqueada.
admin-settings-key-mail-account-unread-badge = Contagem de não lidas junto ao nome da caixa de correio
admin-settings-help-mail-account-unread-badge = Mostrar a contagem de mensagens não lidas da Caixa de entrada junto ao endereço ou alcunha com sessão iniciada na barra lateral. Desativado por predefinição. As contagens das outras caixas de correio no menu de caixas de correio são sempre mostradas. Aplica-se a todas as caixas de correio associadas de uma conta.

admin-settings-key-privacy-remote-image-downloads = Transferências manuais de imagens remotas
admin-settings-key-privacy-remote-images-toast = Notificação de carregamento de imagens
admin-settings-help-privacy-remote-images-toast = Mostrar uma notificação no leitor enquanto as imagens remotas de uma mensagem carregam através do proxy de privacidade, e indicar quando carregaram ou quantas não foi possível carregar. Ativado por predefinição. Só altera o que o leitor mostra; as imagens que carregam continuam a ser decididas pela política de conteúdo remoto.
admin-settings-help-privacy-remote-image-downloads = Permitir a transferência explícita de uma imagem referenciada pela mensagem própria através do proxy de privacidade protegido. Desativado por predefinição; isto nunca abre diretamente o URL externo.
admin-settings-key-privacy-sessions-show-linked-origin = Origem de caixas associadas nas sessões
admin-settings-help-privacy-sessions-show-linked-origin = Como Definições > Segurança > Sessões identifica a conta de onde vem uma sessão de Acesso a caixa de correio associada: o endereço completo, o endereço com a primeira parte do nome ocultada, ou nada. O valor só é mostrado ao dono das sessões, nunca a outros utilizadores. Predefinição: endereço completo.
admin-settings-key-mail-resume-tabs = Retomar separadores da área de trabalho
admin-settings-help-mail-resume-tabs = Restaurar as referências dos separadores da conta após recarregar. Desativar isto limpa o registo local da área de trabalho sem eliminar rascunhos.

admin-settings-key-metrics-default-range-seconds = Intervalo predefinido do histórico de pedidos
admin-settings-help-metrics-default-range-seconds = Segundos apresentados quando um pedido de histórico não especifica um intervalo. Limitado pela retenção e pelo intervalo máximo.
admin-settings-key-metrics-max-range-seconds = Intervalo máximo do histórico de pedidos
admin-settings-help-metrics-max-range-seconds = Número máximo de segundos por consulta de histórico. A retenção continua a ser um limite adicional.

admin-settings-key-contacts-favorites-first = Favoritos primeiro nas sugestões
admin-settings-help-contacts-favorites-first = Listar os contactos favoritos antes das restantes correspondências nas sugestões de destinatários. Só a ordem muda; nenhuma sugestão é ocultada. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-save-from-message-enabled = Guardar contactos de uma mensagem
admin-settings-help-contacts-save-from-message-enabled = Oferecer Guardar contactos desta mensagem nos menus de mensagens. Desativado, o item fica oculto. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-save-from-message-default-scope = Contactos selecionados ao guardar de uma mensagem
admin-settings-help-contacts-save-from-message-default-scope = Que participantes vêm selecionados na janela Guardar contactos: só o remetente, o remetente e o Responder para, ou todos. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-save-from-message-skip-automated = Ignorar remetentes automáticos ao guardar contactos
admin-settings-help-contacts-save-from-message-skip-automated = Deixar de fora os endereços no-reply, de notificações e de devolução na janela Guardar contactos, a não ser que sejam selecionados manualmente. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-save-from-message-add-note = Nota nos contactos guardados de uma mensagem
admin-settings-help-contacts-save-from-message-add-note = Adicionar a nota "Guardado de uma mensagem em <data>" aos contactos guardados de uma mensagem. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-save-from-message-default-book = Livro de endereços dos contactos guardados de uma mensagem
admin-settings-help-contacts-save-from-message-default-book = O id do livro de endereços que recebe os contactos guardados de uma mensagem; "default" usa o livro de endereços predefinido. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-save-sender-enabled = Guardar remetente como contacto
admin-settings-help-contacts-save-sender-enabled = Oferecer o item de um clique Guardar remetente como contacto nos menus de mensagens. Desativado, o item fica oculto. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-save-sender-use-reply-to = Guardar o Responder para de remetentes de listas
admin-settings-help-contacts-save-sender-use-reply-to = Guardar o endereço Responder para em vez de De quando o remetente é uma lista de correio ou um endereço de notificações. As substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-contacts-sender-icons = Ícones de remetente incluídos
admin-settings-help-contacts-sender-icons = Mostrar ícones incluídos localmente para domínios de remetente reconhecidos, com iniciais geradas para os restantes. As fotografias de contactos têm prioridade. Os ícones não verificam a identidade do remetente. Não é contactado nenhum serviço de logótipos externo; as substituições de utilizador e de domínio podem ser bloqueadas.
admin-settings-key-mail-brand-avatars = Logótipos de marcas junto a remetentes verificados
admin-settings-help-mail-brand-avatars = Mostrar um logótipo de marca incluído localmente junto ao remetente quando o domínio do remetente, ou um subdomínio dele, pertence a uma marca conhecida. Veja a definição de autenticação abaixo para saber quando uma verificação falhada ou em falta o oculta. Nenhum logótipo é obtido do remetente nem de um serviço de logótipos.
admin-settings-key-mail-brand-avatars-require-auth = Autenticação necessária para logótipos de marcas
admin-settings-help-mail-brand-avatars-require-auth = never: mostrar o logótipo sempre que o domínio corresponde. known-failure (predefinição): mostrar, a menos que o resultado DKIM ou DMARC em cache da mensagem seja uma falha; as mensagens ainda não verificadas mantêm o logótipo. always: mostrar apenas após um DMARC alinhado aprovado com DKIM para o domínio da própria marca. As substituições de utilizador e de domínio podem ser bloqueadas.

admin-settings-key-mail-draft-save-mode = Modo de gravação de rascunhos da conta
admin-settings-help-mail-draft-save-mode = Guardar após uma pausa na escrita, periodicamente ou apenas a pedido. A gravação exige uma pasta Rascunhos suportada no servidor de origem; as escritas incertas nunca são repetidas automaticamente.
admin-settings-key-mail-save-empty-drafts = Guardar rascunhos vazios
admin-settings-help-mail-save-empty-drafts = Guarda automaticamente rascunhos vazios ou que contenham apenas uma assinatura.
admin-settings-key-mail-draft-debounce-ms = Pausa na escrita de rascunhos (milissegundos)
admin-settings-help-mail-draft-debounce-ms = Aguardar 500 a 10000 milissegundos após a edição antes de guardar no modo em tempo real.
admin-settings-key-mail-draft-interval-secs = Intervalo de gravação de rascunhos (segundos)
admin-settings-help-mail-draft-interval-secs = Guardar os rascunhos editados a cada 5 a 3600 segundos no modo periódico. Os rascunhos sem alterações não são escritos novamente.

admin-settings-key-login-remember-signins = Memorizar endereços de inícios de sessão bem-sucedidos
admin-settings-help-login-remember-signins = Manter neste dispositivo até dez nomes de utilizador ou endereços de e-mail utilizados com êxito, para a lista pendente de início de sessão. Nunca guarda palavras-passe nem sessões. Desativar remove os endereços guardados deste servidor quando um dispositivo voltar a carregar a página de início de sessão ou concluir um início de sessão; não controla o preenchimento automático do próprio navegador.
admin-settings-key-login-show-remembered-hint = Mostrar explicação dos endereços guardados
admin-settings-help-login-show-remembered-hint = Mostrar texto explicativo na lista pendente de inícios de sessão anteriores. Oculto por predefinição. Só se aplica quando a memorização de inícios de sessão bem-sucedidos está ativada.

admin-settings-key-mail-show-from = Mostrar o campo De no editor de mensagens
admin-settings-help-mail-show-from = Mostrar o campo De por predefinição nos novos editores de mensagens. Os utilizadores podem mostrá-lo para uma mensagem; só os endereços autorizados podem enviar.
admin-settings-key-accounts-linking-enabled = Permitir contas de caixa de correio associadas
admin-settings-help-accounts-linking-enabled = Desativado por predefinição. A desativação global bloqueia todo o acesso associado; ambas as contas também têm de cumprir a política do respetivo domínio e conta. A associação exige uma autenticação real da conta secundária e uma prova recente da conta principal.
admin-settings-key-accounts-use-linked = Utilizar caixas de correio associadas
admin-settings-help-accounts-use-linked = Exclusão voluntária do utilizador do acesso associado. Não pode substituir a desativação administrativa. Os dados da caixa de correio são preservados quando o acesso é desativado.
admin-settings-key-accounts-max-linked = Número máximo de caixas de correio associadas
admin-settings-help-accounts-max-linked = Número máximo de caixas de correio secundárias verificadas por identidade principal, de 1 a 16. Predefinição 5.

admin-settings-key-privacy-strip-mailer-headers = Remover cabeçalhos do cliente de correio enviados
admin-settings-help-privacy-strip-mailer-headers = Remover X-Mailer, User-Agent e X-MimeOLE de nível superior das mensagens SMTP e EWS nativas. As mensagens anexadas e os conteúdos dos relatórios permanecem intactos. Os envios através do proxy JMAP do servidor de origem não estão abrangidos.
admin-settings-key-accounts-store-linked-credentials = Manter o acesso das caixas de correio associadas
admin-settings-help-accounts-store-linked-credentials = Guardar selada no servidor a palavra-passe de cada caixa de correio associada, para que o acesso se renove sozinho entre sessões e reinícios. Nunca é guardada para contas de acesso zero nem para caixas de correio com verificação em dois passos. Desativar apaga as palavras-passe guardadas; as associações passam a renovar-se iniciando sessão novamente. Ativado por predefinição.
admin-settings-key-images-trusted-hosts = Origens de imagens de confiança
admin-settings-help-images-trusted-hosts = Até 100 origens de imagens, e os seus subdomínios, cujas imagens remotas carregam sem autorização por mensagem quando o conteúdo remoto está em perguntar. Nunca anula o modo bloquear; uma origem bloqueada continua bloqueada.
admin-settings-key-images-blocked-hosts = Origens de imagens bloqueadas
admin-settings-help-images-blocked-hosts = Até 100 origens de imagens, e os seus subdomínios, cujas imagens remotas nunca carregam, em qualquer modo. Prevalece sobre as origens de confiança e sobre qualquer autorização.
admin-settings-key-links-trusted-domains = Domínios de ligações de confiança
admin-settings-help-links-trusted-domains = Até 100 domínios exatos cujas ligações abrem em Rever ligações sem o passo de destino. Sem caracteres universais, esquemas, portas nem endereços IP. As ligações em HTTP simples são sempre revistas. Bloqueie esta definição para impedir que os utilizadores alterem a lista.
admin-settings-key-links-trusted-subdomains = Confiar nos subdomínios dos domínios de ligações de confiança
admin-settings-help-links-trusted-subdomains = Desligado: só o domínio exato é de confiança. Ligado: os nomes terminados em .<domínio> também são de confiança. A correspondência é feita por etiquetas completas, pelo que example.com nunca confia em evilexample.com.
admin-settings-key-cap-compose-rich-text = Composição com formatação
admin-settings-help-cap-compose-rich-text = Se os utilizadores podem escrever mensagens formatadas (HTML). Desligado envia apenas texto simples.
admin-settings-key-cap-compose-attachments = Anexos em mensagens novas
admin-settings-help-cap-compose-attachments = Se os utilizadores podem anexar ficheiros às mensagens que escrevem. Imagens no corpo da mensagem não contam.
admin-settings-key-cap-compose-share-links = Ligações de partilha para ficheiros grandes
admin-settings-help-cap-compose-share-links = Se os utilizadores podem enviar um ficheiro grande como ligação de partilha do Nextcloud em vez de anexo.
admin-settings-key-cap-compose-scheduled-send = Envio agendado
admin-settings-help-cap-compose-scheduled-send = Se os utilizadores podem agendar o envio de uma mensagem para mais tarde.
admin-settings-key-cap-compose-read-receipts = Pedir confirmação de leitura
admin-settings-help-cap-compose-read-receipts = Se os utilizadores podem pedir aos destinatários uma confirmação de leitura.
admin-settings-key-cap-signatures = Assinaturas
admin-settings-help-cap-signatures = Se os utilizadores podem criar e editar as suas assinaturas.
admin-settings-key-cap-identities = Identidades de envio
admin-settings-help-cap-identities = Se os utilizadores podem adicionar e editar as identidades com que enviam.
admin-settings-key-cap-keys = Chaves OpenPGP e S/MIME
admin-settings-help-cap-keys = Se os utilizadores têm o módulo Chaves e podem assinar e cifrar mensagens.
admin-settings-key-cap-links-trusted = Editar domínios de ligações de confiança
admin-settings-help-cap-links-trusted = Se os utilizadores podem alterar a sua lista de domínios de ligações de confiança. A lista do administrador continua a aplicar-se.
admin-settings-key-cap-zoom = Zoom do leitor
admin-settings-help-cap-zoom = Se os utilizadores podem ampliar o leitor de mensagens.
admin-settings-key-cap-mail-focused-inbox = Caixa de entrada Prioritária
admin-settings-help-cap-mail-focused-inbox = Se os utilizadores podem ativar os separadores Prioritária e Outras.
admin-settings-key-cap-views-events = Vista Eventos
admin-settings-help-cap-views-events = Se os utilizadores têm a vista Eventos das mensagens de calendário.
admin-settings-key-cap-views-attachments = Vista Anexos
admin-settings-help-cap-views-attachments = Se os utilizadores têm a vista Anexos. As mensagens continuam acessíveis pela pesquisa.
admin-settings-key-cap-search-operators = Operadores de pesquisa
admin-settings-help-cap-search-operators = Se os utilizadores podem pesquisar com operadores como from:, subject: ou has:attachment.
admin-settings-key-cap-saved-searches = Pesquisas guardadas
admin-settings-help-cap-saved-searches = Se os utilizadores podem guardar pesquisas.
admin-settings-key-cap-vacation = Resposta automática de férias
admin-settings-help-cap-vacation = Se os utilizadores podem definir uma resposta automática de férias.
admin-settings-key-cap-labels = Etiquetas
admin-settings-help-cap-labels = Se os utilizadores podem pôr etiquetas nas mensagens.
admin-settings-key-cap-snooze = Adiar
admin-settings-help-cap-snooze = Se os utilizadores podem adiar mensagens. Terminar um adiamento continua possível.
admin-settings-key-cap-follow-up = Lembretes de seguimento
admin-settings-help-cap-follow-up = Se os utilizadores podem definir lembretes de seguimento. Remover um continua possível.
admin-settings-key-cap-masked = Endereços mascarados
admin-settings-help-cap-masked = Se os utilizadores podem criar e gerir endereços mascarados.
admin-settings-key-cap-directory = Pesquisa no diretório
admin-settings-help-cap-directory = Se os utilizadores podem pesquisar o diretório da organização.
admin-settings-key-cap-mcp = Acesso MCP
admin-settings-help-cap-mcp = Se as chaves e tokens do utilizador podem usar o ponto de acesso MCP.
admin-settings-key-cap-appearance-custom = Personalização da aparência
admin-settings-help-cap-appearance-custom = Se os utilizadores podem alterar o tema, o destaque, as cores personalizadas e dos contadores, a densidade e o tipo de letra. Desligado mantém a aparência do administrador.
admin-settings-key-cap-appearance-custom-code = CSS e scripts personalizados
admin-settings-help-cap-appearance-custom-code = Se os utilizadores podem guardar o seu CSS e scripts de aparência. Os interruptores da implementação em Aparência continuam a aplicar-se acima deste.
admin-settings-key-cap-avatars = Avatares das caixas de correio
admin-settings-help-cap-avatars = Se os utilizadores podem alterar os avatares das caixas de correio.
admin-settings-key-cap-shortcuts = Atalhos de teclado personalizados
admin-settings-help-cap-shortcuts = Se os utilizadores podem alterar os atalhos de teclado. Os atalhos predefinidos continuam a funcionar.
admin-settings-key-cap-analytics = Análise de utilização
admin-settings-help-cap-analytics = Se é pedido aos utilizadores consentimento de análise e se podem enviar eventos de utilização.
admin-settings-key-cap-apps-native = Aplicações para computador e telemóvel
admin-settings-help-cap-apps-native = Se os utilizadores podem usar as aplicações para computador e telemóvel.
admin-settings-key-access-protocols = Protocolos de acesso ao correio
admin-settings-help-access-protocols = Com que protocolos de servidor de correio estes utilizadores podem entrar: imap, pop3, ews. Entradas através de um servidor JMAP seguem esse servidor.
admin-settings-key-limit-linked-mailboxes = Caixas ligadas por utilizador
admin-settings-help-limit-linked-mailboxes = Quantas caixas de correio um utilizador pode ligar, abaixo do máximo do servidor. 0 significa que só se aplica o máximo do servidor.

admin-settings-key-login-show-account-help-notice = Mostrar ajuda da conta no início de sessão
admin-settings-help-login-show-account-help-notice = Mostra uma breve explicação após uma tentativa de início de sessão sem sucesso. Oculta por predefinição; não revela se uma conta existe ou está desativada.

admin-settings-key-appearance-leetspeak = Estilo de texto leetspeak
admin-settings-help-appearance-leetspeak = Apresenta os textos da interface e a leitura das mensagens em leetspeak. O texto original e editável não é alterado. Os utilizadores podem escolher texto normal, salvo se esta definição estiver bloqueada.

admin-settings-key-mail-cache-enabled = Ativar cache da sessão
admin-settings-help-mail-cache-enabled = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-mailboxes = Guardar listas de mensagens das pastas
admin-settings-help-mail-cache-mailboxes = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-messages = Guardar mensagens abertas
admin-settings-help-mail-cache-messages = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-fresh-seconds = Intervalo de atualização (segundos)
admin-settings-help-mail-cache-fresh-seconds = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-max-age-seconds = Idade máxima da cache (segundos)
admin-settings-help-mail-cache-max-age-seconds = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-max-entries = Máximo de entradas em cache
admin-settings-help-mail-cache-max-entries = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-max-bytes = Limite de memória (bytes)
admin-settings-help-mail-cache-max-bytes = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-prefetch-enabled = Ativar pré-carregamento especulativo
admin-settings-help-mail-cache-prefetch-enabled = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-hover-enabled = Pré-carregar ao apontar para uma pasta
admin-settings-help-mail-cache-hover-enabled = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-focus-enabled = Pré-carregar quando uma pasta recebe foco do teclado
admin-settings-help-mail-cache-focus-enabled = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-dwell-ms = Atraso do ponteiro e foco (milissegundos)
admin-settings-help-mail-cache-dwell-ms = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-idle-enabled = Pré-carregar pastas durante períodos de inatividade
admin-settings-help-mail-cache-idle-enabled = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-idle-delay-ms = Atraso de inatividade (milissegundos)
admin-settings-help-mail-cache-idle-delay-ms = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-max-concurrency = Máximo de pré-carregamentos simultâneos
admin-settings-help-mail-cache-max-concurrency = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-max-queued = Máximo de pré-carregamentos em espera
admin-settings-help-mail-cache-max-queued = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-preload-messages = Permitir pré-carregamento de corpos de mensagens
admin-settings-help-mail-cache-preload-messages = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-excluded-folders = Pastas excluídas do pré-carregamento
admin-settings-help-mail-cache-excluded-folders = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
admin-settings-key-mail-cache-refresh-on-open = Atualizar conteúdo em cache ao abrir
admin-settings-help-mail-cache-refresh-on-open = Atualizar conteúdo em cache ao abrir
admin-settings-key-mail-templates-enabled = Modelos de resposta
admin-settings-help-mail-templates-enabled = Ative modelos pessoais e partilhados de texto simples no editor. Os utilizadores podem desativar esta opção se não estiver bloqueada.
admin-settings-key-mail-templates-allow-personal = Permitir modelos pessoais
admin-settings-help-mail-templates-allow-personal = Permita que os utilizadores criem modelos de resposta pessoais. Os modelos partilhados são geridos pelos administradores.
admin-settings-key-mail-templates-shared = Modelos de resposta partilhados
admin-settings-help-mail-templates-shared = Gira respostas reutilizáveis de texto simples para este âmbito. Os modelos nunca definem destinatários nem enviam mensagens.
admin-settings-key-mail-templates-personal = Modelos de resposta pessoais
admin-settings-help-mail-templates-personal = Respostas pessoais reutilizáveis de texto simples. Criar ou editar exige que os modelos de resposta e os modelos pessoais estejam ativos.
admin-settings-key-mail-compose-window = Janela do editor
admin-settings-help-mail-compose-window = Abra rascunhos num separador ou numa janela separada. Janelas bloqueadas abrem num separador.
admin-settings-key-mail-reply-copy-to-original = Manter respostas na pasta original
admin-settings-help-mail-reply-copy-to-original = Guarde uma cópia da resposta enviada na pasta da mensagem original quando suportado.
admin-settings-key-mail-compose-check-invalid-recipients = Verificar destinatários inválidos antes de enviar
admin-settings-help-mail-compose-check-invalid-recipients = O que acontece quando se envia para um endereço inválido: permitir, avisar, avisar e lembrar a escolha, ou recusar.
admin-settings-key-mail-compose-check-missing-attachment = Verificar anexo em falta antes de enviar
admin-settings-help-mail-compose-check-missing-attachment = O que acontece quando o texto menciona um anexo mas não há nenhum: permitir, avisar, avisar e lembrar a escolha, ou recusar.
admin-settings-key-mail-compose-check-empty-subject = Verificar assunto vazio antes de enviar
admin-settings-help-mail-compose-check-empty-subject = O que acontece quando a mensagem não tem assunto: permitir, avisar, avisar e lembrar a escolha, ou recusar.
admin-settings-key-mail-compose-auto-chip-recipients = Concluir automaticamente os destinatários escritos
admin-settings-help-mail-compose-auto-chip-recipients = Transforma um endereço escrito num destinatário quando é seguido de espaço, vírgula ou ponto e vírgula.
admin-settings-key-mail-compose-header-collapse = Cabeçalho do editor
admin-settings-help-mail-compose-header-collapse = Como se comportam as linhas Para, Cc, Bcc e Assunto do editor: expandido, recolhido numa linha de resumo, ou automático (recolhido ao escrever o corpo e aberto quando um campo recebe o foco). Os utilizadores podem recolher ou expandir por si, salvo se estiver bloqueado.
admin-settings-key-mail-compose-header-auto-collapse-seconds = Atraso para recolher o cabeçalho do editor
admin-settings-help-mail-compose-header-auto-collapse-seconds = Segundos de foco no corpo antes de recolher um cabeçalho com destinatário e assunto para uma linha de resumo. Escolha 0 para desativar a recolha temporizada ou entre 1 e 60 segundos. O utilizador pode escolher, exceto se estiver bloqueado.
admin-settings-key-mail-compose-recipient-separator = Separador de destinatários
admin-settings-help-mail-compose-recipient-separator = O separador inserido depois de um destinatário concluído: vírgula ou ponto e vírgula.
admin-settings-key-mail-reply-from-mode = Identidade usada em respostas e reencaminhamentos
admin-settings-help-mail-reply-from-mode = A identidade a partir da qual uma resposta ou reencaminhamento é enviado: a que a mensagem original tinha como destinatário, a predefinida, um seletor, ou a atualmente escolhida.
admin-settings-key-mail-reply-from-header-priority = Cabeçalhos que escolhem a identidade da resposta
admin-settings-help-mail-reply-from-header-priority = Os cabeçalhos da mensagem lidos, por esta ordem, para encontrar o endereço para que a mensagem foi enviada ao escolher a identidade de uma resposta. Nomes: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc. Um cabeçalho que não esteja na lista não é lido.
admin-settings-key-mail-forward-mode = Formato de reencaminhamento predefinido
admin-settings-help-mail-forward-mode = Reencaminhe o texto incorporado ou anexe a mensagem original como ficheiro .eml.
admin-settings-key-mail-allow-send = Permitir envio
admin-settings-help-mail-allow-send = Permite aos utilizadores enviar mensagens. Se desativado, o editor desativa Enviar e o seu atalho e o servidor recusa os envios; os rascunhos continuam a poder ser guardados.
admin-settings-key-mail-sender-restrictions = Restrições de remetente
admin-settings-help-mail-sender-restrictions = Permite endereços de remetente que correspondam a um endereço exato, domínio exato ou expressão para o endereço completo. Uma lista vazia segue a política de envio do fornecedor. Use Utilizadores para ajustar a política de uma caixa de correio nativa.
admin-settings-key-mail-allow-reply = Permitir resposta
admin-settings-help-mail-allow-reply = Permite responder e responder a todos a partir do leitor e com atalhos. Se desativado, estas ações não são oferecidas.
admin-settings-key-mail-allow-forward = Permitir reencaminhamento
admin-settings-help-mail-allow-forward = Permite reencaminhar mensagens no corpo ou como anexo. Se desativado, estas ações não são oferecidas.
admin-settings-key-mail-allow-download = Permitir transferências
admin-settings-help-mail-allow-download = Permite transferir mensagens e anexos. Se desativado, a aplicação web não oferece transferências e o servidor recusa a exportação de mensagens.
admin-settings-key-mail-allow-print = Permitir impressão
admin-settings-help-mail-allow-print = Permite imprimir uma mensagem a partir do leitor. Se desativado, a ação Imprimir não é oferecida.
admin-settings-key-mail-show-spam = Mostrar a pasta de Spam
admin-settings-help-mail-show-spam = Mostra a pasta de Spam ou Lixo eletrónico e as mensagens marcadas como spam. Se desativado, ficam ocultas na lista de pastas e nas pesquisas; nada é apagado.
admin-settings-key-mail-show-auth-status = Mostrar resultados de autenticação do remetente
admin-settings-help-mail-show-auth-status = Mostra no leitor os resultados SPF, DKIM e DMARC do cabeçalho Authentication-Results.
admin-settings-key-mail-close-on-delete = Fechar a mensagem ao apagá-la
admin-settings-help-mail-close-on-delete = Fecha a mensagem, o separador ou a janela separada abertos quando essa mensagem é apagada ou movida para o Lixo. Se desativado, o leitor mantém o comportamento anterior.
admin-settings-key-mail-show-go-to-top = Mostrar o botão Ir para o topo
admin-settings-help-mail-show-go-to-top = Mostra na lista de mensagens um botão Ir para o topo que volta à primeira mensagem. Desativado por predefinição.
admin-settings-key-mail-show-create-folder-button = Mostrar o botão Criar pasta
admin-settings-help-mail-show-create-folder-button = Mostra na barra lateral um botão Criar pasta, só com ícone, junto a Escrever. Desativado por predefinição.

admin-settings-key-security-protection-user-agent-mode = Modo de observação do agente do utilizador
admin-settings-help-security-protection-user-agent-mode = Aplicar por predefinição: os cabeçalhos de bots reconhecidos das categorias selecionadas são bloqueados imediatamente quando o bloqueio no primeiro pedido está ativo. Observar regista sem recusar; desativar desliga esta dimensão. Os cabeçalhos não são identidades verificadas.
admin-settings-key-security-protection-user-agent-block-bots = Bloquear bots reconhecidos no primeiro pedido
admin-settings-help-security-protection-user-agent-block-bots = Verdadeiro por predefinição. Os cabeçalhos de motores de pesquisa, IA, automatização e bots personalizados das categorias selecionadas desencadeiam um bloqueio temporário com HTTP 429 no primeiro pedido no modo Aplicar. Apenas observar só regista; falso repõe os limites de pedidos anteriores. Os cabeçalhos ausentes/invulgares, o âmbito e as exceções mantêm o comportamento existente.
admin-settings-key-security-protection-user-agent-categories = Categorias de agentes do utilizador
admin-settings-help-security-protection-user-agent-categories = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-security-protection-user-agent-weak-requests = Limiar de pedidos com sinais fracos
admin-settings-help-security-protection-user-agent-weak-requests = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-security-protection-user-agent-crawler-requests = Limiar de pedidos de rastreadores
admin-settings-help-security-protection-user-agent-crawler-requests = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-security-protection-user-agent-window-secs = Janela de observação do agente (segundos)
admin-settings-help-security-protection-user-agent-window-secs = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-security-protection-user-agent-max-action = Resposta máxima ao agente do utilizador
admin-settings-help-security-protection-user-agent-max-action = Escalada máxima para evidência fraca ou pedidos repetidos, com atraso por predefinição. Este limite não restringe os bloqueios no primeiro pedido de cabeçalhos de bots reconhecidos selecionados.
admin-settings-key-security-protection-user-agent-scope = Âmbito da política do agente
admin-settings-help-security-protection-user-agent-scope = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-security-protection-user-agent-adaptive = Observações adaptativas do agente
admin-settings-help-security-protection-user-agent-adaptive = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-security-protection-user-agent-patterns = Padrões de agentes do utilizador
admin-settings-help-security-protection-user-agent-patterns = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-security-protection-user-agent-exceptions = Exceções de agentes do utilizador
admin-settings-help-security-protection-user-agent-exceptions = Configura esta parte da observação opcional do agente. O texto enviado pelo cliente é um sinal fraco, não uma prova de identidade ou abuso.
admin-settings-key-mail-reader-unsafe-html-mode = HTML de mensagem potencialmente inseguro
admin-settings-help-mail-reader-unsafe-html-mode = Perguntar oferece um botão de HTML sanitizado por mensagem. Estrito mostra apenas texto seguro; sanitizado mostra automaticamente HTML limpo. Conteúdo ativo e recursos remotos automáticos continuam bloqueados. Bloqueie para impor esta política.
admin-settings-key-reader-attachments-density = Densidade dos anexos
admin-settings-help-reader-attachments-density = Botões de ficheiros compactos por predefinição ou pré-visualizações confortáveis. Controla a apresentação quando os anexos de uma mensagem são expandidos.
admin-settings-key-cap-compose-open-tracking = Permitir o rastreio de aberturas
admin-settings-help-cap-compose-open-tracking = Define se a conta pode registar aberturas de mensagens. Requer um URL público configurado; as contas desativadas não podem criar nem associar tokens de rastreio.
admin-settings-key-mail-open-tracking = Rastrear aberturas por predefinição
admin-settings-help-mail-open-tracking = Opção predefinida de rastreio por mensagem formatada elegível. Os utilizadores podem alterá-la, exceto se estiver bloqueada; a desativação da capacidade de rastreio tem sempre prioridade.
admin-settings-key-cap-reading-original-html = Permitir a capacidade de HTML original
admin-settings-help-cap-reading-original-html = Permita que os utilizadores ativem a opção de HTML original para mensagens individuais. Ative também a vista de HTML original no respetivo perfil de funcionalidades. Os scripts e formulários continuam desativados; os recursos remotos continuam a usar os controlos de privacidade e o proxy.
admin-settings-key-mail-reader-allow-original-html = Disponibilizar HTML original por mensagem
admin-settings-help-mail-reader-allow-original-html = Mostre a opção explícita Mostrar HTML original no leitor. Esta opção preserva a formatação original sem a selecionar automaticamente. Exige a capacidade de HTML original e o perfil de funcionalidades; o tratamento estrito de HTML bloqueado e o modo apenas de texto simples continuam a ter prioridade.
admin-settings-key-privacy-tracker-override-allowed = Disponibilizar consentimento para rastreadores por mensagem
admin-settings-help-privacy-tracker-override-allowed = Mostrar a ação Permitir rastreadores na barra de privacidade da mensagem. Disponível por predefinição, mas nunca ativa sem autorização explícita. Uma política de bloqueio de rastreadores imposta pelo administrador continua a impedir a exceção.
admin-settings-key-privacy-max-concurrent-global = Pedidos de imagens em paralelo no servidor
admin-settings-help-privacy-max-concurrent-global = Número máximo de pedidos de rede de imagens ativos neste processo do servidor. Intervalo 1–256; predefinição 128. Os limites por mensagem e conta continuam a aplicar-se.
admin-settings-key-privacy-max-concurrent-pipeline = Processamentos simultâneos de imagens
admin-settings-help-privacy-max-concurrent-pipeline = Número máximo de imagens admitidas em conjunto para obtenção, descodificação e publicação na cache. Intervalo 1–256; predefinição 128. Os limites de rede e de descodificação são aplicados separadamente.
admin-settings-key-privacy-max-concurrent-decodes = Descodificadores de imagens em paralelo
admin-settings-help-privacy-max-concurrent-decodes = Número máximo de descodificações de imagens em simultâneo. Intervalo 1–16; predefinição 10. Valores mais elevados utilizam mais CPU e memória.
admin-settings-key-privacy-max-queued-requests = Pedidos de imagens em espera
admin-settings-help-privacy-max-queued-requests = Número máximo de pedidos à espera de capacidade de rede ou processamento de imagens. Intervalo 16–16384; predefinição 2048. A fila cheia ou expirada permite uma nova tentativa.
admin-settings-key-privacy-rate-burst = Margem para rajadas de pedidos de imagens
admin-settings-help-privacy-rate-burst = Número inicial e máximo de créditos de obtenção por conta, repostos à taxa de pedidos configurada. Intervalo 1–12000; predefinição 1024. As respostas bem-sucedidas da cache não consomem créditos.
admin-settings-key-privacy-image-rate-mode = Dimensionamento da taxa de pedidos de imagens
admin-settings-help-privacy-image-rate-mode = O modo automático ajusta a margem e a reposição por conta com base na capacidade da réplica, na carga da fila e no número de imagens da mensagem, dentro dos limites abaixo. O modo manual usa exatamente a margem e a taxa configuradas. Predefinição automático. Os pedidos acima da margem esperam por um crédito até ao limite da fila; a autenticação e as autorizações são verificadas primeiro.
admin-settings-key-privacy-image-rate-burst-floor = Mínimo automático da margem para rajadas
admin-settings-help-privacy-image-rate-burst-floor = Margem mínima por conta no modo automático. Intervalo 1–12000; predefinição 64.
admin-settings-key-privacy-image-rate-burst-ceiling = Máximo automático da margem para rajadas
admin-settings-help-privacy-image-rate-burst-ceiling = Margem máxima por conta no modo automático. Intervalo 1–12000; predefinição 2048.
admin-settings-key-privacy-image-rate-refill-floor = Mínimo automático da reposição
admin-settings-help-privacy-image-rate-refill-floor = Reposição mínima por conta, em créditos por minuto, no modo automático. Intervalo 10–60000; predefinição 300.
admin-settings-key-privacy-image-rate-refill-ceiling = Máximo automático da reposição
admin-settings-help-privacy-image-rate-refill-ceiling = Reposição máxima por conta, em créditos por minuto, no modo automático. Intervalo 10–60000; predefinição 6000.
admin-settings-key-privacy-image-cache-mode = Dimensionamento da cache de imagens
admin-settings-help-privacy-image-cache-mode = O modo automático dimensiona a cache com a memória que resta depois das reservas de descodificadores e processamento, e prolonga a duração enquanto a taxa de acertos é alta e há memória livre. O modo manual usa exatamente o tamanho, o número de entradas e a duração configurados. Predefinição automático.
admin-settings-key-privacy-image-cache-bytes-floor = Mínimo automático da cache
admin-settings-help-privacy-image-cache-bytes-floor = Tamanho mínimo da cache de imagens, em bytes, no modo automático. Intervalo 0–1073741824; predefinição 16777216.
admin-settings-key-privacy-image-cache-bytes-ceiling = Máximo automático da cache
admin-settings-help-privacy-image-cache-bytes-ceiling = Tamanho máximo da cache de imagens, em bytes, no modo automático. Intervalo 0–1073741824; predefinição 268435456.
admin-settings-key-privacy-cache-entries = Limite de entradas da cache de imagens
admin-settings-help-privacy-cache-entries = Número máximo de imagens em cache; o valor fixo no modo manual e o máximo no modo automático. Intervalo 16–65536; predefinição 4096.
admin-settings-key-privacy-cache-entry-bytes = Maior imagem em cache
admin-settings-help-privacy-cache-entry-bytes = Maior imagem recodificada mantida na cache, em bytes. As maiores são servidas mas não guardadas. Intervalo 65536–16777216; predefinição 4194304.
admin-settings-key-privacy-image-cache-ttl-floor-secs = Mínimo automático da duração da cache
admin-settings-help-privacy-image-cache-ttl-floor-secs = Duração mínima da cache, em segundos, no modo automático, usada com taxa de acertos baixa ou pressão de memória. Intervalo 0–86400; predefinição 300.
admin-settings-key-privacy-image-cache-ttl-ceiling-secs = Máximo automático da duração da cache
admin-settings-help-privacy-image-cache-ttl-ceiling-secs = Duração máxima da cache, em segundos, no modo automático, usada com taxa de acertos alta e memória livre. Intervalo 0–86400; predefinição 21600.
admin-settings-key-privacy-cache-ttl-secs = Duração da cache de imagens obtidas
admin-settings-help-privacy-cache-ttl-secs = Segundos durante os quais as imagens descodificadas podem ser reutilizadas neste processo. Intervalo 0–86400; predefinição 3600. Zero desativa a reutilização; a autorização é sempre verificada primeiro.
admin-settings-key-privacy-image-latency-tracking = Medição da velocidade do proxy de imagens
admin-settings-help-privacy-image-latency-tracking = Regista o tempo de cada imagem servida pelo proxy (mediana, p95, p99 e o tempo gasto à espera, a obter e a descodificar) como contagens em intervalos de tempo fixos, em memória. Não guarda URLs, anfitriões nem contas. Ativado por predefinição; o histórico é reposto ao reiniciar e é por processo do servidor. Desativar interrompe o registo novo; a secção Velocidade continua a mostrar o que foi registado.
admin-settings-key-privacy-negative-cache-ttl-secs = Duração da cache de falhas de imagens
admin-settings-help-privacy-negative-cache-ttl-secs = Segundos durante os quais as falhas elegíveis são memorizadas para evitar pedidos repetidos. Intervalo 0–300; predefinição 10. Zero desativa esta reutilização. Uma repetição explícita limpa as falhas afetadas.
admin-settings-key-privacy-image-retry-attempts = Repetições automáticas de imagens
admin-settings-help-privacy-image-retry-attempts = Número máximo de repetições para falhas temporárias no carregamento de uma mensagem visível. Intervalo 0–8; predefinição 3. Zero desativa as repetições automáticas e mantém a repetição manual.
admin-settings-key-privacy-image-retry-delay-ms = Intervalo de repetição automática de imagens
admin-settings-help-privacy-image-retry-delay-ms = Milissegundos entre repetições automáticas de imagens, depois de a moldura atual terminar. Intervalo 500–60000; predefinição 5000. As recusas permanentes não são repetidas automaticamente.
admin-settings-key-privacy-image-decode-timeout-ms = Tempo limite de descodificação de imagens
admin-settings-help-privacy-image-decode-timeout-ms = Milissegundos de tempo real permitidos para descodificar uma imagem na sandbox após a transferência. Intervalo 1000–60000; predefinição 10000. Aumente para imagens grandes; os tempos limite de rede são separados.
admin-settings-key-privacy-image-concurrency-mode = Perfil de simultaneidade de imagens
admin-settings-help-privacy-image-concurrency-mode = Automático adapta-se à capacidade de CPU, à memória do contentor e ao número de imagens autorizadas de cada mensagem. Poucos recursos, Equilibrado e Débito elevado também se adaptam, com limites de segurança diferentes. Manual utiliza diretamente os limites numéricos. Aplicar um perfil altera apenas esta definição.
admin-settings-key-links-trusted-senders = Remetentes de ligações fiáveis
admin-settings-help-links-trusted-senders = Caixas de correio de remetentes exatas cujas ligações revistas podem abrir sem consentimento por mensagem. Um endereço por entrada.
admin-settings-key-appearance-font-size = Tamanho do tipo de letra da interface
admin-settings-help-appearance-font-size = Tamanho do tipo de letra da interface em píxeis, de 12 a 24.
admin-settings-key-appearance-font-weight = Espessura do tipo de letra da interface
admin-settings-help-appearance-font-weight = Espessura base do texto da interface: 300, 400, 500 ou 600. O texto destacado mantém a sua hierarquia.
admin-settings-key-appearance-font-color = Cor do texto da interface
admin-settings-help-appearance-font-color = Cor do texto da interface em #RRGGBB. Deixe vazio para seguir o tema.
admin-settings-key-appearance-low-contrast = Suavizar contraste do texto
admin-settings-help-appearance-low-contrast = Suaviza o contraste do texto da interface.
admin-settings-key-mail-message-list-order = Ordem da lista de mensagens
admin-settings-help-mail-message-list-order = Ordene mensagens por data de receção ou envio, remetente, assunto, importância ou tamanho, em ambos os sentidos. Com agrupamento ativo, esta opção ordena as mensagens em cada grupo.
admin-settings-key-mail-list-page-size = Tamanho da página da lista de mensagens
admin-settings-help-mail-list-page-size = Quantas mensagens a lista obtém cada vez que um utilizador chega ao fim. Predefinição 50, de 20 a 200. Os utilizadores escolhem o seu valor, salvo se bloquear este.
admin-settings-key-mail-message-list-style = Estilo da lista de mensagens
admin-settings-help-mail-message-list-style = Mostra a lista de mensagens como cartões ou como linhas com cabeçalhos de coluna.
admin-settings-key-mail-message-list-preview = Pré-visualizações na lista
admin-settings-help-mail-message-list-preview = Mostra excertos do corpo na lista de mensagens.
admin-settings-key-mail-after-delete = Depois de eliminar uma mensagem
admin-settings-help-mail-after-delete = Mensagem que o leitor mostra depois de eliminar a mensagem aberta: seguinte, anterior ou nenhuma.
admin-settings-key-reader-attachments-at-end = Anexos depois do corpo
admin-settings-help-reader-attachments-at-end = Mostra os anexos depois do corpo da mensagem em vez de antes.
admin-settings-key-notifications-ask-permission = Oferecer permissão de notificações
admin-settings-help-notifications-ask-permission = Oferece o pedido de permissão de notificações do navegador aos utilizadores em dispositivos que não permitiram nem bloquearam notificações.

# Image proxy cache tiers.
admin-settings-cat-image-proxy = Proxy de imagens
admin-settings-key-privacy-image-ram-max-mi-b = Máximo do nível em RAM
admin-settings-help-privacy-image-ram-max-mi-b = Limite superior, em MiB, do nível de imagens em memória, aplicado além do tamanho automático ou manual da cache. Zero não acrescenta limite. Mantenha-o pequeno e deixe o nível em disco guardar o grosso. Intervalo 0–1048576; predefinição 0.
admin-settings-key-privacy-image-disk-enabled = Nível de imagens em disco
admin-settings-help-privacy-image-disk-enabled = Guarda em disco, atrás do nível em RAM, as imagens já recodificadas. Desativado por predefinição; se a pasta faltar, estiver cheia ou só de leitura, a cache continua apenas em RAM sem erros. Só é guardada a saída do isolamento, com nomes de ficheiro por hash.
admin-settings-key-privacy-image-disk-path = Pasta do nível em disco
admin-settings-help-privacy-image-disk-path = Pasta absoluta usada pelo nível em disco. Vazio usa uma pasta image-cache junto ao ficheiro da base de dados. Monte aí um volume gravável quando o sistema de ficheiros raiz for só de leitura. Caminhos relativos e .. são recusados e deixam o nível desligado.
admin-settings-key-privacy-image-disk-mode = Dimensionamento do disco
admin-settings-help-privacy-image-disk-mode = O modo automático usa um décimo do espaço que a cache pode ocupar (espaço livre mais o que já guarda), entre o mínimo e o máximo e nunca mais de metade desse espaço. O manual usa exatamente o tamanho máximo abaixo. Predefinição automático.
admin-settings-key-privacy-image-disk-max-mi-b = Tamanho do disco (manual)
admin-settings-help-privacy-image-disk-max-mi-b = Tamanho do nível em disco, em MiB, no modo manual; o painel mostra o tamanho efetivo em ambos os modos. Intervalo 1–1048576; predefinição 512.
admin-settings-key-privacy-image-disk-floor-mi-b = Mínimo automático do disco
admin-settings-help-privacy-image-disk-floor-mi-b = Menor nível em disco, em MiB, no modo automático; também usado enquanto o espaço livre for desconhecido. Intervalo 0–1048576; predefinição 64.
admin-settings-key-privacy-image-disk-ceiling-mi-b = Máximo automático do disco
admin-settings-help-privacy-image-disk-ceiling-mi-b = Maior nível em disco, em MiB, no modo automático. Intervalo 0–1048576; predefinição 4096.
admin-settings-key-privacy-image-disk-entries = Limite de entradas em disco
admin-settings-help-privacy-image-disk-entries = Número máximo de imagens em disco. Cada entrada custa também uma quantidade fixa de RAM no índice, contada no nível em RAM. Intervalo 16–1048576; predefinição 16384.
admin-settings-key-privacy-image-disk-entry-bytes = Maior imagem em disco
admin-settings-help-privacy-image-disk-entry-bytes = Maior imagem recodificada escrita em disco, em bytes. As imagens acima do limite da RAM mas dentro deste vão diretamente para o disco. Intervalo 65536–67108864; predefinição 8388608.
admin-settings-key-privacy-image-disk-min-hits = Acertos antes de escrever em disco
admin-settings-help-privacy-image-disk-min-hits = Acertos que uma entrada em RAM precisa antes de, ao ser retirada, ser escrita em disco em vez de descartada. Zero escreve todas as entradas retiradas cuja pontuação passe o limiar de despromoção. Intervalo 0–100; predefinição 1.
admin-settings-key-privacy-image-disk-write-queue-mi-b = Fila de escrita em disco
admin-settings-help-privacy-image-disk-write-queue-mi-b = Dados de imagem, em MiB, que podem aguardar o escritor de disco em segundo plano. Contam no nível em RAM; acima disto, as imagens retiradas são descartadas em vez de colocadas em fila. Intervalo 1–256; predefinição 8.
admin-settings-key-privacy-image-ttl-step-secs = Passo de duração por acerto
admin-settings-help-privacy-image-ttl-step-secs = Segundos acrescentados à duração restante de uma imagem em cada acerto, multiplicados por 1 mais o logaritmo da sua contagem de acertos com decaimento, para que as imagens muito usadas durem mais. Zero mantém todas na duração base. Intervalo 0–86400; predefinição 600.
admin-settings-key-privacy-image-ttl-max-secs = Duração máxima prolongada
admin-settings-help-privacy-image-ttl-max-secs = Maior duração restante, em segundos, que os acertos podem acumular. Intervalo 60–2592000; predefinição 86400.
admin-settings-key-privacy-image-max-age-secs = Idade máxima da imagem
admin-settings-help-privacy-image-max-age-secs = Idade em segundos a partir da qual uma imagem é obtida de novo, independentemente dos acertos. O caminho de obtenção não guarda ETag nem Last-Modified do servidor de origem, pelo que não há revalidação condicional: a imagem é simplesmente obtida de novo. Intervalo 3600–7776000; predefinição 604800.
admin-settings-key-privacy-image-score-half-life-secs = Meia-vida da pontuação
admin-settings-help-privacy-image-score-half-life-secs = Segundos para a contagem de acertos e a atualidade de uma imagem reduzirem para metade na pontuação de prioridade que decide RAM, disco e remoção. Intervalo 60–604800; predefinição 3600.
admin-settings-key-privacy-image-score-demote-milli = Pontuação de despromoção
admin-settings-help-privacy-image-score-demote-milli = Pontuação, em milésimas, abaixo da qual uma imagem em RAM é despromovida para o disco ou descartada. O limiar de promoção é este valor mais a histerese. Intervalo 0–10000; predefinição 300.
admin-settings-key-privacy-image-score-hysteresis-percent = Histerese de promoção
admin-settings-help-privacy-image-score-hysteresis-percent = Percentagem em que o limiar de promoção fica acima do de despromoção. Uma pontuação entre os dois mantém a imagem onde está. Intervalo 0–500; predefinição 50.
admin-settings-key-privacy-image-context-open-percent = Peso da mensagem aberta
admin-settings-help-privacy-image-context-open-percent = Peso na pontuação, em percentagem, das imagens pedidas para uma mensagem. As imagens de uma mensagem contam como recentes após dez minutos de inatividade. Intervalo 100–1000; predefinição 200.
admin-settings-key-privacy-image-context-recent-percent = Peso das mensagens recentes
admin-settings-help-privacy-image-context-recent-percent = Peso na pontuação, em percentagem, das imagens usadas recentemente. Os pedidos que não indicam mensagem pesam 100. Intervalo 100–1000; predefinição 150.
admin-settings-key-privacy-image-account-share-percent = Quota de RAM por conta
admin-settings-help-privacy-image-account-share-percent = Maior parte do nível em RAM que as imagens de uma conta podem ocupar enquanto outras contas usam a cache; acima disso a conta retira primeiro as suas imagens de menor pontuação. Uma única conta pode usar tudo. Intervalo 1–100; predefinição 50.
admin-settings-key-privacy-image-sweep-secs = Intervalo de manutenção da cache
admin-settings-help-privacy-image-sweep-secs = Segundos entre as passagens em segundo plano que expiram imagens, recalculam um lote limitado, despromovem imagens frias em RAM sob pressão e voltam a verificar o espaço livre em disco. Intervalo 5–3600; predefinição 30.
admin-settings-key-privacy-image-snapshot-secs = Intervalo do instantâneo do índice
admin-settings-help-privacy-image-snapshot-secs = Segundos entre instantâneos atómicos do índice em disco, que preservam contagens de acertos e durações prolongadas entre reinícios sem uma escrita por acerto. Zero desliga os instantâneos; um reinício lê então o cabeçalho de cada ficheiro. Intervalo 0–86400; predefinição 300.
admin-settings-key-privacy-image-sweep-batch = Tamanho do lote de manutenção
admin-settings-help-privacy-image-sweep-batch = Entradas que uma passagem de manutenção pode expirar, recalcular ou retirar. Limita o trabalho feito com a cache bloqueada. Intervalo 16–8192; predefinição 256.

admin-settings-key-privacy-image-cache-stale-secs = Servir desatualizada durante a revalidação (segundos)
admin-settings-help-privacy-image-cache-stale-secs = Segundos após o fim da validade durante os quais uma imagem em cache é servida de imediato enquanto é revalidada em segundo plano. Zero desativa. Intervalo 0–86400; predefinição 3600.

admin-settings-key-privacy-image-cache-max-stale-secs = Manter desatualizada se a origem falhar (segundos)
admin-settings-help-privacy-image-cache-max-stale-secs = Segundos após o fim da validade durante os quais uma imagem em cache é mantida para responder quando a origem não está acessível. Nunca abaixo da janela de revalidação. Intervalo 0–604800; predefinição 86400.

admin-settings-key-privacy-image-resize-enabled = Redimensionar imagens grandes
admin-settings-help-privacy-image-resize-enabled = Reduz as imagens remotas grandes à largura pedida pelo leitor (320, 640, 960, 1280 ou 1600 píxeis). As imagens animadas são servidas sem alteração. Desativado por predefinição.

admin-settings-key-privacy-image-resize-max-width = Largura máxima redimensionada (píxeis)
admin-settings-help-privacy-image-resize-max-width = A maior largura que o redimensionamento produz. Intervalo 320–1600; predefinição 1600.

admin-settings-key-privacy-image-resize-max-pixels = Maior imagem a redimensionar (píxeis)
admin-settings-help-privacy-image-resize-max-pixels = Imagens com mais píxeis decodificados do que este valor são servidas sem alteração; o tamanho é lido do cabeçalho antes de qualquer descodificação. Intervalo 100000–64000000; predefinição 4000000.


admin-http-limits-title = Limites HTTP em vigor
admin-http-limits-row = { $name }: { $value } ({ $source })
admin-http-limits-source-auto = Auto
admin-http-limits-source-console = definido aqui
admin-http-limits-source-environment = definido pelo ambiente, não pode ser alterado aqui
admin-http-limits-source-default = predefinição
admin-http-limits-capped = Limitado ao limite de segurança desta máquina.
admin-http-limits-on = ligado
admin-http-limits-off = desligado
admin-http-limits-inputs = Auto calculado a partir de: { $inputs }
admin-http-limits-per-process = Cada processo do servidor aplica estes valores por si.
admin-http-limits-unavailable = Os valores em vigor são mostrados quando o próprio servidor HTTP do servidor está em execução.
admin-image-proxy-title = Painel da cache de imagens
admin-image-proxy-unavailable = O painel da cache de imagens não está disponível.
admin-image-proxy-unknown = desconhecido
admin-image-proxy-ram = Nível em RAM: { $used } usados de { $budget } (configurado { $configured }), { $entries } imagens, { $hot } quentes, { $cold } frias, taxa de acertos { $hit }.
admin-image-proxy-disk-off = Nível em disco: desativado.
admin-image-proxy-disk = Nível em disco: { $bytes } usados de { $budget } efetivos ({ $mode }; mínimo { $floor }, máximo { $ceiling }, manual { $manual }), { $entries } imagens, { $hot } quentes, { $cold } frias, taxa de acertos { $hit }.
admin-image-proxy-disk-inactive = Nível em disco: ativado mas inativo. { $reason }
admin-image-proxy-moves = Promoções por minuto: { $perMin }. Total de promoções { $promotions }, despromoções { $demotions }, descartes { $drops }. Entradas no índice: { $index }.
admin-image-proxy-refresh = Atualizar painel
admin-settings-key-security-trust-enabled = Níveis de confiança
admin-settings-help-security-trust-enabled = Atribui a cada pedido um nível: sessão iniciada, origem conhecida (início de sessão bem-sucedido recente desse endereço) ou desconhecida. Só mudam os limites de pedidos anónimos; credenciais, segundos fatores e bloqueios nunca são relaxados.
admin-settings-key-security-trust-known-ttl-days = Janela de origem conhecida (dias)
admin-settings-help-security-trust-known-ttl-days = Durante quanto tempo um início de sessão bem-sucedido mantém o endereço conhecido. Tentativas falhadas nunca contam.
admin-settings-key-security-trust-known-capacity = Origens conhecidas guardadas
admin-settings-help-security-trust-known-capacity = Máximo de origens conhecidas em memória (um hash com sal, um país e uma contagem de contas cada). A mais antiga sai primeiro.
admin-settings-key-security-trust-persist = Guardar origens conhecidas entre reinícios
admin-settings-help-security-trust-persist = Guarda a tabela de origens conhecidas (hashes com chave, país, hora da última vez, contagem de contas) no armazenamento de definições e carrega-a no arranque. As entradas mais antigas do que a janela são descartadas.
admin-settings-key-security-trust-persist-interval-secs = Intervalo de gravação das origens conhecidas (segundos)
admin-settings-help-security-trust-persist-interval-secs = Segundos entre gravações, de 30 a 3600. Só grava se a tabela mudou, e uma vez mais no encerramento ordenado.
admin-settings-key-security-trust-unknown-percent = Limite para origens desconhecidas (%)
admin-settings-help-security-trust-unknown-percent = Limite de pedidos anónimos de uma origem desconhecida em percentagem dos limites configurados. 100 mantém a base; menos é mais estrito.
admin-settings-key-security-trust-known-percent = Limite para origens conhecidas (%)
admin-settings-help-security-trust-known-percent = Limite de pedidos anónimos de uma origem conhecida. 200 duplica os limites de pedidos e reduz para metade o intervalo de início de sessão e a dificuldade do desafio. Nunca contorna credenciais, segundos fatores ou bloqueios.
admin-settings-key-security-trust-ua-missing = Bots: agente de utilizador vazio
admin-settings-help-security-trust-ua-missing = Ação para pedidos anónimos com agente de utilizador vazio: permitir, limitar ou bloquear. As sessões iniciadas nunca são afetadas.
admin-settings-key-security-trust-ua-uncommon = Bots: agente de utilizador não reconhecido
admin-settings-help-security-trust-ua-uncommon = Ação para pedidos anónimos com agente de utilizador não reconhecido: permitir, limitar ou bloquear.
admin-settings-key-security-trust-ua-automation = Bots: scripts e automação
admin-settings-help-security-trust-ua-automation = Ação para pedidos anónimos que se declaram script, biblioteca HTTP, navegador sem interface ou bot genérico: permitir, limitar ou bloquear.
admin-settings-key-security-trust-ua-search = Bots: motores de pesquisa
admin-settings-help-security-trust-ua-search = Ação para pedidos anónimos que se declaram rastreador de motor de pesquisa: permitir, limitar ou bloquear.
admin-settings-key-security-trust-ua-ai-training = Bots: rastreadores de treino de IA
admin-settings-help-security-trust-ua-ai-training = Ação para pedidos anónimos que se declaram GPTBot, ClaudeBot, CCBot, Amazonbot, Bytespider, Google-Extended ou Applebot-Extended: permitir, limitar ou bloquear. Uma declaração é um cabeçalho, não identidade verificada.
admin-settings-key-security-trust-ua-ai-search = Bots: rastreadores de pesquisa de IA
admin-settings-help-security-trust-ua-ai-search = Ação para pedidos anónimos que se declaram OAI-SearchBot, PerplexityBot ou Claude-SearchBot: permitir, limitar ou bloquear.
admin-settings-key-security-trust-ua-ai-user = Bots: obtenção de IA a pedido do utilizador
admin-settings-help-security-trust-ua-ai-user = Ação para pedidos anónimos que se declaram ChatGPT-User ou Claude-User: permitir, limitar ou bloquear.
admin-settings-key-security-trust-ua-custom = Bots: padrões personalizados
admin-settings-help-security-trust-ua-custom = Ação para pedidos anónimos que coincidem com os padrões personalizados de agente de utilizador: permitir, limitar ou bloquear.
admin-settings-key-security-trust-admin-geo-enabled = Bloquear descoberta do admin a partir de países desconhecidos
admin-settings-help-security-trust-admin-geo-enabled = Bloqueia uma origem que sonda a consola de administração a partir de um país sem início de sessão bem-sucedido recente. Requer uma base de países legível e a proteção contra sondagem do admin. MW_ADMIN_GEO_ENABLED=false desativa-a para recuperação.
admin-settings-key-security-trust-admin-geo-countries = Países sempre conhecidos (bloqueio do admin)
admin-settings-help-security-trust-admin-geo-countries = Códigos ISO de países em maiúsculas sempre tratados como conhecidos, além dos países de inícios de sessão bem-sucedidos recentes.
admin-settings-key-security-trust-admin-geo-lookup-failure = Origem sem país
admin-settings-help-security-trust-admin-geo-lookup-failure = permitir não bloqueia e regista o caso; desconhecido trata uma origem sem país detetado como país desconhecido.
admin-settings-key-security-trust-admin-geo-threshold = Sondagens antes do bloqueio
admin-settings-help-security-trust-admin-geo-threshold = Sondagens de descoberta do admin a partir de um país desconhecido, dentro da janela, que iniciam um bloqueio.
admin-settings-key-security-trust-admin-geo-window-secs = Janela de sondagens (segundos)
admin-settings-help-security-trust-admin-geo-window-secs = Janela do limite de sondagens.
admin-settings-key-security-trust-admin-geo-block-on-first = Bloquear na primeira sondagem
admin-settings-help-security-trust-admin-geo-block-on-first = Bloqueia na primeira sondagem de um país desconhecido. Aumenta a probabilidade de bloquear um administrador em viagem.
admin-settings-key-security-trust-admin-geo-block-secs = Primeiro bloqueio (segundos)
admin-settings-help-security-trust-admin-geo-block-secs = Duração do primeiro bloqueio.
admin-settings-key-security-trust-admin-geo-second-block-secs = Segundo bloqueio (segundos)
admin-settings-help-security-trust-admin-geo-second-block-secs = Duração do segundo bloqueio da mesma origem dentro do período de repetição.
admin-settings-key-security-trust-admin-geo-max-block-secs = Bloqueio repetido (segundos)
admin-settings-help-security-trust-admin-geo-max-block-secs = Duração do terceiro bloqueio e dos seguintes dentro do período de repetição.
admin-settings-key-security-trust-admin-geo-repeat-days = Período de repetição (dias)
admin-settings-help-security-trust-admin-geo-repeat-days = Um bloqueio dentro destes dias após o anterior conta como repetição e usa a duração seguinte, mais longa.
admin-settings-key-security-signin-account-geo-mode = Política de país por conta no início de sessão
admin-settings-help-security-signin-account-geo-mode = Desligada por omissão. Bloqueia inícios de sessão de países que a conta não usou antes, ou de qualquer país fora da sua lista permitida. IPs e países na lista de permissões passam sempre. Aplica-se apenas a novos inícios de sessão no webmail, nunca a sessões existentes nem a clientes de protocolo. A deteção do país usa uma base de dados de geolocalização de IP que pode estar errada ou desatualizada; VPN, operadoras móveis, proxies e viagens podem bloquear um início de sessão legítimo ou deixar passar um estrangeiro. Adicione IPs ou países de confiança à lista de permissões.
admin-settings-key-security-signin-account-geo-allow-countries = Países permitidos da conta
admin-settings-help-security-signin-account-geo-allow-countries = Códigos ISO de países em maiúsculas sempre permitidos para a conta. A deteção do país usa uma base de dados de geolocalização de IP que pode estar errada ou desatualizada; VPN, operadoras móveis, proxies e viagens podem bloquear um início de sessão legítimo ou deixar passar um estrangeiro. Adicione IPs ou países de confiança à lista de permissões.
admin-settings-key-security-signin-account-geo-allow-ips = IPs permitidos da conta
admin-settings-help-security-signin-account-geo-allow-ips = Endereços IP ou redes CIDR sempre permitidos para a conta. Um endereço IPv6 isolado significa o seu /64.
admin-settings-key-security-signin-account-geo-global-allow-countries = Países permitidos para todas as contas
admin-settings-help-security-signin-account-geo-global-allow-countries = Códigos ISO de países em maiúsculas permitidos para todas as contas, somados à lista de cada conta.
admin-settings-key-security-signin-account-geo-global-allow-ips = IPs permitidos para todas as contas
admin-settings-help-security-signin-account-geo-global-allow-ips = Endereços IP ou redes CIDR (um escritório ou VPN) permitidos para todas as contas, somados à lista de cada conta.
admin-settings-key-security-signin-account-geo-lookup-failure = Origem sem país (política da conta)
admin-settings-help-security-signin-account-geo-lookup-failure = Quando a origem não tem país detetado: permitir o início de sessão e registá-lo, ou negá-lo.
admin-settings-key-security-signin-account-geo-history-days = Histórico de países da conta (dias)
admin-settings-help-security-signin-account-geo-history-days = Quantos dias um país permanece no histórico de inícios de sessão da própria conta para a política de países invulgares. É guardado à parte do registo de autenticação, por isso encurtar o registo não o encurta.
admin-settings-key-security-geo-no-database = Sem base de países: comportamento por omissão
admin-settings-help-security-geo-no-database = O que as funcionalidades por país fazem quando nenhuma base está carregada: permitir, tratar a origem como país desconhecido, ou bloquear (o bloqueio aplica-se apenas a inícios de sessão). A definição própria de cada funcionalidade também se aplica e prevalece a mais restritiva.
admin-settings-key-security-geo-not-found = Endereço fora da base: comportamento por omissão
admin-settings-help-security-geo-not-found = O que as funcionalidades por país fazem quando há uma base carregada mas sem entrada para o endereço. Endereços privados, de loopback e link-local são redes locais e nunca são afetados.
admin-settings-key-security-signin-geo-no-database = Política da instância sem base de países
admin-settings-help-security-signin-geo-no-database = Quando a política de país do início de sessão da instância está ligada e nenhuma base está carregada: bloquear inícios de sessão (falha fechada) ou permiti-los sem verificação. As redes locais são sempre permitidas.
admin-settings-key-security-geo-session-lookup-failure = Alertas de sessão sem país
admin-settings-help-security-geo-session-lookup-failure = Quando não é possível determinar o país de um pedido com sessão iniciada: ignorar, ou emitir um alerta de sessão por sessão e por dia. Nunca bloqueia nem termina uma sessão.
admin-settings-key-security-protocol-framing-mode = Guarda de protocolo: delimitação do pedido
admin-settings-help-security-protocol-framing-mode = Classe de contrabando de pedidos: Content-Length em conjunto com Transfer-Encoding, Transfer-Encoding diferente de exatamente chunked (ou em HTTP/1.0 e HTTP/2), Content-Length não numérico ou em conflito. Impor responde 400 e fecha a ligação; detetar apenas regista. Uma isenção por prefixo de rota nunca se aplica a esta classe.
admin-settings-key-security-protocol-host-mode = Guarda de protocolo: sintaxe do Host
admin-settings-help-security-protocol-host-mode = Sintaxe do cabeçalho Host: em falta em HTTP/1.1, vazio, repetido, ou com credenciais, espaços ou carateres de caminho. Literais IPv6, portas e um ponto final são aceites. Impor responde 400 e fecha a ligação.
admin-settings-key-security-protocol-host-pinning-mode = Guarda de protocolo: Host igual ao nome público
admin-settings-help-security-protocol-host-pinning-mode = Host que não corresponde ao anfitrião de MW_PUBLIC_URL nem a um de allowedHosts. Não faz nada enquanto nenhum indicar um anfitrião. Detetar por omissão, porque proxies e verificações de estado podem enviar um nome interno.
admin-settings-key-security-protocol-path-control-mode = Guarda de protocolo: carateres de controlo no caminho
admin-settings-help-security-protocol-path-control-mode = NUL, carateres de controlo ou CR/LF codificados (%00, %0d, %0a) no caminho do pedido. Impor responde 400. Nunca é isenta por prefixo de rota.
admin-settings-key-security-protocol-target-mode = Guarda de protocolo: truques no alvo do pedido
admin-settings-help-security-protocol-target-mode = Codificação percentual dupla ou excessiva de pontos e barras, pontos codificados, segmentos com pontos, segmentos de caminho vazios (//), barras invertidas, bytes não ASCII e um alvo em forma absoluta com autoridade diferente do Host.
admin-settings-key-security-protocol-path-length-mode = Guarda de protocolo: comprimento do caminho e da consulta
admin-settings-help-security-protocol-path-length-mode = Caminho ou consulta mais longos do que maxPathBytes ou maxQueryBytes. Impor responde 414.
admin-settings-key-security-protocol-method-mode = Guarda de protocolo: métodos HTTP
admin-settings-help-security-protocol-method-mode = Método fora de allowedMethods (por omissão TRACE, TRACK, CONNECT e métodos desconhecidos ou em minúsculas). Impor responde 405.
admin-settings-key-security-protocol-duplicate-headers-mode = Guarda de protocolo: cabeçalhos de valor único repetidos
admin-settings-help-security-protocol-duplicate-headers-mode = Um cabeçalho que deve surgir uma só vez e surge mais vezes (Content-Type, Authorization, Origin, Referer, User-Agent, Sec-Fetch-*, cabeçalhos condicionais e de intervalo), um Content-Length repetido com valores iguais, ou cabeçalhos Cookie repetidos em HTTP/1.x.
admin-settings-key-security-protocol-forwarded-mode = Guarda de protocolo: cabeçalhos de reencaminhamento de pares não fiáveis
admin-settings-help-security-protocol-forwarded-mode = Forwarded, X-Forwarded-* ou X-Real-IP enviados por um par fora de MW_TRUSTED_PROXIES. Os cabeçalhos nunca são considerados fiáveis; isto regista a tentativa. Só conta para a proteção adaptativa quando há proxies fiáveis configurados.
admin-settings-key-security-protocol-header-hygiene-mode = Guarda de protocolo: higiene dos cabeçalhos
admin-settings-help-security-protocol-header-hygiene-mode = Número de cabeçalhos, um valor isolado ou o cabeçalho Cookie acima dos limites; bytes não ASCII em cabeçalhos; Upgrade ou Connection: upgrade fora da rota WebSocket; Connection a nomear cabeçalhos como Content-Length ou Host. Impor responde 431 para tamanho e número e 400 para o resto.
admin-settings-key-security-protocol-body-mode = Guarda de protocolo: corpo do pedido
admin-settings-help-security-protocol-body-mode = GET ou HEAD com corpo, Content-Length acima de maxBodyBytes (413), Expect diferente de 100-continue (417) ou sem corpo.
admin-settings-key-security-protocol-max-path-bytes = Guarda de protocolo: caminho mais longo (bytes)
admin-settings-help-security-protocol-max-path-bytes = Caminho de pedido mais longo antes de a classe de comprimento o reportar.
admin-settings-key-security-protocol-max-query-bytes = Guarda de protocolo: consulta mais longa (bytes)
admin-settings-help-security-protocol-max-query-bytes = Cadeia de consulta mais longa antes de a classe de comprimento a reportar.
admin-settings-key-security-protocol-max-header-count = Guarda de protocolo: máximo de cabeçalhos
admin-settings-help-security-protocol-max-header-count = Máximo de campos de cabeçalho num pedido antes de a classe de higiene o reportar. O limite rígido do próprio servidor (MW_HTTP_MAX_HEADERS) continua a aplicar-se.
admin-settings-key-security-protocol-max-header-value-bytes = Guarda de protocolo: valor de cabeçalho mais longo (bytes)
admin-settings-help-security-protocol-max-header-value-bytes = Valor de cabeçalho isolado mais longo antes de a classe de higiene o reportar.
admin-settings-key-security-protocol-max-cookie-bytes = Guarda de protocolo: maior cabeçalho Cookie (bytes)
admin-settings-help-security-protocol-max-cookie-bytes = Tamanho combinado dos cabeçalhos Cookie antes de a classe de higiene o reportar.
admin-settings-key-security-protocol-max-body-bytes = Guarda de protocolo: maior corpo declarado (bytes)
admin-settings-help-security-protocol-max-body-bytes = Maior Content-Length que a classe de corpo aceita sem o reportar. Mantenha-o acima do maior envio ou importação aceite por uma rota; uma isenção por prefixo pode levantá-lo para uma rota.
admin-settings-key-security-protocol-allowed-methods = Guarda de protocolo: métodos permitidos
admin-settings-help-security-protocol-allowed-methods = Métodos que a classe de métodos aceita. A predefinição inclui os verbos HTTP comuns e os de WebDAV, CalDAV e CardDAV; o servidor não monta rotas DAV de entrada, pelo que estes recebem 405 no encaminhador.
admin-settings-key-security-protocol-allowed-hosts = Guarda de protocolo: anfitriões adicionais aceites
admin-settings-help-security-protocol-allowed-hosts = Nomes de anfitrião aceites pela classe de fixação do Host, além do anfitrião de MW_PUBLIC_URL, por exemplo um nome interno usado por um proxy ou verificação de estado. Portas e ponto final são ignorados.
admin-settings-key-security-protocol-exempt-prefixes = Guarda de protocolo: prefixos de rota isentos
admin-settings-help-security-protocol-exempt-prefixes = Prefixos de rota (cada um a começar por / e com mais de um carater) em que as classes heurísticas não correm, para um cliente legítimo que precise, por exemplo uma rota de envio grande. Corresponde a segmentos completos do caminho. Deteções de delimitação e de controlo no caminho nunca são isentas, e / é ignorado.
admin-settings-key-security-health-mode = Acesso ao ponto de estado
admin-settings-help-security-health-mode = Quem pode aceder a /healthz e /readyz. internal-only: endereços de cliente de loopback, privados, link-local e unique-local. allowlist: esses mais as redes abaixo. open: qualquer pessoa. Os restantes recebem o mesmo 404 que um caminho desconhecido. Um pedido com o token MW_HEALTH_TOKEN é sempre admitido. O endereço do cliente é o resolvido através dos proxies de confiança: atrás de um proxy inverso sem MW_FORWARDED_MODE e MW_TRUSTED_PROXIES todos os pedidos parecem vir do endereço privado do proxy, pelo que toda a Internet é admitida.
admin-settings-key-security-health-networks = Redes do ponto de estado
admin-settings-help-security-health-networks = Endereços IP ou redes CIDR que podem aceder a /healthz e /readyz no modo allowlist, além dos intervalos internos, por exemplo um monitor de disponibilidade externo.

admin-settings-key-security-spray-enabled = Deteção de pulverização de palavras-passe
admin-settings-help-security-spray-enabled = Conta os nomes de utilizador distintos com que uma origem falha. Só é guardado, em memória, um hash com chave de cada nome.
admin-settings-key-security-spray-window-secs = Janela de pulverização (segundos)
admin-settings-help-security-spray-window-secs = Janela em que as falhas de início de sessão de uma origem são contadas por nome de utilizador distinto. Predefinição 900.
admin-settings-key-security-spray-challenge-at = Pulverização: limiar do desafio
admin-settings-help-security-spray-challenge-at = Nomes de utilizador distintos com falha, vindos de uma origem dentro da janela, que impõem o desafio de prova de trabalho a essa origem. Os inícios de sessão bem-sucedidos nunca contam, pelo que um endereço partilhado de escritório ou campus não é afetado. Predefinição 10.
admin-settings-key-security-spray-pace-at = Pulverização: limiar de ritmo
admin-settings-help-security-spray-pace-at = Nomes de utilizador distintos com falha que acrescentam espera entre tentativas da origem. Predefinição 15.
admin-settings-key-security-spray-lock-at = Pulverização: limiar de bloqueio
admin-settings-help-security-spray-lock-at = Nomes de utilizador distintos com falha que bloqueiam a origem durante o tempo de bloqueio, através do bloqueio de início de sessão existente. Predefinição 25.
admin-settings-key-security-spray-pace-secs = Pulverização: espera de ritmo (segundos)
admin-settings-help-security-spray-pace-secs = Segundos entre tentativas de uma origem no limiar de ritmo ou acima dele. Predefinição 10.
admin-settings-key-security-spray-lock-secs = Pulverização: duração do bloqueio (segundos)
admin-settings-help-security-spray-lock-secs = Duração do bloqueio temporário. Um administrador que desbloqueie a origem repõe também a sua contagem. Predefinição 900.
admin-settings-key-security-spray-known-multiplier = Pulverização: multiplicador de origem conhecida
admin-settings-help-security-spray-known-multiplier = Multiplicador dos três limiares para uma origem conhecida, com um início de sessão bem-sucedido recente. Predefinição 3.
admin-settings-key-security-spray-capacity = Pulverização: origens acompanhadas
admin-settings-help-security-spray-capacity = Máximo de origens acompanhadas em memória; as menos recentemente ativas são descartadas primeiro. Predefinição 20000.
admin-settings-key-security-spike-enabled = Deteção de picos em toda a instância
admin-settings-help-security-spike-enabled = Aprende uma linha de base de inícios de sessão falhados e entra em modo reforçado quando toda a instância está muito acima dela. Nunca bloqueia a instância.
admin-settings-key-security-spike-multiplier-percent = Pico: multiplicador (%)
admin-settings-help-security-spike-multiplier-percent = Um sinal conta quando atinge pelo menos esta percentagem da sua linha de base aprendida (400 = quatro vezes) e está acima do seu mínimo absoluto.
admin-settings-key-security-spike-min-failures-per-min = Pico: mínimo de falhas por minuto
admin-settings-help-security-spike-min-failures-per-min = Mínimo: falhas de início de sessão por minuto abaixo do qual o sinal de taxa de falhas nunca conta. Predefinição 20.
admin-settings-key-security-spike-min-sources = Pico: mínimo de origens com falhas
admin-settings-help-security-spike-min-sources = Mínimo: origens distintas com falhas num intervalo de cinco minutos abaixo do qual esse sinal nunca conta. Predefinição 10.
admin-settings-key-security-spike-min-usernames = Pico: mínimo de nomes de utilizador com falhas
admin-settings-help-security-spike-min-usernames = Mínimo: nomes de utilizador distintos com falha num intervalo de cinco minutos abaixo do qual esse sinal nunca conta. Predefinição 30.
admin-settings-key-security-spike-signals-required = Pico: sinais necessários
admin-settings-help-security-spike-signals-required = Sinais que têm de estar em simultâneo acima da linha de base e do mínimo. A assinatura de pulverização distribuída conta como dois. Predefinição 2.
admin-settings-key-security-spike-warmup-hours = Pico: aquecimento (horas)
admin-settings-help-security-spike-warmup-hours = Horas de tráfego observado antes de o modo reforçado poder começar. Até lá, a linha de base apenas aprende. Predefinição 48.
admin-settings-key-security-spike-adapt-hours = Pico: adaptação da linha de base (horas)
admin-settings-help-security-spike-adapt-hours = Constante de tempo da linha de base. Um valor maior absorve o crescimento mais lentamente. Um pico nunca atualiza a linha de base. Predefinição 168.
admin-settings-key-security-spike-duration-secs = Pico: duração do modo reforçado (segundos)
admin-settings-help-security-spike-duration-secs = Quanto tempo o modo reforçado dura após a última evidência de um pico; é prolongado enquanto os sinais se mantiverem acima de metade do nível de ativação. Predefinição 1800.
admin-settings-key-security-spike-force-challenge = Pico: impor desafio
admin-settings-help-security-spike-force-challenge = No modo reforçado, exige o desafio de prova de trabalho nos inícios de sessão anónimos de origens desconhecidas. Utilizadores autenticados e origens conhecidas não são afetados.
admin-settings-key-security-spike-pace-factor-percent = Pico: espera de início de sessão (%)
admin-settings-help-security-spike-pace-factor-percent = No modo reforçado, a espera de início de sessão das origens desconhecidas como percentagem da espera habitual. Predefinição 300.
admin-settings-key-security-session-binding-enabled = Associação da sessão ao cliente
admin-settings-help-security-session-binding-enabled = Associa cada sessão de navegador a hashes com chave dos atributos do cliente. Clientes nativos com token, chaves de API e clientes de protocolo estão isentos.
admin-settings-key-security-session-binding-attributes = Associação da sessão: atributos
admin-settings-help-security-session-binding-attributes = Atributos associados: browser, os, hints, language, country, network (IPv4 /16, IPv6 /48). A rede está desativada por predefinição porque as redes móveis mudam. Nomes desconhecidos são ignorados.
admin-settings-key-security-session-binding-strictness = Associação da sessão: rigor
admin-settings-help-security-session-binding-strictness = Tolerante aceita atualizações do navegador e a alteração de um único atributo ligeiro; rigoroso assinala qualquer diferença ligeira.
admin-settings-key-security-session-binding-webmail-action = Associação da sessão: ação no webmail
admin-settings-help-security-session-binding-webmail-action = O que faz uma discrepância numa sessão de webmail: desativado, detetar (apenas registar), step-up (pedir ao utilizador que confirme novamente a identidade) ou revogar a sessão. Predefinição: step-up.
admin-settings-key-security-session-binding-admin-action = Associação da sessão: ação na consola de administração
admin-settings-help-security-session-binding-admin-action = O que faz uma discrepância numa sessão da consola de administração: off, detect, step-up ou revoke. Predefinição revoke.
admin-settings-key-security-theft-enabled = Deteção de roubo de sessão
admin-settings-help-security-theft-enabled = Deteta a reutilização de um identificador de sessão rodado, viagens impossíveis e utilização simultânea a partir de países diferentes.
admin-settings-key-security-theft-rotation-grace-secs = Roubo: tolerância de rotação (segundos)
admin-settings-help-security-theft-rotation-grace-secs = Depois de uma sessão rodar, o identificador antigo pode ser apresentado de novo durante este tempo (um pedido em curso) antes de contar como roubo. Predefinição 30.
admin-settings-key-security-theft-min-travel-secs = Roubo: tempo mínimo de viagem (segundos)
admin-settings-help-security-theft-min-travel-secs = Uma mudança de país mais cedo do que isto após o pedido anterior é tratada como viagem impossível. A deteção do país pode ser imprecisa; VPN e redes móveis podem causar alterações falsas. Predefinição 3600.
admin-settings-key-security-theft-concurrent-use = Roubo: utilização simultânea
admin-settings-help-security-theft-concurrent-use = Assinala uma sessão usada alternadamente a partir de países (ou redes) diferentes em cinco minutos: off, country ou network. A deteção do país pode ser imprecisa; VPN e redes móveis podem causar alterações falsas.
admin-settings-key-security-theft-webmail-action = Roubo: resposta no webmail
admin-settings-help-security-theft-webmail-action = Resposta a viagem impossível ou utilização simultânea numa sessão de webmail: alert, step-up ou revoke. A reutilização de uma sessão rodada revoga sempre. Predefinição step-up.
admin-settings-key-security-theft-admin-action = Roubo: resposta na consola de administração
admin-settings-help-security-theft-admin-action = Resposta a viagem impossível ou utilização simultânea numa sessão da consola de administração: alert, step-up ou revoke. Predefinição revoke.
admin-settings-key-security-theft-retention-days = Roubo: retenção de registos (dias)
admin-settings-help-security-theft-retention-days = Quanto tempo se guardam os marcadores de sessões rodadas e os registos de segurança por sessão; defina pelo menos o tempo de vida da sessão mais longa. Predefinição 15.
admin-settings-key-security-alerts-country-change = Alerta de mudança de país
admin-settings-help-security-alerts-country-change = Avisa quando uma sessão iniciada é usada a partir de um país diferente do de origem. A deteção do país pode ser imprecisa; VPN e redes móveis podem causar alterações falsas. Os utilizadores podem alterá-lo se não estiver bloqueado; desativá-lo só é respeitado se o silenciamento for permitido.
admin-settings-key-security-alerts-country-change-enabled = Alerta de mudança de país: interruptor global
admin-settings-help-security-alerts-country-change-enabled = Desligado desativa o alerta de mudança de país para todos. A deteção do país pode ser imprecisa; VPN e redes móveis podem causar alterações falsas.
admin-settings-key-security-alerts-country-change-cooldown-secs = Alerta de mudança de país: intervalo (segundos)
admin-settings-help-security-alerts-country-change-cooldown-secs = Tempo mínimo entre alertas de mudança de país de uma sessão. Cada novo país alerta uma vez por sessão. Predefinição 300.
admin-settings-key-security-alerts-country-change-user-mute = Alerta de mudança de país: permitir silenciar
admin-settings-help-security-alerts-country-change-user-mute = Se um utilizador pode desativar o seu próprio alerta de mudança de país. Quando desligado, o servidor continua a alertar mesmo que a definição do utilizador esteja desligada.
admin-settings-key-security-alerts-channels = Canais dos alertas de segurança
admin-settings-help-security-alerts-channels = Como os avisos de segurança da sessão chegam ao utilizador: na aplicação, como mensagem na sua própria caixa de correio, ou ambos. Os utilizadores podem alterá-lo se não estiver bloqueado.
admin-settings-key-security-alerts-email-enabled = Alertas de segurança por correio
admin-settings-help-security-alerts-email-enabled = Permite que os avisos de segurança da sessão sejam entregues na caixa de correio do próprio utilizador. Não é enviada nenhuma mensagem por SMTP; sem sessão de entrega, o aviso fica na aplicação e no registo de auditoria.
admin-settings-key-security-alerts-sensitivity = Sensibilidade dos alertas de segurança
admin-settings-help-security-alerts-sensitivity = Baixa avisa apenas sobre localização e nunca pede nova autenticação nem revoga; normal segue as ações do administrador; alta duplica o intervalo de viagem e verifica também redes simultâneas. Os utilizadores podem alterá-la se não estiver bloqueada.
admin-settings-key-security-alerts-notice-retention-days = Avisos de segurança: retenção (dias)
admin-settings-help-security-alerts-notice-retention-days = Quanto tempo os avisos de segurança na aplicação são guardados por conta (no máximo 20 por conta). Predefinição 30.

# Editor de definições em linha e ecrã da política de anexos.
admin-settings-inline-effective = Em vigor:
admin-settings-inline-reset = Descartar alterações
admin-settings-inline-domains = Valores por domínio
admin-attachments-tab-lists = Listas de permissão e bloqueio
admin-attachments-tab-limits = Limites
admin-attachments-tab-delivery = Transferência e pré-visualização
admin-attachments-tab-warnings = Avisos
admin-attachments-tab-test = Testar um ficheiro
admin-attachments-tab-denied = Não tem acesso a este separador.
admin-attachments-group-lists = Listas de permissão e bloqueio
admin-attachments-group-limits = Limite de tamanho
admin-attachments-group-delivery = Transferência e pré-visualização
admin-attachments-group-warnings = Avisos
admin-attachments-add-extension = Extensão, por exemplo pdf ou .tar.gz
admin-attachments-add-mime = Tipo MIME, por exemplo image/png ou image/*
admin-attachments-add = Adicionar
admin-attachments-remove = Remover { $rule }
admin-attachments-filter = Filtrar a lista
admin-attachments-list-label = Regras desta lista
admin-attachments-count = { $count } de { $max } regras
admin-attachments-empty-list = Esta lista não tem regras.
admin-attachments-none-match = Nenhuma regra corresponde ao filtro.
admin-attachments-bulk = Colar várias
admin-attachments-bulk-add = Adicionar todas
admin-attachments-import = Importar um ficheiro de texto
admin-attachments-export = Exportar como texto
admin-attachments-err-extension = Não é uma extensão. Use letras, dígitos, hífenes e carateres de sublinhado, até 32 carateres; pontos podem separar partes, como em tar.gz.
admin-attachments-err-mime = Não é um tipo MIME. Use tipo/subtipo, ou tipo/* para todos os subtipos.
admin-attachments-err-long = Essa regra é demasiado longa.
admin-attachments-invalid = Não adicionadas, regras inválidas: { $entries }
admin-attachments-duplicates = Já existem na lista: { $rules }
admin-attachments-overflow = Uma lista tem no máximo { $max } regras. As restantes não foram adicionadas.
admin-attachments-conflict-blockedOverAllowed = { $rule } sobrepõe-se a { $other } na outra lista. As regras de bloqueio prevalecem, por isso fica bloqueado.
admin-attachments-conflict-blockedOverWarn = { $rule } sobrepõe-se a { $other } na outra lista. Um ficheiro bloqueado é recusado antes de qualquer aviso, por isso o aviso nunca aparece.
admin-attachments-conflict-allowedAndWarn = { $rule } sobrepõe-se a { $other } na outra lista. O ficheiro é permitido e mostra um aviso.
admin-attachments-bytes-unit = Unidade
admin-attachments-unlimited = Sem limite de tamanho
admin-attachments-bytes-equals = { $size } ({ $bytes } bytes)
admin-attachments-list-allowedExtensions = extensões permitidas
admin-attachments-list-allowedMimeTypes = tipos MIME permitidos
admin-attachments-list-blockedExtensions = extensões bloqueadas
admin-attachments-list-blockedMimeTypes = tipos MIME bloqueados
admin-attachments-list-warnExtensions = extensões com aviso
admin-attachments-list-warnMimeTypes = tipos MIME com aviso
admin-attachments-sim-title = Testar um ficheiro
admin-attachments-sim-help = Pergunta ao servidor como a política guardada trata um ficheiro com este nome, tipo e tamanho. Nada é alterado nem guardado. As mensagens e os anexos nunca são lidos.
admin-attachments-sim-filename = Nome do ficheiro
admin-attachments-sim-mime = Tipo MIME
admin-attachments-sim-size = Tamanho
admin-attachments-sim-run = Testar
admin-attachments-sim-invalid = Indique um nome de ficheiro e um tamanho igual ou superior a zero.
admin-attachments-sim-allowed = Permitido
admin-attachments-sim-warn = Permitido com aviso
admin-attachments-sim-blocked = Não entregue
admin-attachments-sim-preview-yes = A pré-visualização é permitida.
admin-attachments-sim-preview-no = A pré-visualização não é permitida.
admin-attachments-sim-checked = Tamanho verificado: { $size }.
admin-attachments-sim-matched = Regras correspondentes em: { $lists }.
admin-attachments-sim-matched-none = Nenhuma regra de permissão, bloqueio ou aviso correspondeu.
admin-attachments-reason-downloadsDisabled = As transferências estão desativadas.
admin-attachments-reason-attachmentTooLarge = O ficheiro excede o limite de tamanho.
admin-attachments-reason-attachmentBlocked = Uma regra de bloqueio corresponde.
admin-attachments-reason-attachmentNotAllowed = Existe uma lista de permissão e nada nela corresponde.
admin-attachments-reason-attachmentContainerRestricted = As mensagens anexadas e os ficheiros TNEF são recusados enquanto houver qualquer restrição ativa, porque o seu conteúdo não está listado.

admin-settings-key-mail-reply-images = Imagens em respostas e reencaminhamentos
admin-settings-help-mail-reply-images = Se uma resposta ou reencaminhamento inclui as imagens da mensagem original: perguntar (predefinição), permitir sempre, permitir só para domínios de remetentes fidedignos e perguntar nos restantes, ou recusar sempre. Bloqueie esta definição para a impor. As imagens só são lidas quando incluídas.
admin-settings-key-mail-reply-image-trusted-domains = Domínios de remetentes fidedignos para imagens
admin-settings-help-mail-reply-image-trusted-domains = Até 200 domínios exatos de remetentes cujas imagens são incluídas sem perguntar quando a política é domínios fidedignos. Os utilizadores acrescentam à sua lista a partir do pedido na citação, salvo se esta definição estiver bloqueada.

admin-settings-key-mail-send-recall-delay-seconds = Janela de anular envio (predefinição)
admin-settings-help-mail-send-recall-delay-seconds = Quantos segundos uma mensagem enviada espera na Caixa de saída, onde o remetente a pode recuperar, antes de ser entregue. 0 envia de imediato. Predefinição 10, até 1800 (30 minutos). Os utilizadores escolhem o seu valor até ao limite abaixo, salvo se bloquear este.
admin-settings-key-mail-send-recall-delay-max-seconds = Janela de anular envio (limite)
admin-settings-help-mail-send-recall-delay-max-seconds = A janela de anular envio mais longa que um utilizador pode escolher, em segundos. O servidor reduz um pedido mais longo a este valor. Predefinição e máximo 1800.
admin-settings-key-mail-send-allow-recall = Permitir recuperar mensagens enviadas
admin-settings-help-mail-send-allow-recall = Quando desativado, as mensagens saem de imediato e não podem ser recuperadas na Caixa de saída. Os envios agendados não são afetados; podem ser cancelados até à hora marcada.
admin-settings-key-mail-send-max-delayed-seconds = Horizonte de agendamento
admin-settings-help-mail-send-max-delayed-seconds = Com quanta antecedência uma mensagem pode ser agendada, em segundos. Predefinição 7776000 (90 dias), máximo 31536000 (1 ano). 0 desativa o envio agendado.
admin-settings-key-mail-send-max-queued = Mensagens em fila por caixa de correio
admin-settings-help-mail-send-max-queued = Quantas mensagens uma caixa de correio pode ter à espera na Caixa de saída (janela de anular ou agendadas) em simultâneo. Predefinição 200. Os envios seguintes são recusados com uma mensagem clara e nunca são descartados.
admin-attachments-sim-pick = Preencher a partir de um ficheiro (opcional)
admin-attachments-mime-toggle = Mostrar tipos MIME comuns
admin-attachments-mime-hint = Escolha um tipo comum ou escreva qualquer outro tipo/subtipo.
admin-attachments-mime-invalid = Isto não é um tipo/subtipo como text/plain. Será enviado como escrito.
admin-attachments-mime-group-documents = Documentos
admin-attachments-mime-group-images = Imagens
admin-attachments-mime-group-archives = Arquivos comprimidos
admin-attachments-mime-group-executables = Executáveis e scripts
admin-attachments-mime-group-media = Áudio e vídeo
admin-attachments-mime-group-email = Correio e calendário
admin-attachments-mime-group-other = Outros


# Consentimento de cookies
admin-settings-key-cookies-enabled = Controlo de consentimento de cookies
admin-settings-help-cookies-enabled = Mostrar o controlo de consentimento de cookies aos visitantes. Desativado mantém a aplicação como se comporta sem o controlo.

admin-settings-key-cookies-mode = Modelo de consentimento
admin-settings-help-cookies-mode = optIn: nada opcional é guardado até o visitante aceitar. optOut: as predefinições das categorias aplicam-se até o visitante rejeitar. noticeOnly: o visitante é informado, sem escolha.

admin-settings-key-cookies-region-mode = Modelo de consentimento nas regiões estritas
admin-settings-help-cookies-region-mode = O modelo usado para visitantes das regiões estritas. same usa também o modelo de consentimento acima.

admin-settings-key-cookies-strict-regions = Regiões estritas
admin-settings-help-cookies-strict-regions = Códigos de país ISO 3166-1 que usam o modelo de consentimento das regiões estritas. Por predefinição, os Estados da UE e do EEE, o Reino Unido e a Suíça.

admin-settings-key-cookies-region-header = Cabeçalho do país
admin-settings-help-cookies-region-header = Nome do cabeçalho do pedido, definido por um proxy ou CDN, que contém o código de país do visitante.

admin-settings-key-cookies-unknown-region = País desconhecido
admin-settings-help-cookies-unknown-region = Que modelo se aplica quando não é possível determinar o país: o das regiões estritas ou o normal.

admin-settings-key-cookies-functional-enabled = Oferecer cookies funcionais
admin-settings-help-cookies-functional-enabled = Oferecer a categoria de preferências e funcionalidades (tema, idioma, memória de disposição) no controlo de consentimento.

admin-settings-key-cookies-functional-default = Predefinição funcional
admin-settings-help-cookies-functional-default = Estado inicial da categoria funcional quando o modelo de consentimento permite predefinições.

admin-settings-key-cookies-analytics-enabled = Oferecer cookies de análise
admin-settings-help-cookies-analytics-enabled = Oferecer a categoria de análise no controlo de consentimento.

admin-settings-key-cookies-analytics-default = Predefinição de análise
admin-settings-help-cookies-analytics-default = Estado inicial da categoria de análise quando o modelo de consentimento permite predefinições.

admin-settings-key-cookies-marketing-enabled = Oferecer cookies de marketing
admin-settings-help-cookies-marketing-enabled = Oferecer a categoria de marketing no controlo de consentimento.

admin-settings-key-cookies-marketing-default = Predefinição de marketing
admin-settings-help-cookies-marketing-default = Estado inicial da categoria de marketing quando o modelo de consentimento permite predefinições.

admin-settings-key-cookies-layout = Disposição
admin-settings-help-cookies-layout = banner é uma barra na página, card é um cartão flutuante, modal é uma caixa de diálogo que retém a página até o visitante escolher.

admin-settings-key-cookies-position = Posição
admin-settings-help-cookies-position = Onde o controlo de consentimento aparece na página.

admin-settings-key-cookies-reject-prominent = Rejeitar tão visível como aceitar
admin-settings-help-cookies-reject-prominent = Mostrar Rejeitar tudo com o mesmo tamanho e estilo que Aceitar tudo.

admin-settings-key-cookies-policy-url = URL da política de cookies
admin-settings-help-cookies-policy-url = Ligação para a sua política de cookies, mostrada no controlo de consentimento.

admin-settings-key-cookies-privacy-url = URL da política de privacidade
admin-settings-help-cookies-privacy-url = Ligação para a sua política de privacidade, mostrada no controlo de consentimento.

admin-settings-key-cookies-policy-version = Versão da política
admin-settings-help-cookies-policy-version = Aumente este número quando a sua utilização de cookies mudar, para que os visitantes sejam questionados novamente.

admin-settings-key-cookies-lifetime-days = Validade do consentimento
admin-settings-help-cookies-lifetime-days = Dias durante os quais uma decisão se mantém válida antes de o visitante ser questionado novamente.

admin-settings-key-cookies-reprompt-on-version = Perguntar de novo numa nova versão
admin-settings-help-cookies-reprompt-on-version = Perguntar novamente aos visitantes quando a versão da política é diferente daquela em que decidiram.

admin-settings-key-cookies-honour-gpc = Respeitar o Global Privacy Control
admin-settings-help-cookies-honour-gpc = Tratar um sinal Global Privacy Control do navegador como rejeição de análise e marketing.

admin-settings-key-cookies-honour-dnt = Respeitar o Do Not Track
admin-settings-help-cookies-honour-dnt = Tratar um sinal Do Not Track do navegador como rejeição de análise e marketing.

admin-settings-key-cookies-log-consent = Manter registo de consentimento
admin-settings-help-cookies-log-consent = Manter um registo no servidor de cada decisão de consentimento, para estatísticas e para os seus próprios registos.

admin-settings-key-cookies-log-retention-days = Retenção do registo de consentimento
admin-settings-help-cookies-log-retention-days = Dias durante os quais as linhas do registo de consentimento são mantidas antes de serem eliminadas.

admin-settings-key-cookies-scan-interval-hours = Intervalo de análise de armazenamento
admin-settings-help-cookies-scan-interval-hours = Horas entre análises automáticas dos cookies e do armazenamento do navegador. 0 analisa apenas a pedido.

admin-settings-key-cookies-unclassified = Armazenamento não classificado
admin-settings-help-cookies-unclassified = report deixa em paz o armazenamento que nada classifica e lista-o para revisão. Os outros valores tratam-no como essa categoria até o classificar.

admin-settings-key-cookies-text-title = Título do controlo de consentimento
admin-settings-help-cookies-text-title = Título do controlo de consentimento por idioma. Vazio usa o texto incorporado.

admin-settings-key-cookies-text-body = Texto do controlo de consentimento
admin-settings-help-cookies-text-body = Texto explicativo do controlo de consentimento por idioma. Vazio usa o texto incorporado.

admin-settings-key-cookies-label-necessary = Nome da categoria estritamente necessários
admin-settings-help-cookies-label-necessary = Nome da categoria de cookies estritamente necessários por idioma. Vazio usa o nome incorporado.

admin-settings-key-cookies-description-necessary = Descrição da categoria estritamente necessários
admin-settings-help-cookies-description-necessary = Descrição da categoria de cookies estritamente necessários por idioma. Vazia usa a descrição incorporada.

admin-settings-key-cookies-label-functional = Nome da categoria funcionais
admin-settings-help-cookies-label-functional = Nome da categoria de cookies funcionais por idioma. Vazio usa o nome incorporado.

admin-settings-key-cookies-description-functional = Descrição da categoria funcionais
admin-settings-help-cookies-description-functional = Descrição da categoria de cookies funcionais por idioma. Vazia usa a descrição incorporada.

admin-settings-key-cookies-label-analytics = Nome da categoria de análise
admin-settings-help-cookies-label-analytics = Nome da categoria de cookies de análise por idioma. Vazio usa o nome incorporado.

admin-settings-key-cookies-description-analytics = Descrição da categoria de análise
admin-settings-help-cookies-description-analytics = Descrição da categoria de cookies de análise por idioma. Vazia usa a descrição incorporada.

admin-settings-key-cookies-label-marketing = Nome da categoria de marketing
admin-settings-help-cookies-label-marketing = Nome da categoria de cookies de marketing por idioma. Vazio usa o nome incorporado.

admin-settings-key-cookies-description-marketing = Descrição da categoria de marketing
admin-settings-help-cookies-description-marketing = Descrição da categoria de cookies de marketing por idioma. Vazia usa a descrição incorporada.

admin-settings-key-encryption-rotation-days = Intervalo de rotação da chave da base de dados (dias)
admin-settings-help-encryption-rotation-days = Dias após a última alteração da chave em que a chave da base de dados é indicada como a necessitar de rotação. 0 não define prazo. A chave nunca é guardada nas definições.
admin-settings-key-encryption-warnings-enabled = Indicar pontos de cifragem
admin-settings-help-encryption-warnings-enabled = Mostra áreas sem cifragem e uma rotação de chave em atraso como ponto a rever na avaliação da implementação.
admin-settings-key-retention-sweeper-enabled = Limpeza de retenção
admin-settings-help-retention-sweeper-enabled = Executa a limpeza diária que elimina registos mais antigos do que os limites desta página. Desativada, todos os registos são mantidos até voltar a ativar.
admin-settings-key-retention-sweeper-batch-rows = Registos por lote
admin-settings-help-retention-sweeper-batch-rows = Registos que cada instrução de eliminação remove. Lotes menores mantêm os bloqueios da base de dados durante menos tempo.
admin-settings-key-retention-sweeper-max-batches = Lotes por área e execução
admin-settings-help-retention-sweeper-max-batches = Máximo de instruções de eliminação por área numa execução. Uma área com mais registos antigos continua na execução seguinte.
admin-settings-key-retention-sweeper-jitter-minutes = Dispersão da hora de início (minutos)
admin-settings-help-retention-sweeper-jitter-minutes = A execução seguinte começa um número aleatório de minutos, até este valor, após 24 horas, para que vários servidores não limpem em simultâneo.
admin-settings-key-retention-sweeper-vacuum-after-rows = Libertar espaço após (registos)
admin-settings-help-retention-sweeper-vacuum-after-rows = Quando uma execução elimina pelo menos este número de registos, a base de dados é compactada (VACUUM). 0 nunca compacta após a limpeza; a tarefa semanal de vacuum é independente.
admin-settings-key-retention-password-change-audit-days = Registos de alteração de palavra-passe (dias)
admin-settings-help-retention-password-change-audit-days = Dias durante os quais se guarda um registo de alteração de palavra-passe (conta, método, resultado). 0 mantém para sempre.
admin-settings-key-retention-sso-login-audit-days = Registos de início de sessão SSO (dias)
admin-settings-help-retention-sso-login-audit-days = Dias durante os quais se guarda um registo de início de sessão SSO (fornecedor, identificador com hash, resultado). 0 mantém para sempre.
admin-settings-key-retention-dlp-audit-days = Registos de prevenção de perda de dados (dias)
admin-settings-help-retention-dlp-audit-days = Dias durante os quais se guarda o registo de uma correspondência com uma regra de prevenção de perda de dados. 0 mantém para sempre.
admin-settings-key-retention-assist-audit-days = Registos de acesso do assistente (dias)
admin-settings-help-retention-assist-audit-days = Dias durante os quais se guarda o registo de um assistente a usar uma capacidade (autor, capacidade, resumo do âmbito). 0 mantém para sempre.
admin-settings-key-retention-alert-events-days = Registos de alertas disparados (dias)
admin-settings-help-retention-alert-events-days = Dias durante os quais se guarda o registo de um alerta de administrador disparado. 0 mantém para sempre.
admin-settings-key-retention-job-runs-days = Histórico de tarefas em segundo plano (dias)
admin-settings-help-retention-job-runs-days = Dias durante os quais se guarda uma execução terminada de uma tarefa em segundo plano. Uma execução em curso nunca é removida. 0 mantém o histórico para sempre.
admin-settings-key-retention-outbox-days = Registos de envio concluídos ou cancelados (dias)
admin-settings-help-retention-outbox-days = Dias durante os quais se guarda o registo de envio de uma mensagem entregue ou cancelada. Uma mensagem em espera, em nova tentativa, falhada ou incerta nunca é removida. 0 mantém para sempre.
admin-settings-key-retention-expired-credentials-grace-days = Credenciais expiradas (dias após expirar)
admin-settings-help-retention-expired-credentials-grace-days = Dias durante os quais se guarda um dispositivo memorizado, desafio de início de sessão, token, token OAuth, nonce de webhook, contador de falhas por origem ou ligação de imagem depois de expirar. 0 remove na execução seguinte.
admin-settings-key-retention-ip-addresses-days = Reduzir endereços IP guardados após (dias)
admin-settings-help-retention-ip-addresses-days = Passado este número de dias, o endereço IP no histórico de autenticação e nas entradas de auditoria é truncado ou convertido em hash e o registo é mantido. 0 mantém os endereços tal como foram guardados.
admin-settings-key-retention-ip-addresses-mode = Método de redução de IP
admin-settings-help-retention-ip-addresses-mode = Truncar mantém o prefixo /24 de IPv4 ou /48 de IPv6. Hash substitui o endereço por um hash curto com chave que continua a agrupar o mesmo endereço.
admin-settings-key-retention-user-enabled = Os utilizadores podem definir regras de retenção
admin-settings-help-retention-user-enabled = Os utilizadores podem definir regras de retenção para as suas pastas e mensagens. Desativado, as regras existentes deixam de correr; as regras de toda a organização continuam a correr.
admin-settings-key-retention-user-min-days = Mínimo de dias antes de uma regra eliminar correio
admin-settings-help-retention-user-min-days = Uma regra de utilizador que elimina correio não atua sobre correio mais recente do que isto. Um valor menor é recusado ao guardar a regra e elevado quando corre.
admin-settings-key-retention-user-max-days = Máximo de dias que uma regra pode esperar para eliminar correio
admin-settings-help-retention-user-max-days = Uma regra de utilizador que elimina correio não pode esperar mais do que isto. 0 não define limite máximo. Um valor maior é recusado ao guardar a regra e reduzido quando corre.
admin-settings-key-retention-user-max-rules = Máximo de regras de retenção por utilizador
admin-settings-help-retention-user-max-rules = O máximo de regras de retenção que um utilizador pode manter.
admin-settings-key-retention-user-allow-permanent-delete = As regras de utilizador podem eliminar correio definitivamente
admin-settings-help-retention-user-allow-permanent-delete = Desativado, uma regra de eliminação move sempre o correio para o Lixo e o período de anulação aplica-se antes de ser removido.
admin-settings-key-retention-user-undo-days = Período de anulação das regras de retenção (dias)
admin-settings-help-retention-user-undo-days = Dias que o correio movido para o Lixo por uma regra de retenção lá fica antes de ser removido. Um utilizador pode escolher um período menor. 0 remove na execução seguinte.
admin-settings-key-retention-user-mandatory = Regras de correio de toda a organização
admin-settings-help-retention-user-mandatory = Regras que todas as contas recebem, como entradas função-da-pasta:dias, por exemplo trash:30 ou junk:30. O correio nessa pasta com mais dias do que o indicado é removido. Um utilizador não pode alterar, pausar nem excluir correio destas regras. O correio de uma conta sob retenção legal é ignorado.
admin-settings-key-retention-user-protected-folders = Pastas que as regras de retenção nunca tocam
admin-settings-help-retention-user-protected-folders = Pastas em que nenhuma regra de utilizador atua, por função (drafts, sent, inbox, archive) ou por nome. Uma pasta protegida prevalece sobre uma regra de toda a organização para a mesma pasta.
admin-settings-key-retention-user-templates = Modelos de retenção oferecidos aos utilizadores
admin-settings-help-retention-user-templates = Modelos que os utilizadores podem adotar nas Definições, por id: newsletters30, receipts365, notifications14, trash30, junk30, read-archive180.
admin-settings-key-retention-user-run-for-restricted = Executar regras de utilizador em contas com tratamento limitado
admin-settings-help-retention-user-run-for-restricted = Se as regras de retenção dos utilizadores também correm em contas sob limitação do tratamento. Desativado, essas contas são ignoradas.
admin-settings-key-retention-user-interval-hours = Horas entre execuções da retenção de utilizador
admin-settings-help-retention-user-interval-hours = Horas entre execuções agendadas da tarefa de retenção de utilizador para uma conta.
admin-settings-key-retention-user-batch-messages = Mensagens por chamada de retenção
admin-settings-help-retention-user-batch-messages = Mensagens tratadas numa chamada de mover ou eliminar. São usadas no máximo 200.
admin-settings-key-retention-user-max-per-run = Máximo de mensagens alteradas por conta e execução
admin-settings-help-retention-user-max-per-run = O máximo de mensagens que a tarefa de retenção de utilizador altera para uma conta numa execução. O resto aguarda a execução seguinte.
admin-settings-key-retention-user-pause-ms = Pausa entre lotes de retenção (ms)
admin-settings-help-retention-user-pause-ms = Pausa entre lotes, em milissegundos, para que uma limpeza grande não sobrecarregue o servidor de correio.
admin-settings-key-retention-user-allow-strip-attachments = Os utilizadores podem remover anexos de correio antigo
admin-settings-help-retention-user-allow-strip-attachments = Se os utilizadores podem criar regras que removem anexos grandes de correio antigo. Desativado por predefinição. Enquanto estiver desativado, a ação fica oculta no editor de regras, uma regra que a use é recusada ao guardar e as regras guardadas antes são ignoradas quando a tarefa corre.
admin-settings-key-retention-user-strip-min-age-days = Mínimo de dias antes de remover anexos
admin-settings-help-retention-user-strip-min-age-days = Mínimo de dias que uma mensagem deve ter para uma regra poder remover os seus anexos. Um valor menor é recusado ao guardar a regra e aumentado quando corre.
admin-settings-key-retention-user-strip-min-attachment-kb = Menor anexo removido (KB)
admin-settings-help-retention-user-strip-min-attachment-kb = Só são removidos anexos com pelo menos este tamanho. Os anexos menores ficam na mensagem.
admin-settings-key-retention-user-strip-keep-inline-images = Manter imagens incorporadas
admin-settings-help-retention-user-strip-keep-inline-images = Se as imagens mostradas no corpo da mensagem são mantidas quando os anexos são removidos.
admin-settings-key-retention-user-strip-undo-days = Janela de anulação depois de remover anexos (dias)
admin-settings-help-retention-user-strip-undo-days = Dias que a mensagem original fica no Lixo depois de os anexos serem removidos. -1 segue a janela de anulação das regras de retenção. 0 elimina o original de imediato.
admin-settings-key-retention-user-calendar-enabled = Os utilizadores podem eliminar eventos de calendário terminados
admin-settings-help-retention-user-calendar-enabled = Se os utilizadores podem escolher calendários cujos eventos são eliminados passado um número de dias depois de terminarem. Desativado por predefinição. Enquanto estiver desativado, a opção fica oculta nas Definições, uma escolha é recusada ao guardar e as escolhas guardadas antes não são executadas.
admin-settings-key-retention-user-calendar-min-days = Mínimo de dias antes de eliminar eventos terminados
admin-settings-help-retention-user-calendar-min-days = Mínimo de dias depois de um evento terminar para uma regra o poder eliminar. Um valor menor é recusado ao guardar e aumentado quando corre.
admin-settings-key-retention-user-calendar-max-days = Máximo de dias antes de eliminar eventos terminados
admin-settings-help-retention-user-calendar-max-days = Máximo de dias que um utilizador pode esperar antes de os eventos terminados serem eliminados. Um valor maior é recusado ao guardar e reduzido quando corre.
admin-settings-key-retention-user-notes-enabled = Os utilizadores podem remover notas sem alterações
admin-settings-help-retention-user-notes-enabled = Se os utilizadores podem optar por remover notas não alteradas há um número de dias. Desativado por predefinição. As notas removidas podem ser restauradas até ao fim da janela de anulação das regras de retenção.
admin-settings-key-retention-user-notes-min-days = Mínimo de dias antes de remover notas sem alterações
admin-settings-help-retention-user-notes-min-days = Mínimo de dias que uma nota deve estar sem alterações para uma regra a poder remover. Um valor menor é recusado ao guardar e aumentado quando corre.
admin-settings-key-retention-user-notes-max-days = Máximo de dias antes de remover notas sem alterações
admin-settings-help-retention-user-notes-max-days = Máximo de dias que um utilizador pode esperar antes de as notas sem alterações serem removidas. Um valor maior é recusado ao guardar e reduzido quando corre.
admin-settings-key-retention-class-short-days = Limite máximo da classe curta (dias)
admin-settings-help-retention-class-short-days = Limite máximo para dados operacionais: sessões, tokens, limites de pedidos, histórico de tarefas e métricas. Aplica-se quando o limite de classe está ativo.
admin-settings-key-retention-class-medium-days = Limite máximo da classe média (dias)
admin-settings-help-retention-class-medium-days = Limite máximo para histórico de inícios de sessão, proteção de pedidos e avisos de segurança. Não pode ser inferior à classe curta; um valor menor é elevado até lá.
admin-settings-key-retention-class-long-days = Retenção da classe longa (dias)
admin-settings-help-retention-class-long-days = Dias em que a classe longa (auditoria de segurança, ações de administradores, pedidos, consentimento, marcas de eliminação) é guardada, arquivo incluído. 0 guarda para sempre e a consola avisa. Não pode ser inferior à classe média.
admin-settings-key-retention-class-enforce = Sujeitar cada área ao máximo da sua classe
admin-settings-help-retention-class-enforce = Ativo, o limite próprio de cada área fica sujeito ao máximo da sua classe e 0 (manter) conta como o máximo. Desativado, os limites por área mantêm-se.
admin-settings-key-retention-archive-enabled = Arquivar registos antigos da classe longa
admin-settings-help-retention-archive-enabled = Passar os registos antigos da classe longa para ficheiros de arquivo comprimidos e selados em vez de os eliminar.
admin-settings-key-retention-archive-directory = Pasta do arquivo
admin-settings-help-retention-archive-directory = Pasta dos ficheiros de arquivo, absoluta ou relativa à pasta de trabalho do servidor. Segmentos de pasta superior (..) são recusados.
admin-settings-key-retention-archive-batch-rows = Registos por ficheiro de arquivo
admin-settings-help-retention-archive-batch-rows = Registos escritos num ficheiro de arquivo.
admin-settings-key-retention-archive-max-segments = Ficheiros de arquivo por área e execução
admin-settings-help-retention-archive-max-segments = Ficheiros de arquivo que uma execução pode escrever para cada área. O resto aguarda a execução seguinte.
admin-settings-key-retention-archive-key-generation = Geração da chave de selagem do arquivo
admin-settings-help-retention-archive-key-generation = Geração da chave que sela os novos ficheiros de arquivo. Aumente-a para rodar a chave; os ficheiros anteriores continuam a verificar-se com a sua própria geração.
admin-settings-key-retention-archive-verify-days = Dias entre verificações do arquivo
admin-settings-help-retention-archive-verify-days = Dias entre verificações de integridade dos ficheiros de arquivo.
admin-settings-key-retention-archive-legal-hold = Retenção legal do arquivo
admin-settings-help-retention-archive-legal-hold = Manter todos os ficheiros de arquivo, seja qual for o limite da classe longa.
admin-settings-key-logging-file-enabled = Escrever ficheiros de registo
admin-settings-help-logging-file-enabled = Escreve também o registo do servidor em ficheiros rotativos. Desativado, o registo vai apenas para a saída padrão, que é o habitual num contentor.
admin-settings-key-logging-file-directory = Diretório dos registos
admin-settings-help-logging-file-directory = Diretório para os ficheiros de registo, absoluto ou relativo ao diretório de trabalho do servidor. Segmentos de diretório pai (..) são recusados.
admin-settings-key-logging-file-max-size-mb = Rodar ao atingir (MB)
admin-settings-help-logging-file-max-size-mb = O ficheiro de registo atual é fechado e começa um novo quando atinge este tamanho.
admin-settings-key-logging-file-rotate-hours = Rodar ao atingir idade (horas)
admin-settings-help-logging-file-rotate-hours = O ficheiro de registo atual é rodado quando tem esta idade. 0 roda apenas por tamanho.
admin-settings-key-logging-file-max-age-days = Manter ficheiros rodados (dias)
admin-settings-help-logging-file-max-age-days = Os ficheiros de registo rodados mais antigos do que isto são eliminados.
admin-settings-key-logging-file-max-files = Máximo de ficheiros rodados
admin-settings-help-logging-file-max-files = Os ficheiros rodados mais antigos para além desta contagem são eliminados.
admin-settings-key-logging-file-max-total-mb = Tamanho total máximo (MB)
admin-settings-help-logging-file-max-total-mb = Os ficheiros rodados mais antigos são eliminados até o diretório de registos ficar abaixo deste tamanho.
admin-settings-key-logging-file-compress = Comprimir ficheiros rodados
admin-settings-help-logging-file-compress = Os ficheiros de registo rodados são comprimidos com gzip.
admin-settings-key-logging-level = Nível de registo
admin-settings-help-logging-level = O nível para os componentes sem nível próprio abaixo. A variável de ambiente MW_LOG define o nível no arranque até esta definição ser lida.
admin-settings-key-logging-component-levels = Níveis de registo por componente
admin-settings-help-logging-component-levels = Uma entrada componente=nível por linha, por exemplo mw_imap=debug. Os níveis são error, warn, info, debug e trace.
admin-settings-key-logging-redaction-addresses = Endereços de email nos registos
admin-settings-help-logging-redaction-addresses = Completo deixa os endereços como registados. Truncado mantém a primeira letra e o domínio. Hash substitui a parte local por um hash curto. Nenhum remove o endereço.
admin-settings-key-logging-redaction-ips = Endereços IP nos registos
admin-settings-help-logging-redaction-ips = Completo deixa os endereços como registados. Truncado mantém o prefixo /24 de IPv4 ou /48 de IPv6. Hash substitui o endereço por um hash curto. Nenhum remove-o.
admin-settings-key-logging-redaction-tokens = Segredos nos registos
admin-settings-help-logging-redaction-tokens = Remove dos registos tokens de portador, chaves de API, palavras-passe em URLs e segredos semelhantes.
admin-settings-key-retention-sessions-idle-days = Sessões não utilizadas (dias)
admin-settings-help-retention-sessions-idle-days = Dias durante os quais um registo de sessão de navegador ou cliente nativo, com o seu endereço e agente de utilizador, pode ficar sem uso antes de ser eliminado. Os limites de sessão aplicam-se primeiro; isto só remove registos que ficaram para trás. 0 mantém.

admin-settings-key-policy-public-pages = Páginas públicas de política
admin-settings-help-policy-public-pages = Disponibiliza a política de privacidade gerada em /privacy e a política de cookies em /cookies-policy sem início de sessão.
admin-settings-key-policy-auto-version = Versões automáticas da política
admin-settings-help-policy-auto-version = Regista uma nova versão da política quando muda uma definição que a política descreve. Desligado: as alterações aguardam a publicação.
admin-settings-key-policy-reconsent-on-change = Pedir novamente consentimento de cookies numa nova versão
admin-settings-help-policy-reconsent-on-change = Aumenta a versão da política de cookies quando é registada uma nova versão da política, para que os visitantes sejam questionados de novo (requer cookies.repromptOnVersion).
admin-settings-key-policy-controller-name = Nome do responsável pelo tratamento
admin-settings-help-policy-controller-name = Nome da organização que decide porquê e como os dados são tratados, apresentado na política de privacidade.
admin-settings-key-policy-controller-address = Morada do responsável pelo tratamento
admin-settings-help-policy-controller-address = Morada postal do responsável pelo tratamento, apresentada na política de privacidade.
admin-settings-key-policy-legal-bases = Fundamentos jurídicos
admin-settings-help-policy-legal-bases = Os fundamentos jurídicos em que se baseia, nas suas palavras, apresentados na política de privacidade.
admin-settings-key-policy-hosting-provider = Fornecedor de alojamento
admin-settings-help-policy-hosting-provider = Quem aloja os dados e onde, apresentado na política de privacidade.
admin-settings-key-policy-hosting-transfers = Transferências para fora do país de alojamento
admin-settings-help-policy-hosting-transfers = Eventuais transferências de dados para outros países e as garantias que utiliza, apresentadas na política de privacidade.
admin-settings-key-policy-supervisory-authority = Autoridade de controlo
admin-settings-help-policy-supervisory-authority = A autoridade à qual os utilizadores podem apresentar reclamação, apresentada na política de privacidade.
admin-settings-key-dpia-suggest = Sugerir avaliações de impacto
admin-settings-help-dpia-suggest = Lista uma avaliação de impacto sugerida quando o assistente, o rastreio de abertura ou a análise estão ativos e não existe nenhuma.
admin-settings-key-dpia-review-months = Intervalo de revisão das avaliações de impacto
admin-settings-help-dpia-review-months = Meses até à data de revisão definida quando uma avaliação é aprovada.
admin-settings-key-dpia-reminder-days = Janela de lembrete das avaliações de impacto
admin-settings-help-dpia-reminder-days = Dias antes da data de revisão em que uma avaliação é listada como a vencer.
admin-settings-key-restriction-enabled = Limitação do tratamento
admin-settings-help-restriction-enabled = Se um administrador ou um pedido aprovado pode limitar o tratamento dos dados de uma pessoa.
admin-settings-key-restriction-auto-apply-on-approval = Limitar quando um pedido é aprovado
admin-settings-help-restriction-auto-apply-on-approval = Aplica a limitação assim que um pedido de limitação é aprovado. Desligado: um administrador aplica-a em Conformidade > Limitações.
admin-settings-key-restriction-default-expiry-days = Duração predefinida da limitação (dias)
admin-settings-help-restriction-default-expiry-days = Dias até uma nova limitação terminar sozinha. 0 mantém-na até alguém a levantar.
admin-settings-key-restriction-notify-user = Avisar a pessoa
admin-settings-help-restriction-notify-user = Envia à pessoa um aviso quando uma limitação é aplicada ou levantada.
admin-settings-key-restriction-scope-indexing = Pausar indexação de pesquisa e incorporações
admin-settings-help-restriction-scope-indexing = Se indexação de pesquisa e incorporações fica em pausa por predefinição numa nova limitação.
admin-settings-key-restriction-scope-assistant = Pausar o assistente
admin-settings-help-restriction-scope-assistant = Se o assistente fica em pausa por predefinição numa nova limitação.
admin-settings-key-restriction-scope-analytics = Pausar análise e registo de abertura
admin-settings-help-restriction-scope-analytics = Se análise e registo de abertura fica em pausa por predefinição numa nova limitação.
admin-settings-key-restriction-scope-classification = Pausar regras e arquivo automático
admin-settings-help-restriction-scope-classification = Se regras e arquivo automático fica em pausa por predefinição numa nova limitação.
admin-settings-key-restriction-scope-push = Pausar notificações push
admin-settings-help-restriction-scope-push = Se notificações push fica em pausa por predefinição numa nova limitação.
admin-settings-key-restriction-scope-third-party = Pausar serviços ligados e extensões
admin-settings-help-restriction-scope-third-party = Se serviços ligados e extensões fica em pausa por predefinição numa nova limitação.
admin-settings-key-consent-enabled = Consentimento por finalidade
admin-settings-help-consent-enabled = Mostra as finalidades e as escolhas de consentimento aos utilizadores e aplica-as em execução.
admin-settings-key-consent-receipts-retention-days = Recibos de consentimento conservados (dias)
admin-settings-help-consent-receipts-retention-days = Dias durante os quais os recibos de consentimento são conservados. 0 mantém-nos até a pessoa ser eliminada.
admin-settings-key-consent-art22-notice = Aviso de tratamento automatizado
admin-settings-help-consent-art22-notice = Mostra aos utilizadores o aviso em linguagem simples sobre o assistente e a pesquisa, com os interruptores por função.
admin-settings-key-consent-analytics-basis = Fundamento jurídico: contagens de utilização
admin-settings-help-consent-analytics-basis = O fundamento jurídico mostrado aos utilizadores para contagens de utilização. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-analytics-text = Texto próprio: contagens de utilização
admin-settings-help-consent-analytics-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-consent-analytics-tag-basis = Fundamento jurídico: script do fornecedor de análise
admin-settings-help-consent-analytics-tag-basis = O fundamento jurídico mostrado aos utilizadores para script do fornecedor de análise. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-analytics-tag-text = Texto próprio: script do fornecedor de análise
admin-settings-help-consent-analytics-tag-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-consent-assistant-basis = Fundamento jurídico: assistente
admin-settings-help-consent-assistant-basis = O fundamento jurídico mostrado aos utilizadores para assistente. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-assistant-version = Versão do texto: assistente
admin-settings-help-consent-assistant-version = Aumente este número quando o texto ou o tratamento mudar; quem aceitou uma versão anterior é questionado de novo.
admin-settings-key-consent-assistant-text = Texto próprio: assistente
admin-settings-help-consent-assistant-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-consent-push-basis = Fundamento jurídico: notificações push
admin-settings-help-consent-push-basis = O fundamento jurídico mostrado aos utilizadores para notificações push. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-push-version = Versão do texto: notificações push
admin-settings-help-consent-push-version = Aumente este número quando o texto ou o tratamento mudar; quem aceitou uma versão anterior é questionado de novo.
admin-settings-key-consent-push-text = Texto próprio: notificações push
admin-settings-help-consent-push-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-consent-open-tracking-basis = Fundamento jurídico: registo de abertura
admin-settings-help-consent-open-tracking-basis = O fundamento jurídico mostrado aos utilizadores para registo de abertura. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-open-tracking-version = Versão do texto: registo de abertura
admin-settings-help-consent-open-tracking-version = Aumente este número quando o texto ou o tratamento mudar; quem aceitou uma versão anterior é questionado de novo.
admin-settings-key-consent-open-tracking-text = Texto próprio: registo de abertura
admin-settings-help-consent-open-tracking-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-consent-remote-content-basis = Fundamento jurídico: imagens remotas
admin-settings-help-consent-remote-content-basis = O fundamento jurídico mostrado aos utilizadores para imagens remotas. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-remote-content-text = Texto próprio: imagens remotas
admin-settings-help-consent-remote-content-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-consent-integrations-basis = Fundamento jurídico: serviços ligados
admin-settings-help-consent-integrations-basis = O fundamento jurídico mostrado aos utilizadores para serviços ligados. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-integrations-version = Versão do texto: serviços ligados
admin-settings-help-consent-integrations-version = Aumente este número quando o texto ou o tratamento mudar; quem aceitou uma versão anterior é questionado de novo.
admin-settings-key-consent-integrations-text = Texto próprio: serviços ligados
admin-settings-help-consent-integrations-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-consent-telemetry-basis = Fundamento jurídico: medições de tempo de carregamento
admin-settings-help-consent-telemetry-basis = O fundamento jurídico mostrado aos utilizadores para medições de tempo de carregamento. Só o consentimento faz a função esperar por um sim; os outros fundamentos aplicam-se a menos que a pessoa retire. O administrador decide qual é o correto.
admin-settings-key-consent-telemetry-text = Texto próprio: medições de tempo de carregamento
admin-settings-help-consent-telemetry-text = O seu texto para esta finalidade, por idioma. Vazio usa o texto incluído.
admin-settings-key-breach-enabled = Registo de violações
admin-settings-help-breach-enabled = Ativa o registo e o relógio de notificação.
admin-settings-key-breach-notice-hours = Horas para notificar a autoridade
admin-settings-help-breach-notice-hours = Horas desde o conhecimento até à notificação à autoridade. A janela habitual é de 72.
admin-settings-key-breach-reminders-hours = Momentos dos lembretes
admin-settings-help-breach-reminders-hours = Horas antes do prazo que geram um lembrete, por exemplo 6, 24 e 48.
admin-settings-key-breach-reminders-overdue-repeat-hours = Repetição após o prazo
admin-settings-help-breach-reminders-overdue-repeat-hours = Horas entre lembretes depois de passado o prazo. 0 lembra uma vez.
admin-settings-key-breach-authority-name = Autoridade de controlo
admin-settings-help-breach-authority-name = Nome impresso na notificação à autoridade.
admin-settings-key-breach-authority-url = Página de notificação da autoridade
admin-settings-help-breach-authority-url = Endereço da página de notificação da autoridade.
admin-settings-key-breach-authority-contact = Contacto da autoridade
admin-settings-help-breach-authority-contact = Dados de contacto da autoridade.
admin-settings-key-breach-dpo-name = Nome do contacto de proteção de dados
admin-settings-help-breach-dpo-name = Nome indicado como ponto de contacto nas notificações.
admin-settings-key-breach-dpo-email = Email do contacto de proteção de dados
admin-settings-help-breach-dpo-email = Endereço indicado como ponto de contacto nas notificações.
admin-settings-key-breach-dpo-phone = Telefone do contacto de proteção de dados
admin-settings-help-breach-dpo-phone = Telefone indicado nas notificações.
admin-settings-key-breach-template-subject = Assunto da mensagem
admin-settings-help-breach-template-subject = Assunto da mensagem às pessoas afetadas, por idioma.
admin-settings-key-breach-template-body = Texto da mensagem
admin-settings-help-breach-template-body = Texto da mensagem às pessoas afetadas, por idioma.
admin-settings-key-breach-notify-audit = Registar avisos no registo de auditoria
admin-settings-help-breach-notify-audit = Lembretes e deteções tornam-se eventos de segurança.
admin-settings-key-breach-notify-webhook-urls = Endereços de webhook
admin-settings-help-breach-notify-webhook-urls = Endereços informados sobre lembretes e mensagens. Trate-os como segredos; cada chamada é assinada.
admin-settings-key-breach-notify-operator-addresses = Caixas dos operadores
admin-settings-help-breach-notify-operator-addresses = Endereços de caixas locais que recebem os lembretes na sua caixa de entrada.
admin-settings-key-breach-subjects-in-app = Aviso na conta da pessoa
admin-settings-help-breach-subjects-in-app = Mostra a mensagem dentro da conta da pessoa.
admin-settings-key-breach-subjects-inbox = Mensagem na caixa da pessoa
admin-settings-help-breach-subjects-inbox = Entrega a mensagem na própria caixa da pessoa.
admin-settings-key-breach-subjects-webhook = Enviar também por webhook
admin-settings-help-breach-subjects-webhook = Envia o texto da mensagem também para os endereços de webhook.
admin-settings-key-breach-retention-years = Retenção do registo em anos
admin-settings-help-breach-retention-years = Anos que um incidente fechado permanece no registo.
admin-settings-key-breach-auto-enabled = Automatizações
admin-settings-help-breach-auto-enabled = Abre rascunhos de incidentes a partir de deteções.
admin-settings-key-breach-auto-start-clock = Relógio do rascunho
admin-settings-help-breach-auto-start-clock = Inicia o relógio quando o rascunho abre, ou só quando é confirmado.
admin-settings-key-breach-auto-assignee = Atribuir rascunhos a
admin-settings-help-breach-auto-assignee = A quem o rascunho é atribuído.
admin-settings-key-breach-auto-escalate-after-hours = Escalar após horas
admin-settings-help-breach-auto-escalate-after-hours = Horas que um rascunho espera antes de ser escalado. 0 nunca escala.
admin-settings-key-breach-auto-escalate-to = Escalar para
admin-settings-help-breach-auto-escalate-to = A quem o rascunho escalado é atribuído.
admin-settings-key-breach-auto-window-minutes = Janela de contagem em minutos
admin-settings-help-breach-auto-window-minutes = Minutos em que uma regra conta eventos.
admin-settings-key-breach-auto-theft-threshold = Alertas de roubo de sessão
admin-settings-help-breach-auto-theft-threshold = Alertas na janela que abrem um rascunho. 0 desativa.
admin-settings-key-breach-auto-credential-stuffing-threshold = Ataque ou pico de inícios de sessão
admin-settings-help-breach-auto-credential-stuffing-threshold = Eventos na janela que abrem um rascunho. 0 desativa.
admin-settings-key-breach-auto-mass-forward-threshold = Regras de reencaminhamento em massa
admin-settings-help-breach-auto-mass-forward-threshold = Eventos na janela que abrem um rascunho. 0 desativa.
admin-settings-key-breach-auto-role-escalation-threshold = Alterações de funções de administrador
admin-settings-help-breach-auto-role-escalation-threshold = Alterações na janela que abrem um rascunho. 0 desativa.
admin-settings-key-breach-auto-export-volume-threshold = Exportações invulgares
admin-settings-help-breach-auto-export-volume-threshold = Exportações na janela que abrem um rascunho. 0 desativa.
admin-settings-key-breach-auto-audit-chain-threshold = Falhas da cadeia de auditoria
admin-settings-help-breach-auto-audit-chain-threshold = Falhas que abrem um rascunho. 0 desativa.
admin-settings-key-breach-auto-backup-anomaly-threshold = Falhas de cópia ou restauro
admin-settings-help-breach-auto-backup-anomaly-threshold = Falhas na janela que abrem um rascunho. 0 desativa.
admin-settings-key-breach-auto-dsr-export-threshold = Muitas exportações de pedidos de dados
admin-settings-help-breach-auto-dsr-export-threshold = Exportações na janela que abrem um rascunho. 0 desativa.
admin-settings-key-ratelimit-queue-ms = Espera máxima por uma vaga livre
admin-settings-help-ratelimit-queue-ms = Tempo máximo que um pedido espera por uma vaga livre (concorrência JMAP, descodificadores de imagens, processos de pré-visualização) antes de ser recusado com 429 e Retry-After. Intervalo 0–30000 ms; predefinição 3000. Zero recusa de imediato.
admin-settings-key-ratelimit-jmap-per-account-concurrent = Pedidos JMAP em simultâneo por conta
admin-settings-help-ratelimit-jmap-per-account-concurrent = Pedidos JMAP que uma conta com sessão iniciada pode executar em simultâneo, em todos os separadores e dispositivos. Nunca é partilhado com outra conta nem com outro utilizador atrás do mesmo endereço. Intervalo 4–64; predefinição 8.
admin-settings-key-ratelimit-jmap-global-concurrent = Pedidos JMAP em simultâneo, todas as contas
admin-settings-help-ratelimit-jmap-global-concurrent = Pedidos JMAP que um processo do servidor executa ao mesmo tempo, todas as contas em conjunto. Um pedido acima do limite espera pelo tempo de fila. Auto: o limite de pedidos HTTP derivado, no mínimo 256. Intervalo 4-16384. Cada processo do servidor aplica-o separadamente.
admin-settings-key-ratelimit-session-burst = Relatórios de tempos seguidos por sessão
admin-settings-help-ratelimit-session-burst = Relatórios de tempos do cliente que uma sessão pode enviar seguidos. O ponto de acesso é limitado por sessão, nunca por endereço. Intervalo 1–1000; predefinição 60.
admin-settings-key-ratelimit-session-per-minute = Relatórios de tempos repostos por minuto
admin-settings-help-ratelimit-session-per-minute = Relatórios de tempos do cliente que uma sessão recupera por minuto depois do seu limite seguido. Intervalo 1–600; predefinição 30.
admin-settings-key-ratelimit-anon-burst = Pedidos anónimos de consentimento seguidos
admin-settings-help-ratelimit-anon-burst = Pedidos que um endereço pode fazer seguidos às rotas anónimas de consentimento de cookies. Dimensionado para um escritório atrás de um único endereço. Intervalo 1–1000; predefinição 60.
admin-settings-key-ratelimit-anon-per-minute = Pedidos anónimos de consentimento repostos por minuto
admin-settings-help-ratelimit-anon-per-minute = Pedidos por minuto que um endereço recupera nas rotas anónimas de consentimento de cookies. Intervalo 1–600; predefinição 30.
admin-settings-key-ratelimit-trusted-multiplier = Limite da conta a partir de origem conhecida (%)
admin-settings-help-ratelimit-trusted-multiplier = Percentagem do limite de pedidos da conta que uma caixa com sessão iniciada recebe quando o pedido vem de uma origem com um início de sessão bem-sucedido registado. 100 mantém o limite base. Nunca alivia os limites anónimo, de administrador ou de agente de utilizador, nem um bloqueio ativo. Intervalo 100–1000; predefinição 150.
admin-settings-key-mail-priority-marks = Marcas de prioridade
admin-settings-help-mail-priority-marks = Que marcas de prioridade a lista, as conversas e o leitor mostram: alta e baixa, só alta, ou nenhuma. Os utilizadores escolhem em Definições, salvo bloqueio.
admin-settings-key-mail-priority-marks-style = Estilo das marcas de prioridade
admin-settings-help-mail-priority-marks-style = Aspeto de uma marca de prioridade: ícone, ícone com as palavras Alta ou Baixa, ou barra fina.
admin-settings-key-mail-compose-priority-enabled = Seletor de prioridade na composição
admin-settings-help-mail-compose-priority-enabled = Mostra o seletor de prioridade Normal, Alta e Baixa no grupo Opções do editor. Desligado, o correio é enviado sem cabeçalhos de prioridade.
admin-settings-key-mail-compose-priority-default = Prioridade predefinida
admin-settings-help-mail-compose-priority-default = A prioridade com que uma nova mensagem começa no editor.
admin-settings-key-mail-priority-send-headers = Cabeçalhos de prioridade ao enviar
admin-settings-help-mail-priority-send-headers = Que cabeçalhos uma mensagem de prioridade alta ou baixa recebe ao ser enviada: Importance, X-Priority e X-MSMail-Priority.
admin-settings-key-mail-priority-trust-sender-headers = Confiar na prioridade do remetente
admin-settings-help-mail-priority-trust-sender-headers = Se a prioridade definida pelo remetente é mostrada: sempre, só se a mensagem passou uma verificação DMARC alinhada, ou nunca.
admin-settings-key-properties-folder-enabled = Janela de propriedades da pasta
admin-settings-help-properties-folder-enabled = Oferece Propriedades nos menus de pastas e no atalho. Desligado, a janela não está disponível.
admin-settings-key-properties-message-enabled = Janela de propriedades da mensagem
admin-settings-help-properties-message-enabled = Oferece Propriedades nos menus de mensagens e no atalho. Desligado, a janela não está disponível.
admin-settings-key-properties-folder-sections = Secções da janela da pasta
admin-settings-help-properties-folder-sections = As secções da janela de propriedades da pasta. Uma secção não listada fica oculta.
admin-settings-key-properties-message-sections = Secções da janela da mensagem
admin-settings-help-properties-message-sections = As secções da janela de propriedades da mensagem. Uma secção não listada fica oculta.
admin-settings-key-properties-remote-location-visibility = Detalhe da localização remota
admin-settings-help-properties-remote-location-visibility = Quanto da localização no servidor os utilizadores veem: completa, anfitrião mascarado, só o caminho, ou oculta.
admin-settings-key-properties-headers-raw = Cabeçalhos em bruto
admin-settings-help-properties-headers-raw = Permite que a janela de propriedades liste os cabeçalhos em bruto. Desligado, só aparece o resumo.
admin-settings-key-properties-scoring-show = Pontuação e autenticação
admin-settings-help-properties-scoring-show = Mostra a pontuação de spam, os resultados de autenticação e os sinais de segurança na janela de propriedades.
admin-settings-key-properties-folder-overrides-allowed = Substituições por pasta permitidas
admin-settings-help-properties-folder-overrides-allowed = Que definições um utilizador pode substituir numa só pasta. Uma não listada fica oculta e o valor guardado é ignorado.
admin-settings-key-properties-folder-notes-enabled = Notas da pasta
admin-settings-help-properties-folder-notes-enabled = Permite uma descrição ou nota em cada pasta.
admin-settings-key-properties-folder-notes-max-length = Tamanho das notas da pasta
admin-settings-help-properties-folder-notes-max-length = O número máximo de carateres de uma nota de pasta.
admin-settings-key-properties-folder-size-compute = Cálculo do tamanho da pasta
admin-settings-help-properties-folder-size-compute = Quando se calcula o tamanho da pasta no servidor: nunca, ao abrir a janela, ou em segundo plano.
admin-settings-key-properties-offline-clear-enabled = Limpar cache offline por pasta
admin-settings-help-properties-offline-clear-enabled = Permite limpar a cache offline de uma só pasta a partir da janela de propriedades.
admin-settings-key-export-folder-enabled = Exportação de pastas
admin-settings-help-export-folder-enabled = Permite descarregar uma pasta inteira como ZIP de mensagens. Cada exportação fica auditada.
admin-settings-key-export-folder-format = Formato da exportação
admin-settings-help-export-folder-format = Os formatos que a exportação oferece: ZIP de ficheiros .eml, ZIP com um ficheiro mbox, ou ambos.
admin-settings-key-export-folder-max-bytes = Limite de tamanho da exportação
admin-settings-help-export-folder-max-bytes = O máximo de bytes de mensagens de uma exportação. Uma pasta maior é recusada, com o tamanho indicado.
admin-settings-key-export-folder-max-messages = Limite de mensagens da exportação
admin-settings-help-export-folder-max-messages = O máximo de mensagens de uma exportação.
admin-settings-key-export-folder-include-subfolders = Incluir subpastas na exportação
admin-settings-help-export-folder-include-subfolders = Se a exportação inclui por omissão as subpastas, mantidas como estrutura de pastas no ZIP.
admin-settings-key-export-dialog-enabled = Janela de exportação
admin-settings-help-export-dialog-enabled = Exportar na vista da mensagem e nos menus abre uma janela no local. Desligada, esses menus descarregam a mensagem como .eml.
admin-settings-key-export-formats = Formatos da janela de exportação
admin-settings-help-export-formats = Os formatos que a janela de exportação oferece: eml, mbox, txt, md, msg, docx, csv, json, pdf. O servidor recusa um formato gerado por ele que não esteja na lista.
admin-settings-key-export-default-format = Formato predefinido da exportação
admin-settings-help-export-default-format = O formato com que a janela de exportação começa.
admin-settings-key-export-default-scope = Âmbito predefinido da exportação
admin-settings-help-export-default-scope = O âmbito com que a janela de exportação começa: mensagem, conversa, seleção ou pasta.
admin-settings-key-export-message-download-enabled = Descarga de mensagens
admin-settings-help-export-message-download-enabled = Permite descarregar uma mensagem como .eml, só os cabeçalhos, ou como ficheiro mbox.
admin-settings-key-properties-message-permanent-delete = Eliminação permanente
admin-settings-help-properties-message-permanent-delete = Se a janela da mensagem pode eliminar definitivamente: permitir, perguntar duas vezes ou negar. Uma mensagem sob retenção legal nunca é eliminada.
admin-settings-key-properties-shortcut-enabled = Atalho de propriedades
admin-settings-help-properties-shortcut-enabled = Abre a janela de propriedades pelo teclado numa pasta com foco ou numa mensagem selecionada.
admin-settings-key-properties-shortcut-key = Tecla do atalho de propriedades
admin-settings-help-properties-shortcut-key = A combinação de teclas que abre as propriedades; Alt+Enter por omissão.
admin-settings-key-attachments-bar-click-to-toggle = Clicar na barra de anexos para alternar
admin-settings-help-attachments-bar-click-to-toggle = Se clicar em qualquer ponto da barra de anexos do leitor a expande ou recolhe. Se estiver desligado, só o botão da seta o faz.
admin-settings-key-attachments-bar-search-and-table = Botões de pesquisa e tabela de anexos
admin-settings-help-attachments-bar-search-and-table = Pesquise por nome ou tipo de ficheiro e abra uma tabela ordenável na barra de anexos.
admin-settings-key-attachments-bar-show-download-buttons = Botões de transferência dos anexos
admin-settings-help-attachments-bar-show-download-buttons = Quando cada anexo da barra mostra o seu botão de transferência: ao passar o rato ou com foco (predefinição), sempre, ou nunca. As transferências continuam a seguir a política de anexos e mail.allowDownload.
admin-settings-key-attachments-bar-download-all = Botão Transferir tudo
admin-settings-help-attachments-bar-download-all = Se a barra de anexos oferece um botão Transferir tudo que guarda os anexos permitidos num único ficheiro ZIP.
admin-settings-key-attachments-bar-zip-inline-images = Imagens em linha no ZIP de Transferir tudo
admin-settings-key-attachments-bar-tooltip-show-name = Nome do ficheiro nas dicas dos anexos
admin-settings-help-attachments-bar-tooltip-show-name = Se a dica de um anexo no leitor mostra o nome completo do ficheiro.
admin-settings-key-attachments-bar-tooltip-show-size = Tamanho do ficheiro nas dicas dos anexos
admin-settings-help-attachments-bar-tooltip-show-size = Se a dica de um anexo no leitor mostra o respetivo tamanho.
admin-settings-key-attachments-bar-tooltip-show-type = Tipo de ficheiro nas dicas dos anexos
admin-settings-help-attachments-bar-tooltip-show-type = Se a dica de um anexo no leitor mostra o tipo de ficheiro indicado.
admin-settings-help-attachments-bar-zip-inline-images = Se as imagens mostradas dentro do texto da mensagem são incluídas no ZIP de Transferir tudo. Desligado por predefinição.
admin-settings-key-mail-badge-auth = Selo de autenticação
admin-settings-help-mail-badge-auth = Quando o cabeçalho do leitor mostra o selo de autenticação DMARC: sempre, só quando relevante ou nunca.
admin-settings-key-mail-badge-spam = Selo de pontuação de spam
admin-settings-help-mail-badge-spam = Quando o cabeçalho do leitor mostra o selo de pontuação de spam: sempre, só quando relevante ou nunca.
admin-settings-key-mail-badge-sanitized = Selo de HTML limpo
admin-settings-help-mail-badge-sanitized = Quando o cabeçalho do leitor mostra o selo de HTML limpo: sempre, só quando relevante ou nunca.
admin-settings-key-mail-badge-folder = Selo da pasta
admin-settings-help-mail-badge-folder = Quando o cabeçalho do leitor mostra o selo da pasta: sempre, só quando relevante ou nunca.
admin-settings-key-mail-badge-list = Selo da lista de correio
admin-settings-help-mail-badge-list = Quando o cabeçalho do leitor mostra o selo da lista de correio: sempre, só quando relevante ou nunca. Precisa de um cabeçalho List-Id ou List-Unsubscribe.
admin-settings-key-mail-list-unsubscribe-mode = Anular subscrição de listas
admin-settings-help-mail-list-unsubscribe-mode = Como funciona Anular subscrição quando a lista oferece um pedido de um clique: perguntar primeiro, enviar logo, ou só abrir a ligação ou o rascunho da lista.
admin-settings-key-mail-list-keep = Manter sempre
admin-settings-help-mail-list-keep = Remetentes e listas de correio mantidos sempre, um por linha como sender:endereço ou list:List-Id. Limpar este remetente, as sugestões de anulação e as regras de retenção ignoram-nos.
admin-settings-key-mail-badge-density = Tamanho dos selos do leitor
admin-settings-help-mail-badge-density = Tamanho dos selos no cabeçalho do leitor: compacto ou confortável.
admin-settings-key-mail-badge-labels = Texto dos selos do leitor
admin-settings-help-mail-badge-labels = Se os selos do cabeçalho do leitor mostram ícone com texto, ou só o ícone.

admin-settings-key-mail-search-default-scope = Âmbito predefinido da pesquisa de correio
admin-settings-help-mail-search-default-scope = Comece as novas pesquisas normais de correio na pasta atual ou em todas as pastas. Esta definição controla a predefinição inicial, mesmo quando bloqueada; os utilizadores podem escolher outro âmbito para uma pesquisa específica. As pesquisas guardadas e com âmbito explícito são preservadas.

admin-settings-key-mail-message-list-group = Agrupamento de mensagens

admin-settings-help-mail-message-list-group = Agrupar conversas por data de receção ou envio, remetente, assunto, importância ou tamanho. Os utilizadores podem alterar esta opção se não estiver bloqueada.

admin-settings-key-cap-reading-delete-sender = Permitir eliminar todo o correio de um remetente

admin-settings-help-cap-reading-delete-sender = Permitir ativar a ação que move todas as mensagens do remetente para o Lixo após confirmação. Desativada por predefinição; o perfil de funcionalidades também tem de a permitir.

admin-settings-key-reader-actions-delete-sender = Ação eliminar todas as mensagens do remetente

admin-settings-help-reader-actions-delete-sender = Oculta por predefinição. Escolher barra de ferramentas ou menu Mais para ativar quando a capacidade e o perfil o permitirem. Os utilizadores podem alterar a posição se não estiver bloqueada.

admin-settings-key-reader-actions-finish-followup = Ação marcar seguimento como concluído

admin-settings-help-reader-actions-finish-followup = Escolher barra de ferramentas, menu Mais ou oculto para concluir mensagens sinalizadas e lembretes de seguimento.

admin-settings-key-mail-cache-keep-indefinitely = Manter indefinidamente a cache de correio do navegador
admin-settings-help-mail-cache-keep-indefinitely = Desativado por predefinição. Guarda cópias de correio encriptadas por conta entre recarregamentos do navegador, sem prazo de validade. Os limites de entradas e de bytes continuam a aplicar-se. Os utilizadores podem limpar as cópias guardadas; desativar esta preferência remove-as no navegador ativo. Esta opção não concede permissão de armazenamento persistente nem transfere anexos.
admin-settings-key-mail-conversations-allowed = Disponibilizar o agrupamento em conversas
admin-settings-help-mail-conversations-allowed = Permite agrupar respostas relacionadas em conversas. Disponível por predefinição, mas a preferência do utilizador começa desativada. Desativar a disponibilidade sobrepõe-se à escolha do utilizador sem alterar o agrupamento por categorias.
admin-settings-key-mail-conversations-enabled = Agrupar mensagens em conversas
admin-settings-help-mail-conversations-enabled = Desativado por predefinição. Agrupa as respostas carregadas por conversa, independentemente de Agrupar por. Defina a predefinição ou bloqueie esta preferência. A disponibilidade das conversas também tem de estar ativada.

admin-settings-key-links-trusted-sender-domains = Domínios de remetentes fidedignos para ligações nas mensagens
admin-settings-help-links-trusted-sender-domains = Até 100 domínios exatos de remetentes, em minúsculas, cujas ligações revistas são ativadas automaticamente. Os subdomínios são independentes. Não confia nos sites de destino nem permite imagens remotas. Vazio por predefinição; os utilizadores podem alterá-lo, salvo bloqueio.

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
admin-settings-help-reader-attachment-action-style = Mostrar detalhes de download e arquivo ao lado do título de visualização como ícones (padrão), rótulos ou ícones e rótulos. Pode ser configurado e bloqueado globalmente, por domínio ou por usuário.

admin-settings-help-reader-attachment-thumbnails = Desativado por defeito. Permitir que anexos de imagens visíveis carreguem visualizações em miniatura. As regras de segurança dos anexos ainda se aplicam. Pode ser configurado e bloqueado globalmente, por domínio ou por usuário.

admin-settings-key-reader-attachment-action-style = Ações de visualização de anexos

admin-settings-key-reader-attachment-thumbnails = Miniaturas de anexos de imagens
admin-settings-key-retention-image-handles-grace-days = Conservação de identificadores de imagem expirados
admin-settings-help-retention-image-handles-grace-days = Dias de conservação dos identificadores de imagem após a expiração. Zero elimina-os após expirarem.
admin-settings-key-mail-templates-show-in-sidebar = Mostrar Modelos na barra lateral
admin-settings-help-mail-templates-show-in-sidebar = Mostra o espaço de trabalho Modelos na barra lateral enquanto os modelos estiverem ativados. Os administradores podem definir e bloquear esta preferência.

admin-settings-key-folders-colour = Cor predefinida das pastas
admin-settings-help-folders-colour = Defina uma cor #RRGGBB para os ícones e nomes das pastas. Limpe o valor para seguir o tema. Bloqueie para impedir alterações individuais.
admin-settings-key-reader-actions-create-task = Ação de criar tarefa
admin-settings-help-reader-actions-create-task = Escolha barra de ferramentas, menu Mais ou oculto para criar uma tarefa a partir de uma mensagem.

admin-settings-key-receipts-schedule-allowed = Confirmações de leitura agendadas
admin-settings-help-receipts-schedule-allowed = Permite agendar confirmações de leitura pedidas para uma mensagem ou remetente.

admin-settings-key-mail-unified-inbox = Correio unificado
admin-settings-help-mail-unified-inbox = Consulte e pesquise a caixa de correio principal e as caixas associadas em conjunto.
admin-settings-key-mail-cross-account-transfer = Copiar ou mover para outra conta
admin-settings-help-mail-cross-account-transfer = Transfira mensagens entre caixas associadas que suportem exportação e importação.

admin-settings-key-mail-compose-auto-add-mention-recipients = Adicionar automaticamente as pessoas mencionadas aos destinatários
admin-settings-help-mail-compose-auto-add-mention-recipients = Ao selecionar uma pessoa nas sugestões de @menções, adicioná-la a Para, exceto se já estiver em Para, Cc ou Bcc. Desativado por predefinição.

admin-settings-linked-disable-title = Desativar o acesso guardado às contas associadas?
admin-settings-linked-disable-body = Guardar esta alteração remove as credenciais guardadas para renovar o acesso às contas associadas. Os utilizadores terão de iniciar sessão novamente nessas contas quando for necessário renovar o acesso. Reativar esta opção não restaura essas credenciais.
admin-settings-linked-disable-confirm = Desativar e limpar o acesso guardado

admin-settings-key-reader-auto-hide-header = Ocultar automaticamente os cabeçalhos das mensagens
admin-settings-help-reader-auto-hide-header = Abrir cada mensagem com os detalhes do remetente, destinatários e metadados recolhidos. O assunto e as ações permanecem visíveis. Use Mostrar cabeçalho para ver os detalhes. Desativado por predefinição.

admin-settings-key-time-region = Região
admin-settings-help-time-region = auto ou um código de região de duas letras, como GB, US ou PT.

admin-settings-key-time-date-format = Formato de data
admin-settings-help-time-date-format = auto, short, medium, long, full ou um padrão como yyyy-MM-dd ou dd/MM/yyyy. Coloque texto literal entre 'aspas'.

admin-settings-key-time-time-format = Formato de hora
admin-settings-help-time-time-format = auto, short, medium, long, full ou HH:mm:ss / h:mm a. H = 24 horas, h = 12 horas, a = AM/PM.

admin-settings-key-time-hour-cycle = Relógio
admin-settings-help-time-hour-cycle = Os símbolos H ou h de um padrão personalizado têm prioridade.

admin-settings-key-time-first-day-of-week = Primeiro dia da semana
admin-settings-help-time-first-day-of-week = Automático segue as convenções da região.

admin-settings-key-compliance-mail-enabled = Ativar email
admin-settings-help-compliance-mail-enabled = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-compliance-mail-host = Servidor SMTP
admin-settings-help-compliance-mail-host = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-compliance-mail-port = Porta SMTP
admin-settings-help-compliance-mail-port = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-compliance-mail-security = Modo TLS
admin-settings-help-compliance-mail-security = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-compliance-mail-from = Endereço do remetente
admin-settings-help-compliance-mail-from = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-compliance-mail-username = Utilizador SMTP
admin-settings-help-compliance-mail-username = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-compliance-mail-allowPrivate = Permitir servidor privado
admin-settings-help-compliance-mail-allowPrivate = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-dsr-notify-emailAdmins = Notificar operadores de pedidos de dados
admin-settings-help-dsr-notify-emailAdmins = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-dsr-notify-operatorAddresses = Destinatários operadores
admin-settings-help-dsr-notify-operatorAddresses = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-dsr-notify-emailRequester = Notificar o requerente por email
admin-settings-help-dsr-notify-emailRequester = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-breach-notify-email = Notificar operadores de violações
admin-settings-help-breach-notify-email = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-breach-subjects-email = Notificar pessoas afetadas por email
admin-settings-help-breach-subjects-email = Configure um servidor SMTP com TLS. O email usa a rota proxy system_mail. Reveja aceitações incertas antes de reenviar.

admin-settings-key-compliance-mail-requireProxy = Exigir rota proxy
admin-settings-help-compliance-mail-requireProxy = Exigir rota proxy (system_mail).
admin-settings-key-retention-complianceMail-days = Retenção do histórico de emails concluídos (dias)
admin-settings-help-retention-complianceMail-days = Dias de retenção de entregas concluídas. Entregas pendentes e incertas mantêm-se até resolução.

admin-settings-key-incidents-auto-enabled = Detetar candidatos a incidentes automaticamente
admin-settings-help-incidents-auto-enabled = Falhas de saúde e sinais de segurança das sessões criam candidatos a incidentes. Avalie a relevância e verifique a recuperação. Lacunas de monitorização não provam indisponibilidade.
admin-settings-key-incidents-auto-failureSamples = Amostras de falha antes da deteção
admin-settings-help-incidents-auto-failureSamples = Falhas de saúde e sinais de segurança das sessões criam candidatos a incidentes. Avalie a relevância e verifique a recuperação. Lacunas de monitorização não provam indisponibilidade.
admin-settings-key-incidents-nis2-trustService = Usar prazo de comunicação de serviços de confiança
admin-settings-help-incidents-nis2-trustService = Falhas de saúde e sinais de segurança das sessões criam candidatos a incidentes. Avalie a relevância e verifique a recuperação. Lacunas de monitorização não provam indisponibilidade.
admin-settings-key-incidents-notify-email = Enviar atualizações e lembretes de incidentes por email
admin-settings-help-incidents-notify-email = Falhas de saúde e sinais de segurança das sessões criam candidatos a incidentes. Avalie a relevância e verifique a recuperação. Lacunas de monitorização não provam indisponibilidade.
admin-settings-key-incidents-notify-operatorAddresses = Destinatários de email dos operadores
admin-settings-help-incidents-notify-operatorAddresses = Falhas de saúde e sinais de segurança das sessões criam candidatos a incidentes. Avalie a relevância e verifique a recuperação. Lacunas de monitorização não provam indisponibilidade.
admin-settings-key-incidents-retention-days = Retenção de incidentes encerrados (dias)
admin-settings-help-incidents-retention-days = Falhas de saúde e sinais de segurança das sessões criam candidatos a incidentes. Avalie a relevância e verifique a recuperação. Lacunas de monitorização não provam indisponibilidade.

admin-settings-key-mail-snooze-presets = Opções de adiamento
admin-settings-help-mail-snooze-presets = Adicione, renomeie, reordene, edite ou oculte predefinições. O menu permite sempre escolher uma data e hora.

admin-settings-key-reader-actions-view-draft = Ver rascunho da resposta
admin-settings-help-reader-actions-view-draft = Ver rascunho da resposta

admin-settings-key-notifications-view-enabled = Ativar a vista Notificações
admin-settings-help-notifications-view-enabled = Controla a vista do centro de notificações. Os avisos de segurança, de correio e do navegador mantêm as suas próprias definições.
admin-settings-key-notifications-view-show-in-sidebar = Mostrar Notificações na barra lateral
admin-settings-help-notifications-view-show-in-sidebar = Controla a vista do centro de notificações. Os avisos de segurança, de correio e do navegador mantêm as suas próprias definições.

admin-settings-key-mail-unified-account = Conta virtual unificada
admin-settings-help-mail-unified-account = Adicionar uma conta virtual ao seletor de contas, com pastas e contadores combinados. Independente da vista unificada de mensagens.

admin-settings-key-accounts-settings-inherit-groups = Herdar preferências da conta principal
admin-settings-help-accounts-settings-inherit-groups = Os grupos selecionados usam valores da conta principal quando não há uma substituição nesta caixa. As escolhas locais e as políticas do administrador prevalecem. Temas, assinaturas, credenciais e IDs de pastas não são herdados.

admin-settings-key-mail-badge-importance = Importância
admin-settings-help-mail-badge-importance = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-follow-up = Seguimento
admin-settings-help-mail-badge-follow-up = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-snooze = Adiar
admin-settings-help-mail-badge-snooze = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-receipts = Recibos de leitura
admin-settings-help-mail-badge-receipts = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-delivery = Estado de entrega
admin-settings-help-mail-badge-delivery = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-dates = Datas da mensagem
admin-settings-help-mail-badge-dates = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-sensitivity = Sensibilidade
admin-settings-help-mail-badge-sensitivity = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-reply-by = Prazo de resposta
admin-settings-help-mail-badge-reply-by = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-expires = Validade
admin-settings-help-mail-badge-expires = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
admin-settings-key-mail-badge-supersedes = Mensagens substituídas
admin-settings-help-mail-badge-supersedes = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.

admin-settings-key-mail-follow-up-presets = Sinalizar para seguimento
admin-settings-help-mail-follow-up-presets = Escolha os horários de seguimento independentemente do adiamento. O seguimento mantém as mensagens visíveis; o adiamento oculta-as até à data escolhida. As escolhas locais podem substituir valores herdados quando a política do administrador permitir. Apenas Mais tarde hoje, Amanhã e Próxima semana estão ativos por predefinição. As restantes opções estão disponíveis para ativar ou personalizar.

admin-settings-key-reader-file-previews = Pré-visualizações de ficheiros
admin-settings-help-reader-file-previews = Escolha os ficheiros que podem abrir na aplicação e as ferramentas apresentadas. As restrições de anexos e as permissões de transferência do administrador continuam a aplicar-se. Barra de ferramentas apresenta a ferramenta junto da pré-visualização; Menu Mais move-a para os três pontos; Oculto remove-a. Os grupos PDF mantêm a disposição original até serem alterados. As permissões de transferência e impressão prevalecem.

admin-settings-key-mail-after-move = Após mover uma mensagem
admin-settings-help-mail-after-move = Escolha o que acontece após mover: manter aberta, abrir a mensagem seguinte ou anterior, ou fechar. As falhas não alteram o leitor. A navegação segue a ordem da lista e ignora as mensagens movidas.

admin-settings-key-shortcuts-activation-toast = Mostrar avisos de atalhos de teclado
admin-settings-help-shortcuts-activation-toast = Mostra brevemente a ação e as teclas do atalho utilizado. Confirma a ativação, não a conclusão. Escrever, clicar em menus e manter teclas premidas não produz avisos. Desativado por predefinição.

admin-settings-key-accounts-linked-direct-login = Permitir início de sessão direto
admin-settings-help-accounts-linked-direct-login = Permitir início de sessão direto / Apenas acesso vinculado. Controlado pelo administrador.
admin-settings-key-accounts-linked-allow-user-login-policy = Permitir aos utilizadores alterar a política de início de sessão das caixas vinculadas
admin-settings-help-accounts-linked-allow-user-login-policy = Permitir aos utilizadores alterar a política de início de sessão das caixas vinculadas. Controlado pelo administrador.

admin-settings-key-mail-unified-account-accounts = Contas incluídas
admin-settings-help-mail-unified-account-accounts = Escolha as contas e pastas desta caixa virtual. As restrições do administrador aplicam-se sempre.
admin-settings-key-mail-unified-account-folders = Pastas incluídas
admin-settings-help-mail-unified-account-folders = Escolha as contas e pastas desta caixa virtual. As restrições do administrador aplicam-se sempre.
admin-settings-key-mail-unified-account-allowed-accounts = Contas permitidas
admin-settings-help-mail-unified-account-allowed-accounts = Escolha as contas e pastas desta caixa virtual. As restrições do administrador aplicam-se sempre.
admin-settings-key-mail-unified-account-allowed-folders = Pastas permitidas
admin-settings-help-mail-unified-account-allowed-folders = Escolha as contas e pastas desta caixa virtual. As restrições do administrador aplicam-se sempre.
admin-settings-key-mail-unified-account-open-first = Abrir primeiro
admin-settings-help-mail-unified-account-open-first = Escolha as contas e pastas desta caixa virtual. As restrições do administrador aplicam-se sempre.
admin-settings-key-mail-unified-account-name = Nome apresentado
admin-settings-help-mail-unified-account-name = Escolha as contas e pastas desta caixa virtual. As restrições do administrador aplicam-se sempre.
admin-settings-key-mail-unified-account-avatar = Avatar
admin-settings-help-mail-unified-account-avatar = Escolha as contas e pastas desta caixa virtual. As restrições do administrador aplicam-se sempre.

admin-settings-key-mail-attachment-warnings = Avisos de segurança dos anexos
admin-settings-help-mail-attachment-warnings = Estes ficheiros podem executar código ou disfarçar o seu tipo. Verifique o remetente e o nome antes de os abrir.
admin-settings-key-mail-attachment-warnings-required = Avisos de segurança dos anexos
admin-settings-help-mail-attachment-warnings-required = Estes ficheiros podem executar código ou disfarçar o seu tipo. Verifique o remetente e o nome antes de os abrir.
admin-settings-key-mail-attachment-warning-types = Avisos de segurança dos anexos
admin-settings-help-mail-attachment-warning-types = Estes ficheiros podem executar código ou disfarçar o seu tipo. Verifique o remetente e o nome antes de os abrir.

admin-settings-key-views-notifications-visibility = Visibilidade
admin-settings-help-views-notifications-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-notifications-name = Nome apresentado
admin-settings-help-views-notifications-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-notifications-show-count = Mostrar contador
admin-settings-help-views-notifications-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-calendar-visibility = Visibilidade
admin-settings-help-views-calendar-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-calendar-name = Nome apresentado
admin-settings-help-views-calendar-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-calendar-show-count = Mostrar contador
admin-settings-help-views-calendar-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-tasks-visibility = Visibilidade
admin-settings-help-views-tasks-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-tasks-name = Nome apresentado
admin-settings-help-views-tasks-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-tasks-show-count = Mostrar contador
admin-settings-help-views-tasks-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-notes-visibility = Visibilidade
admin-settings-help-views-notes-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-notes-name = Nome apresentado
admin-settings-help-views-notes-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-notes-show-count = Mostrar contador
admin-settings-help-views-notes-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-contacts-visibility = Visibilidade
admin-settings-help-views-contacts-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-contacts-name = Nome apresentado
admin-settings-help-views-contacts-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-contacts-show-count = Mostrar contador
admin-settings-help-views-contacts-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-keys-visibility = Visibilidade
admin-settings-help-views-keys-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-keys-name = Nome apresentado
admin-settings-help-views-keys-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-keys-show-count = Mostrar contador
admin-settings-help-views-keys-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-attachments-visibility = Visibilidade
admin-settings-help-views-attachments-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-attachments-name = Nome apresentado
admin-settings-help-views-attachments-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-attachments-show-count = Mostrar contador
admin-settings-help-views-attachments-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-outbox-visibility = Visibilidade
admin-settings-help-views-outbox-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-outbox-name = Nome apresentado
admin-settings-help-views-outbox-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-outbox-show-count = Mostrar contador
admin-settings-help-views-outbox-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-templates-visibility = Visibilidade
admin-settings-help-views-templates-visibility = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-templates-name = Nome apresentado
admin-settings-help-views-templates-name = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
admin-settings-key-views-templates-show-count = Mostrar contador
admin-settings-help-views-templates-show-count = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.

admin-settings-key-mail-badge-auth-sent = Autenticação nas mensagens enviadas
admin-settings-help-mail-badge-auth-sent = As mensagens enviadas normalmente não têm resultados de autenticação ou spam do destinatário. Escolha a sua visibilidade em Enviados.
admin-settings-key-mail-badge-spam-sent = Pontuações de spam nas mensagens enviadas
admin-settings-help-mail-badge-spam-sent = As mensagens enviadas normalmente não têm resultados de autenticação ou spam do destinatário. Escolha a sua visibilidade em Enviados.

admin-settings-key-offline-enabled = Acesso offline
admin-settings-help-offline-enabled = Guarde neste dispositivo cópias encriptadas de mensagens, calendários, tarefas, notas e contactos em cache. Apenas o conteúdo guardado está disponível offline; as alterações aguardam uma ligação verificada.

admin-settings-key-sync-headers-window = Período de cabeçalhos offline
admin-settings-help-sync-headers-window = Sincroniza cabeçalhos recentes dentro do limite de armazenamento encriptado. O correio antigo continua disponível online.
admin-settings-key-sync-bodies = Conteúdo das mensagens
admin-settings-help-sync-bodies = Obtém o conteúdo ao abrir ou antecipadamente para leitura offline.
admin-settings-key-sync-attachments = Anexos
admin-settings-help-sync-attachments = Guarda ficheiros abertos ou pré-carrega imagens incorporadas ou anexos permitidos até 10 MiB cada. Nunca aceita avisos automaticamente.

admin-settings-key-offline-eviction = Quando o limite for atingido
admin-settings-help-offline-eviction = Quando o limite for atingido: lru, oldest, manual.

admin-settings-key-mail-unified-account-groups = Grupos de contas unificadas
admin-settings-help-mail-unified-account-groups = Grupos de contas unificadas (id, name, accounts, folders, avatar).
admin-settings-key-mail-unified-account-primary-group = Grupo predefinido da conta unificada
admin-settings-help-mail-unified-account-primary-group = ID do grupo a abrir quando a conta unificada é a caixa principal. Deixe vazio para usar o grupo predefinido. Crie e edite grupos em Caixas associadas.
admin-settings-key-accounts-preload-linked = Pré-carregar caixas associadas
admin-settings-help-accounts-preload-linked = Mantém em memória as pastas e mensagens recentes das caixas associadas para mudar mais depressa. A cache de correio também deve estar ativa.

admin-settings-key-accounts-show-connection-status = Mostrar ícones de ligação das caixas de correio
admin-settings-help-accounts-show-connection-status = Mostrar um pequeno ícone de estado junto aos nomes das caixas de correio. O estado está sempre disponível nas definições de caixas associadas. Os administradores podem definir ou bloquear esta preferência.

admin-settings-key-security-protection-probe-path-mode = Caminhos de varrimento conhecidos
admin-settings-help-security-protection-probe-path-mode = Aplicar bloqueia a origem à primeira sondagem conhecida de CMS, webmail, consola ou ficheiro sensível. É independente da proteção contra pedidos invulgares. As exceções de origem mantêm-se. Observar apenas regista; Desligado desativa a regra.

admin-settings-key-mail-row-actions = Disposição das ações rápidas
admin-settings-help-mail-row-actions = Escolha as ações rápidas, organize a ordem ou coloque-as em Mais. As ações ocultas continuam disponíveis no menu de contexto da mensagem.

admin-settings-key-mail-cache-preload-headers = Pré-carregar cabeçalhos das mensagens
admin-settings-help-mail-cache-preload-headers = Obter destinatários, endereços de entrega, datas e cabeçalhos de resposta com as listas.

admin-settings-key-mail-notices-enabled = Ativar avisos
admin-settings-help-mail-notices-enabled = Conteúdo reutilizável acrescentado após a assinatura, de forma independente. Os modelos pertencem a esta conta. O texto é obrigatório; o HTML opcional é sanitizado antes do envio.
admin-settings-key-mail-notices-templates = Avisos das mensagens
admin-settings-help-mail-notices-templates = Todas as condições configuradas têm de corresponder. Campos vazios aceitam qualquer valor. As pesquisas de assunto e corpo usam texto literal sem distinguir maiúsculas. Destinatários internos usam o domínio do remetente ou um domínio de confiança. A escolha manual substitui as regras.

admin-pool-title = Grupo de ligações à base de dados
admin-pool-help = As ligações aumentam com a procura e fecham quando inativas, dentro dos limites definidos. Alterar limites ou tempos exige reiniciar todo o servidor; os limites não mudam em direto.
admin-pool-connections = Ligações
admin-pool-connections-help = Automático calcula o máximo pela capacidade do processador. O mínimo tem de caber no máximo efetivo do motor.
admin-pool-minimum = Mínimo de ligações
admin-pool-sqlite-maximum = Máximo de ligações SQLite
admin-pool-postgres-maximum = Máximo de ligações PostgreSQL
admin-pool-auto = Automático (processador)
admin-pool-custom = Limite personalizado
admin-pool-timing = Tempos de espera
admin-pool-acquire = Esperar por uma ligação (milissegundos)
admin-pool-idle = Fechar ligações inativas após (segundos)
admin-pool-lifetime = Substituir ligações após (segundos)
admin-pool-budget = Orçamento PostgreSQL
admin-pool-budget-help = Divida o orçamento de ligações pelas réplicas e reserve espaço para outros clientes. Os limites reais do servidor de base de dados podem reduzir o resultado.
admin-pool-total = Orçamento total de ligações
admin-pool-reserved = Ligações reservadas
admin-pool-replicas = Réplicas do Mailwoman
admin-pool-per-replica = Orçamento configurado por réplica: { $count } ligações.
admin-pool-range = Intervalo permitido: { $min }–{ $max }.
admin-pool-invalid = Verifique os intervalos de números inteiros, mínimos e máximos, ligações reservadas e orçamento por réplica.
admin-settings-key-database-pool = { admin-pool-title }
admin-settings-help-database-pool = { admin-pool-help }

admin-settings-key-maintenance-database-expire-cached-bodies = Expirar corpos em cache inativos
admin-settings-help-maintenance-database-expire-cached-bodies = Remova corpos de mensagens em cache inativos apenas quando o serviço ativo puder descarregar outra cópia. Os originais locais, o correio POP3 e os rascunhos continuam protegidos.
admin-settings-key-maintenance-database-cached-body-retention-days = Duração dos corpos em cache (dias)
admin-settings-help-maintenance-database-cached-body-retention-days = Dias desde a utilização explícita do corpo da mensagem, normalmente 60. A sincronização dos cabeçalhos e o pré-carregamento em segundo plano não renovam este prazo; as mensagens antigas recebem um período de carência completo.

admin-settings-key-maintenance-database-change-log-retention-days = Retenção do registo de alterações do correio (dias)
admin-settings-help-maintenance-database-change-log-retention-days = Conservar o histórico de alterações durante este número de dias, normalmente 60. Zero conserva-o indefinidamente. Os clientes com estados expirados têm de obter novamente a lista atual.
admin-settings-key-maintenance-database-change-log-batch-rows = Limite do lote de alterações (linhas)
admin-settings-help-maintenance-database-change-log-batch-rows = Máximo de linhas de alterações removidas por lote de manutenção, normalmente 1.000. Os estados grandes expiram em partes limitadas; os clientes com estados anteriores têm de efetuar uma sincronização completa.

## Web delivery performance
admin-settings-key-web-i18n-retained-locales = Idiomas de tradução mantidos
admin-settings-help-web-i18n-retained-locales = 2–8 idiomas processados, normalmente 3; o idioma ativo e o inglês permanecem na RAM.
admin-settings-key-web-i18n-concurrent-loads = Carregamentos simultâneos de tradução
admin-settings-help-web-i18n-concurrent-loads = 1–8 carregamentos simultâneos, normalmente 4; pedidos idênticos partilham um carregamento.
admin-settings-key-web-prefetch-enabled = Pré-carregamento em repouso
admin-settings-help-web-prefetch-enabled = Antecipar módulos prováveis em repouso; os ecrãs pedidos continuam disponíveis.
admin-settings-key-web-prefetch-idle-delay-ms = Espera do pré-carregamento
admin-settings-help-web-prefetch-idle-delay-ms = 0–30000 milissegundos, normalmente 2500, antes do trabalho opcional.
admin-settings-key-web-offline-precache-mode = Modo de preparação offline
admin-settings-help-web-offline-precache-mode = app (predefinição) instala o que um arranque offline na caixa de correio precisa; all instala também todos os restantes scripts, estilos, pacotes de tradução e ficheiros do PDF.js; core é o nome antigo de app.
admin-settings-key-web-offline-precache-concurrency = Transferências de preparação simultâneas
admin-settings-help-web-offline-precache-concurrency = 1–4 transferências paralelas na instalação do worker, normalmente 4; aplica-se na próxima instalação.
admin-settings-key-web-offline-respect-save-data = Respeitar SaveData
admin-settings-help-web-offline-respect-save-data = Usar core quando o navegador indicar SaveData.

admin-pool-cache-target = Objetivo da cache SQLite em primeiro plano (MiB)
admin-pool-cache-default = Predefinição do controlador
admin-pool-cache-help = Objetivo opcional de 16–1024 MiB para MAIN, dividido pelo máximo planeado de ligações em primeiro plano. Exige reinício completo do servidor. As ligações auxiliares de manutenção e conversão usam 2000 KiB cada quando ativo; caso contrário, mantém-se o comportamento do controlador. Não é um limite de memória do processo.

# Bounded public static representation cache.
admin-settings-key-web-assets-cache-enabled = Cache de recursos estáticos públicos
admin-settings-help-web-assets-cache-enabled = Guardar representações estáticas públicas na RAM do servidor. Exclui correio, dados da API e HTML dinâmico final.
admin-settings-key-web-assets-cache-budget-mi-b = Orçamento de dados próprios (MiB)
admin-settings-help-web-assets-cache-budget-mi-b = Apenas dados próprios residentes; exclui respostas ativas e bytes estáticos incorporados. Não é um limite de memória do processo.
admin-settings-key-web-assets-cache-max-file-mi-b = Limite por ficheiro próprio (MiB)
admin-settings-help-web-assets-cache-max-file-mi-b = Limitado pelo orçamento de dados. Ficheiros maiores não são retidos, mas usam carregamento limitado.
admin-settings-key-web-assets-cache-max-entries = Limite de entradas
admin-settings-help-web-assets-cache-max-entries = Inclui referências a ficheiros incorporados sem copiar os seus bytes originais.
admin-settings-key-web-assets-cache-revalidate-seconds = Revalidação dos recursos publicados (segundos)
admin-settings-help-web-assets-cache-revalidate-seconds = Idade máxima da cache para ficheiros publicados sem hash de conteúdo (página inicial, service worker) e bytes retidos; ficheiros inalterados são mantidos após verificar tamanho e data. Ficheiros com hash de conteúdo e incorporados não expiram.
admin-settings-key-web-assets-cache-preload = Modo de pré-carregamento
admin-settings-help-web-assets-cache-preload = off: nenhum; shell: página inicial; core: página e conjunto limitado de scripts e estilos; app (predefinição): página, service worker, manifesto, todos os scripts, estilos e ficheiros WebAssembly com hash de conteúdo e os catálogos em inglês. Executa após o trabalho de primeiro plano.

admin-settings-key-web-assets-cache-compression-enabled = Compressão de ficheiros públicos
admin-settings-help-web-assets-cache-compression-enabled = Os ficheiros públicos comprimidos partilham o orçamento da cache. São verificados com os bytes originais; os ficheiros adaptados podem ser codificados uma vez num carregamento limitado da cache. Excluem-se correio, dados da API e HTML privado.
admin-settings-key-web-assets-cache-compression-brotli = Ativar Brotli
admin-settings-help-web-assets-cache-compression-brotli = Usar Brotli quando aceite pelo cliente; gzip e identity continuam disponíveis. São respeitadas as exclusões q=0.
admin-settings-key-web-assets-cache-compression-min-bytes = Mínimo de bytes originais
admin-settings-help-web-assets-cache-compression-min-bytes = Predefinição: 1024 bytes; intervalo: 256–65536. Reter apenas variantes que poupem pelo menos 5% e 128 bytes.
admin-settings-key-performance-prepared-mail = Cache de metadados de correio preparados
admin-settings-help-performance-prepared-mail = Apenas metadados; cada resposta exige verificações atuais da origem e da autorização.
admin-cache-prepared-invalid = Preencha todos os campos dentro dos limites apresentados, sem campos adicionais.

# Sign-in mail summary and interface scaling
admin-settings-key-notifications-login-summary-enabled = Resumo de correio ao iniciar sessão
admin-settings-help-notifications-login-summary-enabled = Mostra novas mensagens desde a última consulta concluída. A primeira consulta cria uma referência sem aviso.
admin-settings-key-notifications-login-summary-inbox = Incluir Caixa de entrada
admin-settings-help-notifications-login-summary-inbox = Conta as mensagens recebidas na Caixa de entrada desde a consulta anterior.
admin-settings-key-notifications-login-summary-spam = Incluir Spam
admin-settings-help-notifications-login-summary-spam = Inclui uma contagem de Spam, independente dos alertas de spam em tempo real.
admin-settings-key-notifications-login-summary-unread-only = Contar apenas mensagens não lidas
admin-settings-help-notifications-login-summary-unread-only = Exclui mensagens já marcadas como lidas.
admin-settings-key-notifications-login-summary-linked-accounts = Incluir caixas associadas
admin-settings-help-notifications-login-summary-linked-accounts = Consulta também as caixas associadas, respeitando as preferências e políticas de cada uma.
admin-settings-key-notifications-login-summary-quiet-hours = Respeitar horas de silêncio
admin-settings-help-notifications-login-summary-quiet-hours = Oculta o resumo durante as horas de silêncio. A consulta continua a ser registada.
admin-settings-key-notifications-login-summary-show-empty = Mostrar resumo vazio
admin-settings-help-notifications-login-summary-show-empty = Mostra o resumo mesmo sem novas mensagens.
admin-settings-key-notifications-login-summary-duration-seconds = Duração do resumo (segundos)
admin-settings-help-notifications-login-summary-duration-seconds = Segundos de apresentação; passar o rato ou focar pausa o fecho.
admin-settings-key-notifications-login-summary-minimum-away-minutes = Ausência mínima (minutos)
admin-settings-help-notifications-login-summary-minimum-away-minutes = Omite o resumo após recarregamentos breves. Zero permite cada regresso.
admin-settings-key-notifications-login-summary-lookback-days = Período máximo (dias)
admin-settings-help-notifications-login-summary-lookback-days = Número máximo de dias a contar após uma ausência prolongada.
admin-settings-key-appearance-ui-scale = Escala da interface (%)
admin-settings-help-appearance-ui-scale = Redimensiona toda a interface, incluindo controlos, texto e espaçamento (50–400%). O zoom das mensagens é independente.

admin-settings-key-web-prefetch-modules = Pré-carregar ecrãs ainda não abertos
admin-settings-help-web-prefetch-modules = Carrega Definições, Compor, o editor e outros módulos durante períodos de inatividade. Desativado por predefinição para reduzir as transferências iniciais; os ecrãs continuam a carregar ao serem abertos.

admin-settings-key-mail-message-list-preview-lines = Linhas de pré-visualização
admin-settings-help-mail-message-list-preview-lines = Mostra até cinco linhas do texto da mensagem. Desativadas oculta o texto; a altura das linhas adapta-se automaticamente.

admin-settings-key-mail-message-list-columns = Colunas
admin-settings-help-mail-message-list-columns = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-filter = Filtro
admin-settings-help-mail-message-list-filter = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-font = Tipo de letra
admin-settings-help-mail-message-list-font = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-font-size = Tamanho da letra (px)
admin-settings-help-mail-message-list-font-size = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-row-spacing = Espaço adicional por linha (px)
admin-settings-help-mail-message-list-row-spacing = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-highlight = Realce
admin-settings-help-mail-message-list-highlight = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-reading-pane = Painel de leitura
admin-settings-help-mail-reading-pane = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-width = Largura da lista (px)
admin-settings-help-mail-message-list-width = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-height = Altura da lista (px)
admin-settings-help-mail-message-list-height = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.
admin-settings-key-mail-message-list-column-width-sender = Colunas · Remetente (px)
admin-settings-help-mail-message-list-column-width-sender = Escolha as colunas visíveis, a sua ordem e largura em píxeis.
admin-settings-key-mail-message-list-column-width-subject = Colunas · Assunto (px)
admin-settings-help-mail-message-list-column-width-subject = Escolha as colunas visíveis, a sua ordem e largura em píxeis.
admin-settings-key-mail-message-list-column-width-received = Colunas · Data de receção (px)
admin-settings-help-mail-message-list-column-width-received = Escolha as colunas visíveis, a sua ordem e largura em píxeis.
admin-settings-key-mail-message-list-column-width-sent = Colunas · Data de envio (px)
admin-settings-help-mail-message-list-column-width-sent = Escolha as colunas visíveis, a sua ordem e largura em píxeis.
admin-settings-key-mail-message-list-column-width-to = Colunas · Para (px)
admin-settings-help-mail-message-list-column-width-to = Escolha as colunas visíveis, a sua ordem e largura em píxeis.
admin-settings-key-mail-message-list-column-width-size = Colunas · Tamanho (px)
admin-settings-help-mail-message-list-column-width-size = Escolha as colunas visíveis, a sua ordem e largura em píxeis.
admin-settings-key-mail-message-list-column-width-importance = Colunas · Importância (px)
admin-settings-help-mail-message-list-column-width-importance = Escolha as colunas visíveis, a sua ordem e largura em píxeis.
admin-settings-key-folders-user-section-collapsible = Permitir recolher Pastas do utilizador
admin-settings-help-folders-user-section-collapsible = Quando desativado, a secção mantém-se expandida e o botão fica oculto.
admin-settings-key-mail-message-list-filter-query = Filtro
admin-settings-help-mail-message-list-filter-query = Herdar definições da conta. As alterações afetam apenas esta pasta e respeitam os bloqueios do administrador.

admin-settings-key-assistant-show-settings-when-disabled = Mostrar as configurações de Assistente quando está apagado

admin-settings-help-assistant-show-settings-when-disabled = Mantenha a seção Assistente nas configurações do usuário quando a função estiver apagada ou não disponível. esta configuração só controla a visibilidade.

admin-settings-key-mail-send-presets = Enviar preceitos posteriores

admin-settings-help-mail-send-presets = Configura as abreviaturas mostradas na Composição e na caixa de saída. Adicione, renome, reordenar, editar ou esconder preceitos. Peça a política para manter os preceitos consistentes para o alcance selecionado.

admin-settings-key-reader-scroll-hide-header = O cabeçalho de mensagem compacto em scroll

admin-settings-help-reader-scroll-hide-header = Esconde os detalhes do remetente, do destinatário e da mensagem no escuro para baixo.

admin-settings-key-reader-scroll-hide-attachments = Esconde a barra de adesão em scroll

admin-settings-help-reader-scroll-hide-attachments = Esconde a barra de adesão no escuro para baixo. Restaura-a no escuro para cima.

admin-settings-key-reader-scroll-hide-remote-images = Esconde a barra de imagens remotas no scroll

admin-settings-help-reader-scroll-hide-remote-images = Esconde os controles de imagem remoto no escuro para baixo. Restaura-os no escuro para cima.

admin-settings-key-reader-scroll-hide-linked-files = Esconde a barra de arquivos ligados em scroll

admin-settings-help-reader-scroll-hide-linked-files = Esconde o link externo e os controles de arquivo ligados no escuro para baixo.

admin-settings-key-accounts-show-folder-counts-on-hover = Mostrar o número de folhas no mailbox hover

admin-settings-help-accounts-show-folder-counts-on-hover = Mostrar contas inlêdias e totais para Inbox, Spam e anúncios folhetos depois de passar por uma caixa de correio no contador picker.

admin-settings-key-notifications-incoming-toast = Novo e-mail de toast

admin-settings-help-notifications-incoming-toast = Mostre um alerta no aplicativo quando o e-mail correspondente chega.

admin-settings-key-notifications-incoming-native = Notificação de novo e-mail

admin-settings-help-notifications-incoming-native = Use notificações do navegador ou do sistema operacional. permissão do navegador é necessária.

admin-settings-key-notifications-incoming-tab = Piscar o separador do navegador

admin-settings-help-notifications-incoming-tab = O título do separador alterna até o selecionar ou o aviso expirar. Com a redução de movimento, o indicador fica estático.

admin-settings-key-notifications-incoming-highlight = Avaliação de mensagens chegadas

admin-settings-help-notifications-incoming-highlight = Breve enfatizar as linhas recém-receptadas sem mudar a seleção.

admin-settings-key-notifications-incoming-foreground = Notificações nativas enquanto focadas

admin-settings-help-notifications-incoming-foreground = Também exibe alertas nativas enquanto esta janela é usada.

admin-settings-key-notifications-incoming-include-junk = Permitir alertas de spam

admin-settings-help-notifications-incoming-include-junk = O spam é mutado a menos que isso seja ativado. as regras de alcance e de mudança de folhas ainda se aplicam.

admin-settings-key-notifications-incoming-duration-seconds = Duração de atenção de newmail

admin-settings-help-notifications-incoming-duration-seconds = segundos antes da tab atenção e a linha de destaque parar (2-120).

admin-settings-key-notifications-incoming-scope = Novo espaço de email

admin-settings-help-notifications-incoming-scope = Escolha apenas a caixa de entrada, todas as folhas recebidas, ou folhas selecionadas. desenhos, Enviar e Desligar nunca desencadear novas alertas de e-mail.

admin-settings-key-notifications-events-queued = Mensagem que foi ou programada

admin-settings-help-notifications-events-queued = Escolha alertas depois que uma mensagem é bem-sucedida ou programada.

admin-settings-key-notifications-events-sent = Mensagem aceita pelo servidor de correio

admin-settings-help-notifications-events-sent = Escolha alertas após a apresentação bem sucedida. isto não prova a entrega do destinatário.

admin-settings-key-notifications-events-failed = Envio falhado ou incerto

admin-settings-help-notifications-events-failed = Escolha alertas para enviar falhas e resultados incertos; o Outbox mantém o status.

admin-settings-key-notifications-events-security = Novos avisos de segurança

admin-settings-help-notifications-events-security = Escolha alertas para novos registros de centros de segurança. registros permanecem disponíveis quando os alertas são mutados.

admin-settings-key-notifications-events-update = Nova versão de aplicação

admin-settings-help-notifications-events-update = Escolha alertas quando uma nova versão do aplicativo for disponibilizada.

admin-settings-key-notifications-toasts-enabled = Mostrar notificações temporárias

admin-settings-help-notifications-toasts-enabled = Mostra notificações temporárias na aplicação. Os indicadores de progresso e as opções para anular continuam disponíveis.

admin-settings-key-notifications-toasts-success = Confirmações

admin-settings-help-notifications-toasts-success = Mostra confirmações de sucesso.

admin-settings-key-notifications-toasts-info = Informações

admin-settings-help-notifications-toasts-info = Mostra notificações informativas.

admin-settings-key-notifications-toasts-warning = Avisos

admin-settings-help-notifications-toasts-warning = Mostra avisos temporários.

admin-settings-key-notifications-toasts-error = Erros

admin-settings-help-notifications-toasts-error = Mostra notificações de erro temporárias. Os erros continuam visíveis nos ecrãs correspondentes.

admin-settings-key-notifications-toasts-duration-seconds = Duração da notificação

admin-settings-help-notifications-toasts-duration-seconds = Duração predefinida das notificações normais, em segundos. As ações temporizadas mantêm os seus próprios prazos.

admin-settings-key-notifications-toasts-limit = Limite de notificações visíveis

admin-settings-help-notifications-toasts-limit = Número máximo de notificações normais visíveis em simultâneo (1–8).

admin-settings-key-notifications-toasts-swipe = SUBE para desistir

admin-settings-help-notifications-toasts-swipe = Permite dispensar notificações com um gesto horizontal do dedo ou da caneta.

admin-settings-key-offline-request-persistence = Oferece armazenamento persistente do navegador

admin-settings-help-offline-request-persistence = Quando o e-mail offline criptografado é ativado, oferece uma solicitação de persistência do navegador para proteger o cache da evacuação automática.

admin-settings-key-notifications-incoming-folders = Folhas de alerta selecionadas

admin-settings-help-notifications-incoming-folders = IDs de folha incluídos quando o alcance seletivo de folha é usado.

admin-settings-key-notifications-incoming-muted-folders = Folhas Mutadas

admin-settings-help-notifications-incoming-muted-folders = Nunca avise para mensagens nessas pastas, incluindo quando uma regra de notificação se encaixa.

admin-settings-key-realtime-actions-enabled = Permitir ações WebSocket

admin-settings-help-realtime-actions-enabled = Permitir ações JSON autenticadas através do WebSocket. os mesmos controlos de segurança e políticas do HTTP são aplicáveis; upload e autenticação permanecem no HTTP.

admin-settings-key-realtime-actions-prefer-web-socket = Preferir ações WebSocket

admin-settings-help-realtime-actions-prefer-web-socket = Preferir WebSocket para ações de correio, calendário e configurações suportadas. Voltar para o HTTP apenas antes de enviar. um reconhecimento perdido nunca repete automaticamente uma mutação.

admin-settings-key-notifications-incoming-only-matching-rules = Apenas notifica as regras de correspondência

admin-settings-help-notifications-incoming-only-matching-rules = Notificar apenas o e-mail que corresponde a uma regra notificação; a regra mute, horas silenciosas e folhas mute ainda tomam prioridade.

admin-settings-key-maintenance-database-enabled = Manutenção da base de dados em segundo plano

admin-settings-help-maintenance-database-enabled = Possui base de dados de fundo limitado.

admin-settings-key-maintenance-database-orphan-bodies = Coleta de corpos não referenciados

admin-settings-help-maintenance-database-orphan-bodies = Remova apenas corpos sem referências de mensagem, após o período de graça configurado.

admin-settings-key-maintenance-database-incremental-vacuum = Aumento da reclamação SQLite

admin-settings-help-maintenance-database-incremental-vacuum = Reclama páginas elegíveis grátis em pequenos passos; os bancos de dados existentes precisam de uma conversão offline.

admin-settings-key-maintenance-database-interval-seconds = Intervalo de manutenção (secundos)

admin-settings-help-maintenance-database-interval-seconds = Tempo idle entre batalhas de fundo, de 15 a 86400 segundos.

admin-settings-key-maintenance-database-batch-rows = Corpos por batch

admin-settings-help-maintenance-database-batch-rows = Os corpos máximos escaneados e coletados em uma única transação, de 1 a 512.

admin-settings-key-maintenance-database-batch-mi-b = Objetivo de eliminação (MiB)

admin-settings-help-maintenance-database-batch-mi-b = Objetivo por lote. Os conteúdos maiores sem referências são processados individualmente.

admin-settings-key-maintenance-database-grace-hours = Orfan Corpo Graça Período (horas)

admin-settings-help-maintenance-database-grace-hours = Tempo mínimo entre observar um corpo não referido e removê-lo.

admin-settings-key-maintenance-database-batch-pages = Páginas em batch

admin-settings-help-maintenance-database-batch-pages = Páginas reclassificadas em oito páginas.

admin-settings-key-maintenance-database-max-run-ms = Orçamento de trabalho de Batch (milisecundos)

admin-settings-help-maintenance-database-max-run-ms = A espera de fechamento curto e os pontos de verificação passivos limitados em tamanho podem adicionar tempo.

admin-settings-key-maintenance-database-min-free-mi-b = Espaço mínimo de reembolso (MiB)

admin-settings-help-maintenance-database-min-free-mi-b = Desligue a reclamação de página abaixo deste limite.

admin-settings-key-maintenance-database-max-wal-mi-b = Input de pontuação de fundo máximo (MiB)

admin-settings-help-maintenance-database-max-wal-mi-b = Defer coleta de corpos, reclamação e pontos de verificação enquanto o arquivo WAL excede esse limite.

admin-settings-key-mail-signature-position = Posição da assinatura

admin-settings-help-mail-signature-position = Colocar assinaturas após o seu texto antes de mensagens citadas, ou no final da mensagem inteira.

admin-settings-key-retention-source-failures-grace-days = Excedentes registros de origem de inscrição

admin-settings-help-retention-source-failures-grace-days = Días para manter registros de falhas de inscrição expirados por fonte para investigação.

admin-settings-key-retention-remembered-devices-grace-days = Dispositivos esquecidos

admin-settings-help-retention-remembered-devices-grace-days = Días para manter registros de dispositivos lembrados após expiração.

admin-settings-key-incidents-auto-recovery-samples = Sinais saudáveis antes da recuperação

admin-settings-help-incidents-auto-recovery-samples = Observações saudáveis consecutivas necessárias antes de registrar a recuperação.

admin-settings-key-incidents-auto-transient-minutes = janela de incidente transitório

admin-settings-help-incidents-auto-transient-minutes = Duração em minutos usados para classificar incidentes de serviço de curta vida.

admin-settings-key-incidents-auto-resolve-transient = Resolver incidentes transitórios automaticamente

admin-settings-help-incidents-auto-resolve-transient = Resolve automaticamente incidentes breves elegíveis após as observações de recuperação configuradas.

admin-settings-key-incidents-auto-failure-samples = Provas falhadas antes de um incidente

admin-settings-help-incidents-auto-failure-samples = Repetidas observações de saúde falhas necessárias antes de abrir um incidente operacional.

admin-settings-key-incidents-nis2-trust-service = Contexto de Relatório de Serviços de Fidelidade

admin-settings-help-incidents-nis2-trust-service = Aplique o contexto de serviço de confiança configurado para a preparação de incidentes NIS2.

admin-settings-key-incidents-notify-operator-addresses = Notificação de incidentes de recepção

admin-settings-help-incidents-notify-operator-addresses = Endereços de e-mail do operador que recebem notificações de incidente configuradas.

admin-settings-key-compliance-mail-allow-private = Destinados de conformidade privada

admin-settings-help-compliance-mail-allow-private = Permitir destinos de rede privada explicitamente aprovados para o e-mail de notificação de conformidade.

admin-settings-key-compliance-mail-require-proxy = Requer um proxy para o e-mail de conformidade

admin-settings-help-compliance-mail-require-proxy = Rejeite notificações de conformidade quando a rota de proxy configurada não estiver disponível.

admin-settings-key-retention-compliance-mail-days = Retenção de notificação de conformidade

admin-settings-help-retention-compliance-mail-days = Días para manter registros de notificação de conformidade.

admin-settings-key-dsr-notify-email-admins = Notificação dos administradores sobre solicitações de dados

admin-settings-help-dsr-notify-email-admins = Enviar notificações ao administrador para eventos de solicitação de dados elegíveis.

admin-settings-key-dsr-notify-operator-addresses = Solicitação de dados de notificação destinatários

admin-settings-help-dsr-notify-operator-addresses = Endereços de e-mail do operador para notificações de solicitação de dados configuradas.

admin-settings-key-dsr-notify-email-requester = E-mail de dados de solicitação atualizações

admin-settings-help-dsr-notify-email-requester = Envie atualizações de solicitação de dados configuradas ao requerente.

admin-settings-key-compliance-mail-protocol = Protocolo de notificação

admin-settings-help-compliance-mail-protocol = Escolha SMTP ou JMAP para notificações de conformidade do sistema. Ambos usam o sistema_mail egress itinerário e preserve a revisão de entrega incerta.

admin-settings-key-compliance-mail-jmap-session-url = URL da sessão JMAP

admin-settings-help-compliance-mail-jmap-session-url = HTTPS descoberta URL. Entregue sua senha através de MW_COMPLIANCE_JMAP_PASSWORD ou MW_COMpLIANCE-JMAP/PASSWORD_FILE; o remetente deve ser uma identidade permitida.

admin-settings-key-retention-request-metrics-detail-days = Pedido de Retenção de Detalhes de Caminho

admin-settings-help-retention-request-metrics-detail-days = Os dias para manter os detalhes de rota normalizados enquanto manter a solicitação agregada contam separadamente.

admin-settings-key-observability-database-growth-alerts = Alerta de crescimento de banco de dados

admin-settings-help-observability-database-growth-alerts = Alerta sobre o crescimento sustentado da alocação de banco de dados; um grande arquivo sozinho não desencadeia um alerta.

admin-settings-key-observability-database-growth-mi-bper-minute = Dados de base de dados (MIB/minuto)

admin-settings-help-observability-database-growth-mi-bper-minute = A taxa de crescimento sustentável de banco de dados que deve desencadear um alerta de operador.

admin-settings-key-search-ram-cache-total-mi-b = Principais recursos de RAM (MiB)

admin-settings-help-search-ram-cache-total-mi-b = Total orçamento por processo do servidor para arquivos de índice de pesquisa preservados. configurado para zero para desabilitar cópias de RAM.

admin-settings-key-search-ram-cache-account-mi-b = Limite de RAM por conta (MiB)

admin-settings-help-search-ram-cache-account-mi-b = Ativa uma cópia RAM para caixas de correio frequentemente procuradas. Configura-se para zero para desativá-la para a conta. Um limite de conta de 1 GiB também requer um orçamento total de pelo menos 1024 MiB.

admin-settings-key-search-ram-cache-idle-seconds = Search RAM idle timeout (segundos)

admin-settings-help-search-ram-cache-idle-seconds = Evite uma cópia RAM da conta depois deste longo tempo sem uma pesquisa indexada.

admin-settings-key-search-ram-cache-min-queries = Pesquisa indexada antes do aquecimento da RAM

admin-settings-help-search-ram-cache-min-queries = O número de pesquisas indexadas recentes que devem chegar antes que o servidor comece a construir uma cópia de RAM no fundo.

admin-settings-key-privacy-body-image-cache-enabled = Cache imagens do corpo no navegador

admin-settings-help-privacy-body-image-cache-enabled = Aplicar por padrão. Permitir o caching do navegador privado HTTP de imagens remotas e mensagens de linha baixadas. Os usuários podem sobrecarregar isso, a menos que bloqueado. Isso não muda o cache da imagem do servidor.

admin-settings-key-privacy-body-image-cache-ttl-secs = Cache de imagem do corpo da vida

admin-settings-help-privacy-body-image-cache-ttl-secs = A vida útil máxima do cache do navegador privado em segundos. Range 60–94608000 (três 365-days anos); padrão 600. Os usuários podem sobrecarregar isso, a menos que esteja bloqueado. Mudanças de configuração usam novas URLs de imagem na próxima carga de mensagem. Autorização de imagem do servidor-link permanece de curta duração.

admin-settings-key-assistant-instructions = Instruções de Assistente

admin-settings-help-assistant-instructions = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-archive-instructions = A arquivada de instruções

admin-settings-help-assistant-archive-instructions = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-include-message-context = Compartilhe o contexto de mensagem selecionado

admin-settings-help-assistant-include-message-context = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-context-limit = Mensagens de contexto máximo

admin-settings-help-assistant-context-limit = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-history-limit = História de conversa assistente se transforma

admin-settings-help-assistant-history-limit = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-allow-search = Permitir que o assistente de busca e leitura

admin-settings-help-assistant-allow-search = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-allow-archive = Permitir o arquivo de assistente

admin-settings-help-assistant-allow-archive = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-allow-settings = Permitir alterações de preferência de assistente

admin-settings-help-assistant-allow-settings = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-allow-indexing = Ajudar a reconstruir o índice de assistência

admin-settings-help-assistant-allow-indexing = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-allow-triggers = Ajudar a assistência a trigger

admin-settings-help-assistant-allow-triggers = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-archive-rules = Arquivo de regras rápidas

admin-settings-help-assistant-archive-rules = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-assistant-triggers = Assistente rápido trigger

admin-settings-help-assistant-triggers = Política de Assistência do Usuário. Defeitos e bloqueio aplicam-se ao despliegue, domínio e alcance do usuário. As ações requerem revisão humana.

admin-settings-key-views-assistant-visibility = Assistente de visibilidade de barra lateral

admin-settings-help-views-assistant-visibility = Mostrar, esconder ou mostrar o assistente quando notável.A política de fornecedor e capacidade ainda se aplica.

admin-settings-key-views-assistant-name = Nome do Assistente de Barras

admin-settings-help-views-assistant-name = Nome personalizado para o assistente; vazio usa o padrão traduzido.

admin-settings-key-views-assistant-show-count = Mostrar assistente contado

admin-settings-help-views-assistant-show-count = Mostre o assistente notable-item count ao lado do seu nome.

admin-settings-key-assistant-limits = Pedido de assistente e orçamentos de token

admin-settings-help-assistant-limits = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-streaming = Resposta de assistente de streaming

admin-settings-help-assistant-streaming = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-chat-history = Manter a história do chat assistente

admin-settings-help-assistant-chat-history = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-chat-history-days = Assistente de História de Retenção de Chat

admin-settings-help-assistant-chat-history-days = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-max-chat-tabs = Título: Maximo Assistente Chat

admin-settings-help-assistant-max-chat-tabs = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-dictation = Ajudar a ditadura

admin-settings-help-assistant-allow-dictation = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-floating = Permitir a flutuação das janelas de assistente

admin-settings-help-assistant-allow-floating = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-agent-mode = Atividade de Assistente de Agente

admin-settings-help-assistant-agent-mode = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-skip-confirmations = Escape confirmações de ação permitidas

admin-settings-help-assistant-skip-confirmations = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-bypass = Permitir o assistente de confirmação bypass

admin-settings-help-assistant-allow-bypass = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-destructive = Permitir ações de assistência destrutivas

admin-settings-help-assistant-allow-destructive = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-delete = Permitir o Assistente de Deletão

admin-settings-help-assistant-allow-delete = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-organize = Autorização de organização assistente

admin-settings-help-assistant-allow-organize = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-unsubscribe = Permitir que o assistente desabonue ações

admin-settings-help-assistant-allow-unsubscribe = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-agent-max-steps = Máximo passo por pedido

admin-settings-help-assistant-agent-max-steps = A política de administrador e os direitos da caixa de correio permanecem aplicados.Automização de agentes e ações destrutivas são desativadas.

admin-settings-key-assistant-allow-draft = Permitir projetos de assistência

admin-settings-help-assistant-allow-draft = Autorização de ferramentas dentro da capacidade do administrador e do telhado de acesso da caixa de correio.

admin-settings-key-assistant-allow-outbox = Assistente de Inspeção de Outbox

admin-settings-help-assistant-allow-outbox = Autorização de ferramentas dentro da capacidade do administrador e do telhado de acesso da caixa de correio.

admin-settings-key-assistant-allow-read-body = Permitir o contexto do corpo de mensagem assistente

admin-settings-help-assistant-allow-read-body = Autorização de ferramentas dentro da capacidade do administrador e do telhado de acesso da caixa de correio.

admin-settings-key-ui-context-menus = Menu de Contexto e Visibilidade

admin-settings-help-ui-context-menus = Acompanhe entradas encomendadas como Show:message/reply e hid:message/delete. Aplique apenas para ações atualmente autorizadas. Itens omitidos mantêm sua visibilidade original e ordem. Defectos globais e de domínio podem ser bloqueados; os usuários podem restaurar herança.

admin-settings-key-mail-bulk-actions = Ação de seleção em massa

admin-settings-help-mail-bulk-actions = Pedido rápido: ou mais: entradas para mensagens selecionadas e comandos de folha inteira. ações omitidas são escondidas. pre-set de folha inteira são desligados por padrão. Switches de recursos e permissões de caixa de correio permanecem autorizados.

admin-settings-key-mail-select-all-mode = Selecione todos os comportamentos do teclado

admin-settings-help-mail-select-all-mode = contexto segue a área de mensagem ativa ou mensagem-corpo superfície; lista seleciona mensagens; mensagem seleciona texto corpo; native mantém o comportamento do navegador.

admin-settings-key-mail-select-all-prefer-hovered = Preferir superfície de correio de correio para Selecionar todos

admin-settings-help-mail-select-all-prefer-hovered = Em modo de contexto, use a superfície abaixo do indicador quando o foco não está em um campo editável.Os usuários podem ultrapassar este padrão, a menos que a política esteja bloqueada.

admin-settings-key-mail-smart-archive-enabled = Faça o Smart Archive

admin-settings-help-mail-smart-archive-enabled = Mostrar ações de Arquivo Inteligente. folhas de uso especial nunca são destinos definidos.

admin-settings-key-mail-smart-archive-replace-archive = Substituir arquivo comum com arquivo inteligente

admin-settings-help-mail-smart-archive-replace-archive = Use o Smart Archive para a ação principal do arquivo quando ativado.Arquivo comum permanece disponível no menu de contexto de mensagem.

admin-settings-key-mail-smart-archive-strategy = Estratégia de arquivo inteligente

admin-settings-help-mail-smart-archive-strategy = Escolha o remetente, o domínio, a conversa, a frequência do remetente ou o contexto de IA explicitamente permitido.

admin-settings-key-mail-smart-archive-multiple-folders = Arquivos Inteligentes Destinos

admin-settings-help-mail-smart-archive-multiple-folders = Pergunte, escolha a pasta mais recente ou escolha a pasta mais frequentemente utilizada quando a história contém vários destinos elegíveis.

admin-settings-key-mail-smart-archive-confirmation = Arquivo Inteligente confirmação

admin-settings-help-mail-smart-archive-confirmation = Sempre revisar, revisar quando necessário, ou arquivar sem confirmação opcional. destinos perdidos ainda exigem uma escolha.

admin-settings-key-mail-smart-archive-fallback = Arquivo de Inteligência Fallback

admin-settings-help-mail-smart-archive-fallback = Use a pasta de arquivo explícita, peça um destino ou cancele quando não se encontra nenhum destino correspondente.

admin-settings-key-mail-smart-archive-history-limit = Smart Archive História de Escaneamento Limite

admin-settings-help-mail-smart-archive-history-limit = Os registros de metadados de correspondência máxima examinados por pasta elegível. os corpos de mensagem não são baixados para correspondência de história.

admin-settings-key-mail-smart-archive-include-subdomains = Incluir subdomínios em domínio de correspondência

admin-settings-help-mail-smart-archive-include-subdomains = Considere subdomínios enviadores quando se ajusta a história de domínio. filtragem de domínio local exata permanece autorizada.

admin-settings-key-mail-smart-archive-excluded-folders = Exclusão de arquivos inteligentes

admin-settings-help-mail-smart-archive-excluded-folders = Identificadores de papel ou de folha excluídos de destinos infertil. folhas de uso especial são sempre excluídas mesmo quando omitidas aqui.

admin-settings-key-reader-actions-smart-archive = Inteligência do Smart Archive Reader

admin-settings-help-reader-actions-smart-archive = Escolha a barra de ferramentas do leitor, Menu Mais ou localização oculta.Arquivo inteligente também deve ser ativado pela política.

admin-settings-key-time-message-year = Mensagem Data Ano Exibição

admin-settings-help-time-message-year = Escolha quando as etiquetas de data de mensagem mostram o ano, incluindo datas de um ano corrente diferente.

admin-settings-key-time-message-show-time = Mostrar mensagem data tempo

admin-settings-help-time-message-show-time = Incluir o tempo nas etiquetas de data de mensagem.

admin-settings-key-mail-smart-archive-history-days = Arquivo História Idade

admin-settings-help-mail-smart-archive-history-days = Verifique apenas este muitos dias de história de metadados em cada pasta elegível. zero inclui todas as datas; máximo 36,500 dias.

admin-settings-key-mail-smart-archive-history-per-folder = Smart Archive histórico registros por pasta

admin-settings-help-mail-smart-archive-history-per-folder = Inspire 10-100.000 registros de metadados recentes de forma independente em cada pasta elegível. de padrão 1.000. filtragem de data é controlada separadamente. histórico capturado ou não verificado é identificado para revisão.

admin-settings-key-mail-cache-persist-lists = Lista de mensagens persistentes do navegador

admin-settings-help-mail-cache-persist-lists = Manter os cabeçalhos de lista de mensagens criptografados neste navegador por padrão. isto não permite o caching persistente do corpo de mensagens; o armazenamento do corpo permanece um opt-in separado.

admin-settings-key-mail-cache-list-retention-seconds = Retenção de mensagens de lista de navegador

admin-settings-help-mail-cache-list-retention-seconds = Retain criptografados cache cabeças para 3,600 Para 94,608,000 2 (até 3 anos) e até 3 (até 4 anos). Default em: 2,592,000 Os segundos (30 dias )

admin-settings-key-mail-cache-delta-updates = Redireça as listas de mensagens com os deltas

admin-settings-help-mail-cache-delta-updates = Reconcilia listas cache usando alterações em reabertura quando suportado. Voltar para uma consulta completa quando o servidor ou estado de consulta não pode fornecer deltas seguras.

admin-settings-key-mail-smart-archive-rules = Regras de Arquivo Inteligente

admin-settings-help-mail-smart-archive-rules = Ordenado dos enviadores literalmente, domínio, assunto e regra de corpo completo, encaminhado para uma caixa de correio exata e autoridade de armazenamento. Primeira partida ganha; as escolhas de revisão são lembradas apenas explicitamente.

admin-settings-key-assistant-agent-goals = Permite gols

admin-settings-help-assistant-agent-goals = Continue ativos até que um objetivo seja concluído, bloqueado, interrompido ou um limite configurado seja alcançado.

admin-settings-key-assistant-agent-persistence = Salvando objetivos em particular

admin-settings-help-assistant-agent-persistence = Mantenha o objetivo e o estado de tarefa limitados em armazenamento de navegador criptografado. Objetivos restaurados sempre exigem um resumo explícito.

admin-settings-key-assistant-activity-summaries = Mostrar Sumações de Atividades

admin-settings-help-assistant-activity-summaries = Mostrar ações e resultados registados por host, sem raciocínio de modelo privado.

admin-settings-key-assistant-allow-task-tools = Permitir ferramentas de tarefa do objetivo

admin-settings-help-assistant-allow-task-tools = Permitir planos de tarefas revisados, cadeias de dependência, atualizações de tarefas e consultas de progresso.

admin-settings-key-assistant-agent-goal-max-turns = Modelo máximo de rotação por objetivo

admin-settings-help-assistant-agent-goal-max-turns = permita 1 Para 100 Pedidos de modelo por objetivo, incluindo pedidos falhados. Default em: 20.

admin-settings-key-assistant-agent-goal-max-retries = Retirada máxima por objetivo

admin-settings-help-assistant-agent-goal-max-retries = Permitir 0 a 3 retrases de pedidos de modelo falhados. mutações da caixa de correio nunca são automaticamente retrasadas.

admin-settings-key-assistant-agent-goal-retention-days = Retenção de metas salvas

admin-settings-help-assistant-agent-goal-retention-days = Manter metas criptografadas para 1 Para 3650 dias de dia. Default em: 30.

admin-settings-key-assistant-configurations = Configuração Assistente

admin-settings-help-assistant-configurations = Crie modos nomeados, personalidades, instruções e subsetos de ferramentas solicitados. as subvenções do administrador existentes permanecem o telhado.

admin-settings-key-assistant-active-configuration = Configuração de Assistente Ativo

admin-settings-help-assistant-active-configuration = Selecione uma configuração pré-set ou personalizada. referências do provedor não alteram o perfil do provedor de backend atribuído.

admin-settings-key-assistant-agent-enabled-default = Atividade de Assistente de Agente

admin-settings-help-assistant-agent-enabled-default = Ativado por padrão. permissões existentes da caixa de correio permanecem aplicadas. confirmações de escape e capacidades destrutivas permanecem desativadas por padrão.

admin-settings-key-assistant-auto-translate-messages = Traduzir mensagens automaticamente ao abrir
admin-settings-help-assistant-auto-translate-messages = Ative para traduzir as mensagens abertas para o idioma da aplicação. Quando a partilha é permitida, o assunto e o corpo são enviados ao fornecedor de IA configurado.

admin-settings-key-mail-compose-writing-background = Fundo de escrita do editor
admin-settings-help-mail-compose-writing-background = Defina o fundo apresentado ao escrever um rascunho. Seguir o tema usa o aspeto da aplicação.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-settings-font-inherit-new = Utilize a fonte da nova mensagem

admin-settings-help-compose-layout-plain-text-font = A fonte utilizada para redigir ou ler texto simples no Mailwoman. Os destinatários escolhem a sua própria fonte de texto simples.

admin-settings-help-compose-layout-reply-font = A fonte inicial do novo texto em respostas e encaminhamentos. O texto citado mantém a formatação original.

admin-settings-help-mail-compose-auto-pairs = Feche automaticamente as aspas, parênteses, colchetes e colchetes à medida que escreve.

admin-settings-help-mail-compose-continue-lists = Inicie o item seguinte da lista ao premir Enter.

admin-settings-help-mail-compose-focus-on-typing = Oculte os cabeçalhos do compositor e os controlos da área de trabalho enquanto escreve. Role para cima para os trazer de volta.

admin-settings-help-mail-compose-formatting-context-menu = Abra as ações de edição e formatação de texto no menu de contexto do compositor.

admin-settings-help-mail-compose-letter-layout = Centralize novas mensagens rich text numa tabela responsiva. Bloqueie este valor para impor a escolha do layout. O texto simples permanece inalterado.

admin-settings-help-mail-compose-letter-width = Defina a largura máxima de 320 a 960 pixéis. O predefinido é 600. Esta definição não ativa o layout de letras.

admin-settings-help-mail-compose-office-shortcuts = Utilize atalhos de teclado como Ctrl+B, Ctrl+I e Ctrl+U em texto rico.

admin-settings-help-mail-reply-all-exclude-own-addresses = Deixe o endereço da caixa de correio, as suas identidades de envio guardadas e os seus alias positivos fora de Responder a todos os destinatários.

admin-settings-help-mail-reply-from-use-virtual-identity = Utilize um endereço de entrega original para uma resposta se não tiver o perfil guardado e o Mailwoman poderá verificar a permissão de envio.

admin-settings-help-ui-workspace-compact-tabs = Reduza a altura dos separadores da área de trabalho ao utilizar um rato ou trackpad.

admin-settings-help-ui-workspace-hide-list-bars-on-scroll = Oculte a pesquisa e as ações rápidas enquanto percorre a lista de mensagens. Role para cima para os mostrar novamente.

admin-settings-key-compose-layout-plain-text-font = Fonte de texto simples

admin-settings-key-compose-layout-reply-font = Fonte de resposta e encaminhamento

admin-settings-key-mail-compose-auto-pairs = Pontuação emparelhada completa

admin-settings-key-mail-compose-continue-lists = Continuar listas em Enter

admin-settings-key-mail-compose-focus-on-typing = Concentre-se na mensagem enquanto escreve

admin-settings-key-mail-compose-formatting-context-menu = Mostrar formatação ao clicar com o botão direito

admin-settings-key-mail-compose-letter-layout = Usar layout de carta por defeito

admin-settings-key-mail-compose-letter-width = Largura máxima da letra (px)

admin-settings-key-mail-compose-office-shortcuts = Utilize atalhos de formatação no estilo Office

admin-settings-key-mail-reply-all-exclude-own-addresses = Apagar endereços próprios de Responder a todos

admin-settings-key-mail-reply-from-use-virtual-identity = Permitir um endereço de resposta temporário

admin-settings-key-ui-workspace-compact-tabs = Guias mais curtas do espaço de trabalho

admin-settings-key-ui-workspace-hide-list-bars-on-scroll = Ocultar os controlos da lista de mensagens durante a deslocação

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-settings-help-mail-show-ribbon-compose = Mostrar um botão Compor dedicado na faixa de correio.

admin-settings-help-shortcuts-close-all-tabs = Atalho de teclado para fechar todos os separadores abertos do espaço de trabalho.

admin-settings-help-shortcuts-close-other-tabs = Atalho de teclado para manter o separador do espaço de trabalho atual e fechar os restantes.

admin-settings-help-shortcuts-close-tab = Atalho de teclado para fechar o separador do espaço de trabalho selecionado.

admin-settings-key-mail-show-ribbon-compose = Botão de composição na faixa de opções

admin-settings-key-shortcuts-close-all-tabs = Feche todas as guias

admin-settings-key-shortcuts-close-other-tabs = Fechar outras guias

admin-settings-key-shortcuts-close-tab = Fechar guia ativa
admin-settings-key-mail-show-ribbon-sidebar-compose = Mostrar «Escrever» na barra lateral no modo de friso
admin-settings-help-mail-show-ribbon-sidebar-compose = Adiciona um botão à barra lateral sem alterar o friso.
admin-settings-key-mail-show-ribbon-sidebar-create-folder = Mostrar «Criar pasta» na barra lateral no modo de friso
admin-settings-help-mail-show-ribbon-sidebar-create-folder = Adiciona um botão à barra lateral sem alterar o friso.
admin-settings-key-mail-show-ribbon-sidebar-settings = Mostrar «Definições» na barra lateral no modo de friso
admin-settings-help-mail-show-ribbon-sidebar-settings = Adiciona um botão à barra lateral sem alterar o friso.
admin-settings-key-mail-show-ribbon-sidebar-logout = Mostrar «Terminar sessão» na barra lateral no modo de friso
admin-settings-help-mail-show-ribbon-sidebar-logout = Adiciona um botão à barra lateral sem alterar o friso.
admin-settings-key-mail-compose-recipient-autocomplete = Preenchimento automático de destinatários
admin-settings-help-mail-compose-recipient-autocomplete = Mostrar sugestões ao escrever em Para, Cc e Bcc.
admin-settings-key-mail-compose-suggest-sent-recipients = Incluir destinatários recentes
admin-settings-help-mail-compose-suggest-sent-recipients = Usar endereços de Enviados. Desativar apaga as sugestões recentes e mantém os contactos guardados.
