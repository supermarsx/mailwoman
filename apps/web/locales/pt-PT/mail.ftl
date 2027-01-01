# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: mail. Source: ../en/mail.ftl

# -- Mailbox shell -----------------------------------------------------------
mail-brand = Mailwoman
mail-nav-settings = Definições
mail-compose = Escrever
mail-nav-mailboxes = Caixas de correio
mail-nav-attachments = Anexos
mail-nav-events = Eventos
mail-events-upcoming = Só os próximos
mail-events-filter = Filtro de eventos
mail-nav-outbox = Caixa de saída
mail-nav-sharing = Partilhar pasta
mail-nav-apps = Aplicações
mail-logout = Terminar sessão
mail-offline = Offline
mail-module-loading = A carregar { $module }…

# -- Search ------------------------------------------------------------------
mail-search = Pesquisar
mail-show-list-chrome = Mostrar pesquisa e ações
mail-search-label = Pesquisar correio
mail-search-placeholder = Pesquisar correio — from:alice subject:fatura larger:1mb
mail-search-clear = Limpar

# -- Message list ------------------------------------------------------------
mail-list-label = Mensagens
mail-loading = A carregar mensagens…
mail-loading-more = A carregar mensagens mais antigas…
mail-empty = Sem mensagens
mail-unknown-sender = (remetente desconhecido)
mail-no-subject = (sem assunto)
mail-pinned = Afixada
mail-has-attachment = Tem anexo
mail-event-state-invitation = Convite
mail-event-state-updated = Atualizado
mail-event-state-cancelled = Cancelado
mail-event-state-reply = Resposta
mail-event-state-counter = Nova hora proposta
mail-event-state-event = Evento
mail-event-hint = { $state }, { $when }
mail-answered = Respondida
mail-forwarded = Reencaminhada
mail-unread = Não lida
mail-flagged = Sinalizada
# Announced on a selected row; the row also shows a check mark.
mail-selected = Selecionada
# Announced row summary for screen readers (position within the whole list).
mail-row-position = Mensagem { $pos } de { $total }

# -- Conversation threading (W2) ---------------------------------------------
mail-thread-count = { $count ->
    [one] { $count } mensagem
   *[other] { $count } mensagens
}
mail-thread-expand = Expandir conversa, { $count ->
    [one] { $count } mensagem
   *[other] { $count } mensagens
}
mail-thread-collapse = Fechar conversa, { $count ->
    [one] { $count } mensagem
   *[other] { $count } mensagens
}

# -- View options / reading pane (W3) ----------------------------------------
mail-view-options = Opções de vista
mail-reading-pane = Painel de leitura
mail-reading-pane-right = À direita
mail-reading-pane-bottom = Em baixo
mail-reading-pane-off = Desativado

# -- Selection and bulk actions (the list toolbar while messages are selected) --
mail-bulk-label = Mensagens selecionadas
mail-bulk-count = { $count } selecionadas
mail-mark-read = Marcar como lida
mail-mark-unread = Marcar como não lida
# Sets the message's IMAP flag (\Flagged). Not the same as a follow-up reminder.
mail-flag-message = Sinalizar
mail-unflag-message = Remover sinalização
mail-move-to = Mover para pasta
mail-move-to-placeholder = Mover para…
mail-select-all = Selecionar tudo
mail-clear-selection = Limpar seleção

# -- Inbox tabs --------------------------------------------------------------
mail-inbox-filter = Filtro da caixa de entrada
mail-inbox-focused = Destaques
mail-inbox-other = Outras

# -- Sub-tab strip -----------------------------------------------------------
mail-subtabs-label = Separadores abertos
mail-subtab-pin = Afixar { $title }
mail-subtab-unpin = Desafixar { $title }
mail-subtab-tearoff = Abrir { $title } numa nova janela
mail-subtab-close = Fechar { $title }

# -- Per-row actions ---------------------------------------------------------
mail-pin = Afixar
mail-unpin = Desafixar
mail-snooze = Adiar
mail-snooze-menu = Adiar até
mail-snooze-later = Mais logo
mail-snooze-tomorrow = Amanhã
mail-snooze-next-week = Próxima semana
mail-unsnooze = Cancelar adiamento
mail-label = Etiqueta
mail-labels-menu = Etiquetas
mail-flag = Sinalizar para seguimento
mail-clear-flag = Limpar seguimento
mail-archive = Arquivar
mail-delete = Eliminar
# Opens the row's actions where they cannot be revealed by hovering (touch, phone).
mail-row-actions-expand = Mostrar mais ações
mail-more-actions = Mais ações

# -- Reader ------------------------------------------------------------------
mail-reader-label = Mensagem
mail-reader-empty = Selecione uma mensagem para a ler
# A mensagem aberta mudou noutro lado (t39): o leitor mantém a cópia e avisa.
mail-remote-moved = Esta mensagem foi movida para { $folder } noutro dispositivo ou aplicação. Continua a ler a cópia que abriu.
mail-remote-moved-unknown = Esta mensagem foi movida noutro dispositivo ou aplicação. Continua a ler a cópia que abriu.
mail-remote-deleted = Esta mensagem foi eliminada noutro dispositivo ou aplicação. Pode continuar a ler esta cópia até a fechar.
mail-remote-dismiss = Fechar aviso
mail-back = Voltar
mail-reader-from = De: { $addr }
mail-reader-to = Para: { $addr }
mail-reader-cc = Cc: { $addr }
mail-reader-actions = Ações da mensagem
mail-reply = Responder
mail-reply-all = Responder a todos
mail-reply-draft = Resposta em curso
mail-related-reply-drafts = Rascunhos de respostas relacionadas
mail-reply-draft-activity = Atividade
mail-reply-draft-open = Abrir rascunho
mail-draft-load-failed = Não foi possível abrir o rascunho. Tente novamente.
mail-forward = Reencaminhar
mail-reply-failed = Não foi possível preparar a mensagem. Tente novamente.
mail-reply-unthreaded = Não foi possível ler o ID da mensagem original. Esta resposta não ficará na mesma conversa.
mail-reply-images-omitted =
    { $count ->
        [one] Não foi possível incluir uma imagem na resposta.
       *[other] Não foi possível incluir { $count } imagens na resposta.
    }
mail-spam = Spam
mail-export = Exportar
mail-export-forbidden = O administrador desativou a exportação de mensagens para esta conta.
mail-export-open-failed = Não foi possível abrir as opções de exportação. Feche um separador e tente novamente.
mail-headers-title = Cabeçalhos originais da mensagem
mail-headers-action-help = Ver os cabeçalhos originais da mensagem, incluindo os detalhes de entrega e autenticação.
mail-headers-help = Cabeçalhos originais da mensagem. As linhas dobradas são preservadas; apenas os cabeçalhos são apresentados aqui.
mail-headers-loading = A carregar os cabeçalhos da mensagem…
mail-headers-failed = Não foi possível carregar os cabeçalhos da mensagem. Verifique a ligação e tente novamente.
mail-headers-copy = Copiar cabeçalhos
mail-headers-copied = Cabeçalhos copiados.
mail-headers-copy-failed = Não foi possível copiar os cabeçalhos. Selecione o texto para o copiar manualmente.
mail-sweep-sender = Limpar este remetente
mail-message-body = Corpo da mensagem
mail-no-content = Sem conteúdo
mail-sanitizing = A limpar o conteúdo…
mail-attachments = Anexos
mail-attachment-unnamed = (sem nome)
mail-attachment-open = Anexo { $name }
mail-attachment-close = Fechar anexo
mail-attachment-loading = A carregar anexo…
mail-attachment-failed = Não foi possível transferir este anexo. Tente novamente quando houver ligação.
mail-native-file-read-failed = Não foi possível ler um ou mais ficheiros da outra aplicação.

# -- Reader: decrypt ---------------------------------------------------------
mail-encrypted-region = Mensagem encriptada
mail-encrypted-note = Esta mensagem está encriptada ponto a ponto. Desbloqueie-a neste dispositivo para a ler.
mail-key-passphrase = Frase-passe da chave
mail-decrypt = Desencriptar
mail-decrypting = A desencriptar…
mail-decrypt-no-key = Não há nenhuma chave privada disponível para desencriptar esta mensagem.
mail-decrypt-failed = Falha ao desencriptar

# -- Reply and forward: text written into the outgoing message --------------
# The line above the quoted original of a reply.
mail-quote-attribution = Em { $date }, { $name } escreveu:
mail-quote-attribution-undated = { $name } escreveu:
mail-quote-gmail-attribution = Em { $date } às { $time }, { $name } escreveu:
mail-quote-apple-mail-attribution = Em { $date }, às { $time }, { $name } escreveu:
mail-quote-thunderbird-attribution = { $name } escreveu em { $date } às { $time }:
# The header block above a forwarded original.
mail-forward-heading = ---------- Mensagem reencaminhada ----------
mail-forward-apple-mail-heading = Início da mensagem reencaminhada:
mail-forward-from = De: { $addr }
mail-forward-date = Data: { $date }
mail-forward-subject = Assunto: { $subject }
mail-forward-to = Para: { $addr }
mail-forward-cc = Cc: { $addr }

# -- Composer ----------------------------------------------------------------
mail-compose-label = Escrever mensagem
mail-compose-focus-show-controls = Mostrar controlos de composição
mail-compose-title = Nova mensagem
mail-compose-title-reply = Responder
mail-compose-title-reply-all = Responder a todos
mail-compose-title-forward = Reencaminhar
mail-compose-close = Fechar
mail-compose-from = De
mail-compose-from-default = Predefinido
mail-compose-to = Para
mail-compose-to-placeholder = Avaliação de pessoas@example.org
mail-compose-contact-suggestions = Sugestões de contactos
mail-compose-cc = Cc
mail-compose-bcc = Bcc
mail-compose-show-cc-bcc = Adicionar Cc ou Bcc
mail-compose-bcc-encrypted = Uma mensagem encriptada indica a chave de cada destinatário, pelo que um destinatário em Bcc ficaria visível para os outros. Remova os destinatários em Bcc ou desative a encriptação.
mail-compose-plaintext-confirm-title = Enviar texto desencriptado sem encriptação?
mail-compose-plaintext-confirm-body = Esta mensagem cita texto de uma mensagem encriptada. Não está definida para ser encriptada, pelo que o texto citado seria enviado sem proteção.
mail-compose-plaintext-confirm-send = Enviar sem encriptação
mail-compose-plaintext-confirm-cancel = Voltar
mail-compose-subject = Assunto
mail-compose-body = Corpo
mail-compose-attachments = Anexos
mail-compose-remove-attachment = Remover { $name }
mail-compose-attach-nextcloud = Anexar do Nextcloud
mail-compose-close-nextcloud = Fechar Nextcloud
# New-file blob upload (attach a local file from this device)
mail-compose-attach-file = Anexar um ficheiro
mail-compose-uploading = A carregar…
mail-compose-upload-unavailable = O carregamento de ficheiros não está disponível neste momento.
mail-compose-upload-failed = Não foi possível carregar { $name }.
mail-compose-upload-too-large = { $name } tem { $size } MB. O tamanho máximo de carregamento é { $max } MB.
mail-compose-send-later = Enviar mais tarde
mail-compose-cancel = Cancelar
mail-compose-send = Enviar
mail-compose-schedule = Agendar
mail-compose-sending = A enviar…
mail-compose-encrypted-subject = Mensagem encriptada
mail-compose-dlp-blocked = O envio está bloqueado por uma regra de prevenção de perda de dados (veja o aviso acima).
mail-compose-send-failed = Falha no envio
mail-compose-send-later-past = Escolha uma hora de envio no futuro ou limpe o campo para enviar já.
mail-compose-options = Opções de envio
mail-compose-request-receipt = Pedir confirmação de leitura
mail-compose-request-receipt-hint = O programa de correio do destinatário pode perguntar-lhe, enviar uma sem perguntar ou ignorar o pedido.
mail-compose-track-opens = Registar quando esta mensagem é aberta
mail-compose-track-opens-hint = É adicionada à mensagem uma imagem de 1×1 carregada a partir deste servidor. Muitos programas de correio bloqueiam imagens ou carregam-nas antecipadamente, pelo que uma abertura registada não prova que a mensagem foi lida, e a ausência de registo não prova que não foi. O destinatário não é informado.
mail-compose-image-type = Não é possível colocar { $name } no texto. Utilize uma imagem PNG, JPEG, GIF ou WebP.
# Refusals raised by the send itself. The composer stays open and shows them.
mail-send-not-signed-in = Não tem sessão iniciada.
mail-send-no-draft-folder = Esta conta não tem nenhuma pasta para guardar o rascunho.
mail-send-no-recipient = Adicione pelo menos um destinatário.
mail-send-bad-recipient = { $count ->
    [one] Isto não é um endereço de e-mail: { $addresses }
   *[other] Estes não são endereços de e-mail: { $addresses }
}
mail-send-later-past = A hora de envio não está no futuro. Nada foi enviado.
mail-send-tracking-failed = Não é possível registar aberturas neste momento, pelo que nada foi enviado. Desmarque «Registar quando esta mensagem é aberta» para enviar sem esta opção.
mail-send-draft-refused = O servidor recusou esta mensagem: { $reason }. Nada foi enviado.
mail-send-submission-refused = O servidor recusou enviar esta mensagem: { $reason }. Nada foi enviado.
# Signing-key unlock (sign-on-send)
mail-compose-sign-unlock-title = Desbloquear chave de assinatura
mail-compose-sign-unlock-note = Introduza a frase-passe da chave para assinar esta mensagem. Fica desbloqueada apenas para este editor de mensagens.
mail-compose-sign-unlock = Desbloquear
mail-compose-sign-unlocking = A desbloquear…
mail-compose-sign-no-key = Não há nenhuma chave de assinatura disponível neste dispositivo.
mail-compose-sign-unlock-failed = Não foi possível desbloquear a chave de assinatura.
mail-compose-sign-unlock-required = Desbloqueie a chave de assinatura para enviar esta mensagem assinada.

