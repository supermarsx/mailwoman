# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = Conta da caixa de correio
linked-accounts-primary = Conta de login
linked-accounts-unavailable = Indisponível
linked-accounts-title = Caixas de correio vinculadas
linked-accounts-description = Acesse outra caixa de correio mantendo o seu login principal. Cada caixa mantém suas próprias preferências, identidades, assinaturas, pastas e rascunhos.
linked-accounts-add = Vincular uma caixa de correio
linked-accounts-address = Nome de usuário ou endereço de e-mail
linked-accounts-password = Senha
linked-accounts-name = Nome de exibição (opcional)
linked-accounts-verify-help = Verifique as credenciais da caixa de correio. Se esta conta exigir um segundo fator, conclua-o na próxima etapa. Seu login principal permanece inalterado.
linked-accounts-fields-required = Informe um nome de usuário e uma senha. Mantenha o nome de exibição opcional com menos de 129 caracteres.
linked-accounts-submit = Verificar e vincular
linked-accounts-cancel = Cancelar
linked-accounts-disabled = A vinculação de caixas de correio está desativada pela política da sua conta.
linked-accounts-limit = Você atingiu o número máximo de caixas de correio vinculadas permitido pela política.
linked-accounts-reauth = O acesso a esta caixa de correio expirou. Renove o acesso para continuar usando-a.
linked-accounts-unlink = Desvincular caixa de correio
linked-accounts-unlink-confirm = Confirmar desvinculação
linked-accounts-open = Abrir caixa de correio
linked-accounts-unlink-help = Isso remove o acesso pela sua conta principal. Não exclui a caixa de correio nem as mensagens dela.
linked-accounts-switch-failed = Não foi possível abrir a caixa de correio. Sua caixa anterior não foi substituída silenciosamente.
linked-accounts-changed = Seu login mudou. Reabra as caixas de correio vinculadas antes de continuar.
linked-accounts-factor-title = Verificar esta caixa de correio
linked-accounts-factor-help = Conclua o segundo fator da caixa de correio vinculada. Isso não altera o seu login principal.
linked-accounts-error = Não foi possível concluir a solicitação da caixa de correio. Tente novamente depois de verificar sua conta e sua conexão.
linked-accounts-failed-reason = A solicitação da caixa de correio não foi concluída. { $reason }
linked-accounts-switch-failed-reason = Não foi possível abrir a caixa de correio. { $reason }
linked-accounts-unlink-failed = Não foi possível desvincular a caixa de correio. { $reason }
linked-accounts-renew-gone = Esta caixa de correio não está mais vinculada.
linked-accounts-enrollment-required = Configure o segundo fator exigido fazendo login separadamente nessa caixa de correio e tente vinculá-la novamente.
linked-accounts-password-change-required = Altere a senha desta caixa de correio pelo login dela e tente vinculá-la novamente.
linked-accounts-challenge-expired = A verificação expirou. Comece a vincular a caixa de correio novamente.
linked-accounts-use = Usar caixas de correio vinculadas
linked-accounts-use-help = Permite o acesso às suas caixas de correio vinculadas quando o administrador permitir. Desativar isso não exclui os vínculos nem as caixas de correio.
linked-accounts-primary-preference = Mude para a sua conta principal para alterar esta preferência.
linked-accounts-backend-unsupported = As caixas de correio vinculadas atualmente aceitam contas nativas IMAP, POP3 e EWS verificadas. Contas de proxy e SSO não são aceitas.
linked-accounts-verification-required = Conclua a verificação do login e tente novamente.
linked-accounts-retry = Tentar novamente
linked-accounts-first = Principal
linked-accounts-first-help = Abre primeiro após o login
linked-accounts-set-first = Definir { $address } como principal
linked-accounts-set-first-short = Definir como principal
linked-accounts-unread = { $count ->
    [one] { $count } mensagem não lida
   *[other] { $count } mensagens não lidas
}
linked-accounts-first-fallback = Sua caixa de correio principal não está mais disponível, então a conta de login foi aberta.
linked-accounts-restore-fallback = A caixa de correio aberta antes de a página recarregar não está mais vinculada ou foi desativada, então a conta de login foi aberta.
linked-accounts-moved = { $name } movida para a posição { $position } de { $total }.
linked-accounts-drag = Arraste para reordenar
linked-accounts-reorder-help = Arraste uma caixa de correio pela alça para mudar a ordem. A ordem é a mesma em todos os dispositivos.
linked-accounts-move-handle = Reordenar { $name }
linked-accounts-reorder-keys = Pressione Alt e a seta para cima ou para baixo para mover esta caixa de correio.
linked-accounts-rename = Renomear { $address }
linked-accounts-rename-short = Renomear…
linked-accounts-nickname = Apelido (só você vê)
linked-accounts-nickname-for = Apelido para { $address }
linked-accounts-nickname-invalid = Use até { $max } caracteres, sem caracteres de controle nem de direção de texto.
linked-accounts-nickname-failed = Não foi possível salvar o apelido. Tente novamente.
linked-accounts-primary-mailbox = Caixa de correio principal
linked-accounts-primary-mailbox-for = { $address } é a sua caixa de correio principal
linked-accounts-expired = Acesso expirado
linked-accounts-renew = Renovar acesso
linked-accounts-renew-tooltip = Acesso expirado — renovar
linked-accounts-renew-for = O acesso a { $address } expirou. Renovar acesso
linked-accounts-renew-title = Renovar o acesso a { $name }
linked-accounts-renew-help = Faça login novamente nesta caixa de correio. O vínculo permanece como está: mesmo apelido, ordem e escolha de principal.
linked-accounts-renew-submit = Renovar acesso
linked-accounts-renew-done = Acesso a { $name } renovado.
linked-accounts-renew-mismatch = Esse login é de outra caixa de correio. Entre com a caixa de correio para a qual este vínculo foi criado.
linked-accounts-renew-password-rejected = A senha não foi aceita. Verifique-a e tente novamente.
linked-accounts-renew-password-only = Informe a senha de { $address }. O vínculo permanece como está: mesmo apelido, ordem e escolha de principal.
linked-accounts-renew-other-name = Entrar com outro nome
linked-accounts-renew-unreachable = Não foi possível alcançar o servidor da caixa de correio, então a senha não foi verificada. Tente novamente mais tarde.
linked-accounts-renew-limit = Muitas tentativas de renovar esta caixa de correio. Aguarde alguns minutos e tente novamente.
linked-accounts-renew-credential-rejected = O servidor da caixa de correio não aceita mais a senha salva. Ela pode ter sido alterada.
linked-accounts-renew-factor = Esta caixa de correio usa verificação em duas etapas, então o acesso não pode ser renovado sozinho. Renove-o aqui quando terminar.
linked-accounts-renew-zero-access = O modo zero-access está ativado, então o servidor não guarda a senha desta caixa de correio. Renove o acesso aqui quando terminar.
linked-accounts-renew-policy = Seu administrador não permite senhas de caixas de correio salvas, então renove o acesso aqui quando terminar.
linked-accounts-renew-unsupported = Este tipo de caixa de correio não pode renovar o acesso sozinho. Renove-o aqui quando terminar.
linked-accounts-store-help = A senha da caixa de correio é mantida criptografada neste servidor, então o acesso é renovado sozinho e sobrevive a reinicializações. Ela nunca é exibida novamente nem enviada ao seu navegador. Caixas de correio com verificação em duas etapas são renovadas fazendo login novamente quando o acesso termina.
linked-accounts-store-zero-access = O modo zero-access está ativado, então este servidor não guardará a senha da caixa de correio. Renove o acesso quando terminar.
linked-accounts-store-policy = Seu administrador não permite senhas de caixas de correio salvas. Renove o acesso quando terminar.
linked-accounts-open-for = Abrir { $address }
linked-accounts-unlink-for = Desvincular { $address }
linked-accounts-unlink-title = Desvincular { $address }?
linked-accounts-renew-revoked = As sessões desta caixa de correio foram encerradas, então o acesso dela não será mais renovado sozinho até você fazer login novamente aqui.
linked-accounts-empty = Nenhuma caixa de correio vinculada ainda. Vincule uma para abri-la pelo seletor de caixas de correio sem sair.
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
linked-accounts-avatar-background = Plano de fundo
linked-accounts-avatar-background-lower = o plano de fundo
linked-accounts-avatar-letter-colour = Cor da letra
linked-accounts-avatar-icon-colour = Cor do ícone
linked-accounts-avatar-default = Padrão
linked-accounts-avatar-auto = Automático
linked-accounts-avatar-auto-note = Cor automática: { $ratio }:1 em relação ao plano de fundo, o que atende ao WCAG AA.
linked-accounts-avatar-contrast-ok = Contraste { $ratio }:1 em relação ao plano de fundo, o que atende ao WCAG AA.
linked-accounts-avatar-contrast-low = Contraste baixo: { $ratio }:1 em relação ao plano de fundo. O WCAG AA exige 4,5:1.
linked-accounts-avatar-use-auto = Usar automático
linked-accounts-avatar-reset = Redefinir
linked-accounts-avatar-save = Salvar
linked-accounts-avatar-failed = Não foi possível salvar o avatar. Tente novamente.
linked-accounts-avatar-icon-briefcase = Maleta
linked-accounts-avatar-icon-office = Prédio comercial
linked-accounts-avatar-icon-laptop = Notebook
linked-accounts-avatar-icon-team = Equipe
linked-accounts-avatar-icon-store = Loja
linked-accounts-avatar-icon-chart = Gráfico
linked-accounts-avatar-icon-house = Casa
linked-accounts-avatar-icon-heart-home = Casa com um coração
linked-accounts-avatar-icon-family = Família
linked-accounts-avatar-icon-person = Pessoa
linked-accounts-avatar-icon-smile = Sorriso
linked-accounts-avatar-icon-star = Estrela
linked-accounts-avatar-icon-lock = Cadeado
linked-accounts-avatar-icon-shield = Escudo
linked-accounts-avatar-icon-eye-off = Olho oculto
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
linked-accounts-go-to = Ir para a conta: { $address }
linked-accounts-go-to-short = Ir para a conta

