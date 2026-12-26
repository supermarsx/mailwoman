# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = Configure como os usuários se conectam e fazem login em cada domínio de e-mail.
domain-editor-create = Criar e configurar
domain-editor-host = Host
domain-editor-port = Porta
domain-editor-tls = Segurança da conexão
domain-editor-implicit = TLS desde o início da conexão
domain-editor-no-tls = Sem criptografia
domain-editor-plaintext-warning = Esta conexão envia credenciais e e-mails sem criptografia de transporte.
domain-editor-auth = Autenticação
domain-editor-password = Senha (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — ainda sem suporte
domain-editor-private = Permitir endereços de rede privada para { $protocol }
domain-editor-enabled = Ativado
domain-editor-disabled = Desativado
domain-editor-preferred = Preferencial
domain-editor-mode = Modo do servidor: { $mode } (definido para todo o servidor)
domain-editor-reload = Recarregar a versão do servidor
domain-editor-enable = Ativar domínio
domain-editor-disable = Desativar domínio
domain-editor-clear-preferred = Remover domínio preferencial
domain-editor-set-preferred = Definir como domínio preferencial
domain-editor-configure = Configurar { $name }
domain-editor-upstream = Configurações de conexão
domain-editor-jmap = URL da sessão JMAP
domain-editor-mail-protocol = Protocolo de e-mail de entrada
domain-editor-default = Usar o padrão do servidor
domain-editor-caldav-url = URL do CalDAV
domain-editor-carddav-url = URL do CardDAV
domain-editor-use-protocol = Configurar { $protocol }
domain-editor-detect = Detectar configurações de conexão
domain-editor-proposal = Configurações descobertas a partir de { $source }. Revise antes de aplicar.
domain-editor-oauth-warning = Este provedor exige OAuth, que não é compatível com esta configuração de conexão. Esta proposta não pode ser aplicada.
domain-editor-apply-proposal = Usar a proposta no editor
domain-editor-discovery = Política de descoberta
domain-editor-discovery-off = Desativada
domain-editor-discovery-request = Detectar a pedido do administrador
domain-editor-signin = Política de login
domain-editor-policy-help = Informe um padrão de endereço por linha. As regras da lista de bloqueio têm precedência.
domain-editor-allowlist = Lista de permissão
domain-editor-blocklist = Lista de bloqueio
domain-editor-preview = Revisar alterações
domain-editor-preview-error = O servidor não forneceu uma prévia das alterações. Nada foi salvo.
domain-editor-saved = Domínio atualizado.
domain-editor-aliases = Aliases de domínio
domain-editor-aliases-help = Os aliases compartilham a configuração deste domínio. Os nomes de usuário são enviados ao upstream como digitados.
domain-editor-hosts = Mapeamentos de hosts de login
domain-editor-hosts-help = Nomes de usuário sem domínio nestes hosts de login são expandidos para este domínio de e-mail.
domain-editor-add-aliases = Novo alias de domínio
domain-editor-add-hosts = Novo host de login
domain-editor-remove-mapping = Remover { $value }
domain-editor-remove = Remover
domain-editor-add = Adicionar
domain-editor-review = Aplicar as alterações do domínio?
domain-editor-review-help = As seguintes configurações de { $name } serão alteradas. As configurações atuais do servidor continuam em vigor até você aplicar.
domain-editor-apply = Aplicar alterações
domain-editor-change-upstream = Configurações de conexão
domain-editor-change-settings = Política de descoberta
domain-editor-change-allowlist = Lista de permissão de login
domain-editor-change-blocklist = Lista de bloqueio de login
domain-editor-confirm-delete = Excluir { $name }?
domain-editor-confirm-disable = Desativar { $name }?
domain-editor-confirm-switch = Descartar as alterações não salvas e abrir outro domínio?
domain-editor-confirm-reload = Descartar as alterações não salvas e recarregar?
domain-editor-continue = Continuar
domain-editor-delete-help = A exclusão remove a configuração e os mapeamentos deste domínio. Domínios em uso ou marcados como preferenciais ficam protegidos, a menos que você force a exclusão explicitamente.
domain-editor-force = Forçar a exclusão mesmo que este domínio seja preferencial ou tenha contas conectadas
domain-editor-stale = Este domínio mudou no servidor. Seu rascunho foi preservado. Recarregue a versão do servidor antes de tentar novamente.
domain-editor-none = Nenhum
domain-editor-private-summary = endereços privados permitidos
domain-editor-before = Antes
domain-editor-after = Depois
domain-editor-diagnostics = Verificações de conexão e DNS
domain-editor-probe-help = Os testes usam as configurações de conexão salvas. Nenhuma credencial de login nem e-mail é enviado. São permitidas no máximo seis verificações por minuto.
domain-editor-save-before-probe = Aplique ou descarte seu rascunho antes de testar as configurações salvas.
domain-editor-test-connection = Testar conexões salvas
domain-editor-test-dns = Verificar DNS
domain-editor-probe-ran = Última verificação de conexão: { $time }
domain-editor-no-endpoints = Nenhum endpoint específico do domínio está configurado. Esta verificação não testa o padrão do servidor.
domain-editor-reachable = Verificação de conexão aprovada
domain-editor-unreachable = Verificação de conexão com falha
domain-editor-tls-unavailable = Detalhes de TLS do par indisponíveis
domain-editor-cert-expiry = O certificado expira em { $date } (faltam { $days } dias).
domain-editor-capabilities = Recursos anunciados
domain-editor-dns-absent = Nenhum registro DNS correspondente foi encontrado.
domain-editor-srv-order = prioridade { $priority }, peso { $weight }
domain-editor-blocked-title = Contas bloqueadas por falta de configurações de conexão
domain-editor-blocked-count = { $count } contas precisam da configuração do domínio antes de poderem fazer login.
domain-editor-blocked-domain-count = { $count } contas afetadas
domain-editor-import-host = Servidor usado anteriormente: { $host }
domain-editor-upstream-choices = Origens JMAP configuradas anteriormente
domain-editor-choose-upstream = Escolha uma origem para revisar
domain-editor-back-list = Voltar aos domínios
domain-editor-pages = Páginas de configuração do domínio
domain-page-overview = Visão geral
domain-page-connections = Conexões e descoberta
domain-page-policy = Política de login
domain-page-aliases = Aliases de domínio
domain-page-hosts = Nomes de host de login
domain-page-diagnostics = Diagnóstico
domain-attachments-scope = Testa as regras de anexos salvas no servidor e no domínio { $domain }. Esta prévia não inclui as regras específicas de cada caixa de correio.
domain-attachments-open-settings = Abrir configurações de anexos
domain-editor-overview-help = Abra uma página de configuração para alterar conexões, autenticação, regras de acesso ou mapeamentos de domínio. Cada conexão tem seu próprio editor dedicado.
domain-list-edit = Editar
domain-list-clone = Clonar
domain-clone-help = Copie conexões, configurações de descoberta e regras de login para um novo domínio desativado. Os aliases de domínio, os nomes de host de login e a atribuição de domínio preferencial permanecem com o original. Revise o novo domínio antes de ativá-lo.
domain-list-quick-add = Adição rápida
domain-list-guided-add = Adição guiada
domain-list-search = Buscar um domínio
domain-list-no-match = Nenhum domínio corresponde a esta busca.
domain-list-status = Status
domain-list-connections = Conexões
domain-list-actions = Ações
domain-list-connections-enabled = Conexões ativadas ({ $active } de { $total })
domain-list-actions-for = Ações para { $name }
domain-policy-how-title = Como estas regras decidem o acesso
domain-policy-how = Estas regras controlam o login nas caixas de correio deste domínio. O serviço de e-mail precisa aceitar as credenciais primeiro. Um domínio desativado recusa o login; caso contrário, qualquer regra correspondente da lista de bloqueio prevalece, mesmo que uma regra da lista de permissão também corresponda.
domain-policy-pattern-title = Padrões de endereço e exemplos
domain-policy-patterns = Informe um endereço de e-mail ou padrão por linha. A correspondência ignora maiúsculas e minúsculas. Use * para qualquer sequência de caracteres: alice@example.com corresponde a um único endereço, *@example.com a esse domínio e sales*@example.com a endereços que começam com sales. São padrões simples com curingas, não expressões regulares; ? não tem significado especial.
domain-policy-empty-title = O que significam listas vazias
domain-policy-empty = Uma lista de permissão vazia não acrescenta restrição de endereço. Quando contém uma regra, o endereço precisa corresponder a pelo menos uma regra da lista. Uma lista de bloqueio vazia não bloqueia endereços adicionais. Estas listas nunca contornam contas desativadas nem outras proteções de login.
domain-policy-alias-title = Aliases e nomes de usuário sem domínio
domain-policy-alias = Os endereços de alias são comparados pelo domínio pai: alice@alias.example é verificado como alice@parent.example. Nomes de usuário sem domínio são expandidos pelo mapeamento de host de login configurado ou pelo domínio preferencial. Estas verificações de política não alteram o formato do nome de autenticação configurado para o backend de e-mail.
domain-policy-limits-title = Escopo, salvamento e solução de problemas
domain-policy-limits = Estas são regras de endereço, não listas de permissão de IP ou de nome de host, e não concedem acesso de administrador. Revise e aplique as alterações para salvá-las. Uma recusa ainda pode aparecer como credenciais inválidas quando as mensagens detalhadas de recusa estão desativadas. Use os logs de login para distinguir a rejeição por política de falhas do provedor, da rede ou da autenticação. Política de país, restrições de IP de origem, ritmo de novas tentativas e autenticação adicional continuam sendo controles separados.
domain-alias-new = Adicionar alias
domain-alias-edit = Editar alias
domain-alias-clone = Clonar alias
domain-alias-name = Domínio do alias
domain-alias-editor-help = Os aliases herdam a configuração do domínio pai. Informe o nome completo do domínio do alias. A edição renomeia o alias de forma atômica; a clonagem cria outro alias para o mesmo domínio pai.
domain-alias-forbidden = Você não tem permissão para alterar aliases de domínio.

domain-overview-accounts = Contas conectadas

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-login-test-address = Endereço da caixa postal

domain-login-test-address-invalid = Insira um endereço de caixa de correio completo neste domínio ou um de seus aliases configurados.

domain-login-test-checking = Testando login…

domain-login-test-egress = Conexões de saída

domain-login-test-ews-grants = Verifique se o bridge-ews está aprovado, habilitado e com acesso de back-end à rede e à conta.

domain-login-test-ews-missing = A ponte EWS não está registrada. Um administrador deve registrar o bridge-ews, aprová-lo e conceder acesso de back-end à rede e à conta antes de habilitá-lo.

domain-login-test-ews-policy = Revise a política do EWS

domain-login-test-ews-register = Registrar ponte EWS

domain-login-test-ews-review = Verifique a ponte EWS, as permissões do recurso de caixa de correio e o acesso de saída ao Exchange. Pergunte a um administrador se você não tiver acesso.

domain-login-test-failed = O servidor { $protocol } não concluiu a verificação de autenticação.

domain-login-test-features = Permissões de recursos

domain-login-test-help = Verifique uma senha usando o upstream salvo para este domínio. Isso testa a autenticação criptografada IMAP, POP3, JMAP ou EWS. A verificação não cria nenhuma conta ou sessão Mailwoman e não salva nenhuma senha.

domain-login-test-password = Senha ascendente

domain-login-test-policy = { $protocol } a autenticação foi recusada pela política atual.

domain-login-test-rejected = O servidor { $protocol } rejeitou as credenciais.

domain-login-test-run = Teste de login

domain-login-test-success = O servidor { $protocol } aceitou as credenciais em { $ms } ms.

domain-login-test-timeout = O servidor { $protocol } não respondeu a tempo.

domain-login-test-title = Testar o login de uma conta

domain-login-test-tls = { $protocol } não foi possível estabelecer uma conexão TLS confiável.

domain-login-test-unavailable = Salve e ative um back-end de e-mail compatível para este domínio antes de testar seu login.

domain-login-test-unsupported = Esta configuração { $protocol } não suporta verificação de senha protegida.
