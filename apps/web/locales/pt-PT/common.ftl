# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: common. Source: ../en/common.ftl

# -- Generic actions ---------------------------------------------------------
common-ok = OK
common-cancel = Cancelar
common-close = Fechar
common-save = Guardar
common-delete = Eliminar
common-remove = Remover
common-edit = Editar
common-add = Adicionar
common-back = Voltar
common-next = Seguinte
common-done = Concluído
common-apply = Aplicar
common-confirm = Confirmar
common-retry = Tentar novamente

# t82: automatic recovery for writes. "Retrying…" shows only after about a second.
common-retrying = A tentar novamente…
common-waiting-online = À espera de ligação…
common-failure-offline = Está sem ligação. Volte a ligar-se e tente novamente.
common-failure-network = Não foi possível contactar o servidor.
common-failure-server = O servidor não respondeu a tempo.
common-failure-rate = Demasiados pedidos em pouco tempo. Aguarde um momento e tente novamente.
common-failure-conflict = Isto foi alterado noutro local ao mesmo tempo. Recarregue e tente novamente.
common-failure-account = A conta com sessão iniciada mudou. Recarregue a página.
common-failure-linked = Isto não está disponível enquanto uma caixa de correio ligada está aberta.
common-failure-refused = O servidor recusou a alteração.
# Desktop and mobile apps only: under the error shown when the server the app
# was built or provisioned for does not answer at start. The user cannot change
# the server; an administrator can.
common-contact-administrator = Se o problema persistir, contacte o seu administrador.
# Desktop and mobile apps only: shown instead of the sign-in screen when the app
# was built without a server address and no provisioning file names one.
common-shell-not-configured = Esta aplicação não foi configurada para um servidor. Contacte o seu administrador.
common-copy = Copiar
common-search = Pesquisar
common-more = Mais
common-yes = Sim
common-no = Não

# -- Generic states ----------------------------------------------------------
common-loading = A carregar…
common-saving = A guardar…
common-empty = Ainda não há nada aqui
common-error = Ocorreu um erro
common-error-network = Não é possível contactar o servidor. Verifique a ligação e tente novamente.
common-offline = Sem ligação

# -- Connection banner (realtime/ConnectionToast.tsx). Shown for a signed-in
#    session only; mounted in the app shell, so it rides the entry bundle. ------
common-conn-connecting = A ligar…
common-conn-degraded = Atualizações em tempo real em pausa — a restabelecer a ligação
common-conn-offline = Está sem ligação — as alterações são sincronizadas quando voltar a ligar-se
common-conn-auth-expired = A sua sessão expirou — inicie sessão novamente
common-conn-reconnect = Voltar a ligar
common-conn-sign-in-again = Iniciar sessão novamente
common-conn-reconnecting = A restabelecer a ligação…
common-conn-reconnected = Ligação restabelecida

# -- New-version notice (state/NewVersionToast.tsx). -------------------------
common-new-version = Está disponível uma nova versão do Mailwoman. Se fechar este aviso, voltamos a lembrá-lo daqui a uma hora.
common-rate-limited = O servidor está ocupado. Aguarde alguns segundos e tente novamente.
common-new-version-reload = Recarregar agora

# -- Toasts (components/toast/ToastRegion.tsx), in the webmail and the admin
#    console. The seconds are the time left on an undo window. -----------------
common-toast-close = Fechar notificação
common-toast-seconds = { $seconds } s

# -- New-mail notification (App.tsx). The native desktop or mobile notification
#    shown while the app is in the background; the body is the message subject. --
common-notify-new-message = Nova mensagem
common-notify-no-subject = (sem assunto)

# -- Generic labels ----------------------------------------------------------
common-required = Obrigatório
common-optional = Opcional

# -- Narrow-viewport shell (the top bar renders with the entry bundle, before
#    any module catalog has loaded) -------------------------------------------
common-nav-open = Abrir pastas e aplicações
common-nav-close = Fechar pastas e aplicações

# -- Attachments (global, cross-account view; rides the entry bundle so the
#    account-wide attachments screen needs no extra catalog fetch) ------------
common-attach-title = Anexos
common-attach-refresh = Atualizar anexos
common-attach-open-message = Abrir a mensagem que contém este anexo
common-attach-page-filter-note = Os filtros aplicam-se a esta página. Utilize «Seguinte» para percorrer mensagens mais antigas com anexos.
common-attach-pages = Páginas de anexos
common-attach-previous = Anterior
common-attach-next = Seguinte
common-attach-page = Página { $page }
common-attach-column-name = Ficheiro
common-attach-column-type = Tipo
common-attach-column-size = Tamanho
common-attach-column-sender = Remetente
common-attach-column-subject = Assunto
common-attach-column-date = Receção
common-attach-search = Pesquisar anexos
common-attach-search-placeholder = filename:report tipo:pdf maior:1mb de:alice
common-attach-filter-type = Filtrar por tipo
common-attach-loading = A carregar anexos…
common-attach-empty = Nenhum anexo corresponde.
common-attach-cat-all = Todos os tipos de ficheiro
common-attach-cat-image = Imagens
common-attach-cat-pdf = PDFs
common-attach-cat-text = Ficheiros de texto
common-attach-cat-audio = Áudio
common-attach-cat-video = Vídeos
common-attach-cat-other = Outros ficheiros
common-attach-cat-document = Documentos
common-attach-cat-spreadsheet = Folhas de cálculo
common-attach-cat-archive = Ficheiros comprimidos

