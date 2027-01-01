# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: settings. Source: ../en/settings.ftl

settings-title = Definições
settings-appearance = Aspeto
settings-close = Fechar definições
# t95: the breadcrumb trail above a section (category › section › New/Edit).
settings-breadcrumb = Caminho nas definições
settings-crumb-loading = A carregar o nome
settings-crumb-new = Novo
settings-crumb-edit = Editar

settings-theme = Tema
settings-density = Densidade
settings-accent = Cor de destaque
settings-badge-color = Cor do contador de não lidas
settings-badge-color-accent = Igual à cor de destaque
settings-badge-color-accent-lighter = Destaque mais claro
settings-badge-color-accent-darker = Destaque mais escuro
settings-badge-color-option = Contadores: { $color }
settings-font = Tipo de letra da interface
settings-layout = Disposição
settings-appearance-theme-card = Tema e alternância
settings-appearance-theme-card-help = Escolha um tema e se este acompanha o sistema ou a hora do dia.
settings-appearance-colours-card = Cores
settings-appearance-colours-card-help = A cor de destaque usada nas ações e na seleção, e a cor dos contadores de não lidas.
settings-appearance-text-card = Texto e disposição
settings-appearance-text-card-help = A densidade da interface, o tipo de letra que utiliza e a disposição do correio.

# Density options
settings-density-compact = Compacta
settings-density-cozy = Confortável
settings-density-relaxed = Espaçosa

# Interface-font options
settings-font-default = Predefinido
settings-font-system = Sistema
settings-font-serif = Serifado
settings-font-mono = Monoespaçado

# Layout options
settings-layout-default = Focus
settings-layout-ribbon = Comando de Ribbon

## Account settings surface (t16 e15) — 2FA, sessions, signatures, identities,
## notification rules, saved searches, device preferences. Shared action labels
## first, then one block per screen.

settings-cancel = Cancelar
settings-edit = Editar
settings-delete = Eliminar
settings-save = Guardar
settings-saved = Guardado

# Two-factor authentication (S1)
settings-2fa-title = Autenticação de dois fatores
settings-2fa-intro = Adicione um segundo fator para exigir mais do que uma palavra-passe ao iniciar sessão.
settings-2fa-policy-required = A sua organização exige um segundo fator nesta conta.
settings-2fa-enabled = Ativada
settings-2fa-recovery-title = Códigos de recuperação
settings-2fa-recovery-once = Guarde-os agora. São mostrados uma única vez e não podem ser obtidos novamente. Cada código funciona uma vez.
settings-2fa-recovery-ack = Guardei estes códigos
settings-2fa-totp-title = Aplicação de autenticação
settings-2fa-totp-enrol = Configurar uma aplicação de autenticação
settings-2fa-totp-scan = Adicione este segredo à sua aplicação de autenticação e, em seguida, introduza o código que esta mostra.
settings-2fa-totp-uri-link = Abrir numa aplicação de autenticação
settings-2fa-totp-code-label = Código de autenticação
settings-2fa-totp-confirm = Confirmar
settings-2fa-totp-disable = Remover aplicação de autenticação
settings-2fa-passkey-title = Chaves de acesso
settings-2fa-passkey-remove = Remover
settings-2fa-passkey-unsupported = Este navegador não suporta chaves de acesso.
settings-2fa-passkey-label-placeholder = Nome da chave de acesso (opcional)
settings-2fa-passkey-add = Adicionar uma chave de acesso
settings-2fa-recovery-remaining = { $count } { $count ->
        [one] código de recuperação restante
       *[other] códigos de recuperação restantes
    }
settings-2fa-recovery-regenerate = Gerar novos códigos de recuperação
settings-2fa-recovery-code-label = Código de recuperação
settings-2fa-error-generic = Não funcionou. Tente novamente.
settings-2fa-error-code = Não foi possível verificar o código.
settings-2fa-error-passkey = Não foi possível registar a chave de acesso.

# Two-factor challenge at sign-in (S1 web half)
settings-2fa-challenge-title = Autenticação de dois fatores
settings-2fa-challenge-intro = Confirme o seu segundo fator para concluir o início de sessão.
settings-2fa-challenge-failed = Não foi possível verificar. Tente novamente.
settings-2fa-challenge-use-passkey = Utilizar uma chave de acesso
settings-2fa-challenge-method = Escolha um método
settings-2fa-challenge-totp-tab = Código de autenticação
settings-2fa-challenge-recovery-tab = Código de recuperação
settings-2fa-challenge-verify = Verificar

# Active sessions (S11)
settings-sessions-title = Sessões ativas
settings-sessions-intro = Sessões atualmente iniciadas nesta conta.
settings-sessions-last-seen = Última atividade: { $when }
settings-sessions-revoke = Terminar sessão
settings-sessions-current = Esta sessão
settings-sessions-revoke-others = Terminar { $count } { $count ->
        [one] outra sessão
       *[other] outras sessões
    }
settings-sessions-error = Não foi possível alterar a sessão.

# Signatures (W12)
settings-sig-title = Assinaturas
settings-sig-intro = Texto acrescentado às mensagens que envia. Uma das assinaturas pode ser a predefinida.
settings-sig-default = Predefinida
settings-sig-new = Nova assinatura
settings-sig-create-variant = Criar variante
settings-sig-error-existing = Já existe uma assinatura com este nome. Escolha outro nome.
settings-sig-name-label = Nome
settings-sig-body-label = Assinatura
settings-sig-default-label = Utilizar como predefinida
settings-sig-error-name = Atribua um nome à assinatura.
settings-sig-error-generic = Não foi possível guardar a assinatura.
settings-sig-save-failed = Não foi possível guardar a assinatura. { $reason }

# Identities
settings-ident-title = Identidades
settings-ident-virtual-reply = Usar o endereço de entrega nas respostas
settings-ident-virtual-reply-help = Usa o endereço de entrega original quando não há uma identidade guardada correspondente e o sistema de correio confirma que o endereço está disponível.
settings-ident-intro = Crie identidades com nomes, endereços e assinaturas próprios. Os endereços de envio têm de ser permitidos pelo fornecedor de correio ou pelo administrador.
settings-ident-new = Nova identidade
settings-ident-name-label = Nome a apresentar
settings-ident-email-label = Endereço de e-mail
settings-ident-replyto-label = Endereço de resposta (opcional)
settings-ident-signature-label = Assinatura predefinida
settings-ident-signature-none = Nenhuma
settings-ident-signature-new = Novas mensagens
settings-ident-signature-account = Usar a assinatura da conta
settings-ident-signature-replies = Respostas
settings-ident-signature-inherit = Usar a assinatura das novas mensagens
settings-ident-signature-unavailable = Assinatura indisponível: { $name }
settings-ident-signature-help = Crie variantes em Assinaturas e atribua-as aqui. Pode usar a mesma variante nas duas opções.
settings-ident-error-fields = Introduza um nome e um endereço de e-mail válido.
settings-ident-error-generic = Não foi possível guardar a identidade.
settings-ident-save-failed = Não foi possível guardar a identidade. { $reason }

# Notification rules + quiet hours (W15)
settings-notif-title = Notificações
settings-notif-intro = Escolha que mensagens novas geram notificações e quando ficar em silêncio.
settings-notif-enabled-label = Mostrar notificações de correio novo
settings-notif-quiet-title = Horas de silêncio
settings-notif-quiet-enabled-label = Silenciar notificações num horário definido
settings-notif-quiet-start = De
settings-notif-quiet-end = Até
settings-notif-rules-title = Regras
settings-notif-rule-match-placeholder = Remetente, caixa de correio ou assunto contém…
settings-notif-rule-action-label = Ação
settings-notif-rule-notify = Notificar
settings-notif-rule-mute = Silenciar
settings-notif-rule-add = Adicionar uma regra
settings-notif-error = Não foi possível guardar as definições de notificação.

# Saved searches → search folders (W13)
settings-search-title = Pesquisas guardadas
settings-search-intro = Mostrar uma pesquisa guardada como pasta na lista de caixas de correio.
settings-search-empty = Ainda não tem pesquisas guardadas.
settings-search-as-folder = Mostrar { $name } como pasta
settings-search-as-folder-label = Mostrar como pasta
settings-search-error = Não foi possível alterar a pesquisa guardada.
settings-search-save-failed = Não foi possível guardar a pesquisa guardada. { $reason }

# Keyboard shortcuts (W14)
settings-kbd-title = Atalhos de teclado
settings-kbd-preset-title = Conjunto de atalhos
settings-kbd-intro = Escolha um conjunto de atalhos. As alterações aplicam-se neste dispositivo.
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail
settings-kbd-outlook = Outlook
settings-kbd-vim = Vim
settings-kbd-off = Desativados (sem atalhos)
settings-kbd-action-compose = Escrever
settings-kbd-action-archive = Arquivar
settings-kbd-action-reply = Responder
settings-kbd-action-next = Mensagem seguinte
settings-kbd-action-previous = Mensagem anterior
settings-kbd-action-search = Pesquisar

# Offline cache (W16)
settings-offline-title = Cache offline
settings-offline-intro = Quanto correio manter neste dispositivo para utilização offline e como libertar espaço.
settings-offline-budget-label = Limite da cache (MB)
settings-offline-retention-label = Manter durante (dias)
settings-offline-strategy-label = Quando o limite for atingido
settings-offline-lru = Remover o utilizado há mais tempo
settings-offline-oldest = Remover primeiro o mais antigo
settings-offline-manual = Só quando eu a limpar
settings-offline-purge = Limpar a cache offline agora

