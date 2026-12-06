# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = Anexos
compose-attachments-summary-label = Resumo dos anexos
compose-attachments-summary =
    { $count ->
        [one] { $count } arquivo
       *[other] { $count } arquivos
    } · { $size } de { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } arquivo
       *[other] { $count } arquivos
    } · pelo menos { $size } de { $limit }
compose-attachments-summary-inline = Imagens no corpo: { $count } ({ $size })
compose-attachments-limit-near = Perto do limite de { $limit } por mensagem.
compose-attachments-limit-over = Acima do limite de { $limit } por mensagem; o envio será recusado.
compose-attachments-row-over = Sozinho, ultrapassa o limite de { $limit } por mensagem.
compose-attachments-size-unknown = tamanho desconhecido
compose-attachments-selected = Selecionados: { $count } · { $size }
compose-attachments-clear-selection = Limpar seleção
compose-attachments-view-chips = Vista compacta
compose-attachments-view-list = Vista de lista

# Row controls.
compose-attachments-select-row = Selecionar { $name }
compose-attachments-remove-row = Remover { $name }
compose-attachments-row-menu = Ações para { $name }
compose-attachments-list-menu = Ações da lista de anexos
compose-attachments-menu-label = Ações de anexos

# Menu items.
compose-attachments-menu-open = Abrir
compose-attachments-menu-download = Baixar
compose-attachments-menu-archive = Baixar tudo como arquivo compactado
compose-attachments-menu-archive-cancel = Cancelar o download
compose-attachments-menu-download-selected = Baixar a seleção como arquivo compactado
compose-attachments-menu-rename = Renomear…
compose-attachments-menu-replace = Substituir arquivo…
compose-attachments-menu-copy-name = Copiar nome
compose-attachments-menu-copy-names = Copiar nomes
compose-attachments-menu-move = Mover
compose-attachments-menu-move-selection = Mover a seleção
compose-attachments-menu-move-earlier = Uma posição antes
compose-attachments-menu-move-later = Uma posição depois
compose-attachments-menu-move-first = Para o início
compose-attachments-menu-move-last = Para o fim
compose-attachments-menu-sort = Ordenar tudo
compose-attachments-menu-sort-selection = Ordenar a seleção
compose-attachments-menu-sort-name-asc = Nome, de A a Z
compose-attachments-menu-sort-name-desc = Nome, de Z a A
compose-attachments-menu-sort-size-asc = Tamanho, menores primeiro
compose-attachments-menu-sort-size-desc = Tamanho, maiores primeiro
compose-attachments-menu-sort-type-asc = Tipo, de A a Z
compose-attachments-menu-sort-type-desc = Tipo, de Z a A
compose-attachments-menu-sort-added = Ordem de inclusão
compose-attachments-menu-sort-added-unavailable = Nem todos os arquivos registram quando foram adicionados.
compose-attachments-menu-sort-reverse = Inverter a ordem
compose-attachments-menu-view = Exibição
compose-attachments-menu-attach = Anexar arquivos…
compose-attachments-menu-select = Selecionar
compose-attachments-menu-select-all = Selecionar tudo
compose-attachments-menu-remove = Remover
compose-attachments-menu-remove-all = Remover tudo
compose-attachments-menu-remove-selected = Remover a seleção
compose-attachments-menu-properties = Propriedades…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Já está no início.
compose-attachments-reason-at-end = Já está no fim.
compose-attachments-reason-single = Há apenas um arquivo.
compose-attachments-reason-all-selected = Todos os arquivos estão selecionados.
compose-attachments-reason-unavailable = Indisponível para este arquivo no momento.
compose-attachments-reason-download-off = Os downloads estão desativados pela política.
compose-attachments-reason-nothing-to-archive = Nenhum arquivo pode ser baixado.

