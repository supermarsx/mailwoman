# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = AI 助手
assist-admin-intro = 当用户使用 AI 助手的工具时，AI 助手会将邮件内容发送到此处配置的 AI 端点：写作工具发送草稿，聊天发送已打开邮件的主题和预览，语义搜索发送搜索文本以及部分结果的主题和正文。在授予自动标记期间，用户打开的每封邮件的主题和预览都会在每次打开时发送，无需用户请求。它不能发送、删除或接受邮件。端到端加密的内容和附件会被保留，除非你在下方允许。
assist-admin-load-unreadable = 无法读取已存储的 AI 助手配置：其 API 密钥无法用此服务器的密钥（MW_SERVER_KEY）解开。它是在另一个密钥下保存的，或已被更改。AI 助手已关闭。请填写表单（包括 API 密钥）并保存以替换它。
assist-admin-load-error = 无法加载 AI 助手配置。已禁用保存，以免覆盖已存储的配置。
assist-admin-status-running = AI 助手正在运行。请求发送到 { $host }。
assist-admin-status-running-pending = AI 助手正在使用服务器启动时的配置运行。已保存的更改将在服务器重启后生效。
assist-admin-status-off = AI 助手已关闭。所有 AI 助手请求都会被拒绝。
assist-admin-status-pending = AI 助手未在运行。已保存的配置将在服务器重启后生效。
assist-admin-status-local-program-not-allowed = AI 助手未在运行。配置的程序 { $program } 未列在服务器的 MW_ASSIST_LOCAL_PROGRAMS 中，因此服务器没有启动它。
assist-admin-status-no-endpoint = AI 助手已开启但未在运行，因为没有配置可用的端点。
assist-admin-stop = 立即停止 AI 助手
assist-admin-stop-note = 停止会立即对所有用户生效，并在重启后保持。
assist-admin-resume = 开启 AI 助手
assist-admin-resume-note = 如果服务器启动时 AI 助手处于关闭状态，开启操作将在服务器重启后生效。
assist-admin-kill-error = 无法更改 AI 助手的开启状态。
assist-admin-endpoint = 端点
assist-admin-endpoint-note = 由服务器连接此端点，浏览器从不连接。更改将在服务器重启后生效。
assist-admin-kind = 端点类型
assist-admin-kind-none = 无
assist-admin-kind-open-ai-compatible = 兼容 OpenAI
assist-admin-kind-anthropic = 天文学
assist-admin-kind-local-process = 本地程序
assist-admin-local-program-enable = 若要让 AI 助手在此服务器上运行程序，请在启动服务器的环境中将 MW_ASSIST_LOCAL_PROGRAMS 设置为该程序的绝对路径（多个路径用逗号分隔），然后重启服务器。
assist-admin-local-program-note = 服务器会为每个 AI 助手请求启动此程序，并通过标准输入将请求传给它，其中包括用户选定的邮件文本。服务器从程序的标准输出读取回复。只能选择服务器上 MW_ASSIST_LOCAL_PROGRAMS 中列出的程序。
assist-admin-local-program = 程序
assist-admin-local-program-unlisted = { $program }（未列出）
assist-admin-local-program-unlisted-note = 此程序未列在 MW_ASSIST_LOCAL_PROGRAMS 中，因此服务器不会运行它，保存时也不会接受它。请选择已列出的程序或其他端点类型。
assist-admin-local-program-required = 请选择要运行的程序。
assist-admin-local-args = 参数，每行一个
assist-admin-local-args-note = 每一行作为一个参数传给程序。不经过 shell。
assist-admin-base-url = 基础 URL
assist-admin-base-url-required = 请输入端点的基础 URL，以 http:// 或 https:// 开头。
assist-admin-api-key = API 密钥
assist-admin-api-key-stored = 已存储一个密钥。服务器不会再次显示它。
assist-admin-api-key-replace = 替换 API 密钥
assist-admin-api-key-replace-placeholder = 留空以保留已存储的密钥
assist-admin-api-key-remove = 移除已存储的密钥
assist-admin-api-key-keep = 保留已存储的密钥
assist-admin-api-key-remove-pending = 保存时将移除已存储的密钥。
assist-admin-chat-model = 对话模型
assist-admin-embed-model = 嵌入模型
assist-admin-stt-model = 语音转文字模型
assist-admin-model = 模型
assist-admin-anthropic-version = API 版本
assist-admin-max-tokens = 回复的最大 token 数
assist-admin-default-placeholder = 服务器默认值
assist-admin-grants = 功能
assist-admin-grants-note = 只能使用此处勾选的功能。
assist-admin-cap-summarize = 摘要
assist-admin-cap-draft = 起草和改写
assist-admin-cap-grammar = 语法
assist-admin-cap-dictation = 听写
assist-admin-cap-search-semantic = 语义搜索
assist-admin-cap-auto-tag = 自动标记
assist-admin-cap-recap = 回顾
assist-admin-cap-assistant = AI 助手对话
assist-admin-ceilings = 数据限制
assist-admin-ceilings-note = 这些限制适用于每个请求，无论使用哪项功能。
assist-admin-accounts = 允许发送其邮件的账户 ID，每行一个
assist-admin-accounts-note = 如果未列出任何账户，则不会向端点发送任何邮件内容。
assist-admin-folders = 限定发送范围的文件夹 ID，每行一个
assist-admin-folders-note = 如果未列出任何文件夹，则允许所列账户的所有文件夹。
assist-admin-allow-e2ee = 允许发送端到端加密的内容
assist-admin-allow-attachments = 允许发送附件
assist-admin-save = 保存配置
assist-admin-saved = 已保存。
assist-admin-saved-pending = 已保存。更改将在服务器重启后生效。
assist-admin-save-error = 配置未保存。
assist-admin-save-not-allowed = 配置未保存，因为服务器不允许此程序。只能使用 MW_ASSIST_LOCAL_PROGRAMS 中列出的程序。