# -- Password fields (components/PasswordInput.tsx): the button at the end of
# every password field, on both sign-in screens and in settings. It is a toggle;
# its name stays "Show password" and screen readers announce pressed or not
# pressed. The hide text is the pointer tooltip while the password is shown.
common-password-show = Mostrar palavra-passe
common-password-hide = Ocultar palavra-passe

# -- App modules: the nav-rail names of the modules beside mail (shell/modules.ts)
# and the title of the pinned mail tab (screens/Mailbox.tsx).
common-module-mail = Correio
common-module-calendar = Calendário
common-module-tasks = Tarefas
common-module-notes = Notas
common-module-contacts = Contactos
common-module-keys = Chaves

# -- Attachment viewers (viewers/): the in-app preview of one attachment and the
# thumbnail strip under a message. The MIME type itself is shown untranslated.
common-viewer-loading = A carregar o visualizador…
common-viewer-loading-audio = A carregar o áudio…
common-viewer-loading-image = A carregar a imagem…
common-viewer-loading-video = A carregar o vídeo…
common-viewer-rendering-pdf = A apresentar o PDF…
common-viewer-pdf-failed = Não foi possível apresentar este PDF.
common-viewer-pdf-details = Detalhes técnicos
common-viewer-pdf-details-help = Inclua estas linhas ao comunicar o problema. Não contêm conteúdo do documento.
common-viewer-no-preview = Não há pré-visualização para este tipo de ficheiro.
common-viewer-unknown-type = tipo desconhecido
common-viewer-download = Transferir
common-pdf-preview = Pré-visualização de PDF
common-pdf-link-title = Abrir ligação deste PDF?
common-pdf-link-help = O destino será aberto num novo separador fora do Mailwoman.
common-pdf-link-open = Abrir ligação
common-viewer-attachments = Anexos
common-open-event = Abrir evento

common-message-preview-too-large = As pré-visualizações de anexos de mensagem estão limitadas a 4 MiB. Pode ainda transferir o anexo original.
common-message-preview-failed = Não foi possível pré-visualizar este anexo de mensagem. O ficheiro pode não ser suportado ou estar danificado, ou o serviço de pré-visualização pode estar indisponível. Pode ainda transferir o original.
common-message-preview-attachments = Ficheiros nesta mensagem
common-message-preview-download = Transferir ficheiro
common-message-preview-size-bytes = { $count } bytes
common-attach-cat-message = Mensagens de correio

common-error-retry-help = Esta secção está temporariamente indisponível. Tente novamente para a recarregar.
common-error-network-help = Verifique a ligação e tente novamente. O servidor pode estar temporariamente indisponível.

common-error-page = Não foi possível carregar esta página
common-error-page-help = Não foi possível transferir um recurso da página. Tente novamente. Se o problema persistir, recarregue a aplicação para obter a versão mais recente.
common-reload-app = Recarregar aplicação
common-new-version-reloading = Está disponível uma nova versão; a recarregar…

common-attach-account-changed = A conta mudou durante o carregamento dos anexos. Abra novamente «Anexos» para a conta atual.
common-attach-search-account = Pesquisar em toda a conta
common-attach-scanning = A pesquisar todos os anexos… { $count ->
    [one] 1 ficheiro encontrado
   *[other] { $count } ficheiros encontrados
}
common-attach-scan-cancelled = Pesquisa cancelada · { $count ->
    [one] 1 ficheiro encontrado. Os resultados estão incompletos.
   *[other] { $count } ficheiros encontrados. Os resultados estão incompletos.
}
common-attach-scan-incomplete = Pesquisa interrompida · { $count } ficheiros encontrados. Tente novamente para pesquisar toda a conta.
common-attach-scan-limited = A mostrar os primeiros 1000 ficheiros correspondentes. Restrinja os filtros para encontrar ficheiros mais específicos.
common-attach-scan-complete = Pesquisa concluída · { $count ->
    [one] 1 ficheiro encontrado
   *[other] { $count } ficheiros encontrados
}
common-attach-browse-pages = Percorrer páginas
common-attach-cancel-search = Cancelar pesquisa
multiselect-selected = Selecionados: { $label }
multiselect-remove = Remover { $label }
multiselect-no-match = Nenhuma opção corresponde
common-notification-permission-title = Permitir notificações?
common-notification-permission-help = Receba avisos de novas mensagens neste dispositivo. Pode alterar esta opção nas Definições.
common-notification-permission-allow = Permitir notificações
common-notification-permission-later = Agora não
common-notification-permission-error = Não foi possível ativar as notificações. Verifique a permissão e as definições e tente novamente.
common-notifications-enabled = Notificações ativadas neste dispositivo.
multiselect-count = { $count ->
    [one] 1 selecionado
   *[other] { $count } selecionados
}

