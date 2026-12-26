# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = API 密钥
apikeys-heading = API 密钥
apikeys-intro = 为脚本和集成创建限定范围的密钥。每个密钥以哈希形式存储，只显示一次，并可单独撤销。请只授予够用的最小范围。

apikeys-label = 标签
apikeys-label-aria = 密钥标签
apikeys-label-placeholder = 例如：备份脚本

apikeys-create = 创建密钥
apikeys-saved = 我已保存

apikeys-reveal-warning = 请立即复制此密钥 — 它只显示一次，之后无法再次获取。
apikeys-copy = 复制
apikeys-copy-aria = 将密钥复制到剪贴板
apikeys-copied = 已复制到剪贴板

apikeys-error-need-label = 请为密钥设置标签，以便日后识别
apikeys-error-create = 无法创建密钥
apikeys-error-revoke = 无法撤销密钥

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = 现有密钥
apikeys-existing = 现有密钥
apikeys-none = 还没有密钥。
apikeys-created = 创建于 { $date }
apikeys-last-used = 上次使用于 { $date }
apikeys-never-used = 从未使用
apikeys-revoked-at = 撤销于 { $date }
apikeys-revoke = 撤销
apikeys-status-active = 有效
apikeys-status-revoked = 已撤销

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = 范围
apikeys-capabilities = 权限
apikeys-cap-read = 读取
apikeys-cap-send = 发送
apikeys-cap-delete = 删除
apikeys-surface = 适用范围
apikeys-surface-mail-label = 邮件
apikeys-surface-pim-label = PIM（日历 / 任务 / 笔记 / 联系人）
apikeys-accounts = 账户
apikeys-all-accounts = 所有账户
apikeys-folders = 文件夹
apikeys-all-folders = 所有文件夹
apikeys-folder-ids = 文件夹 ID（以逗号分隔）
apikeys-folder-subset-aria = 文件夹子集
apikeys-constraints = 限制条件
apikeys-expiry = 有效期（天）
apikeys-expiry-recommended = 请设置较短的有效期，限制密钥被盗后可使用的时间。
apikeys-expiry-policy = 管理员要求设置过期时间。有效期最多为 { $days } 天。
apikeys-expiry-never = 永不过期（不推荐）
apikeys-expiry-invalid = 请输入大于零的整数天数。
apikeys-expiry-too-long = 请输入 1 到 { $days } 之间的整数天数。
apikeys-rate-limit = 速率限制（每分钟请求数，留空 = 不限制）
apikeys-rate-limit-aria = 速率限制
apikeys-ip-allowlist = IP 允许列表（CIDR/IP，以逗号分隔；留空 = 任意）
apikeys-ip-allowlist-aria = IP 允许列表
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = 读取
apikeys-verb-send = 发送
apikeys-verb-delete = 删除
apikeys-summary-mail = 邮件
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = 无操作
apikeys-summary-nothing = 无
apikeys-summary-none = 无
apikeys-summary-verbs-on = 对 { $surfaces } 的 { $verbs } 权限
apikeys-summary-all-accounts = 所有账户
apikeys-summary-accounts = 账户：{ $ids }
apikeys-summary-all-folders = 所有文件夹
apikeys-summary-folders = 文件夹：{ $ids }
apikeys-summary-expires = 过期时间 { $date }
apikeys-summary-rate = 每分钟 { $n } 次请求
apikeys-summary-ips = IP：{ $ips }
apikeys-summary-mcp-tools = MCP 工具：{ $tools }
apikeys-summary-unattended = 无人值守发送

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = MCP 密钥
apikeys-mcp-heading = MCP 密钥
apikeys-mcp-intro = 通过 Model Context Protocol 向 AI 代理只授予你选定的工具。返回给代理的邮件正文会被标记为不受信任的输入。每个工具需单独授予。
apikeys-mcp-label-aria = MCP 密钥标签
apikeys-mcp-label-placeholder = 例如：助理代理
apikeys-mcp-create = 创建 MCP 密钥
apikeys-mcp-reveal-warning = 请立即复制此密钥 — 它只显示一次。
apikeys-mcp-error-need-label = 请为 MCP 密钥设置标签
apikeys-mcp-error-need-tool = 请至少授予一个工具
apikeys-mcp-error-create = 无法创建 MCP 密钥

apikeys-tools = 工具
apikeys-tools-group = MCP 工具
apikeys-outbox-suffix = （需经发件箱确认）

