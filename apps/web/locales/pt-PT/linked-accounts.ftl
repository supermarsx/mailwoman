# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: linked-accounts. Source: ../en/linked-accounts.ftl

linked-accounts-select = Conta de caixa de correio
linked-accounts-primary = Conta de início de sessão
linked-accounts-unavailable = Indisponível
linked-accounts-title = Caixas de correio associadas
linked-accounts-description = Aceda a outra caixa de correio sem perder o seu início de sessão principal. Cada caixa de correio mantém as suas próprias preferências, identidades, assinaturas, pastas e rascunhos.
linked-accounts-add = Associar uma caixa de correio
linked-accounts-address = Nome de utilizador ou endereço de e-mail
linked-accounts-password = Palavra-passe
linked-accounts-name = Nome a apresentar (opcional)
linked-accounts-verify-help = Verifique as credenciais da caixa de correio. Se esta conta exigir um segundo fator, conclua-o no passo seguinte. O seu início de sessão principal não é alterado.
linked-accounts-fields-required = Introduza um nome de utilizador e uma palavra-passe. Mantenha o nome a apresentar opcional com menos de 129 carateres.
linked-accounts-submit = Verificar e associar
linked-accounts-cancel = Cancelar
linked-accounts-disabled = A associação de caixas de correio está desativada pela política da sua conta.
linked-accounts-limit = Atingiu o número máximo de caixas de correio associadas permitido pela política.
linked-accounts-reauth = O acesso a esta caixa de correio expirou. Renove o acesso para continuar a utilizá-la.
linked-accounts-unlink = Desassociar caixa de correio
linked-accounts-unlink-confirm = Confirmar desassociação
linked-accounts-open = Abrir caixa de correio
linked-accounts-unlink-help = Isto remove o acesso através da sua conta principal. Não elimina a caixa de correio nem as respetivas mensagens.
linked-accounts-switch-failed = Não foi possível abrir a caixa de correio. A sua caixa de correio anterior não foi substituída silenciosamente.
linked-accounts-changed = O seu início de sessão foi alterado. Reabra as caixas de correio associadas antes de continuar.
linked-accounts-factor-title = Verificar esta caixa de correio
linked-accounts-factor-help = Conclua o segundo fator da caixa de correio associada. Isto não altera o seu início de sessão principal.
linked-accounts-error = Não foi possível concluir o pedido da caixa de correio. Tente novamente depois de verificar a sua conta e a ligação.
linked-accounts-failed-reason = O pedido da caixa de correio não foi concluído. { $reason }
linked-accounts-switch-failed-reason = Não foi possível abrir a caixa de correio. { $reason }
linked-accounts-unlink-failed = Não foi possível desassociar a caixa de correio. { $reason }
linked-accounts-renew-gone = Esta caixa de correio já não está associada.
linked-accounts-enrollment-required = Inicie sessão nessa caixa de correio em separado para configurar o segundo fator obrigatório e tente associá-la novamente.
linked-accounts-password-change-required = Altere a palavra-passe desta caixa de correio através do respetivo início de sessão e tente associá-la novamente.
linked-accounts-challenge-expired = A verificação expirou. Volte a iniciar a associação da caixa de correio.
linked-accounts-use = Utilizar caixas de correio associadas
linked-accounts-use-help = Permitir o acesso às suas caixas de correio associadas quando o administrador o autorizar. Desativar esta opção não elimina as associações nem as respetivas caixas de correio.
linked-accounts-primary-preference = Mude para a sua conta principal para alterar esta preferência.
linked-accounts-backend-unsupported = As caixas de correio associadas suportam atualmente contas nativas verificadas IMAP, POP3 e EWS. As contas proxy e SSO não são suportadas.
linked-accounts-verification-required = Conclua a verificação de início de sessão e tente novamente.
linked-accounts-retry = Tentar novamente
linked-accounts-first = Principal
linked-accounts-first-help = Abre primeiro após o início de sessão
linked-accounts-set-first = Definir { $address } como principal
linked-accounts-set-first-short = Definir como principal
linked-accounts-unread = { $count ->
    [one] { $count } mensagem não lida
   *[other] { $count } mensagens não lidas
}
linked-accounts-first-fallback = A sua caixa de correio principal já não está disponível, pelo que foi aberta a sua conta de início de sessão.
linked-accounts-restore-fallback = A caixa de correio aberta antes de a página ser recarregada já não está ligada ou foi desativada, pelo que foi aberta a sua conta de início de sessão.
linked-accounts-moved = { $name } foi movida para a posição { $position } de { $total }.
linked-accounts-drag = Arraste para reordenar
linked-accounts-reorder-help = Arraste uma caixa de correio pela pega para alterar a ordem. A ordem é a mesma em todos os dispositivos.
linked-accounts-move-handle = Reordenar { $name }
linked-accounts-reorder-keys = Prima Alt e a seta para cima ou para baixo para mover esta caixa de correio.
linked-accounts-rename = Mudar o nome de { $address }
linked-accounts-rename-short = Mudar o nome…
linked-accounts-nickname = Alcunha (só o utilizador a vê)
linked-accounts-nickname-for = Alcunha de { $address }
linked-accounts-nickname-invalid = Utilize até { $max } carateres, sem carateres de controlo nem de direção do texto.
linked-accounts-nickname-failed = Não foi possível guardar a alcunha. Tente novamente.

