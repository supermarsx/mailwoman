# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = 邮箱账户
linked-accounts-primary = 登录账户
linked-accounts-unavailable = 不可用
linked-accounts-title = 已关联的邮箱
linked-accounts-description = 在保持主登录不变的情况下访问另一个邮箱。每个邮箱都有各自的偏好设置、身份、签名、文件夹和草稿。
linked-accounts-add = 关联邮箱
linked-accounts-address = 用户名或电子邮件地址
linked-accounts-password = 密码
linked-accounts-name = 显示名称（可选）
linked-accounts-verify-help = 验证邮箱凭据。如果此账户需要第二重验证，请在下一步完成。你的主登录保持不变。
linked-accounts-fields-required = 请输入用户名和密码。可选的显示名称请保持在 129 个字符以内。
linked-accounts-submit = 验证并关联
linked-accounts-cancel = 取消
linked-accounts-disabled = 你的账户策略已禁用关联邮箱。
linked-accounts-limit = 你已达到策略允许的已关联邮箱数量上限。
linked-accounts-reauth = 对此邮箱的访问已过期。请续期以继续使用。
linked-accounts-unlink = 取消关联邮箱
linked-accounts-unlink-confirm = 确认取消关联
linked-accounts-open = 打开邮箱
linked-accounts-unlink-help = 这会移除通过你主账户的访问，不会删除邮箱或其中的邮件。
linked-accounts-switch-failed = 无法打开该邮箱。不会悄悄替换为你之前的邮箱。
linked-accounts-changed = 你的登录已更改。请先重新打开已关联的邮箱再继续。
linked-accounts-factor-title = 验证此邮箱
linked-accounts-factor-help = 完成已关联邮箱的第二重验证。这不会更改你的主登录。
linked-accounts-error = 无法完成邮箱请求。请检查账户和网络连接后重试。
linked-accounts-failed-reason = 邮箱请求未完成。{ $reason }
linked-accounts-switch-failed-reason = 无法打开该邮箱。{ $reason }
linked-accounts-unlink-failed = 无法取消关联该邮箱。{ $reason }
linked-accounts-renew-gone = 此邮箱已不再关联。
linked-accounts-enrollment-required = 请单独登录该邮箱以设置所需的第二重验证，然后再尝试关联。
linked-accounts-password-change-required = 请通过该邮箱自己的登录更改密码，然后再尝试关联。
linked-accounts-challenge-expired = 验证已过期。请重新开始关联该邮箱。
linked-accounts-use = 使用已关联的邮箱
linked-accounts-use-help = 在管理员允许时，允许访问你已关联的邮箱。关闭此项不会删除关联或其邮箱。
linked-accounts-primary-preference = 请切换到你的主账户来更改此偏好设置。
linked-accounts-backend-unsupported = 已关联邮箱目前支持经过验证的原生 IMAP、POP3 和 EWS 账户。不支持代理和 SSO 账户。
linked-accounts-verification-required = 请完成登录验证，然后重试。
linked-accounts-retry = 重试
linked-accounts-first = 主邮箱
linked-accounts-first-help = 登录后首先打开
linked-accounts-set-first = 将 { $address } 设为主邮箱
linked-accounts-set-first-short = 设为主邮箱
linked-accounts-unread = { $count ->
   *[other] { $count } 封未读邮件
}
linked-accounts-first-fallback = 你的主邮箱已不可用，因此改为打开了你的登录账户。
linked-accounts-restore-fallback = 页面重新加载前打开的邮箱已不再关联或已被关闭，因此改为打开了你的登录账户。
linked-accounts-moved = { $name } 已移至第 { $position } 位（共 { $total } 个）。
linked-accounts-drag = 拖动以重新排序
linked-accounts-reorder-help = 拖动邮箱的手柄以更改顺序。所有设备上的顺序相同。
linked-accounts-move-handle = 重新排序 { $name }
linked-accounts-reorder-keys = 按 Alt 加上箭头或下箭头可移动此邮箱。
linked-accounts-rename = 重命名 { $address }
linked-accounts-rename-short = 重命名…
linked-accounts-nickname = 昵称（仅你可见）
linked-accounts-nickname-for = { $address } 的昵称
linked-accounts-nickname-invalid = 最多使用 { $max } 个字符，且不含控制字符或文字方向字符。
linked-accounts-nickname-failed = 无法保存昵称。请重试。
linked-accounts-primary-mailbox = 主邮箱
linked-accounts-primary-mailbox-for = { $address } 是你的主邮箱
linked-accounts-expired = 访问已过期
linked-accounts-renew = 续期访问
linked-accounts-renew-tooltip = 访问已过期，请续期
linked-accounts-renew-for = 对 { $address } 的访问已过期。续期访问
linked-accounts-renew-title = 续期对 { $name } 的访问
linked-accounts-renew-help = 再次登录此邮箱。关联保持不变：昵称、顺序和主邮箱选择都相同。
linked-accounts-renew-submit = 续期访问
linked-accounts-renew-done = 对 { $name } 的访问已续期。
linked-accounts-renew-mismatch = 该登录属于另一个邮箱。请以创建此关联时的邮箱登录。
linked-accounts-renew-password-rejected = 密码未被接受。请检查后重试。
linked-accounts-renew-password-only = 请输入 { $address } 的密码。关联保持不变：昵称、顺序和主邮箱选择都相同。
linked-accounts-renew-other-name = 使用其他名称登录
linked-accounts-renew-unreachable = 无法连接到该邮箱的服务器，因此未校验密码。请稍后重试。
linked-accounts-renew-limit = 续期此邮箱的尝试次数过多。请等待几分钟后重试。
linked-accounts-renew-credential-rejected = 该邮箱的服务器不再接受已保存的密码，可能已被更改。
linked-accounts-renew-factor = 此邮箱使用两步验证，因此其访问无法自动续期。到期时请在此处续期。
linked-accounts-renew-zero-access = 已开启零访问模式，因此服务器不会保存此邮箱的密码。到期时请在此处续期访问。
linked-accounts-renew-policy = 管理员不允许保存邮箱密码，因此到期时请在此处续期访问。
linked-accounts-renew-unsupported = 此类邮箱无法自动续期访问。到期时请在此处续期。
linked-accounts-store-help = 邮箱密码在此服务器上加密保存，因此访问会自动续期，并在重启后保持有效。它不会再次显示，也不会发送到你的浏览器。使用两步验证的邮箱在访问到期后需重新登录来续期。
linked-accounts-store-zero-access = 已开启零访问模式，因此此服务器不会保存邮箱密码。到期时请续期访问。
linked-accounts-store-policy = 管理员不允许保存邮箱密码。到期时请续期访问。
linked-accounts-open-for = 打开 { $address }
linked-accounts-unlink-for = 取消关联 { $address }
linked-accounts-unlink-title = 取消关联 { $address }？
linked-accounts-renew-revoked = 此邮箱的会话已被登出，因此在你于此处重新登录之前，其访问不会再自动续期。
linked-accounts-empty = 尚无已关联的邮箱。关联一个后，即可无需退出登录，从邮箱选择器中打开它。
linked-accounts-avatar-change = 更换头像
linked-accounts-avatar-change-for = 更换 { $name } 的头像
linked-accounts-avatar-title = 头像
linked-accounts-avatar-kind = 头像类型
linked-accounts-avatar-letter = 字母
linked-accounts-avatar-icon = 图标
linked-accounts-avatar-letter-label = 字母
linked-accounts-avatar-letter-help = 1 个字符，最多 { $max } 个。留空则显示首字母。
linked-accounts-avatar-letter-invalid = 最多使用 { $max } 个字符，不含空格或隐藏字符。
linked-accounts-avatar-icon-choose = 图标
linked-accounts-avatar-background = 背景
linked-accounts-avatar-background-lower = 背景
linked-accounts-avatar-letter-colour = 字母颜色
linked-accounts-avatar-icon-colour = 图标颜色
linked-accounts-avatar-default = 默认
linked-accounts-avatar-auto = 自动
linked-accounts-avatar-auto-note = 自动颜色：与背景的对比度为 { $ratio }:1，符合 WCAG AA。
linked-accounts-avatar-contrast-ok = 与背景的对比度为 { $ratio }:1，符合 WCAG AA。
linked-accounts-avatar-contrast-low = 对比度偏低：与背景的对比度为 { $ratio }:1。WCAG AA 要求 4.5:1。
linked-accounts-avatar-use-auto = 使用自动
linked-accounts-avatar-reset = 重置
linked-accounts-avatar-save = 保存
linked-accounts-avatar-failed = 无法保存头像。请重试。
linked-accounts-avatar-icon-briefcase = 公文包
linked-accounts-avatar-icon-office = 办公楼
linked-accounts-avatar-icon-laptop = 笔记本电脑
linked-accounts-avatar-icon-team = 团队
linked-accounts-avatar-icon-store = 商店
linked-accounts-avatar-icon-chart = 图表
linked-accounts-avatar-icon-house = 房子
linked-accounts-avatar-icon-heart-home = 带爱心的家
linked-accounts-avatar-icon-family = 家庭
linked-accounts-avatar-icon-person = 人物
linked-accounts-avatar-icon-smile = 笑脸
linked-accounts-avatar-icon-star = 星标
linked-accounts-avatar-icon-lock = 锁
linked-accounts-avatar-icon-shield = 盾牌
linked-accounts-avatar-icon-eye-off = 隐藏的眼睛
linked-accounts-avatar-icon-key = 钥匙
linked-accounts-avatar-icon-gear = 齿轮
linked-accounts-avatar-icon-crown = 皇冠
linked-accounts-avatar-icon-wrench = 扳手
linked-accounts-avatar-icon-bolt = 闪电
linked-accounts-avatar-icon-inbox = 收件箱
linked-accounts-avatar-icon-receipt = 收据
linked-accounts-avatar-icon-bell = 铃铛
linked-accounts-avatar-icon-cart = 购物车
linked-accounts-avatar-icon-plane = 飞机
linked-accounts-avatar-icon-school = 学校
linked-accounts-go-to = 转到帐户：{ $address }
linked-accounts-go-to-short = 转到帐户

