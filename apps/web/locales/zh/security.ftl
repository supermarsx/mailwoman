# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: security. Source: ../en/security.ftl

# -- Security panel: sections + empty states --------------------------------
security-panel-region = 邮件安全详情
security-section-auth = 身份验证
security-section-received = 投递路径
security-section-signature = 签名
security-section-attachments = 附件
security-section-warnings = 警告
security-section-controls = 发件人控制
security-received-empty = 没有可用的 Received 链。
security-attachments-empty = 没有附件。
security-hop-unknown = 未知
security-unknown = 未知

# -- Authentication (DKIM/SPF/DMARC/ARC) results ----------------------------
security-auth-pass = 通过
security-auth-fail = 失败
security-auth-none = 不存在
security-auth-neutral = 中立
security-auth-temperror = 临时错误
security-auth-permerror = 永久错误

# Expert alignment detail field labels + values.
security-detail-domain = 域名
security-detail-selector = 选择器
security-detail-policy = 策略
security-detail-alignment = 对齐
security-detail-chain-length = 链长度
security-aligned = 已对齐
security-not-aligned = 未对齐

# -- Signature / certificate ------------------------------------------------
security-sig-verified = 签名已验证
security-sig-unverified-key = 已签名——签名者密钥未验证
security-sig-invalid = 签名无效
security-sig-none = 未签名
security-chain-trusted = 受信任的证书链
security-chain-untrusted = 不受信任的证书链
security-chain-expired = 证书链已过期
security-chain-unknown = 证书链未知
security-revocation-good = 未吊销
security-revocation-revoked = 密钥已吊销
security-revocation-unknown = 吊销状态未知
security-key-changed = 签名者密钥自上次见到后已更改
security-fact-signer-key = 签名者密钥
security-fact-algorithm = 算法
security-fact-key-created = 密钥创建时间
security-fact-key-expires = 密钥到期时间
security-fact-chain = 证书链
security-fact-revocation = 吊销状态
security-fact-key-change = 密钥变更

# -- Attachment risk --------------------------------------------------------
security-attach-none = 无已知风险
security-attach-macro = 包含宏
security-attach-executable = 可执行文件
security-attach-encrypted-archive = 加密压缩包
security-attach-double-extension = 双重文件扩展名
security-attach-mismatch = 类型不匹配（声明为 { $declared }，检测为 { $detected }）

# -- Anomalies --------------------------------------------------------------
security-anomaly-replyToMismatch = Reply-To 地址与发件人不同
security-anomaly-envelopeFromDivergence = 信封发件人与 From 地址不同
security-anomaly-messageIdDomainAnomaly = Message-ID 域名与发件人不匹配
security-anomaly-dateSkew = 发送日期似乎有偏差
security-anomaly-punycodeSender = 发件人使用 punycode（可能是仿冒域名）
security-anomalies-detected = { $count ->
   *[other] 检测到 { $count } 处标头异常。
}

# -- Sender controls --------------------------------------------------------
security-control-block = 阻止发件人
security-control-silence = 静音发件人
security-control-ignore-conversation = 忽略会话
security-control-report-phishing = 举报网络钓鱼
security-control-report-junk = 举报垃圾邮件
security-control-done-block = 已阻止发件人
security-control-done-silence = 已静音发件人
security-control-done-ignore-conversation = 已忽略会话
security-control-done-report-phishing = 已举报为网络钓鱼
security-control-done-report-junk = 已举报为垃圾邮件

# ===========================================================================
# Zero-access storage
# ===========================================================================
security-za-title = 零访问存储
security-za-on = 开
security-za-off = 关
security-za-protects = 零访问会让此账户的邮件不进入服务器的搜索索引，并让从中提取的文本不进入共享缓存。开启时还会删除已关联邮箱的已存密码。它不会改变邮件的存储方式：无论此模式是否开启，邮件正文和信封都用服务器的密钥封存，服务器可以打开它们。只有当服务器密钥与数据库分开保存时，数据库副本才受到保护；在默认的 SQLite 安装中，密钥文件就放在数据库旁边。