apikeys-unattended-aria = 无人值守发送
apikeys-unattended-allow = 允许无人值守发送（绕过发件箱 — 需要管理员会签）
apikeys-unattended-pending = 在管理员会签此密钥之前，无人值守发送保持未启用状态。
apikeys-unattended-disclosure = 默认情况下，获准的发送操作会进入你的发件箱，等待你在应用中确认 — 自动化程序无法自行发送。无人值守发送会【移除】这一人工确认步骤，使此密钥无需确认即可发送邮件。此外还需要管理员对该密钥进行会签。只应将其授予你完全信任的自动化程序；无人值守发送密钥一旦泄露，他人即可在没有任何提示的情况下以你的名义发送邮件。

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = 搜索邮件
apikeys-tool-mail-search-desc = 搜索邮件。结果会被标记为不受信任的输入。
apikeys-tool-mail-read-label = 读取邮件
apikeys-tool-mail-read-desc = 读取邮件正文。正文会被标记为不受信任的输入。
apikeys-tool-folders-list-label = 列出文件夹
apikeys-tool-folders-list-desc = 列出邮箱文件夹。
apikeys-tool-drafts-create-label = 创建草稿
apikeys-tool-drafts-create-desc = 创建草稿邮件（绝不会自动发送）。
apikeys-tool-mail-send-label = 发送邮件
apikeys-tool-mail-send-desc = 将邮件放入发件箱队列，等待在应用中确认。
apikeys-tool-calendar-read-label = 读取日历
apikeys-tool-calendar-read-desc = 读取日历日程。
apikeys-tool-calendar-propose-label = 提议日程
apikeys-tool-calendar-propose-desc = 提议（而非直接创建）日历日程。
apikeys-tool-tasks-read-label = 读取任务
apikeys-tool-tasks-read-desc = 读取任务。
apikeys-tool-tasks-write-label = 写入任务
apikeys-tool-tasks-write-desc = 创建或更新任务。
apikeys-tool-contacts-read-label = 读取联系人
apikeys-tool-contacts-read-desc = 读取联系人。
apikeys-surface-scripts-label = 管理 Sieve 脚本

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API 和 MCP 键

apikeys-access-intro = 管理脚本、集成和 MCP 客户端的凭据。

apikeys-api-tools = API 工具权限

apikeys-api-tools-help = 使用 GET /api/v1/tools 发现授权的工具，并使用 POST /api/v1/tools/ 后跟工具名称来调用它们。工具授予需要访问所有文件夹。

apikeys-clear-filters = 清除过滤器

apikeys-column-expires = 过期

apikeys-column-identity = 钥匙

apikeys-column-last-used = 上次使用

apikeys-column-permissions = 权限

apikeys-column-status = 状态

apikeys-date-unknown = 未知

apikeys-empty-help = 为脚本或集成创建API 密钥，或为使用工具的客户端创建 MCP 密钥。

apikeys-filter-all = 所有按键

apikeys-filter-all-statuses = 所有状态

apikeys-filter-api = API 键

apikeys-filter-mcp = MCP 键

apikeys-filter-status = 关键状态

apikeys-filter-type = 钥匙类型

apikeys-list-error = 无法加载您的密钥。

apikeys-no-expiry = 无有效期

apikeys-no-matches = 没有键与您的过滤器匹配。

apikeys-release-disclosure = 发件箱发布需要无人值守发送并获得管理员批准。它可以传输等待审核的邮件。

apikeys-results = 显示 { $shown } 个键（共 { $total } 个） · { $active } 处于活动状态

apikeys-revoke-detail = 该键将立即停止工作。任何使用它的客户都需要更换密钥。

apikeys-revoke-key = 撤销：{ $name }

apikeys-revoke-success = 密钥已撤销。

apikeys-revoke-title = 撤销{ $name }？

apikeys-search = 搜索键

apikeys-status-expired = 已过期

apikeys-status-inactive = 不活跃

apikeys-tool-attachments-download-desc = 根据邮箱附件策略，读取最多 512 KiB 的附件。

apikeys-tool-attachments-download-label = 下载附件

apikeys-tool-attachments-forward-desc = 转发一份政策批准的附件以在发件箱中进行审核。

apikeys-tool-attachments-forward-label = 将附件排队转发

apikeys-tool-attachments-list-desc = 列出邮件的附件名称、MIME 类型和大小。

apikeys-tool-attachments-list-label = 列出附件

apikeys-tool-calendar-list-desc = 列出帐户的日历。

apikeys-tool-calendar-list-label = 列出日历

apikeys-tool-contacts-books-desc = 列出帐户的地址簿。

apikeys-tool-contacts-books-label = 列出通讯录