assist-admin-unavailable = 此服务器未提供 AI 助手设置。
assist-admin-off = 关闭
assist-admin-kind-help = 服务器将 AI 助手请求发送到的位置；选择“无”会关闭该端点，但不会停止助手。
assist-admin-kind-help-no-local = 服务器将 AI 助手请求发送到的位置。只有当服务器启动处的 MW_ASSIST_LOCAL_PROGRAMS 列出本地程序后，才能选择本地程序。
assist-admin-base-url-help = 端点 API 的地址；OpenAI 兼容端点必填，Anthropic 可选。
assist-admin-api-key-help = 只写：服务器会加密保存且不再显示；更改类型或基础 URL 会丢弃已存储的密钥。
assist-admin-chat-model-help = 用于摘要、草稿和聊天的模型；留空则使用服务器默认值。
assist-admin-embed-model-help = 用于语义搜索的模型；留空则使用服务器默认值。
assist-admin-stt-model-help = 用于听写的模型；留空则使用服务器默认值。
assist-admin-model-help = Anthropic 模型；留空则使用服务器默认值。
assist-admin-anthropic-version-help = 随每个请求发送的 anthropic-version 标头；留空则使用服务器默认值。
assist-admin-max-tokens-help = 请求的最长回复；留空则使用服务器默认值。
assist-admin-local-args-label = 参数
assist-admin-accounts-label = 允许发送其邮件的账户 ID
assist-admin-accounts-none = 无账户：不发送任何邮件内容。
assist-admin-folders-label = 限制发送范围的文件夹 ID
assist-admin-folders-none = 无文件夹：所列账户的所有文件夹。
assist-admin-allow-e2ee-help = 关闭后，所有请求都不会包含端到端加密内容。
assist-admin-allow-attachments-help = 关闭后，所有请求都不会包含附件。
assist-admin-rate-heading = 速率限制
assist-admin-rate-group-help = 每个账户每分钟可发送到 AI 助手端点的请求数；一次语义搜索最多可计为 33 个请求。服务器在启动时读取此值；设置了 MW_ASSIST_RATE_LIMIT_PER_MIN 时以其为准。
assist-admin-rate-unavailable = 此服务器尚未在控制台中提供速率限制；它通过服务器启动处的 MW_ASSIST_RATE_LIMIT_PER_MIN 设置。
assist-admin-rate-limit = 每分钟请求数
assist-admin-rate-limit-help = 0 表示不限制。最多 10000。
assist-admin-rate-none = 0（不限制）
assist-admin-stop-title = 为所有人停止 AI 助手？
assist-admin-stop-body = 此后所有 AI 助手请求都会被拒绝，对每位用户均如此，直到再次开启。配置会保留。
assist-admin-stopped-done = AI 助手已停止。
assist-admin-resumed-done = AI 助手已开启。
assist-profiles-title = 服务商配置
assist-profiles-intro = 一个配置包含一个 AI 服务商端点、模型、API 密钥和请求选项。可将配置分配给整个部署、某个域名或某个用户。未分配配置时，使用上方的端点。每个配置的请求都会经过出站地址检查：除非在下方授予，否则配置无法访问私有或本地地址。
assist-profiles-loading = 正在加载配置…
assist-profiles-empty = 暂无配置。
assist-profiles-col-name = 名称
assist-profiles-col-provider = 服务商
assist-profiles-col-endpoint = 端点
assist-profiles-col-model = 模型
assist-profiles-col-key = API 密钥
assist-profiles-col-egress = 地址访问
assist-profiles-col-actions = 操作
assist-profiles-key-stored = 已存储
assist-profiles-key-none = 无
assist-profiles-egress-granted = 已授予本地地址
assist-profiles-egress-public = 仅限公共地址
assist-profiles-test = 测试配置
assist-profiles-test-running = 正在测试…
assist-profiles-test-ok-in = 在 { $duration } 内收到答复。
assist-profiles-test-failed-after = 在 { $duration } 后失败：{ $reason } { $detail }
assist-profiles-edit = 编辑
assist-profiles-delete = 删除
assist-profiles-delete-confirm = 删除 { $name }？分配了它的用户将失去 AI 助手，直到被分配其他配置。
assist-profiles-cancel = 取消
assist-profiles-add = 添加配置
assist-profiles-new-title = 新建配置
assist-profiles-edit-title = 编辑 { $name }
assist-profiles-preset = 预设
assist-profiles-verified-mock = 已针对此请求格式的本地模拟服务进行测试，而非服务商的实时服务。
assist-profiles-unverified = 未测试。请向服务商确认端点和模型名称，然后使用“测试配置”。
assist-profiles-name = 名称
assist-profiles-endpoint = 端点 URL
assist-profiles-needs-grant = 此端点位于本机或本地网络。在“本地端点”下授予之前，发往 { $destination } 的请求会被拒绝。
assist-profiles-model = 模型
assist-profiles-api-key = API 密钥
assist-profiles-key-stored-help = 已存储密钥。留空以保留，或输入新密钥替换。已存储的密钥不会显示。
assist-profiles-remove-key = 移除已存储的密钥
assist-profiles-options = 请求选项
assist-profiles-options-help = 留空则使用服务商的默认值。时间限制涵盖整个请求，从连接到回复的最后一个字；默认为 60000 毫秒。
assist-profiles-max-tokens = 回复最大令牌数
assist-profiles-temperature = 温度（0 到 2）
assist-profiles-timeout = 时间限制（毫秒）
assist-profiles-save = 保存配置
assist-profiles-assign-title = 谁使用哪个配置
assist-profiles-assign-help = 用户的值优先于其域名的值，域名的值优先于部署默认值，除非更宽范围的值已被锁定。被分配了已不存在的配置的用户没有 AI 助手；其请求不会发送到其他任何地方。
assist-profiles-assign-unavailable = 此服务器尚未提供配置分配。
assist-profiles-default = 部署默认值
assist-profiles-default-none = 无（使用上方的端点）
assist-profiles-default-lock = 已锁定：域名和用户不能使用其他配置
assist-profiles-default-save = 保存默认值
assist-profiles-default-saved = 部署默认值已保存。
assist-profiles-assign-ids = 下方表格使用的配置 ID：{ $ids }
assist-profiles-assign-label = AI 服务商配置
assist-profiles-by-domain = 按域名
assist-profiles-by-user = 按用户
assist-profiles-grants-title = 本地端点
assist-profiles-grants-help = 只有当确切的主机和端口列在此处时，配置才可访问回环或本地网络地址（Ollama、LM Studio、vLLM）。链路本地地址和云元数据地址永远无法授予。添加或移除时会要求你确认是本人操作。
assist-profiles-grants-empty = 未授予任何本地端点。
assist-profiles-grant-destination = 主机和端口
assist-profiles-grant-note = 备注
assist-profiles-grant-add = 授予
assist-profiles-grant-remove = 移除 { $destination }
assist-profiles-error-egress-refused = 该地址不被允许（如果是你自己的地址，请在“本地端点”下授予）
assist-profiles-error-timeout = 已超过时间限制
assist-profiles-error-connect = 无法建立连接
assist-profiles-error-unauthorized = 服务商拒绝了该 API 密钥
assist-profiles-error-not-found = 未找到该端点或模型
assist-profiles-error-rate-limited = 已达到服务商的速率限制
assist-profiles-error-rejected = 服务商拒绝了该请求
assist-profiles-error-upstream = 服务商报告了错误
assist-profiles-error-bad-response = 答复不是预期的格式
assist-profiles-error-declined = 服务商拒绝作答
assist-profiles-error-unsupported = 此配置无法执行该操作

