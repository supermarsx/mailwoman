# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: settings. Source: ../en/settings.ftl

settings-title = Configurações
settings-appearance = Aparência
settings-close = Fechar configurações

settings-theme = Tema
settings-density = Densidade
settings-accent = Cor de destaque
settings-font = Fonte da interface
settings-layout = Layout

# Density options
settings-density-compact = Compacta
settings-density-cozy = Confortável
settings-density-relaxed = Espaçosa

# Interface-font options
settings-font-default = Padrão
settings-font-system = Sistema
settings-font-serif = Serifada
settings-font-mono = Monoespaçada

# Layout options
settings-layout-default = Focus
settings-layout-ribbon = Comando de Ribbon

## Account settings surface (t16 e15) — 2FA, sessions, signatures, identities,
## notification rules, saved searches, device preferences. Shared action labels
## first, then one block per screen.

settings-cancel = Cancelar
settings-edit = Editar
settings-delete = Excluir
settings-save = Salvar
settings-saved = Salvo

# Two-factor authentication (S1)
settings-2fa-title = Autenticação de dois fatores
settings-2fa-intro = Adicione um segundo fator para exigir mais do que uma senha ao entrar.
settings-2fa-policy-required = Sua organização exige um segundo fator nesta conta.
settings-2fa-enabled = Ativada
settings-2fa-recovery-title = Códigos de recuperação
settings-2fa-recovery-once = Guarde-os agora. Eles são exibidos uma única vez e não podem ser recuperados depois. Cada código funciona uma vez.
settings-2fa-recovery-ack = Guardei estes códigos
settings-2fa-totp-title = App autenticador
settings-2fa-totp-enrol = Configurar um app autenticador
settings-2fa-totp-scan = Adicione este segredo ao seu app autenticador e depois digite o código que ele mostrar.
settings-2fa-totp-uri-link = Abrir em um app autenticador
settings-2fa-totp-code-label = Código do autenticador
settings-2fa-totp-confirm = Confirmar
settings-2fa-totp-disable = Remover autenticador
settings-2fa-passkey-title = Chaves de acesso
settings-2fa-passkey-remove = Remover
settings-2fa-passkey-unsupported = Este navegador não oferece suporte a chaves de acesso.
settings-2fa-passkey-label-placeholder = Nome da chave de acesso (opcional)
settings-2fa-passkey-add = Adicionar uma chave de acesso
settings-2fa-recovery-remaining = { $count ->
        [one] { $count } código de recuperação restante
       *[other] { $count } códigos de recuperação restantes
    }
settings-2fa-recovery-regenerate = Gerar novos códigos de recuperação
settings-2fa-recovery-code-label = Código de recuperação
settings-2fa-error-generic = Não funcionou. Tente novamente.
settings-2fa-error-code = Esse código não foi validado.
settings-2fa-error-passkey = Não foi possível registrar a chave de acesso.

# Two-factor challenge at sign-in (S1 web half)
settings-2fa-challenge-title = Autenticação de dois fatores
settings-2fa-challenge-intro = Confirme seu segundo fator para concluir a entrada.
settings-2fa-challenge-failed = Não foi possível validar. Tente novamente.
settings-2fa-challenge-use-passkey = Usar uma chave de acesso
settings-2fa-challenge-method = Escolha um método
settings-2fa-challenge-totp-tab = Código do autenticador
settings-2fa-challenge-recovery-tab = Código de recuperação
settings-2fa-challenge-verify = Verificar

# Active sessions (S11)
settings-sessions-title = Sessões ativas
settings-sessions-intro = Sessões conectadas a esta conta no momento.
settings-sessions-last-seen = Última atividade { $when }
settings-sessions-revoke = Sair
settings-sessions-current = Esta sessão
settings-sessions-revoke-others = { $count ->
        [one] Sair de { $count } outra sessão
       *[other] Sair de { $count } outras sessões
    }
settings-sessions-error = Não foi possível alterar a sessão.

# Signatures (W12)
settings-sig-title = Assinaturas
settings-sig-intro = Texto adicionado ao final das mensagens que você envia. Uma assinatura pode ser a padrão.
settings-sig-default = Padrão
settings-sig-new = Nova assinatura
settings-sig-name-label = Nome
settings-sig-body-label = Assinatura
settings-sig-default-label = Usar como padrão
settings-sig-error-name = Dê um nome à assinatura.
settings-sig-error-generic = Não foi possível salvar a assinatura.

# Identities
settings-ident-title = Identidades
settings-ident-virtual-reply = Usar o endereço de entrega nas respostas
settings-ident-virtual-reply-help = Usa o endereço de entrega original quando nenhuma identidade salva corresponde e o sistema de e-mail confirma que o endereço está disponível.
settings-ident-intro = O nome e o endereço com que você envia. Cada identidade pode usar sua própria assinatura.
settings-ident-new = Nova identidade
settings-ident-name-label = Nome de exibição
settings-ident-email-label = Endereço de e-mail
settings-ident-replyto-label = Endereço de resposta (opcional)
settings-ident-signature-label = Assinatura padrão
settings-ident-signature-none = Nenhuma
settings-ident-error-fields = Digite um nome e um endereço de e-mail válido.
settings-ident-error-generic = Não foi possível salvar a identidade.

# Notification rules + quiet hours (W15)
settings-notif-title = Notificações
settings-notif-intro = Escolha quais mensagens novas geram notificação e quando ficar em silêncio.
settings-notif-enabled-label = Mostrar notificações de novos e-mails
settings-notif-quiet-title = Horário de silêncio
settings-notif-quiet-enabled-label = Silenciar notificações durante um horário definido
settings-notif-quiet-start = De
settings-notif-quiet-end = Até
settings-notif-rules-title = Regras
settings-notif-rule-match-placeholder = Remetente, pasta ou assunto contém…
settings-notif-rule-action-label = Ação
settings-notif-rule-notify = Notificar
settings-notif-rule-mute = Silenciar
settings-notif-rule-add = Adicionar uma regra
settings-notif-error = Não foi possível salvar as configurações de notificação.

# Saved searches → search folders (W13)
settings-search-title = Pesquisas salvas
settings-search-intro = Mostre uma pesquisa salva como pasta na sua lista de pastas.
settings-search-empty = Você ainda não tem pesquisas salvas.
settings-search-as-folder = Mostrar { $name } como pasta
settings-search-as-folder-label = Mostrar como pasta
settings-search-error = Não foi possível alterar a pesquisa salva.

# Keyboard shortcuts (W14)
settings-kbd-title = Atalhos de teclado
settings-kbd-intro = Escolha um conjunto de atalhos. As alterações valem neste dispositivo.
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail
settings-kbd-outlook = Outlook
settings-kbd-vim = Vim
settings-kbd-off = Desativado (sem atalhos)
settings-kbd-action-compose = Escrever
settings-kbd-action-archive = Arquivar
settings-kbd-action-reply = Responder
settings-kbd-action-next = Próxima mensagem
settings-kbd-action-previous = Mensagem anterior
settings-kbd-action-search = Pesquisar

# Offline cache (W16)
settings-offline-title = Cache off-line
settings-offline-intro = Quanto e-mail manter neste dispositivo para uso off-line e como liberar espaço.
settings-offline-budget-label = Limite do cache (MB)
settings-offline-retention-label = Manter por (dias)
settings-offline-strategy-label = Quando o limite for atingido
settings-offline-lru = Remover os menos usados recentemente
settings-offline-oldest = Remover os mais antigos primeiro
settings-offline-manual = Somente quando eu limpar
settings-offline-purge = Limpar o cache off-line agora

# Interface direction (W20)
settings-dir-title = Direção da interface
settings-dir-intro = Seguir o idioma ou forçar uma direção. Da direita para a esquerda espelha o layout.
settings-dir-auto = Automática
settings-dir-ltr = Da esquerda para a direita
settings-dir-rtl = Da direita para a esquerda
settings-dir-preview-title = Pré-visualização
settings-dir-preview-body = Este texto é espelhado quando a direção é da direita para a esquerda.
settings-mail-features = Recursos de e-mail
settings-mail-feature-allowSend = Permitir o envio de mensagens
settings-mail-feature-allowSend-help = Quando desativado, Enviar e seu atalho ficam desabilitados. Os rascunhos ainda podem ser salvos.
settings-mail-feature-allowReply = Permitir responder e responder a todos
settings-mail-feature-allowReply-help = Quando desativado, as ações Responder e Responder a todos e seus atalhos não são oferecidas.
settings-mail-feature-allowForward = Permitir encaminhar
settings-mail-feature-allowForward-help = Quando desativado, as ações Encaminhar e seu atalho não são oferecidas.
settings-mail-feature-allowDownload = Permitir baixar mensagens e anexos
settings-mail-feature-allowDownload-help = Quando desativado, o download de mensagens e anexos não é oferecido.
settings-mail-feature-allowPrint = Permitir imprimir
settings-mail-feature-allowPrint-help = Quando desativado, a ação Imprimir não é oferecida.
settings-mail-feature-showSpam = Mostrar a pasta Spam
settings-mail-feature-showSpam-help = Quando desativado, a pasta Spam e as mensagens marcadas como spam ficam ocultas da lista de pastas e dos resultados de pesquisa. Nada é excluído.
settings-mail-feature-showAuthStatus = Mostrar os resultados de autenticação do remetente
settings-mail-feature-showAuthStatus-help = Mostra no leitor os resultados SPF, DKIM e DMARC de uma mensagem.
settings-mail-feature-closeOnDelete = Fechar uma mensagem ao excluí-la
settings-mail-feature-closeOnDelete-help = Fecha a mensagem, a guia ou a janela abertas quando essa mensagem é excluída ou movida para a Lixeira.