# Rich-text editor (W1)
mail-compose-format-plain = Texto simples
mail-compose-format-rich = Texto formatado
mail-compose-rt-toolbar = Formatação
mail-compose-rt-bold = Negrito
mail-compose-rt-italic = Itálico
mail-compose-rt-underline = Sublinhado
mail-compose-rt-strike = Rasurado
mail-compose-rt-bullet = Lista com marcas
mail-compose-rt-ordered = Lista numerada
mail-compose-rt-quote = Citação
mail-compose-rt-link = Ligação
mail-compose-rt-link-placeholder = https://example.org
mail-compose-rt-link-apply = Aplicar
mail-compose-rt-image = Inserir uma imagem
mail-compose-rt-rule = Linha horizontal

# Signature picker (W12)
mail-compose-signature = Assinatura
mail-compose-signature-none = Adicionar uma assinatura…
mail-compose-signature-new = Novas mensagens
mail-compose-signature-replies = Respostas
mail-editor-body-size = { $size } KiB
mail-editor-body-size-label = Tamanho do corpo
mail-editor-body-size-help = Tamanho do corpo atual em UTF-8, incluindo marcação HTML e imagens incorporadas. Os cabeçalhos da mensagem e os anexos separados não estão incluídos.

# Recall (W10)
mail-compose-recall = Recolher
mail-compose-recall-action = Recolher
mail-compose-recall-holding = Retida, a aguardar envio
mail-compose-recall-scheduled = Agendada para { $when }

# Drafts drawer (W9)
mail-compose-drafts = Rascunhos
mail-compose-drafts-empty = Sem rascunhos guardados
mail-compose-drafts-delete = Eliminar rascunho
mail-compose-drafts-no-recipient = (sem destinatário)

# -- Outbox ------------------------------------------------------------------
mail-outbox-label = Caixa de saída
mail-outbox-refresh = Atualizar
mail-outbox-empty = Nada a aguardar envio
mail-outbox-load-failed = Não foi possível verificar a caixa de saída. Verifique a ligação e tente Atualizar.
mail-outbox-unavailable = Caixa de saída indisponível. Utilize Atualizar para tentar novamente.
mail-outbox-send-now = Enviar já
mail-outbox-cancel = Cancelar
mail-outbox-scheduled = Agendada
mail-outbox-holding = Envio em breve
mail-outbox-sent = Enviada
mail-outbox-canceled = Cancelada
# A held submission is one the server will not send until the mailbox owner
# releases it here (EmailSubmission `mailwomanHold: "manual"`). $name is the
# API key's prefix, or the connected app's client id.
mail-outbox-held = Retida
mail-outbox-failed = Não enviada
mail-outbox-release = Libertar
mail-outbox-discard = Descartar
mail-outbox-held-note = Retida. Não é enviada até ser libertada.
mail-outbox-held-note-api-key = Retida — criada pela chave de API { $name }. Não é enviada até ser libertada.
mail-outbox-held-note-oauth = Retida — criada pela aplicação ligada { $name }. Não é enviada até ser libertada.
mail-outbox-origin-api-key = Criada pela chave de API { $name }
mail-outbox-origin-oauth = Criada pela aplicação ligada { $name }
mail-outbox-to = Para { $recipients }
mail-outbox-no-subject = (sem assunto)
mail-outbox-attempts = Tentativas: { $count }. Último erro: { $error }
mail-outbox-error = Erro: { $error }
mail-outbox-toast-canceled = Envio cancelado
mail-outbox-toast-discarded = Descartada. A mensagem não foi enviada.
mail-outbox-toast-sent = Enviada
mail-outbox-toast-retrying = Ainda não enviada: { $error }. Será tentada novamente.
mail-outbox-toast-failed = Não enviada: { $error }
mail-outbox-toast-not-released = Não foi possível enviar: { $error }
mail-outbox-toast-not-canceled = Não foi possível cancelar: { $error }

# -- Network status and the offline queue ------------------------------------
# Raised by the store (state/store.ts, state/slices/offline.ts) and listed by
# the notice above the message list (components/OfflineQueueNotice.tsx).
mail-net-lost = Ligação perdida — a tentar novamente…
mail-net-back = Novamente online
mail-queue-sent = { $count ->
    [one] { $count } alteração em fila enviada
   *[other] { $count } alterações em fila enviadas
}
mail-queue-failed = { $count ->
    [one] Falhou { $count } alteração em fila
   *[other] Falharam { $count } alterações em fila
}
mail-queue-notice-label = Alterações que não foi possível aplicar
mail-queue-notice-title = { $count ->
    [one] Não foi possível aplicar { $count } alteração feita offline
   *[other] Não foi possível aplicar { $count } alterações feitas offline
}
mail-queue-kind-send = Enviar «{ $subject }»
mail-queue-kind-send-untitled = Enviar uma mensagem sem assunto
mail-queue-kind-move = Mover uma mensagem
mail-queue-kind-flag = Alterar uma etiqueta ou sinalização
mail-queue-kind-draft = Guardar um rascunho
mail-queue-kind-pim = Alteração de calendário, tarefa, nota ou contacto
mail-queue-reason = Motivo: { $reason }
mail-queue-reason-unknown = O servidor não indicou o motivo.
mail-queue-retry = Tentar novamente
mail-queue-discard = Descartar
mail-queue-retry-item = Tentar novamente: { $what }
mail-queue-discard-item = Descartar: { $what }
mail-queue-discarded = Descartada. A alteração não foi aplicada.

# -- Sweep dialog ------------------------------------------------------------
mail-sweep-label = Limpar mensagens
mail-sweep-title = Limpar { $sender }
mail-sweep-all = Eliminar todas deste remetente
mail-sweep-keep-latest = Manter a mais recente, eliminar as restantes
mail-sweep-older-than = Eliminar as com mais de N dias
mail-sweep-block = Eliminar todas e bloquear este remetente
mail-sweep-days = Dias
mail-sweep-count = { $count ->
    [one] { $count } mensagem será movida para o Lixo
   *[other] { $count } mensagens serão movidas para o Lixo
}
mail-sweep-cancel = Cancelar
mail-sweep-run = Limpar { $count }
mail-sweeping = A limpar…

# -- Undo toast --------------------------------------------------------------
mail-undo-dismiss = Dispensar
mail-undo-action = Anular
mail-undo-send-cancel = Cancelar
mail-undo-failed = Não foi possível anular

# -- Toasts raised by mail actions (state/slices/mail.ts) ----------------------
mail-toast-label-added = Etiqueta adicionada
mail-toast-label-removed = Etiqueta removida
mail-toast-pinned = Mensagem «{ $target }» afixada
mail-toast-unpinned = Mensagem «{ $target }» desafixada
mail-toast-snoozed = Adiada
mail-toast-follow-up-set = Seguimento definido
mail-toast-follow-up-cleared = Seguimento limpo
mail-toast-archived = Arquivada
mail-toast-trashed = Movida para o Lixo
mail-toast-marked-spam = Marcada como spam
mail-toast-moved-to = Movida para { $folder }
mail-toast-moved = Movida para a pasta
mail-toast-archived-count = { $count } mensagens arquivadas
mail-toast-trashed-count = { $count } mensagens movidas para o Lixo
mail-toast-marked-spam-count = { $count } mensagens marcadas como spam
mail-toast-moved-count = { $count } mensagens movidas
mail-toast-moved-to-count = { $count } mensagens movidas para { $folder }
mail-toast-marked-read = { $count ->
    [one] Marcada como lida
   *[other] { $count } mensagens marcadas como lidas
}
mail-toast-marked-unread = { $count ->
    [one] Marcada como não lida
   *[other] { $count } mensagens marcadas como não lidas
}
mail-toast-flagged = { $count ->
    [one] Sinalizada
   *[other] { $count } mensagens sinalizadas
}
mail-toast-unflagged = { $count ->
    [one] Sinalização removida
   *[other] Sinalização removida de { $count } mensagens
}
mail-toast-move-failed = Não foi possível mover as mensagens. Nada foi movido.
mail-toast-update-failed = Não foi possível alterar as mensagens. Nada foi alterado.
mail-toast-update-refused = { $count ->
    [one] O servidor recusou a alteração de uma mensagem
   *[other] O servidor recusou a alteração de { $count } mensagens
}
mail-toast-no-archive-folder = Sem pasta Arquivo
mail-toast-no-trash-folder = Nenhuma pasta Lixo está configurada. Escolha uma em Definições > Pastas.
mail-toast-no-spam-folder = Sem pasta Spam
mail-toast-sweep-nothing = Nada para limpar
mail-toast-swept = { $count ->
    [one] { $count } mensagem limpa
   *[other] { $count } mensagens limpas
}
mail-toast-load-more-failed = Não foi possível carregar mais mensagens
mail-toast-export-nothing = Nada para exportar
mail-toast-exported = .eml exportado
mail-toast-export-failed = Falha na exportação
mail-toast-send-queued = Em fila — será enviada quando voltar a estar online
mail-toast-tracking-not-bound = A mensagem foi enviada, mas as aberturas não serão registadas.
mail-toast-send-scheduled = Envio agendado
mail-toast-sent = Mensagem enviada
mail-toast-send-canceled = Envio cancelado

# -- Ribbon (Outlook-style layout preset) ------------------------------------
mail-ribbon-label = Friso
mail-ribbon-tab-home = Base
mail-ribbon-tab-view = Ver
mail-ribbon-tab-folder = Pasta
mail-ribbon-expand = Expandir
mail-ribbon-collapse = Fechar
mail-ribbon-group-new = Novo
mail-ribbon-compose = Escrever
mail-ribbon-group-session = Sessão
mail-ribbon-logout = Terminar sessão
mail-ribbon-group-theme = Tema
mail-ribbon-group-density = Densidade
mail-ribbon-group-settings = Definições
mail-ribbon-more = Mais…
mail-ribbon-group-folders = Pastas
mail-density-compact = compacta
mail-density-cozy = confortável
mail-density-relaxed = espaçosa

# -- Message security level: the three-position switch in the reader toolbar
# (viewers/MaxSecuritySwitch.tsx). The hint is the tooltip of each position.
mail-maxsec-label = Nível de segurança da mensagem
mail-maxsec-full = Completo
mail-maxsec-full-hint = HTML limpo com imagens e estilos.
mail-maxsec-no-media = Sem multimédia
mail-maxsec-no-media-hint = HTML limpo sem imagens nem conteúdos multimédia.
mail-maxsec-plain-text = Texto simples
mail-maxsec-plain-text-hint = Sem HTML — a mensagem é apresentada apenas como texto simples.
mail-maxsec-view = Vista: { $mode }
mail-maxsec-menu = Modo de visualização

mail-toast-tab-pinned = Separador «{ $target }» afixado
mail-toast-tab-unpinned = Separador «{ $target }» desafixado

mail-workspace-message = Mensagem
mail-opened-announcement = Mensagem aberta: { $subject }
mail-workspace-layout = Disposição da área de trabalho
mail-workspace-tabs = Separadores
mail-workspace-side-by-side = Lado a lado
mail-workspace-stack = Empilhado
mail-workspace-refresh = Procurar novas mensagens
mail-workspace-load-error = Não foi possível carregar esta mensagem. Feche o separador e tente novamente.