# t48: renovar o acesso, caixa principal e senhas guardadas.
linked-accounts-empty = Ainda não há caixas de correio associadas. Associe uma para a abrir a partir do seletor de caixas de correio sem terminar sessão.
linked-accounts-expired = Acesso expirado
linked-accounts-open-for = Abrir { $address }
linked-accounts-primary-mailbox = Caixa de correio principal
linked-accounts-primary-mailbox-for = { $address } é a sua caixa de correio principal
linked-accounts-renew = Renovar acesso
linked-accounts-renew-credential-rejected = O servidor da caixa de correio já não aceita a palavra-passe guardada. Pode ter sido alterada.
linked-accounts-renew-done = Acesso a { $name } renovado.
linked-accounts-renew-factor = Esta caixa de correio utiliza verificação em dois passos, pelo que o acesso não se renova sozinho. Renove-o aqui quando terminar.
linked-accounts-renew-for = O acesso a { $address } expirou. Renovar acesso
linked-accounts-renew-help = Inicie novamente sessão nesta caixa de correio. A associação mantém-se: a mesma alcunha, a mesma ordem e a mesma escolha de caixa principal.
linked-accounts-renew-limit = Demasiadas tentativas de renovar esta caixa de correio. Aguarde alguns minutos e tente novamente.
linked-accounts-renew-mismatch = Esse início de sessão é de outra caixa de correio. Inicie sessão na caixa de correio para a qual esta associação foi criada.
linked-accounts-renew-other-name = Iniciar sessão com outro nome
linked-accounts-renew-password-only = Introduza a palavra-passe de { $address }. A associação mantém-se: a mesma alcunha, a mesma ordem e a mesma escolha de caixa principal.
linked-accounts-renew-password-rejected = A palavra-passe não foi aceite. Verifique-a e tente novamente.
linked-accounts-renew-policy = O seu administrador não permite guardar palavras-passe de caixas de correio, pelo que deve renovar o acesso aqui quando terminar.
linked-accounts-renew-revoked = As sessões desta caixa de correio foram terminadas, pelo que o acesso deixa de se renovar sozinho até voltar a iniciar sessão aqui.
linked-accounts-renew-submit = Renovar acesso
linked-accounts-renew-title = Renovar o acesso a { $name }
linked-accounts-renew-tooltip = Acesso expirado — renovar
linked-accounts-renew-unreachable = Não foi possível contactar o servidor da caixa de correio, pelo que a palavra-passe não foi verificada. Tente novamente mais tarde.
linked-accounts-renew-unsupported = Este tipo de caixa de correio não consegue renovar o acesso sozinho. Renove-o aqui quando terminar.
linked-accounts-renew-zero-access = O modo de acesso zero está ativo, pelo que o servidor não guarda a palavra-passe desta caixa de correio. Renove o acesso aqui quando terminar.
linked-accounts-store-help = A palavra-passe da caixa de correio é guardada cifrada neste servidor, pelo que o acesso se renova sozinho e sobrevive a reinícios. Nunca volta a ser mostrada nem enviada para o seu navegador. As caixas de correio com verificação em dois passos são renovadas iniciando novamente sessão quando o acesso terminar.
linked-accounts-store-policy = O seu administrador não permite guardar palavras-passe de caixas de correio. Renove o acesso quando terminar.
linked-accounts-store-zero-access = O modo de acesso zero está ativo, pelo que este servidor não guarda a palavra-passe da caixa de correio. Renove o acesso quando terminar.
linked-accounts-unlink-for = Desassociar { $address }
linked-accounts-unlink-title = Desassociar { $address }?
linked-accounts-avatar-change = Alterar avatar
linked-accounts-avatar-change-for = Alterar o avatar de { $name }
linked-accounts-avatar-title = Avatar
linked-accounts-avatar-kind = Tipo de avatar
linked-accounts-avatar-letter = Letra
linked-accounts-avatar-icon = Ícone
linked-accounts-avatar-letter-label = Letra
linked-accounts-avatar-letter-help = Um ou { $max } caracteres. Deixe vazio para mostrar as iniciais.
linked-accounts-avatar-letter-invalid = Use até { $max } caracteres, sem espaços nem caracteres ocultos.
linked-accounts-avatar-icon-choose = Ícone
linked-accounts-avatar-background = Fundo
linked-accounts-avatar-background-lower = o fundo
linked-accounts-avatar-letter-colour = Cor da letra
linked-accounts-avatar-icon-colour = Cor do ícone
linked-accounts-avatar-default = Predefinido
linked-accounts-avatar-auto = Automático
linked-accounts-avatar-auto-note = Cor automática: { $ratio }:1 em relação ao fundo, o que cumpre o nível AA das WCAG.
linked-accounts-avatar-contrast-ok = Contraste de { $ratio }:1 em relação ao fundo, o que cumpre o nível AA das WCAG.
linked-accounts-avatar-contrast-low = Contraste baixo: { $ratio }:1 em relação ao fundo. O nível AA das WCAG exige 4,5:1.
linked-accounts-avatar-use-auto = Usar automático
linked-accounts-avatar-reset = Repor
linked-accounts-avatar-save = Guardar
linked-accounts-avatar-failed = Não foi possível guardar o avatar. Tente novamente.
linked-accounts-avatar-icon-briefcase = Pasta executiva
linked-accounts-avatar-icon-office = Edifício de escritórios
linked-accounts-avatar-icon-laptop = Portátil
linked-accounts-avatar-icon-team = Equipa
linked-accounts-avatar-icon-store = Loja
linked-accounts-avatar-icon-chart = Gráfico
linked-accounts-avatar-icon-house = Casa
linked-accounts-avatar-icon-heart-home = Casa com coração
linked-accounts-avatar-icon-family = Família
linked-accounts-avatar-icon-person = Pessoa
linked-accounts-avatar-icon-smile = Sorriso
linked-accounts-avatar-icon-star = Estrela
linked-accounts-avatar-icon-lock = Cadeado
linked-accounts-avatar-icon-shield = Escudo
linked-accounts-avatar-icon-eye-off = Olho riscado
linked-accounts-avatar-icon-key = Chave
linked-accounts-avatar-icon-gear = Engrenagem
linked-accounts-avatar-icon-crown = Coroa
linked-accounts-avatar-icon-wrench = Chave inglesa
linked-accounts-avatar-icon-bolt = Raio
linked-accounts-avatar-icon-inbox = Caixa de entrada
linked-accounts-avatar-icon-receipt = Recibo
linked-accounts-avatar-icon-bell = Sino
linked-accounts-avatar-icon-cart = Carrinho de compras
linked-accounts-avatar-icon-plane = Avião
linked-accounts-avatar-icon-school = Escola

