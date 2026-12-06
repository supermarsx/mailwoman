# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = 附件
compose-attachments-summary-label = 附件摘要
compose-attachments-summary =
    { $count ->
        *[other] { $count } 个文件
    } · { $size }（上限 { $limit }）
compose-attachments-summary-at-least =
    { $count ->
        *[other] { $count } 个文件
    } · 至少 { $size }（上限 { $limit }）
compose-attachments-summary-inline = 正文中的图片：{ $count }（{ $size }）
compose-attachments-limit-near = 接近每封邮件 { $limit } 的上限。
compose-attachments-limit-over = 超过每封邮件 { $limit } 的上限；发送将被拒绝。
compose-attachments-row-over = 单个文件就超过了每封邮件 { $limit } 的上限。
compose-attachments-size-unknown = 大小未知
compose-attachments-selected = 已选择：{ $count } · { $size }
compose-attachments-clear-selection = 清除选择
compose-attachments-view-chips = 紧凑视图
compose-attachments-view-list = 列表视图

# Row controls.
compose-attachments-select-row = 选择 { $name }
compose-attachments-remove-row = 移除 { $name }
compose-attachments-row-menu = { $name } 的操作
compose-attachments-list-menu = 附件列表操作
compose-attachments-menu-label = 附件操作

# Menu items.
compose-attachments-menu-open = 打开
compose-attachments-menu-download = 下载
compose-attachments-menu-archive = 全部打包下载
compose-attachments-menu-archive-cancel = 取消下载
compose-attachments-menu-download-selected = 将所选打包下载
compose-attachments-menu-rename = 重命名…
compose-attachments-menu-replace = 替换文件…
compose-attachments-menu-copy-name = 复制名称
compose-attachments-menu-copy-names = 复制名称
compose-attachments-menu-move = 移动
compose-attachments-menu-move-selection = 移动所选
compose-attachments-menu-move-earlier = 前移一位
compose-attachments-menu-move-later = 后移一位
compose-attachments-menu-move-first = 移到最前
compose-attachments-menu-move-last = 移到最后
compose-attachments-menu-sort = 全部排序
compose-attachments-menu-sort-selection = 排序所选
compose-attachments-menu-sort-name-asc = 名称，A 到 Z
compose-attachments-menu-sort-name-desc = 名称，Z 到 A
compose-attachments-menu-sort-size-asc = 大小，从小到大
compose-attachments-menu-sort-size-desc = 大小，从大到小
compose-attachments-menu-sort-type-asc = 类型，A 到 Z
compose-attachments-menu-sort-type-desc = 类型，Z 到 A
compose-attachments-menu-sort-added = 按添加顺序
compose-attachments-menu-sort-added-unavailable = 并非每个文件都记录了添加时间。
compose-attachments-menu-sort-reverse = 反转顺序
compose-attachments-menu-view = 视图
compose-attachments-menu-attach = 添加附件…
compose-attachments-menu-select = 选择
compose-attachments-menu-select-all = 全选
compose-attachments-menu-remove = 移除
compose-attachments-menu-remove-all = 全部移除
compose-attachments-menu-remove-selected = 移除所选
compose-attachments-menu-properties = 属性…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = 已在最前。
compose-attachments-reason-at-end = 已在最后。
compose-attachments-reason-single = 只有一个文件。
compose-attachments-reason-all-selected = 已选择所有文件。
compose-attachments-reason-unavailable = 此文件目前不可用。
compose-attachments-reason-download-off = 策略已关闭下载。
compose-attachments-reason-nothing-to-archive = 没有可下载的文件。

# Rename.
compose-attachments-rename-label = { $name } 的新名称
compose-attachments-rename-refused-empty = 请输入名称。
compose-attachments-rename-refused-control = 名称包含控制字符。
compose-attachments-rename-refused-separator = 名称不能包含 / 或 \。
compose-attachments-rename-refused-reserved = 名称不能包含 : * ? " < > |
compose-attachments-rename-refused-bidi = 名称包含可隐藏真实扩展名的文字方向字符。
compose-attachments-rename-refused-long = 名称超过 { $max } 字节。
compose-attachments-rename-refused-blocked = 附件策略不允许使用此名称。
compose-attachments-rename-extension-warning = 更改扩展名不会转换文件。类型仍为 { $type }。
compose-attachments-rename-extension-keep = 保留 { $extension }
compose-attachments-rename-extension-change = 改为 { $extension }
compose-attachments-rename-extension-remove = 去掉扩展名

