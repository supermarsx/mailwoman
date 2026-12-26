# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = مفاتيح API
apikeys-heading = مفاتيح API
apikeys-intro = أنشئ مفاتيح محدودة النطاق للبرامج النصية والتكاملات. يُخزَّن كل مفتاح مُجزّأً (hashed)، ويُعرض مرة واحدة، ويمكن إلغاؤه بشكل منفرد. امنح أقل نطاق يكفي للعمل.

apikeys-label = التسمية
apikeys-label-aria = تسمية المفتاح
apikeys-label-placeholder = مثلًا: برنامج النسخ الاحتياطي

apikeys-create = إنشاء مفتاح
apikeys-saved = لقد حفظته

apikeys-reveal-warning = انسخ هذا السر الآن — يُعرض مرة واحدة ولا يمكن استرجاعه مرة أخرى.
apikeys-copy = نسخ
apikeys-copy-aria = نسخ السر إلى الحافظة
apikeys-copied = نُسخ إلى الحافظة

apikeys-error-need-label = أعطِ المفتاح تسمية لتتعرّف عليه لاحقًا
apikeys-error-create = تعذّر إنشاء المفتاح
apikeys-error-revoke = تعذّر إلغاء المفتاح

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = المفاتيح الحالية
apikeys-existing = المفاتيح الحالية
apikeys-none = لا توجد مفاتيح بعد.
apikeys-created = أُنشئ في { $date }
apikeys-last-used = آخر استخدام { $date }
apikeys-never-used = لم يُستخدم قط
apikeys-revoked-at = أُلغي في { $date }
apikeys-revoke = إلغاء
apikeys-status-active = نشط
apikeys-status-revoked = ملغى

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = النطاق
apikeys-capabilities = الصلاحيات
apikeys-cap-read = قراءة
apikeys-cap-send = إرسال
apikeys-cap-delete = حذف
apikeys-surface = المجال
apikeys-surface-mail-label = البريد
apikeys-surface-pim-label = PIM (التقويم / المهام / الملاحظات / جهات الاتصال)
apikeys-accounts = الحسابات
apikeys-all-accounts = جميع الحسابات
apikeys-folders = المجلدات
apikeys-all-folders = جميع المجلدات
apikeys-folder-ids = معرّفات المجلدات (مفصولة بفواصل)
apikeys-folder-subset-aria = مجموعة فرعية من المجلدات
apikeys-constraints = القيود
apikeys-expiry = مدة الصلاحية (بالأيام)
apikeys-expiry-recommended = اختر مدة صلاحية قصيرة للحد من فترة استخدام المفتاح إذا سُرق.
apikeys-expiry-policy = يفرض المسؤول انتهاء الصلاحية. الحد الأقصى لعدد الأيام هو { $days }.
apikeys-expiry-never = بلا انتهاء للصلاحية (غير موصى به)
apikeys-expiry-invalid = أدخل عددًا صحيحًا موجبًا من الأيام.
apikeys-expiry-too-long = أدخل عددًا صحيحًا من الأيام بين 1 و{ $days }.
apikeys-rate-limit = حد المعدل (طلبات/دقيقة، فارغ = بلا حد)
apikeys-rate-limit-aria = حد المعدل
apikeys-ip-allowlist = قائمة عناوين IP المسموح بها (CIDR/IP، مفصولة بفواصل؛ فارغ = أي عنوان)
apikeys-ip-allowlist-aria = قائمة عناوين IP المسموح بها
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = قراءة
apikeys-verb-send = إرسال
apikeys-verb-delete = حذف
apikeys-summary-mail = البريد
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = بلا أفعال
apikeys-summary-nothing = لا شيء
apikeys-summary-none = لا يوجد
apikeys-summary-verbs-on = { $verbs } على { $surfaces }
apikeys-summary-all-accounts = جميع الحسابات
apikeys-summary-accounts = الحسابات: { $ids }
apikeys-summary-all-folders = جميع المجلدات
apikeys-summary-folders = المجلدات: { $ids }
apikeys-summary-expires = ينتهي في { $date }
apikeys-summary-rate = { $n } طلب/دقيقة
apikeys-summary-ips = عناوين IP: { $ips }
apikeys-summary-mcp-tools = أدوات MCP: { $tools }
apikeys-summary-unattended = إرسال بلا إشراف

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = مفاتيح MCP
apikeys-mcp-heading = مفاتيح MCP
apikeys-mcp-intro = امنح وكيل ذكاء اصطناعي (عبر Model Context Protocol) الأدوات التي تختارها بالضبط. تُوسَم نصوص الرسائل المُعادة إلى الوكيل بأنها مدخلات غير موثوقة. تُمنح كل أداة بشكل منفرد.
apikeys-mcp-label-aria = تسمية مفتاح MCP
apikeys-mcp-label-placeholder = مثلًا: وكيل المساعد
apikeys-mcp-create = إنشاء مفتاح MCP
apikeys-mcp-reveal-warning = انسخ هذا السر الآن — يُعرض مرة واحدة.
apikeys-mcp-error-need-label = أعطِ مفتاح MCP تسمية
apikeys-mcp-error-need-tool = امنح أداة واحدة على الأقل
apikeys-mcp-error-create = تعذّر إنشاء مفتاح MCP

