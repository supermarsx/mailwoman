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

assist-settings-title = AI 助手

assist-settings-help = 选择助理可以访问和提议什么. 所有行动都需要审查. 管理员的默认情况和锁定适用. 提供商的个人资料和数据共享天花板由您的管理员管理。

assist-setting-instructions = 助理指示

assist-setting-instructions-help = 您的声音、工作流和答案偏好。 到 8,000 人物。 这些指示将发送给您的配置供应商。

assist-setting-includeMessageContext = 分享 已选择的消息预览

assist-setting-includeMessageContext-help = 允许您选择的主题、发送者和预览,以便到达配置提供商。 体和附件被此界面排除。

assist-setting-contextLimit = 预告片 按请求

assist-setting-contextLimit-help = 限制预订邮件发送的数量,从 1 到 50.

assist-setting-historyLimit = 上一篇: 回复交换

assist-setting-historyLimit-help = 包含在同一帐户和文件夹界限内最多 30 个前回。 零阻止历史. Clear chat 删除此会议历史。

assist-setting-allowSearch = 查找和打开消息

assist-setting-allowSearch-help = 提供消息搜索,打开消息和列表文件夹。 搜索结果在您的邮箱中保持,直到您明确选择它们作为背景。

assist-setting-allowArchive = 建议在哪里存档消息

assist-setting-allowArchive-help = 允许在智能档案中审查的档案行动和AI背景策略。 因故障而受残疾。 AI目的地总是需要确认。

assist-setting-allowSettings = 建议我的设置更改

assist-setting-allowSettings-help = 允许对有限的阅读、外观和智能档案偏好进行审查的更改。 助理不能授予许可或更改安全控制。

assist-setting-allowIndexing = 修复邮箱搜索

assist-setting-allowIndexing-help = 允许在发动机模式中确认重建本邮箱的本地搜索指数。 它可能需要时间;它不会向人工智能提供商上传邮件或重建其他用户的指数。

assist-setting-allowTriggers = 运行自动化规则

assist-setting-allowTriggers-help = 启用即时规则手动或在入门邮件中,而助理工作空间是开放的。 结果是建议;发起者永远不会自动执行行动。 因故障而受残疾。

assist-setting-archiveInstructions = 存档指示

assist-setting-archiveInstructions-help = 解释你如何安排邮件。 AI 背景策略将这些指示与相匹配的发送规则和相关消息预览相结合。 默认文件夹从未被定位。

assist-setting-archiveRules = 发送和域名规则

assist-setting-archiveRules-help = 添加指示,所有发送者,一个准确的发送者或一个准确域。 符合允许的规则适用于列表顺序,按照一般指示。

assist-setting-triggers = 自动化规则

assist-setting-triggers-help = 每个发射器都开始失业。 接入邮件规则只在此工作空间开放时运行,最多一次每冷板。 如果多个匹配到达,则第一可用的规则运行。 即将到来的规则休息,而反应正在进行中。 行动总是需要审查。

assist-archive-rule = 档案规则

assist-rule-enabled = 已启用

assist-rule-match = 比赛

assist-match-all = 所有发送者

assist-match-sender = 发送地址

assist-match-domain = 准确的域名

assist-rule-pattern = 发送地址或域名

assist-rule-prompt = 指示

assist-remove-rule = 取消规则

assist-add-archive-rule = 添加档案规则

assist-rule-default-prompt = 更喜欢用于相关消息的文件夹。

assist-trigger-name = 规则名称

assist-trigger-event = 跑步当

assist-trigger-manual = 手动运行

assist-trigger-incoming = 新邮件来了

assist-trigger-cooldown = 等待跑步(分钟)

assist-add-trigger = 快速启动器

assist-trigger-default-name = 自动化新规则

assist-trigger-default-prompt = 回复这些消息,并提出任何有用的下一步。

assist-save-rules = 保存规则

assist-invalid-rules = 查看规则字段、独特 ID 和限制,然后在节省之前。

assist-action-unavailable = 此操作不可用,政策故障,或有不有效的参数。

assist-action-completed = 请求由您的邮箱处理. 查看更改的邮件列表. 完成的档案操作具有 Undo 控制。

assist-search-opened = 搜索结果已在您的邮箱中完成。 在与助理共享之前,选择背景点击器中的消息。