security-za-server-sees-title = 服务器仍能看到的内容
security-za-sees-1 = 邮件正文和信封——用服务器自己的密钥封存，服务器可以用它打开。
security-za-sees-2 = 传输中的邮件——服务器代表你连接到你的邮件提供商，并处理它获取或发送的每一封邮件。
security-za-sees-3 = 大小——每封邮件和每个附件的大小。
security-za-sees-4 = 时间戳——数据行写入和更新的时间。
security-za-sees-5 = 代理 IMAP/SMTP 所需的信封路由元数据——服务器仍会代表你连接到上游邮件服务商，因此收发邮件所需的连接元数据和路由信封会经过服务器。

security-za-active-server-caveat = 零访问并不能保护你的邮件免受服务器或其运营者的访问。封存已存邮件的密钥由服务器持有，因此其运营者、入侵服务器的攻击者，或任何持有数据库副本和服务器密钥的人都能读取这些邮件。服务器还位于与你的邮件提供商的实时连接上，可以观察或修改经过的邮件。选择零访问是为了让此账户不进入服务器的搜索索引；它不是服务器无法读取的加密。

security-za-no-search-claim = 开启零访问后，服务器会从其搜索索引中删除此账户的文档，并且在此模式保持开启期间不再写入新文档。服务器端没有可搜索加密，也不作此声明。

security-za-recovery-tradeoff = 开启零访问时，会在此设备上根据你的密码短语或通行密钥创建一个密钥；服务器只保存封装后的副本，从不接收密钥本身。已存邮件尚未用此密钥加密，因此这个密钥并不决定谁能读取你的邮件。请离线保存恢复短语：任何持有它的人都能重新创建该密钥。

security-za-setup-key = 设置密钥
security-za-key-source = 密钥来源
security-za-passphrase = 密码短语
security-za-passkey = 通行密钥（无密码）
security-za-passkey-unavailable = 此浏览器不支持通行密钥
security-za-passphrase-label = 零访问密码短语
security-za-enable = 启用零访问
security-za-recovery-title = 恢复短语
security-za-recovery-heading = 恢复短语——请立即离线保存
security-za-recovery-note = 这是唯一的副本。任何持有它的人都能重新创建你的零访问密钥。已存邮件尚未用该密钥加密。
security-za-disable-section = 停用零访问
security-za-disable-heading = 关闭零访问
security-za-disable-note = 服务器可以再次将此账户的邮件加入其搜索索引。存储方式不变：无论哪种情况，邮件都仍用服务器的密钥封存。
security-za-disable-btn = 停用零访问
security-za-err-passphrase-len = 请使用至少 8 个字符的密码短语
security-za-err-enable = 无法启用零访问
security-za-err-disable = 无法停用零访问

# ===========================================================================
# Device pairing (QR + SAS)
# ===========================================================================
security-pair-title = 设备配对
security-pair-heading = 配对设备
security-pair-intro = 将密钥转移到另一台设备，而无需通过服务器发送——服务器只转发一个不透明的密封信封。在信任此次配对之前，请比对两个屏幕上的六个词。
security-pair-role = 配对角色
security-pair-new-role = 这是新设备
security-pair-existing-role = 从此处配对另一台设备
security-pair-show-qr = 显示配对二维码
security-pair-scan = 在现有设备上扫描此码
security-pair-qr-label = 设备配对二维码
security-pair-qr-default = 配对二维码
security-pair-copy-code = 或复制此配对码
security-pair-paste-envelope = 粘贴来自另一台设备的密封信封
security-pair-envelope-placeholder = 信封…
security-pair-envelope-label = 密封信封
security-pair-complete = 完成配对
security-pair-code-from-new = 来自新设备的配对码
security-pair-code-placeholder = 配对码…
security-pair-code-label = 配对码
security-pair-seal = 为该设备密封我的密钥
security-pair-envelope-out = 密封信封——请将其粘贴到新设备上
security-pair-compare = 在两台设备上比对这些词
security-pair-sas-label = 短认证字符串
security-pair-match = 这些词一致
security-pair-abort = 不一致——中止
security-pair-confirmed = 配对已确认。此通道已通过认证。
security-pair-err-start = 无法开始配对
security-pair-err-complete = 无法完成配对
security-pair-err-unlock = 请先解锁零访问，再配对另一台设备
security-pair-err-seal = 无法密封根密钥