# -- Machine translation (2026-11): added to match en ---------------------
settings-breadcrumb = Caminho das configurações
settings-crumb-loading = Carregando nome
settings-crumb-new = Novo
settings-crumb-edit = Editar
settings-badge-color = Cor do selo de não lidas
settings-badge-color-accent = Igual ao destaque
settings-badge-color-accent-lighter = Destaque mais claro
settings-badge-color-accent-darker = Destaque mais escuro
settings-badge-color-option = Selos { $color }
settings-appearance-theme-card = Tema e alternância
settings-appearance-theme-card-help = Escolha um tema e se ele segue o sistema ou o horário do dia.
settings-appearance-colours-card = Cores
settings-appearance-colours-card-help = O destaque usado em ações e seleção, e a cor dos contadores de não lidas.
settings-appearance-text-card = Texto e layout
settings-appearance-text-card-help = Quão densa é a interface, qual fonte ela usa e como o e-mail é organizado.
settings-sig-create-variant = Criar variante
settings-sig-error-existing = Já existe uma assinatura com este nome. Escolha outro nome.
settings-sig-save-failed = Não foi possível salvar a assinatura. { $reason }
settings-ident-signature-new = Novas mensagens
settings-ident-signature-account = Usar a assinatura da conta
settings-ident-signature-replies = Respostas
settings-ident-signature-inherit = Usar a assinatura de novas mensagens
settings-ident-signature-unavailable = Assinatura indisponível: { $name }
settings-ident-signature-help = Crie variantes de assinatura em Assinaturas e atribua uma aqui. A mesma variante pode ser usada nos dois casos.
settings-ident-save-failed = Não foi possível salvar a identidade. { $reason }
settings-search-save-failed = Não foi possível salvar a pesquisa salva. { $reason }
settings-kbd-preset-title = Predefinição de atalhos
settings-editor-discard-title = Descartar alterações não salvas?
settings-editor-discard-detail = Suas alterações não foram salvas. Continue editando ou descarte este rascunho para sair do editor.
settings-editor-keep = Continuar editando
settings-editor-discard = Descartar alterações
settings-editor-missing = Este item não existe mais. Volte à lista e escolha outro item.
settings-editor-back = Voltar à lista
settings-sig-edit-title = Editar assinatura
settings-ident-edit-title = Editar identidade
settings-sections = Seções das configurações
settings-category-account = Conta
settings-category-mail = E-mail
settings-category-interface = Interface
settings-category-integrations = Integrações
settings-category-about = Sobre
settings-nav-preferences = Teclado e exibição
settings-nav-rules = Regras de e-mail
settings-nav-access = Acesso à API
settings-nav-metadata = Informações do servidor
settings-folders-title = Pastas e barra lateral
settings-folders-help = Fixe pastas acima das demais, escolha um ícone e arraste ou use os botões de mover para organizar as pastas dentro de cada grupo. Essas escolhas são sincronizadas com esta conta e não movem mensagens nem renomeiam pastas.
settings-folders-pin = Fixar { $name }
settings-folders-icon = Ícone de { $name }
settings-folders-automatic = Função automática da pasta
settings-folders-drag = Arraste { $name } para reordenar
settings-folders-up = Mover { $name } para cima
settings-folders-down = Mover { $name } para baixo
settings-folders-sync-idle = Entre para sincronizar as preferências de pastas.
settings-folders-sync-loading = Carregando as preferências da conta…
settings-folders-sync-saving = Salvando as preferências da conta…
settings-folders-sync-synced = Preferências sincronizadas com esta conta.
settings-folders-sync-error = Não foi possível sincronizar as preferências. Suas alterações permanecem nesta sessão e serão tentadas novamente quando a conexão voltar.
settings-folder-icon-folder = Pasta
settings-folder-icon-star = Estrela
settings-folder-icon-flag = Bandeira
settings-folder-icon-tag = Marcador
settings-folder-icon-clock = Relógio
settings-folder-icon-calendar = Calendário
settings-folder-icon-file = Documento
settings-folder-icon-image = Imagem
settings-folder-icon-lock = Cadeado
settings-folder-icon-users = Pessoas
settings-folder-icon-archive = Arquivo
settings-folder-icon-mail = Envelope
settings-folder-icon-attachment = Anexo
settings-folder-icon-check = Marca de verificação
settings-folder-icon-alert = Alerta
settings-search-new = Nova pasta de pesquisa
settings-search-editor = Pasta de pesquisa
settings-search-editor-help = As mensagens devem corresponder a todas as condições. Deixe uma condição vazia para ignorá-la. As pastas de pesquisa mostram as mensagens correspondentes sem movê-las nem copiá-las.
settings-search-name = Nome da pasta
settings-search-name-required = Informe um nome para esta pasta de pesquisa.
settings-search-invalid = Esta pesquisa salva tem um filtro inválido. Não é possível editá-la com segurança.
settings-search-saved = Pasta de pesquisa “{ $name }” salva.
settings-search-field-text = Pesquisar em todo o texto da mensagem
settings-search-field-from = Remetente contém
settings-search-field-to = Destinatário contém
settings-search-field-subject = Assunto contém
settings-search-field-body = Corpo da mensagem contém
settings-search-field-filename = Nome do arquivo anexo contém
settings-search-field-inMailbox = Limitar ao identificador da caixa de correio (opcional)
settings-search-field-after = Recebida depois de (data e hora UTC)
settings-search-field-before = Recebida antes de (data e hora UTC)
settings-search-attachment = Anexos
settings-search-any = Qualquer mensagem
settings-search-with-attachments = Com anexos
settings-search-without-attachments = Sem anexos
settings-search-unread = Somente mensagens não lidas
settings-search-flagged = Somente mensagens sinalizadas
settings-sessions-search = Pesquisar conta, dispositivo ou IP
settings-sessions-account = Conta
settings-sessions-device = Dispositivo e cliente
settings-sessions-location = IP e último país conhecido
settings-sessions-location-unavailable = País indisponível
settings-sessions-activity = Atividade
settings-sessions-actions = Ações
settings-sessions-revoke-device = Desconectar { $device }
settings-font-inter = Inter
settings-font-manrope = Manrope
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = Roboto
settings-font-open-sans = Open Sans
settings-font-jost = Jost
settings-compose-title = Redação e respostas
settings-quote-style = Estilo do cabeçalho de resposta e encaminhamento
settings-quote-classic = Resposta citada clássica
settings-quote-outlook = Cabeçalho no estilo Outlook
settings-quote-gmail = Cabeçalho no estilo Gmail
settings-quote-apple-mail = Cabeçalho no estilo Apple Mail
settings-quote-thunderbird = Cabeçalho no estilo Thunderbird
settings-quote-help = Escolha como apresentar a mensagem original nas novas respostas e nos encaminhamentos. Os rascunhos existentes mantêm o texto.
settings-external-warning = Avisos de destinatários externos
settings-external-off = Desativado
settings-external-warn = Mostrar um aviso
settings-external-confirm = Exigir confirmação antes de enviar
settings-external-help = Compara Para, Cc e Cco com o domínio da identidade selecionada e com a lista de domínios confiáveis. Isso protege os envios feitos deste editor; não é uma regra de entrega do servidor.
settings-trusted-domains = Domínios de destinatários confiáveis
settings-trusted-domains-help = Informe até 100 domínios exatos, um por linha. Os subdomínios devem ser listados separadamente. O domínio da própria identidade de envio é sempre confiável. URLs, endereços de e-mail e curingas não são aceitos.
settings-trusted-domains-invalid = Informe até 100 nomes de domínio válidos, sem URLs, endereços de e-mail ou curingas.
settings-trusted-domains-save = Salvar domínios confiáveis
settings-shortcuts-enabled = Ativar os atalhos do aplicativo
settings-shortcuts-action = Ação
settings-shortcuts-binding = Atalho
settings-shortcuts-edit = Editar atalho
settings-shortcuts-edit-action = Editar o atalho de { $action }
settings-shortcuts-help = Use inherit para a predefinição selecionada, disabled para nenhum atalho ou uma combinação como Ctrl+Shift+K. Ctrl equivale a Cmd no macOS. Atalhos em conflito ficam inativos. Campos de digitação e caixas de diálogo mantêm as teclas habituais; combinações reservadas pelo navegador podem não estar disponíveis.
settings-shortcuts-invalid = Informe inherit, disabled ou uma tecla única válida, com os modificadores opcionais Ctrl, Alt e Shift.
settings-shortcuts-conflict = Duas ações usam o mesmo atalho. Altere um deles; atalhos em conflito não serão executados.
settings-shortcuts-discard = Descartar a alteração de atalho não salva?
settings-shortcuts-save = Salvar atalho
settings-shortcuts-back = Voltar aos atalhos
settings-shortcuts-off = A predefinição Desativado desativa todos os atalhos, inclusive os personalizados. Escolha outra predefinição em Preferências para usar estes atalhos.
settings-kbd-action-replyAll = Responder a todos
settings-kbd-action-forward = Encaminhar
settings-kbd-action-refresh = Atualizar mensagens
settings-kbd-action-settings = Abrir configurações
settings-kbd-action-trash = Mover para a lixeira
settings-kbd-action-markRead = Marcar como lida