# Interface direction (W20)
settings-dir-title = Direção da interface
settings-dir-intro = Seguir o idioma ou forçar uma direção. A direção da direita para a esquerda espelha a disposição.
settings-dir-auto = Automática
settings-dir-ltr = Da esquerda para a direita
settings-dir-rtl = Da direita para a esquerda
settings-dir-preview-title = Pré-visualização
settings-dir-preview-body = Este texto fica espelhado quando a direção é da direita para a esquerda.
settings-editor-discard-title = Rejeitar alterações não guardadas?
settings-editor-discard-detail = As suas alterações não foram guardadas. Continue a editar ou rejeite este rascunho para sair do editor.
settings-editor-keep = Continuar a editar
settings-editor-discard = Rejeitar alterações
settings-editor-missing = Este item já não existe. Volte à lista e escolha outro item.
settings-editor-back = Voltar à lista
settings-sig-edit-title = Editar assinatura
settings-ident-edit-title = Editar identidade

settings-sections = Secções das definições
# t66: category headings in the Settings navigation.
settings-category-account = Conta
settings-category-mail = Correio
settings-category-interface = Interface
settings-category-integrations = Integrações
settings-category-about = Acerca
settings-nav-preferences = Teclado e apresentação
settings-nav-rules = Regras de correio
settings-nav-access = Acesso à API
settings-nav-metadata = Informações do servidor

settings-folders-title = Pastas e barra lateral
settings-folders-help = Afixe pastas acima das outras, escolha um ícone e arraste ou utilize os botões de mover para ordenar as pastas dentro de cada grupo. Estas opções são sincronizadas com esta conta e não movem mensagens nem mudam o nome das pastas.
settings-folders-pin = Afixar { $name }
settings-folders-icon = Ícone de { $name }
settings-folders-automatic = Função automática da pasta
settings-folders-drag = Arrastar { $name } para reordenar
settings-folders-up = Mover { $name } para cima
settings-folders-down = Mover { $name } para baixo
settings-folders-sync-idle = Inicie sessão para sincronizar as preferências de pastas.
settings-folders-sync-loading = A carregar as preferências da conta…
settings-folders-sync-saving = A guardar as preferências da conta…
settings-folders-sync-synced = Preferências sincronizadas com esta conta.
settings-folders-sync-error = Não foi possível sincronizar as preferências. As suas alterações mantêm-se nesta sessão e a sincronização será repetida quando a ligação voltar.
settings-folder-icon-folder = Pasta
settings-folder-icon-star = Estrela
settings-folder-icon-flag = Bandeira
settings-folder-icon-tag = Etiqueta
settings-folder-icon-clock = Relógio
settings-folder-icon-calendar = Calendário
settings-folder-icon-file = Documento
settings-folder-icon-image = Imagem
settings-folder-icon-lock = Cadeado
settings-folder-icon-users = Pessoas
settings-folder-icon-archive = Arquivo
settings-folder-icon-mail = Envelope
settings-folder-icon-attachment = Anexo
settings-folder-icon-check = Visto
settings-folder-icon-alert = Alerta

settings-search-new = Nova pasta de pesquisa
settings-search-editor = Pasta de pesquisa
settings-search-editor-help = As mensagens têm de cumprir todas as condições. Deixe uma condição vazia para a ignorar. As pastas de pesquisa mostram as mensagens correspondentes sem as mover nem copiar.
settings-search-name = Nome da pasta
settings-search-name-required = Introduza um nome para esta pasta de pesquisa.
settings-search-invalid = Esta pesquisa guardada tem um filtro inválido. Não pode ser editada em segurança.
settings-search-saved = Pasta de pesquisa «{ $name }» guardada.
settings-search-field-text = Pesquisar todo o texto da mensagem
settings-search-field-from = O remetente contém
settings-search-field-to = O destinatário contém
settings-search-field-subject = O assunto contém
settings-search-field-body = O corpo da mensagem contém
settings-search-field-filename = O nome do ficheiro anexo contém
settings-search-field-inMailbox = Limitar ao identificador da caixa de correio (opcional)
settings-search-field-after = Recebida depois de (data e hora UTC)
settings-search-field-before = Recebida antes de (data e hora UTC)
settings-search-attachment = Anexos
settings-search-any = Qualquer mensagem
settings-search-with-attachments = Com anexos
settings-search-without-attachments = Sem anexos
settings-search-unread = Só mensagens não lidas
settings-search-flagged = Só mensagens sinalizadas

settings-sessions-search = Pesquisar conta, dispositivo, IP ou origem associada
settings-sessions-account = Conta
settings-sessions-device = Dispositivo e cliente
settings-sessions-location = IP e último país conhecido
settings-sessions-location-unavailable = País indisponível
settings-sessions-activity = Atividade
settings-sessions-actions = Ações
settings-sessions-revoke-device = Terminar sessão em { $device }

settings-font-inter = Inter
settings-font-manrope = Manrope
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = Roboto
settings-font-open-sans = Open Sans
settings-font-jost = Jost

settings-compose-title = Escrita e respostas
settings-quote-style = Estilo do cabeçalho de resposta e reencaminhamento
settings-quote-classic = Resposta clássica com citação
settings-quote-outlook = Cabeçalho ao estilo do Outlook
settings-quote-gmail = Cabeçalho ao estilo do Gmail
settings-quote-apple-mail = Cabeçalho ao estilo do Apple Mail
settings-quote-thunderbird = Cabeçalho ao estilo do Thunderbird
settings-quote-help = Escolha como apresentar a mensagem original nas novas respostas e nos reencaminhamentos. Os rascunhos existentes conservam o texto.
settings-external-warning = Avisos de destinatários externos
settings-external-off = Desativados
settings-external-warn = Mostrar um aviso
settings-external-confirm = Exigir confirmação antes de enviar
settings-external-help = Compara Para, Cc e Bcc com o domínio da identidade selecionada e com a lista de domínios de confiança. Isto protege os envios feitos neste editor de mensagens; não é uma regra de entrega do servidor.
settings-trusted-domains = Domínios de destinatários de confiança
settings-trusted-domains-help = Introduza até 100 domínios exatos, um por linha. Os subdomínios têm de ser indicados em separado. O domínio da própria identidade de envio é sempre de confiança. Não são aceites URLs, endereços de e-mail nem carateres universais.
settings-trusted-domains-invalid = Introduza até 100 nomes de domínio válidos, sem URLs, endereços de e-mail nem carateres universais.
settings-trusted-domains-save = Guardar domínios de confiança

settings-shortcuts-enabled = Ativar atalhos da aplicação
settings-shortcuts-action = Ação
settings-shortcuts-binding = Atribuição
settings-shortcuts-edit = Editar atalho
settings-shortcuts-edit-action = Editar o atalho de { $action }
settings-shortcuts-help = Utilize inherit para o conjunto selecionado, disabled para nenhum atalho, ou uma combinação como Ctrl+Shift+K. Ctrl corresponde a Cmd no macOS. As atribuições em conflito ficam inativas. Os campos de texto e as caixas de diálogo mantêm as teclas habituais; as combinações reservadas pelo navegador podem não estar disponíveis.
settings-shortcuts-invalid = Introduza inherit, disabled ou uma única tecla válida, com os modificadores opcionais Ctrl, Alt e Shift.
settings-shortcuts-conflict = Duas ações utilizam o mesmo atalho. Altere uma das atribuições; os atalhos em conflito não serão executados.
settings-shortcuts-discard = Rejeitar a alteração de atalho não guardada?
settings-shortcuts-save = Guardar atalho
settings-shortcuts-back = Voltar aos atalhos
settings-shortcuts-off = O conjunto Desativados desativa todos os atalhos, mesmo as atribuições personalizadas. Escolha outro conjunto em Preferências para utilizar estas atribuições.
settings-kbd-action-replyAll = Responder a todos
settings-kbd-action-forward = Reencaminhar
settings-kbd-action-refresh = Atualizar mensagens
settings-kbd-action-settings = Abrir definições
settings-kbd-action-trash = Mover para o lixo
settings-kbd-action-markRead = Marcar como lida
settings-kbd-action-markUnread = Marcar como não lida
settings-kbd-action-spam = Marcar como spam
settings-kbd-action-zoomIn = Ampliar mensagem
settings-kbd-action-zoomOut = Reduzir mensagem
settings-kbd-action-zoomReset = Repor zoom da mensagem
settings-kbd-action-renameFolder = Mudar o nome da pasta
settings-kbd-action-openInTab = Abrir a mensagem no seu próprio separador

settings-notif-device-title = Permissão neste dispositivo
settings-notif-device-help = As suas preferências de notificação acompanham a sua conta. A permissão do navegador pertence a este dispositivo; o Mailwoman só a pede quando opta por permiti-la.
settings-notif-ask-permission = Propor a permissão de notificações em novos dispositivos
settings-notif-ask-permission-help = Mostrar um pedido quando este dispositivo ainda não permitiu nem bloqueou notificações. Ativo por predefinição; esta preferência é guardada imediatamente.
settings-notif-permission-default = A permissão do navegador ainda não foi pedida.
settings-notif-permission-granted = As notificações do navegador estão permitidas neste dispositivo.
settings-notif-permission-denied = As notificações estão bloqueadas. Altere a permissão deste site nas definições do navegador para as permitir.
settings-notif-permission-unsupported = Este navegador não suporta notificações do sistema aqui.
settings-notif-permission-request = Permitir notificações neste dispositivo
settings-notif-permission-error = O navegador não conseguiu pedir a permissão de notificações.
settings-notif-timezone = Fuso horário das horas de silêncio (IANA)
settings-notif-timezone-device = Utilizar o fuso horário deste dispositivo