assist-index-completed = 重建指数完成: { $indexed } 印刷的消息, { $failed } 失败了。

assist-run-trigger = 跑步 { $name }

assist-dismiss-result = 分散结果

assist-review-action-title = 评论助理行动

assist-review-action-help = 查看下面的工具和准确参数. 确认执行此操作,使用您的邮箱许可。 电子邮件内容可以影响建议; 确认目的地和受影响的消息。

assist-confirm-action = 确认行动

assist-action-failed = 行动不能完成。 它可能无法使用,锁定或属于已更改的邮箱。 退休前检查邮箱。

assist-include-context = 选择的内容({ $count })

assist-clear-chat = 清晰的对话

assist-stop = 停止回应

assist-context-picker = 文章背景({ $count } 选择)

assist-context-picker-help = 从当前邮箱列表或搜索结果中选择主题和预览。 只有选择的项目才会被分享。 物体和附属品被排除。

assist-tools-title = 可用的工具和许可

assist-tool-enabled = 允许通过评论

assist-tool-disabled = 残疾人设置

assist-setting-enabled = 能有助手

assist-setting-enabled-help = 打开或关闭邮箱的助理,您可以从显示中重新启动。

assist-enable-section = 助理 AI

assist-enable-help = 转动助理,以便使用它并查看其设置。

assist-index-status = 搜索指数: { $documents } 文件 / { $messages } 可指数的消息 { $busy }

assist-index-busy = 重建正在进行中。

assist-index-idle = 没有重建正在运行。

assist-tool-drafts-create = 创建审查草案

assist-tool-mail-search = 搜索消息

assist-tool-mail-read = 打开一个消息

assist-tool-folders-list = 列出我的文件

assist-tool-mail-archive = 档案消息

assist-tool-mail-smartArchive = 智能档案信息

assist-tool-settings-list = 支持的偏好显示

assist-tool-settings-set = 更改偏好

assist-tool-index-status = 查看我的搜索指数

assist-tool-index-rebuild = 重新创建我的搜索指数

assist-tool-triggers-list = 显示我的快速驱动器

assist-tool-triggers-run = 快速启动驱动器

assist-review-messages = 受影响的消息: { $count }

assist-review-current-value = 目前值: { $value }

assist-review-new-value = 新价值: { $value }

assist-review-draft-help = 此开启了作曲家中的草案,在发送之前查看收件人和内容。

assist-review-parameters = 准确的行动参数

assist-share-result = 继续这些结果

assist-share-result-help = 继续与您的配置提供商分享这些结果。 搜索和消息结果包括有限的主题,发送者和预览。 没有进一步的审查,就不会进行。

assist-trigger-wait = 这个发射器等待其最小间隔或目前的反应完成。

assist-turn-context = 此旋转所选择的背景项目: { $count }

assist-turn-disclosure = 什么是分享这个回复

assist-turn-withheld = 被门口抓住

assist-tab-general = 聊天与隐私

assist-tab-permissions = 它能做什么

assist-tab-archive = 档案

assist-tab-admin-policy = 部署政策

assist-tab-profiles = 供应商、任务和限制

assist-limits-title = 要求和代币预算

assist-limits-help = 零意味着无限. 五小时窗口使用固定 UTC 预订; 周重新设置 星期一 00:00 UTC. 两个个人资料和用户限制适用. 标志包括输入和输出. 请求保留估计输入加上计划回复补贴; 缺乏供应商使用或被遗弃的流保持此预订. 官方订阅客户不执行回复补贴:  ⁇ 余额后续收费,可能超过预算. 这些预算与供应商订阅补贴分开。

assist-limits-invalid = 查看完整的请求和标志限制以及积极的输出限制。

assist-limit-requestsPerMinute = 每分钟请求数

assist-limit-requestsPer5h = 五小时的请求

assist-limit-requestsPerWeek = 每周的请求

assist-limit-tokensPer5h = 聊天代币5小时

assist-limit-tokensPerWeek = 每周聊天代币

assist-limit-maxOutputTokens = 最大输出代币 回复

assist-usage-title = 个人资料及使用

assist-usage-refresh = 更新使用

assist-usage-unavailable = 使用不能在此邮箱上加载。

assist-usage-profile = 任命的个人资料: { $profile }

