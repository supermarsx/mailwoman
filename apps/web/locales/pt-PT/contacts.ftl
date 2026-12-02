# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: contacts. Source: ../en/contacts.ftl

contacts-title = Contactos
contacts-search = Pesquisar contactos
contacts-new = Novo contacto
contacts-find-duplicates = Procurar duplicados
contacts-loading = A carregar…
contacts-address-card = Informações do contacto
contacts-address-recipients = Mostrar destinatários
contacts-address-save = Guardar contacto
contacts-address-compose = Enviar mensagem
contacts-address-unsaved = Este endereço não está guardado nos seus contactos.
contacts-address-book = Livro de endereços
contacts-address-lookup-failed = Não foi possível carregar as informações do contacto. Tente novamente.
contacts-address-save-failed = Não foi possível guardar o contacto. Tente novamente.
contacts-address-saved = Contacto guardado.
contacts-address-loading = A carregar o contacto…
contacts-none = Sem contactos.
contacts-list = Lista de contactos
contacts-favorite = Adicionar { $name } aos favoritos
contacts-export-vcard = Exportar vCard
contacts-export-csv = Exportar CSV
contacts-select-hint = Selecione um contacto para ver o respetivo cartão.

# -- Sidebar -----------------------------------------------------------------
contacts-books-groups = Livros de endereços e grupos
contacts-address-books = Livros de endereços
contacts-all = Todos os contactos
contacts-favorites = Favoritos
contacts-groups = Grupos
contacts-new-group = Novo grupo
contacts-new-group-name = Nome do novo grupo
contacts-group-name-placeholder = Nome do grupo
contacts-create = Criar
contacts-data = Dados
contacts-import = Importar…

# -- Business card -----------------------------------------------------------
contacts-card = Contacto { $name }
contacts-favorited = Nos favoritos
contacts-favorite-action = Favorito
contacts-email = E-mail
contacts-phone = Telefone
contacts-dates = Datas
contacts-groups-label = Grupos
contacts-notes = Notas
contacts-security-key = Chave de segurança
contacts-key-on-file = Existe uma chave ou certificado registado. É apresentado apenas a título informativo.
contacts-no-key = Nenhuma chave guardada.
contacts-directory-security = Segurança do diretório
contacts-member-of = Membro de
contacts-group-membership = Membros de { $name }

# -- Editor ------------------------------------------------------------------
contacts-new-contact = Novo contacto
contacts-edit-contact = Editar contacto
contacts-full-name = Nome completo
contacts-given = Nome próprio
contacts-given-placeholder = Nome
contacts-surname = Apelido
contacts-surname-placeholder = Apelido
contacts-organization = Organização
contacts-job-title = Cargo
contacts-job-title-placeholder = Cargo
contacts-email-n = E-mail { $n }
contacts-email-label = Etiqueta do e-mail { $n }
contacts-email-label-placeholder = trabalho
contacts-remove-email = Remover e-mail { $n }
contacts-add-email = Adicionar e-mail
contacts-phone-n = Telefone { $n }
contacts-remove-phone = Remover telefone { $n }
contacts-add-phone = Adicionar telefone
contacts-security-key-label = Chave de segurança (marcador opaco)
contacts-security-key-placeholder = Chave PGP / certificado S-MIME (apenas visualização)
contacts-favorite-word = Favorito

# -- Import dialog -----------------------------------------------------------
contacts-import-title = Importar contactos
contacts-imported = { $count ->
    [one] Foi importado { $count } contacto
   *[other] Foram importados { $count } contactos
}.
contacts-import-hint = Cole um vCard (.vcf) ou CSV, ou escolha um ficheiro. O formato é detetado automaticamente.
contacts-import-file = Importar ficheiro
contacts-paste = Colar vCard ou CSV
contacts-preview = Pré-visualizar
contacts-map-columns = Mapear colunas
contacts-col = Coluna
contacts-maps-to = Corresponde a
contacts-sample = Exemplo
contacts-map-column = Mapear coluna { $header }
contacts-preview-count = Pré-visualizar ({ $count })
contacts-import-preview = Pré-visualização da importação
contacts-no-name = (sem nome)
contacts-no-email = sem e-mail
contacts-import-n = Importar { $count ->
    [one] { $count } contacto
   *[other] { $count } contactos
}