# -- Machine translation (2026-11): added to match en ---------------------
settings-kbd-action-markUnread = Marcar como não lida
settings-kbd-action-spam = Marcar como spam
settings-kbd-action-zoomIn = Aumentar o zoom da mensagem
settings-kbd-action-zoomOut = Diminuir o zoom da mensagem
settings-kbd-action-zoomReset = Redefinir o zoom da mensagem
settings-kbd-action-renameFolder = Renomear pasta
settings-kbd-action-openInTab = Abrir a mensagem em sua própria aba
settings-notif-device-title = Permissão neste dispositivo
settings-notif-device-help = Suas preferências de notificação acompanham sua conta. A permissão do navegador pertence a este dispositivo; o Mailwoman só pede quando você escolhe permitir.
settings-notif-ask-permission = Oferecer permissão de notificação em novos dispositivos
settings-notif-ask-permission-help = Mostra uma solicitação de permissão quando este dispositivo ainda não permitiu nem bloqueou notificações. Ativado por padrão; esta preferência é salva imediatamente.
settings-notif-permission-default = A permissão do navegador ainda não foi solicitada.
settings-notif-permission-granted = As notificações do navegador estão permitidas neste dispositivo.
settings-notif-permission-denied = As notificações estão bloqueadas. Altere a permissão deste site nas configurações do navegador para permiti-las.
settings-notif-permission-unsupported = Este navegador não oferece suporte a notificações do sistema aqui.
settings-notif-permission-request = Permitir notificações neste dispositivo
settings-notif-permission-error = O navegador não conseguiu solicitar a permissão de notificação.
settings-notif-timezone = Fuso horário do horário de silêncio (IANA)
settings-notif-timezone-device = Usar o fuso horário deste dispositivo
settings-permissions-background-title = Notificações em segundo plano neste navegador
settings-permissions-background-help = Ative as notificações de novas mensagens e registre este navegador. Pode ser solicitada permissão para notificações.
settings-permissions-push-unsupported = O Web Push em segundo plano não está disponível neste navegador.
settings-permissions-push-registered = Este navegador está registrado para notificações em segundo plano desta conta.
settings-permissions-push-unregistered = Este navegador não tem assinatura push.
settings-permissions-push-register = Registrar notificações em segundo plano
settings-permissions-push-remove = Remover desta conta
settings-permissions-push-policy = Seu administrador não permite notificações push em segundo plano.
settings-permissions-storage-title = Armazenamento do navegador
settings-permissions-storage-help = O armazenamento persistente protege os dados locais deste site contra remoção automática quando o navegador o concede. Ele é local ao dispositivo e não altera a retenção no servidor. Você pode limpar os dados do site nas configurações do navegador; alterações offline não enviadas podem ser perdidas.
settings-permissions-storage-unsupported = As solicitações de armazenamento persistente não estão disponíveis neste navegador.
settings-permissions-storage-persistent = O navegador concedeu armazenamento persistente a este site.
settings-permissions-storage-evictable = O navegador pode remover automaticamente os dados locais deste site.
settings-permissions-storage-usage = Armazenamento atual do site: { $mib } MiB.
settings-permissions-storage-request = Solicitar armazenamento persistente
settings-permissions-storage-policy = Seu administrador não permite solicitações de armazenamento persistente.
settings-permissions-error = Não foi possível concluir a ação do navegador. Verifique as configurações salvas da conta e as permissões do navegador para este site.
settings-notif-background-rules = As regras de conteúdo são avaliadas enquanto o Mailwoman está aberto. As notificações de sistema em segundo plano ficam suprimidas enquanto houver regras de conteúdo configuradas, pois um despertar opaco em segundo plano não contém detalhes da mensagem.
settings-nav-regional = Configurações regionais
settings-time-title = Fusos horários
settings-time-help = Escolha como os horários das mensagens aparecem e, opcionalmente, um fuso de comparação para agendamentos. Os locais nunca são inferidos a partir de endereços de e-mail.
settings-time-displayZone = Fuso horário de exibição
settings-time-displayZone-help = Use local para este dispositivo ou um nome IANA, como Europe/Lisbon.
settings-time-comparisonZone = Fuso horário de comparação
settings-time-comparisonZone-help = Informe um nome IANA, como America/New_York, ou deixe vazio para ocultar as comparações.
settings-time-helpers = Mostrar auxílios de fuso horário
settings-time-save = Salvar fuso horário
settings-time-invalid = Informe um fuso horário IANA válido. Use local apenas para o fuso de exibição ou deixe o fuso de comparação vazio.
settings-time-discard = Descartar as alterações de fuso horário não salvas?
settings-folders-name = Pasta
settings-folders-actions = Ações
settings-folders-edit = Editar a aparência de { $name }
settings-folders-icon-help = Escolha um entre cinquenta ícones temáticos ou mantenha a seleção automática com base na finalidade da pasta. Isso acompanha sua conta e não renomeia a caixa de correio.
settings-folders-save = Salvar aparência da pasta
settings-folders-back = Voltar às pastas
settings-folders-discard = Descartar as alterações de aparência da pasta não salvas?
settings-folder-labels = Marcadores da pasta
settings-folder-labels-help = Organize esta pasta com até 32 marcadores da conta. Isso não marca nem move as mensagens dentro dela. Gerencie nomes e cores dos marcadores em Marcadores.
settings-folders-leave-pending = Estas alterações ainda estão na fila de sincronização. Sair deste editor?
settings-folders-retry = Tentar salvar novamente
settings-folder-role-title = Pastas especiais
settings-folder-role-help = Escolha a pasta real usada para cada função de e-mail. Automático usa a descoberta do servidor. Usar o padrão do administrador remove a sua substituição. Destinos em conflito ou ausentes desativam essa função em vez de escolher outra pasta.
settings-folder-role-auto = Descoberta automática
settings-folder-role-inherit = Usar o padrão do administrador
settings-folder-role-path = Caminho configurado: { $path }
settings-folder-role-missing = A pasta configurada não está disponível
settings-folder-role-conflict = Este destino está ausente ou entra em conflito com outra função. Essa função fica indisponível até que o mapeamento seja corrigido.
settings-folder-role-refresh-error = Salvo, mas não foi possível atualizar a lista de pastas. Atualize as pastas antes de usar o novo mapeamento.
settings-folder-role-unsupported = Estas substituições exigem pastas de e-mail nativas. As contas JMAP externas mantêm as funções de pasta do próprio servidor.
settings-folder-role-inbox = Caixa de entrada
settings-folder-role-drafts = Rascunhos
settings-folder-role-sent = E-mails enviados
settings-folder-role-trash = Lixeira
settings-folder-role-junk = Lixo eletrônico e spam
settings-folder-role-archive = Arquivo
settings-sessions-select = Selecionar
settings-sessions-select-device = Selecionar a sessão de { $device }
settings-sessions-select-visible = Selecionar todas as outras sessões visíveis
settings-sessions-current-protected = Esta sessão permanece conectada e não pode ser selecionada aqui. Use Sair para encerrá-la.
settings-sessions-selected-title = Desconectar as sessões selecionadas ({ $count })
settings-sessions-selected-confirm = Encerra apenas as outras sessões selecionadas. Esta sessão permanece conectada. As solicitações com falha ou ignoradas serão informadas, sem novas tentativas automáticas.
settings-sessions-selected-action = Desconectar as sessões selecionadas
settings-sessions-cancel = Cancelar
settings-sessions-selected-result = Desconectadas: { $revoked }. Já encerradas: { $unchanged }. Não foi possível confirmar: { $failed }. Não tentadas: { $skipped }.
settings-sessions-refresh-failed = Não foi possível atualizar a lista de sessões. Recarregue-a antes de selecionar mais sessões.
settings-sig-format = Formato da assinatura
settings-sig-format-plain = Texto simples
settings-sig-format-html = Texto formatado (HTML)
settings-sig-html-help = O HTML é limitado a 2 MiB e é higienizado antes de salvar e enviar. Imagens remotas e conteúdo ativo são removidos.
settings-sig-html-source = Editar o código-fonte HTML
settings-sig-editor-loading = Carregando o editor de assinatura…
settings-sig-rich-body = Assinatura formatada
settings-sig-plain-alternative = Alternativa em texto simples
settings-sig-plain-help = As mensagens em texto simples usam este texto. As edições no texto formatado o atualizam até que você o personalize; as edições no código-fonte HTML preservam a sua alternativa.
settings-sig-account-changed = A conta conectada foi alterada. Reabra esta assinatura na conta correta.
settings-sig-image-type = { $name } não é uma imagem PNG, JPEG, GIF ou WebP.
settings-sig-image-size = { $name } não cabe: o HTML de uma assinatura, incluindo as imagens, é limitado a 2 MiB.
settings-sig-too-large = Esta assinatura tem mais de 2 MiB de HTML. Remova uma imagem ou parte da formatação.
settings-sig-images-help = As imagens ficam armazenadas na assinatura e são enviadas como imagens embutidas em cada mensagem.
settings-folder-icon-inbox = Caixa de entrada
settings-folder-icon-sent = Enviados
settings-folder-icon-edit = Editar
settings-folder-icon-delete = Excluir
settings-folder-icon-spam = Spam
settings-folder-icon-search = Pesquisar
settings-folder-icon-pin = Alfinete
settings-folder-icon-link = Link
settings-folder-icon-shield = Escudo
settings-folder-icon-unlock = Cadeado aberto
settings-folder-icon-fileAudio = Áudio
settings-folder-icon-fileVideo = Vídeo
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = Código
settings-folder-icon-print = Imprimir
settings-folder-icon-download = Download
settings-folder-icon-preferences = Preferências
settings-folder-icon-dashboard = Painel
settings-folder-icon-analytics = Análises
settings-folder-icon-nextcloud = Arquivos na nuvem
settings-folder-icon-domains = Domínios
settings-folder-icon-twofactor = Autenticação
settings-folder-icon-assistant = Assistente
settings-folder-icon-integrations = Integrações
settings-folder-icon-logs = Logs
settings-folder-icon-home = Início
settings-folder-icon-briefcase = Maleta
settings-folder-icon-heart = Coração
settings-folder-icon-shopping = Compras
settings-folder-icon-education = Educação
settings-folder-icon-travel = Viagens
settings-folder-icon-coffee = Café
settings-folder-icon-gift = Presente
settings-folder-icon-bank = Banco
settings-folder-icon-book = Livro
settings-nav-keyboard-display = Teclado e exibição
settings-2fa-passkey-policy-disabled = Seu administrador desativou o login e o cadastro com passkey para esta conta. As credenciais existentes continuam listadas para que você possa gerenciá-las ou removê-las.
settings-mail-interactions = Seleção e movimentação de mensagens
settings-mail-modifier-selection = Selecionar mensagens com teclas modificadoras
settings-mail-modifier-selection-help = Ctrl ou Command alterna mensagens separadas. Shift seleciona um intervalo, e Shift com as setas o amplia. O botão de seleção visível continua disponível quando esta opção está desativada.
settings-mail-drag-folder = Arrastar mensagens para pastas
settings-mail-drag-folder-help = Arraste uma mensagem selecionada para mover a seleção, ou uma mensagem não selecionada para mover apenas ela. Só são aceitas pastas desta conta. Quem usa toque ou teclado pode usar a barra de ferramentas de seleção.
settings-search-sections = Pesquisar nas configurações
settings-search-results = Resultados da pesquisa
settings-search-no-results = Nenhuma configuração correspondente.
settings-search-result-count = { $count ->
    [one] { $count } resultado
   *[other] { $count } resultados
    }
settings-search-back = Voltar às configurações
settings-time-local = Fuso horário local do dispositivo
settings-time-none = Sem fuso horário de comparação
settings-folder-counts = Contagens das pastas
settings-folder-counts-none = Ocultar contagens
settings-folder-counts-unread = Mensagens não lidas
settings-folder-counts-total = Total de mensagens
settings-folder-counts-both = Mensagens não lidas e total
settings-folder-counts-unreadIfAny = Mensagens não lidas, somente quando houver
settings-folder-count-scope = Pastas com contagem
settings-folder-count-scope-all = Todas as pastas
settings-folder-count-scope-main = Somente as pastas principais
settings-folder-count-scope-help = As pastas principais são Caixa de entrada, Rascunhos, Enviados, Arquivo, Lixo eletrônico, Lixeira, Caixa de saída e outras pastas de uso especial. As pastas personalizadas e suas subpastas não mostram contagem.
settings-account-unread-badge = Mostrar a contagem de não lidas ao lado do nome da caixa de correio
settings-folder-counts-compact = Selos menores fora da Caixa de entrada
settings-focused-inbox = Caixa de entrada com foco
settings-focused-inbox-help = Divide a Caixa de entrada nas abas Foco e Outras acima da lista. As mensagens de newsletters e remetentes automáticos vão para Outras. As demais pastas e os resultados de pesquisa mostram todas as mensagens.
settings-focused-senders-title = Gerenciar remetentes de Foco
settings-focused-senders-help = Remetentes que você escolheu mover sempre para Foco ou Outras. Remova um para que a classificação automática volte a decidir.
settings-focused-senders-empty = Nenhum remetente ainda. Use Sempre mover para Foco ou Sempre mover para Outras em uma mensagem.