assist-usage-deployment = 部署默认值

assist-usage-unlimited = 无限制

assist-usage-assist-requests-minute = 请求此时刻: { $used } / { $limit }重新设置 { $reset }.

assist-usage-assist-requests-fivehour = 请求此五小时窗口: { $used } / { $limit }重新设置 { $reset }.

assist-usage-assist-requests-week = 本周的请求: { $used } / { $limit }重新设置 { $reset }.

assist-usage-assist-tokens-fivehour = 使用或保留此五小时窗口的代币: { $used } / { $limit }重新设置 { $reset }.

assist-usage-assist-tokens-week = 本周使用或预订的代币: { $used } / { $limit }重新设置 { $reset }.

assist-streaming-toggle = 流量回应,当它们到达时

assist-chat-new-title = 新聊天

assist-chat-new = 新聊天

assist-chat-float = 浮动或接近聊天

assist-chat-tabs = 助理会谈

assist-chat-rename = 重命名{ $name }

assist-chat-rename-short = 重命名

assist-chat-close = 接近 { $name }

assist-chat-title = 谈话标题

assist-chat-save-title = 保存标题

assist-chat-history = 聊天史 聊天史

assist-chat-reopen = 重新开放

assist-chat-delete-history = 删除保存的对话

assist-chat-history-help = 历史在该设备上加密并转到此邮箱中。 谈话结束后 { $days } 无活的日子。 关闭一个字符串保持其保存的对话。

assist-chat-loading-history = 開啟私人聊天歷史

assist-chat-tab-limit = 关闭一个对话选项卡,然后打开另一个。 { $count } 标签

assist-history-unavailable = 个人历史不能保存或开放。 此对话仍然留在记忆中;没有文本副本存储。

assist-agent-settings-title = 任务和批准

assist-agent-admin-allows-bypass = 您的管理员允许您拒绝确认您已允许的行动。

assist-agent-admin-forbids-bypass = 您的管理员需要行动确认,您不能超越此限制。

assist-agent-admin-allows-destructive = 您的管理员允许您启用破坏性助理工具。

assist-agent-admin-forbids-destructive = 删除和空文件夹助理工具被您的管理员禁用。

assist-agent-active = 代理模式: { $steps } 由 { $max } 使用的操作步骤 允许的工具结果可能与您的配置提供商共享。

assist-agent-review-mode = 聊天模式:建议等待您的评论. 在设置中,允许代理模式限制,多步工作流。

assist-agent-next-step = 继续代理工作流与工具结果

assist-agent-limit = 代理人已达到其设置的行动步骤限制,开始新的请求继续。

assist-agent-stop = 停止代理工作流

assist-agent-stopped = 代理工作流停止,一个已经进展的行动可能结束;没有进一步的行动将开始。

assist-selection-changed = 选择的消息: { $count }

assist-empty-review-opened = 邮箱的文件夹确认已打开。 没有什么被打破,直到你确认它的当前计算和结果。

assist-empty-completed = 原住民文件夹空白操作完成 查看邮箱以获取最终结果。

assist-unsubscribe-one-click = 列表中的单击解订单请求成功。

assist-unsubscribe-draft = 一个未订阅的草案在作曲家中打开,重新审查并使用正常的 Outbox 控制器发送。

assist-unsubscribe-reader = 此列表需要在其网站上确认. 消息阅读器是开放的; 使用其 未订阅控制器来查看链接。

assist-review-destructive = 它可以将消息转移到 Trash 或在关闭某些文件夹时永久删除它们。 仔细检查受影响的消息和原住民确认。

assist-review-unsubscribe = 订阅目的地是从邮件的验证邮箱数据中阅读的。 单击请求使用应用程序的代理。 基于邮件的订阅打开一个草案,您可以发送。

assist-tool-mail-related = 查找此发送者相关信息

assist-tool-mail-move = 将邮件移动到文件夹

assist-tool-mail-markRead = 标记阅读或不阅读的信息

assist-tool-mail-delete = 删除消息到 Trash

assist-tool-mail-unsubscribe = 使用此消息 未订阅

assist-tool-selection-set = 选择具体信息

assist-tool-selection-all = 选择当前视图中的所有消息

assist-tool-selection-clear = 清晰的信息选择

assist-tool-folders-empty = 空白一个文件夹与原住民确认

