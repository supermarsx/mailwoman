# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = 为每个邮件域名配置用户的连接和登录方式。
domain-editor-create = 创建并配置
domain-editor-host = 主机
domain-editor-port = 端口
domain-editor-tls = 连接安全
domain-editor-implicit = 从连接开始即使用 TLS
domain-editor-no-tls = 不加密
domain-editor-plaintext-warning = 此连接在传输时不加密,会发送凭据和邮件。
domain-editor-auth = 身份验证
domain-editor-password = 密码(PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — 暂不支持
domain-editor-private = 允许 { $protocol } 使用私有网络地址
domain-editor-enabled = 已启用
domain-editor-disabled = 已停用
domain-editor-preferred = 首选
domain-editor-mode = 服务器模式:{ $mode }(为整个服务器设置)
domain-editor-reload = 重新加载服务器版本
domain-editor-enable = 启用域名
domain-editor-disable = 停用域名
domain-editor-clear-preferred = 取消首选域名
domain-editor-set-preferred = 设为首选域名
domain-editor-configure = 配置 { $name }
domain-editor-upstream = 连接设置
domain-editor-jmap = JMAP 会话 URL
domain-editor-mail-protocol = 收信协议
domain-editor-default = 使用服务器默认值
domain-editor-caldav-url = CalDAV URL
domain-editor-carddav-url = CardDAV URL
domain-editor-use-protocol = 配置 { $protocol }
domain-editor-detect = 检测连接设置
domain-editor-proposal = 已从 { $source } 发现设置。应用前请先审核。
domain-editor-oauth-warning = 此提供商需要 OAuth,而此连接设置不支持 OAuth。无法应用此建议。
domain-editor-apply-proposal = 在编辑器中使用建议
domain-editor-discovery = 发现策略
domain-editor-discovery-off = 关闭
domain-editor-discovery-request = 按管理员请求检测
domain-editor-signin = 登录策略
domain-editor-policy-help = 每行输入一个地址模式。黑名单规则优先。
domain-editor-allowlist = 白名单
domain-editor-blocklist = 黑名单
domain-editor-preview = 审核更改
domain-editor-preview-error = 服务器未提供更改预览。未保存任何内容。
domain-editor-saved = 域名已更新。
domain-editor-aliases = 域名别名
domain-editor-aliases-help = 别名共用此域名的配置。用户名会按输入内容原样发送到上游。
domain-editor-hosts = 登录主机映射
domain-editor-hosts-help = 在这些登录主机上,仅有用户名的登录会扩展为此邮件域名。
domain-editor-add-aliases = 新域名别名
domain-editor-add-hosts = 新登录主机
domain-editor-remove-mapping = 移除 { $value }
domain-editor-remove = 移除
domain-editor-add = 添加
domain-editor-review = 应用域名更改?
domain-editor-review-help = { $name } 的以下设置将发生变化。在你应用之前,现有服务器设置仍然有效。
domain-editor-apply = 应用更改
domain-editor-change-upstream = 连接设置
domain-editor-change-settings = 发现策略
domain-editor-change-allowlist = 登录白名单
domain-editor-change-blocklist = 登录黑名单
domain-editor-confirm-delete = 删除 { $name }?
domain-editor-confirm-disable = 停用 { $name }?
domain-editor-confirm-switch = 放弃未保存的更改并打开另一个域名?
domain-editor-confirm-reload = 放弃未保存的更改并重新加载?
domain-editor-continue = 继续
domain-editor-delete-help = 删除会移除此域名的配置和映射。正在使用或标记为首选的域名受到保护,除非你明确强制删除。
domain-editor-force = 即使此域名是首选域名或有已登录的账户,也强制删除
domain-editor-stale = 此域名在服务器上已更改。你的草稿已保留。重试前请重新加载服务器版本。
domain-editor-none = 无
domain-editor-private-summary = 允许私有地址
domain-editor-before = 之前
domain-editor-after = 之后
domain-editor-diagnostics = 连接和 DNS 检查
domain-editor-probe-help = 测试使用已保存的连接设置,不会发送登录凭据或邮件。每分钟最多允许六次检查。
domain-editor-save-before-probe = 测试已保存的设置前,请先应用或放弃你的草稿。
domain-editor-test-connection = 测试已保存的连接
domain-editor-test-dns = 检查 DNS
domain-editor-probe-ran = 上次连接检查:{ $time }
domain-editor-no-endpoints = 未配置特定于域名的端点。此检查不会测试服务器默认值。
domain-editor-reachable = 连接检查通过
domain-editor-unreachable = 连接检查失败
domain-editor-tls-unavailable = 无法获取对端 TLS 详情
domain-editor-cert-expiry = 证书将于 { $date } 到期(剩余 { $days } 天)。
domain-editor-capabilities = 公布的功能
domain-editor-dns-absent = 未找到匹配的 DNS 记录。
domain-editor-srv-order = 优先级 { $priority },权重 { $weight }
domain-editor-blocked-title = 因缺少连接设置而被阻止的账户
domain-editor-blocked-count = { $count } 个账户需要先配置域名才能登录。
domain-editor-blocked-domain-count = { $count } 个受影响的账户
domain-editor-import-host = 之前使用的服务器:{ $host }
domain-editor-upstream-choices = 之前配置的 JMAP 源
domain-editor-choose-upstream = 选择要审核的源
domain-editor-back-list = 返回域名
domain-editor-pages = 域名配置页面
domain-page-overview = 概览
domain-page-connections = 连接和发现
domain-page-policy = 登录策略
domain-page-aliases = 域名别名
domain-page-hosts = 登录主机名
domain-page-diagnostics = 诊断
domain-editor-overview-help = 打开配置页面可更改连接、身份验证、访问规则或域名映射。每个连接都有其专用的编辑器。
domain-list-edit = 编辑
domain-list-clone = 克隆
domain-clone-help = 将连接、发现设置和登录规则复制到一个新的已停用域名。域名别名、登录主机名和首选域名分配仍保留在原域名上。启用前请先审核新域名。
domain-list-quick-add = 快速添加
domain-list-guided-add = 引导式添加
domain-list-search = 查找域名
domain-list-no-match = 没有域名符合此搜索。
domain-list-status = 状态
domain-list-connections = 连接
domain-list-actions = 操作
domain-list-connections-enabled = 已启用的连接（{ $active } / { $total }）
domain-list-actions-for = { $name }的操作
domain-policy-how-title = 这些规则如何决定访问
domain-policy-how = 这些规则控制此域名的邮箱登录。邮件服务必须先接受凭据。已停用的域名会拒绝登录;否则,任何匹配的黑名单规则优先,即使白名单规则同时匹配也是如此。
domain-policy-pattern-title = 地址模式和示例
domain-policy-patterns = 每行输入一个电子邮件地址或模式。匹配时忽略大小写。用 * 表示任意字符序列:alice@example.com 匹配一个地址,*@example.com 匹配该域名,sales*@example.com 匹配以 sales 开头的地址。这些是简单的通配符模式,不是正则表达式;? 没有特殊含义。
domain-policy-empty-title = 空列表的含义
domain-policy-empty = 空白名单不增加地址限制。一旦包含规则,地址就必须至少匹配一条白名单规则。空黑名单不会额外阻止任何地址。这些列表绝不会绕过已停用的账户或其他登录保护。
domain-policy-alias-title = 别名和仅用户名
domain-policy-alias = 别名地址使用其父域名进行匹配:alice@alias.example 按 alice@parent.example 检查。仅用户名会使用已配置的登录主机映射或首选域名进行扩展。这些策略检查不会更改为邮件后端配置的认证名格式。
domain-policy-limits-title = 范围、保存和故障排查
domain-policy-limits = 这些是地址规则,不是 IP 或主机名白名单,也不会授予管理员访问权限。请审核并应用更改以保存。当详细拒绝信息被停用时,拒绝仍可能显示为凭据无效。请使用登录日志区分策略拒绝与提供商、网络或身份验证失败。国家/地区策略、来源 IP 限制、重试节奏和附加身份验证是独立的控制项。
domain-alias-new = 添加别名
domain-alias-edit = 编辑别名
domain-alias-clone = 克隆别名
domain-alias-name = 别名域名
domain-alias-editor-help = 别名继承父域名的配置。请输入完整的别名域名。编辑会以原子方式重命名别名;克隆会为同一父域名创建另一个别名。
domain-alias-forbidden = 你没有更改域名别名的权限。

domain-overview-accounts = 已连接账户

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = 打开附件设置

domain-attachments-scope = 测试 { $domain } 已保存的服务器和域附加规则。单个邮箱覆盖不在此预览范围内。

domain-login-test-address = 邮箱地址

domain-login-test-address-invalid = 输入此域中的完整邮箱地址或其配置的别名之一。

domain-login-test-checking = 测试登录...

domain-login-test-egress = 出站连接

domain-login-test-ews-grants = 检查 Bridge-ews 是否已获得批准、启用并被授予网络和帐户后端访问权限。

domain-login-test-ews-missing = EWS 桥未注册。管理员必须注册 Bridge-ews、批准它并授予网络和帐户后端访问权限，然后才能启用它。

domain-login-test-ews-policy = 审查 EWS 政策

domain-login-test-ews-register = 注册EWS桥

domain-login-test-ews-review = 检查 EWS 桥、邮箱功能权限和对 Exchange 的出站访问。如果您没有访问权限，请询问管理员。

domain-login-test-failed = { $protocol }服务器未完成身份验证检查。

domain-login-test-features = 功能权限

domain-login-test-help = 使用该域保存的上游检查密码。这测试加密的IMAP、POP3、JMAP或EWS身份验证。该检查不会创建 Mailwoman 帐户或会话，也不会保存密码。

domain-login-test-password = 上游密码

domain-login-test-policy = 当前策略拒绝{ $protocol }身份验证。

domain-login-test-rejected = { $protocol } 服务器拒绝了凭据。

domain-login-test-run = 测试登录

domain-login-test-success = { $protocol } 服务器在 { $ms } 毫秒内接受了凭据。

domain-login-test-timeout = { $protocol }服务器没有及时响应。

domain-login-test-title = 测试帐户登录

domain-login-test-tls = { $protocol } 无法建立可信的 TLS 连接。

domain-login-test-unavailable = 在测试其登录之前，保存并启用该域支持的邮件后端。

domain-login-test-unsupported = 此 { $protocol } 配置不支持受保护的密码检查。
