# Translation is awaiting native review.

admin-cache-title = 缓存维护
admin-cache-help = 默认情况下，缓存的邮件内容在60天未使用后过期。打开已过期邮件会重新下载其内容。原始邮件、草稿和受保护的本地内容均会保留。
admin-cache-expiry = 缓存邮件保留期限
admin-cache-orphans = 未引用正文与空间回收
admin-cache-advanced = 批次限制与时间安排
admin-cache-settings-help = 更改遵循常规管理员设置策略、验证和审计记录。
admin-cache-expiry-enabled = 自动使缓存的邮件正文过期
admin-cache-retention-days = 过期前未使用的天数
admin-cache-expiry-status = 缓存正文过期
admin-cache-expiry-result = 已扫描：{ $scanned } · 已断开的缓存引用：{ $detached } · 受保护：{ $protected }
admin-cache-expiry-help = 仅限已确认可从源邮箱恢复的正文。扫描和邮件头刷新不会延长未使用期限。
admin-cache-inspect = 检查缓存存储
admin-cache-inspect-help = 打开数据库可观测性，测量缓存内容、被引用的正文和孤立副本。
admin-cache-no-status = 此服务器进程尚未完成任何过期处理批次。
admin-cache-settings-unavailable = 无法加载缓存设置。
admin-cache-change-log = 同步历史
admin-cache-change-log-help = 默认情况下，旧的更改记录在60天后过期。使用较早同步令牌的客户端会收到需要完整重新同步的响应。
admin-cache-no-sources = 目前没有已连接邮箱具备已确认的重新获取路径。受保护的内容会保留。
admin-cache-wal-recycled = 已回收已分配的WAL空间；清理可以继续。
admin-cache-wal-recovery = 清理正在等待WAL恢复或检查点处理。待处理的日志数据会保留。

admin-cache-removed-payload = 已移除的缓存内容
admin-cache-oversized = 已暂缓清理的大型正文
admin-cache-change-removed = 已移除的同步历史记录

admin-cache-parsed-copies = 已清理的解析正文副本
admin-cache-parsed-bytes = 已移除的解析正文数据
admin-cache-change-chunked = 分批清理的同步状态

# Public static representations only; process-local counters.
admin-cache-assets-title = 公开静态资源 RAM 缓存
admin-cache-assets-clear = 清空静态缓存
admin-cache-assets-help = 仅保留公开资源。预算仅涵盖自有常驻数据，不包括正在传输的响应或进程总内存。已部署的初始页面和服务工作线程可能在重新验证间隔内保留在缓存中。
admin-cache-assets-clear-help = 清空会释放保留的条目；活动响应会正常完成。启用预加载后可能再次填充缓存。计数器仅针对本服务器进程。
admin-cache-assets-stale = 策略刷新失败；上次应用的配置继续生效。
admin-cache-assets-applied = 配置应用时间：{ $time }
admin-cache-assets-resident = 自有数据 / 预算
admin-cache-assets-entries = 条目 / 上限
admin-cache-assets-file = 自有文件的实际大小上限
admin-cache-assets-loads = 运行中 / 上限；排队 / 上限
admin-cache-assets-hits = 命中 / 已接受加载 / 共享等待者
admin-cache-assets-evictions = 移除 / 过期 / 超大绕过
admin-cache-assets-failures = 繁忙拒绝 / 工作任务失败
admin-cache-assets-preload = 预加载模式；保留 / 跳过

admin-cache-assets-encoded = 压缩数据 / 自有部分
admin-cache-assets-encoding-loads = 已验证文件 / 已生成编码
admin-cache-assets-encoding-help = 公共静态文件的压缩数据共享缓存预算。压缩文件会与原始字节核对；调整后的文件可在有界缓存加载时编码一次。邮件、API 数据和私有 HTML 不在范围内。
admin-cache-prepared-title = 已准备邮件元数据缓存
admin-cache-prepared-help = 仅缓存元数据；每个响应仍需最新的数据源和授权检查。
admin-cache-prepared-enabled = 启用已准备元数据
admin-cache-prepared-budgetMiB = 内存预算（MiB）
admin-cache-prepared-maxEntries = 最大缓存页数
admin-cache-prepared-maxAccounts = 最大账户数
admin-cache-prepared-idleSeconds = 空闲保留时间（秒）
admin-cache-prepared-limits = 仍被引用或已逐出的结果继续计入预算。解析器、SQL 和 RSS 内存另计。默认值并非针对一万用户配置。
admin-cache-prepared-refresh = 保存的策略发布后，在下一次符合条件的准备前应用。禁用会使旧候选失效；请刷新以查看当前进程状态。
admin-cache-prepared-refresh-status = 刷新状态
admin-cache-prepared-memory = 已计费内存 / 预算
admin-cache-prepared-residents = 页数 / 上限；账户 / 上限
admin-cache-prepared-work = 已接纳 / 16；活动 / 2；待处理
admin-cache-prepared-results = 命中 / 未命中 / 构建 / 逐出
admin-cache-prepared-seeds = 初始化次数 / 行数；失效错误
admin-cache-prepared-unknown = 尚未观测
