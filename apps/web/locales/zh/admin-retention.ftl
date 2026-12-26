# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = 每个存储、其保存的内容以及清除方式，列在 docs/admin/retention.md 中。
admin-retention-stats = 清理器
admin-retention-tile-last = 上次清理
admin-retention-tile-next = 下次清理
admin-retention-tile-removed = 上次清理删除的行数
admin-retention-tile-state = 状态
admin-retention-state-on = 开启
admin-retention-state-off = 关闭
admin-retention-state-running = 运行中
admin-retention-none = 未安排
admin-retention-run-heading = 运行清理
admin-retention-dry-run = 预览（试运行）
admin-retention-dry-running = 正在统计…
admin-retention-dry-result = 将被删除或精简的行数：{ $total }
admin-retention-dry-none = 没有超出期限的内容。
admin-retention-run-confirm = 立即运行
admin-retention-run-started = 清理已开始。完成后计数会更新。
admin-retention-run-refresh = 刷新
admin-retention-held = { $count } 个账户处于法律保留状态，已跳过。
admin-retention-stores = 存储
admin-retention-col-store = 存储
admin-retention-col-data = 保存内容
admin-retention-col-limit = 保留期限
admin-retention-col-rows = 行数
admin-retention-col-size = 大小
admin-retention-col-last = 上次清理
admin-retention-col-purged = 累计删除
admin-retention-col-owner = 删除方
admin-retention-owner-sweeper = 保留清理
admin-retention-owner-existing = 其自身的任务
admin-retention-limit-days = { $days } 天
admin-retention-limit-grace = 过期后 { $days } 天
admin-retention-limit-ip = { $days } 天后精简
admin-retention-limit-forever = 永久保留
admin-retention-limit-fixed = { $days } 天（固定）
admin-retention-limit-policy = 按策略
admin-retention-forever-warning = 限制为 0 时，这些数据会一直保留，直到被手动删除。
admin-retention-edit = 编辑
admin-retention-error = 此存储上次清理失败：{ $error }
admin-retention-limits = 限制
admin-retention-limits-note = 更改会按设置逐项保存。下次清理会使用这些设置。
admin-retention-charts = 图表
admin-retention-chart-rows = 每个存储的行数
admin-retention-chart-size = 每个存储的大小
admin-retention-chart-purged = 累计删除的行数
admin-retention-chart-empty = 暂无可显示的内容。
admin-retention-logs = 日志轮转
admin-retention-logs-intro = 服务器日志输出到标准输出，由容器平台收集并轮转；请在平台上设置其限制。下方的可选文件由服务器轮转。脱敏和级别对两者都适用。
admin-retention-logs-status = 日志目录 { $directory }：当前文件 { $current }，{ $files } 个已轮转文件，{ $rotated }。
admin-retention-logs-off = 文件日志已关闭；服务器只写入标准输出。
admin-retention-logs-files = 日志文件
admin-retention-logs-redaction = 脱敏
admin-retention-logs-levels = 级别
admin-retention-store-passwordChangeAudit = 密码更改
admin-retention-data-passwordChangeAudit = 账户、方式、结果、时间
admin-retention-store-ssoLoginAudit = 单点登录
admin-retention-data-ssoLoginAudit = 提供商、哈希主体、结果、时间
admin-retention-store-dlpAudit = 数据防泄漏匹配
admin-retention-data-dlpAudit = 账户、规则、操作、时间
admin-retention-store-assistAudit = 助手访问
admin-retention-data-assistAudit = 操作者、能力、范围摘要、时间
admin-retention-store-alertEvents = 已触发的警报
admin-retention-data-alertEvents = 警报摘要和发送目标
admin-retention-store-jobRuns = 后台任务历史
admin-retention-data-jobRuns = 运行的触发者、摘要
admin-retention-store-outbox = 发送记录
admin-retention-data-outbox = 账户、邮件 id、身份、时间、最近的错误
admin-retention-store-sessions = 浏览器会话
admin-retention-data-sessions = 账户、用户代理、IP 地址、设备、上次使用
admin-retention-store-nativeSessions = 原生客户端会话
admin-retention-data-nativeSessions = 账户、客户端类型、上次使用
admin-retention-store-rememberedDevices = 已记住的设备
admin-retention-data-rememberedDevices = 账户、设备标签、令牌哈希、到期时间
admin-retention-store-signinChallenges = 登录质询
admin-retention-data-signinChallenges = 哈希的对端密钥、nonce、到期时间
admin-retention-store-oidcTokens = 登录提供商令牌
admin-retention-data-oidcTokens = 令牌哈希、授权、到期时间
admin-retention-store-oidcCodes = 登录提供商代码
admin-retention-data-oidcCodes = 代码哈希、重定向地址、到期时间
admin-retention-store-oauthTokens = OAuth 令牌
admin-retention-data-oauthTokens = 令牌哈希、客户端、账户、范围
admin-retention-store-webhookNonces = Webhook nonce
admin-retention-data-webhookNonces = Webhook id、nonce、时间
admin-retention-store-sourceFailures = 每个来源地址的失败次数
admin-retention-data-sourceFailures = 来源 IP 地址、失败时间、锁定到期时间
admin-retention-store-imageHandles = 图片链接句柄
admin-retention-data-imageHandles = 对单张代理图片的声明
admin-retention-store-authHistoryIp = 身份验证历史中的 IP
admin-retention-data-authHistoryIp = 每次身份验证事件的 IP 地址
admin-retention-store-auditLogIp = 审计条目中的 IP
admin-retention-data-auditLogIp = 每个审计条目的 IP 地址
admin-retention-store-auditLog = 审计日志
admin-retention-data-auditLog = 管理员和安全操作、操作者、IP 地址
admin-retention-store-authHistory = 身份验证历史
admin-retention-data-authHistory = 尝试的用户名、结果、IP 地址、用户代理、国家/地区
admin-retention-store-requestMetrics = 请求指标
admin-retention-data-requestMetrics = 按路由类别的延迟直方图
admin-retention-store-clientTiming = 浏览器加载时间
admin-retention-data-clientTiming = 匿名的加载时间直方图
admin-retention-store-protectionEvents = 请求保护决策
admin-retention-data-protectionEvents = 每个哈希客户端的决策
admin-retention-store-protectionSubjects = 请求保护计数器
admin-retention-data-protectionSubjects = 每个哈希客户端、账户或管理员的计数器
admin-retention-store-sessionWatch = 会话监视
admin-retention-data-sessionWatch = 用于检测盗用的会话指纹
admin-retention-store-dsrRequests = 数据请求
admin-retention-data-dsrRequests = 请求及其轨迹
admin-retention-store-openTracking = 打开跟踪
admin-retention-data-openTracking = 跟踪令牌和打开事件
admin-retention-store-diagnostics = 诊断运行
admin-retention-data-diagnostics = 诊断结果
admin-retention-store-securityNotices = 安全通知
admin-retention-data-securityNotices = 每个账户的应用内通知
admin-retention-store-usageCounters = 使用计数器
admin-retention-data-usageCounters = 每个账户的计数器
admin-retention-store-accountGeo = 登录国家/地区
admin-retention-data-accountGeo = 账户登录所在的国家/地区
admin-retention-store-uploads = 未关联的上传
admin-retention-data-uploads = 尚未关联的已上传文件
admin-retention-store-logFiles = 服务器日志文件
admin-retention-data-logFiles = 服务器写入的日志行
admin-retention-classes = 保留类别
admin-retention-classes-intro = 每个存储都属于一个类别。类别设定以天为单位的上限；开启类别限制后，存储自身的限制会被约束在此上限之内。长期不得低于中期，中期不得低于短期。
admin-retention-class-short = 短期：运行数据
admin-retention-class-medium = 中期：安全和登录历史
admin-retention-class-long = 长期：审计记录和请求记录
admin-retention-class-short-about = 会话、令牌、速率限制、任务历史和指标。
admin-retention-class-medium-about = 登录历史、请求保护历史、安全通知和使用计数器。
admin-retention-class-long-about = 安全审计、管理员操作、数据请求、同意记录和墓碑记录。可以移入密封归档。
admin-retention-class-days = 上限：{ $days } 天。
admin-retention-class-days-forever = 永久保留。
admin-retention-class-enforce-on = 类别限制已开启：每个存储自身的限制被约束在其类别上限之内，0 视为上限值。
admin-retention-class-enforce-off = 类别限制已关闭：每个存储保持为其设置的限制。上限仅供对照显示。
admin-retention-exceeds-class = 其自身的限制高于类别上限
admin-retention-archivable = 可归档
admin-retention-warn-mediumBelowShort = 中期类别设置得低于短期类别，已提高到与之相同。
admin-retention-warn-longBelowMedium = 长期类别设置得低于中期类别，已提高到与之相同。
admin-retention-warn-longForever = 长期类别为永久保留。归档中的行永远不会被删除。
admin-retention-age-charts = 已存储行的时间
admin-retention-age-chart = { $class }
admin-retention-age-under = 不足 { $days } 天
admin-retention-age-between = { $from } 至 { $to } 天
admin-retention-age-over = 超过 { $days } 天
admin-retention-archive = 长期归档
admin-retention-archive-intro = 开启归档后，长期类别中超出其存储限制的行会移入经压缩的密封文件，而不是被删除。每个文件都与前一个文件链接，因此被更改或缺失的文件可通过检查发现。文件超出长期类别限制后会被删除，除非归档处于法律保留状态。
admin-retention-archive-stats = 归档
admin-retention-archive-state = 归档
admin-retention-archive-segments = 文件
admin-retention-archive-rows = 行数
admin-retention-archive-size = 大小
admin-retention-archive-verified = 上次检查
admin-retention-archive-failing = 未通过检查的文件
admin-retention-archive-dir-invalid = 归档目录无效。不能包含上级目录片段。
admin-retention-archive-hold = 归档处于法律保留状态。不会删除任何文件。
admin-retention-archive-key = 新文件使用密钥代数 { $generation } 密封，并写入 { $directory }。提高代数即可轮换密钥；较早的文件仍按其自身的代数检查。
admin-retention-archive-verify = 立即检查归档
admin-retention-verify-ok = 全部 { $count } 个文件均通过检查。
admin-retention-verify-failed = { $count } 个文件中有 { $failed } 个未通过检查。
admin-retention-archive-search = 查找已归档的行
admin-retention-archive-store = 存储
admin-retention-archive-row-key = 行 id
admin-retention-archive-account = 账户 id
admin-retention-archive-find = 查找
admin-retention-archive-nohits = 没有匹配的已归档行。
admin-retention-archive-restore = 还原文件
admin-retention-restored = 已放回 { $count } 行。
admin-retention-archive-seq = 序号
admin-retention-archive-range = 日期范围
admin-retention-archive-check = 检查
admin-retention-archive-ok = 已通过
admin-retention-archive-purged = 已删除
admin-retention-archive-export = 下载
admin-retention-userrules = 用户设置的规则
admin-retention-userrules-intro = 用户可以为自己的文件夹和邮件设置保留规则。这些限制适用于每条规则；用户的规则通过邮件引擎作为每日任务运行。
admin-retention-userrules-state = 用户规则
admin-retention-userrules-users = 有规则的用户
admin-retention-userrules-rules = 生效的规则
admin-retention-userrules-changed = 过去 30 天更改的邮件
admin-retention-userrules-lastjob = 上次任务

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
admin-retention-intro = 每个商店保留个人和行为数据的时间以及服务器日志文件的轮换方式。每日扫描会删除早于以下限制的行。这些是可配置的控件；他们自己的部署并不符合任何法律。