# -- Merge dialog ------------------------------------------------------------
contacts-merge-title = Unir duplicados
contacts-merge-review-hint = Reveja o cartão unido. Os outros cartões ficam marcados como eliminados (reversível).
contacts-merged-preview = Pré-visualização da união
contacts-emails = E-mails
contacts-phones = Telefones
contacts-merge-confirm = Unir contactos
contacts-no-duplicates = Não foram encontrados duplicados.
contacts-possible-duplicates = { $count } possíveis duplicados
contacts-review-merge = Rever união

contacts-editor-person = Nome e trabalho
contacts-editor-reach = E-mail e telefone
contacts-editor-other = Notas e preferências
contacts-editor-save-error = Não foi possível guardar o contacto. As suas alterações continuam aqui. Tente novamente.

contacts-group-editor-help = Crie um grupo num livro de endereços e, depois, adicione membros a partir dos respetivos cartões de contacto.
contacts-group-details = Detalhes do grupo
contacts-group-save-error = Não foi possível guardar o grupo. As suas alterações continuam aqui. Tente novamente.

contacts-edit-group = Editar grupo de contactos
contacts-edit-named-group = Editar grupo { $name }
contacts-group-name = Nome do grupo
contacts-group-edit-help = Atualize o nome deste grupo. O livro de endereços e os membros mantêm-se inalterados.

# -- Páginas de gestão (t39 R6) ------------------------------------------------
contacts-back-to-list = Voltar aos contactos
contacts-membership-title = Membros dos grupos
contacts-membership-help = Escolha um grupo e adicione ou remova os seus membros. As alterações são guardadas à medida que as faz.
contacts-membership-no-groups = Ainda não há grupos. Crie um para começar a adicionar membros.
contacts-membership-pick = Selecione um grupo para ver os seus membros.
contacts-membership-of = Membros de { $name }
contacts-membership-members = Membros
contacts-membership-add = Escreva um nome ou endereço para adicionar um membro
contacts-membership-add-group = Escreva o nome de um grupo para adicionar este contacto
contacts-membership-count = { $count ->
    [one] 1 membro
   *[other] { $count } membros
}
contacts-membership-failed = Não foi possível guardar algumas alterações aos membros. A lista mostra o que está guardado.
contacts-membership-manage = Gerir membros dos grupos
contacts-import-source = Origem
contacts-import-book = Livro de endereços
contacts-import-review = Revisão
contacts-import-empty = Escolha um ficheiro ou cole texto vCard ou CSV e selecione Pré-visualizar. Os contactos encontrados aparecem aqui e pode excluir qualquer um deles.
contacts-merge-sets = Possíveis duplicados
contacts-merge-set = Duplicados de { $name }
contacts-merge-keep = Cartão a manter
contacts-merge-done = Unido em { $name }.
contacts-address-actions = Ações do contacto
contacts-address-save-to = Guardar nos contactos
contacts-address-goto = Ir para o contacto
contacts-address-copy = Copiar informações do contacto
contacts-address-copied = Informações do contacto copiadas.
contacts-address-copy-failed = Não foi possível copiar as informações do contacto.

# -- Partilha e favoritos (cartão, lista, ações em massa) ----------------------
contacts-share = Partilhar contacto
contacts-share-email = Enviar contacto por email
contacts-share-copy = Copiar como vCard
contacts-share-download = Transferir .vcf
contacts-share-native = Partilhar…
contacts-share-copied = vCard copiado.
contacts-share-copy-failed = Não foi possível copiar o vCard.
contacts-share-downloaded = vCard transferido.
contacts-share-failed = Não foi possível partilhar o contacto.
contacts-share-attach-failed = Não foi possível anexar o ficheiro .vcf, por isso o vCard segue no texto da mensagem.
contacts-address-saved-favorite = Contacto guardado e adicionado aos favoritos.
contacts-favorite-add = Adicionar aos favoritos
contacts-favorite-remove = Remover dos favoritos
contacts-favorite-save = Guardar e adicionar aos favoritos
contacts-favorite-added = { $name } adicionado aos favoritos.
contacts-favorite-removed = { $name } removido dos favoritos.
contacts-favorite-failed = Não foi possível atualizar os favoritos.
contacts-select-row = Selecionar { $name }
contacts-selected-count = { $count } selecionados
contacts-select-clear = Limpar seleção
contacts-bulk-actions = Ações para os contactos selecionados
contacts-bulk-favorites-added = { $count } adicionados aos favoritos.
contacts-bulk-favorites-removed = { $count } removidos dos favoritos.
contacts-row-menu = Ações para { $name }
contacts-favorites-empty = Ainda não há favoritos. Use a estrela num contacto para adicionar um.