mail-resize-folders = Redimensionar barra lateral de pastas
mail-resize-list = Redimensionar lista de mensagens
mail-resize-tiles = Redimensionar painéis da área de trabalho
mail-show-folders = Mostrar barra lateral de pastas
mail-hide-folders = Ocultar barra lateral de pastas
mail-compact-folders = Ícones de pastas compactos
mail-toggle-list = Mostrar ou ocultar lista de mensagens
mail-toggle-reader = Mostrar ou ocultar painel de leitura

mail-folder-counts = { $unread } não lidas, { $total } mensagens

mail-print = Imprimir / Guardar como PDF
mail-feature-off = Desativado nas suas definições ou pelo administrador
mail-go-to-top = Ir para o topo
mail-send-disabled = O envio está desativado nas suas definições ou pelo administrador. Ainda pode guardar um rascunho.
mail-print-help = Imprima esta mensagem ou escolha «Guardar como PDF» na caixa de diálogo de impressão. As imagens externas continuam bloqueadas.

mail-file-details = Detalhes e impressão digital do ficheiro
mail-file-type = Tipo de ficheiro
mail-file-extension = Extensão
mail-file-detected = Assinatura detetada
mail-file-unknown = Nenhuma assinatura reconhecida
mail-file-size = Tamanho
mail-file-size-bytes = { $count } bytes
mail-file-hash-unavailable = Impressão digital indisponível (requer um navegador seguro e um ficheiro com até 64 MiB).
mail-file-fingerprint-help = Uma impressão digital identifica exatamente estes bytes. Não prova que o ficheiro é seguro nem quem o criou.
mail-file-warning-executable = Este ficheiro pode executar programas ou alterar definições do sistema. Transfira-o apenas se confiar na origem.
mail-file-warning-macro = Este documento pode conter macros. Não ative macros a menos que tenha verificado o remetente e o objetivo.
mail-file-warning-disguisedName = O nome do ficheiro pode disfarçar a extensão real. Verifique os detalhes do ficheiro antes de o transferir.
mail-file-warning-typeMismatch = A assinatura detetada do ficheiro não corresponde ao tipo declarado. A pré-visualização automática foi bloqueada.
mail-file-warning-activeDocument = Este formato pode conter conteúdo ativo. A pré-visualização está isolada; abrir uma cópia transferida pode comportar-se de outra forma.
mail-file-preview-blocked = A pré-visualização automática está desativada para este tipo de ficheiro ou discrepância de tipo.
mail-file-details-button = Detalhes do ficheiro
mail-file-details-tooltip = Mostrar os detalhes e a impressão digital do ficheiro
mail-file-name = Nome do ficheiro
mail-file-copy-name = Copiar o nome do ficheiro
mail-file-fingerprint = Impressão digital
mail-file-copy-fingerprint = Copiar a impressão digital
mail-file-copied = Copiado para a área de transferência.
mail-file-copy-failed = Não foi possível copiar para a área de transferência.
mail-file-verify-title = Verificar a impressão digital
mail-file-verify-help = Compare estes grupos com uma impressão digital que o remetente lhe tenha dado por outra via, como uma chamada ou o seu site. Se todos os grupos coincidirem, tem exatamente os mesmos bytes.
mail-file-pages = Páginas
mail-file-pdf-version = Versão do PDF
mail-file-producer = Produtor
mail-file-creator = Criado com
mail-file-created = Criado
mail-file-encryption = Proteção por palavra-passe
mail-file-encryption-password = Foi necessária uma palavra-passe para o abrir
mail-file-encryption-none = Não foi pedida palavra-passe

mail-quote-header-from = De:
mail-quote-header-sent = Enviada:
mail-quote-header-to = Para:
mail-quote-header-cc = Cc:
mail-quote-header-subject = Assunto:

mail-spam-score = Análise de spam
mail-spam-score-loading = A verificar cabeçalhos de spam…
mail-spam-score-unavailable = Pontuação de spam indisponível
mail-spam-score-unverified = Indicado pelos cabeçalhos da mensagem, sem verificação independente. Os cabeçalhos fornecidos pelo remetente podem ser falsificados.
mail-spam-score-positive = O cabeçalho indica spam.
mail-spam-score-negative = O cabeçalho indica um resultado que não é spam.
mail-spam-score-unknown = Não foi fornecido nenhum veredicto com esta pontuação.

mail-external-recipients = Destinatários externos
mail-external-count = { $count } destinatário(s) fora dos domínios de confiança
mail-external-help = Verifique os destinatários em Para, Cc e Bcc antes de enviar informações confidenciais. A confiança baseia-se na identidade de envio selecionada e na política de domínios em vigor.
mail-external-reviewed = Verifiquei estes destinatários externos.
mail-external-confirm-required = Reveja e confirme os destinatários externos antes de enviar.
mail-quick-reply = Resposta rápida
mail-quick-reply-help = Mostra uma resposta compacta na vista da mensagem, com os destinatários já preenchidos. Desativada por predefinição.
mail-quick-reply-expand = Editar destinatários e assunto

mail-attachment-policy-loading = A verificar a política de anexos…
mail-attachment-policy-unavailable = Não foi possível verificar a política de anexos. Tente novamente antes de abrir este ficheiro.
mail-attachment-policy-blocked = O administrador bloqueou este anexo ou a transferência do original.
mail-attachment-policy-warning = O administrador recomenda cautela com este anexo. Continue apenas se confiar na origem.
mail-attachment-policy-acknowledge = Compreendo — continuar
mail-attachment-policy-no-preview = As pré-visualizações de anexos foram desativadas pelo administrador. A transferência do original pode continuar disponível.

mail-time-sent = Enviada
mail-time-received = Recebida
mail-time-unknown = Não indicado
mail-time-comparison = Hora em { $zone }
mail-time-privacy = O fuso de comparação é escolhido por si. As datas e horas das mensagens não identificam a localização de ninguém.
mail-time-event-comparison = Comparação da hora do evento
mail-time-ambiguous = Esta hora local ocorre duas vezes quando a hora muda. São apresentados os dois instantes possíveis; verifique o desvio pretendido do evento antes de guardar.
mail-bulk-add-label = Adicionar etiqueta
mail-select-messages = Selecionar mensagens
mail-bulk-remove-label = Remover etiqueta
mail-mark-spam = Marcar como spam
mail-bulk-forward = Reencaminhar as mensagens selecionadas como anexos
mail-bulk-download = Transferir as mensagens selecionadas como mbox
mail-bulk-forward-subject = Mensagens reencaminhadas ({ $count })
mail-bulk-transfer-failed = Não foi possível preparar as mensagens selecionadas. Selecione até 100 mensagens com um total máximo de 32 MiB e verifique as permissões de exportação da sua conta.
mail-toast-labels-added = Etiqueta { $label } adicionada a { $count } mensagens
mail-toast-labels-removed = Etiqueta { $label } removida de { $count } mensagens

mail-action-help-reply = Responder ao remetente num novo separador de escrita.
mail-action-help-reply-all = Responder ao remetente e aos outros destinatários num novo separador de escrita.
mail-action-help-forward = Rever e reencaminhar esta mensagem para os destinatários que escolher.
mail-action-help-pin = Manter esta mensagem afixada para acesso fácil ou remover a afixação.
mail-action-help-read = Alterar se esta mensagem está marcada como lida. Pode anular a alteração.
mail-action-help-flag = Definir ou remover a sinalização de seguimento da mensagem.
mail-action-help-archive = Mover esta mensagem para a pasta de arquivo configurada.
mail-action-help-delete = Mover esta mensagem para a pasta Lixo. Pode anular a ação.
mail-action-help-spam = Marcar esta mensagem como indesejada e movê-la para a pasta de spam configurada.
mail-action-help-export = Abrir a página de exportação para transferir esta mensagem no formato que escolher.
mail-action-help-sweep = Reveja as outras mensagens deste remetente e escolha o que limpar (eliminar tudo, manter a mais recente, eliminar as mais antigas ou bloquear o remetente) antes de aplicar o que quer que seja.

mail-empty-trash = Esvaziar lixo
mail-trash-help = Reveja e elimine permanentemente as mensagens que estão no Lixo. Esta ação não pode ser anulada.
mail-trash-preparing = A preparar um instantâneo das mensagens no Lixo…
mail-trash-prepare-failed = Não foi possível preparar a pré-visualização do Lixo. Verifique a ligação e abra-a novamente. Nenhuma mensagem foi eliminada.
mail-trash-confirm = Eliminar permanentemente { $count } mensagens do Lixo? Esta ação não pode ser anulada. As mensagens que chegarem depois desta pré-visualização não são incluídas; as mensagens retiradas do Lixo são ignoradas.
mail-trash-limit = Esta operação inclui até { $count } mensagens. Restam mais no Lixo; reveja outra operação depois para as remover.
mail-trash-permanent = Eliminar permanentemente
mail-trash-stop = Parar após o pedido atual
mail-trash-progress = Eliminadas: { $deleted }; ignoradas { $skipped } mensagens que já não estão no Lixo; { $remaining } ainda nesta pré-visualização.
mail-trash-stopped = Eliminação parada. Eliminadas com confirmação: { $deleted }; ignoradas: { $skipped }; restantes: { $remaining }; resultado desconhecido: { $uncertain }. Verifique o Lixo antes de iniciar outra operação.
mail-links-title = Ligações da mensagem
mail-links-review = Rever ligações ({ $count })
mail-links-help = As ligações da mensagem só abrem depois de rever o destino aqui. Nenhum destino é obtido automaticamente.
mail-links-inert = Utilize «Rever ligações» acima da mensagem para inspecionar e abrir este destino.
mail-links-limit = São listados os primeiros 100 destinos suportados distintos. As restantes ligações continuam inativas na mensagem.
mail-links-destination = Destino a abrir
mail-links-external = Este destino vem do remetente da mensagem. Ao abri-lo, sai do Mailwoman; reveja o endereço antes de continuar.
mail-links-open = Abrir num novo separador
mail-links-compose = Rever uma nova mensagem
mail-links-warning-http = Este endereço utiliza HTTP sem encriptação.
mail-links-warning-address = Este destino utiliza um endereço IP em vez de um nome de domínio.
mail-links-warning-international = Este domínio contém um nome internacionalizado. Verifique com cuidado a sua grafia em ASCII.
mail-links-warning-mismatch = O endereço web visível indica um anfitrião diferente do destino real.
mail-links-warning-direction = O texto da ligação contém carateres de mudança de direção que podem disfarçar o endereço.

mail-outbox-uncertain = Estado da entrega desconhecido
mail-outbox-uncertain-note = O envio começou, mas não foi possível confirmar a entrega. Esta mensagem não será reenviada automaticamente. Verifique a pasta Enviados ou confirme com o destinatário antes de enviar novamente.

mail-conversation-title = Ver conversa
mail-conversation-help = Percorra as mensagens disponíveis desta conversa na conta, em todas as pastas. Abrir uma mensagem não altera a pasta selecionada.
mail-conversation-count = A mostrar { $loaded } de { $total } mensagens da conversa.
mail-conversation-other-folder = Outra pasta
mail-conversation-loading = A carregar conversa…
mail-conversation-missing = { $count } mensagem(ns) já não está(ão) disponível(eis).
mail-conversation-error = Não foi possível carregar a conversa. Tente novamente.
mail-conversation-more = Carregar mais mensagens
mail-conversation-limit = Esta vista está limitada a { $count } mensagens.
mail-related-replies = Respostas relacionadas
mail-related-forwards = Reencaminhamentos relacionados
mail-show-related-replies = Mostrar respostas relacionadas
mail-show-related-forwards = Mostrar reencaminhamentos relacionados
mail-related-messages-more = Esta lista atingiu o limite de ligações guardadas entre mensagens.


mail-compose-request-delivery = Pedir notificações de entrega
mail-compose-request-delivery-hint = Pede aos servidores de correio de destino que comuniquem a entrega, a falha ou o atraso. Não pede nem prova que alguém leu a mensagem. Os relatórios devolvidos incluem os cabeçalhos, não o corpo completo.
mail-compose-delivery-unavailable = As notificações de entrega não estão disponíveis ou foram desativadas pelo administrador para esta conta. Uma notificação pedida explicitamente não será removida sem aviso.

