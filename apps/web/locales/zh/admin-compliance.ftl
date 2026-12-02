# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: zh · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = 合规
compliance-title = 合规
compliance-intro = 数据保护控制集中于此:数据请求、Cookie 同意、保留期限以及你保存的记录。每个标签页说明了可以配置的内容;配置是否符合某项法律,由运营方自行判断。
compliance-card-data-requests = 按请求导出和擦除用户的数据,并记录每次请求。
compliance-card-cookies = Cookie 清单、类别、同意横幅和同意日志。
compliance-card-retention = 各存储保留数据的时长、每日清理和日志轮转。
admin-crumb-data-requests = 数据请求
admin-crumb-cookies = Cookie
admin-crumb-retention = 保留
admin-crumb-breaches = 泄露登记册
admin-crumb-restrictions = 限制
admin-crumb-processing-records = 处理记录
admin-crumb-dpia = 影响评估
admin-crumb-erasure-coverage = 擦除覆盖范围
admin-crumb-encryption = 加密
admin-nav-restrictions = 限制
admin-nav-consents = 同意
admin-crumb-consents = 同意
compliance-card-restrictions = 处理被暂停的账户;可附理由实施和解除。
compliance-card-consents = 按目的统计的同意、撤回率、法律依据及同意台账导出。
compliance-tab-policy = 政策
compliance-tab-processing-records = 处理记录
compliance-tab-dpia = 影响评估
compliance-card-policy = 根据你的配置生成的隐私和 Cookie 政策,附版本历史。
compliance-card-processing-records = 处理活动、接收方和子处理者,可导出。
compliance-card-dpia = 数据保护影响评估登记册,含风险评分和复审日期。
compliance-status-policy-missing = 仍有 { $count } 个运营方字段为空
compliance-status-policy-pending = 有 { $count } 项更改尚未记入版本
compliance-status-policy-ok = 版本 { $version } 为当前版本
compliance-status-records = { $activities } 项活动,{ $processors } 个接收方
compliance-status-dpia-due = { $count } 项评估待复审
compliance-status-dpia-suggested = 建议进行 { $count } 项评估
compliance-status-dpia = { $count } 项评估
compliance-cancel = 取消
compliance-close = 关闭
compliance-policy-intro = 隐私政策和 Cookie 政策依据当前设置、Cookie 清单、保留期限和出站流量类别撰写。你可以按语言替换任何章节的文字。文字描述的是此服务器的配置方式;是否符合某项法律,由你自行判断。
compliance-policy-status = 状态
compliance-policy-none = 尚未记录任何版本。
compliance-policy-version = 版本 { $version },记录于 { $date }
compliance-policy-pending = 自当前版本以来更改了 { $count } 项设置:
compliance-policy-publish = 发布新版本
compliance-policy-open = 打开公开页面
compliance-policy-md = 下载 Markdown
compliance-policy-published = 版本 { $version } 已发布。
compliance-policy-unchanged = 自当前版本以来没有更改。
compliance-policy-required = 运营方字段
compliance-policy-required-note = 政策无法替你填写这些内容。在填写之前,公开页面会显示占位符。
compliance-policy-required-ok = 所有必填的运营方字段均已填写。
compliance-policy-options = 发布选项
compliance-policy-preview = 预览和覆盖
compliance-policy-preview-note = 预览遵循当前的实时配置。公开页面显示最后记录的版本。
compliance-policy-document = 文档
compliance-policy-doc-privacy = 隐私政策
compliance-policy-doc-cookies = Cookie 政策
compliance-policy-language = 语言
compliance-policy-overridden = 自定义文本
compliance-policy-needs = 需要:
compliance-policy-override = 替换文本
compliance-policy-override-label = 此语言的替换文本
compliance-policy-override-save = 保存文本
compliance-policy-override-remove = 使用生成的文本
compliance-policy-history = 版本历史
compliance-policy-history-row = 版本 { $version },{ $date }({ $kind })
compliance-policy-kind-auto = 自动记录
compliance-policy-kind-published = 已发布
compliance-policy-first = 首个版本。
compliance-records-intro = 活动根据配置生成(与其所描述的功能一同关闭);对于服务器无法察觉的处理,请自行添加。子处理者根据出站流量类别以及你添加的内容列出。
compliance-records-activities = 处理活动
compliance-records-processors = 接收方和子处理者
compliance-records-processors-note = 在使用对应功能时会接触第三方的类别。请添加你所使用的提供商名称。
compliance-records-name = 名称
compliance-records-source = 来源
compliance-records-generated = 自动生成
compliance-records-custom = 由你添加
compliance-records-off = 关闭
compliance-records-actions = 操作
compliance-records-enabled = 包含在导出和用户视图中
compliance-records-save = 保存
compliance-records-edit = 编辑
compliance-records-delete = 删除
compliance-records-add-activity = 添加活动
compliance-records-add-processor = 添加子处理者
compliance-records-export-csv = 导出 CSV
compliance-records-export-json = 导出 JSON
compliance-records-export-html = 导出 HTML
compliance-records-field-purpose = 目的
compliance-records-field-legalBasis = 法律依据
compliance-records-field-subjects = 人员类别
compliance-records-field-categories = 数据类别
compliance-records-field-recipients = 接收方
compliance-records-field-transfers = 传输
compliance-records-field-retention = 保留
compliance-records-field-security = 安全措施
compliance-records-field-location = 位置
compliance-records-field-safeguards = 保障措施
compliance-records-field-url = 链接
compliance-records-field-notes = 备注
compliance-dpia-intro = 为某项功能或处理活动记录影响评估:描述它,按可能性和严重程度为每项风险打分,注明降低风险的措施,并跟踪复审。此登记册记录的是你的评估;不会判定是否需要评估。
compliance-dpia-suggested = 建议的评估
compliance-dpia-suggested-note = 这些功能已开启,但登记册中没有对应的评估。
compliance-dpia-start = 从模板开始
compliance-dpia-feature-assistant = AI 助手
compliance-dpia-feature-openTracking = 打开跟踪
compliance-dpia-feature-analytics = 分析
compliance-dpia-register = 登记册
compliance-dpia-empty = 暂无评估。
compliance-dpia-title = 标题
compliance-dpia-status = 状态
compliance-dpia-version = 版本
compliance-dpia-review-date = 复审日期
compliance-dpia-due = 待复审
compliance-dpia-overdue = 已逾期
compliance-dpia-new = 新建评估
compliance-dpia-template = 模板
compliance-dpia-create = 创建
compliance-dpia-saved = 已保存。
compliance-dpia-status-draft = 草稿
compliance-dpia-status-review = 复审中
compliance-dpia-status-approved = 已批准
compliance-dpia-status-needs-prior-consultation = 需要事先咨询
compliance-dpia-template-generic = 通用
compliance-dpia-template-assistant = AI 助手
compliance-dpia-template-email-tracking = 邮件跟踪
compliance-dpia-template-large-scale-monitoring = 大规模监控
compliance-dpia-template-new-processor = 新处理者
compliance-dpia-field-description = 处理说明
compliance-dpia-field-purposes = 目的
compliance-dpia-field-necessity = 必要性
compliance-dpia-field-proportionality = 相称性
compliance-dpia-field-mitigations = 总体缓解措施
compliance-dpia-field-dpoOpinion = 数据保护官意见
compliance-dpia-field-consultation = 咨询(被咨询的人员、监管机构)
compliance-dpia-field-notes = 备注
compliance-dpia-risks = 风险
compliance-dpia-matrix = 风险矩阵,按可能性和严重程度排列的风险编号
compliance-dpia-risk = 风险
compliance-dpia-risk-description = 风险描述
compliance-dpia-likelihood = 可能性
compliance-dpia-severity = 严重程度
compliance-dpia-score = 分数
compliance-dpia-mitigations = 缓解措施
compliance-dpia-residual-likelihood = 剩余可能性
compliance-dpia-residual-severity = 剩余严重程度
compliance-dpia-residual = 剩余风险
compliance-dpia-add-risk = 添加风险
compliance-dpia-level-low = 低
compliance-dpia-level-medium = 中
compliance-dpia-level-high = 高
compliance-dpia-level-veryHigh = 很高
compliance-dpia-attachments = 附件(链接或文本)
compliance-dpia-link-label = 标签
compliance-dpia-link-url = 链接
compliance-dpia-link-text = 文本
compliance-dpia-add-link = 添加附件
compliance-dpia-history-row = 版本 { $version }:{ $by } 于 { $date } 设为{ $status }
compliance-dpia-export-html = 导出 HTML
compliance-dpia-export-json = 导出 JSON
compliance-card-breaches = 记录个人数据泄露,跟踪通知期限,并准备向主管机构发出的通知和发给受影响人员的消息。
admin-nav-breaches = 泄露登记册
compliance-card-encryption = 静态数据中哪些已加密、如何核查、数据库密钥,以及你可以运行的检查。