# -- Machine translation (2026-11): added to match en ---------------------
security-stepup-title = 确认是你本人
security-stepup-body = 请确认你的身份以继续此操作。确认在本次会话中有效五分钟。
security-stepup-password = 密码
security-stepup-code = 验证器代码
security-stepup-confirm = 确认并继续
security-stepup-passkey = 使用通行密钥
security-stepup-cancel = 取消
security-stepup-failed = 确认失败。请重试。
security-stepup-unavailable = 此会话没有可用的确认方式。
security-center-title = 安全中心
security-center-history = 登录记录
security-center-result = 结果
security-center-all = 所有结果
security-center-success = 成功
security-center-failure = 失败
security-center-blocked = 已拦截
security-center-refresh = 刷新
security-center-export = 导出记录
security-center-devices = 已记住的设备
security-center-remember-help = 如果管理员允许,可在验证身份后记住此设备。敏感更改仍需重新验证。
security-center-label = 设备名称
security-center-remember = 记住此设备
security-center-revoke = 撤销
security-center-activity = 账户活动
security-center-error = 无法加载或更改安全信息。管理员可能已禁用此操作。
security-center-first-seen = 首次出现:{ $when }
security-center-passkey-mode = 在引擎模式下,通行密钥可让你无需密码登录。在代理模式下,通行密钥会在你输入邮箱密码之后验证第二重因素。
security-stepup-recovery = 恢复代码(与密码一起使用,代替验证器代码)
security-center-signin = 登录与通行密钥
security-center-sessions = 会话与访问
security-center-encryption = 加密
signin-geo-title = 登录国家/地区策略
signin-geo-help = 可选择拒绝来自你以前未使用过的国家/地区、或不在允许列表中的任何国家/地区的新登录。默认关闭,且不会影响已登录的会话。允许的 IP 和国家/地区始终可通过此检查;仍需要密码和第二重因素。
signin-geo-accuracy = 国家/地区检测使用 IP 地理位置数据库,可能有误或已过时。VPN、移动运营商、代理和出行可能会拦截合法登录,或放行境外登录。请将可信的 IP 地址或国家/地区加入允许列表。
signin-geo-locked = 管理员已控制你账户的此设置。
signin-geo-mode = 策略
signin-geo-mode-off = 关闭
signin-geo-mode-block-unusual-countries = 拦截我未曾登录过的国家/地区
signin-geo-mode-block-foreign-countries = 拦截允许列表以外的国家/地区
signin-geo-countries = 允许的国家/地区(两位代码,以逗号分隔)
signin-geo-ips = 允许的 IP 地址或网络(每行一个)
signin-geo-current = 你当前的地址是 { $ip }(检测到的国家/地区:{ $country })。
signin-geo-no-context = 无法确定你当前的地址。
signin-geo-unknown-country = 未知
signin-geo-add-ip = 添加我当前的 IP
signin-geo-add-country = 添加我当前的国家/地区
signin-geo-save = 保存
signin-geo-saved = 已保存。
signin-geo-invalid = 请检查国家/地区代码和 IP 地址。
signin-geo-self-lockout = 这将拦截来自你当前地址或国家/地区的登录。请先将你当前的 IP 地址或国家/地区加入允许列表。
signin-geo-error = 无法保存登录国家/地区策略。
session-alerts-title = 会话安全通知
session-alerts-help = 关于已登录会话异常使用的警告。每条通知会显示服务器看到的情况以及所采取的措施。
session-alerts-none = 没有会话安全通知。
session-alerts-banner = { $count ->
   *[other] 你有 { $count } 条未读的会话安全通知。
}
session-alerts-banner-review = 查看
session-alerts-kind-countryChange = 有会话在其他国家/地区使用({ $from } 到 { $to })。
session-alerts-kind-impossibleTravel = 有会话在其他国家/地区出现({ $from } 到 { $to }),速度超出实际出行所能达到的范围。
session-alerts-kind-concurrentUse = 同一会话同时在不同国家/地区或网络中使用({ $from } 和 { $to })。
session-alerts-kind-fingerprintMismatch = 有会话在与登录时不一致的浏览器或设备上使用。
session-alerts-kind-rotationReuse = 会话更新后,旧的会话标识符再次被使用。
session-alerts-action-alerted = 措施:已向你发出提醒。
session-alerts-action-step-up = 操作：已要求该会话确认你的身份。
session-alerts-action-revoked = 措施:该会话已被退出登录。
session-alerts-countries = 国家/地区:{ $from } 到 { $to }
session-alerts-unknown-country = 未知
session-alerts-session = 会话 { $id }
session-alerts-caveat = 国家/地区检测可能不准确;VPN 和移动网络可能导致误报变化。
session-alerts-not-me = 不是我本人
session-alerts-dismiss = 忽略
session-alerts-dismiss-all = 全部忽略
session-alerts-revoked = 你的其他会话已退出登录。请立即在“登录与通行密钥”的密码部分更改密码。
session-alerts-error = 无法更新会话安全通知。
session-alerts-prefs = 提醒偏好
session-alerts-country = 会话在新的国家/地区使用时提醒我
session-alerts-country-help = 如果管理员不允许静音,即使关闭此项,服务器仍会继续提醒。
session-alerts-channels = 接收警告的位置
session-alerts-channel-app = 应用内
session-alerts-channel-email = 我的邮箱
session-alerts-channel-both = 应用内和我的邮箱
session-alerts-sensitivity = 灵敏度
session-alerts-sensitivity-low = 低:仅检查位置,不强制退出登录
session-alerts-sensitivity-normal = 正常
session-alerts-sensitivity-high = 高:更严格的出行检查,同时比对网络
session-alerts-reset = 使用管理员默认设置
session-alerts-pref-error = 无法保存偏好设置。
signin-geo-history-title = 已出现的国家/地区
signin-geo-history-help = 你成功登录过的国家/地区,保留 { $days } 天。“异常国家/地区”模式会使用此列表。只存储国家/地区代码、日期和次数,绝不存储地址。
signin-geo-history-empty = 尚无国家/地区记录。
signin-geo-history-entry = { $country }:首次 { $first },最近 { $last },共登录 { $count } 次
signin-geo-history-forget = 清除已出现的国家/地区
security-severity-info = 提示
security-severity-caution = 注意
security-severity-suspicious = 可疑
security-explain-toggle = 这是什么意思?
security-explain-label-checked = 检查了什么
security-explain-label-legit = 常见的无害原因
security-explain-label-risk = 可能意味着什么
security-explain-label-action = 建议的操作
security-explain-messageIdDomainAnomaly-severity = { security-severity-caution }
security-explain-messageIdDomainAnomaly-meaning = 已将 Message-ID 头中 @ 后面的域名与发件人(From)地址中的域名进行比较,两者不同。
security-explain-messageIdDomainAnomaly-legit = 邮件列表、营销和新闻通讯平台、转发服务、企业网关和网页邮箱服务商,通常会用自己的服务器名称生成 Message-ID。
security-explain-messageIdDomainAnomaly-risk = 可能是伪造的发件人,或由并非发件人自己邮件系统的软件构造的邮件。仅凭这一点,这只是一个较弱的信号。
security-explain-messageIdDomainAnomaly-action = 查看上方的 SPF、DKIM 和 DMARC 结果。如果发件人域名通过了验证,这很可能只是常规情况。如果未通过或缺失,请避免点击链接和打开附件,并通过其他方式向发件人确认。
security-explain-replyToMismatch-severity = { security-severity-caution }
security-explain-replyToMismatch-meaning = 已将回复地址(Reply-To)与发件人(From)地址进行比较。回复将发送到另一个地址。
security-explain-replyToMismatch-legit = 邮件列表、客服台、代人撰写邮件的助理以及联系表单,会有意设置不同的 Reply-To。
security-explain-replyToMismatch-risk = 回复被重定向到攻击者控制的地址,这是冒充和发票诈骗中的常见手法。
security-explain-replyToMismatch-action = 回复前请检查 Reply-To 地址。如果邮件要求付款、提供凭据或更改信息,请通过你已信任的渠道确认。
security-explain-envelopeFromDivergence-severity = { security-severity-info }
security-explain-envelopeFromDivergence-meaning = 已将信封发件人(Return-Path,即退信的发送目标)与发件人(From)地址进行比较,两者不同。
security-explain-envelopeFromDivergence-legit = 群发邮件服务、工单系统和邮件列表会使用自己的退信地址,同时在 From 中显示你联系人的地址。
security-explain-envelopeFromDivergence-risk = 如果 SPF 或 DMARC 也失败,则可能是发件人伪造。单独出现时很常见,通常无害。
security-explain-envelopeFromDivergence-action = 检查 DMARC 是否在对齐的情况下通过。如果通过,则无需任何操作。
security-explain-dateSkew-severity = { security-severity-info }
security-explain-dateSkew-meaning = 已将 Date 头与邮件的接收时间进行比较,两者相差很大。
security-explain-dateSkew-legit = 发件人电脑的时钟不准、邮件在队列中滞留或长时间重试,或是定时发送。
security-explain-dateSkew-risk = 可能是被重放或倒填日期的邮件。这种情况不常见,单独出现一般无害。
security-explain-dateSkew-action = 对邮件中有时效性的请求要谨慎对待,如有必要请先确认。
security-explain-punycodeSender-severity = { security-severity-suspicious }
security-explain-punycodeSender-meaning = 发件人域名包含 punycode(xn-- 标签),这是域名中书写非拉丁字符的方式。
security-explain-punycodeSender-legit = 阿拉伯语、中文、西里尔字母或带重音的葡萄牙语等语言的正规域名都以这种方式编码。
security-explain-punycodeSender-risk = 一种混用其他字母表字符、外观与知名品牌或个人相似的仿冒域名。
security-explain-punycodeSender-action = 逐个字符对比发件人域名与你预期的域名。在通过其他方式确认发件人之前,不要点击链接或打开附件;如果不是真实的,请举报。
security-explain-auth-fail-severity = { security-severity-suspicious }
security-explain-auth-fail-meaning = 接收服务器检查了此方法,结果与发件人域名所发布的信息不符。
security-explain-auth-fail-legit = 转发和邮件列表可能破坏 SPF 或 DKIM,配置不当的发送服务也可能导致其中任何一项失败。
security-explain-auth-fail-risk = 邮件可能并非来自其声称的发件人,或在传输途中被修改。
security-explain-auth-fail-action = 不要仅凭此证据信任发件人。避免点击链接和打开附件,并通过其他渠道核实。
security-explain-auth-permerror-severity = { security-severity-caution }
security-explain-auth-permerror-meaning = 由于该域名发布的记录无效或过于复杂,检查无法完成。
security-explain-auth-permerror-legit = 发件人的 DNS 记录有误。
security-explain-auth-permerror-risk = 邮件本身没有问题,但无法验证发件人的域名。
security-explain-auth-permerror-action = 将其视为缺少结果,并查看其他方法。
security-explain-auth-none-severity = { security-severity-info }
security-explain-auth-none-meaning = 在邮件头中未找到此方法的结果。
security-explain-auth-none-legit = 发件人的域名未发布此方法,或接收服务器不记录它。
security-explain-auth-none-risk = 该域名无法验证发件人,因此不能排除伪造。
security-explain-auth-none-action = 参考其他方法,并考虑你是否预期会收到这封邮件。
security-explain-auth-neutral-severity = { security-severity-info }
security-explain-auth-neutral-meaning = 该域名发布了此方法的记录,但没有对这封邮件作出声明。
security-explain-auth-neutral-legit = 该域名仍在设置其策略。
security-explain-auth-neutral-risk = 影响很小。无法确认或拒绝该发件人。
security-explain-auth-neutral-action = 参考其他方法,并考虑你是否预期会收到这封邮件。
security-explain-auth-temperror-severity = { security-severity-info }
security-explain-auth-temperror-meaning = 由于临时问题(通常是 DNS 查询失败),检查未能完成。
security-explain-auth-temperror-legit = 发件方或收件方的 DNS 出现短暂故障。
security-explain-auth-temperror-risk = 邮件本身没有问题。
security-explain-auth-temperror-action = 通常无需操作。如果邮件很重要,请稍后再检查。
breach-notice-heading = 个人数据泄露通知
breach-notice-reference = 参考编号 { $reference }
breach-notice-ack = 确认已阅