assist-profiles-tab-profiles = 服务商配置

assist-profiles-tab-assignments = 用户和域名任务

assist-profiles-tab-limits = 用户政策及限制

assist-profiles-tab-egress = 本地端点

assist-user-profiles-title = 与供应商个人资料相关的用户

assist-user-profiles-help = 选择一个用户和一个名为提供商的个人资料. 部署和域锁仍然适用. 删除任务以继承部署或域选项。

assist-user-limits-title = 用户要求和标志限制

assist-user-limits-help = 设置用户的个别使用政策. 这些限制和共享提供商个人资料限制都适用. 部署和域锁仍然有权威。

assist-user-directory-unavailable = 用户目录与您当前许可不适用. 输入准确的帐户 ID 如果您有权管理其设置。

assist-policy-user = 用户账户

assist-policy-profile = 供应商个人资料

assist-policy-locked = 部署或域锁控制了本用户的政策。 更改此政策,在保存用户过度。

assist-profile-missing = 未经编写的({ $id })

assist-profile-selection-invalid = 选择可用的个人资料或部署终点。

assist-user-policy-saved = 拯救政策 { $user }.

assist-user-policy-removed = 取消超级 { $user }.

assist-user-policy-save = 保存用户政策

assist-user-policy-remove = 取消超级