mail-compose-account-changed = Esta mensagem pertence a outro início de sessão. Inicie sessão na conta correta e volte a abrir o rascunho.
mail-context-open-message = Abrir mensagem
mail-context-open-new-tab = Abrir num novo separador
mail-delete-sender-title = Eliminar todas as mensagens deste remetente
mail-delete-sender-help = Encontrar as mensagens deste remetente em todas as pastas e movê-las para o Lixo após confirmação.
mail-delete-sender-detail = Mover { $count } mensagens de { $sender } para o Lixo? As mensagens já no Lixo são excluídas. Pode anular esta ação.
mail-delete-sender-confirm = Mover { $count } mensagens para o Lixo
mail-delete-sender-empty = Não existem mensagens deste remetente fora do Lixo.
mail-delete-sender-failed = Não foi possível verificar todas as mensagens correspondentes e as permissões. Nada foi movido; tente novamente.
mail-context-open-folder = Abrir pasta
mail-context-download = Transferir mensagem
mail-context-refresh = Atualizar pasta
mail-context-folder-settings = Definições da pasta
mail-context-failed = Não foi possível concluir a ação. Tente novamente.
mail-sharing-unavailable = A partilha de pastas não está disponível ou já não tem permissão para a gerir.

mail-trash-cancelling = A parar após o pedido atual. Eliminadas com confirmação: { $deleted }; ignoradas: { $skipped }; restantes: { $remaining }. As eliminações já aceites não podem ser anuladas.
mail-trash-already-running = A eliminação do Lixo já está em curso. Utilize a respetiva notificação de progresso para parar os lotes seguintes.

mail-context-search-sender = Pesquisar este remetente
mail-context-search-subject = Pesquisar o mesmo assunto
mail-drag-too-many = Arraste até { $count } mensagens de cada vez. Selecione um grupo mais pequeno antes de mover.

mail-subtab-reorder-help = Arraste para reordenar os separadores ou prima Ctrl+Shift+Esquerda ou Direita no separador ativo.

mail-compose-ribbon = Friso do editor
mail-compose-ribbon-message = Mensagem
mail-compose-labels-empty = Não existem etiquetas disponíveis para esta conta.
mail-compose-ribbon-format = Formatar texto
mail-compose-ribbon-insert = Inserir
mail-compose-font = Tipo de letra
mail-compose-font-size = Tamanho
mail-compose-font-inherit = Padrão
mail-compose-undo = Anular
mail-compose-redo = Refazer
mail-compose-undo-tip = Anular ({ $shortcut })
mail-compose-redo-tip = Refazer ({ $shortcut })
mail-workspace-limit = Feche um separador antes de abrir outro. Podem ser mantidos até 32 separadores.
mail-compose-private-storage-unavailable = A recuperação local de rascunhos não está disponível nesta sessão. Mantenha este editor aberto até enviar ou copiar a mensagem.
mail-offline-storage-unavailable = As alterações offline não estão disponíveis até esta sessão ter verificado a autoridade de armazenamento. Restabeleça a ligação e inicie sessão novamente.

mail-draft-status-idle = Ainda não guardado na conta
mail-draft-status-pending = Alterações não guardadas
mail-draft-status-saving = A guardar em Rascunhos…
mail-draft-status-saved = Guardado nos Rascunhos da conta
mail-draft-status-error = O rascunho não foi guardado. A sua cópia de recuperação local continua disponível.
mail-draft-status-uncertain = A aguardar confirmação do servidor; será feita uma nova tentativa quando for seguro.
mail-draft-status-conflict = A verificar o rascunho no servidor antes de voltar a gravar as suas alterações.
mail-draft-status-unsupported = De momento, esta conta não consegue confirmar que guarda na pasta Rascunhos.
mail-draft-protected = O conteúdo citado encriptado ou desencriptado não é guardado como texto simples. Qualquer rascunho anterior na conta permanece até o descartar explicitamente.
mail-draft-save-now = Guardar em Rascunhos
mail-draft-save-failed = Não foi possível guardar este rascunho na sua conta. Verifique o editor de mensagens antes de o fechar.
mail-draft-uncertain = Falta a confirmação da gravação. O Mailwoman irá verificar e tentar novamente em segurança.
mail-draft-conflict = Outro dispositivo alterou este rascunho. As suas edições não substituíram essa cópia.
mail-draft-cleanup-pending = O novo rascunho foi guardado, mas não foi possível remover a cópia anterior. Reveja os Rascunhos antes de guardar novamente.
mail-draft-account-list = Rascunhos da conta
mail-draft-loading = A carregar rascunhos da conta…
mail-draft-close-recovery = Fechar e manter só a recuperação local
mail-draft-discard-account = Descartar
mail-draft-discard-pending = Não foi possível confirmar a remoção do rascunho. O registo na conta permanece; tente «Descartar» novamente depois de rever a pasta Rascunhos.
mail-draft-limit = Esta conta já tem 100 rascunhos guardados. Descarte um rascunho da conta que não pretenda antes de guardar um novo.
mail-draft-quota-help = São mantidos até 100 rascunhos na conta. «Descartar» remove a cópia confirmada no servidor antes de libertar o espaço.
mail-draft-discard-confirm = Confirmar remoção do rascunho
mail-draft-discard-confirm-detail = Remover permanentemente «{ $subject }» dos Rascunhos da conta? Se, em vez disso, fechar o editor de mensagens, o rascunho é mantido.
mail-draft-discard-confirm-detail-untitled = Remover permanentemente este rascunho dos Rascunhos da conta? Se, em vez disso, fechar o editor de mensagens, o rascunho é mantido.
# The discard confirmation dialog (t42): Keep editing is the safe default.
mail-draft-discard-title = Descartar este rascunho?
mail-draft-keep-editing = Continuar a editar
mail-draft-discard-action = Descartar
mail-draft-close-title = Descartar alterações não guardadas?
mail-draft-close-protected = Esta mensagem contém conteúdo encriptado ou desencriptado, pelo que não é guardada como rascunho. Fechá-la descarta estas alterações. Um rascunho anterior na conta, se existir, permanece nos Rascunhos.
mail-draft-close-unstored = Não é possível guardar rascunhos nesta sessão, pelo que fechar esta mensagem descarta-a.

mail-workspace-view-mode = Disposição das vistas
mail-workspace-tabs-help = Mostra uma vista ativa e mantém os outros separadores abertos.
mail-workspace-side-by-side-help = Mostra duas vistas selecionadas lado a lado. Arraste um separador para qualquer uma das vistas para a substituir.
mail-workspace-stack-help = Mostra duas vistas selecionadas uma por cima da outra. Arraste um separador para qualquer uma das vistas para a substituir.
mail-workspace-masonry-side-by-side = Mosaico lado a lado
mail-workspace-masonry-side-by-side-help = Dispõe todas as vistas abertas em colunas desfasadas. Em ecrãs pequenos é mostrado o separador ativo.
mail-workspace-masonry-stack = Mosaico empilhado
mail-workspace-masonry-stack-help = Dispõe todas as vistas abertas em linhas desfasadas. Em ecrãs pequenos é mostrado o separador ativo.
mail-workspace-view-first = Primeira vista
mail-workspace-view-second = Segunda vista
mail-workspace-view-empty = Arraste um separador aberto para aqui para escolher esta vista.

mail-popup-blocked = Permita janelas de pop-up para o Mailwoman para destacar este separador. O separador permanece aqui.
mail-popup-unavailable = Não foi possível carregar a janela destacada. O separador e as alterações não guardadas permanecem na janela principal. Tente novamente depois de atualizar a aplicação.
mail-popup-reattach = Voltar a juntar à janela principal
mail-popup-action-reattached = Voltou à janela principal para concluir esta ação.
mail-popup-detached = Este separador está aberto numa janela separada. Ao fechar essa janela, regressa aqui.

mail-compose-from-custom = Outro endereço autorizado…
mail-compose-from-alias = Endereço do remetente desta mensagem
mail-compose-from-alias-help = Utilize um alias a partir do qual tenha autorização para enviar. Altera apenas este rascunho; a autorização é verificada antes do envio.
mail-compose-from-refused = Este endereço não está autorizado para envio a partir desta conta.
mail-compose-from-unavailable = Não foi possível preparar este endereço de remetente. A mensagem não foi enviada.
mail-compose-from-invalid = Introduza um único endereço de e-mail válido para o remetente.

mail-compose-from-toggle = Mostrar ou ocultar o remetente desta mensagem

mail-compose-ribbon-security = Segurança
mail-compose-ribbon-delivery = Entrega
mail-compose-ribbon-recipients = Destinatários
mail-compose-ribbon-message-type = Tipo de mensagem

mail-compose-recall-help = Cancele mensagens ainda retidas para anulação ou com entrega agendada. As mensagens já entregues não podem ser recolhidas.
mail-compose-recall-loading = A verificar mensagens em fila…
mail-compose-recall-empty = Não há mensagens em fila que possam ser canceladas.
mail-compose-recall-failed = Não foi possível confirmar o estado da fila. Feche e volte a abrir este painel para o atualizar antes de outra ação.

mail-compose-importance = Importância
mail-compose-importance-high = Alta
mail-compose-importance-normal = Normal
mail-compose-importance-low = Baixa

mail-insert-account-title = Inserir item da conta
mail-insert-account-help = Anexe uma exportação de calendário, um cartão de visita de contacto ou uma mensagem original desta conta.
mail-insert-account-close = Fechar seletor de itens da conta
mail-insert-account-kind = Tipo de item
mail-insert-account-event = Evento de calendário (.ics)
mail-insert-account-calendar = Calendário (.ics)
mail-insert-account-contact = Cartão de visita de contacto (.vcf)
mail-insert-account-message = Mensagem original (.eml)
mail-insert-account-search = Filtrar itens listados
mail-insert-account-selection = Selecione um item
mail-insert-account-scope = Só são listados itens da conta atual. As mensagens originais seguem a política de exportação do servidor.
mail-insert-account-limited = A mostrar até 100 itens. O filtro pesquisa apenas nesta lista.
mail-insert-account-unavailable = Não há exportações de conta suportadas disponíveis.
mail-insert-account-empty = Nenhum item correspondente.
mail-insert-account-attach = Anexar item selecionado
mail-insert-account-loading = A carregar item da conta…
mail-insert-account-error = Não foi possível anexar o item. Verifique o seu acesso e a política de exportação e tente novamente. Calendários grandes podem exigir a exportação de eventos individuais.

mail-compose-html-source = Código HTML
mail-editor-clear-format = Limpar formatação
mail-compose-format-html = HTML
mail-compose-html-visual = Editor visual
mail-compose-html-split-preview = Pré-visualização dividida
mail-compose-html-preview-pane = Pré-visualização do HTML
mail-compose-html-help = Edite o HTML diretamente. Só é guardada e enviada formatação de e-mail suportada; scripts, imagens externas e marcação insegura são removidos.
mail-compose-html-processing = A preparar HTML seguro…
mail-compose-html-failed = Não foi possível preparar o HTML. Edite-o ou tente novamente antes de guardar ou enviar.

mail-compose-check-names = Verificar nomes
mail-compose-check-names-help = Resolve nomes exatos a partir dos contactos carregados e verifica a formatação dos endereços. Não verifica a entrega na caixa de correio.
mail-compose-names-unresolved = Escolha um endereço de e-mail completo para estes nomes não resolvidos ou ambíguos: { $names }
mail-compose-names-checked = Formatação dos destinatários verificada; { $count } nome(s) de contacto resolvido(s). A entrega na caixa de correio não foi verificada.