# Combobox pesquisável e seletor de fuso horário
combobox-toggle = Mostrar opções de { $label }
combobox-empty = Sem resultados
timezone-use-browser = Usar o fuso horário do navegador ({ $zone })
timezone-group-other = Outros

common-context-actions = Ações para { $name }
common-open = Abrir
common-new = Novo item
common-refresh = Atualizar
common-duplicate = Duplicar
common-copy-fingerprint = Copiar impressão digital
common-export-public-key = Exportar chave pública ou certificado
common-context-show = Mostrar
common-context-show-only = Mostrar apenas este calendário
common-context-color = Cor
common-context-import = Importar
common-context-export = Exportar
common-context-pinned = Itens afixados
common-context-unpin = Desafixar
common-context-my-day = Adicionar a O Meu Dia
common-context-remove-my-day = Remover de O Meu Dia
common-notify-new-count = Novas mensagens: { $count }
common-network-internal = Rede interna
common-module-notifications = Notificações
common-actions = Ações

attach-action-forward-files = Reencaminhar ficheiros
attach-action-forward-messages = Reencaminhar mensagens associadas
attach-action-delete-messages = Eliminar mensagens associadas
attach-action-locate = Localizar mensagem
attach-action-select = Selecionar anexos

workspace-view-properties = Propriedades das vistas
workspace-view-help = Escolha a visibilidade, os nomes e os contadores da barra lateral. As restrições do administrador aplicam-se sempre.
workspace-view-visibility = Visibilidade
workspace-view-mode-visible = Mostrar sempre
workspace-view-mode-hidden = Oculta
workspace-view-mode-notable = Só quando há conteúdo relevante
workspace-view-name = Nome apresentado
workspace-view-count = Mostrar contador
workspace-view-notable-notifications = Mostra quando há notificações por ler.
workspace-view-notable-calendar = Mostra quando há eventos nos próximos sete dias.
workspace-view-notable-tasks = Mostra quando há tarefas por concluir.
workspace-view-notable-notes = Mostra quando há notas guardadas.
workspace-view-notable-contacts = Mostra quando há contactos.
workspace-view-notable-keys = Mostra quando há chaves guardadas.
workspace-view-notable-attachments = Mostra quando há anexos.
workspace-view-notable-outbox = Mostra quando há mensagens por enviar.
workspace-view-notable-templates = Mostra quando há modelos guardados.

common-conn-accounts = Ligações às caixas de correio
common-conn-account-online = Atualizado
common-conn-account-syncing = A sincronizar
common-conn-account-offline = Offline
common-conn-account-degraded = Temporariamente indisponível
common-conn-account-auth-expired = Início de sessão necessário
common-conn-account-retry = Nova tentativa em { $seconds } s
common-conn-account-recovered = { $account }: ligação restabelecida
common-conn-offline-queued = Offline — { $count } alterações em espera
common-conn-account-problem = { $account }: { $status }

common-conn-background-unavailable = Mantenha o Mailwoman aberto para sincronizar as alterações pendentes neste dispositivo.

notification-center-action-success = { $action } · { $count }

common-loading-still = Esta página ainda está a carregar. Aguarde…

attach-action-open-split = Abrir em vista dividida
attach-action-forward-new = Reencaminhar num novo email

common-conn-unstable = Ligação instável — desconexões frequentes. A aguardar uma ligação estável.
common-conn-account-unstable = Ligação instável
common-conn-account-instability = A ligação a { $account } está instável e continua a restabelecer-se.

# Error reporting controls must work even when a lazy page/catalog cannot load.
ce-ref = Referência do erro
ce-status-pending = A enviar relatório…
ce-status-reported = Comunicado
ce-status-off = O envio de relatórios está desativado
ce-status-failed = Relatório não enviado
ce-copy = Copiar detalhes
ce-copied = Copiado
ce-send = Enviar relatório
ce-send-retry = Tentar enviar novamente
ce-report-help = Os administradores podem encontrar os relatórios enviados em Observabilidade → Erros do cliente através desta referência.
common-signed-out = Sessão terminada com sucesso

common-toast-expand = Expansão de notificação

common-toast-collapse = Notificação de falha

common-toast-count = { $count } Notificações

common-toast-dismiss-all = Dispensar tudo

common-toast-dismiss-all-label = Desligue todas as notificações

common-module-assistant = Assistente de IA

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
common-message-preview-back = Voltar à mensagem

common-message-preview-date = Data

common-message-preview-file-failed = Este ficheiro não pôde ser aberto na pré-visualização.

common-message-preview-from = De

common-message-preview-open-file = Abrir { $name }

common-message-preview-save-file = Download { $name }

common-message-preview-show-formatted = Mensagem formatada

common-message-preview-show-text = Texto simples

common-message-preview-to = Para