compliance-record-guide-step-0 = 描述记录

compliance-record-guide-step-1 = 文件 细节

compliance-record-guide-step-2 = 查看和保存

compliance-record-guide-activity-0 = 描述一个处理活动,以及您的组织为什么进行。

compliance-record-guide-activity-1 = 记录您处理的数据,它去哪里以及您保留它的时间。 使用您的组织的实际政策。

compliance-record-guide-activity-2 = 在将其添加到注册表之前,检查活动. 白色字段显示为字符串。

compliance-record-guide-processor-0 = 确定提供商及其为您的组织提供的服务。

compliance-record-guide-processor-1 = 记录保证,并链接到供应商的相关条款或隐私文件。

compliance-record-guide-processor-2 = 在将其添加到注册表之前,请检查供应商的详细信息. 白色字段显示为字符串。

compliance-record-guide-name-activity = 使用一个特定的标题,如报纸交付。

compliance-record-guide-name-processor = 请输入供应商的法定或注册姓名。

compliance-record-guide-field-purpose = 解释为什么需要处理或供应商所做的事情。

compliance-record-guide-field-legalBasis = 记录您的组织为此活动设立的法律基础。

compliance-record-guide-field-subjects = 列出受影响的人群,如员工或订阅者。

compliance-record-guide-field-categories = 列出涉及的个人数据类型,如电子邮件地址或帐户识别器。

compliance-record-guide-field-recipients = 识别收到的团队或外部组织。

compliance-record-guide-field-transfers = 描述任何国际转让和适用的保证。

compliance-record-guide-field-retention = 提供保留期或引发删除的事件。

compliance-record-guide-field-security = 描述措施,如访问控制,加密和审计登记。

compliance-record-guide-field-location = 列出提供商处理或存储数据的地点。

compliance-record-guide-field-safeguards = 记录您已验证的合同和技术保证。

compliance-record-guide-field-url = 提供有关提供商文件或条款的链接。

compliance-record-guide-field-notes = 添加背景到未来的评论,如所有者或评论日期。