settings-permissions-background-title = Notificações em segundo plano neste navegador
settings-permissions-background-help = Ative as notificações de novas mensagens e registe este navegador. Pode ser pedida permissão para notificações.
settings-permissions-push-unsupported = O Web Push em segundo plano não está disponível neste navegador.
settings-permissions-push-registered = Este navegador está registado para notificações em segundo plano desta conta.
settings-permissions-push-unregistered = Este navegador não tem nenhuma subscrição push.
settings-permissions-push-register = Registar notificações em segundo plano
settings-permissions-push-remove = Remover desta conta
settings-permissions-push-policy = O seu administrador não permite notificações push em segundo plano.
settings-permissions-storage-title = Armazenamento do navegador
settings-permissions-storage-help = O armazenamento persistente protege os dados locais deste site contra a remoção automática, quando o navegador o concede. Isto aplica-se apenas a este dispositivo e não altera a retenção no servidor. Pode limpar os dados do site nas definições do navegador; as alterações offline não enviadas podem perder-se.
settings-permissions-storage-unsupported = Os pedidos de armazenamento persistente não estão disponíveis neste navegador.
settings-permissions-storage-persistent = O navegador concedeu armazenamento persistente a este site.
settings-permissions-storage-evictable = O navegador pode remover automaticamente os dados locais deste site.
settings-permissions-storage-usage = Armazenamento atual do site: { $mib } MiB.
settings-permissions-storage-request = Pedir armazenamento persistente
settings-permissions-storage-policy = O seu administrador não permite pedidos de armazenamento persistente.
settings-permissions-error = Não foi possível concluir a ação do navegador. Verifique as definições guardadas da conta e as permissões deste site no navegador.

settings-notif-background-rules = As regras de conteúdo são avaliadas enquanto o Mailwoman está aberto. As notificações do sistema em segundo plano são suprimidas enquanto existirem regras de conteúdo configuradas, porque um despertar opaco em segundo plano não contém os detalhes da mensagem.

settings-nav-regional = Definições regionais
settings-time-title = Fusos horários
settings-time-help = Escolha como são apresentadas as horas das mensagens e, opcionalmente, um fuso de comparação para agendamentos. A localização nunca é deduzida a partir dos endereços de e-mail.
settings-time-displayZone = Fuso horário de apresentação
settings-time-displayZone-help = Utilize local para este dispositivo ou um nome IANA, como Europe/Lisbon.
settings-time-comparisonZone = Fuso horário de comparação
settings-time-comparisonZone-help = Introduza um nome IANA, como America/New_York, ou deixe vazio para ocultar as comparações.
settings-time-helpers = Mostrar auxiliares de fuso horário
settings-time-save = Guardar fuso horário
settings-time-invalid = Introduza um fuso horário IANA válido. Utilize local apenas no fuso de apresentação, ou deixe vazio o fuso de comparação.
settings-time-discard = Rejeitar as alterações de fuso horário não guardadas?

settings-folders-name = Pasta
settings-folders-actions = Ações
settings-folders-edit = Editar o aspeto de { $name }
settings-folders-icon-help = Escolha um de cinquenta ícones temáticos ou mantenha a seleção automática com base na finalidade da pasta. Esta opção acompanha a sua conta e não muda o nome da caixa de correio.
settings-folders-save = Guardar aspeto da pasta
settings-folders-back = Voltar às pastas
settings-folders-discard = Rejeitar as alterações de aspeto da pasta não guardadas?
settings-folder-labels = Etiquetas da pasta
settings-folder-labels-help = Organize esta pasta com até 32 etiquetas da conta. Isto não etiqueta nem move as mensagens que contém. Faça a gestão dos nomes e das cores das etiquetas em Etiquetas.

settings-folders-leave-pending = Estas alterações ainda estão em fila para sincronização. Sair deste editor?
settings-folders-retry = Tentar guardar novamente
settings-folder-role-title = Pastas especiais
settings-folder-role-help = Escolha a pasta real utilizada para cada função de correio. A opção Automática utiliza a deteção do servidor. A opção Utilizar a predefinição do administrador remove a sua substituição. Destinos em conflito ou em falta desativam essa função, em vez de ser escolhida outra pasta.
settings-folder-role-auto = Deteção automática
settings-folder-role-inherit = Utilizar a predefinição do administrador
settings-folder-role-path = Caminho configurado: { $path }
settings-folder-role-missing = A pasta configurada não está disponível
settings-folder-role-conflict = Este destino está em falta ou entra em conflito com outra função. Essa função fica indisponível até o mapeamento ser corrigido.
settings-folder-role-refresh-error = Guardado, mas não foi possível atualizar a lista de pastas. Atualize as pastas antes de utilizar o novo mapeamento.
settings-folder-role-unsupported = Estas substituições exigem pastas de correio nativas. As contas JMAP externas mantêm as funções de pasta do respetivo servidor.
settings-folder-role-inbox = Caixa de entrada
settings-folder-role-drafts = Rascunhos
settings-folder-role-sent = Enviados
settings-folder-role-trash = Lixo
settings-folder-role-junk = Correio indesejado e spam
settings-folder-role-archive = Arquivo

settings-sessions-select = Selecionar
settings-sessions-select-device = Selecionar a sessão de { $device }
settings-sessions-select-visible = Selecionar todas as outras sessões visíveis
settings-sessions-current-protected = Esta sessão mantém-se iniciada e não pode ser selecionada aqui. Utilize Terminar sessão para a encerrar.
settings-sessions-selected-title = Terminar as sessões selecionadas ({ $count })
settings-sessions-selected-confirm = Encerrar apenas as outras sessões selecionadas. Esta sessão mantém-se iniciada. Os pedidos falhados ou ignorados serão comunicados, sem novas tentativas automáticas.
settings-sessions-selected-action = Terminar as sessões selecionadas
settings-sessions-cancel = Cancelar
settings-sessions-selected-result = Sessões terminadas: { $revoked }. Já encerradas: { $unchanged }. Sem confirmação: { $failed }. Não tentadas: { $skipped }.
settings-sessions-refresh-failed = Não foi possível atualizar a lista de sessões. Recarregue-a antes de selecionar mais sessões.
settings-sig-format = Formato da assinatura
settings-sig-format-plain = Texto simples
settings-sig-format-html = Texto formatado (HTML)
settings-sig-html-help = O HTML está limitado a 2 MiB e é limpo antes de ser guardado e enviado. As imagens remotas e o conteúdo ativo são removidos.
settings-sig-html-source = Editar código HTML
settings-sig-editor-loading = A carregar o editor de assinaturas…
settings-sig-rich-body = Assinatura formatada
settings-sig-plain-alternative = Alternativa em texto simples
settings-sig-plain-help = As mensagens em texto simples utilizam este texto. As edições formatadas atualizam-no até o personalizar; as edições do código HTML preservam a sua alternativa.
settings-sig-account-changed = A conta com sessão iniciada mudou. Volte a abrir esta assinatura na conta correta.
settings-sig-image-type = { $name } não é uma imagem PNG, JPEG, GIF ou WebP.
settings-sig-image-size = { $name } não cabe: o HTML de uma assinatura, incluindo imagens, está limitado a 2 MiB.
settings-sig-too-large = Esta assinatura tem mais de 2 MiB de HTML. Remova uma imagem ou alguma formatação.
settings-sig-images-help = As imagens ficam guardadas na assinatura e são enviadas como imagens incorporadas em cada mensagem.

settings-folder-icon-inbox = Caixa de entrada
settings-folder-icon-sent = Enviados
settings-folder-icon-edit = Editar
settings-folder-icon-delete = Eliminar
settings-folder-icon-spam = Spam
settings-folder-icon-search = Pesquisar
settings-folder-icon-pin = Pionés
settings-folder-icon-link = Ligação
settings-folder-icon-shield = Escudo
settings-folder-icon-unlock = Desbloquear
settings-folder-icon-fileAudio = Áudio
settings-folder-icon-fileVideo = Vídeo
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = Código
settings-folder-icon-print = Imprimir
settings-folder-icon-download = Transferir
settings-folder-icon-preferences = Preferências
settings-folder-icon-dashboard = Painel
settings-folder-icon-analytics = Análises
settings-folder-icon-nextcloud = Ficheiros na nuvem
settings-folder-icon-domains = Domínios
settings-folder-icon-twofactor = Autenticação
settings-folder-icon-assistant = Assistente
settings-folder-icon-integrations = Integrações
settings-folder-icon-logs = Registos
settings-folder-icon-home = Casa
settings-folder-icon-briefcase = Pasta executiva
settings-folder-icon-heart = Coração
settings-folder-icon-shopping = Compras
settings-folder-icon-education = Educação
settings-folder-icon-travel = Viagens
settings-folder-icon-coffee = Café
settings-folder-icon-gift = Presente
settings-folder-icon-bank = Banco
settings-folder-icon-book = Livro

settings-nav-keyboard-display = Teclado e apresentação

settings-2fa-passkey-policy-disabled = O seu administrador desativou o início de sessão e o registo de chaves de acesso nesta conta. As credenciais existentes continuam listadas para que as possa gerir ou remover.