apikeys-tools = الأدوات
apikeys-tools-group = أدوات MCP
apikeys-outbox-suffix = (عبر صندوق الصادر)

apikeys-unattended-aria = إرسال بلا إشراف
apikeys-unattended-allow = السماح بالإرسال بلا إشراف (تجاوز صندوق الصادر — يتطلب توقيعًا مقابلًا من المسؤول)
apikeys-unattended-pending = يبقى الإرسال بلا إشراف غير نشط حتى يوقّع أحد المسؤولين على هذا المفتاح توقيعًا مقابلًا.
apikeys-unattended-disclosure = افتراضيًا، يصل الإرسال الممنوح إلى صندوق الصادر وينتظر تأكيدك في التطبيق — لا يمكن للأتمتة الإرسال من تلقاء نفسها. الإرسال بلا إشراف يُزيل خطوة التأكيد البشري هذه، فيتمكن هذا المفتاح من إرسال البريد دون تأكيد. ويتطلب أيضًا توقيعًا مقابلًا من أحد المسؤولين على المفتاح. لا تمنحه إلا لأتمتة تثق بها تمامًا؛ فمفتاح إرسال بلا إشراف مُخترَق يمكنه إرسال البريد باسمك دون أي مطالبة.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = البحث في البريد
apikeys-tool-mail-search-desc = البحث في الرسائل. تُوسَم النتائج بأنها مدخلات غير موثوقة.
apikeys-tool-mail-read-label = قراءة البريد
apikeys-tool-mail-read-desc = قراءة نص رسالة. تُوسَم النصوص بأنها مدخلات غير موثوقة.
apikeys-tool-folders-list-label = عرض المجلدات
apikeys-tool-folders-list-desc = عرض مجلدات صندوق البريد.
apikeys-tool-drafts-create-label = إنشاء مسودات
apikeys-tool-drafts-create-desc = إنشاء مسودة رسالة (لا تُرسل تلقائيًا أبدًا).
apikeys-tool-mail-send-label = إرسال البريد
apikeys-tool-mail-send-desc = وضع رسالة في صندوق الصادر لتأكيدها داخل التطبيق.
apikeys-tool-calendar-read-label = قراءة التقويم
apikeys-tool-calendar-read-desc = قراءة أحداث التقويم.
apikeys-tool-calendar-propose-label = اقتراح أحداث
apikeys-tool-calendar-propose-desc = اقتراح أحداث التقويم (دون اعتمادها).
apikeys-tool-tasks-read-label = قراءة المهام
apikeys-tool-tasks-read-desc = قراءة المهام.
apikeys-tool-tasks-write-label = كتابة المهام
apikeys-tool-tasks-write-desc = إنشاء المهام أو تحديثها.
apikeys-tool-contacts-read-label = قراءة جهات الاتصال
apikeys-tool-contacts-read-desc = قراءة جهات الاتصال.
apikeys-surface-scripts-label = إدارة نصوص Sieve البرمجية

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API ومفاتيح MCP