# Announcements (live region) and toasts.
compose-attachments-renamed = 已将 { $old } 重命名为 { $new }。
compose-attachments-renamed-duplicate = 列表中另一个文件也使用此名称。
compose-attachments-renamed-flagged = 附件策略标记了此名称。
compose-attachments-stale = 列表已更改；未执行任何操作。
compose-attachments-moved = { $name } 已移到第 { $position } 位，共 { $total } 位。
compose-attachments-moved-block = 所选已移到第 { $from } 至 { $to } 位，共 { $total } 位。
compose-attachments-sorted = 已排序：{ $order }。
compose-attachments-sorted-selection = 所选已排序：{ $order }。
compose-attachments-reversed = 顺序已反转。
compose-attachments-removed = 已移除 { $name }。
compose-attachments-removed-count = 已移除的文件：{ $count }。
compose-attachments-selected-count = 已选择：{ $count }。
compose-attachments-selection-cleared = 已清除选择。
compose-attachments-undo = 撤销
compose-attachments-undone = 已撤销。
compose-attachments-undo-stale = 列表已更改；未撤销任何操作。
compose-attachments-copied = 已复制。
compose-attachments-copy-failed = 无法复制到剪贴板。
compose-attachments-replaced = 已用 { $new } 替换 { $old }。
compose-attachments-replace-failed = 无法上传 { $name }；原文件已保留。
compose-attachments-replace-refused-empty = { $name } 是空文件。
compose-attachments-replace-refused-size = { $name } 超过 { $limit }。
compose-attachments-replace-refused-blocked = 附件策略不允许 { $name }。

# Archive download.
compose-attachments-archive-busy = 正在准备下载…
compose-attachments-archive-done = 已保存到 { $name } 的文件：{ $count }。
compose-attachments-archive-single = 已保存 { $name }。
compose-attachments-archive-left-out = 因附件策略而未包含：{ $count }。
compose-attachments-archive-refused-files = 超过 { $max } 个文件；未下载任何内容。
compose-attachments-archive-refused-bytes = 总计超过 { $size }；未下载任何内容。
compose-attachments-archive-refused-none = 没有可下载的文件；未保存任何内容。
compose-attachments-archive-failed-file = 无法读取 { $name }；未保存任何内容。
compose-attachments-archive-failed = 下载失败；未保存任何内容。
compose-attachments-archive-cancelled = 下载已取消。

# Properties dialog.
compose-attachments-props-title = 附件属性
compose-attachments-props-title-selection = 所选项的属性（{ $count }）
compose-attachments-props-name = 名称
compose-attachments-props-size = 大小
compose-attachments-props-size-value = { $size }（{ $bytes } 字节）
compose-attachments-props-size-at-least = 至少 { $size }
compose-attachments-props-encoded = 在邮件中的大小
compose-attachments-props-encoded-value = 约 { $size }（估计值）
compose-attachments-props-type = 声明的类型
compose-attachments-props-types = 类型
compose-attachments-props-kind = 类别
compose-attachments-props-kind-attachment = 附件
compose-attachments-props-position = 位置
compose-attachments-props-position-value = 第 { $position } 个，共 { $total } 个
compose-attachments-props-storage = 存储位置
compose-attachments-props-storage-local = 在联网前暂存于此设备
compose-attachments-props-storage-server = 存储在服务器上
compose-attachments-props-policy = 附件策略
compose-attachments-props-policy-allowed = 允许
compose-attachments-props-policy-flagged = 已标记
compose-attachments-props-policy-blocked = 已阻止
compose-attachments-props-policy-unknown = 不可用
compose-attachments-props-source = 来源
compose-attachments-props-source-upload = 从此设备上传
compose-attachments-props-source-drop = 拖放添加
compose-attachments-props-source-paste = 粘贴添加
compose-attachments-props-source-forward = 转发自 { $subject }
compose-attachments-props-source-forward-plain = 转发自一封邮件
compose-attachments-props-source-message = 来自邮件 { $subject }
compose-attachments-props-source-message-plain = 来自一封邮件
compose-attachments-props-source-missing = 一封已不可用的邮件
compose-attachments-props-source-cloud = 来自 Nextcloud
compose-attachments-props-source-replace = 已替换的文件
compose-attachments-props-source-import = 导入的草稿
compose-attachments-props-source-none = 未记录
compose-attachments-props-source-open = 打开该邮件
compose-attachments-props-added = 添加时间
compose-attachments-props-detected = 检测到的类型
compose-attachments-props-detected-none = 无法识别
compose-attachments-props-detected-zip = ZIP 压缩包或 Office 文档
compose-attachments-props-detected-exe = Windows 程序或库
compose-attachments-props-mismatch = 内容与扩展名 { $extension } 不符。
compose-attachments-props-dimensions = 尺寸
compose-attachments-props-dimensions-value = { $width } × { $height } 像素
compose-attachments-props-show-details = 显示详情
compose-attachments-props-details-loading = 正在读取文件…
compose-attachments-props-details-failed = 无法读取文件。
compose-attachments-props-count = 文件数量
compose-attachments-props-files = 文件
compose-attachments-props-close = 关闭