settings-mail-interactions = Seleção e movimentação de mensagens
settings-mail-modifier-selection = Selecionar mensagens com teclas modificadoras
settings-mail-modifier-selection-help = Ctrl ou Command seleciona ou desmarca mensagens individuais. Shift seleciona um intervalo e Shift com as teclas de seta expande-o. O botão de seleção visível continua disponível quando esta opção está desativada.
settings-mail-drag-folder = Arrastar mensagens para pastas
settings-mail-drag-folder-help = Arraste uma mensagem selecionada para mover a seleção, ou uma mensagem não selecionada para mover apenas essa mensagem. Só são aceites pastas desta conta. Quem utiliza ecrã tátil ou teclado pode utilizar a barra de ferramentas de seleção.
settings-search-sections = Pesquisar definições
settings-search-results = Resultados da pesquisa
settings-search-no-results = Nenhuma definição correspondente.
settings-search-result-count = { $count ->
    [one] { $count } resultado
   *[other] { $count } resultados
    }
settings-search-back = Voltar às definições
settings-time-local = Fuso horário local do dispositivo
settings-time-none = Sem fuso horário de comparação

settings-folder-counts = Contadores das pastas
settings-folder-counts-none = Ocultar contadores
settings-folder-counts-unread = Mensagens não lidas
settings-folder-counts-total = Total de mensagens
settings-folder-counts-both = Não lidas e total de mensagens
settings-folder-counts-unreadIfAny = Mensagens não lidas, apenas quando existirem
settings-folder-count-scope = Pastas com contagens
settings-folder-count-scope-all = Todas as pastas
settings-folder-count-scope-main = Apenas as pastas principais
settings-folder-count-scope-help = As pastas principais são a Caixa de entrada, Rascunhos, Enviados, Arquivo, Lixo eletrónico, Reciclagem, Caixa de saída e outras pastas de utilização especial. As pastas personalizadas e as respetivas subpastas não mostram contagem.
settings-account-unread-badge = Mostrar a contagem de não lidas junto ao nome da caixa de correio
settings-folder-counts-compact = Contadores mais pequenos fora da Caixa de entrada
settings-focused-inbox = Caixa de entrada destacada
settings-focused-inbox-help = Dividir a Caixa de entrada nos separadores Destaques e Outras, acima da lista. As mensagens de newsletters e de remetentes automáticos vão para Outras. As outras pastas e os resultados de pesquisa mostram todas as mensagens.
settings-focused-senders-title = Gerir remetentes da caixa destacada
settings-focused-senders-help = Remetentes que escolheu mover sempre para Destaques ou para Outras. Remova um para que a ordenação automática volte a decidir.
settings-focused-senders-empty = Ainda não há remetentes. Use Mover sempre para Destaques ou Mover sempre para Outras numa mensagem.
settings-focused-senders-to-focused = Sempre em Destaques
settings-focused-senders-to-other = Sempre em Outras
settings-focused-senders-remove = Remover
settings-focused-senders-remove-label = Remover { $sender }
settings-focused-senders-remove-failed = Não foi possível remover o remetente. Tente novamente.
settings-folder-counts-reset = Herdar contadores das pastas
settings-folder-counts-reset-size = Herdar tamanho do contador
settings-mail-resume-tabs = Retomar os meus separadores abertos
settings-mail-resume-tabs-help = Restaura as referências dos separadores da conta ao voltar a abrir o Mailwoman. O corpo das mensagens e os URLs dos anexos não são guardados no registo da área de trabalho.
settings-mail-features = Funcionalidades de correio
settings-mail-feature-allowSend = Permitir enviar mensagens
settings-mail-feature-allowSend-help = Se desativado, Enviar e o seu atalho ficam desativados. Os rascunhos continuam a poder ser guardados.
settings-mail-feature-allowReply = Permitir responder e responder a todos
settings-mail-feature-allowReply-help = Se desativado, as ações Responder e Responder a todos e os seus atalhos não são oferecidos.
settings-mail-feature-allowForward = Permitir reencaminhar
settings-mail-feature-allowForward-help = Se desativado, as ações de reencaminhamento e o seu atalho não são oferecidos.
settings-mail-feature-allowDownload = Permitir transferir mensagens e anexos
settings-mail-feature-allowDownload-help = Se desativado, as transferências de mensagens e anexos não são oferecidas.
settings-mail-feature-allowPrint = Permitir imprimir
settings-mail-feature-allowPrint-help = Se desativado, a ação Imprimir não é oferecida.
settings-mail-feature-showSpam = Mostrar a pasta de Spam
settings-mail-feature-showSpam-help = Se desativado, a pasta de Spam e as mensagens marcadas como spam ficam ocultas na lista de pastas e nas pesquisas. Nada é apagado.
settings-mail-feature-showAuthStatus = Mostrar resultados de autenticação do remetente
settings-mail-feature-showAuthStatus-help = Mostra no leitor os resultados SPF, DKIM e DMARC de uma mensagem.
settings-mail-feature-closeOnDelete = Fechar a mensagem ao apagá-la
settings-mail-feature-closeOnDelete-help = Fecha a mensagem, o separador ou a janela abertos quando essa mensagem é apagada ou movida para o Lixo.
settings-row-actions-mode = Ações rápidas da lista de mensagens
settings-row-actions-mode-open = Sempre abertas
settings-row-actions-mode-hover = Mostrar ao passar o rato
settings-row-actions-mode-click = Mostrar ao clicar
settings-row-actions-mode-off = Desativadas
settings-row-actions-mode-help = Como aparecem as ações rápidas em cada linha de mensagem. Ao passar o rato mostra três controlos e um botão Mais; ao clicar mostra um botão que os abre; em ecrãs táteis passar o rato comporta-se como clicar. Desativadas retira-as das linhas (o menu de contexto e a barra de ferramentas mantêm todas as ações).
settings-mail-feature-showGoToTop = Mostrar um botão Ir para o topo na lista de mensagens
settings-mail-feature-showGoToTop-help = Adiciona um botão que volta ao início da lista, à primeira mensagem. Desativado por predefinição.
settings-mail-feature-showCreateFolderButton = Mostrar um botão Criar pasta junto a Escrever
settings-mail-feature-showCreateFolderButton-help = Adiciona na barra lateral um botão só com ícone para criar uma pasta. Desativado por predefinição.
settings-mail-feature-showRibbonCompose = Mostrar Escrever no friso
settings-mail-feature-showRibbonCompose-help = Adiciona o botão Escrever ao separador Base do friso.

settings-draft-save = Rascunhos da conta
settings-draft-save-help = Guarda na pasta Rascunhos da sua conta para acesso noutro dispositivo. O armazenamento é silencioso; só as falhas mostram uma notificação. As contas não suportadas e o conteúdo desencriptado protegido nunca são carregados sem aviso.
settings-draft-save-mode = Guardar automaticamente
settings-draft-save-empty = Guardar rascunhos vazios
settings-draft-save-empty-help = Guarda automaticamente rascunhos vazios ou que contenham apenas uma assinatura.
settings-draft-realtime = Após uma pausa na escrita
settings-draft-periodic = A intervalos regulares
settings-draft-manual = Só quando eu escolher Guardar
settings-draft-debounce = Pausa na escrita (milissegundos)
settings-draft-interval = Intervalo de gravação (segundos)
settings-permissions-push-other-registration = Esta subscrição do navegador pertence a outro grupo de contas. Reponha a permissão de notificações nas definições do site no navegador e registe novamente.

settings-show-from = Mostrar De ao escrever
settings-show-from-help = Começar com o campo De visível. Também o pode mostrar para uma única mensagem a partir do friso. Só são aceites endereços de envio autorizados.
settings-sessions-table = Tabela de sessões ativas
settings-folders-table = Lista de pastas
settings-kbd-reference = Ver atribuições do conjunto
settings-kbd-reference-help = Apenas referência do conjunto. As atribuições personalizadas e a política do administrador podem alterar os atalhos ativos.
settings-sessions-client-details = Detalhes do cliente
settings-sessions-linked-line = Acesso a caixa de correio associada · de { $origin }
settings-sessions-linked-line-hidden = Acesso a caixa de correio associada
settings-sessions-linked-removed = Desconhecida (conta removida)
settings-sessions-linked-details = Detalhes da associação
settings-sessions-linked-origin = Origem
settings-sessions-linked-target = Caixa de correio aberta
settings-sessions-linked-kind = Tipo de associação
settings-sessions-linked-kind-linked = Caixa de correio associada
settings-sessions-linked-created = Associação criada
settings-sessions-linked-last-used = Última utilização
settings-sessions-linked-revoke = Revogar acesso da associação
settings-sessions-linked-revoke-label = Revogar acesso da associação para { $mailbox }
settings-sessions-origin-setting = Mostrar a origem do acesso a caixas associadas
settings-sessions-origin-help = Controla como esta tabela identifica a conta de onde vem uma sessão de caixa associada. Só você a vê, nas suas próprias sessões.
settings-sessions-origin-full = Endereço completo
settings-sessions-origin-masked-local-part = Endereço com a primeira parte ocultada
settings-sessions-origin-hidden = Oculta