mail-compose-ribbon-table = Tabela
# Captions of the composer ribbon's 3-row groups (t38); also the folded group's dropdown text.
mail-compose-group-clipboard = Copiar e colar
mail-compose-group-paragraph = Parágrafo
mail-compose-group-editing = Edição
mail-compose-group-view = Ver
mail-compose-dark-background = Fundo escuro
mail-compose-dark-background-help = Mostra a mensagem sobre um fundo escuro enquanto escreve. Só muda o seu ecrã: a mensagem é enviada sem cor de fundo.
mail-compose-group-assist = Assistente de escrita
mail-editor-counts = Estatísticas do editor
mail-editor-words = { $count ->
    [one] { $count } palavra
   *[other] { $count } palavras
}
mail-editor-paragraphs = { $count ->
    [one] { $count } parágrafo
   *[other] { $count } parágrafos
}
mail-editor-characters = { $count ->
    [one] { $count } caráter
   *[other] { $count } carateres
}
mail-editor-selection-required = Selecione texto ou células de tabela adequados antes de utilizar esta ação.
mail-editor-clipboard-unavailable = Não foi possível aceder à área de transferência. Utilize o atalho Copiar, Cortar ou Colar do navegador.
mail-editor-selection-changed = A seleção mudou. Selecione o texto pretendido e tente novamente.
mail-editor-clipboard = Área de transferência e formatação
mail-editor-copy = Copiar
mail-editor-cut = Cortar
mail-editor-paste = Colar
mail-editor-copy-format = Copiar formatação
mail-editor-apply-format = Aplicar formatação
mail-editor-style = Estilo de parágrafo
mail-editor-text-color = Cor do texto
mail-editor-clear-color = Cor predefinida
mail-editor-highlight = Realce
mail-editor-clear-highlight = Limpar realce
mail-editor-paragraph = Opções de parágrafo
mail-editor-alignment = Alinhamento
mail-editor-line-height = Entrelinha
mail-editor-space-before = Espaço antes
mail-editor-space-after = Espaço depois
mail-editor-indent = Avanço
mail-editor-shading = Sombreado do parágrafo
mail-editor-clear-shading = Limpar sombreado
mail-editor-case = Maiúsc./minúsc.
mail-editor-sort = Ordenar parágrafos
mail-editor-sort-alpha = Alfabética
mail-editor-sort-numeric = Ordem numérica
mail-editor-table-rows = Linhas da tabela
mail-editor-table-columns = Colunas da tabela
mail-editor-table-insert = Inserir tabela
mail-editor-table-limits = Até 20 linhas, 10 colunas e 200 células por tabela; no máximo 10 tabelas. Não são suportadas tabelas aninhadas.
mail-editor-table-row-before = Linha acima
mail-editor-table-row-after = Linha abaixo
mail-editor-table-row-delete = Eliminar linha
mail-editor-table-column-before = Coluna antes
mail-editor-table-column-after = Coluna depois
mail-editor-table-column-delete = Eliminar coluna
mail-editor-table-merge = Unir células
mail-editor-table-split = Dividir célula
mail-editor-table-header = Linha de cabeçalho
mail-editor-table-delete = Eliminar tabela
mail-editor-table-shading = Sombreado
mail-editor-find-replace = Localizar e substituir
mail-editor-find = Localizar texto
mail-editor-replacement = Substituir por
mail-editor-match-case = Maiúsculas/minúsculas
mail-editor-previous = Resultado anterior
mail-editor-next = Resultado seguinte
mail-editor-replace = Substituir resultado selecionado
mail-editor-replace-all = Substituir todos os resultados
mail-editor-matches = { $count } resultados (até 1000)
mail-editor-select-all = Selecionar tudo
mail-editor-clear-selection = Limpar seleção
mail-editor-history = Histórico de anulação
mail-editor-undo-groups = Anular os últimos { $count } grupos de alterações
mail-editor-zoom = Zoom do editor
mail-editor-markers = Marcas de parágrafo
mail-editor-style-normal = Normal
mail-editor-style-no-spacing = Sem espaçamento
mail-editor-style-title = Título
mail-editor-style-subtitle = Subtítulo
mail-editor-style-heading1 = Cabeçalho 1
mail-editor-style-heading2 = Cabeçalho 2
mail-editor-style-heading3 = Cabeçalho 3
mail-editor-style-heading4 = Cabeçalho 4
mail-editor-style-heading5 = Cabeçalho 5
mail-editor-style-heading6 = Cabeçalho 6
mail-editor-align-left = Esquerda
mail-editor-align-center = Centro
mail-editor-align-right = Direita
mail-editor-align-justify = Justificar
mail-editor-case-lower = minúsculas
mail-editor-case-upper = MAIÚSCULAS
mail-editor-case-title = Inicial Maiúscula
mail-editor-case-sentence = Tipo frase

mail-editor-action-history = Histórico: { $action }
mail-editor-history-empty = Nenhuma ação disponível
mail-editor-redo-groups = Refazer { $count } alterações
mail-compose-identities-failed = Não foi possível carregar as identidades de envio. Feche e volte a abrir este rascunho para tentar novamente.
mail-folders-loading = A carregar pastas…
mail-initial-sync-error = Ainda não foi possível sincronizar as suas mensagens.
mail-initial-sync-error-help = A ligação ao seu servidor de correio foi interrompida. Tente novamente ou, se isto continuar a acontecer, peça ao administrador que verifique os registos de ligação.
mail-links-trusted = Domínio de confiança: abre sem revisão
mail-links-trust-domain = Confiar em { $domain }
mail-links-trust-failed = Não foi possível guardar o domínio de confiança. Tente novamente.
mail-focus-always-focused = Mover sempre para Destaques
mail-focus-always-other = Mover sempre para Outras
mail-focus-moved-focused = As mensagens de { $sender } passam a ir para Destaques.
mail-focus-moved-other = As mensagens de { $sender } passam a ir para Outras.
mail-focus-save-failed = Não foi possível guardar a escolha da caixa de entrada destacada para este remetente. Tente novamente.

mail-context-search-domain = Pesquisar mensagens deste domínio

mail-loading-mailbox = A carregar { $name }…
mail-user-folders = Pastas do utilizador
mail-context-hide-folder = Ocultar da barra lateral
mail-folder-fallback = pasta
mail-toast-moving = { $count ->
    [one] A mover uma mensagem para { $folder }…
   *[other] A mover { $count } mensagens para { $folder }…
    }
mail-toast-move-queueing = { $count ->
    [one] A colocar uma mensagem na fila para mover para { $folder }…
   *[other] A colocar { $count } mensagens na fila para mover para { $folder }…
    }
mail-toast-move-queued = { $count ->
    [one] Uma mensagem na fila para mover para { $folder }
   *[other] { $count } mensagens na fila para mover para { $folder }
    }
mail-toast-move-partial = { $count } de { $total } mensagens movidas para { $folder }; não foi possível mover { $failed }

mail-send-copy-folder-unavailable = A pasta escolhida para a cópia enviada não está disponível. Escolha outra pasta antes de enviar.
mail-send-copy-failed = A mensagem foi aceite, mas não foi possível arquivar a cópia enviada. Não a envie novamente.

mail-compose-attach-public-key = Anexar a minha chave pública ou certificado
mail-compose-include-hashes = Incluir hashes SHA-256 dos ficheiros anexados
mail-compose-hashes-pending = A calcular os hashes dos anexos. Envie quando terminar.
mail-compose-hashes-failed = Não foi possível verificar os anexos. Desative os hashes ou volte a ativá-los para tentar novamente.
mail-compose-crypto-pending = A atualizar a encriptação. Aguarde antes de enviar.
mail-compose-public-key-unavailable = Nenhuma chave pública ou certificado atual corresponde ao endereço de envio.
mail-compose-sent-copy = Guardar a mensagem enviada em
mail-compose-sent-copy-default = Predefinição da conta

folder-create = Criar pasta
folder-name = Nome da pasta
folder-parent = Pasta principal
folder-top-level = Nível superior
folder-created = Pasta criada.
folder-create-unavailable = Não é possível criar pastas nesta conta ou pasta principal.
folder-create-invalid = Escolha um nome válido e único, sem separadores nem caracteres de controlo.
folder-create-failed = Não foi possível criar a pasta. Atualize e tente novamente.
folder-cleanup = Limpar pasta…
folder-cleanup-title = Limpar { $name }
folder-cleanup-help = Procure mensagens anteriores à idade escolhida. Reveja a quantidade antes de eliminar. As subpastas são excluídas.
folder-cleanup-age = Anteriores a
folder-age-days = Dias
folder-age-weeks = Semanas
folder-age-months = Meses
folder-age-years = Anos
folder-cleanup-preview = Pré-visualizar limpeza
folder-cleanup-confirm = Eliminar mensagens correspondentes
folder-cleanup-permanent = Eliminar permanentemente { $count } mensagens correspondentes. Esta ação é irreversível.
folder-cleanup-trash = Mover { $count } mensagens correspondentes para o Lixo.
folder-cleanup-before = Recebidas antes de { $date }
folder-cleanup-done = Foram limpas { $count } mensagens.
mail-cancel = Cancelar
mail-bulk-selected = { $count } conversações selecionadas
mail-bulk-select-folder = Selecionar tudo na pasta { $folder }
mail-list-order = Ordem das mensagens
mail-list-order-newest = Mais recentes primeiro
mail-list-order-oldest = Mais antigas primeiro
mail-list-order-sender = Remetente
mail-list-order-subject = Assunto
mail-list-order-error = Não foi possível guardar a ordem das mensagens.
mail-bulk-selection-load-failed = Não foi possível selecionar toda a pasta. Verifique a ligação e tente novamente.
mail-privacy-bar = Privacidade da mensagem
mail-privacy-trackers-allow = Permitir rastreadores nesta mensagem
mail-privacy-trackers-block = Voltar a bloquear rastreadores
mail-privacy-images-loading = { $loaded }/{ $total } imagens apresentadas · { $pending } a carregar
mail-privacy-images-failed = { $loaded }/{ $total } imagens apresentadas · { $failed } falharam
mail-privacy-images-loaded = { $loaded }/{ $total } imagens apresentadas
mail-privacy-images-loading-failed = { $loaded }/{ $total } imagens apresentadas · { $pending } a carregar · { $failed } falharam
mail-reader-folder-title = Pasta: { $folder }
mail-reader-folder-go = Guardada em { $folder } · Ir para a pasta
mail-reader-move-to = Mover para…
mail-action-help-move = Mover esta mensagem para outra pasta.

# Árvore de pastas, menus de pasta e ações sobre pastas inteiras
folder-ops-new-subfolder = Nova subpasta
folder-ops-mark-read = Marcar tudo como lido
folder-ops-this-folder = Esta pasta
folder-ops-with-subfolders = Incluir subpastas
folder-ops-no-unread = Não há mensagens por ler.
folder-ops-read-unavailable = Não pode alterar as mensagens desta pasta.
folder-ops-more = Mais
folder-ops-system-folder = Uma pasta do sistema não pode ser alterada desta forma.
folder-ops-sort-subfolders = Ordenar subpastas por
folder-ops-sort-folders = Ordenar pastas por
folder-ops-sort-name = Nome
folder-ops-sort-unread = N.º de por ler
folder-ops-sort-total = N.º total
folder-ops-sort-date = Última atividade
folder-ops-sort-custom = Ordem personalizada
folder-ops-sort-asc = Ascendente
folder-ops-sort-desc = Descendente
folder-ops-delete-with-subfolders = Eliminar pasta e subpastas
folder-ops-delete-unavailable = Esta pasta não pode ser eliminada.
folder-ops-delete-tree-body = Elimina de forma permanente { $folders } pastas e as { $count } mensagens que contêm. Não pode ser anulado.
folder-ops-copy-all-menu = Copiar todos os itens para…
folder-ops-move-all-menu = Mover todos os itens para…
folder-ops-move-folder-menu = Mover pasta para…
folder-ops-move-up = Mover para cima
folder-ops-move-down = Mover para baixo
folder-ops-move-unavailable = Não pode mover esta pasta nem os seus itens.
folder-ops-move-duplicate = O destino já tem uma pasta com este nome.
folder-ops-move-folder-title = Mover { $name }
folder-ops-move-folder-body = A pasta move-se com as suas subpastas e mensagens. Escolha a pasta onde fica, ou o nível superior.
folder-ops-move-here = Mover para aqui
folder-ops-moved-folder = { $name } movida.
folder-ops-choose-folder = Escolha uma pasta de destino.
folder-ops-destination = Pasta de destino
folder-ops-include-subfolders = Incluir as mensagens de { $count } subpastas
folder-ops-copy-all-title = Copiar todos os itens de { $name }
folder-ops-move-all-title = Mover todos os itens de { $name }
folder-ops-copy-all-body = Adiciona { $count } mensagens à pasta de destino. Continuam onde estão.
folder-ops-move-all-body = Move { $count } mensagens para a pasta de destino. Pode anular depois.
folder-ops-copy-all = Copiar itens
folder-ops-move-all = Mover itens
folder-ops-undo = Anular
folder-ops-stop = Parar
folder-ops-marking = A marcar { $name } como lida…
folder-ops-marking-progress = A marcar { $name } como lida: { $done } de { $total }
folder-ops-marked = { $count } mensagens de { $name } marcadas como lidas.
folder-ops-copying = A copiar { $name }…
folder-ops-copying-progress = A copiar { $name }: { $done } de { $total }
folder-ops-copied = { $count } mensagens de { $name } copiadas.
folder-ops-moving = A mover { $name }…
folder-ops-moving-progress = A mover { $name }: { $done } de { $total }
folder-ops-moved = { $count } mensagens de { $name } movidas.
folder-ops-stopped = { $name } parada após { $count } de { $total } mensagens.
folder-ops-partial = { $count } de { $total } mensagens de { $name } concluídas; { $refused } foram recusadas.
folder-ops-failed = Não foi possível concluir { $name }. Atualize e tente novamente.
folder-ops-error-forbidden = Não tem direitos para esta alteração.
folder-ops-error-exists = Já existe aí uma pasta com este nome.
folder-ops-error-mailboxHasEmail = A pasta ainda tem mensagens.
folder-ops-error-notFound = A pasta já não existe.
folder-ops-error-failed = Não foi possível fazer a alteração. Atualize e tente novamente.
folder-ops-expand = Mostrar subpastas de { $name }
folder-ops-collapse = Ocultar subpastas de { $name }