session-evidence-ip = IP 地址
session-evidence-location = 位置
session-evidence-device = 设备类型
session-evidence-recognized = 设备识别
session-evidence-browser = 浏览器
session-evidence-engine = 浏览器引擎
session-evidence-os = 操作系统
session-evidence-client = 客户端类型
session-evidence-version = 客户端版本
session-evidence-authentication = 身份验证
session-evidence-fingerprint = 设备指纹
session-evidence-agent = 用户代理
session-evidence-unavailable = 不可用
session-evidence-known = 已识别设备
session-evidence-new = 未识别设备
session-evidence-technical = 技术详情
session-evidence-legacy = 此较早通知未记录设备详情。
session-evidence-help = 设备和浏览器详情由客户端报告。识别仅供参考，不代表设备安全。指纹是帐户专用参考标识，并非硬件标识符。
session-evidence-device-desktop = 计算机
session-evidence-device-phone = 手机
session-evidence-device-tablet = 平板电脑
session-evidence-device-unknown = 未知设备
session-evidence-client-browser = 网页浏览器
session-alerts-kind-countryUnavailable = 无法确定会话请求的国家或地区。
session-alerts-kind-unknown = 请查看异常会话活动。

notification-center-help = 查看重要帐户活动和更新。忽略和归档仅整理列表，不会解决安全问题。
notification-center-active = 活动
notification-center-archived = 已归档
notification-center-dismissed = 已忽略
notification-center-type = 类型
notification-center-type-all = 所有类型
notification-center-type-security = 安全
notification-center-type-session = 会话警告
notification-center-type-login = 登录
notification-center-type-update = 应用更新
notification-center-login = 登录成功
notification-center-security = 帐户安全活动
notification-center-newDevice = 从未识别设备登录
notification-center-newCountry = 从新国家或地区登录
notification-center-twoFactorChanged = 双重身份验证已更改
notification-center-delegateAdded = 邮箱共享权限已更改
notification-center-linkedMailboxChanged = 关联邮箱已更改
notification-center-forwardingAdded = 邮件规则或转发设置已更改
notification-center-apiKeyCreated = 已创建 API 密钥
notification-center-error = 无法加载或更新通知。请刷新。
notification-center-empty = 此视图中没有通知。
notification-center-open = 打开相关操作
notification-center-dismiss = 忽略
notification-center-archive = 归档
notification-center-restore = 恢复