admin-retention-loading = 加载保留...

admin-retention-never = 从来没有

admin-retention-title = 保留和日志轮转

admin-retention-unavailable = 保留在此服务器上不可用。

admin-retention-store-complianceMail = 电子邮件通知
admin-retention-data-complianceMail = 电子邮件通知

admin-retention-store-operationalIncidents = 运行事件
admin-retention-data-operationalIncidents = 运行事件

# Scheduled retention jobs.
admin-retention-jobs = 计划的保留任务
admin-retention-jobs-intro = 服务器会自行安排这三个任务。在升级时已有账户的服务器上，每个任务先以预览方式运行 7 天：不做任何更改，只记录将会更改的内容。关闭的任务在重启后仍保持关闭。
admin-retention-jobs-col-job = 任务
admin-retention-jobs-col-state = 状态
admin-retention-jobs-col-next = 下次运行
admin-retention-jobs-col-preview = 最近预览
admin-retention-jobs-starts = 仅预览；将于 { $date } 开始删除
admin-retention-jobs-no-preview = 尚无预览
admin-retention-jobs-would = 将更改 { $count } 项（{ $date } 的预览）
admin-retention-job-user_retention = 用户的保留规则
admin-retention-job-user_retention-what = 运行每个人自己的邮件、日历和笔记规则，以及整个组织的邮件规则。
admin-retention-job-retention_archive = 归档检查
admin-retention-job-retention_archive-what = 检查归档文件，并删除早于长期保留类别的文件。
admin-retention-job-gc_uploads = 上传清理
admin-retention-job-gc_uploads-what = 删除超过 30 天且没有任何已保存草稿、联系人照片或发送引用的上传文件。

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = 创建证据案例

admin-retention-evidence-create-confirm = 记录所选存档段的案例。全球证据管理员可以看到案件和校验和。

admin-retention-evidence-download-confirm = 下载本案的证据。下载记录在审核日志中。

admin-retention-evidence-empty = 无证据案件

admin-retention-evidence-failed = 某些片段无法验证。

admin-retention-evidence-intro = 选择存档段以在证据清单中记录其元数据和校验和。现有的档案保留和法律保留仍然控制着这些文件。

admin-retention-evidence-loading = 正在加载证据案例...

admin-retention-evidence-manifest = 下载清单

admin-retention-evidence-match = 所有段均与清单匹配。

admin-retention-evidence-more = 加载更多案例

admin-retention-evidence-reference = 案例参考

admin-retention-evidence-select = 选择{ $store }段{ $sequence }作为证据

admin-retention-evidence-selected = 已选择 16 个片段中的{ $count }

admin-retention-evidence-status-changed = 校验和或元数据已更改

admin-retention-evidence-status-match = 已验证

admin-retention-evidence-status-unavailable = 不可用或不可读

admin-retention-evidence-title = 证据案例

admin-retention-evidence-verify = 核实证据