# Acrescentos ao menu de mensagem
mail-context-reply = Responder
mail-context-reply-all = Responder a todos
mail-context-forward = Reencaminhar
mail-context-quick-print = Impressão rápida
mail-context-copy = Copiar
mail-context-copy-to-folder = Copiar mensagem para a pasta…
mail-context-copy-sender = Copiar endereço do remetente
mail-context-copy-subject = Copiar assunto
mail-context-copy-link = Copiar ligação da mensagem
mail-context-copied = Copiado.
mail-context-copy-failed = Não foi possível copiar para a área de transferência.
mail-context-print-failed = Não foi possível imprimir a mensagem.

mail-reply-images-title = Imagens da mensagem original
mail-reply-images-ask = Incluir as imagens da mensagem original nesta resposta?
mail-reply-images-include = Incluir imagens
mail-reply-images-not-now = Agora não
mail-reply-images-trust = Confiar sempre em { $domain }
mail-reply-images-loading = A adicionar imagens…
mail-reply-images-cancelled = Carregamento cancelado. As imagens não foram adicionadas.
mail-reply-images-failed = Não foi possível adicionar as imagens.
mail-reply-images-retry = Carregar novamente
mail-image-cancel = Cancelar
mail-compose-from-why-match = A enviar a partir de { $identity } porque a mensagem foi enviada para { $address }.
mail-compose-from-why-match-plus = A enviar a partir de { $identity } porque a mensagem foi enviada para { $address }, um endereço com mais do mesmo.
mail-compose-from-why-match-pattern = A enviar a partir de { $identity } porque a mensagem foi enviada para { $address }, que corresponde ao padrão de endereço dessa identidade.
mail-compose-from-why-match-domain = A enviar a partir de { $identity } porque a mensagem foi entregue em { $address }, um endereço do mesmo domínio.
mail-compose-from-via = Correspondeu ao cabeçalho { $header }.
mail-compose-from-why-ambiguous = Várias identidades correspondem a { $address }. A enviar a partir de { $identity }; escolha outra:
mail-compose-from-why-default = A enviar a partir da identidade predefinida, { $identity }, porque nenhuma corresponde aos destinatários originais.
mail-compose-from-why-forced-default = A enviar a partir da identidade predefinida, { $identity }, conforme as suas definições.
mail-compose-from-why-keep = A enviar a partir de { $identity }.
mail-compose-from-change = Alterar

reader-attachments-reason-encrypted = Esta mensagem está cifrada. Os anexos aparecem depois de a desbloquear.
reader-attachments-reason-list-missing = Não foi possível carregar a lista de anexos desta mensagem, por isso os respetivos anexos não podem ser mostrados.
reader-attachments-reason-inline-only = Os anexos desta mensagem ({ $count }) são imagens incorporadas apresentadas na própria mensagem.
reader-attachments-reason-unavailable-parts = { $count ->
    [one] Um anexo desta mensagem não tem conteúdo transferível e não pode ser mostrado.
   *[other] { $count } anexos desta mensagem não têm conteúdo transferível e não podem ser mostrados.
  }
reader-attachments-reason-policy-blocked = A sua política de anexos bloqueia a transferência { $count ->
    [one] deste anexo.
   *[other] destes anexos.
  }
reader-attachments-reason-policy-unavailable = Não foi possível verificar a política de anexos, por isso ainda não é possível abrir os anexos.

# Compose Drafts popup
mail-drafts-popup-count = { $count ->
    [one] 1 rascunho
   *[other] { $count } rascunhos
  }
mail-drafts-popup-search = Pesquisar por assunto ou destinatário
mail-drafts-popup-tab-local = Rascunhos locais
mail-drafts-popup-local-hint = Os rascunhos locais ficam guardados apenas neste navegador.
mail-drafts-popup-badge-account = Conta
mail-drafts-popup-badge-local = Local
mail-drafts-popup-current = Aberto agora
mail-drafts-popup-select = Selecionar
mail-drafts-popup-select-all = Selecionar tudo
mail-drafts-popup-clear = Limpar
mail-drafts-popup-done = Concluir
mail-drafts-popup-selected = { $count } selecionados
mail-drafts-popup-select-row = Selecionar { $subject }
mail-drafts-popup-open = Abrir
mail-drafts-popup-discard = Descartar
mail-drafts-popup-discard-selected = Descartar selecionados
mail-drafts-popup-more = Mais ações para { $subject }
mail-drafts-popup-retry = Tentar novamente
mail-drafts-popup-load-failed = Não foi possível carregar os rascunhos da conta.
mail-drafts-popup-empty-account = Sem rascunhos da conta
mail-drafts-popup-no-match = Nenhum rascunho corresponde a «{ $query }»
mail-drafts-popup-discarding = A descartar…
mail-drafts-popup-row-failed = Não foi possível descartar. A cópia na conta mantém-se.
mail-drafts-popup-confirm-title = { $count ->
    [one] Descartar este rascunho?
   *[other] Descartar { $count } rascunhos?
  }
mail-drafts-popup-confirm-account = Os rascunhos da conta são removidos primeiro da pasta Rascunhos da conta, e o espaço só é libertado depois de a remoção ser confirmada.
mail-drafts-popup-confirm-local = Os rascunhos locais são removidos deste navegador.
mail-drafts-popup-announce-done = { $count ->
    [one] 1 rascunho descartado
   *[other] { $count } rascunhos descartados
  }
mail-drafts-popup-announce-failed = { $done } descartados, { $failed } não puderam ser descartados

mail-check-title = Verificar antes de enviar
mail-check-intro = Estes pontos podem merecer outra olhadela:
mail-check-invalid = Alguns endereços de destinatários parecem inválidos: { $list }
mail-check-subject = O assunto está vazio.
mail-check-attachment = A mensagem menciona um anexo, mas não há nenhum anexado.
mail-check-external = Destinatários fora dos domínios de confiança: { $list }
mail-check-send-anyway = Enviar mesmo assim
mail-check-review = Rever
mail-check-remember = Não perguntar novamente sobre estes
mail-check-denied-invalid = O envio está bloqueado pelas suas definições. Corrija os endereços de destinatários inválidos: { $list }
mail-check-denied-subject = O envio está bloqueado pelas suas definições. Adicione um assunto.
mail-check-denied-attachment = O envio está bloqueado pelas suas definições. Anexe o ficheiro que menciona ou reformule a mensagem.
mail-check-denied-external = O envio está bloqueado pelas suas definições. Fora dos domínios de confiança: { $list }
mail-alerts-label = Problemas na mensagem
mail-alert-invalid = Endereço inválido: { $address }
mail-alert-subject = Sem assunto
mail-recipient-chip-remove = Remover { $address }
mail-recipient-chips = Destinatários em { $field }
mail-recipient-invalid-title = Não é um endereço de correio eletrónico válido
mail-recipient-chip-name = { $name }, { $address }. Enter para os detalhes do contacto, Backspace ou F2 para editar, Delete para remover
mail-recipient-chip-name-invalid = { $address }, endereço inválido. Enter para editar, Delete para remover
mail-recipient-added = { $name } adicionado
mail-recipient-removed = { $name } removido
mail-recipient-removed-many = { $count ->
    [one] { $count } destinatário removido
   *[other] { $count } destinatários removidos
}
mail-recipient-editing = A editar { $name }
mail-recipient-all-selected = { $count ->
    [one] { $count } destinatário selecionado
   *[other] { $count } destinatários selecionados
}
mail-external-line = { $count } fora dos domínios de confiança: { $domains }
mail-external-dismiss = Dispensar

# Barra de estado do editor, cabeçalho recolhível
mail-status-label = Estado do editor
mail-status-more = Mais { $count } avisos
mail-status-more-label = Mais avisos
mail-status-no-recipients = Sem destinatários
mail-status-no-attachment = Sem anexo
mail-status-external = Externos: { $count }
mail-status-external-reviewed = Destinatários externos revistos
mail-status-external-review = Marcar como revisto
mail-status-from-match = De { $identity }
mail-status-from-match-plus = De { $identity }
mail-status-from-match-pattern = De { $identity }
mail-status-from-match-domain = De { $identity }
mail-status-from-via = A responder a partir de { $identity } porque correspondeu a { $header }
mail-status-from-ambiguous = De { $identity } (várias coincidem)
mail-status-from-default = Da identidade predefinida
mail-status-from-forced-default = Da identidade predefinida
mail-status-from-keep = De { $identity }
mail-status-held = { $count } em fila
mail-status-storage = Sem recuperação local
mail-status-protected = Não guardado em texto simples
mail-status-saving = A guardar…
mail-status-saved = Guardado { $time }
mail-status-saved-full = Guardado nos Rascunhos da conta · { $time }
mail-status-not-saved = Rascunho não guardado
mail-status-retry = Tentar de novo
mail-status-conflict = Alterado noutro dispositivo
mail-status-uncertain = Guardar não confirmado
mail-status-close-recovery = Fechar, manter recuperação
mail-status-unsupported = Guardar rascunho não confirmado
mail-compose-header = Cabeçalho da mensagem
mail-header-label = Cabeçalho da mensagem
mail-header-collapse = Recolher o cabeçalho da mensagem
mail-header-expand = Expandir o cabeçalho da mensagem: { $summary }
mail-header-from-chip = De { $address }. Alterar remetente
mail-header-expand-short = Expandir o cabeçalho da mensagem (Alt+H)
mail-header-attachments =
    { $count ->
        [one] { $count } anexo
       *[other] { $count } anexos
    }
mail-compose-ribbon-pin = Mostrar sempre o friso (Ctrl+F1)
mail-compose-group-timing = Hora de envio
mail-compose-group-priority = Prioridade
mail-compose-group-receipts = Recibos e acompanhamento
mail-compose-group-keys-files = Chaves e ficheiros
mail-compose-group-sent-copy = Cópia enviada
mail-editor-style-quote = Citação
mail-editor-style-code = Código
mail-compose-ribbon-table-layout = Esquema da tabela
mail-compose-ribbon-picture = Imagem
mail-editor-table-group-rows = Linhas
mail-editor-table-group-columns = Colunas
mail-editor-table-group-cells = Células
mail-editor-table-row-height = Altura da linha
mail-editor-table-column-width = Largura da coluna
mail-editor-table-size-auto = Automático
mail-editor-table-padding = Espaçamento da célula
mail-editor-table-padding-compact = Compacto
mail-editor-table-padding-normal = Normal
mail-editor-table-padding-roomy = Folgado
mail-editor-table-align-left = Alinhar célula à esquerda
mail-editor-table-align-center = Centrar célula
mail-editor-table-align-right = Alinhar célula à direita
mail-picture-group-size = Tamanho
mail-picture-group-arrange = Disposição
mail-picture-group-text = Texto
mail-picture-group-style = Estilo
mail-picture-group-edit = Editar
mail-picture-width = Largura
mail-picture-height = Altura
mail-picture-lock = Manter proporções
mail-picture-reset-size = Tamanho original
mail-picture-align-inline = Em linha com o texto
mail-picture-align-left = Alinhar à esquerda
mail-picture-align-center = Centrar
mail-picture-align-right = Alinhar à direita
mail-picture-alt = Texto alternativo
mail-picture-title = Título
mail-picture-border = Contorno
mail-picture-radius = Cantos
mail-picture-none = Nenhum
mail-picture-round = Redondos
mail-picture-rotate-ccw = Rodar para a esquerda
mail-picture-rotate-cw = Rodar para a direita
mail-picture-flip-h = Inverter na horizontal
mail-picture-flip-v = Inverter na vertical
mail-picture-crop = Recortar
mail-picture-crop-left = Esquerda (%)
mail-picture-crop-top = Topo (%)
mail-picture-crop-right = Direita (%)
mail-picture-crop-bottom = Base (%)
mail-picture-crop-apply = Recortar
mail-picture-replace = Substituir
mail-picture-remove = Remover
mail-picture-failed-no-image = Selecione primeiro uma imagem.
mail-picture-failed-no-source = Esta imagem não tem cópia local para editar. Substitua-a.
mail-picture-failed-failed = Não foi possível alterar a imagem.