linked-accounts-selector-visible = Mostrar { $address } no seletor de contas
linked-accounts-show-selector = Mostrar no seletor de contas
linked-accounts-hide-selector = Ocultar no seletor de contas
linked-accounts-go-to = Ir para a conta: { $address }
linked-accounts-go-to-short = Ir para a conta

linked-settings-inheritance-title = Herdar preferências da conta principal
linked-settings-inheritance-help = Os grupos selecionados usam valores da conta principal quando não há uma substituição nesta caixa. As escolhas locais e as políticas do administrador prevalecem. Temas, assinaturas, credenciais e IDs de pastas não são herdados.
linked-settings-inherited = Herdado da conta principal
linked-settings-primary-title = Gerido pela conta de início de sessão
linked-settings-primary-help = Esta secção gere a conta de início de sessão. Mude para a conta principal para a configurar. As preferências da caixa permanecem separadas.
linked-settings-primary-open = Abrir definições da conta principal

linked-login-title = Início de sessão direto
linked-login-inherit = Usar predefinição do administrador
linked-login-allow = Permitir início de sessão direto
linked-login-block = Apenas acesso vinculado
linked-login-enforced = Controlado pelo administrador

linked-accounts-preload = Pré-carregar caixas associadas
linked-accounts-preload-help = Mantém em memória as pastas e mensagens recentes das caixas associadas para mudar mais depressa. A cache de correio também deve estar ativa.