linked-settings-inheritance-title = 继承主账户偏好设置
linked-settings-inheritance-help = 所选组在此邮箱没有单独覆盖时使用主账户的默认值。本地选择和管理员策略优先。不继承主题、签名、凭据或文件夹ID。
linked-settings-inherited = 继承自主账户
linked-settings-primary-title = 由登录账户管理
linked-settings-primary-help = 此部分管理登录账户。请切换到主账户进行配置。各邮箱的偏好设置保持独立。
linked-settings-primary-open = 打开主账户设置

linked-login-title = 直接登录
linked-login-inherit = 使用管理员默认值
linked-login-allow = 允许直接登录
linked-login-block = 仅允许关联访问
linked-login-enforced = 由管理员控制

linked-accounts-preload = 预加载关联邮箱
linked-accounts-preload-help = 在会话内缓存关联邮箱的文件夹和最近邮件，以加快切换。还需要启用邮件缓存。

provider-oauth-title = 服务商连接
provider-oauth-help = 使用自己的应用注册，将此邮箱连接到Microsoft Graph或Gmail API。管理员必须先启用桥接。请授权与此邮箱相同的邮件地址。
provider-oauth-provider = 服务商
provider-oauth-client-id = 应用客户端ID
provider-oauth-tenant = Microsoft租户（可选）
provider-oauth-connect = 安全连接
provider-oauth-device = 使用设备代码
provider-oauth-device-help = 打开服务商页面并输入此代码。本页会自动检查授权状态。
provider-oauth-connected = 服务商已连接。请重新加载以使用新连接。
provider-oauth-failed = 无法完成连接。请检查应用注册、桥接权限及邮箱身份，然后重试。
provider-oauth-migration = 此邮箱已有来自其他后端的邮件。更换服务商前需要进行迁移。邮件及原连接均已保留。

linked-accounts-connection-indicator = 显示邮箱连接图标
linked-accounts-connection-indicator-help = 在邮箱名称旁显示小型状态图标。连接状态始终可在关联邮箱设置中查看。管理员可以设置或锁定此偏好。
linked-accounts-connection-unknown = 尚未检查

linked-accounts-preferences-title = 邮箱偏好设置

linked-accounts-selector-visible = 展示 { $address } 帐户选择器

linked-accounts-show-selector = 查看帐户选择器

linked-accounts-hide-selector = 隐藏在帐户选择器

linked-accounts-hover-folder-counts = 显示文件夹在 mailbox hover 上计算

linked-accounts-hover-folder-counts-help = 休息在帐户图标中的邮箱,以查看未阅读和总计算的输入箱,垃圾邮件和通知文件夹。

linked-accounts-folder-inbox = 收件箱

linked-accounts-folder-spam = 垃圾邮件

linked-accounts-folder-count-line = { $folder } — { $unread } 未读 · { $total } 总体
linked-accounts-backend-unavailable = 邮件服务器未能完成登录。请联系管理员检查邮箱连接设置。