# -- Message list: attachments, reply and forward navigation ------------------
mail-context-download-attachments = Transferir anexos
mail-context-download-named = Transferir { $name }
mail-context-download-all = Transferir tudo em ZIP
mail-context-loading-attachments = A carregar anexos…
mail-context-attachments-failed = Não foi possível carregar os anexos.
mail-context-searching = A procurar a mensagem…
mail-context-go-reply = Ir para a resposta
mail-context-go-forward = Ir para o reencaminhamento
mail-context-reply-not-found = Resposta não encontrada
mail-context-forward-not-found = Reencaminhamento não encontrado
mail-no-recipients = (sem destinatários)
mail-attachment-downloaded = { $name } transferido
mail-attachment-download-failed = A transferência falhou.
mail-attachments-zip-done = { $count } anexos transferidos num ZIP.
mail-attachments-zip-capped = O ZIP contém os primeiros { $count } anexos; o limite é de { $max } ficheiros ou { $size }.
mail-focus-not-found = Mensagem não encontrada em { $folder }
mail-focus-go-to = Ir para { $folder }

# -- Machine translation (2026-11): added to match en ---------------------
mail-from = Remetente
mail-subject = Assunto
mail-date = Data
mail-nav-views-queues = Vistas e filas

mail-badge-unread = { $unread ->
    [one] { $unread } mensagem não lida
   *[other] { $unread } mensagens não lidas
  }
mail-badge-total = { $total ->
    [one] { $total } mensagem nesta pasta
   *[other] { $total } mensagens nesta pasta
  }
mail-badge-both = { $unread ->
    [one] { $unread } mensagem não lida
   *[other] { $unread } mensagens não lidas
  } de { $total ->
    [one] { $total } nesta pasta
   *[other] { $total } nesta pasta
  }
mail-badge-drafts = { $total ->
    [one] Rascunhos: { $total } mensagem
   *[other] Rascunhos: { $total } mensagens
  }
mail-badge-compact-hint = As pastas que não são a Caixa de entrada usam um indicador mais pequeno. Altere em Definições, Pastas e barra lateral.
mail-badge-outbox = { $count ->
    [one] Caixa de saída: { $count } mensagem à espera de envio
   *[other] Caixa de saída: { $count } mensagens à espera de envio
  }

# Cor por mensagem na barra de ações do leitor.
mail-color-menu = Cores da mensagem
mail-color-button = Cores da mensagem: { $mode }
mail-color-use-default = Usar a minha predefinição ({ $mode })
mail-color-make-default = Tornar esta a minha predefinição
mail-color-locked = Bloqueado pelo administrador
mail-color-confirm-title = Alterar as cores predefinidas das mensagens?
mail-color-confirm-body = Todas as mensagens passam a usar «{ $mode }», a menos que altere para uma mensagem.
mail-color-confirm = Tornar predefinição
mail-color-default-failed = Não foi possível guardar as cores predefinidas das mensagens.

## Anexos de várias mensagens, marcas de respondida / reencaminhada definidas à mão
mail-bulk-download-attachments = Transferir anexos como ZIP
mail-context-download-selected-attachments = { $count ->
    [one] Transferir os anexos da mensagem selecionada como ZIP
   *[other] Transferir os anexos de { $count } mensagens selecionadas como ZIP
}
mail-context-download-thread-attachments = Transferir os { $count } anexos da conversa como ZIP
mail-attachments-zip-gathering = A reunir os anexos de { $count } mensagens…
mail-attachments-zip-unreadable = Não foi possível ler os anexos de { $count } mensagens, que ficaram de fora.
mail-attachments-none = As mensagens selecionadas não têm anexos para transferir.
mail-attachments-zip-skipped = { $skipped ->
    [one] 1 ficheiro bloqueado pela política de anexos ficou de fora.
   *[other] { $skipped } ficheiros bloqueados pela política de anexos ficaram de fora.
}
mail-attachments-zip-all-blocked = Nada foi transferido: a política de anexos bloqueia todos os { $skipped } ficheiros.
mail-mark-answered = Marcar como respondida
mail-mark-unanswered = Marcar como não respondida
mail-mark-forwarded = Marcar como reencaminhada
mail-mark-not-forwarded = Marcar como não reencaminhada
mail-toast-marked-answered = { $count ->
    [one] 1 mensagem marcada como respondida
   *[other] { $count } mensagens marcadas como respondidas
}
mail-toast-marked-unanswered = { $count ->
    [one] 1 mensagem marcada como não respondida
   *[other] { $count } mensagens marcadas como não respondidas
}
mail-toast-marked-forwarded = { $count ->
    [one] 1 mensagem marcada como reencaminhada
   *[other] { $count } mensagens marcadas como reencaminhadas
}
mail-toast-marked-not-forwarded = { $count ->
    [one] 1 mensagem marcada como não reencaminhada
   *[other] { $count } mensagens marcadas como não reencaminhadas
}

# Reader header badges
reader-badge-menu = Emblema da mensagem
reader-badge-notable = Mostrar só quando relevante
reader-badge-hide = Ocultar este emblema
reader-badge-locked = Definido pelo administrador
reader-sanitized-short = HTML higienizado
reader-sanitized-short-blocked = HTML bloqueado
reader-sanitized-short-clean = HTML limpo
reader-sanitized-clean = O HTML da mensagem não precisou de alterações
reader-sanitized-clean-detail = Nada foi removido nem bloqueado no HTML desta mensagem.
reader-sanitized-detail = O HTML da mensagem foi higienizado antes de ser mostrado. O conteúdo remoto segue as suas definições de privacidade.
reader-sanitized-counts = { $blocked } itens remotos bloqueados, { $trackers } itens de rastreio.
reader-sanitized-remote = Conteúdo remoto bloqueado
reader-sanitized-trackers = Itens de rastreio
reader-sanitized-hosts = Servidores remotos
reader-sanitized-always = O conteúdo ativo, como scripts, continua desativado.

mail-draft-notice = Este é um rascunho
mail-draft-preview-recovery = Cópia de recuperação
mail-draft-forget-browser = Remover a cópia do navegador
mail-draft-discard-save-unconfirmed = O Mailwoman não conseguiu confirmar a remoção dos rascunhos da conta. A cópia de recuperação continua disponível.
mail-draft-continue = Continuar a editar
mail-draft-delete = Eliminar rascunho
mail-draft-edit = Editar rascunho
mail-draft-edit-help = Abrir este rascunho no editor para continuar a editá-lo
mail-draft-edit-failed = Não foi possível abrir o rascunho para edição

mail-toast-move-failed-reason = Não foi possível mover as mensagens ({ $reason }). Nada foi movido.
mail-toast-update-refused-reason = { $count ->
    [one] O servidor recusou a mudança para uma mensagem: { $reason }
   *[other] O servidor recusou a mudança para { $count } mensagens: { $reason }
}

mail-reply-draft-discard = Descartar resposta
mail-reply-draft-discard-title = Descartar esta resposta?
mail-reply-draft-discard-detail = Remover permanentemente esta resposta em curso? Esta ação não pode ser anulada.

mail-mark-as = Marcar como

mail-order-by = Ordenar por
mail-list-order-locked = A ordem das mensagens está bloqueada pelo administrador.

mail-group-by = Agrupar por

mail-list-group-none = Sem agrupamento

mail-list-group-received = Data de receção

mail-list-group-sent = Data de envio

mail-list-group-sender = De

mail-list-group-subject = Assunto

mail-list-group-importance = Importância

mail-list-group-size = Tamanho

mail-list-group-locked = O agrupamento está bloqueado pelo administrador.

mail-list-group-no-subject = (Sem assunto)

mail-list-group-date-unknown = Data desconhecida

mail-list-group-priority-high = Importância alta

mail-list-group-priority-normal = Importância normal

mail-list-group-priority-low = Importância baixa

mail-list-group-size-tiny = Menos de 25 KB

mail-list-group-size-small = 25–100 KB

mail-list-group-size-medium = 100 KB–1 MB

mail-list-group-size-large = 1–10 MB

mail-list-group-size-huge = 10 MB ou mais

mail-list-order-sender-desc = Remetente, Z a A

mail-list-order-subject-desc = Assunto, Z a A

mail-list-order-sent-newest = Envio, mais recentes primeiro

mail-list-order-sent-oldest = Envio, mais antigas primeiro

mail-list-order-importance = Importância, alta primeiro

mail-list-order-importance-asc = Importância, baixa primeiro

mail-list-order-size = Tamanho, maiores primeiro

mail-list-order-size-asc = Tamanho, menores primeiro

mail-move-search = Pesquisar pastas

mail-mark-finished = Marcar como concluído

mail-follow-up-finished = Seguimento concluído

mail-toast-follow-up-finished = Seguimento marcado como concluído

mail-mentions-me = Menciona-me

mail-mentions-me-help = Pesquisar mensagens que mencionam um dos seus endereços de email

mail-draft-view = Ver rascunho
mail-reply-draft-view = Ver resposta

mail-attachment-warning-title = Avisos de segurança dos anexos
mail-attachment-warning-help = Estes ficheiros podem executar código ou disfarçar o seu tipo. Verifique o remetente e o nome antes de os abrir.

mail-compose-encrypted-storage-unavailable = A recuperação local encriptada não está disponível. Mantenha o editor aberto ou guarde o rascunho no servidor antes de fechar.

mail-folder-check-complete = Pasta verificada à procura de novas mensagens.

mail-reader-close-message = Fechar mensagem

mail-draft-local-saved = Guardado neste navegador

mail-send-schedule-unconfirmed = O servidor não confirmou o agendamento. Verifique a Caixa de Saída antes de tentar novamente.

mail-outbox-cancel-scheduled = Cancelamento de Envio Planejado

mail-outbox-cancel-unconfirmed = Não pode confirmar a cancelamento. Verifique a mensagem no Outbox antes de tentar novamente.

mail-outbox-send-now-unconfirmed = Não pode confirmar Enviar agora. verificar o outbox ou Enviar antes de tentar novamente.

mail-queue-scheduled-title = Agendados neste dispositivo

mail-queue-schedule-waiting = Aguardando uma ligação para agendar esta mensagem.

mail-queue-schedule-awaiting-confirmation = Esperando que o servidor confirme esse horário.

mail-queue-schedule-expired = A hora de envio passou antes de este dispositivo conseguir agendar a mensagem. Escolha outra hora.

mail-queue-schedule-unconfirmed = A hora de envio passou e não foi possível confirmar a entrega. Verifique a Caixa de Saída e a pasta Enviados antes de agendar outra cópia.

mail-queue-schedule-time = Agendada para { $when }

mail-queue-schedule-edit = Editar hora de envio

mail-queue-schedule-cancel = Cancelar o horário local

mail-queue-schedule-dismiss = Fechar aviso

mail-queue-schedule-dismiss-item = Aviso de Dismiss para { $what }

mail-queue-schedule-dismissed = Verifique o Outbox ou Envie para o status de entrega.

mail-queue-schedule-changed = Este calendário mudou enquanto você estava editando. verificar o seu estado atual e tente novamente.

mail-toast-already-in-folder =
    { $count ->
        [one] Esta mensagem já está em { $folder }.
       *[other] { $count } As mensagens já estão em { $folder }.
    }

mail-draft-download = Descarregar .eml

mail-draft-downloading = Apresentação .eml...

mail-draft-download-failed = Não pode baixar este projeto como mensagem. verificar a conexão e tente novamente.

mail-draft-import = Importar ficheiro .eml

mail-draft-importing = A abrir o ficheiro .eml…

mail-draft-import-failed = Não foi possível abrir este ficheiro .eml como rascunho.

mail-draft-import-too-large = Este arquivo .eml excede o limite de tamanho de importação de mensagem.

mail-draft-attachment-open = Pré-visualizar { $name } num novo separador

mail-draft-discarding = Descarregando o projeto...

mail-compose-clear-body = Corpo de mensagem clara

mail-compose-body-cleared = Mensagem Corpo Limpo

mail-compose-body-clear-undo-changed = O corpo mudou desde que foi limpo. Use o Undo do editor para preservar as suas últimas edições.

mail-selecting-range = Escolhendo mensagens...

mail-select-range-failed = Não pode selecionar a faixa completa. as mensagens ou a sua ordem podem ter mudado. tente selecionar a faixa novamente.