# -- Machine translation (2026-11): added to match en ---------------------
settings-focused-senders-to-focused = Sempre em Foco
settings-focused-senders-to-other = Sempre em Outras
settings-focused-senders-remove = Remover
settings-focused-senders-remove-label = Remover { $sender }
settings-focused-senders-remove-failed = Não foi possível remover o remetente. Tente novamente.
settings-folder-counts-reset = Herdar as contagens das pastas
settings-folder-counts-reset-size = Herdar o tamanho do selo
settings-mail-resume-tabs = Retomar minhas abas abertas
settings-mail-resume-tabs-help = Restaura as referências de abas da conta ao reabrir o Mailwoman. Os corpos das mensagens e as URLs dos anexos não são salvos no registro do espaço de trabalho.
settings-row-actions-mode = Ações rápidas da lista de mensagens
settings-row-actions-mode-open = Sempre abertas
settings-row-actions-mode-hover = Mostrar ao passar o mouse
settings-row-actions-mode-click = Mostrar ao clicar
settings-row-actions-mode-off = Desativado
settings-row-actions-mode-help = Como as ações rápidas de cada linha de mensagem aparecem. Ao passar o mouse, mostra três controles e um botão Mais; ao clicar, mostra um botão que os abre; em telas de toque, passar o mouse funciona como clicar. Desativado as remove das linhas (o menu de contexto e a barra de ferramentas continuam com todas as ações).
settings-mail-feature-showGoToTop = Mostrar um botão Ir para o topo na lista de mensagens
settings-mail-feature-showGoToTop-help = Adiciona um botão que rola a lista de mensagens de volta à primeira mensagem. Desativado por padrão.
settings-mail-feature-showCreateFolderButton = Mostrar um botão Criar pasta ao lado de Escrever
settings-mail-feature-showCreateFolderButton-help = Adiciona na barra lateral um botão só com ícone que cria uma pasta. Desativado por padrão.
settings-mail-feature-showRibbonCompose = Mostrar Escrever na faixa de opções
settings-mail-feature-showRibbonCompose-help = Adiciona o botão Escrever à guia Início da faixa de opções.
settings-draft-save = Rascunhos da conta
settings-draft-save-help = Salva na pasta Rascunhos da sua conta para acessar em outro dispositivo. O salvamento é silencioso; apenas falhas mostram uma notificação. Contas sem suporte e conteúdo descriptografado protegido nunca são enviados em silêncio.
settings-draft-save-mode = Salvar automaticamente
settings-draft-save-empty = Salvar rascunhos vazios
settings-draft-save-empty-help = Salve automaticamente rascunhos vazios ou que contenham apenas uma assinatura.
settings-draft-realtime = Após uma pausa na digitação
settings-draft-periodic = Em intervalos regulares
settings-draft-manual = Somente quando eu escolher Salvar
settings-draft-debounce = Pausa na digitação (milissegundos)
settings-draft-interval = Intervalo de salvamento (segundos)
settings-permissions-push-other-registration = Esta assinatura do navegador pertence a outro grupo de contas. Redefina a permissão de notificações nas configurações do site no navegador e registre novamente.
settings-show-from = Mostrar De ao escrever
settings-show-from-help = Começar com o campo De visível. Você também pode mostrá-lo para uma mensagem pela faixa de opções. Somente endereços de envio autorizados são aceitos.
settings-sessions-table = Tabela de sessões ativas
settings-folders-table = Lista de pastas
settings-kbd-reference = Ver atalhos da predefinição
settings-kbd-reference-help = Apenas referência da predefinição. Atalhos personalizados e a política do administrador podem alterar os atalhos ativos.
settings-sessions-client-details = Detalhes do cliente
settings-2fa-passkey-rules = Sua organização aceita apenas passkeys que:
settings-2fa-passkey-rule-platform = são armazenadas neste dispositivo (Windows Hello, Touch ID, bloqueio de tela do Android)
settings-2fa-passkey-rule-cross-platform = estão em uma chave de segurança ou em um celular
settings-2fa-passkey-rule-user-verification = verificam seu PIN, impressão digital ou rosto
settings-2fa-passkey-rule-resident-key = são armazenadas no autenticador (detectáveis)
settings-2fa-passkey-gap-allowed = Adicionada antes da política atual e não a atende. Ainda funciona; adicione uma nova passkey e remova esta.
settings-2fa-passkey-gap-refused = Não atende à política atual e não é mais aceita para login. Adicione uma nova passkey e remova esta.
settings-2fa-passkey-browser-refused-policy = Seu navegador não encontrou nenhum autenticador que atenda à política de passkeys da sua organização, ou a solicitação foi cancelada.
settings-2fa-policy-user-verification = Sua organização exige uma passkey que verifique seu PIN, impressão digital ou rosto. Este autenticador não verificou você.
settings-2fa-policy-platform = Sua organização aceita apenas passkeys armazenadas neste dispositivo (como Windows Hello, Touch ID ou bloqueio de tela do Android). Chaves de segurança e celulares não são aceitos.
settings-2fa-policy-cross-platform = Sua organização aceita apenas chaves de segurança ou passkeys de celular. Passkeys armazenadas neste dispositivo não são aceitas.
settings-2fa-policy-attachment-unknown = Seu navegador não informou que tipo de autenticador é este, por isso ele não pode ser verificado em relação à política de passkeys da sua organização. Tente outro navegador.
settings-2fa-policy-resident-key = Sua organização exige uma passkey armazenada no autenticador. Este autenticador não armazenou uma.
settings-2fa-policy-legacy = Esta passkey foi adicionada antes da política atual de passkeys da sua organização e não a atende mais. Entre com outro fator ou com um código de recuperação e depois adicione uma nova passkey.
settings-2fa-policy-last-factor-blocked = Sua organização não permite remover o seu último segundo fator. Adicione antes outro método de login.
settings-2fa-policy-last-factor-required = Sua organização exige autenticação em dois fatores. Adicione outro método de login antes de remover este.
settings-2fa-last-factor-hint = Adicione antes outro método de login.
settings-2fa-last-factor-tooltip = Adicione antes outro método de login. Sua organização exige pelo menos uma passkey ou um aplicativo autenticador na sua conta.
settings-2fa-challenge-passkey-not-used = A passkey não foi usada: a solicitação foi cancelada ou expirou, ou este autenticador não consegue fazer o que sua organização exige (como verificar PIN, impressão digital ou rosto). Tente novamente ou use outro método.
settings-folders-hidden-help = As pastas ocultas e suas subpastas ficam fora da barra lateral. Elas não são excluídas nem têm o acesso restrito. Mostre uma subpasta aqui para mostrar também as pastas pai ocultas. A Caixa de entrada sempre permanece disponível.
settings-folders-collapse-user = Recolher as pastas do usuário na barra lateral
settings-folders-collapse-user-help = As pastas que você criou ficam recolhidas sob o título “Pastas do usuário” até você abri-lo.
settings-folders-show = Mostrar { $name } na barra lateral
settings-folders-hide = Ocultar { $name } da barra lateral
settings-folders-show-short = Mostrar
settings-folders-hide-short = Ocultar
settings-folders-search = Pesquisar pastas
settings-folders-select = Selecionar pasta: { $name }
settings-folders-selected = Pastas selecionadas: { $count }
settings-folders-select-visible = Selecionar visíveis
settings-folders-select-all = Selecionar todas as pastas
settings-folders-clear = Limpar seleção
settings-folders-pin-selected = Fixar selecionadas
settings-folders-unpin-selected = Desafixar selecionadas
settings-folders-show-selected = Mostrar selecionadas
settings-folders-hide-selected = Ocultar selecionadas
settings-folders-visible = Visíveis
settings-folders-hidden = Ocultas
settings-folders-pinned = Fixadas
settings-folders-location = Local
settings-folders-counts = { $unread } não lidas / { $total } no total
settings-folders-more = Mais ações para { $name }
settings-folders-empty = Nenhuma pasta corresponde à pesquisa.
settings-folders-root = Nível superior
settings-folders-order-help = Arraste as pastas para reordená-las na barra lateral. As pastas fixadas permanecem juntas.
cache-title = Cache de e-mail e pré-carregamento
cache-help = Mantém pastas e mensagens visitadas recentemente na memória desta aba. O conteúdo em cache é atualizado em segundo plano. Fechar a aba ou sair o limpa. O pré-carregamento nunca marca e-mails como lidos nem carrega imagens remotas.
cache-enabled = Ativar o cache da sessão
cache-mailboxes = Armazenar em cache as listas de mensagens das pastas
cache-messages = Armazenar em cache as mensagens abertas
cache-freshSeconds = Intervalo de atualidade (segundos)
cache-maxAgeSeconds = Idade máxima do cache (segundos)
cache-maxEntries = Máximo de entradas em cache
cache-maxBytes = Limite de memória (bytes)
cache-prefetchEnabled = Ativar o pré-carregamento especulativo
cache-hoverEnabled = Pré-carregar ao apontar para uma pasta
cache-focusEnabled = Pré-carregar quando uma pasta recebe o foco do teclado
cache-dwellMs = Atraso do ponteiro e do foco (milissegundos)
cache-idleEnabled = Pré-carregar pastas em ociosidade
cache-idleDelayMs = Atraso de ociosidade (milissegundos)
cache-maxConcurrency = Máximo de pré-carregamentos simultâneos
cache-maxQueued = Máximo de pré-carregamentos na fila
cache-preloadMessages = Permitir corpos de mensagens especulativos
cache-excludedFolders = Pastas excluídas do pré-carregamento
cache-exclusions-help = Uma regra por linha: role:trash, role:junk, role:inbox, role:drafts, role:sent, role:archive, ou id: seguido do ID exato de uma pasta.
cache-refreshOnOpen = Atualizar o conteúdo em cache ao abrir
cache-clear = Limpar o e-mail em cache agora
settings-compose-window = Abrir novas mensagens em
settings-compose-office-shortcuts = Usar atalhos de formatação do Office
settings-compose-office-shortcuts-help = Use atalhos como Ctrl+B, Ctrl+I e Ctrl+U em texto formatado.
settings-compose-formatting-context-menu = Mostrar formatação no menu de contexto
settings-compose-formatting-context-menu-help = Abra as ações de edição e formatação a partir do menu de contexto do editor.
settings-compose-auto-pairs = Completar pares de pontuação
settings-compose-auto-pairs-help = Feche automaticamente aspas, parênteses, colchetes e chaves ao digitar.
settings-compose-continue-lists = Continuar listas ao pressionar Enter
settings-compose-continue-lists-help = Crie o próximo item da lista ao pressionar Enter.
settings-compose-focus-on-typing = Focar na mensagem ao digitar
settings-compose-focus-on-typing-help = Oculte os cabeçalhos e os controles da área de trabalho enquanto digita. Role para cima para exibi-los.
settings-compose-window-tab = Uma aba do espaço de trabalho
settings-compose-window-new = Uma nova janela
settings-compose-window-help = Se o navegador bloquear uma nova janela, o editor abre em uma aba do espaço de trabalho.
settings-compose-read-receipt = Sempre solicitar confirmação de leitura
settings-compose-delivery-receipt = Sempre solicitar confirmação de entrega
settings-compose-reply-copy = Salvar uma cópia das respostas na pasta original
settings-compose-receipts-help = As confirmações são solicitações. O destinatário ou o servidor de e-mail dele pode recusá-las ou ignorá-las.
settings-compose-forward = Formato padrão de encaminhamento
settings-compose-forward-inline = Texto da mensagem no corpo
settings-compose-forward-attachment = Mensagem original como anexo .eml
settings-compose-saving = Salvando a preferência de redação…
settings-compose-saved = Preferência de redação salva
settings-ident-organization = Organização
settings-ident-auto-bcc = Cco automático
settings-ident-auto-bcc-help = Adiciona até 20 endereços em Cco ao enviar a partir desta identidade. Separe os endereços com vírgulas.
settings-ident-pgp-key = Chave OpenPGP
settings-ident-pgp-none = Usar a chave padrão
settings-ident-pgp-unavailable = A chave salva não está disponível — escolha outra chave
settings-ident-pgp-help = Escolha uma das suas chaves de assinatura OpenPGP existentes. O material da chave privada permanece no seu cofre de chaves.
settings-ident-error-optional = Verifique os endereços de Responder para e de Cco automático, a organização e a chave selecionada.
settings-compose-open-tracking = Registrar aberturas de mensagens por padrão
settings-compose-open-tracking-help = Adiciona uma imagem de rastreamento às mensagens formatadas elegíveis. As aberturas dependem de o destinatário carregar imagens e não provam que a mensagem foi lida. Seu administrador pode desativar o rastreamento ou bloquear este padrão.
settings-compose-open-tracking-inherit = Usar o padrão de rastreamento herdado
settings-reply-images = Imagens em respostas e encaminhamentos
settings-reply-images-ask = Perguntar a cada vez
settings-reply-images-allow = Sempre incluir
settings-reply-images-trusted = Incluir para domínios de remetentes confiáveis, perguntar nos demais
settings-reply-images-deny = Nunca incluir
settings-reply-images-help = Escolha se uma resposta ou um encaminhamento leva as imagens da mensagem original. As imagens incluídas são copiadas para o rascunho como anexos.
settings-reply-image-domains = Domínios de remetentes de imagens confiáveis
settings-reply-image-domains-help = Informe até 200 domínios de remetentes exatos, um por linha. Usado quando a opção acima é domínios confiáveis.
settings-reply-image-domains-save = Salvar domínios de imagens confiáveis
settings-ident-group-basics = Básico
settings-ident-group-replies = Tratamento de respostas
settings-ident-group-signature = Assinatura
settings-ident-group-sending = Opções de envio
settings-ident-name-required = Informe um nome de exibição.
settings-ident-email-invalid = Informe um endereço de e-mail válido, como nome@exemplo.org.
settings-ident-email-duplicate = Você já tem uma identidade com este endereço.
settings-ident-replyto-invalid = Informe um endereço de e-mail válido ou deixe vazio.
settings-ident-replyto-help = As respostas às mensagens enviadas a partir desta identidade vão para este endereço, em vez do endereço do remetente.
settings-ident-bcc-invalid = Verifique a lista de Cco: use endereços válidos separados por vírgulas, no máximo 20.
settings-ident-delete-title = Excluir a identidade { $email }?
settings-ident-delete-body = Você não poderá mais enviar a partir desta identidade. Rascunhos e mensagens enviadas não são afetados.
settings-ident-empty = Você ainda não tem identidades. Adicione uma para escolher nome, endereço e assinatura ao escrever.
settings-sig-delete-title = Excluir a assinatura { $name }?
settings-sig-delete-body = As identidades que a usam passam a usar a assinatura da conta. As mensagens já enviadas não são afetadas.
settings-sig-deleted = Assinatura excluída.
settings-reply-from = Responder de
settings-reply-from-match = O endereço para o qual a mensagem foi enviada
settings-reply-from-default = Sempre minha identidade padrão
settings-reply-from-ask = Perguntar quando várias identidades corresponderem
settings-reply-from-keep = Manter a identidade já selecionada
settings-reply-from-help = Ao responder ou encaminhar, escolha qual identidade é usada. Se nenhuma identidade corresponder ao endereço para o qual a mensagem foi enviada, sua identidade padrão é usada. Endereços com sinal de mais, como nome+tag@exemplo.org, correspondem a nome@exemplo.org.
settings-ident-default-badge = Padrão
settings-ident-make-default = Tornar padrão
settings-ident-default-set = { $email } agora é sua identidade padrão.
settings-ident-create-variant = Criar variante

