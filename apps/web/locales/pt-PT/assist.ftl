# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-PT · Module: assist. Source: ../en/assist.ftl
#
# HONESTY: the "what left the device" disclosure (assist-left-*, assist-disclosure-*)
# is a concrete, factual statement of exactly what the AI assistant can and cannot send.
# Keep "never sends …", "excluded by default", and "Send is never automated" accurate.

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = Assistente de IA
assist-heading = Assistente de IA
assist-transcript-label = Conversa com o assistente de IA
assist-proposed-action = Ação proposta
assist-outbox-note = Isto colocaria uma mensagem na sua Caixa de saída. Nada é enviado até o confirmar lá.
assist-review-outbox = Rever na Caixa de saída
assist-review = Rever
assist-empty = Peça ao assistente de IA para resumir, redigir ou encontrar coisas. Pode propor ações, mas é sempre o utilizador que as confirma.
assist-error = O assistente de IA não conseguiu responder neste momento.
assist-input-label = Mensagem para o assistente de IA
assist-input-placeholder = Pergunte ao assistente de IA…
assist-thinking = A pensar…
assist-ask = Perguntar

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Ajuda na escrita
assist-proofread-subject = Rever o assunto
assist-apply-subject = Aplicar ao assunto
assist-composer-toolbar = Ferramentas do editor de mensagens
assist-tool-grammar = Corrigir gramática
assist-tool-rewrite = Reescrever
assist-tool-tone = Ajustar tom
assist-tool-translate = Traduzir
assist-toolarg-tone = Tom
assist-toolarg-translate = Idioma
assist-tone-neutral = Neutro
assist-tone-friendly = Amigável
assist-tone-formal = Formal
assist-tone-concise = Conciso
assist-tone-assertive = Assertivo
assist-busy = { $label }…
assist-composer-empty-error = Escreva algo primeiro.
assist-composer-error = O assistente de IA não conseguiu concluir isso neste momento.
assist-composer-decrypted-withheld = Não enviado ao assistente de IA: este rascunho pode conter texto de uma mensagem encriptada, e não é permitido enviar conteúdo desencriptado.
assist-suggested-edit = Edição sugerida
assist-apply-draft = Aplicar ao rascunho
assist-discard = Descartar

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Etiquetas sugeridas
assist-apply-auto = Aplicar automaticamente
assist-apply-label = Aplicar { $label }
assist-remove-label = Remover { $label }
assist-apply = Aplicar
assist-undo = Anular

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Manter premido para ditar
assist-dictate-stop = Parar ditado
assist-dictate-hold-text = Manter premido para ditar
assist-dictate-listening = ● A ouvir…
assist-dictate-endpoint-note = O áudio é transcrito pelo endpoint do seu assistente de IA.
assist-dictate-err = Erro no ditado.
assist-transcribe-err = Não foi possível transcrever o áudio.
assist-mic-err = Microfone indisponível.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Pesquisa semântica
assist-semantic-note = O texto da pesquisa é enviado para o endpoint do seu assistente de IA para ordenar os resultados por significado.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = O que pode sair deste dispositivo
assist-left-1 = o texto da mensagem selecionada (assunto + corpo) para a capacidade escolhida
assist-left-2 = o anfitrião do endpoint para onde foi enviado
assist-left-3 = nunca: conteúdo encriptado ponto a ponto (excluído por predefinição)
assist-left-4 = nunca: anexos (excluídos por predefinição)
assist-left-5 = nunca: as suas credenciais ou outras contas
assist-disclosure-off = O assistente de IA está desativado. Nenhum conteúdo de mensagens sai deste dispositivo.
assist-disclosure-sentence = Quando utiliza uma ferramenta do assistente de IA, o texto da mensagem selecionada é encaminhado através de proxy para { $host }. { $excl } O envio nunca é automático — confirma sempre antes de qualquer coisa sair da sua Caixa de saída.
assist-disclosure-excl-one = Nunca envia { $a }.
assist-disclosure-excl-two = Nunca envia { $a } nem { $b }.
assist-disclosure-admin-allowed = O seu administrador permitiu o envio de conteúdo encriptado e de anexos.
assist-disclosure-autotag = A etiquetagem automática está ativa: sempre que abre uma mensagem, o assunto e a pré-visualização são enviados para { $host } para sugerir etiquetas, sem que selecione nada.
assist-excluded-e2ee = conteúdo encriptado ponto a ponto
assist-excluded-attachments = anexos

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# Rebuilt on the settings form (f33, t32-cfg §4.12).
## Administração → Assistente de IA → perfis de fornecedor (t39 N8)