assist-tool-outbox-list = 查看我的外套

assist-setting-streaming = 显示回复当他们到达

assist-setting-streaming-help = 关闭此,以显示每回复完成后。

assist-setting-chatHistory = 保持私人聊天历史

assist-setting-chatHistory-help = 保存已完成的对话在加密的私人设备字幕中. 此关闭清除保存历史的此邮箱. 没有假文存储回报。

assist-setting-chatHistoryDays = 保持聊天历史(日)

assist-setting-chatHistoryDays-help = 保持加密的对话历史 1 到 3,650 无活的日子。

assist-setting-maxChatTabs = 直播 直播 直播 直播 直播

assist-setting-maxChatTabs-help = 允许 1 到 20 独立的聊天卡。 关闭一个选项卡停止其即将到来的响应,并在启用时保存历史。

assist-setting-allowDictation = 聊天 聊天 消息

assist-setting-allowDictation-help = 提供 push-to-talk 独裁。 服务器转换仍然需要分配门的指令能力;浏览器语音识别跟随浏览器微型许可。

assist-setting-allowFloating = 开口聊天在一个单独的窗口

assist-setting-allowFloating-help = 使用应用程序的现有分开工作空间窗口,具有相同主题、帐户边界和对话状态。

assist-setting-agentMode = 通过多步工作

assist-setting-agentMode-help = 使用允许的工具结果继续有限的工作流。 结果可以自动与您的配置提供商共享。 行动仍然需要确认,除非管理员和用户政策明确允许撤销。

assist-setting-skipConfirmations = 请求批准更少

assist-setting-skipConfirmations-help = 需要管理员许可和代理模式. 此仅适用于助理审查. 邮箱权利、管理员限制、发送控制、文件夹空白确认和未订阅审查仍适用。

assist-setting-allowDelete = 将邮件移动到 流和空文件夹

assist-setting-allowDelete-help = 需要管理员许可的破坏性助理工具. 消息删除使用 Trash 和正常 Undo; 清除文件夹保持其原始计算和永久删除确认。

assist-setting-allowOrganize = 移动、标记和选择消息

assist-setting-allowOrganize-help = 允许审查移动,标记阅读或不阅读,选择具体消息,选择当前视图和清算选项。 多元工具论据被限制在 50 明确的ID。

assist-setting-allowUnsubscribe = 帮助从邮件列表中退出订阅

assist-setting-allowUnsubscribe-help = 取出从一个消息的列表标题中退订目的地。 一点点点通过应用程序的代理;邮件方法打开草案,网站方法使用读者链接评论。

assist-setting-allowDraft = 写电子邮件草案

assist-setting-allowDraft-help = 一般作曲家中开放助理提议的文本 助理从未提交提交草案。

assist-setting-allowOutbox = 查看  ⁇  消息

assist-setting-allowOutbox-help = 阅读有限的提交状态和主题. 此工具不能发布、退出、取消或发送被拒绝的消息。

assist-setting-allowReadBody = 阅读通过批准的信件

assist-setting-allowReadBody-help = 当您审查阅读消息活动时,请将 12,000 服务器持有的字符在其结果中清晰文本。 选择的背景共享和门户数据天花板仍然适用。 仅限客户端内容不被捕获。

assist-setting-agentMaxSteps = 请求行动

assist-setting-agentMaxSteps-help = 每個要求停止 1 至 20 個工具行動步驟後,一個新的明確的要求開始新限度。

assist-subscription-title = 订阅连接

assist-subscription-help = 通过授予的官方客户端连接自己的订阅。 供应商计划限制与 Mailwoman 的申请预算分开。

assist-subscription-codex = 查特GPT / Codex 订阅

assist-subscription-claude = 克劳德代码通过克劳德代码订阅

assist-subscription-own-account = 您的真实账户

assist-subscription-connected = 连接为 { $account }.

assist-subscription-disconnected = 没有确认订阅连接。

assist-subscription-client-unavailable = 官方客户端不可用或未验证。 查看您的分配和批准的个人资料与您的管理员执行。

assist-subscription-failed = 订阅连接无法更新. 检查所分配的个人资料和客户端,然后更新。

assist-subscription-device-help = 打开官方登录页面并输入该设备代码. 应用程序检查完成,直到代码结束。