# -- Machine translation (2026-11): added to match en ---------------------
settings-ident-variant-count = { $count } { $count ->
        [one] variante
       *[other] variantes
}
settings-ident-inherits = Usa { $base } para: { $fields }
settings-ident-field-replyTo = responder para
settings-ident-field-autoBcc = Cco automático
settings-ident-field-organization = organização
settings-ident-field-pgpKeyId = chave OpenPGP
settings-ident-field-signatureName = assinatura
settings-ident-delete-default-body = Esta é a sua identidade padrão. Sua identidade restante mais antiga passa a ser a padrão. Você não poderá mais enviar a partir desta identidade. Rascunhos e mensagens enviadas não são afetados.
settings-ident-variants-choice-title = Excluir { $email }?
settings-ident-variants-choice-body = Esta identidade tem { $count } { $count ->
        [one] variante
       *[other] variantes
}. Exclua-{ $count ->
        [one] a
       *[other] as
} também ou mantenha-{ $count ->
        [one] a
       *[other] as
} como identidades separadas. Uma variante mantida copia as configurações que herdou desta identidade.
settings-ident-delete-with-variants = Excluir a identidade e as variantes
settings-ident-delete-keep-variants = Excluir a identidade e manter as variantes
settings-ident-new-variant = Nova variante
settings-ident-edit-variant-title = Editar variante
settings-ident-variant-intro = Uma variante de { $base }. Deixe um campo vazio para usar o valor dessa identidade.
settings-ident-label-label = Rótulo da variante
settings-ident-label-required = Informe um rótulo para esta variante, como Newsletters.
settings-ident-inherit-hint = Vazio: usa { $value } da identidade base.
settings-ident-inherit-none = nada
settings-check-policy-allow = Enviar sem perguntar
settings-check-policy-warn = Perguntar a cada vez
settings-check-policy-warn-remember = Perguntar e permitir que eu pare de perguntar
settings-check-policy-deny = Bloquear o envio
settings-check-invalid = Endereços de destinatário inválidos
settings-check-attachment = Anexo mencionado, mas ausente
settings-check-subject = Assunto vazio
settings-check-help = O que fazer quando a verificação encontra um problema. Perguntar sempre oferece Enviar mesmo assim; somente Bloquear o envio impede o envio de uma mensagem.
settings-external-warn-remember = Perguntar e permitir que eu pare de perguntar
settings-external-deny = Bloquear o envio
settings-auto-chip = Concluir um destinatário quando eu digitar espaço, vírgula ou ponto e vírgula
settings-auto-chip-help = Um endereço válido se torna um destinatário concluído e o separador é adicionado para você.
settings-recipient-separator = Separador de destinatários
settings-recipient-separator-comma = Vírgula
settings-recipient-separator-semicolon = Ponto e vírgula
settings-header-collapse = Cabeçalho da mensagem (Para, Cc, Assunto)
settings-header-collapse-expanded = Sempre mostrar
settings-header-collapse-collapsed = Recolher em uma linha de resumo
settings-header-collapse-auto = Recolher enquanto escrevo o corpo
settings-header-collapse-help = Recolhido, o cabeçalho mostra uma linha como Para: Ana +2 e se abre quando você clica nele ou quando um campo precisa de atenção.
settings-retention-title = Retenção
settings-folder-icon-camera = Câmera
settings-folder-icon-music = Música
settings-folder-icon-film = Filme
settings-folder-icon-lightbulb = Ideia
settings-folder-icon-rocket = Foguete
settings-folder-icon-trophy = Troféu
settings-folder-icon-leaf = Folha
settings-folder-icon-globe = Globo
settings-folder-icon-cloud = Nuvem
settings-folder-icon-bookmark = Favorito
settings-folder-icon-wallet = Carteira
settings-folder-icon-medical = Médico
settings-folder-icon-bell = Sino
settings-folder-icon-key = Chave
settings-folder-icon-receipt = Recibo
settings-folder-icon-cart = Carrinho de compras
settings-folder-icon-package = Pacote
settings-folder-icon-wrench = Ferramentas
settings-folder-icon-chart = Gráfico
settings-folder-icon-team = Equipe
settings-folder-icon-store = Loja
settings-folder-icon-office = Escritório

# -- Machine translation (2026-11): added to match en ---------------------
settings-folder-icon-laptop = Notebook
settings-folder-icon-crown = Coroa
settings-folder-icon-family = Família
settings-folder-icon-group-general = Geral
settings-folder-icon-group-mail = E-mail
settings-folder-icon-group-work = Trabalho e empresas
settings-folder-icon-group-finance = Finanças e bancos
settings-folder-icon-group-travel = Viagens e casa
settings-folder-icon-group-personal = Pessoal e diversão
settings-folder-icon-group-tech = Tecnologia e ferramentas
settings-folder-icon-search-label = Pesquisar ícones
settings-folder-icon-no-match = Nenhum ícone corresponde

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
settings-badge-auth = Autenticação (DMARC)

settings-badge-auth-help = O resultado DMARC; ele abre todos os detalhes de segurança.

settings-badge-density = Tamanho do selo

settings-badge-density-comfortable = Confortável

settings-badge-density-compact = Compacto

settings-badge-density-help = Altura e espaçamento compactos ou confortáveis para cada crachá.

settings-badge-folder = Pasta

settings-badge-folder-help = Onde a mensagem é armazenada. Somente quando notável mostra isso para Lixo e Lixo.

settings-badge-labels = Etiquetas de crachá

settings-badge-labels-help = Ícone com texto, ou apenas o ícone (o texto completo fica na dica e para leitores de tela).

settings-badge-labels-icon = Somente ícone

settings-badge-labels-text = Ícone e texto

settings-badge-list = Lista de discussão

settings-badge-list-help = A lista de discussão de onde veio a mensagem; ele abre os detalhes e ações da assinatura. Somente quando notável mostra quando o e-mail continua chegando após você cancelar a inscrição.

settings-badge-mode-always = Sempre

settings-badge-mode-never = Nunca

settings-badge-mode-notable = Somente quando notável

settings-badge-sanitized = Higienizado HTML

settings-badge-sanitized-help = O que o desinfetante HTML fez com a mensagem. Somente quando notável mostra quando algo foi bloqueado.

settings-badge-spam = Pontuação de spam

settings-badge-spam-help = A pontuação que o servidor receptor escreveu nos cabeçalhos das mensagens.

settings-folders-hide-empty = Ocultar pastas vazias na barra lateral

settings-folders-hide-empty-help = As pastas reaparecem quando contêm mensagens. A caixa de entrada, as pastas de pesquisa, as pastas com contagens desconhecidas e os pais das pastas visíveis permanecem exibidos. Substitua pastas individuais em Propriedades, Exibição; cada pasta permanece nesta lista.

settings-folders-list-card = Lista e ordem de pastas

settings-header-auto-collapse = Dobre o cabeçalho depois de escrever (segundos)

settings-header-auto-collapse-help = Quando o corpo estiver em foco por tantos segundos e o cabeçalho tiver um destinatário e um assunto, ele será dobrado na linha de resumo. 0 desativa isso.

settings-message-badges = Emblemas de mensagens

settings-message-badges-help = Escolha quais emblemas aparecem no cabeçalho de uma mensagem aberta. As marcas de prioridade são definidas em Pastas e barra lateral. Você também pode clicar com o botão direito em um emblema para ocultá-lo.

settings-reply-from-headers = Cabeçalhos que escolhem a identidade

settings-reply-from-headers-help = Um nome de cabeçalho por linha, tentado nesta ordem: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc. Um cabeçalho deixado de fora não é lido.

settings-reply-from-headers-invalid = Use apenas estes nomes, um por linha: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc.

settings-reply-from-headers-save = Salvar ordem de cabeçalho

settings-sessions-linked-created = Link criado

settings-sessions-linked-details = Detalhes do link

settings-sessions-linked-kind = Tipo de link

settings-sessions-linked-kind-linked = Caixa de correio vinculada

settings-sessions-linked-last-used = Usado pela última vez

settings-sessions-linked-line = Acesso à caixa de correio vinculada · de { $origin }

settings-sessions-linked-line-hidden = Acesso à caixa de correio vinculada

settings-sessions-linked-origin = Vem de

settings-sessions-linked-removed = Desconhecido (conta removida)

settings-sessions-linked-revoke = Revogar acesso ao link

settings-sessions-linked-revoke-label = Revogar acesso ao link para { $mailbox }

settings-sessions-linked-target = Caixa de correio aberta

settings-sessions-origin-full = Endereço completo

settings-sessions-origin-help = Controla como esta tabela nomeia a conta de onde vem uma sessão de caixa de correio vinculada. Só você vê isso, em suas próprias sessões.

settings-sessions-origin-hidden = Oculto

settings-sessions-origin-masked-local-part = Endereço com a primeira parte mascarada

settings-sessions-origin-setting = Mostrar de onde vem o acesso à caixa de correio vinculada

settings-shortcuts-search = Atalhos de pesquisa

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
cache-help-durable = Mantenha as pastas e mensagens visitadas recentemente prontas para serem abertas. Por padrão, as cópias permanecem na memória desta guia. Ative o armazenamento indefinido para manter cópias criptografadas durante as recargas. O pré-carregamento nunca marca mensagens lidas ou carrega imagens remotas.