# t39-e6: política de chaves de acesso do administrador
settings-2fa-passkey-rules = A sua organização só aceita chaves de acesso que:
settings-2fa-passkey-rule-platform = estejam guardadas neste dispositivo (Windows Hello, Touch ID, bloqueio de ecrã do Android)
settings-2fa-passkey-rule-cross-platform = estejam numa chave de segurança ou num telemóvel
settings-2fa-passkey-rule-user-verification = verifiquem o seu PIN, impressão digital ou rosto
settings-2fa-passkey-rule-resident-key = estejam guardadas no autenticador (detetáveis)
settings-2fa-passkey-gap-allowed = Adicionada antes da política atual e não a cumpre. Continua a funcionar; adicione uma nova chave de acesso e remova esta.
settings-2fa-passkey-gap-refused = Não cumpre a política atual e deixou de ser aceite no início de sessão. Adicione uma nova chave de acesso e remova esta.
settings-2fa-passkey-browser-refused-policy = O navegador não encontrou nenhum autenticador que cumpra a política de chaves de acesso da sua organização, ou o pedido foi cancelado.
settings-2fa-policy-user-verification = A sua organização exige uma chave de acesso que verifique o seu PIN, impressão digital ou rosto. Este autenticador não o verificou.
settings-2fa-policy-platform = A sua organização só aceita chaves de acesso guardadas neste dispositivo (como Windows Hello, Touch ID ou bloqueio de ecrã do Android). Chaves de segurança e telemóveis não são aceites.
settings-2fa-policy-cross-platform = A sua organização só aceita chaves de segurança ou chaves de acesso de telemóvel. Chaves de acesso guardadas neste dispositivo não são aceites.
settings-2fa-policy-attachment-unknown = O navegador não indicou que tipo de autenticador é este, por isso não é possível verificá-lo face à política de chaves de acesso da sua organização. Experimente outro navegador.
settings-2fa-policy-resident-key = A sua organização exige uma chave de acesso guardada no autenticador. Este autenticador não guardou nenhuma.
settings-2fa-policy-legacy = Esta chave de acesso foi adicionada antes da política atual da sua organização e deixou de a cumprir. Inicie sessão com outro fator ou um código de recuperação e depois adicione uma nova chave de acesso.
settings-2fa-policy-last-factor-blocked = A sua organização não permite remover o seu último segundo fator. Adicione primeiro outro método de início de sessão.
settings-2fa-policy-last-factor-required = A sua organização exige autenticação de dois fatores. Adicione outro método de início de sessão antes de remover este.
settings-2fa-last-factor-hint = Adicione primeiro outro método de início de sessão.
settings-2fa-last-factor-tooltip = Adicione primeiro outro método de início de sessão. A sua organização exige pelo menos uma chave de acesso ou aplicação de autenticação na sua conta.
settings-2fa-challenge-passkey-not-used = A chave de acesso não foi usada: o pedido foi cancelado ou expirou, ou este autenticador não consegue fazer o que a sua organização exige (como verificar um PIN, impressão digital ou rosto). Tente novamente ou use outro método.
settings-folders-hidden-help = As pastas ocultas e as suas subpastas não aparecem na barra lateral. Não são eliminadas nem têm o acesso restringido. Mostrar uma subpasta aqui também mostra as pastas superiores ocultas. A Caixa de entrada mantém-se sempre disponível.
settings-folders-collapse-user = Recolher as pastas do utilizador na barra lateral
settings-folders-collapse-user-help = As pastas que criou ficam recolhidas sob o título «Pastas do utilizador» até o abrir.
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
settings-folders-visible = Visível
settings-folders-hidden = Oculta
settings-folders-pinned = Fixada
settings-folders-location = Localização
settings-folders-counts = { $unread } não lidas / { $total } no total
settings-folders-more = Mais ações para { $name }
settings-folders-empty = Nenhuma pasta corresponde à pesquisa.
settings-folders-root = Nível superior
settings-folders-order-help = Arraste as pastas para reordenar a barra lateral. As pastas fixadas mantêm-se juntas.

cache-title = Cache e pré-carregamento do correio
cache-help = Mantém pastas e mensagens recentes na memória deste separador e atualiza-as em segundo plano. Fechar o separador ou terminar a sessão limpa a cache. O pré-carregamento não marca mensagens como lidas nem carrega imagens remotas.
cache-enabled = Ativar cache da sessão
cache-mailboxes = Guardar listas de mensagens das pastas
cache-messages = Guardar mensagens abertas
cache-freshSeconds = Intervalo de atualização (segundos)
cache-maxAgeSeconds = Idade máxima da cache (segundos)
cache-maxEntries = Máximo de entradas em cache
cache-maxBytes = Limite de memória (bytes)
cache-prefetchEnabled = Ativar pré-carregamento especulativo
cache-hoverEnabled = Pré-carregar ao apontar para uma pasta
cache-focusEnabled = Pré-carregar quando uma pasta recebe foco do teclado
cache-dwellMs = Atraso do ponteiro e foco (milissegundos)
cache-idleEnabled = Pré-carregar pastas durante períodos de inatividade
cache-idleDelayMs = Atraso de inatividade (milissegundos)
cache-maxConcurrency = Máximo de pré-carregamentos simultâneos
cache-maxQueued = Máximo de pré-carregamentos em espera
cache-preloadMessages = Permitir pré-carregamento de corpos de mensagens
cache-excludedFolders = Pastas excluídas do pré-carregamento
cache-exclusions-help = Uma regra por linha: role:trash, role:junk, role:inbox, role:drafts, role:sent, role:archive ou id: seguido do ID exato da pasta.
cache-refreshOnOpen = Atualizar conteúdo em cache ao abrir
cache-clear = Limpar agora o correio em cache
settings-compose-window = Abrir novas mensagens em
settings-compose-office-shortcuts = Usar atalhos de formatação do Office
settings-compose-office-shortcuts-help = Use atalhos como Ctrl+B, Ctrl+I e Ctrl+U em texto formatado.
settings-compose-formatting-context-menu = Mostrar formatação no menu de contexto
settings-compose-formatting-context-menu-help = Abra as ações de edição e formatação a partir do menu de contexto do editor.
settings-compose-auto-pairs = Completar pares de pontuação
settings-compose-auto-pairs-help = Feche automaticamente aspas, parênteses, parênteses retos e chavetas ao escrever.
settings-compose-continue-lists = Continuar listas ao premir Enter
settings-compose-continue-lists-help = Crie o próximo item da lista ao premir Enter.
settings-compose-focus-on-typing = Focar na mensagem ao escrever
settings-compose-focus-on-typing-help = Oculte os cabeçalhos e controlos da área de trabalho enquanto escreve. Desloque para cima para os voltar a mostrar.
settings-compose-window-tab = Um separador da área de trabalho
settings-compose-window-new = Uma nova janela
settings-compose-window-help = Se o navegador bloquear a nova janela, o editor abre num separador da área de trabalho.
settings-compose-read-receipt = Pedir sempre recibos de leitura
settings-compose-delivery-receipt = Pedir sempre recibos de entrega
settings-compose-reply-copy = Guardar uma cópia das respostas na pasta original
settings-compose-receipts-help = Os recibos são pedidos. O destinatário ou o servidor de correio podem recusá-los ou ignorá-los.
settings-compose-forward = Formato de reencaminhamento predefinido
settings-compose-forward-inline = Texto da mensagem incorporado
settings-compose-forward-attachment = Mensagem original como anexo .eml
settings-compose-saving = A guardar preferência de composição…
settings-compose-saved = Preferência de composição guardada
settings-ident-organization = Organização
settings-ident-auto-bcc = Bcc automático
settings-ident-auto-bcc-help = Adicione até 20 endereços em Bcc ao enviar com esta identidade. Separe os endereços por vírgulas.
settings-ident-pgp-key = Chave OpenPGP
settings-ident-pgp-none = Utilizar a chave predefinida
settings-ident-pgp-unavailable = Chave guardada indisponível — escolha outra chave
settings-ident-pgp-help = Escolha uma das suas chaves de assinatura OpenPGP existentes. O material privado permanece no cofre de chaves.
settings-ident-error-optional = Verifique os endereços de resposta e Bcc automático, a organização e a chave selecionada.
settings-compose-open-tracking = Registar aberturas das mensagens por predefinição
settings-compose-open-tracking-help = Adiciona uma imagem de rastreio às mensagens formatadas elegíveis. As aberturas dependem do carregamento de imagens pelo destinatário e não comprovam a leitura. O administrador pode desativar o rastreio ou bloquear esta predefinição.
settings-compose-open-tracking-inherit = Usar a predefinição de rastreio herdada

settings-reply-images = Imagens em respostas e reencaminhamentos
settings-reply-images-ask = Perguntar sempre
settings-reply-images-allow = Incluir sempre
settings-reply-images-trusted = Incluir para domínios fidedignos, perguntar nos restantes
settings-reply-images-deny = Nunca incluir
settings-reply-images-help = Escolha se uma resposta ou reencaminhamento leva as imagens da mensagem original. As imagens incluídas são copiadas para o rascunho como anexos.
settings-reply-image-domains = Domínios de remetentes fidedignos para imagens
settings-reply-image-domains-help = Introduza até 200 domínios exatos de remetentes, um por linha. Usado quando a escolha acima é domínios fidedignos.
settings-reply-image-domains-save = Guardar domínios de imagens fidedignos

