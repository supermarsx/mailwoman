# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = AI 助手
assist-heading = AI 助手
assist-transcript-label = AI 助手对话
assist-proposed-action = 建议的操作
assist-outbox-note = 此操作会将一封邮件放入你的发件箱。在你于发件箱中确认之前，不会发送任何内容。
assist-review-outbox = 在发件箱中检查
assist-review = 检查
assist-empty = 让 AI 助手进行摘要、起草或查找内容。它可以建议操作，但始终由你亲自确认。
assist-error = AI 助手暂时无法响应。
assist-input-label = 向 AI 助手发送消息
assist-input-placeholder = 向 AI 助手提问…
assist-thinking = 正在思考…
assist-ask = 提问

# -- Composer tools ---------------------------------------------------------
assist-composer-label = 写作帮助
assist-proofread-subject = 校对主题
assist-apply-subject = 应用到主题
assist-composer-toolbar = 撰写工具
assist-tool-grammar = 修正语法
assist-tool-rewrite = 改写
assist-tool-tone = 调整语气
assist-tool-translate = 翻译
assist-toolarg-tone = 语气
assist-toolarg-translate = 语言
assist-tone-neutral = 中性
assist-tone-friendly = 友好
assist-tone-formal = 正式
assist-tone-concise = 简洁
assist-tone-assertive = 坚定
assist-busy = { $label }…
assist-composer-empty-error = 请先写点内容。
assist-composer-error = AI 助手暂时无法完成此操作。
assist-composer-decrypted-withheld = 未发送给 AI 助手：此草稿可能包含来自加密邮件的文本，而解密后的内容不允许发送。
assist-suggested-edit = 建议的修改
assist-apply-draft = 应用到草稿
assist-discard = 放弃

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = 建议的标签
assist-apply-auto = 自动应用
assist-apply-label = 应用 { $label }
assist-remove-label = 移除 { $label }
assist-apply = 应用
assist-undo = 撤销

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = 按住以听写
assist-dictate-stop = 停止听写
assist-dictate-hold-text = 按住以听写
assist-dictate-listening = ● 正在聆听…
assist-dictate-endpoint-note = 音频由你的 AI 助手端点转写。
assist-dictate-err = 听写出错。
assist-transcribe-err = 无法转写音频。
assist-mic-err = 麦克风不可用。

# -- Semantic search --------------------------------------------------------
assist-semantic-label = 语义搜索
assist-semantic-note = 查询文本会发送到你的 AI 助手端点，以按含义排序。

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = 哪些内容可能离开此设备
assist-left-1 = 为所选功能选定的邮件文本（主题 + 正文）
assist-left-2 = 内容被发送到的端点主机
assist-left-3 = 绝不发送：端到端加密的内容（默认排除）
assist-left-4 = 绝不发送：附件（默认排除）
assist-left-5 = 绝不发送：你的凭据或其他账户
assist-disclosure-off = AI 助手已关闭。没有任何邮件内容会离开此设备。
assist-disclosure-sentence = 使用 AI 助手工具时，所选的邮件文本会通过代理发送到 { $host }。{ $excl } 发送绝不会自动进行 — 任何内容离开你的发件箱之前，始终需要你确认。
assist-disclosure-excl-one = 它绝不发送{ $a }。
assist-disclosure-excl-two = 它绝不发送{ $a }或{ $b }。
assist-disclosure-admin-allowed = 你的管理员已允许发送加密内容和附件。
assist-disclosure-autotag = 自动标记已开启：每次你打开一封邮件时，其主题和预览都会发送到 { $host } 以建议标签，无需你选择任何内容。
assist-excluded-e2ee = 端到端加密的内容
assist-excluded-attachments = 附件

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# -- Machine translation (2026-11): added to match en ---------------------