apikeys-tool-contacts-delete-desc = 按 ID 删除一位联系人。

apikeys-tool-contacts-delete-label = 删除联系人

apikeys-tool-contacts-export-desc = 将命名联系人导出为 vCard 或CSV。

apikeys-tool-contacts-export-label = 导出选定的联系人

apikeys-tool-contacts-write-desc = 创建或更新一位联系人。提供要更新的联系人 ID。

apikeys-tool-contacts-write-label = 保存联系方式

apikeys-tool-count = { $count ->
       *[other] { $count } 工具
    }

apikeys-tool-drafts-discard-desc = 将未发送的草稿移至废纸篓。

apikeys-tool-drafts-discard-label = 丢弃草稿

apikeys-tool-drafts-list-desc = 列出草稿文件夹中的邮件。

apikeys-tool-drafts-list-label = 列出草稿

apikeys-tool-drafts-queue-desc = 将草稿提交至发件箱以供审核。

apikeys-tool-drafts-queue-label = 对现有草稿进行排队

apikeys-tool-events-delete-desc = 删除日历事件或重复系列。

apikeys-tool-events-delete-label = 删除事件

apikeys-tool-events-write-desc = 保存日历活动而不发送邀请。

apikeys-tool-events-write-label = 创建或编辑事件

apikeys-tool-folders-create-desc = 创建用户文件夹。提供父 ID 来嵌套它。

apikeys-tool-folders-create-label = 创建文件夹

apikeys-tool-folders-delete-desc = 删除用户文件夹并可选择删除其消息。

apikeys-tool-folders-delete-label = 删除用户文件夹

apikeys-tool-folders-rename-desc = 重命名一个用户文件夹。

apikeys-tool-folders-rename-label = 重命名文件夹

apikeys-tool-group-attachments = 附件

apikeys-tool-group-calendar = 日历

apikeys-tool-group-contacts = 联系方式

apikeys-tool-group-drafts = 草稿

apikeys-tool-group-events = 活动

apikeys-tool-group-folders = 用户文件夹

apikeys-tool-group-keys = 按键

apikeys-tool-group-messages = 留言

apikeys-tool-group-notes = 注释

apikeys-tool-group-notifications = 通知

apikeys-tool-group-outbox = 发件箱

apikeys-tool-group-sent = 已发送

apikeys-tool-group-settings = 邮箱设置

apikeys-tool-group-spam = 垃圾邮件

apikeys-tool-group-tasks = 任务

apikeys-tool-group-templates = 模板

apikeys-tool-group-trash = 垃圾

apikeys-tool-keys-list-desc = 列出帐户的 API 和 MCP 密钥标签、公共前缀和状态元数据。

apikeys-tool-keys-list-label = 列出关键元数据

apikeys-tool-keys-public-list-desc = 列出帐户加密密钥的指纹和身份元数据。

apikeys-tool-keys-public-list-label = 列出公钥身份

apikeys-tool-mail-archive-desc = 将一封邮件移至存档。

apikeys-tool-mail-archive-label = 存档消息

apikeys-tool-mail-delete-desc = 按 ID 删除邮件并将其从所有文件夹中删除。

apikeys-tool-mail-delete-label = 永久删除电子邮件

apikeys-tool-mail-flag-desc = 在一封邮件上设置标志。

apikeys-tool-mail-flag-label = 标记或取消标记

apikeys-tool-mail-forward-desc = 转发消息文本以在发件箱中查看。原附件已省略。

apikeys-tool-mail-forward-label = 将消息排队转发

apikeys-tool-mail-mark-read-desc = 设置一条消息的已读状态。

apikeys-tool-mail-mark-read-label = 标记已读或未读

apikeys-tool-mail-move-desc = 按文件夹 ID 将一封邮件移至邮箱。

apikeys-tool-mail-move-label = 移动消息

apikeys-tool-mail-smart-archive-desc = 将一封邮件移至已审核的智能存档目的地。

apikeys-tool-mail-smart-archive-label = 应用智能存档

apikeys-tool-mail-smart-archive-preview-desc = 根据最近的归档历史记录建议目的地。

apikeys-tool-mail-smart-archive-preview-label = 预览智能存档

apikeys-tool-mailbox-settings-list-desc = 阅读支持的邮箱首选项、其值类型以及是否可以更改。

apikeys-tool-mailbox-settings-list-label = 读取邮箱设置

apikeys-tool-mailbox-settings-write-desc = 更新支持的首选项，例如消息预览、引用样式或智能存档行为。

apikeys-tool-mailbox-settings-write-label = 更改邮箱设置