linked-settings-inheritance-title = Herdar preferências da conta principal
linked-settings-inheritance-help = Os grupos selecionados usam valores da conta principal quando não há uma substituição nesta caixa. As escolhas locais e as políticas do administrador prevalecem. Temas, assinaturas, credenciais e IDs de pastas não são herdados.
linked-settings-inherited = Herdado da conta principal
linked-settings-primary-title = Gerenciado pela conta de login
linked-settings-primary-help = Esta seção gerencia a conta de login. Mude para a conta principal para configurá-la. As preferências da caixa permanecem separadas.
linked-settings-primary-open = Abrir configurações da conta principal

linked-login-title = Login direto
linked-login-inherit = Usar padrão do administrador
linked-login-allow = Permitir login direto
linked-login-block = Somente acesso vinculado
linked-login-enforced = Controlado pelo administrador

linked-accounts-preload = Pré-carregar caixas vinculadas
linked-accounts-preload-help = Mantém em memória as pastas e mensagens recentes das caixas vinculadas para alternar mais rápido. O cache de correio também deve estar ativado.

provider-oauth-title = Conexão ao provedor
provider-oauth-help = Conecte esta caixa ao Microsoft Graph ou à Gmail API usando o registro do seu aplicativo. Um administrador deve ativar a ponte primeiro. Autorize o mesmo endereço desta caixa.
provider-oauth-provider = Provedor
provider-oauth-client-id = ID de cliente do aplicativo
provider-oauth-tenant = Locatário Microsoft (opcional)
provider-oauth-connect = Conectar com segurança
provider-oauth-device = Usar código de dispositivo
provider-oauth-device-help = Abra a página do provedor e insira este código. Esta página verifica a aprovação automaticamente.
provider-oauth-connected = Provedor conectado. Recarregue para usar a nova conexão.
provider-oauth-failed = Não foi possível concluir a conexão. Confira o registro do aplicativo, as permissões da ponte e a identidade da caixa e tente novamente.
provider-oauth-migration = Esta caixa já contém mensagens de outro backend. É necessária uma migração antes de mudar de provedor. As mensagens e a conexão foram preservadas.

linked-accounts-connection-indicator = Mostrar ícones de conexão das caixas de correio
linked-accounts-connection-indicator-help = Mostrar um pequeno ícone de status ao lado dos nomes das caixas de correio. O status está sempre disponível nas configurações de caixas vinculadas. Administradores podem definir ou bloquear esta preferência.
linked-accounts-connection-unknown = Ainda não verificado

linked-accounts-preferences-title = Preferências das caixas de correio

linked-accounts-selector-visible = Show em { $address } No conto de seleção

linked-accounts-show-selector = Mostrar em conta selector

linked-accounts-hide-selector = Escondendo-se do Account Selector

linked-accounts-hover-folder-counts = Mostrar o número de folhas no mailbox hover

linked-accounts-hover-folder-counts-help = Parar sobre uma caixa de correio no piqueador da conta para ver contas não leidas e totalizadas para Inbox, Spam e anúncios.

linked-accounts-folder-inbox = Caixa de entrada

linked-accounts-folder-spam = Spam

linked-accounts-folder-count-line = { $folder } — { $unread } Não ler { $total } Total
linked-accounts-backend-unavailable = O servidor de e-mail não conseguiu concluir o login. Peça ao administrador para verificar as configurações de conexão da caixa postal.