apikeys-access-intro = إدارة بيانات الاعتماد للبرامج النصية وعمليات التكامل وعملاء MCP.

apikeys-api-tools = API أذونات الأداة

apikeys-api-tools-help = اكتشف الأدوات الممنوحة باستخدام GET /api/v1/tools واتصل بها باستخدام POST /api/v1/tools/ متبوعًا باسم الأداة. تتطلب منح الأداة الوصول إلى كافة المجلدات.

apikeys-clear-filters = مسح المرشحات

apikeys-column-expires = تنتهي

apikeys-column-identity = مفتاح

apikeys-column-last-used = آخر استخدام

apikeys-column-permissions = الأذونات

apikeys-column-status = الحالة

apikeys-date-unknown = غير معروف

apikeys-empty-help = قم بإنشاء مفتاح API للبرنامج النصي أو التكامل، أو مفتاح MCP للعميل الذي يستخدم الأدوات.

apikeys-filter-all = جميع المفاتيح

apikeys-filter-all-statuses = جميع الحالات

apikeys-filter-api = API مفاتيح

apikeys-filter-mcp = مفاتيح MCP

apikeys-filter-status = حالة المفتاح

apikeys-filter-type = نوع المفتاح

apikeys-list-error = لا يمكن تحميل المفاتيح الخاصة بك.

apikeys-no-expiry = لا انتهاء الصلاحية

apikeys-no-matches = لا توجد مفاتيح تتطابق مع المرشحات الخاصة بك.

apikeys-release-disclosure = يتطلب إصدار علبة الصادر إرسالًا غير مراقب وموافقة المسؤول. يمكنه إرسال البريد الذي ينتظر المراجعة.

apikeys-results = عرض { $shown } من { $total } مفاتيح · { $active } نشط

apikeys-revoke-detail = سيتوقف هذا المفتاح عن العمل فورًا. سيحتاج أي عميل يستخدمه إلى مفتاح بديل.

apikeys-revoke-key = إبطال: { $name }

apikeys-revoke-success = تم إبطال المفتاح.

apikeys-revoke-title = إلغاء { $name }؟

apikeys-search = مفاتيح البحث

apikeys-status-expired = انتهت صلاحيتها

apikeys-status-inactive = غير نشط

apikeys-tool-attachments-download-desc = اقرأ مرفقًا يصل حجمه إلى 512 كيلو بايت بموجب سياسة مرفقات صندوق البريد.

apikeys-tool-attachments-download-label = قم بتنزيل المرفق

apikeys-tool-attachments-forward-desc = قم بإعادة توجيه مرفق واحد معتمد من قبل السياسة للمراجعة في Outbox.

apikeys-tool-attachments-forward-label = قم بوضع المرفق في قائمة الانتظار للأمام

apikeys-tool-attachments-list-desc = قائمة بأسماء المرفقات وأنواع وأحجام MIME للرسالة.

apikeys-tool-attachments-list-label = قائمة المرفقات

apikeys-tool-calendar-list-desc = قم بإدراج تقاويم الحساب.

apikeys-tool-calendar-list-label = قائمة التقويمات

apikeys-tool-contacts-books-desc = قم بإدراج دفاتر عناوين الحساب.

apikeys-tool-contacts-books-label = قائمة دفاتر العناوين

apikeys-tool-contacts-delete-desc = حذف جهة اتصال واحدة عن طريق المعرف.

apikeys-tool-contacts-delete-label = حذف جهة الاتصال

apikeys-tool-contacts-export-desc = تصدير جهات الاتصال المسماة بصيغة vCard أو CSV.