settings-ident-group-basics = Essencial
settings-ident-group-replies = Tratamento de respostas
settings-ident-group-signature = Assinatura
settings-ident-group-sending = Opções de envio
settings-ident-name-required = Indique um nome a apresentar.
settings-ident-email-invalid = Indique um endereço de correio válido, como nome@exemplo.org.
settings-ident-email-duplicate = Já tem uma identidade com este endereço.
settings-ident-replyto-invalid = Indique um endereço de correio válido ou deixe vazio.
settings-ident-replyto-help = As respostas às mensagens enviadas desta identidade seguem para este endereço em vez do endereço do remetente.
settings-ident-bcc-invalid = Verifique a lista de Bcc: use endereços válidos separados por vírgulas, no máximo 20.
settings-ident-delete-title = Eliminar a identidade { $email }?
settings-ident-delete-body = Deixará de poder enviar a partir desta identidade. Os rascunhos e as mensagens enviadas não são afetados.
settings-ident-empty = Ainda não tem identidades. Adicione uma para escolher o nome, o endereço e a assinatura ao escrever.
settings-sig-delete-title = Eliminar a assinatura { $name }?
settings-sig-delete-body = As identidades que a usam passam a usar a assinatura da conta. As mensagens já enviadas não são afetadas.
settings-sig-deleted = Assinatura eliminada.
settings-reply-from = Responder a partir de
settings-reply-from-match = O endereço para o qual a mensagem foi enviada
settings-reply-from-default = Sempre a minha identidade predefinida
settings-reply-from-ask = Perguntar quando várias identidades correspondem
settings-reply-from-keep = Manter a identidade já selecionada
settings-reply-from-help = Ao responder ou reencaminhar, escolha que identidade é usada. Se nenhuma identidade corresponder ao endereço para o qual a mensagem foi enviada, é usada a identidade predefinida. Endereços com mais, como nome+etiqueta@exemplo.org, correspondem a nome@exemplo.org.
settings-reply-from-headers = Cabeçalhos que escolhem a identidade
settings-reply-from-headers-help = Um nome de cabeçalho por linha, tentados por esta ordem: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc. Um cabeçalho que não esteja na lista não é lido.
settings-reply-from-headers-invalid = Use apenas estes nomes, um por linha: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc.
settings-reply-from-headers-save = Guardar ordem dos cabeçalhos

# Identidades: remetente predefinido e variantes
settings-ident-default-badge = Predefinida
settings-ident-make-default = Tornar predefinida
settings-ident-default-set = { $email } é agora a sua identidade predefinida.
settings-ident-create-variant = Criar variante
settings-ident-variant-count = { $count } { $count ->
        [one] variante
       *[other] variantes
    }
settings-ident-inherits = Usa { $base } para: { $fields }
settings-ident-field-replyTo = responder para
settings-ident-field-autoBcc = Bcc automático
settings-ident-field-organization = organização
settings-ident-field-pgpKeyId = chave OpenPGP
settings-ident-field-signatureName = assinatura
settings-ident-delete-default-body = Esta é a sua identidade predefinida. A identidade mais antiga que restar passa a ser a predefinida. Deixará de poder enviar a partir desta identidade. Os rascunhos e as mensagens enviadas não são afetados.
settings-ident-variants-choice-title = Eliminar { $email }?
settings-ident-variants-choice-body = Esta identidade tem { $count } { $count ->
        [one] variante
       *[other] variantes
    }. Elimine { $count ->
        [one] a variante
       *[other] as variantes
    } também ou mantenha { $count ->
        [one] a variante
       *[other] as variantes
    } como identidades separadas. Uma variante mantida copia as definições que herdava desta identidade.
settings-ident-delete-with-variants = Eliminar identidade e variantes
settings-ident-delete-keep-variants = Eliminar identidade, manter variantes
settings-ident-new-variant = Nova variante
settings-ident-edit-variant-title = Editar variante
settings-ident-variant-intro = Uma variante de { $base }. Deixe um campo vazio para usar o valor dessa identidade.
settings-ident-label-label = Etiqueta da variante
settings-ident-label-required = Indique uma etiqueta para esta variante, como Newsletters.
settings-ident-inherit-hint = Vazio: usa { $value } da identidade base.
settings-ident-inherit-none = nada

settings-check-policy-allow = Enviar sem perguntar
settings-check-policy-warn = Perguntar sempre
settings-check-policy-warn-remember = Perguntar, e deixar-me deixar de perguntar
settings-check-policy-deny = Bloquear o envio
settings-check-invalid = Endereços de destinatários inválidos
settings-check-attachment = Anexo mencionado mas em falta
settings-check-subject = Assunto vazio
settings-check-help = O que fazer quando a verificação encontra um problema. Perguntar oferece sempre Enviar mesmo assim; só Bloquear o envio impede uma mensagem.
settings-external-warn-remember = Perguntar, e deixar-me deixar de perguntar
settings-external-deny = Bloquear o envio
settings-auto-chip = Concluir um destinatário quando escrevo um espaço, vírgula ou ponto e vírgula
settings-auto-chip-help = Um endereço válido torna-se um destinatário concluído e o separador é acrescentado por si.
settings-recipient-separator = Separador de destinatários
settings-recipient-separator-comma = Vírgula
settings-recipient-separator-semicolon = Ponto e vírgula
settings-header-collapse = Cabeçalho da mensagem (Para, Cc, Assunto)
settings-header-collapse-expanded = Mostrar sempre
settings-header-collapse-collapsed = Recolher numa linha de resumo
settings-header-collapse-auto = Recolher enquanto escrevo o corpo
settings-header-collapse-help = Recolhido, o cabeçalho mostra uma linha como Para: Ana +2 e abre ao clicar ou quando um campo precisa de atenção.
settings-header-auto-collapse = Recolher o cabeçalho depois de escrever (segundos)
settings-header-auto-collapse-help = Quando o corpo tem o foco há este número de segundos e o cabeçalho tem destinatário e assunto, recolhe para a linha de resumo. 0 desativa.
settings-retention-title = Retenção

settings-folder-icon-camera = Câmara
settings-folder-icon-music = Música
settings-folder-icon-film = Filme
settings-folder-icon-lightbulb = Ideia
settings-folder-icon-rocket = Foguetão
settings-folder-icon-trophy = Troféu
settings-folder-icon-leaf = Folha
settings-folder-icon-globe = Globo
settings-folder-icon-cloud = Nuvem
settings-folder-icon-bookmark = Marcador
settings-folder-icon-wallet = Carteira
settings-folder-icon-medical = Saúde
settings-folder-icon-bell = Sino
settings-folder-icon-key = Chave
settings-folder-icon-receipt = Recibo
settings-folder-icon-cart = Carrinho de compras
settings-folder-icon-package = Encomenda
settings-folder-icon-wrench = Ferramentas
settings-folder-icon-chart = Gráfico
settings-folder-icon-team = Equipa
settings-folder-icon-store = Loja
settings-folder-icon-office = Escritório
settings-folder-icon-laptop = Portátil
settings-folder-icon-crown = Coroa
settings-folder-icon-family = Família
settings-folder-icon-group-general = Geral
settings-folder-icon-group-mail = Correio
settings-folder-icon-group-work = Trabalho e empresas
settings-folder-icon-group-finance = Finanças e banca
settings-folder-icon-group-travel = Viagens e casa
settings-folder-icon-group-personal = Pessoal e lazer
settings-folder-icon-group-tech = Tecnologia e ferramentas
settings-folder-icon-search-label = Pesquisar ícones
settings-folder-icon-no-match = Nenhum ícone corresponde
settings-folders-list-card = Lista e ordem das pastas
settings-shortcuts-search = Pesquisar atalhos

# Message badges (Message display)
settings-message-badges = Emblemas da mensagem
settings-message-badges-help = Escolha os emblemas que aparecem no cabeçalho de uma mensagem aberta. As marcas de prioridade definem-se em Pastas e barra lateral. Também pode clicar num emblema com o botão direito para o ocultar.
settings-badge-auth = Autenticação (DMARC)
settings-badge-auth-help = O resultado DMARC; abre os detalhes de segurança completos.
settings-badge-spam = Pontuação de spam
settings-badge-spam-help = A pontuação que o servidor recetor escreveu nos cabeçalhos da mensagem.
settings-badge-sanitized = HTML higienizado
settings-badge-sanitized-help = O que o higienizador de HTML fez à mensagem. Só quando relevante mostra-o quando algo foi bloqueado.
settings-badge-folder = Pasta
settings-badge-folder-help = Onde a mensagem está guardada. Só quando relevante mostra-o para Lixo e Reciclagem.
settings-badge-list = Lista de correio
settings-badge-list-help = A lista de correio de onde veio a mensagem; abre os detalhes da subscrição e as ações. Só quando relevante mostra-a quando continua a chegar correio depois de cancelar a subscrição.
settings-badge-mode-always = Sempre
settings-badge-mode-notable = Só quando relevante
settings-badge-mode-never = Nunca
settings-badge-density = Tamanho dos emblemas
settings-badge-density-help = Altura e espaçamento compactos ou confortáveis em todos os emblemas.
settings-badge-density-compact = Compacto
settings-badge-density-comfortable = Confortável
settings-badge-labels = Etiquetas dos emblemas
settings-badge-labels-help = Ícone com texto, ou só o ícone (o texto completo fica na dica e para leitores de ecrã).
settings-badge-labels-text = Ícone e texto
settings-badge-labels-icon = Só ícone

settings-folders-hide-empty = Ocultar pastas vazias na barra lateral
settings-folders-hide-empty-help = As pastas reaparecem quando contêm mensagens. A Caixa de entrada, as pastas de pesquisa, as pastas com contagens desconhecidas e as pastas ascendentes de pastas visíveis continuam disponíveis. Pode alterar cada pasta em Propriedades, Apresentação; todas permanecem nesta lista.

cache-keepIndefinitely = Manter indefinidamente o correio em cache
cache-keepIndefinitely-help = Desativado por predefinição. Mantém cópias encriptadas neste navegador entre recarregamentos, sem prazo de validade. As mensagens continuam a ser atualizadas online. Os limites de entradas e de bytes continuam a aplicar-se. Desativar esta opção ou limpar o correio em cache remove as cópias guardadas. A limpeza dos dados do navegador também as pode remover. Os anexos não são transferidos para utilização offline.
cache-help-durable = Mantém as pastas e mensagens visitadas recentemente prontas a abrir. Por predefinição, as cópias ficam na memória deste separador. Ative o armazenamento indefinido para manter cópias encriptadas entre recarregamentos. O pré-carregamento nunca marca correio como lido nem carrega imagens remotas.