assist-subscription-open-login = 正式登记

assist-subscription-expires = 设备代码终止 { $date }.

assist-subscription-window = { $percent }百分比使用在 { $minutes }提供商窗口 重新设置 { $reset }.

assist-subscription-claude-token-help = 运行在您的自定义终端中的设置标志,然后粘贴结果设置标志. 它在服务器上加密,从未返回,并在提交后从此输入中删除。

assist-subscription-setup-token = 克劳德设置代码

assist-subscription-connect = 连接订阅

assist-subscription-refresh = 重新连接

assist-subscription-disconnect = 解锁订阅

assist-subscription-disconnect-title = 关闭此订阅?

assist-subscription-disconnect-help = 仅清除此用户和个人资料的孤立身份证和即将登录。 用户可以随后再次连接。

assist-stats-title = AI 活动与性能

assist-stats-help = 内容免费请求总和趋势。 消息内容、提示和回复从未被列入这些统计数据。

assist-stats-loading = 加载 AI 统计...

assist-stats-unavailable = 人工智能统计不适用,试试更新。

assist-stats-window = 最后 { $days } 活动请求仅反映了此服务器过程。

assist-stats-accounting = 代币总数使用报告使用或估计的预订. 估计的请求识别后者. 延迟的百分比是 histogram bucket 上方的边界。

assist-stats-empty = 此时此刻,没有任何要求。

assist-stats-profiles = 最活跃的个人资料

assist-stats-users = 最活跃的用户

assist-stats-tokens = 全 代币

assist-stats-requests = 请求

assist-stats-completed = 已完成

assist-stats-errors = 错误

assist-stats-cancelled = 已取消

assist-stats-blocked = 被阻止

assist-stats-active = 活跃于这个过程

assist-stats-inputTokens = 入口代币

assist-stats-outputTokens = 出发代币

assist-stats-estimatedRequests = 估计使用要求

assist-stats-latencyMeanMs = 可见的 latency

assist-stats-latencyP50Ms = P50 延迟(上限)

assist-stats-latencyP95Ms = P95 延迟(上限)

assist-review-unsubscribe-target = 阅读未订阅方法: { $method }如果目的地发生变化,则被拒绝采取行动。

assist-stats-latency-tail = 超越 10 分钟

assist-stats-profile = 配置文件

assist-stats-user = 用户

assist-goal-title = 目标和任务

assist-goal-help = 使用您现有许可,运行有限的行动链。 休息或恢复的目标需要回归。 停止防止后续步骤;在飞行中,邮箱的变化可能结束。

assist-goal-objective = 目标

assist-goal-start = 开始目标

assist-goal-pause = 暂停

assist-goal-resume = 继续

assist-goal-cancel = 取消目标

assist-goal-progress = { $turns } 模型转型 { $steps } 行动企图 · { $retries } 退休

assist-goal-tasks = 任务链

assist-goal-activity = 活动总结

assist-goal-activity-help = 主持记录的行动和结果. 个人模型论点从未显示或存储在这里。

assist-goal-saved = 拯救目标

assist-goal-storage-error = 暗号目标存储不可用 进展仅可用,而此工作空间保持开放。

assist-goal-source-error = 需要验证的邮箱和存储权限来保存这个目标。

assist-goal-retrying = 取消中断模型请求

assist-task-dependencies = 之后: { $tasks }

assist-config-title = 预设

assist-tool-todo-list = 目标任务列表

assist-tool-todo-plan = 计划任务链

assist-tool-todo-update = 更新任务

assist-tool-goal-status = 阅读目标进展

assist-setting-configurations = 定制前置

assist-setting-configurations-help = 选择助理如何回应以及可以使用哪些允许行动。

assist-setting-activeConfiguration = 使用前提

assist-setting-activeConfiguration-help = 选择一个内置的预定或你已经定制的一个。

assist-goal-status-running = 运行中

assist-goal-status-waiting-permission = 等待批准

assist-goal-status-paused = 已暂停

assist-goal-status-blocked = 被阻止;需要审查或重新审查

assist-goal-status-completed = 已完成

assist-goal-status-cancelled = 已取消

assist-goal-status-limited = 达到的限制

assist-task-status-pending = 待处理

assist-task-status-running = 进行中