apikeys-tool-contacts-export-label = تصدير جهات الاتصال المحددة

apikeys-tool-contacts-write-desc = إنشاء أو تحديث جهة اتصال واحدة. قم بتوفير معرف جهة اتصال للتحديث.

apikeys-tool-contacts-write-label = حفظ جهة الاتصال

apikeys-tool-count = { $count ->
        [zero] { $count } أدوات
        [one] { $count } أداة
        [two] { $count } أدوات
        [few] { $count } أدوات
        [many] { $count } أداة
       *[other] { $count } أداة
    }

apikeys-tool-drafts-discard-desc = نقل مسودة غير مرسلة إلى سلة المهملات.

apikeys-tool-drafts-discard-label = تجاهل المسودة

apikeys-tool-drafts-list-desc = قم بإدراج الرسائل في مجلد المسودات.

apikeys-tool-drafts-list-label = قائمة المسودات

apikeys-tool-drafts-queue-desc = أرسل مسودة إلى Outbox للمراجعة.

apikeys-tool-drafts-queue-label = قائمة الانتظار المسودة الموجودة

apikeys-tool-events-delete-desc = حذف حدث تقويم أو سلسلة متكررة.

apikeys-tool-events-delete-label = حذف الحدث

apikeys-tool-events-write-desc = حفظ حدث تقويم دون إرسال دعوات.

apikeys-tool-events-write-label = إنشاء أو تحرير الحدث

apikeys-tool-folders-create-desc = إنشاء مجلد مستخدم. قم بتوفير معرف الوالدين لتداخله.

apikeys-tool-folders-create-label = إنشاء مجلد

apikeys-tool-folders-delete-desc = احذف مجلد مستخدم وقم بإزالة رسائله بشكل اختياري.

apikeys-tool-folders-delete-label = حذف مجلد المستخدم

apikeys-tool-folders-rename-desc = إعادة تسمية مجلد مستخدم واحد.

apikeys-tool-folders-rename-label = إعادة تسمية المجلد

apikeys-tool-group-attachments = المرفقات

apikeys-tool-group-calendar = التقويم

apikeys-tool-group-contacts = اتصالات

apikeys-tool-group-drafts = المسودات

apikeys-tool-group-events = الأحداث

apikeys-tool-group-folders = مجلدات المستخدم

apikeys-tool-group-keys = مفاتيح

apikeys-tool-group-messages = الرسائل

apikeys-tool-group-notes = ملاحظات

apikeys-tool-group-notifications = الإخطارات

apikeys-tool-group-outbox = صندوق الصادر

apikeys-tool-group-sent = تم الإرسال

apikeys-tool-group-settings = إعدادات صندوق البريد

apikeys-tool-group-spam = البريد العشوائي

apikeys-tool-group-tasks = المهام

apikeys-tool-group-templates = قوالب

apikeys-tool-group-trash = سلة المهملات

apikeys-tool-keys-list-desc = قم بإدراج تسميات الحساب API وMCP والبادئات العامة وبيانات تعريف الحالة.

apikeys-tool-keys-list-label = قائمة البيانات الوصفية الرئيسية

apikeys-tool-keys-public-list-desc = قم بإدراج بصمات الأصابع والبيانات التعريفية للهوية الخاصة بمفاتيح التشفير الخاصة بالحساب.

apikeys-tool-keys-public-list-label = قائمة هويات المفتاح العام

apikeys-tool-mail-archive-desc = نقل رسالة واحدة إلى الأرشيف.

apikeys-tool-mail-archive-label = أرشفة الرسالة

apikeys-tool-mail-delete-desc = حذف رسالة حسب المعرف وإزالتها من كافة المجلدات.

apikeys-tool-mail-delete-label = حذف البريد الإلكتروني نهائيًا

apikeys-tool-mail-flag-desc = تعيين العلم على رسالة واحدة.

apikeys-tool-mail-flag-label = العلم أو إلغاء العلم