# Rename.
compose-attachments-rename-label = Novo nome para { $name }
compose-attachments-rename-refused-empty = Digite um nome.
compose-attachments-rename-refused-control = O nome contém um caractere de controle.
compose-attachments-rename-refused-separator = O nome não pode conter / nem \.
compose-attachments-rename-refused-reserved = O nome não pode conter : * ? " < > |
compose-attachments-rename-refused-bidi = O nome contém um caractere de direção de texto que pode ocultar a extensão real.
compose-attachments-rename-refused-long = O nome tem mais de { $max } bytes.
compose-attachments-rename-refused-blocked = A política de anexos não permite este nome.
compose-attachments-rename-extension-warning = Alterar a extensão não converte o arquivo. O tipo continua sendo { $type }.
compose-attachments-rename-extension-keep = Manter { $extension }
compose-attachments-rename-extension-change = Mudar para { $extension }
compose-attachments-rename-extension-remove = Remover a extensão

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } renomeado para { $new }.
compose-attachments-renamed-duplicate = Outro arquivo da lista tem este nome.
compose-attachments-renamed-flagged = A política de anexos sinaliza este nome.
compose-attachments-stale = A lista mudou; nada foi feito.
compose-attachments-moved = { $name } movido para a posição { $position } de { $total }.
compose-attachments-moved-block = Seleção movida para as posições { $from } a { $to } de { $total }.
compose-attachments-sorted = Ordenado: { $order }.
compose-attachments-sorted-selection = Seleção ordenada: { $order }.
compose-attachments-reversed = Ordem invertida.
compose-attachments-removed = { $name } removido.
compose-attachments-removed-count = Arquivos removidos: { $count }.
compose-attachments-selected-count = Selecionados: { $count }.
compose-attachments-selection-cleared = Seleção limpa.
compose-attachments-undo = Desfazer
compose-attachments-undone = Desfeito.
compose-attachments-undo-stale = A lista mudou; nada foi desfeito.
compose-attachments-copied = Copiado.
compose-attachments-copy-failed = Não foi possível copiar para a área de transferência.
compose-attachments-replaced = { $old } substituído por { $new }.
compose-attachments-replace-failed = Não foi possível enviar { $name }; o arquivo foi mantido.
compose-attachments-replace-refused-empty = { $name } está vazio.
compose-attachments-replace-refused-size = { $name } tem mais de { $limit }.
compose-attachments-replace-refused-blocked = A política de anexos não permite { $name }.

# Archive download.
compose-attachments-archive-busy = Preparando o download…
compose-attachments-archive-done = Arquivos salvos em { $name }: { $count }.
compose-attachments-archive-single = { $name } salvo.
compose-attachments-archive-left-out = Deixados de fora pela política de anexos: { $count }.
compose-attachments-archive-refused-files = Mais de { $max } arquivos; nada foi baixado.
compose-attachments-archive-refused-bytes = Mais de { $size } no total; nada foi baixado.
compose-attachments-archive-refused-none = Nenhum arquivo pode ser baixado; nada foi salvo.
compose-attachments-archive-failed-file = Não foi possível ler { $name }; nada foi salvo.
compose-attachments-archive-failed = O download falhou; nada foi salvo.
compose-attachments-archive-cancelled = Download cancelado.

# Properties dialog.
compose-attachments-props-title = Propriedades do anexo
compose-attachments-props-title-selection = Propriedades da seleção ({ $count })
compose-attachments-props-name = Nome
compose-attachments-props-size = Tamanho
compose-attachments-props-size-value = { $size } ({ $bytes } bytes)
compose-attachments-props-size-at-least = pelo menos { $size }
compose-attachments-props-encoded = Tamanho na mensagem
compose-attachments-props-encoded-value = cerca de { $size } (estimativa)
compose-attachments-props-type = Tipo declarado
compose-attachments-props-types = Tipos
compose-attachments-props-kind = Categoria
compose-attachments-props-kind-attachment = Anexo
compose-attachments-props-position = Posição
compose-attachments-props-position-value = { $position } de { $total }
compose-attachments-props-storage = Armazenamento
compose-attachments-props-storage-local = Em espera neste dispositivo até ficar online
compose-attachments-props-storage-server = Armazenado no servidor
compose-attachments-props-policy = Política de anexos
compose-attachments-props-policy-allowed = Permitido
compose-attachments-props-policy-flagged = Sinalizado
compose-attachments-props-policy-blocked = Bloqueado
compose-attachments-props-policy-unknown = Indisponível
compose-attachments-props-source = Origem
compose-attachments-props-source-upload = Enviado deste dispositivo
compose-attachments-props-source-drop = Arrastado e solto
compose-attachments-props-source-paste = Colado
compose-attachments-props-source-forward = Encaminhado de { $subject }
compose-attachments-props-source-forward-plain = Encaminhado de uma mensagem
compose-attachments-props-source-message = Da mensagem { $subject }
compose-attachments-props-source-message-plain = De uma mensagem
compose-attachments-props-source-missing = uma mensagem que não está mais disponível
compose-attachments-props-source-cloud = Do Nextcloud
compose-attachments-props-source-replace = Arquivo substituído
compose-attachments-props-source-import = Rascunho importado
compose-attachments-props-source-none = Não registrado
compose-attachments-props-source-open = Abrir essa mensagem
compose-attachments-props-added = Adicionado
compose-attachments-props-detected = Tipo detectado
compose-attachments-props-detected-none = Não reconhecido
compose-attachments-props-detected-zip = Arquivo ZIP ou documento do Office
compose-attachments-props-detected-exe = Programa ou biblioteca do Windows
compose-attachments-props-mismatch = O conteúdo não corresponde à extensão { $extension }.
compose-attachments-props-dimensions = Dimensões
compose-attachments-props-dimensions-value = { $width } × { $height } pixels
compose-attachments-props-show-details = Mostrar detalhes
compose-attachments-props-details-loading = Lendo o arquivo…
compose-attachments-props-details-failed = Não foi possível ler o arquivo.
compose-attachments-props-count = Número de arquivos
compose-attachments-props-files = Arquivos
compose-attachments-props-close = Fechar