cache-keepIndefinitely = Manter mensagens em cache indefinidamente

cache-keepIndefinitely-help = Desativado por padrão. Mantenha cópias criptografadas neste navegador durante recarregamentos sem expiração. As mensagens online ainda são atualizadas. Os limites de entrada e bytes ainda se aplicam. Desativar isso ou limpar os e-mails em cache remove as cópias salvas. A limpeza dos dados do navegador também pode removê-los. Os anexos não são baixados para uso offline.

settings-notif-view-enabled = Ativar a visualização Notificações
settings-notif-view-sidebar = Mostrar Notificações na barra lateral
settings-notif-view-help = Controla a central de notificações. Os avisos de segurança, de e-mail e do navegador mantêm suas próprias configurações.

settings-badge-importance = Importância
settings-badge-importance-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-follow-up = Acompanhamento
settings-badge-follow-up-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-snooze = Adiar
settings-badge-snooze-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-receipts = Confirmações de leitura
settings-badge-receipts-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-delivery = Status de entrega
settings-badge-delivery-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-dates = Datas da mensagem
settings-badge-dates-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-sensitivity = Sensibilidade
settings-badge-sensitivity-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-reply-by = Prazo de resposta
settings-badge-reply-by-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-expires = Validade
settings-badge-expires-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-supersedes = Mensagens substituídas
settings-badge-supersedes-help = Escolha sempre, apenas quando relevante ou nunca. Destaca valores incomuns, lembretes ativos, confirmações, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.

settings-shortcuts-activation-toast = Mostrar avisos de atalhos de teclado
settings-shortcuts-activation-toast-help = Mostra brevemente a ação e as teclas do atalho usado. Confirma a ativação, não a conclusão. Digitação, cliques em menus e teclas mantidas pressionadas não geram avisos. Desativado por padrão.
settings-shortcut-activated = Atalho: { $action } ({ $keys })

settings-permissions-push-worker-error = Não foi possível iniciar o serviço em segundo plano. Recarregue o aplicativo e tente novamente.
settings-permissions-push-server-error = O servidor não conseguiu registrar as notificações em segundo plano. Verifique as configurações da conta e tente novamente.
settings-permissions-push-browser-error = O navegador não conseguiu criar a assinatura push. Verifique as permissões do site, a compatibilidade e o acesso à rede.
settings-permissions-push-unlinked = Este navegador tem uma assinatura push ainda não vinculada a esta conta.

cache-prefetchEnabled-help = Preparar as próximas pastas antes de abri-las. Ativado por padrão; requer o cache da sessão.
cache-hoverEnabled-help = Prepara uma pasta quando o ponteiro permanece sobre ela, após o atraso abaixo. Requer pré-carregamento.
cache-focusEnabled-help = Prepara uma pasta quando recebe foco pelo teclado, após o atraso abaixo. Requer pré-carregamento.
cache-dwellMs-help = Tempo que o ponteiro ou foco deve permanecer numa pasta antes de iniciar o pré-carregamento.
cache-idleEnabled-help = Prepara pastas próximas quando você não interage com o aplicativo. Requer pré-carregamento.
cache-idleDelayMs-help = Tempo de espera após a última interação antes do pré-carregamento por inatividade.
cache-maxConcurrency-help = Máximo de solicitações simultâneas em segundo plano. Valores menores reduzem o tráfego e a carga do servidor.
cache-maxQueued-help = Máximo de tarefas de pré-carregamento em espera. As excedentes são descartadas; as já iniciadas continuam.
cache-preloadMessages-help = Busca também o conteúdo das mensagens antecipadamente. Ativado por padrão; usa mais dados e cache. As exclusões e limites continuam a valer.

settings-badge-auth-sent = Autenticação nas mensagens enviadas
settings-badge-spam-sent = Pontuações de spam nas mensagens enviadas
settings-badge-sent-help = As mensagens enviadas normalmente não têm resultados de autenticação ou spam do destinatário. Escolha sua visibilidade em Enviados.

settings-offline-enabled = Acesso offline
settings-offline-enabled-help = Guarde neste dispositivo cópias criptografadas de mensagens, calendários, tarefas, notas e contatos em cache. Apenas o conteúdo salvo está disponível offline; as alterações aguardam uma conexão verificada.

settings-offline-usage = Em cache: { $size } em { $count } itens · Protegido: { $protected }
settings-offline-storage-error = Não foi possível acessar o armazenamento criptografado. Verifique as permissões de armazenamento do navegador.

settings-sync-headers-window = Período de cabeçalhos offline
settings-sync-headers-window-help = Sincroniza cabeçalhos recentes dentro do limite de armazenamento criptografado. O correio antigo continua disponível online.
settings-sync-bodies = Conteúdo das mensagens
settings-sync-bodies-help = Busca o conteúdo ao abrir ou antecipadamente para leitura offline.
settings-sync-attachments = Anexos
settings-sync-attachments-help = Salva arquivos abertos ou pré-carrega imagens incorporadas ou anexos permitidos de até 10 MiB cada. Nunca aceita avisos automaticamente.
settings-sync-option-30 = 30 dias
settings-sync-option-90 = 90 dias
settings-sync-option-365 = 365 dias
settings-sync-option-all = Todo o correio disponível
settings-sync-option-on-demand = Ao abrir
settings-sync-option-prefetch = Pré-carregar para uso offline
settings-sync-option-inline = Imagens incorporadas
settings-sync-option-all-attachments = Todos os anexos permitidos

settings-row-actions-custom-title = Layout das ações rápidas
settings-row-actions-custom-help = Escolha as ações rápidas, organize a ordem ou coloque-as em Mais. As ações ocultas continuam disponíveis no menu de contexto da mensagem.
settings-row-action-up = Mover { $name } para cima
settings-row-action-down = Mover { $name } para baixo

settings-permissions-push-account-help = Escolha a caixa de correio a configurar. A permissão do navegador é compartilhada, mas o registro e a remoção se aplicam apenas à conta selecionada.

cache-preloadHeaders = Pré-carregar cabeçalhos das mensagens
cache-preloadHeaders-help = Obter destinatários, endereços de entrega, datas e cabeçalhos de resposta com as listas.

settings-folder-icon-stethoscope = Estetoscópio
settings-folder-icon-pill = Medicamentos
settings-folder-icon-hospital = Hospital
settings-folder-icon-heartbeat = Batimentos cardíacos
settings-folder-icon-firstAid = Primeiros socorros
settings-folder-icon-tooth = Saúde bucal
settings-folder-icon-clipboard = Prancheta
settings-folder-icon-presentation = Apresentações
settings-folder-icon-hardHat = Construção
settings-folder-icon-handshake = Parcerias
settings-folder-icon-gamepad = Videogames
settings-folder-icon-bicycle = Ciclismo
settings-folder-icon-dumbbell = Exercício físico
settings-folder-icon-guitar = Guitarra
settings-folder-icon-scissors = Artesanato e costura
settings-folder-icon-ball = Esportes
settings-folder-icon-microscope = Pesquisa
settings-folder-icon-flask = Laboratório
settings-folder-icon-atom = Física
settings-folder-icon-ruler = Design e medidas
settings-folder-icon-creditCard = Cartões bancários
settings-folder-icon-coins = Economias e pagamentos
settings-folder-icon-piggyBank = Economias
settings-folder-icon-calculator = Contabilidade
settings-folder-icon-basket = Supermercado
settings-folder-icon-barcode = Pedidos e estoque
settings-folder-icon-truck = Entregas
settings-folder-icon-coupon = Ofertas e cupons
settings-folder-icon-scales = Assuntos jurídicos
settings-folder-icon-stamp = Documentos oficiais
settings-folder-icon-certificate = Certificados
settings-folder-icon-ballot = Serviços públicos e votação
settings-folder-icon-passport = Passaportes e vistos
settings-folder-icon-paw = Animais de estimação
settings-folder-icon-cat = Gatos
settings-folder-icon-dog = Cachorros
settings-folder-icon-flower = Jardinagem
settings-folder-icon-tree = Natureza
settings-folder-icon-tent = Acampamento
settings-folder-icon-planet = Espaço
settings-folder-icon-dice = Jogos de tabuleiro
settings-folder-icon-puzzle = Quebra-cabeças
settings-folder-icon-car = Direção
settings-folder-icon-boat = Navegação à vela
settings-folder-icon-terminal = Terminal
settings-folder-icon-database = Banco de dados
settings-folder-icon-code = Programação
settings-folder-icon-chip = Eletrônica
settings-folder-icon-network = Redes
settings-folder-icon-usb = Armazenamento e USB
settings-folder-icon-bug = Erros e testes
settings-folder-icon-phone = Telefone
settings-folder-icon-smartphone = Serviços móveis
settings-folder-icon-antenna = Telecomunicações
settings-folder-icon-satellite = Serviços por satélite
settings-folder-icon-router = Internet e banda larga
settings-folder-icon-headset = Suporte ao cliente
settings-folder-icon-kanban = Projetos e planejamento
settings-folder-icon-target = Objetivos
settings-folder-icon-milestone = Marcos
settings-folder-icon-shapes = Formas
settings-folder-icon-personAdd = Novo contato
settings-folder-icon-teamAdd = Nova equipe
settings-folder-icon-idCard = Identificação
settings-folder-icon-policy = Políticas
settings-folder-icon-audit = Auditoria
settings-folder-icon-compliance = Conformidade
settings-folder-icon-privacy = Privacidade
settings-folder-icon-roles = Funções
settings-folder-icon-admins = Administradores
settings-folder-icon-palette = Arte e pintura
settings-folder-icon-person = Pessoas
settings-folder-icon-heartHome = Casa e família
settings-folder-icon-keyboard = Teclado
settings-folder-icon-serverMetadata = Servidores
settings-folder-icon-diagnostics = Diagnóstico
settings-folder-icon-bolt = Energia
settings-folder-icon-smile = Diversão
settings-folder-icon-apple = Apple
settings-folder-icon-linux = Linux
settings-folder-icon-windows = Windows
settings-folder-icon-android = Android
settings-folder-icon-docker = Docker
settings-folder-icon-github = GitHub
settings-folder-icon-group-projects = Projetos e objetivos
settings-folder-icon-group-partners = Parceiros e contatos
settings-folder-icon-group-administration = Governo e administração
settings-folder-icon-group-shopping = Compras e entregas
settings-folder-icon-group-health = Saúde e medicina
settings-folder-icon-group-education = Educação e pesquisa
settings-folder-icon-group-hobbies = Hobbies e esportes
settings-folder-icon-group-family = Família e animais
settings-folder-icon-group-platforms = Plataformas
settings-folder-icon-group-telecom = Telecomunicações e suporte

settings-signature-position = Posição da assinatura
settings-signature-position-help = Por padrão, coloca a assinatura após seu texto e antes das mensagens citadas. Em novas mensagens, fica no final.
settings-signature-position-own = Após meu texto, antes das mensagens citadas
settings-signature-position-end = Final da mensagem completa