apikeys-tool-mail-forward-desc = إعادة توجيه نص الرسالة للمراجعة في علبة الصادر. تم حذف المرفقات الأصلية.

apikeys-tool-mail-forward-label = قائمة الانتظار رسالة إلى الأمام

apikeys-tool-mail-mark-read-desc = ضبط حالة القراءة لرسالة واحدة.

apikeys-tool-mail-mark-read-label = وضع علامة مقروءة أو غير مقروءة

apikeys-tool-mail-move-desc = نقل رسالة واحدة إلى صندوق بريد بواسطة معرف المجلد.

apikeys-tool-mail-move-label = نقل الرسالة

apikeys-tool-mail-smart-archive-desc = انقل رسالة واحدة إلى وجهة "الأرشيف الذكي" التي تمت مراجعتها.

apikeys-tool-mail-smart-archive-label = تطبيق الأرشيف الذكي

apikeys-tool-mail-smart-archive-preview-desc = اقتراح وجهات من تاريخ الإيداع الحديث.

apikeys-tool-mail-smart-archive-preview-label = معاينة الأرشيف الذكي

apikeys-tool-mailbox-settings-list-desc = اقرأ تفضيلات صندوق البريد المدعومة وأنواع قيمها وما إذا كان يمكن تغييرها.

apikeys-tool-mailbox-settings-list-label = قراءة إعدادات صندوق البريد

apikeys-tool-mailbox-settings-write-desc = قم بتحديث تفضيل مدعوم مثل معاينات الرسائل أو نمط الاقتباس أو سلوك الأرشيف الذكي.

apikeys-tool-mailbox-settings-write-label = تغيير إعدادات صندوق البريد

apikeys-tool-notes-list-desc = اقرأ ملاحظات الحساب.

apikeys-tool-notes-list-label = قائمة الملاحظات

apikeys-tool-notes-write-desc = إنشاء أو تحديث ملاحظة واحدة. قم بتوفير معرف الملاحظة للتحديث.

apikeys-tool-notes-write-label = حفظ الملاحظة

apikeys-tool-notifications-list-desc = قراءة الإشعارات من مركز إشعارات الحساب.

apikeys-tool-notifications-list-label = قائمة الإخطارات

apikeys-tool-notifications-mark-read-desc = ضبط حالة القراءة لإشعار واحد.

apikeys-tool-notifications-mark-read-label = وضع علامة على الإشعار كمقروء

apikeys-tool-outbox-cancel-desc = إلغاء إرسال علبة الصادر المعلقة.

apikeys-tool-outbox-cancel-label = إلغاء التقديم المعلق

apikeys-tool-outbox-list-desc = قم بإدراج عمليات إرسال البريد الصادر المعلقة، بما في ذلك البريد المحتجز.

apikeys-tool-outbox-list-label = قائمة الطلبات المعلقة

apikeys-tool-outbox-release-desc = قم بتحرير عنصر معلق للمراجعة وحاول التسليم.

apikeys-tool-outbox-release-label = الافراج عن البريد المحتجز

apikeys-tool-sensitive = حساسة

apikeys-tool-sent-list-desc = قائمة الرسائل في المجلد المرسلة.

apikeys-tool-sent-list-label = قائمة الرسائل المرسلة

apikeys-tool-spam-list-desc = قم بإدراج الرسائل في مجلد الرسائل غير المرغوب فيها.

apikeys-tool-spam-list-label = قائمة البريد العشوائي

apikeys-tool-spam-mark-desc = قم بوضع علامة على إحدى الرسائل كرسالة غير مرغوب فيها وانقلها إلى البريد غير الهام.

apikeys-tool-spam-mark-label = وضع علامة كرسالة غير مرغوب فيها

apikeys-tool-spam-not-spam-desc = قم بمسح علامة البريد العشوائي، ووضع علامة على رسالة واحدة على أنها ليست بريدًا عشوائيًا، ثم انقلها إلى البريد الوارد.