assist-task-status-completed = 已完成

assist-task-status-blocked = 被阻止

assist-goal-event-started = 目标开始或重启

assist-goal-event-turn = 模型转开始

assist-goal-event-review = 等待批准的行动

assist-goal-event-tool = 行动试图

assist-goal-event-retry = 模型请求退出

assist-goal-event-paused = 目标停留

assist-goal-event-blocked = 目标被阻止或下降

assist-goal-event-completed = 目标完成

assist-goal-event-cancelled = 取消目标

assist-goal-event-limited = 定制限 已达到

assist-setting-agentGoals = 工作到一个目标

assist-setting-agentGoals-help = 继续活跃的目标,直到完成,阻止,停止或设置限制达到。

assist-setting-agentPersistence = 保存目标以以后重复

assist-setting-agentPersistence-help = 保持限制目标和任务状态在加密的浏览器存储中. 恢复目标总是需要明确的简介。

assist-setting-activitySummaries = 展示进展和完成行动

assist-setting-activitySummaries-help = 显示主机记录的行动和结果,没有私人模型合理化。

assist-setting-allowTaskTools = 计划和轨道任务

assist-setting-allowTaskTools-help = 允许审查任务计划、依赖链、任务更新和进展查询。 此不允许邮箱许可。

assist-setting-agentGoalMaxTurns = 求目标的要求

assist-setting-agentGoalMaxTurns-help = 允许 1 到 100 模型要求,包括失败的请求。 默认: 20.

assist-setting-agentGoalMaxRetries = 退款 目标

assist-setting-agentGoalMaxRetries-help = 允许 0 到 3 失败的模型要求退款。 Mailbox 突变永远不会自动退出。 默认: 1.

assist-setting-agentGoalRetentionDays = 保持保存目标(日)

assist-setting-agentGoalRetentionDays-help = 保持暗号目标 1 至 3650 天. 默认: 30 日。

assist-config-help = 预设置设置了助理可以在您的许可下使用的回复风格和操作。

assist-config-active = 使用前提

assist-config-edit = 提前编辑

assist-config-copy = 复制和定制

assist-config-copy-name = { $name } 复制

assist-config-delete = 删除预告片

assist-config-preset-help = 内置的预件仅可读,可复制一个可自定义。

assist-config-name = 提前名称

assist-config-mode = 它是如何工作的

assist-config-mode-chat = 聊天和审查每个行动

assist-config-mode-agent = 通过多步工作

assist-config-personality = 回复风格

assist-config-personality-balanced = 均衡

assist-config-personality-concise = 简洁

assist-config-personality-friendly = 友好

assist-config-personality-analytical = 分析

assist-config-personality-custom = 定制指示

assist-config-instructions = 此前提前的指示

assist-config-profile = 供应商个人资料参考

assist-config-profile-help = 本参考不会改变您的管理员任命的供应商或其访问限制。

assist-config-profile-unresolved = 此处的个人资料已未被验证。

assist-config-confirmation = 行动确认

assist-config-confirm-policy = 使用默认批准

assist-config-confirm-always = 总是请求确认

assist-config-tools = 允许的操作

assist-config-tools-mail = 消息和草案

assist-config-tools-folders = 文件夹和选择

assist-config-tools-preferences = 设置和搜索维护

assist-config-tools-tasks = 任务和自动化

assist-config-tool-confirmation = 请求批准

assist-config-tool-confirmation-label = 批准为 { $tool }

assist-config-preset-chat = 聊天

assist-config-preset-triage = 特里格

assist-config-preset-drafting = 草案

assist-config-preset-research = 研究

assist-config-preset-organizing = 组织

assist-translate-message = 用 AI 翻译邮件
assist-translate-message-share = 翻译时，邮件主题和正文会发送给你配置的 AI 服务提供商。
assist-translate-message-unavailable = 邮件正文目前不可用。请在邮件加载完成后重试。
assist-translate-message-withheld = 当前的共享策略不允许你的 AI 服务提供商接收这封邮件。

assist-automatic-translation = AI 翻译
assist-setting-autoTranslateMessages = 自动翻译打开的邮件
assist-setting-autoTranslateMessages-help = 开启后，打开的邮件会翻译成应用语言。允许共享邮件时，主题和正文会发送给你配置的 AI 服务提供商。