# Sign-in mail summary
settings-alert-loginSummary-title = E-mails desde a última consulta
settings-alert-notifications-login-summary-enabled = Resumo de e-mails ao entrar
settings-alert-help-notifications-login-summary-enabled = Mostra novas mensagens desde a última consulta concluída. A primeira consulta cria uma referência sem aviso.
settings-alert-notifications-login-summary-inbox = Incluir Caixa de entrada
settings-alert-help-notifications-login-summary-inbox = Conta mensagens recebidas na Caixa de entrada desde a consulta anterior.
settings-alert-notifications-login-summary-spam = Incluir Spam
settings-alert-help-notifications-login-summary-spam = Inclui uma contagem de Spam, independente dos alertas de spam em tempo real.
settings-alert-notifications-login-summary-unread-only = Contar apenas mensagens não lidas
settings-alert-help-notifications-login-summary-unread-only = Exclui mensagens já marcadas como lidas.
settings-alert-notifications-login-summary-linked-accounts = Incluir caixas vinculadas
settings-alert-help-notifications-login-summary-linked-accounts = Consulta também caixas vinculadas, respeitando as preferências e políticas de cada uma.
settings-alert-notifications-login-summary-quiet-hours = Respeitar horário silencioso
settings-alert-help-notifications-login-summary-quiet-hours = Oculta o resumo durante o horário silencioso. A consulta ainda é registrada.
settings-alert-notifications-login-summary-show-empty = Mostrar resumo vazio
settings-alert-help-notifications-login-summary-show-empty = Mostra o resumo mesmo sem novas mensagens.
settings-alert-notifications-login-summary-duration-seconds = Duração do resumo (segundos)
settings-alert-help-notifications-login-summary-duration-seconds = Segundos de exibição; passar o mouse ou focar pausa o fechamento.
settings-alert-notifications-login-summary-minimum-away-minutes = Ausência mínima (minutos)
settings-alert-help-notifications-login-summary-minimum-away-minutes = Omite o resumo após recarregamentos breves. Zero permite cada retorno.
settings-alert-notifications-login-summary-lookback-days = Período máximo (dias)
settings-alert-help-notifications-login-summary-lookback-days = Número máximo de dias a contar após uma ausência prolongada.

settings-folders-user-section-collapsible = Permitir recolher Pastas do usuário
settings-folders-user-section-collapsible-help = Quando desativado, a secção mantém-se expandida e o botão fica oculto.
settings-storage-pressure-request = O armazenamento está quase cheio. Peça proteção contra eliminação e reveja a cache. Isto não garante mais espaço.
settings-storage-pressure-cleanup = O armazenamento está quase cheio. Reveja e limpe a cache de correio; os controlos preservam alterações por enviar.
settings-storage-review = Rever armazenamento

settings-sig-image-filenames = Imagem de Filenâmio

settings-sig-image-filename = Filaname para imagem { $number }

smart-archive-title = Arquivos inteligentes

smart-archive-help = Mensagens de arquivo onde o e-mail relacionado já é armazenado. Desativado por padrão. Arquivo comum permanece disponível no menu de contexto. Smart moves suporte Undo; não são criadas regras programadas.

smart-archive-enabled = Faça o Smart Archive

smart-archive-enabled-help = Mostrar Smart Archive em menus de contexto e ações rápidas. seu submenu contém apenas estratégias que correspondem.

smart-archive-replaceArchive = Substituição da principal ação de arquivo

smart-archive-replaceArchive-help = Use o Smart Archive para a ação de abreviatura do arquivo, barra de ferramentas e volume. Desligar por padrão. Menus de contexto ainda oferecem arquivo comum. Ativar isso não tem efeito até que o Smart Archive seja ativado.

smart-archive-strategy = Preferindo a estratégia de matching

smart-archive-strategy-help = Escolha como o Smart Archive rápida ação encontra mensagens relacionadas. menu de contexto também oferece cada estratégia individualmente.

smart-archive-option-strategy-sender = Folha do último e-mail deste remetente

smart-archive-option-strategy-domain = Folha do último e-mail deste domínio de envio

smart-archive-option-strategy-conversation = Folha do último e-mail nesta conversa

smart-archive-option-strategy-sender-frequency = Folha mais frequentemente utilizada para este remetente

smart-archive-multipleFolders = Quando vários arquivos se ajuntam

smart-archive-multipleFolders-help = Pergunte qual pasta usar ou escolha automaticamente a pasta mais recente ou mais frequentemente utilizada.

smart-archive-option-multipleFolders-ask = Peça para escolher

smart-archive-option-multipleFolders-latest = Use o mais recente folheto

smart-archive-option-multipleFolders-most-used = Use a pasta mais frequentemente utilizada

smart-archive-confirmation = Confirmando Popups

smart-archive-confirmation-help = Previsões de destino de controle. Escolhas de folha necessárias sempre perguntam, mesmo quando as confirmações estão apagadas.

smart-archive-option-confirmation-always = Sempre prevê destinos

smart-archive-option-confirmation-when-needed = Previsão de Fallbacks e vários grupos de destino

smart-archive-option-confirmation-never = Não há confirmação adicional

smart-archive-fallback = Quando não se encontram mensagens registradas relacionadas

smart-archive-fallback-help = Use a pasta de arquivo comum, escolha outra pasta elegível ou deslize a mensagem. As mensagens escapadas permanecem onde estão.

smart-archive-option-fallback-archive = Use o arquivo de folha

smart-archive-option-fallback-choose = Peça para escolher um folheto

smart-archive-option-fallback-cancel = Desligue a mensagem

smart-archive-historyLimit = Mensagens de História Máxima por Folha

smart-archive-historyLimit-help = Inspecção para 10–100,000 registros de história recentes em cada pasta elegível, independentemente. Default em: 1,000 por folha. Somente metadados são capturados; escaneamentos incompletos são claramente identificados.

smart-archive-includeSubdomains = Incluindo subdomínio de envio

smart-archive-includeSubdomains-help = Para o domínio de correspondência, example.com também pode corresponder aos envio em team.example.comDesligado por padrão; domínios não relacionados nunca correspondem.

smart-archive-excludedFolders = Fáreas excluídas das sugestões

smart-archive-excludedFolders-help = Adicione exclusões como id:folder-id ou role:name, um por linha. Todos os folhetos padrão, incluindo o Arquivo, são sempre excluídos de sugestões de correspondência e folhetos, juntamente com as folhetas atuais da mensagem, folhetas de busca e folhetas não escritas. Arquivo ordinário está disponível apenas como o fallback separadamente configurado; role:archive também exclui esse fallback.

settings-folder-colour = Folha de cor

settings-folders-colour = Coloração de folha padrão

settings-folders-colour-help = Colores de folha icônicas e nomes. editar uma folha para dar-lhe a sua própria cor.

settings-alert-notifications-incoming-toast = Novo e-mail de toast

settings-alert-help-notifications-incoming-toast = Mostre um alerta no aplicativo quando o e-mail correspondente chega.

settings-alert-notifications-incoming-native = Notificação de novo e-mail

settings-alert-help-notifications-incoming-native = Use notificações do navegador ou do sistema operacional. permissão do navegador é necessária.

settings-alert-notifications-incoming-tab = Piscar a aba do navegador

settings-alert-help-notifications-incoming-tab = O título da aba muda até que você a selecione ou o alerta expire. Com a redução de movimento, o indicador fica estático.

settings-alert-notifications-incoming-highlight = Avaliação de mensagens chegadas

settings-alert-help-notifications-incoming-highlight = Breve enfatizar as linhas recém-receptadas sem mudar a seleção.

settings-alert-notifications-incoming-foreground = Notificações nativas enquanto focadas

settings-alert-help-notifications-incoming-foreground = Também exibe alertas nativas enquanto esta janela é usada.

settings-alert-notifications-incoming-include-junk = Permitir alertas de spam

settings-alert-help-notifications-incoming-include-junk = O spam é mutado a menos que este seja ativado. as regras de extensão e de mudança de folhas ainda se aplicam.

settings-alert-notifications-incoming-duration-seconds = Duração de atenção de newmail

settings-alert-help-notifications-incoming-duration-seconds = segundos antes da tab atenção e a linha de destaque parar (2-120).

settings-alert-notifications-incoming-scope = Novo espaço de email

settings-alert-help-notifications-incoming-scope = Escolha apenas a caixa de entrada, todas as folhas recebidas, ou folhas selecionadas. desenhos, Enviar e Desligar nunca desencadear novas alertas de e-mail.

settings-alert-notifications-events-queued = Mensagem que foi ou programada

settings-alert-help-notifications-events-queued = Escolha alertas depois que uma mensagem é bem sucedida ou programada. Você ainda pode cancelar o correio de alertas da caixa de entrada quando os alertas estão escondidos.

settings-alert-notifications-events-sent = Mensagem aceita pelo servidor de correio

settings-alert-help-notifications-events-sent = Escolha alertas após a apresentação bem sucedida. isto não prova a entrega do destinatário.

settings-alert-notifications-events-failed = Envio falhado ou incerto

settings-alert-help-notifications-events-failed = Escolha alertas para enviar falhas e resultados incertos; o Outbox mantém o status.

settings-alert-notifications-events-security = Novos avisos de segurança

settings-alert-help-notifications-events-security = Escolha alertas para novos registros de centros de segurança. registros permanecem disponíveis quando os alertas são mutados.

settings-alert-notifications-events-update = Nova versão de aplicação

settings-alert-help-notifications-events-update = Escolha alertas quando uma nova versão do aplicativo for disponibilizada.

settings-alert-notifications-toasts-enabled = Mostrar notificações temporárias

settings-alert-help-notifications-toasts-enabled = Exibe notificações temporárias no aplicativo. Os indicadores de progresso e as opções para desfazer continuam disponíveis.

settings-alert-notifications-toasts-success = Confirmações

settings-alert-help-notifications-toasts-success = Exibe confirmações de sucesso.

settings-alert-notifications-toasts-info = Informações

settings-alert-help-notifications-toasts-info = Exibe notificações informativas.

settings-alert-notifications-toasts-warning = Avisos

settings-alert-help-notifications-toasts-warning = Exibe avisos temporários.

settings-alert-notifications-toasts-error = Erros

settings-alert-help-notifications-toasts-error = Exibe notificações de erro temporárias. Os erros continuam visíveis nas telas correspondentes.

settings-alert-notifications-toasts-duration-seconds = Duração da notificação

settings-alert-help-notifications-toasts-duration-seconds = Duração padrão das notificações comuns, em segundos. As ações com limite de tempo mantêm seus próprios prazos.

settings-alert-notifications-toasts-limit = Limite de notificações visíveis

settings-alert-help-notifications-toasts-limit = Número máximo de notificações comuns visíveis ao mesmo tempo (1–8).

settings-alert-notifications-toasts-swipe = SUBE para desistir

settings-alert-help-notifications-toasts-swipe = Permite dispensar notificações deslizando o dedo ou a caneta na horizontal.

settings-alert-offline-request-persistence = Oferece armazenamento persistente do navegador

settings-alert-help-offline-request-persistence = Quando o e-mail offline criptografado é ativado, oferece uma solicitação de persistência do navegador para proteger o cache da evacuação automática.

settings-alert-notifications-incoming-folders = Folhas de alerta selecionadas

settings-alert-help-notifications-incoming-folders = IDs de folha incluídos quando o alcance seletivo de folha é usado.

settings-alert-notifications-incoming-muted-folders = Folhas Mutadas

settings-alert-help-notifications-incoming-muted-folders = Nunca avise para mensagens nessas pastas, incluindo quando uma regra de notificação se encaixa.

settings-alert-channels-title = Canais de e-mail