provider-oauth-title = Ligação ao fornecedor
provider-oauth-help = Ligue esta caixa ao Microsoft Graph ou à Gmail API com o registo da sua aplicação. Um administrador tem de ativar a ponte primeiro. Autorize o mesmo endereço desta caixa.
provider-oauth-provider = Fornecedor
provider-oauth-client-id = ID de cliente da aplicação
provider-oauth-tenant = Inquilino Microsoft (opcional)
provider-oauth-connect = Ligar com segurança
provider-oauth-device = Usar código de dispositivo
provider-oauth-device-help = Abra a página do fornecedor e introduza este código. Esta página verifica a aprovação automaticamente.
provider-oauth-connected = Fornecedor ligado. Recarregue para usar a nova ligação.
provider-oauth-failed = Não foi possível concluir a ligação. Verifique o registo da aplicação, as permissões da ponte e a identidade da caixa, e tente novamente.
provider-oauth-migration = Esta caixa já contém correio de outro backend. É necessária uma migração antes de mudar de fornecedor. O correio e a ligação foram preservados.

linked-accounts-connection-indicator = Mostrar ícones de ligação das caixas de correio
linked-accounts-connection-indicator-help = Mostrar um pequeno ícone de estado junto aos nomes das caixas de correio. O estado está sempre disponível nas definições de caixas associadas. Os administradores podem definir ou bloquear esta preferência.
linked-accounts-connection-unknown = Ainda não verificado

linked-accounts-preferences-title = Preferências das caixas de correio

linked-accounts-hover-folder-counts = Mostrar o número de folhas no mailbox hover

linked-accounts-hover-folder-counts-help = Parar sobre uma caixa de correio no piqueador da conta para ver contas não leidas e totalizadas para Inbox, Spam e anúncios.

linked-accounts-folder-inbox = Caixa de entrada

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } Não ler { $total } Total
linked-accounts-backend-unavailable = O servidor de correio não conseguiu concluir o início de sessão. Peça ao administrador para verificar as definições de ligação da caixa de correio.