settings-folder-colour = Cor da pasta
settings-folders-colour = Cor predefinida das pastas
settings-folders-colour-help = Define a cor dos ícones e nomes das pastas. Edite uma pasta para lhe atribuir uma cor própria.

settings-notif-view-enabled = Ativar a vista Notificações
settings-notif-view-sidebar = Mostrar Notificações na barra lateral
settings-notif-view-help = Controla a vista do centro de notificações. Os avisos de segurança, de correio e do navegador mantêm as suas próprias definições.

settings-badge-importance = Importância
settings-badge-importance-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-follow-up = Seguimento
settings-badge-follow-up-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-snooze = Adiar
settings-badge-snooze-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-receipts = Recibos de leitura
settings-badge-receipts-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-delivery = Estado de entrega
settings-badge-delivery-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-dates = Datas da mensagem
settings-badge-dates-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-sensitivity = Sensibilidade
settings-badge-sensitivity-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-reply-by = Prazo de resposta
settings-badge-reply-by-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-expires = Validade
settings-badge-expires-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.
settings-badge-supersedes = Mensagens substituídas
settings-badge-supersedes-help = Escolha sempre, apenas quando relevante ou nunca. Realça valores invulgares, lembretes ativos, recibos, eventos de entrega ou prazos próximos. Os dados da mensagem são mantidos.

settings-shortcuts-activation-toast = Mostrar avisos de atalhos de teclado
settings-shortcuts-activation-toast-help = Mostra brevemente a ação e as teclas do atalho utilizado. Confirma a ativação, não a conclusão. Escrever, clicar em menus e manter teclas premidas não produz avisos. Desativado por predefinição.
settings-shortcut-activated = Atalho: { $action } ({ $keys })

settings-permissions-push-worker-error = Não foi possível iniciar o serviço em segundo plano. Recarregue a aplicação e tente novamente.
settings-permissions-push-server-error = O servidor não conseguiu registar as notificações em segundo plano. Verifique as definições da conta e tente novamente.
settings-permissions-push-browser-error = O navegador não conseguiu criar a subscrição push. Verifique as permissões do site, a compatibilidade e o acesso à rede.
settings-permissions-push-unlinked = Este navegador tem uma subscrição push ainda não associada a esta conta.

cache-prefetchEnabled-help = Preparar as próximas pastas antes de as abrir. Ativado por predefinição; requer a cache da sessão.
cache-hoverEnabled-help = Prepara uma pasta quando o ponteiro permanece sobre ela, após o atraso abaixo. Requer pré-carregamento.
cache-focusEnabled-help = Prepara uma pasta quando recebe foco pelo teclado, após o atraso abaixo. Requer pré-carregamento.
cache-dwellMs-help = Tempo que o ponteiro ou foco deve permanecer numa pasta antes de iniciar o pré-carregamento.
cache-idleEnabled-help = Prepara pastas próximas quando não está a interagir com a aplicação. Requer pré-carregamento.
cache-idleDelayMs-help = Tempo de espera após a última interação antes do pré-carregamento em inatividade.
cache-maxConcurrency-help = Máximo de pedidos em segundo plano em simultâneo. Valores inferiores reduzem o tráfego e a carga do servidor.
cache-maxQueued-help = Máximo de tarefas de pré-carregamento em espera. As tarefas excedentes são descartadas; as já iniciadas continuam.
cache-preloadMessages-help = Obtém também o conteúdo das mensagens antecipadamente. Ativado por predefinição; utiliza mais dados e cache. As exclusões e limites continuam a aplicar-se.

settings-badge-auth-sent = Autenticação nas mensagens enviadas
settings-badge-spam-sent = Pontuações de spam nas mensagens enviadas
settings-badge-sent-help = As mensagens enviadas normalmente não têm resultados de autenticação ou spam do destinatário. Escolha a sua visibilidade em Enviados.

settings-offline-enabled = Acesso offline
settings-offline-enabled-help = Guarde neste dispositivo cópias encriptadas de mensagens, calendários, tarefas, notas e contactos em cache. Apenas o conteúdo guardado está disponível offline; as alterações aguardam uma ligação verificada.

settings-offline-usage = Em cache: { $size } em { $count } itens · Protegido: { $protected }
settings-offline-storage-error = Não foi possível aceder ao armazenamento encriptado. Verifique as permissões de armazenamento do navegador.

settings-sync-headers-window = Período de cabeçalhos offline
settings-sync-headers-window-help = Sincroniza cabeçalhos recentes dentro do limite de armazenamento encriptado. O correio antigo continua disponível online.
settings-sync-bodies = Conteúdo das mensagens
settings-sync-bodies-help = Obtém o conteúdo ao abrir ou antecipadamente para leitura offline.
settings-sync-attachments = Anexos
settings-sync-attachments-help = Guarda ficheiros abertos ou pré-carrega imagens incorporadas ou anexos permitidos até 10 MiB cada. Nunca aceita avisos automaticamente.
settings-sync-option-30 = 30 dias
settings-sync-option-90 = 90 dias
settings-sync-option-365 = 365 dias
settings-sync-option-all = Todo o correio disponível
settings-sync-option-on-demand = Ao abrir
settings-sync-option-prefetch = Pré-carregar para uso offline
settings-sync-option-inline = Imagens incorporadas
settings-sync-option-all-attachments = Todos os anexos permitidos

settings-row-actions-custom-title = Disposição das ações rápidas
settings-row-actions-custom-help = Escolha as ações rápidas, organize a ordem ou coloque-as em Mais. As ações ocultas continuam disponíveis no menu de contexto da mensagem.
settings-row-action-up = Mover { $name } para cima
settings-row-action-down = Mover { $name } para baixo

settings-permissions-push-account-help = Escolha a caixa de correio a configurar. A permissão do navegador é partilhada, mas o registo e a remoção aplicam-se apenas à conta selecionada.

cache-preloadHeaders = Pré-carregar cabeçalhos das mensagens
cache-preloadHeaders-help = Obter destinatários, endereços de entrega, datas e cabeçalhos de resposta com as listas.

settings-folder-icon-stethoscope = Estetoscópio
settings-folder-icon-pill = Medicamentos
settings-folder-icon-hospital = Hospital
settings-folder-icon-heartbeat = Ritmo cardíaco
settings-folder-icon-firstAid = Primeiros socorros
settings-folder-icon-tooth = Saúde dentária
settings-folder-icon-clipboard = Prancheta
settings-folder-icon-presentation = Apresentações
settings-folder-icon-hardHat = Construção
settings-folder-icon-handshake = Parcerias
settings-folder-icon-gamepad = Videojogos
settings-folder-icon-bicycle = Ciclismo
settings-folder-icon-dumbbell = Exercício físico
settings-folder-icon-guitar = Guitarra
settings-folder-icon-scissors = Artesanato e costura
settings-folder-icon-ball = Desporto
settings-folder-icon-microscope = Investigação
settings-folder-icon-flask = Laboratório
settings-folder-icon-atom = Física
settings-folder-icon-ruler = Design e medidas
settings-folder-icon-creditCard = Cartões bancários
settings-folder-icon-coins = Poupanças e pagamentos
settings-folder-icon-piggyBank = Poupanças
settings-folder-icon-calculator = Contabilidade
settings-folder-icon-basket = Supermercado
settings-folder-icon-barcode = Encomendas e inventário
settings-folder-icon-truck = Entregas
settings-folder-icon-coupon = Ofertas e cupões
settings-folder-icon-scales = Assuntos jurídicos
settings-folder-icon-stamp = Documentos oficiais
settings-folder-icon-certificate = Certificados
settings-folder-icon-ballot = Serviços públicos e votação
settings-folder-icon-passport = Passaportes e vistos
settings-folder-icon-paw = Animais de estimação
settings-folder-icon-cat = Gatos
settings-folder-icon-dog = Cães
settings-folder-icon-flower = Jardinagem
settings-folder-icon-tree = Natureza
settings-folder-icon-tent = Campismo
settings-folder-icon-planet = Espaço
settings-folder-icon-dice = Jogos de tabuleiro
settings-folder-icon-puzzle = Puzzles
settings-folder-icon-car = Condução
settings-folder-icon-boat = Navegação à vela
settings-folder-icon-terminal = Terminal
settings-folder-icon-database = Base de dados
settings-folder-icon-code = Programação
settings-folder-icon-chip = Eletrónica
settings-folder-icon-network = Redes
settings-folder-icon-usb = Armazenamento e USB
settings-folder-icon-bug = Erros e testes
settings-folder-icon-phone = Telefone
settings-folder-icon-smartphone = Serviços móveis
settings-folder-icon-antenna = Telecomunicações
settings-folder-icon-satellite = Serviços por satélite
settings-folder-icon-router = Internet e banda larga
settings-folder-icon-headset = Apoio ao cliente
settings-folder-icon-kanban = Projetos e planeamento
settings-folder-icon-target = Objetivos
settings-folder-icon-milestone = Marcos
settings-folder-icon-shapes = Formas
settings-folder-icon-personAdd = Novo contacto
settings-folder-icon-teamAdd = Nova equipa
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
settings-folder-icon-group-partners = Parceiros e contactos
settings-folder-icon-group-administration = Governo e administração
settings-folder-icon-group-shopping = Compras e entregas
settings-folder-icon-group-health = Saúde e medicina
settings-folder-icon-group-education = Educação e investigação
settings-folder-icon-group-hobbies = Passatempos e desporto
settings-folder-icon-group-family = Família e animais
settings-folder-icon-group-platforms = Plataformas
settings-folder-icon-group-telecom = Telecomunicações e apoio