# -- Guardar contactos de uma mensagem ---------------------------------------
contacts-save-sender = Guardar remetente como contacto
contacts-save-open-contact = Abrir contacto
contacts-save-contacts = Guardar contactos desta mensagem
contacts-save-new = Guardar novos contactos
contacts-save-recipients = Guardar todos os destinatários
contacts-save-choose = Escolher contactos…
contacts-save-own = Este é um dos seus próprios endereços.
contacts-save-automated = Parece um remetente automático (no-reply, notificações).
contacts-save-no-sender = Esta mensagem não tem endereço de remetente.
contacts-save-no-book = Nenhum livro de endereços aceita novos contactos.
contacts-save-saved-one = { $name } guardado em { $book }
contacts-save-saved-many = { $count } contactos guardados em { $book }
contacts-save-undo = Anular
contacts-save-open = Abrir
contacts-save-already = { $name } já está nos seus contactos.
contacts-save-already-many = Todos os { $count } contactos já estão guardados.
contacts-save-failed = Não foi possível guardar o contacto. Tente novamente.
contacts-save-partial = Guardados { $saved } de { $total } contactos. Os restantes não puderam ser guardados.
contacts-save-removed = Contactos guardados removidos.
contacts-save-nothing = Ninguém para guardar: todos já estão nos seus contactos, são você ou parecem automáticos.
contacts-save-note = Guardado de uma mensagem em { $date }
contacts-save-dialog-title = Guardar contactos desta mensagem
contacts-save-loading = A carregar endereços…
contacts-save-pick = Guardar { $email }
contacts-save-name = Nome
contacts-save-email = Email
contacts-save-book = Livro de endereços
contacts-save-group = Grupo
contacts-save-group-none = Sem grupo
contacts-save-book-readonly = { $name } (só de leitura)
contacts-save-show-automated = Mostrar endereços automáticos e no-reply
contacts-save-saved-heading = Já nos seus contactos
contacts-save-open-link = Abrir contacto
contacts-save-already-badge = Já guardado
contacts-save-submit =
    { $count ->
        [one] Guardar 1 contacto
       *[other] Guardar { $count } contactos
    }
contacts-save-cancel = Cancelar
contacts-save-role-from = De
contacts-save-role-replyTo = Responder para
contacts-save-role-to = Para
contacts-save-role-cc = Cc
contacts-save-role-bcc = Bcc
contacts-save-role-sender = Remetente
contacts-save-settings-title = Guardar contactos de mensagens
contacts-save-settings-enabled = Oferecer Guardar contactos desta mensagem
contacts-save-settings-enabled-help = Acrescenta o item aos menus de mensagens e ao menu Mais do leitor.
contacts-save-settings-sender = Oferecer Guardar remetente como contacto
contacts-save-settings-sender-help = Um item de um clique nos menus de mensagens.
contacts-save-settings-scope = Selecionados primeiro na janela
contacts-save-settings-scope-sender = Só o remetente
contacts-save-settings-scope-sender-replyto = Remetente e Responder para
contacts-save-settings-scope-all = Todos os da mensagem
contacts-save-settings-skip = Ignorar remetentes automáticos
contacts-save-settings-skip-help = Deixa de fora endereços no-reply, de notificações e de devolução, a não ser que os selecione.
contacts-save-settings-note = Acrescentar uma nota com a data
contacts-save-settings-note-help = A nota diz "Guardado de uma mensagem em" seguido da data.
contacts-save-settings-reply-to = Usar Responder para em remetentes de listas e notificações
contacts-save-settings-reply-to-help = Guarda o endereço Responder para em vez de De para esses remetentes.
contacts-save-settings-book = Livro de endereços
contacts-save-settings-book-default = Livro de endereços predefinido

contacts-visit-domain = Abrir { $domain } num novo separador