assist-user-policy-remove-title = 取消过度的 { $user }?

assist-user-policy-remove-help = 用户将继承部署或域政策. 他们的邮箱数据是无变的。

assist-user-policy-empty = 没有个人用户过度存储。

assist-user-limits-summary = 个人要求和标志政策

assist-profile-include-usage = 要求使用流动代币

assist-profile-include-usage-help = 仅在此提供商支持 OpenAI stream_options.include_usage 时启用。 供应商报告的计算在完整回复后取代估计预订。

assist-profile-discover-models = 发现模型

assist-profile-discover-models-help = 阅读模型 ID 使用此保存的个人资料的终点和存储的密钥. 首先保存终点变更. 您可以随时手动输入模型。

assist-profile-capabilities = 预定能力: { $capabilities }

assist-profile-documentation = 提供商文档

assist-profile-transcription-model = 定义模式(可选)

assist-profile-transcription-help = 设置仅限于提供商支持 OpenAI 兼容的音频/翻译。 人类信息API不提供指令。

assist-profile-api-version = Azure API 版本(可选)

assist-profile-anthropic-version = 安东尼亚 API 版本(可选)

assist-profile-auth-mode = 身份证和发票

assist-profile-auth-api = API 密钥 / 地点终点

assist-profile-subscription-help = 使用未修改的官方客户端由管理员批准. 每个个人资料都连接到一个单一的帐户与隔离的认证; 用户连接自己的订阅在人工智能设置. 没有 API 计算退款使用。

assist-profile-subscription-program = 批准的客户执行(绝对路径)

assist-profile-subscription-home = 个人认证基础目录(绝对路径)

assist-profile-subscription-owner = 订阅所有者帐户 ID

assist-profiles-tab-statistics = 统计