settings-signature-position = Posição da assinatura
settings-signature-position-help = Por predefinição, coloca a assinatura após o seu texto e antes das mensagens citadas. Nas mensagens novas, fica no fim.
settings-signature-position-own = Após o meu texto, antes das mensagens citadas
settings-signature-position-end = Fim da mensagem completa

# Sign-in mail summary
settings-alert-loginSummary-title = Correio desde a última consulta
settings-alert-notifications-login-summary-enabled = Resumo de correio ao iniciar sessão
settings-alert-help-notifications-login-summary-enabled = Mostra novas mensagens desde a última consulta concluída. A primeira consulta cria uma referência sem aviso.
settings-alert-notifications-login-summary-inbox = Incluir Caixa de entrada
settings-alert-help-notifications-login-summary-inbox = Conta as mensagens recebidas na Caixa de entrada desde a consulta anterior.
settings-alert-notifications-login-summary-spam = Incluir Spam
settings-alert-help-notifications-login-summary-spam = Inclui uma contagem de Spam, independente dos alertas de spam em tempo real.
settings-alert-notifications-login-summary-unread-only = Contar apenas mensagens não lidas
settings-alert-help-notifications-login-summary-unread-only = Exclui mensagens já marcadas como lidas.
settings-alert-notifications-login-summary-linked-accounts = Incluir caixas associadas
settings-alert-help-notifications-login-summary-linked-accounts = Consulta também as caixas associadas, respeitando as preferências e políticas de cada uma.
settings-alert-notifications-login-summary-quiet-hours = Respeitar horas de silêncio
settings-alert-help-notifications-login-summary-quiet-hours = Oculta o resumo durante as horas de silêncio. A consulta continua a ser registada.
settings-alert-notifications-login-summary-show-empty = Mostrar resumo vazio
settings-alert-help-notifications-login-summary-show-empty = Mostra o resumo mesmo sem novas mensagens.
settings-alert-notifications-login-summary-duration-seconds = Duração do resumo (segundos)
settings-alert-help-notifications-login-summary-duration-seconds = Segundos de apresentação; passar o rato ou focar pausa o fecho.
settings-alert-notifications-login-summary-minimum-away-minutes = Ausência mínima (minutos)
settings-alert-help-notifications-login-summary-minimum-away-minutes = Omite o resumo após recarregamentos breves. Zero permite cada regresso.
settings-alert-notifications-login-summary-lookback-days = Período máximo (dias)
settings-alert-help-notifications-login-summary-lookback-days = Número máximo de dias a contar após uma ausência prolongada.

settings-folders-user-section-collapsible = Permitir recolher Pastas do utilizador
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

settings-alert-notifications-incoming-toast = Novo e-mail de toast

settings-alert-help-notifications-incoming-toast = Mostre um alerta no aplicativo quando o e-mail correspondente chega.

settings-alert-notifications-incoming-native = Notificação de novo e-mail

settings-alert-help-notifications-incoming-native = Use notificações do navegador ou do sistema operacional. permissão do navegador é necessária.

settings-alert-notifications-incoming-tab = Piscar o separador do navegador

settings-alert-help-notifications-incoming-tab = O título do separador alterna até o selecionar ou o aviso expirar. Com a redução de movimento, o indicador fica estático.

settings-alert-notifications-incoming-highlight = Avaliação de mensagens chegadas

settings-alert-help-notifications-incoming-highlight = Breve enfatizar as linhas recém-receptadas sem mudar a seleção.

settings-alert-notifications-incoming-foreground = Notificações nativas enquanto focadas

settings-alert-help-notifications-incoming-foreground = Também exibe alertas nativas enquanto esta janela é usada.

settings-alert-notifications-incoming-include-junk = Permitir alertas de spam

settings-alert-help-notifications-incoming-include-junk = O spam é mutado a menos que isso seja ativado. as regras de alcance e de mudança de folhas ainda se aplicam.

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

settings-alert-help-notifications-toasts-enabled = Mostra notificações temporárias na aplicação. Os indicadores de progresso e as opções para anular continuam disponíveis.

settings-alert-notifications-toasts-success = Confirmações

settings-alert-help-notifications-toasts-success = Mostra confirmações de sucesso.

settings-alert-notifications-toasts-info = Informações

settings-alert-help-notifications-toasts-info = Mostra notificações informativas.

settings-alert-notifications-toasts-warning = Avisos

settings-alert-help-notifications-toasts-warning = Mostra avisos temporários.

settings-alert-notifications-toasts-error = Erros

settings-alert-help-notifications-toasts-error = Mostra notificações de erro temporárias. Os erros continuam visíveis nos ecrãs correspondentes.

settings-alert-notifications-toasts-duration-seconds = Duração da notificação

settings-alert-help-notifications-toasts-duration-seconds = Duração predefinida das notificações normais, em segundos. As ações temporizadas mantêm os seus próprios prazos.

settings-alert-notifications-toasts-limit = Limite de notificações visíveis

settings-alert-help-notifications-toasts-limit = Número máximo de notificações normais visíveis em simultâneo (1–8).

settings-alert-notifications-toasts-swipe = SUBE para desistir

settings-alert-help-notifications-toasts-swipe = Permite dispensar notificações com um gesto horizontal do dedo ou da caneta.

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

settings-storage-request = Pedir armazenamento persistente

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

settings-mailing-lists-manage = Gerir

settings-mailing-lists-forget = Esquecer

settings-mailing-lists-requested = Desabonamento solicitado; o status de entrega não é verificado

settings-mailing-lists-still-receiving = Postado após a solicitação de desabonamento

settings-mailing-lists-observed = Veja no seu e-mail; o status da assinatura é inédito

settings-mailing-lists-kept = Cabeça enviado

settings-mailing-lists-subscribe = Subscribe (link fornecido pelo enviador)

cache-help-browser-storage = Mantenha as folhas visitadas e as pesquisas prontas para abrir.Listas de mensagens são criptografadas e mantidas neste navegador por 30 dias por padrão, dentro dos limites de entrada e byte.Os corpos abertos permanecem na memória de sessão, a menos que o armazenamento indefinido seja ativado.O precarregamento nunca marca mensagens leitura ou carrega imagens remotas.

cache-retention-indefinite-help = Desligue por padrão. Mantenha os corpos de mensagem abertos em armazenamento de navegador criptografado sem um limite de idade. As listas salvas também ignorar seu timer de retenção enquanto seu interruptor de armazenamento separado é ativado. Desligue isso remove os corpos salvos e restaura o limite de retenção da lista. Clear cached mail remove ambos.

smart-archive-rule-save-existing = Guardar regra

settings-compose-writing-background = Fundo de escrita
settings-compose-writing-background-help = Escolha o fundo apresentado ao escrever um rascunho.
settings-compose-writing-background-theme = Seguir o tema
settings-compose-writing-background-light = Claro
settings-compose-writing-background-dark = Escuro

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
settings-compose-letter-layout = Usar layout de carta por defeito

settings-compose-letter-layout-help = Centralize novas mensagens rich text numa tabela que caiba em ecrãs mais pequenos. O texto simples permanece inalterado.

settings-compose-letter-width = Largura máxima da letra (px)

settings-compose-letter-width-help = Escolha uma largura de 320 a 960 pixéis. O padrão é 600.

settings-kbd-action-closeAllTabs = Feche todas as guias do espaço de trabalho

settings-kbd-action-closeOtherTabs = Fechar outros separadores do espaço de trabalho

settings-kbd-action-closeTab = Fechar separador do espaço de trabalho atual

settings-reply-all-exclude-own = Apagar os meus endereços de Responder a todos

settings-reply-all-exclude-own-help = Deixe de fora este endereço de caixa de correio, as suas identidades de envio guardadas e os seus alias positivos ao responder a todos.
settings-mail-feature-showRibbonSidebarCompose = Mostrar «Escrever» na barra lateral no modo de friso
settings-mail-feature-showRibbonSidebarCompose-help = Adiciona um botão à barra lateral sem alterar o friso.
settings-mail-feature-showRibbonSidebarCreateFolder = Mostrar «Criar pasta» na barra lateral no modo de friso
settings-mail-feature-showRibbonSidebarCreateFolder-help = Adiciona um botão à barra lateral sem alterar o friso.
settings-mail-feature-showRibbonSidebarSettings = Mostrar «Definições» na barra lateral no modo de friso
settings-mail-feature-showRibbonSidebarSettings-help = Adiciona um botão à barra lateral sem alterar o friso.
settings-mail-feature-showRibbonSidebarLogout = Mostrar «Terminar sessão» na barra lateral no modo de friso
settings-mail-feature-showRibbonSidebarLogout-help = Adiciona um botão à barra lateral sem alterar o friso.

settings-shortcuts-record = Gravar atalho
settings-shortcuts-listening = Prima as teclas do atalho. Esc cancela a gravação.
settings-shortcuts-preset = Usar predefinição
settings-shortcuts-disabled = Desativar atalho
settings-shortcuts-unassigned = Não atribuído
settings-shortcuts-conflict-with = Também utilizado para { $actions }.
settings-recipient-autocomplete = Preenchimento automático de destinatários
settings-recipient-autocomplete-help = Mostrar sugestões ao escrever em Para, Cc e Bcc.
settings-suggest-sent-recipients = Incluir destinatários recentes
settings-suggest-sent-recipients-help = Usar endereços de Enviados. Desativar apaga as sugestões recentes e mantém os contactos guardados.
