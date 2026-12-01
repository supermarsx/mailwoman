# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: pt-BR · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = Assistente de IA
assist-heading = Assistente de IA
assist-transcript-label = Conversa com o assistente de IA
assist-proposed-action = Ação proposta
assist-outbox-note = Isto colocaria uma mensagem na sua Caixa de saída. Nada é enviado até você confirmar lá.
assist-review-outbox = Revisar na Caixa de saída
assist-review = Revisar
assist-empty = Peça ao assistente de IA para resumir, redigir ou encontrar coisas. Ele pode propor ações, mas você sempre as confirma.
assist-error = O assistente de IA não conseguiu responder agora.
assist-input-label = Enviar mensagem ao assistente de IA
assist-input-placeholder = Pergunte ao assistente de IA…
assist-thinking = Pensando…
assist-ask = Perguntar

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Ajuda na escrita
assist-proofread-subject = Revisar o assunto
assist-apply-subject = Aplicar ao assunto
assist-composer-toolbar = Ferramentas do editor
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
assist-composer-error = O assistente de IA não conseguiu concluir isso agora.
assist-composer-decrypted-withheld = Não enviado ao assistente de IA: este rascunho pode conter texto de uma mensagem criptografada, e o envio de conteúdo descriptografado não é permitido.
assist-suggested-edit = Edição sugerida
assist-apply-draft = Aplicar ao rascunho
assist-discard = Descartar

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Marcadores sugeridos
assist-apply-auto = Aplicar automaticamente
assist-apply-label = Aplicar { $label }
assist-remove-label = Remover { $label }
assist-apply = Aplicar
assist-undo = Desfazer

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Segure para ditar
assist-dictate-stop = Parar ditado
assist-dictate-hold-text = Segure para ditar
assist-dictate-listening = ● Ouvindo…
assist-dictate-endpoint-note = O áudio é transcrito pelo endpoint do seu assistente de IA.
assist-dictate-err = Erro no ditado.
assist-transcribe-err = Não foi possível transcrever o áudio.
assist-mic-err = Microfone indisponível.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Pesquisa semântica
assist-semantic-note = O texto da consulta é enviado ao endpoint do seu assistente de IA para ordenar por significado.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = O que pode sair deste dispositivo
assist-left-1 = o texto da mensagem selecionada (assunto + corpo) para o recurso escolhido
assist-left-2 = o host do endpoint para o qual foi enviado
assist-left-3 = nunca: conteúdo com criptografia de ponta a ponta (excluído por padrão)
assist-left-4 = nunca: anexos (excluídos por padrão)
assist-left-5 = nunca: suas credenciais ou outras contas
assist-disclosure-off = O assistente de IA está desativado. Nenhum conteúdo de mensagem sai deste dispositivo.
assist-disclosure-sentence = Quando você usa uma ferramenta do assistente de IA, o texto da mensagem selecionada é encaminhado para { $host }. { $excl } O envio nunca é automatizado — você sempre confirma antes que algo saia da sua Caixa de saída.
assist-disclosure-excl-one = Ele nunca envia { $a }.
assist-disclosure-excl-two = Ele nunca envia { $a } nem { $b }.
assist-disclosure-admin-allowed = Seu administrador permitiu o envio de conteúdo criptografado e de anexos.
assist-disclosure-autotag = A marcação automática está ativada: cada vez que você abre uma mensagem, o assunto e a prévia dela são enviados para { $host } para sugerir marcadores, sem que você selecione nada.
assist-excluded-e2ee = conteúdo com criptografia de ponta a ponta
assist-excluded-attachments = anexos

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# -- Machine translation (2026-11): added to match en ---------------------