settings-alert-events-title = Outros eventos de notificação

settings-alert-toasts-title = Aparência e comportamento do toast

settings-alert-folder-help = As folhas mutadas tomam prioridade. A conformidade com as regras mutas suprimem todos os novos canais de e-mail. Enviar, Drafts e Trash são sempre excluídos.

settings-alert-scope-received = Todos os folhetos recebidos

settings-alert-scope-inbox = Inbox apenas

settings-alert-scope-selected = Folhas selecionadas

settings-alert-mode-none = Não há alerta

settings-alert-mode-toast = In-app de toast

settings-alert-mode-native = Notificação nativa

settings-alert-mode-both = Avaliação e notificação nativa

settings-alert-folders-title = Folhas de Notificações

settings-storage-offer = Proteja o cache de correio offline deste dispositivo contra a evacuação automática do navegador?

settings-storage-request = Solicitar armazenamento persistente

settings-storage-granted = armazenamento persistente concedido para este site.

settings-storage-refused = O navegador não concedeu persistência. e-mail oculto pode ser desligado; você pode retrair em configurações.

settings-storage-quota = Armazém do navegador: { $used } Usados de { $quota } disponível neste site.

settings-storage-quota-help = O navegador controla a quota e pode conceder persistência sem mostrar um diálogo. persistência não reserva espaço extra no disco. orçamentos de cache aplicam-se a este dispositivo; caixas de correio ligadas compartilham o armazenamento do site.

settings-storage-budget-warning = O orçamento de cache configurado excede a quota estimada do navegador. o navegador pode recusar dados cache adicionais.

settings-alert-new-update = Uma nova versão de aplicativo está disponível.

settings-alert-new-security = Um novo aviso de segurança precisa da sua atenção.

settings-alert-tab-mail = Novo mail

settings-alert-tab-events = Eventos e toastes

settings-alert-tab-browser = Browser e armazenamento

settings-alert-tab-quiet = Horário de silêncio e regras

settings-alert-manage-rules = Regras de Notificação de Gestão

settings-alert-back = Voltar às notificações

settings-alert-rule-intro = Texto de correspondência em um nome de envio, tópico ou pasta. As regras de correspondência de mute são priorizadas. As regras são salvas apenas após a validação.

settings-alert-rule-empty = Adicione uma regra para alterar o e-mail correspondente ou permita explicitamente dentro de suas pasta selecionadas.

settings-alert-rule-editor = Regra de notificação

settings-alert-rule-name = Nome de regra (opcional)

settings-alert-rule-invalid = Entre texto correspondente (até 256 caracteres) e um nome de até 128 caracteres.

settings-alert-rule-deleted = Regra de notificação é cancelada.

settings-alert-background-scope = Alerta de folha-escopada ou mutada-folha são avaliadas enquanto Mailwoman está aberto. Alerta de sistema de fundo livre de conteúdo são suprimidas para esses espinhos, de modo que eles não podem desviar suas preferências.

settings-alert-notifications-incoming-only-matching-rules = Apenas notifica as regras de correspondência

settings-alert-help-notifications-incoming-only-matching-rules = Notificação apenas por e-mail que corresponda a uma regra notificação. A conformidade com as regras mute, horas silenciosas e folhas mute ainda tomam prioridade.

smart-archive-option-strategy-ai-context = AI com contexto de mensagem (require permissão de assistente; sempre revisado)

smart-archive-historyDays = História de idade em dias

smart-archive-historyDays-help = Busque apenas este muitos dias de história em cada pasta elegível. Zero busca todas as datas. Máximo: 36,500 dias.

smart-archive-history-per-folder = Mensagens de História Máxima por Folha

smart-archive-history-per-folder-help = Inspeccionar até 10-100.000 registros de história recentes de forma independente em cada pasta elegível. defeito: 1.000 por pasta. apenas metadados são capturados; escaneamento captado ou inacessível de pasta requer revisão.

cache-persistLists = Mantenha as listas de mensagens neste navegador

cache-persistLists-help = Ativado por padrão.Mantenha metadados de folha e lista de pesquisa criptografados entre visitas, dentro dos limites do tamanho do cache.Os organismos de mensagens usam suas configurações de armazenamento separadas.Desativando isso, você pode salvar listas salvas para a conta atual.

cache-listRetentionSeconds = Retenção de mensagens (secundos)

cache-listRetentionSeconds-help = Manter listas salvas por 30 dias por padrão. Escolha de uma hora até três anos. As listas se refrescaram quando abertas; os snapshots expirados são descartados.

cache-deltaUpdates = Refrigerar listas usando mudanças

cache-deltaUpdates-help = Reutilizar o status de mudança de query e mensagem salvo e fetch mudou os cabeçalhos. Estados de mudança não suportados ou expirados desencadeam uma renovação completa.

smart-archive-rules = Regras de arquivo salvo

smart-archive-rules-help = As regras são verificadas em ordem. Todos os critérios devem corresponder, ignorando o caso da carta. As regras só se aplicam à caixa de correio especificada e fonte de armazenamento. Os critérios do corpo utilizam o corpo completo, nunca a sua previsão, e podem exigir revisão.

smart-archive-rules-invalid = Insira uma caixa de correio, fonte de armazenamento e pelo menos um critério válido de correspondência. As regras de escape não podem ter um destino. Na maioria 100 Regras únicas são permitidas.

smart-archive-rule-enabled = Ativada

smart-archive-rule-edit = Editar regra

smart-archive-rule-up = Move regra em cima

smart-archive-rule-down = Move regra para baixo

smart-archive-rule-remove = Remover a regra

smart-archive-rule-add = Adicionar regra

smart-archive-rule-accountId = ID de conta do Mailbox

smart-archive-rule-storageAuthority = Autoridade de fonte de armazenamento

smart-archive-rule-sender = Endereço de Envio Exato

smart-archive-rule-senderDomain = Dómen de Envio Exato

smart-archive-rule-subjectContains = O assunto contém

smart-archive-rule-bodyContains = O corpo de mensagem completa contém

smart-archive-rule-folderId = ID de folha de destino (apenas arquivos)

smart-archive-rule-action = Ação

smart-archive-rule-archive = Arquivo para folder

smart-archive-rule-skip = Escape arquivo

smart-archive-rule-save-help = Novas regras são colocadas primeiro. Editar mantém a prioridade atual. Critérios vazos são ignorados. Matching usa texto literal, sem expressões regulares. Correios de correio e fonte de armazenamento permanecem explícitos quando editado.

smart-archive-rule-save = Salve a regra primeiro

smart-archive-rule-cancel = Cancelar a edição

settings-mailing-lists-title = Listas de correio lembradas

settings-mailing-lists-help = Lista de mensagens encontradas em mensagens que você abriu. Revise os comandos salvos fornecidos pelo remetente antes de tomar ação; este não é um diretório de assinatura ao vivo.

settings-mailing-lists-private = Salvo em privado no armazenamento criptografado deste navegador quando disponível; não sincronizado para outros dispositivos.

settings-mailing-lists-session = Lembre-se para esta sessão. armazenamento de navegador privado não está disponível atualmente.

settings-mailing-lists-search = Busca de listas lembradas

settings-mailing-lists-empty = Não se lembrar lista de jogos.

settings-mailing-lists-manage = Gerenciar

settings-mailing-lists-forget = Esquecer

settings-mailing-lists-requested = Desabonamento solicitado; o status de entrega não é verificado

settings-mailing-lists-still-receiving = Postado após a solicitação de desabonamento

settings-mailing-lists-observed = Veja no seu e-mail; o status da assinatura é inédito

settings-mailing-lists-kept = Cabeça enviado

settings-mailing-lists-subscribe = Subscribe (link fornecido pelo enviador)

cache-help-browser-storage = Mantenha as folhas visitadas e as pesquisas prontas para abrir.Listas de mensagens são criptografadas e mantidas neste navegador por 30 dias por padrão, dentro dos limites de entrada e byte.Os corpos abertos permanecem na memória de sessão, a menos que o armazenamento indefinido seja ativado.O precarregamento nunca marca mensagens leitura ou carrega imagens remotas.

cache-retention-indefinite-help = Desligue por padrão. Mantenha os corpos de mensagem abertos em armazenamento de navegador criptografado sem um limite de idade. As listas salvas também ignorar seu timer de retenção enquanto seu interruptor de armazenamento separado é ativado. Desligue isso remove os corpos salvos e restaura o limite de retenção da lista. Clear cached mail remove ambos.

smart-archive-rule-save-existing = Salvar regra

settings-compose-writing-background = Fundo de escrita
settings-compose-writing-background-help = Escolha o fundo exibido ao escrever um rascunho.
settings-compose-writing-background-theme = Seguir o tema
settings-compose-writing-background-light = Claro
settings-compose-writing-background-dark = Escuro

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
settings-compose-letter-layout = Usar layout de carta por padrão

settings-compose-letter-layout-help = Centralize novas mensagens rich text em uma tabela que caiba em telas menores. O texto simples permanece inalterado.

settings-compose-letter-width = Largura máxima da letra (px)

settings-compose-letter-width-help = Escolha uma largura de 320 a 960 pixels. O padrão é 600.

settings-kbd-action-closeAllTabs = Feche todas as guias do espaço de trabalho

settings-kbd-action-closeOtherTabs = Fechar outras guias do espaço de trabalho

settings-kbd-action-closeTab = Fechar guia do espaço de trabalho atual

settings-reply-all-exclude-own = Excluir meus endereços de Responder a todos

settings-reply-all-exclude-own-help = Deixe de fora este endereço de caixa de correio, suas identidades de envio salvas e seus aliases positivos ao responder a todos.
settings-mail-feature-showRibbonSidebarCompose = Mostrar “Escrever” na barra lateral no modo de faixa de opções
settings-mail-feature-showRibbonSidebarCompose-help = Adiciona um botão à barra lateral sem alterar a faixa de opções.
settings-mail-feature-showRibbonSidebarCreateFolder = Mostrar “Criar pasta” na barra lateral no modo de faixa de opções
settings-mail-feature-showRibbonSidebarCreateFolder-help = Adiciona um botão à barra lateral sem alterar a faixa de opções.
settings-mail-feature-showRibbonSidebarSettings = Mostrar “Configurações” na barra lateral no modo de faixa de opções
settings-mail-feature-showRibbonSidebarSettings-help = Adiciona um botão à barra lateral sem alterar a faixa de opções.
settings-mail-feature-showRibbonSidebarLogout = Mostrar “Sair” na barra lateral no modo de faixa de opções
settings-mail-feature-showRibbonSidebarLogout-help = Adiciona um botão à barra lateral sem alterar a faixa de opções.

settings-shortcuts-record = Gravar atalho
settings-shortcuts-listening = Pressione as teclas do atalho. Esc cancela a gravação.
settings-shortcuts-preset = Usar predefinição
settings-shortcuts-disabled = Desativar atalho
settings-shortcuts-unassigned = Não atribuído
settings-shortcuts-conflict-with = Também usado para { $actions }.
settings-recipient-autocomplete = Preenchimento automático de destinatários
settings-recipient-autocomplete-help = Mostrar sugestões ao digitar em Para, Cc e Cco.
settings-suggest-sent-recipients = Incluir destinatários recentes
settings-suggest-sent-recipients-help = Usar endereços de Enviados. Desativar apaga as sugestões recentes e mantém os contatos salvos.