apikeys-tool-spam-not-spam-label = وضع علامة على أنها ليست رسالة غير مرغوب فيها

apikeys-tool-templates-delete-desc = حذف قالب الرد الشخصي حسب المعرف.

apikeys-tool-templates-delete-label = حذف القالب الشخصي

apikeys-tool-templates-list-desc = اقرأ نماذج الاستجابة المتاحة لهذا الحساب.

apikeys-tool-templates-list-label = قوالب القائمة

apikeys-tool-templates-personal-list-desc = اقرأ نماذج الرد الشخصية الخاصة بك.

apikeys-tool-templates-personal-list-label = قراءة القوالب الشخصية

apikeys-tool-templates-replace-personal-desc = حفظ مجموعة قوالب شخصية كاملة. مجموعة فارغة مسحها.

apikeys-tool-templates-replace-personal-label = استبدال القوالب الشخصية

apikeys-tool-templates-write-desc = احفظ عنوانًا ونصًا لقالب استجابة شخصي واحد.

apikeys-tool-templates-write-label = إنشاء أو تحرير القالب الشخصي

apikeys-tool-trash-empty-desc = حذف ما يصل إلى 100 رسالة من رسائل المهملات التي تمت مراجعتها بشكل دائم لكل مكالمة.

apikeys-tool-trash-empty-label = سلة المهملات الفارغة

apikeys-tool-trash-list-desc = قائمة الرسائل في مجلد سلة المهملات.

apikeys-tool-trash-list-label = قائمة الرسائل المحذوفة

apikeys-tool-trash-move-desc = نقل رسالة واحدة إلى سلة المهملات.

apikeys-tool-trash-move-label = الانتقال إلى سلة المهملات

apikeys-tool-trash-restore-desc = نقل رسالة واحدة في المهملات إلى البريد الوارد.

apikeys-tool-trash-restore-label = استعادة من سلة المهملات

apikeys-tool-warning-archive = ينقل الرسالة خارج مجلداتها الحالية. قم بتأكيد الوجهة.

apikeys-tool-warning-calendar = تغيير تفاصيل التقويم. قم بتأكيد الحدث والحاضرين أولاً.

apikeys-tool-warning-delete-folder = يحذف مجلدًا نهائيًا ويمكنه إزالة رسائله. قم بتأكيد المجلد وما إذا كنت تريد إزالة محتوياته.

apikeys-tool-warning-delete-mail = يحذف الرسائل نهائيًا. قم بتأكيد الرسائل الدقيقة قبل السماح للعميل بحذفها.

apikeys-tool-warning-delete-record = حذف سجل الحساب. قم بتأكيد العنصر المحدد أولاً.

apikeys-tool-warning-export = يشارك تفاصيل الاتصال مع هذا العميل. قم بتأكيد جهات الاتصال التي سيتم تصديرها.

apikeys-tool-warning-release = يمكن إرسال بريد إلكتروني محتجز باسمك دون مزيد من المراجعة. يتطلب موافقة المسؤول.

apikeys-tool-warning-settings = تغيير سلوك صندوق البريد. تأكيد التفضيل وقيمته الجديدة.

apikeys-tool-warning-share = قوائم الانتظار يحتمل أن تحتوي على محتوى خاص. قم بتأكيد المستلمين وما سيحصلون عليه.

apikeys-tool-warning-template-edit = يمكن الكتابة فوق قالب شخصي. قم بتأكيد معرف القالب والمحتوى أولاً.

apikeys-tool-warning-templates = يستبدل جميع القوالب الشخصية الخاصة بك. قم بتأكيد المجموعة الجديدة قبل الحفظ.

apikeys-tools-no-matches = لا توجد أدوات تطابق بحثك.

apikeys-tools-search = ابحث عن أداة

apikeys-type-api = API

apikeys-type-mcp = العملية التشاورية المتعددة الأطراف

apikeys-unattended-approved = تمت الموافقة على الإرسال غير المراقب