mail-toast-deleting =
    { $count ->
        [one] Remover 1 mensagem...
       *[other] Eliminar { $count } Mensagens...
    }

mail-toast-archiving =
    { $count ->
        [one] Arquivando 1 mensagem...
       *[other] Arquivo { $count } Mensagens...
    }

mail-toast-marking-spam =
    { $count ->
        [one] Marque 1 mensagem como spam...
       *[other] Marcação { $count } As mensagens como spam...
    }

mail-undo-work-progress =
    { $total ->
        [one] Mudanças para 1 mensagem...
       *[other] Em caso de alterações a { $total } Mensagens... { $done }/{ $total } restabelecidos
    }

mail-undo-working = Sem mudança...

mail-undo-work-done =
    { $count ->
        [one] Mudanças para 1 mensagem
       *[other] As mudanças não foram { $count } Mensagens
    }

mail-undo-work-partial = As mudanças não foram { $count } de { $total } Mensagens de mensagem; { $failed } Não poderia ser despedido

mail-undo-work-failed =
    { $count ->
        [one] Não posso desistir desta mensagem
       *[other] Não podemos desviar essas { $count } Mensagens
    }

mail-mark-not-finished = Marcadores que não terminaram

mail-smart-archive = Arquivos inteligentes

mail-reader-loading = Mensagem de carregamento...

mail-smart-archive-strategy-sender = Folha do último e-mail deste remetente

mail-smart-archive-strategy-domain = Folha do último e-mail deste domínio de envio

mail-smart-archive-strategy-conversation = Folha do último e-mail nesta conversa

mail-smart-archive-strategy-sender-frequency = Folha mais frequentemente utilizada para este remetente

mail-smart-archive-default = Utilize a estratégia de correspondência preferida

mail-smart-archive-review = Revise as folhas de destino antes de enviar essas mensagens. Uma escolha de folha é necessária quando vários destinos coincidem. Você pode desativar o movimento depois.

mail-smart-archive-group =
    { $count ->
        [one] { $sender } · 1 mensagem
       *[other] { $sender } · { $count } Mensagens
    }

mail-smart-archive-choose = Escolha um mapa de destino

mail-smart-archive-history =
    { $count ->
        [one] 1 mensagem correspondente, mais recente { $date }
       *[other] { $count } Mensagens de correspondência, mais recente { $date }
    }

mail-smart-archive-no-history = Não foram encontradas mensagens de correspondência no limite de história configurado. estes são os seus destinos de retorno.

mail-smart-archive-settings = Arquivos inteligentes

mail-smart-archive-enable = Ativar arquivos inteligentes em configurações

mail-smart-archive-disabled = Smart Archive está desativado. habilite-o em Settings para usar o arquivo baseado no remetente.

mail-smart-archive-no-destination = Não foi encontrada a meta de arquivo inteligente elegível.Não foram enviadas mensagens.

mail-smart-archive-folder-changed = Um destino de Arquivo Inteligente não está mais disponível. Revise as folhas e tente novamente.

mail-smart-archive-done =
    { $count ->
        [one] Arquivo de mensagem 1 mensagem para { $folder }
       *[other] Arquivo inteligente { $count } Mensagens para { $folder }
    }

mail-smart-archive-count =
    { $count ->
        [one] Arquivo inteligente 1 mensagem
       *[other] Arquivo inteligente { $count } Mensagens
    }

mail-smart-archive-skipped =
    { $count ->
        [one] Escapou 1 mensagem sem um destino de arquivo inteligente elegível.
       *[other] Escapado { $count } Mensagens sem um destino de arquivo inteligente elegível.
    }

mail-smart-archive-strategy-ai-context = Apresentação de mensagens e contextos...

mail-smart-archive-ai-review = Estratégia de contexto AI: verificar a pasta sugerida antes de arquivar. sua preferência de confirmação de arquivo comum não ultrapassa esta revisão.

mail-smart-archive-ai-failed = Verifique a disponibilidade do assistente, permissão de arquivo e compartilhamento de mensagens-contexto em Settings, e tente novamente.

settings-bulk-actions-title = Ações rápidas em massa

settings-bulk-actions-help = Escolha a ordem e a colocação de ações para as mensagens selecionadas em folhas e resultados de pesquisa. Presetas para todas as mensagens que correspondem são desligadas por padrão. Eles se aplicam a cada resultado, incluindo mensagens além da página visível. permissões da caixa de correio e bloqueio do administrador ainda se aplicam.

settings-bulk-action-read = Marcelo Leia / Não Leia

mail-bulk-all-archive = Arquivo de todas as mensagens correspondentes

mail-bulk-all-smart-archive = Arquivo inteligente todas as mensagens que correspondem

mail-bulk-all-delete = Remover todas as mensagens correspondentes

mail-bulk-all-download = Download todas as mensagens correspondentes

mail-bulk-all-read = Marque todas as mensagens correspondentes Lida

mail-bulk-all-unread = Marque todas as mensagens que correspondem não lidas

mail-bulk-all-spam = Marque todas as mensagens que correspondem como spam

mail-bulk-matching-search = Todos os resultados para “{ $query }”

mail-bulk-matching-folder = Todas as mensagens em { $folder }

mail-bulk-all-prepare = Preparando mensagens de correspondência... { $count } encontrado

mail-bulk-all-confirm-title = Aplique para cada mensagem correspondente?

mail-bulk-all-confirm-body = { $action } afetará todos { $count } Mensagens em { $scope }Sua seleção atual não restringe essa ação.

mail-bulk-all-confirm = Aplique para todos { $count } Mensagens

mail-bulk-all-running = { $action }: { $done } de { $total } Mensagens processadas

mail-bulk-all-cancel = Cancelamento de trabalhos restantes

mail-bulk-all-cancelled = { $action } Parado depois { $done } de { $total } Mudanças completas mantêm sua ação normal.

mail-bulk-all-result = { $action }: { $done } completado em { $failed } abandonado ou rejeitado.

mail-bulk-all-changed = A pasta, pesquisa ou mensagens que correspondem mudaram.Não foi iniciada nenhuma ação.Tente novamente.

mail-bulk-all-no-results = Não há mensagens de correspondência.

mail-bulk-all-unavailable = Não podia capturar cada mensagem correspondente.Não foi iniciada nenhuma ação.

mail-bulk-all-download-started = Download de todos os { $count } As mensagens de correspondência começaram.

mail-bulk-all-download-failed = A download completa do mensagem de correspondência não poderia ser preparada.Não foi iniciada a download parcial.

mail-bulk-select-matching = Escolha todos os resultados correspondentes

mail-selecting-all = Escolher todas as mensagens correspondentes... { $count } encontrado

mail-select-all-failed = Não pode selecionar cada mensagem que corresponda. sua seleção anterior foi mantida.

settings-mail-select-all-title = Escolha todos os comportamentos

settings-mail-select-all-help = Escolha o que Ctrl+A ou Comando+A seleciona no e-mail. As entradas e os editores mantêm o comportamento normal de seleção de texto.

settings-mail-select-all-mode = Escolha todos os objetivos

settings-mail-select-all-mode-help = A notícia de contexto seleciona mensagens de lista correspondentes ou o texto completo de mensagem aberta, de acordo com o painel ativo.

settings-mail-select-all-context = Contexto de consciência

settings-mail-select-all-list = Mensagens de correspondência na lista

settings-mail-select-all-message = Mensagem aberta texto

settings-mail-select-all-native = Browser defeituoso

settings-mail-select-all-hovered = Prefira o painel abaixo do indicador

settings-mail-select-all-hovered-help = Em modo de conscientização de contexto, prefira a lista ou mensagem visível abaixo do indicador. Caso contrário, use o painel focado, em seguida, a mensagem ou lista aberta.

mail-bulk-all-download-native = Baixe todas as mensagens correspondentes não está disponível neste aplicativo desktop ou móvel ainda. Abra esta caixa de correio no seu navegador.

mail-smart-archive-do-not-archive = Não arquivem

mail-smart-archive-keep = Mantenha mensagens

mail-smart-archive-include-messages = Mensagens para arquivamento neste grupo

mail-smart-archive-message-number = Mensagem { $number }

mail-smart-archive-scan-limited = A história da escaneia atingiu seu limite em { $count } Folhas. mais historias de correspondência pode existir. Revise esta opção antes de arquivar.

mail-smart-archive-scan-unavailable = A história não pode ser verificada em { $count } Não pode ser tirada nenhuma conclusão completa; escolha um destino ou mantenha essas mensagens.

mail-smart-archive-scan-days = Esta pesquisa considerou o último { $days } dias da história.

mail-smart-archive-rule-body-unavailable = Uma regra de conteúdo corporal salvo não poderia ser avaliada porque o corpo de mensagem inteiro não estava disponível. Escolha um destino explicitamente ou mantenha esta mensagem.

mail-smart-archive-rule-destination-unavailable = O destino de uma regra salvo não é mais elegível. Escolha outro destino explicitamente ou mantenha esta mensagem.

mail-smart-archive-remember-sender = Lembre-se desta escolha para o remetente { $sender }

mail-smart-archive-remember-sender-help = Salve uma regra ativada para este remetente exato nesta caixa de correio apenas. será verificado antes das regras mais antigas. esta é opcional; nenhuma regra é aprendida a menos que você selecione.

mail-smart-archive-remember-failed = A regra não poderia ser salvida.Não foram arquivadas mensagens.Retry, ou claro Lembre-se de que esta opção para continuar sem salvar uma regra.

mail-file-type-document = Documento { $format }
mail-file-type-text = Texto { $format }
mail-file-type-workbook = Livro do { $format }
mail-file-type-spreadsheet = Folha de cálculo { $format }
mail-file-type-presentation = Apresentação { $format }
mail-file-type-archive = Arquivo { $format }
mail-file-type-image = Imagem { $format }
mail-file-type-audio = Áudio { $format }
mail-file-type-video = Vídeo { $format }
mail-file-type-plain = Texto simples
mail-file-type-csv = Tabela CSV
mail-file-type-tsv = Tabela separada por tabulações
mail-file-type-json = Dados JSON
mail-file-type-log = Texto de registo
mail-file-type-email = Mensagem de correio eletrónico
mail-file-type-outlook = Mensagem do Outlook
mail-file-type-data = Ficheiro de dados
mail-file-type-calendar = Evento do calendário
mail-file-type-contact = Cartão de contacto
mail-file-type-rich = Texto formatado
mail-file-type-icon = Ícone
mail-file-type-bitmap = Imagem bitmap
mail-file-type-ogg = Multimédia Ogg
mail-file-type-executable = Ficheiro executável ou de sistema
mail-file-type-macro = Documento com macros
mail-drafts-dup-label = Rascunhos duplicados
mail-drafts-dup-notice = Cópias de outros rascunhos (mesmo conteúdo, sem destinatários): { $count }
mail-drafts-dup-review = Mover para o lixo…
mail-drafts-dup-keep = Manter todos
mail-drafts-dup-title = Mover as cópias para o lixo? ({ $count })
mail-drafts-dup-body = Fica uma cópia de cada rascunho: a guardada na sua conta ou, se não existir, a mais recente. As outras vão para o lixo, de onde as pode restaurar. Nada é movido sem a sua confirmação.
mail-drafts-dup-confirm = Mover para o lixo
mail-drafts-dup-done = Cópias movidas para o lixo: { $count }
mail-drafts-dup-failed = Não foi possível mover as cópias para o lixo. Continuam em Rascunhos.
mail-draft-save-copy = Guardar como cópia
mail-draft-save-copy-busy = A guardar a cópia…
mail-draft-save-copy-done = Cópia guardada. Está agora a editar a cópia; o original mantém o último estado guardado.
mail-draft-save-copy-failed = A cópia está guardada neste navegador, mas ainda não foi possível guardá-la na sua conta. O rascunho original não foi alterado.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
mail-action-help-not-spam = Marque esta mensagem como não sendo spam e mova-a para a Caixa de entrada.

mail-draft-removed = Este rascunho foi removido da conta Rascunhos. Para continuar a editar, guarde-o como um novo rascunho.

mail-smart-archive-planning = Verificação do histórico de arquivamento do Smart Archive…

mail-toast-marked-not-spam = Marcado como não spam

mail-toast-marked-not-spam-count = { $count } mensagens marcadas como não spam

mail-toast-no-spam-recovery-inbox = É necessária uma caixa de entrada que aceite mensagens para marcar os e-mails como não sendo spam.
mail-compose-recent-recipient = Recente
mail-compose-close-match = Correspondência aproximada
