# Translation is awaiting native review.

admin-cache-title = Manutenção da cache
admin-cache-help = Por predefinição, o conteúdo de correio em cache expira após 60 dias sem utilização. Ao abrir uma mensagem expirada, o conteúdo é transferido novamente. As mensagens originais, os rascunhos e o conteúdo local protegido são preservados.
admin-cache-expiry = Duração das mensagens em cache
admin-cache-orphans = Corpos sem referência e recuperação de espaço
admin-cache-advanced = Limites e temporização dos lotes
admin-cache-settings-help = As alterações seguem a política, a validação e o registo de auditoria normais das definições de administração.
admin-cache-expiry-enabled = Expirar automaticamente os corpos das mensagens em cache
admin-cache-retention-days = Dias sem utilização até à expiração
admin-cache-expiry-status = Expiração dos corpos em cache
admin-cache-expiry-result = Analisados: { $scanned } · Referências de cache desligadas: { $detached } · Protegidos: { $protected }
admin-cache-expiry-help = Apenas são elegíveis os corpos cuja recuperação a partir da caixa de correio de origem foi confirmada. As análises e as atualizações dos cabeçalhos não renovam o prazo de inatividade.
admin-cache-inspect = Inspecionar o armazenamento da cache
admin-cache-inspect-help = Abra a observabilidade da base de dados para medir o conteúdo em cache, os corpos referenciados e as cópias órfãs.
admin-cache-no-status = Ainda não foi concluído nenhum lote de expiração neste processo do servidor.
admin-cache-settings-unavailable = Não foi possível carregar as definições da cache.
admin-cache-change-log = Histórico de sincronização
admin-cache-change-log-help = Por predefinição, os registos de alterações antigos expiram após 60 dias. Os clientes que usam tokens de sincronização mais antigos recebem uma resposta de ressincronização completa.
admin-cache-no-sources = Nenhuma caixa de correio ligada tem atualmente uma via de nova transferência confirmada. O conteúdo protegido é preservado.
admin-cache-wal-recycled = Espaço WAL alocado reciclado; a limpeza pode continuar.
admin-cache-wal-recovery = A limpeza está à espera da recuperação ou do checkpoint do WAL. Os dados pendentes do diário são preservados.

admin-cache-removed-payload = Conteúdo em cache removido
admin-cache-oversized = Limpeza de corpos grandes adiada
admin-cache-change-removed = Registos do histórico de sincronização removidos

admin-cache-parsed-copies = Cópias do conteúdo processado removidas
admin-cache-parsed-bytes = Dados de conteúdo processado removidos
admin-cache-change-chunked = Estados de sincronização limpos por partes

# Public static representations only; process-local counters.
admin-cache-assets-title = Cache RAM de recursos estáticos públicos
admin-cache-assets-clear = Limpar cache estática
admin-cache-assets-help = Guarda apenas recursos públicos. O orçamento cobre os dados próprios residentes, não as respostas em curso nem a memória total do processo. A página inicial e o service worker publicados podem ficar em cache durante o intervalo de revalidação.
admin-cache-assets-clear-help = A limpeza liberta entradas retidas; as respostas ativas terminam normalmente. O pré-carregamento ativo pode voltar a preencher a cache. Os contadores abrangem este processo do servidor.
admin-cache-assets-stale = A atualização da política falhou; mantém-se a última configuração aplicada.
admin-cache-assets-applied = Configuração aplicada: { $time }
admin-cache-assets-resident = Dados próprios / orçamento
admin-cache-assets-entries = Entradas / limite
admin-cache-assets-file = Limite efetivo por ficheiro próprio
admin-cache-assets-loads = Em execução / limite; em fila / limite
admin-cache-assets-hits = Acertos / carregamentos aceites / esperas partilhadas
admin-cache-assets-evictions = Expulsas / expiradas / demasiado grandes
admin-cache-assets-failures = Recusas por ocupação / tarefas falhadas
admin-cache-assets-preload = Modo de pré-carregamento; retidas / ignoradas

admin-cache-assets-encoded = Dados comprimidos / parte própria
admin-cache-assets-encoding-loads = Ficheiros verificados / codificações geradas
admin-cache-assets-encoding-help = Os ficheiros públicos comprimidos partilham o orçamento da cache. São verificados com os bytes originais; os ficheiros adaptados podem ser codificados uma vez num carregamento limitado da cache. Excluem-se correio, dados da API e HTML privado.
admin-cache-prepared-title = Cache de metadados de correio preparados
admin-cache-prepared-help = Apenas metadados; cada resposta exige verificações atuais da origem e da autorização.
admin-cache-prepared-enabled = Ativar metadados preparados
admin-cache-prepared-budgetMiB = Orçamento de RAM (MiB)
admin-cache-prepared-maxEntries = Máximo de páginas em cache
admin-cache-prepared-maxAccounts = Máximo de contas
admin-cache-prepared-idleSeconds = Retenção sem atividade (segundos)
admin-cache-prepared-limits = Os resultados retidos e removidos continuam contabilizados. A memória do analisador, SQL e RSS é separada. As predefinições não estão dimensionadas para 10 000 utilizadores.
admin-cache-prepared-refresh = Após publicação, a política guardada aplica-se antes da próxima preparação elegível. Desativar invalida os candidatos antigos; atualize o estado deste processo.
admin-cache-prepared-refresh-status = Atualizar estado
admin-cache-prepared-memory = RAM contabilizada / orçamento
admin-cache-prepared-residents = Páginas / limite; contas / limite
admin-cache-prepared-work = Admitidos / 16; ativos / 2; pendentes
admin-cache-prepared-results = Acertos / falhas / construções / remoções
admin-cache-prepared-seeds = Inicializações / linhas; erros de invalidação
admin-cache-prepared-unknown = Não observado