apikeys-tool-notes-list-desc = 阅读帐户的注释。

apikeys-tool-notes-list-label = 列出笔记

apikeys-tool-notes-write-desc = 创建或更新一张笔记。提供要更新的注释 ID。

apikeys-tool-notes-write-label = 保存备注

apikeys-tool-notifications-list-desc = 阅读帐户通知中心的通知。

apikeys-tool-notifications-list-label = 列出通知

apikeys-tool-notifications-mark-read-desc = 设置一个通知的阅读状态。

apikeys-tool-notifications-mark-read-label = 将通知标记为已读

apikeys-tool-outbox-cancel-desc = 取消待处理的发件箱提交。

apikeys-tool-outbox-cancel-label = 取消待提交

apikeys-tool-outbox-list-desc = 列出待发件箱提交的内容，包括保留的邮件。

apikeys-tool-outbox-list-label = 列出待提交的内容

apikeys-tool-outbox-release-desc = 释放待审核的项目并尝试交付。

apikeys-tool-outbox-release-label = 释放保留的邮件

apikeys-tool-sensitive = 敏感

apikeys-tool-sent-list-desc = 列出“已发送”文件夹中的邮件。

apikeys-tool-sent-list-label = 列出已发送的消息

apikeys-tool-spam-list-desc = 列出“垃圾邮件”文件夹中的邮件。

apikeys-tool-spam-list-label = 列出垃圾邮件

apikeys-tool-spam-mark-desc = 将一封邮件标记为垃圾邮件并将其移至垃圾邮件。

apikeys-tool-spam-mark-label = 标记为垃圾邮件

apikeys-tool-spam-not-spam-desc = 清除垃圾邮件标记，将一封邮件标记为非垃圾邮件，然后将其移至收件箱。

apikeys-tool-spam-not-spam-label = 标记为非垃圾邮件

apikeys-tool-templates-delete-desc = 按 ID 删除个人回复模板。

apikeys-tool-templates-delete-label = 删除个人模板

apikeys-tool-templates-list-desc = 阅读此帐户可用的回复模板。

apikeys-tool-templates-list-label = 列出模板

apikeys-tool-templates-personal-list-desc = 阅读您的个人回复模板。

apikeys-tool-templates-personal-list-label = 阅读个人模板

apikeys-tool-templates-replace-personal-desc = 保存完整的个人模板集合。空集合会清除它。

apikeys-tool-templates-replace-personal-label = 替换个人模板

apikeys-tool-templates-write-desc = 保存一个个人回复模板的标题和正文。

apikeys-tool-templates-write-label = 创建或编辑个人模板

apikeys-tool-trash-empty-desc = 每次通话可永久删除最多 100 条已查看的垃圾邮件。

apikeys-tool-trash-empty-label = 清空垃圾箱

apikeys-tool-trash-list-desc = 列出“垃圾箱”文件夹中的邮件。

apikeys-tool-trash-list-label = 列出已删除的邮件

apikeys-tool-trash-move-desc = 将一封邮件移至垃圾箱。

apikeys-tool-trash-move-label = 移至垃圾箱

apikeys-tool-trash-restore-desc = 将一封已删除的邮件移至收件箱。

apikeys-tool-trash-restore-label = 从垃圾箱恢复

apikeys-tool-warning-archive = 将邮件移出其当前文件夹。确认目的地。

apikeys-tool-warning-calendar = 更改日历详细信息。首先确认活动和参加者。

apikeys-tool-warning-delete-folder = 永久删除文件夹并可以删除其中的邮件。确认文件夹以及是否删除其内容。

apikeys-tool-warning-delete-mail = 永久删除消息。在允许客户端删除消息之前确认确切的消息。

apikeys-tool-warning-delete-record = 删除帐户记录。首先确认具体项目。

apikeys-tool-warning-export = 与该客户分享联系方式。确认要导出的联系人。

apikeys-tool-warning-release = 可以像您一样发送保留的电子邮件，无需进一步审核。需要管理员批准。

apikeys-tool-warning-settings = 更改邮箱行为。确认首选项及其新值。

apikeys-tool-warning-share = 对潜在的私人内容进行排队。确认收件人以及他们将收到的内容。

apikeys-tool-warning-template-edit = 可以覆盖个人模板。首先确认模板ID和内容。

apikeys-tool-warning-templates = 替换您所有的个人模板。保存前确认新集合。

apikeys-tools-no-matches = 没有符合您搜索条件的工具。

apikeys-tools-search = 找一个工具

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = 无人值守发送已批准
