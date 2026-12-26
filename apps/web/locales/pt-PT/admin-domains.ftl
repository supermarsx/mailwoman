# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: admin-domains. Source: ../en/admin-domains.ftl

domain-editor-intro = Configure como os utilizadores se ligam e iniciam sessão em cada domínio de correio.
domain-login-test-title = Testar o início de sessão de uma conta
domain-login-test-help = Verifique uma palavra-passe com o servidor configurado para este domínio. O teste utiliza autenticação encriptada por IMAP, POP3, JMAP ou EWS, sem criar contas ou sessões no Mailwoman nem guardar a palavra-passe.
domain-login-test-address = Endereço da caixa de correio
domain-login-test-password = Palavra-passe do servidor
domain-login-test-address-invalid = Introduza um endereço completo deste domínio ou de um alias configurado.
domain-login-test-run = Testar início de sessão
domain-login-test-checking = A testar o início de sessão…
domain-login-test-success = O servidor { $protocol } aceitou as credenciais em { $ms } ms.
domain-login-test-rejected = O servidor { $protocol } recusou as credenciais.
domain-login-test-tls = O protocolo { $protocol } não conseguiu estabelecer uma ligação TLS de confiança.
domain-login-test-timeout = O servidor { $protocol } não respondeu a tempo.
domain-login-test-policy = A política atual recusou a autenticação { $protocol }.
domain-login-test-unsupported = Esta configuração { $protocol } não permite testar a palavra-passe através de uma ligação protegida.
domain-login-test-failed = O servidor { $protocol } não concluiu o teste de autenticação.
domain-login-test-unavailable = Guarde e ative um servidor de correio compatível para este domínio antes de testar o início de sessão.
domain-editor-create = Criar e configurar
domain-editor-host = Anfitrião
domain-editor-port = Porta
domain-editor-tls = Segurança da ligação
domain-editor-implicit = TLS desde o início da ligação
domain-editor-no-tls = Sem encriptação
domain-editor-plaintext-warning = Esta ligação envia credenciais e correio sem encriptação do transporte.
domain-editor-auth = Autenticação
domain-editor-password = Palavra-passe (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — ainda não suportado
domain-editor-private = Permitir endereços de rede privada para { $protocol }
domain-editor-enabled = Ativado
domain-editor-disabled = Desativado
domain-editor-preferred = Preferido
domain-editor-mode = Modo do servidor: { $mode } (definido para todo o servidor)
domain-editor-reload = Recarregar a versão do servidor
domain-editor-enable = Ativar domínio
domain-editor-disable = Desativar domínio
domain-editor-clear-preferred = Limpar domínio preferido
domain-editor-set-preferred = Definir como domínio preferido
domain-editor-configure = Configurar { $name }
domain-editor-upstream = Definições de ligação
domain-editor-jmap = URL da sessão JMAP
domain-editor-mail-protocol = Protocolo de correio de entrada
domain-editor-default = Usar a predefinição do servidor
domain-editor-caldav-url = URL CalDAV
domain-editor-carddav-url = URL CardDAV
domain-editor-use-protocol = Configurar { $protocol }
domain-editor-detect = Detetar definições de ligação
domain-editor-proposal = Definições descobertas a partir de { $source }. Reveja-as antes de as aplicar.
domain-editor-oauth-warning = Este fornecedor exige OAuth, que esta configuração de ligação não suporta. Esta proposta não pode ser aplicada.
domain-editor-apply-proposal = Usar a proposta no editor
domain-editor-discovery = Política de deteção
domain-editor-discovery-off = Desativada
domain-editor-discovery-request = Detetar a pedido do administrador
domain-editor-signin = Política de início de sessão
domain-editor-policy-help = Introduza um padrão de endereço por linha. As regras da lista de bloqueios têm prioridade.
domain-editor-allowlist = Lista de permissões
domain-editor-blocklist = Lista de bloqueios
domain-editor-preview = Rever alterações
domain-editor-preview-error = O servidor não forneceu uma pré-visualização das alterações. Nada foi guardado.
domain-editor-saved = Domínio atualizado.
domain-editor-aliases = Aliases de domínio
domain-editor-aliases-help = Os aliases partilham a configuração deste domínio. Os nomes de utilizador são enviados ao servidor a montante tal como foram introduzidos.
domain-editor-hosts = Mapeamentos de anfitriões de início de sessão
domain-editor-hosts-help = Os nomes de utilizador simples nestes anfitriões de início de sessão são expandidos para este domínio de correio.
domain-editor-add-aliases = Novo alias de domínio
domain-editor-add-hosts = Novo anfitrião de início de sessão
domain-editor-remove-mapping = Remover { $value }
domain-editor-remove = Remover
domain-editor-add = Adicionar
domain-editor-review = Aplicar as alterações ao domínio?
domain-editor-review-help = As seguintes definições vão mudar em { $name }. As definições atuais do servidor mantêm-se em vigor até as aplicar.
domain-editor-apply = Aplicar alterações
domain-editor-change-upstream = Definições de ligação
domain-editor-change-settings = Política de deteção
domain-editor-change-allowlist = Lista de permissões de início de sessão
domain-editor-change-blocklist = Lista de bloqueios de início de sessão
domain-editor-confirm-delete = Eliminar { $name }?
domain-editor-confirm-disable = Desativar { $name }?
domain-editor-confirm-switch = Descartar as alterações não guardadas e abrir outro domínio?
domain-editor-confirm-reload = Descartar as alterações não guardadas e recarregar?
domain-editor-continue = Continuar
domain-editor-delete-help = A eliminação remove a configuração e os mapeamentos deste domínio. Os domínios em uso ou marcados como preferidos estão protegidos, a menos que force explicitamente a eliminação.
domain-editor-force = Forçar a eliminação mesmo que este domínio seja o preferido ou tenha contas com sessão iniciada
domain-editor-stale = Este domínio foi alterado no servidor. O seu rascunho foi preservado. Recarregue a versão do servidor antes de tentar novamente.
domain-editor-none = Nenhum
domain-editor-private-summary = endereços privados permitidos
domain-editor-before = Antes
domain-editor-after = Depois
domain-editor-diagnostics = Verificações de ligação e DNS
domain-editor-probe-help = Os testes usam as definições de ligação guardadas. Não são enviadas credenciais de início de sessão nem correio. São permitidas no máximo seis verificações por minuto.
domain-editor-save-before-probe = Aplique ou descarte o seu rascunho antes de testar as definições guardadas.
domain-editor-test-connection = Testar ligações guardadas
domain-editor-test-dns = Verificar DNS
domain-editor-probe-ran = Última verificação de ligação: { $time }
domain-editor-no-endpoints = Não há endpoints específicos do domínio configurados. Esta verificação não testa a predefinição do servidor.
domain-editor-reachable = Verificação de ligação bem-sucedida
domain-editor-unreachable = A verificação de ligação falhou
domain-editor-tls-unavailable = Detalhes de TLS do servidor remoto indisponíveis
domain-editor-cert-expiry = O certificado expira em { $date } (faltam { $days } dias).
domain-editor-capabilities = Capacidades anunciadas
domain-editor-dns-absent = Não foram encontrados registos DNS correspondentes.
domain-editor-srv-order = prioridade { $priority }, peso { $weight }
domain-editor-blocked-title = Contas bloqueadas por falta de definições de ligação
domain-editor-blocked-count = { $count } contas precisam de configuração do domínio antes de poderem iniciar sessão.
domain-editor-blocked-domain-count = { $count } contas afetadas
domain-editor-import-host = Servidor usado anteriormente: { $host }
domain-editor-upstream-choices = Origens JMAP configuradas anteriormente
domain-editor-choose-upstream = Escolha uma origem para rever

domain-editor-back-list = Voltar aos domínios

# Dedicated domain configuration pages
domain-editor-pages = Páginas de configuração do domínio
domain-page-overview = Visão geral
domain-page-connections = Ligações e deteção
domain-page-policy = Política de início de sessão
domain-page-aliases = Aliases de domínio
domain-page-hosts = Nomes de anfitrião de início de sessão
domain-page-diagnostics = Diagnóstico
domain-attachments-scope = Testa as regras de anexos guardadas no servidor e no domínio { $domain }. Esta pré-visualização não inclui as regras específicas de cada caixa de correio.
domain-attachments-open-settings = Abrir definições de anexos
domain-editor-overview-help = Abra uma página de configuração para alterar ligações, autenticação, regras de acesso ou mapeamentos do domínio. Cada ligação tem o seu próprio editor.
domain-list-edit = Editar
domain-list-clone = Clonar
domain-clone-help = Copia as ligações, as definições de deteção e as regras de início de sessão para um novo domínio desativado. Os aliases de domínio, os nomes de anfitrião de início de sessão e a atribuição de domínio preferido ficam no original. Reveja o novo domínio antes de o ativar.

domain-list-quick-add = Adição rápida
domain-list-guided-add = Adição guiada
domain-list-search = Procurar um domínio
domain-list-no-match = Nenhum domínio corresponde a esta pesquisa.
domain-list-status = Estado
domain-list-connections = Ligações
domain-list-actions = Ações
domain-list-connections-enabled = Ligações ativadas ({ $active } de { $total })
domain-list-actions-for = Ações para { $name }

domain-policy-how-title = Como estas regras decidem o acesso
domain-policy-how = Estas regras controlam o início de sessão nas caixas de correio deste domínio. O serviço de correio tem de aceitar primeiro as credenciais. Um domínio desativado recusa o início de sessão; caso contrário, qualquer regra correspondente da lista de bloqueios prevalece, mesmo que uma regra da lista de permissões também corresponda.
domain-policy-pattern-title = Padrões de endereço e exemplos
domain-policy-patterns = Introduza um endereço de e-mail ou padrão por linha. A correspondência ignora maiúsculas e minúsculas. Use * para qualquer sequência de carateres: alice@example.com corresponde a um endereço, *@example.com corresponde a esse domínio e sales*@example.com corresponde a endereços que começam por sales. São padrões simples com carateres universais, não expressões regulares; ? não tem significado especial.
domain-policy-empty-title = O que significam as listas vazias
domain-policy-empty = Uma lista de permissões vazia não acrescenta nenhuma restrição de endereço. Quando contém uma regra, um endereço tem de corresponder a pelo menos uma regra da lista de permissões. Uma lista de bloqueios vazia não bloqueia mais nenhum endereço. Estas listas nunca contornam contas desativadas nem outras proteções de início de sessão.
domain-policy-alias-title = Aliases e nomes de utilizador simples
domain-policy-alias = Os endereços de alias são comparados através do domínio principal: alice@alias.example é verificado como alice@parent.example. Os nomes de utilizador simples são expandidos através do mapeamento de anfitrião de início de sessão configurado ou do domínio preferido. Estas verificações de política não alteram o formato do nome de autenticação configurado para o back-end de correio.
domain-policy-limits-title = Âmbito, gravação e resolução de problemas
domain-policy-limits = Estas são regras de endereço, não listas de permissões de IP ou de nome de anfitrião, e não concedem acesso de administrador. Reveja e aplique as alterações para as guardar. Uma recusa pode continuar a aparecer como credenciais inválidas quando as mensagens de recusa detalhadas estão desativadas. Use os registos de início de sessão para distinguir uma rejeição pela política de falhas do fornecedor, da rede ou da autenticação. A política por país, as restrições de IP de origem, o ritmo de novas tentativas e a autenticação adicional continuam a ser controlos separados.

domain-alias-new = Adicionar alias
domain-alias-edit = Editar alias
domain-alias-clone = Clonar alias
domain-alias-name = Domínio do alias
domain-alias-editor-help = Os aliases herdam a configuração do domínio principal. Introduza o nome completo do domínio do alias. A edição muda o nome do alias de forma atómica; a clonagem cria outro alias para o mesmo domínio principal.
domain-alias-forbidden = Não tem permissão para alterar os aliases de domínio.

domain-overview-accounts = Contas ligadas

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-login-test-egress = Ligações de saída

domain-login-test-ews-grants = Verifique se o bridge-ews está aprovado, ativado e com acesso de back-end à rede e à conta.

domain-login-test-ews-missing = A ponte EWS não está registada. Um administrador deve registar o bridge-ews, aprová-lo e conceder acesso de back-end à rede e à conta antes de o ativar.

domain-login-test-ews-policy = Reveja a política do EWS

domain-login-test-ews-register = Registar ponte EWS

domain-login-test-ews-review = Verifique a ponte EWS, as permissões do recurso de caixa de correio e o acesso de saída ao Exchange. Pergunte a um administrador se não tiver acesso.

domain-login-test-features = Permissões de recursos
