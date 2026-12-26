# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = اضبط كيفية اتصال المستخدمين وتسجيل دخولهم لكل نطاق بريد.
domain-editor-create = إنشاء وإعداد
domain-editor-host = المضيف
domain-editor-port = المنفذ
domain-editor-tls = أمان الاتصال
domain-editor-implicit = TLS منذ بدء الاتصال
domain-editor-no-tls = بلا تشفير
domain-editor-plaintext-warning = يرسل هذا الاتصال بيانات الاعتماد والبريد بدون تشفير النقل.
domain-editor-auth = المصادقة
domain-editor-password = كلمة المرور (PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — غير مدعوم بعد
domain-editor-private = السماح بعناوين الشبكة الخاصة لـ { $protocol }
domain-editor-enabled = مفعّل
domain-editor-disabled = معطّل
domain-editor-preferred = مفضّل
domain-editor-mode = وضع الخادم: { $mode } (مضبوط للخادم بأكمله)
domain-editor-reload = إعادة تحميل نسخة الخادم
domain-editor-enable = تفعيل النطاق
domain-editor-disable = تعطيل النطاق
domain-editor-clear-preferred = إلغاء النطاق المفضّل
domain-editor-set-preferred = تعيين كنطاق مفضّل
domain-editor-configure = إعداد { $name }
domain-editor-upstream = إعدادات الاتصال
domain-editor-jmap = رابط جلسة JMAP
domain-editor-mail-protocol = بروتوكول البريد الوارد
domain-editor-default = استخدام الإعداد الافتراضي للخادم
domain-editor-caldav-url = رابط CalDAV
domain-editor-carddav-url = رابط CardDAV
domain-editor-use-protocol = إعداد { $protocol }
domain-editor-detect = اكتشاف إعدادات الاتصال
domain-editor-proposal = اكتُشفت إعدادات من { $source }. راجعها قبل التطبيق.
domain-editor-oauth-warning = يتطلب هذا المزوّد OAuth، وهو غير مدعوم في إعداد الاتصال هذا. لا يمكن تطبيق هذا الاقتراح.
domain-editor-apply-proposal = استخدام الاقتراح في المحرر
domain-editor-discovery = سياسة الاكتشاف
domain-editor-discovery-off = متوقف
domain-editor-discovery-request = الاكتشاف عند طلب المسؤول
domain-editor-signin = سياسة تسجيل الدخول
domain-editor-policy-help = أدخل نمط عنوان واحدًا في كل سطر. تتقدم قواعد قائمة الحظر.
domain-editor-allowlist = قائمة السماح
domain-editor-blocklist = قائمة الحظر
domain-editor-preview = مراجعة التغييرات
domain-editor-preview-error = لم يوفّر الخادم معاينة للتغييرات. لم يُحفظ شيء.
domain-editor-saved = تم تحديث النطاق.
domain-editor-aliases = الأسماء المستعارة للنطاق
domain-editor-aliases-help = تشارك الأسماء المستعارة إعدادات هذا النطاق. تُرسل أسماء المستخدمين إلى الخادم الأصلي كما أُدخلت.
domain-editor-hosts = ربط مضيفي تسجيل الدخول
domain-editor-hosts-help = تُوسَّع أسماء المستخدمين المجرّدة على مضيفي تسجيل الدخول هؤلاء إلى نطاق البريد هذا.
domain-editor-add-aliases = اسم مستعار جديد للنطاق
domain-editor-add-hosts = مضيف تسجيل دخول جديد
domain-editor-remove-mapping = إزالة { $value }
domain-editor-remove = إزالة
domain-editor-add = إضافة
domain-editor-review = تطبيق تغييرات النطاق؟
domain-editor-review-help = ستتغير الإعدادات التالية لـ { $name }. تبقى إعدادات الخادم الحالية سارية حتى تطبّق التغييرات.
domain-editor-apply = تطبيق التغييرات
domain-editor-change-upstream = إعدادات الاتصال
domain-editor-change-settings = سياسة الاكتشاف
domain-editor-change-allowlist = قائمة السماح لتسجيل الدخول
domain-editor-change-blocklist = قائمة الحظر لتسجيل الدخول
domain-editor-confirm-delete = حذف { $name }؟
domain-editor-confirm-disable = تعطيل { $name }؟
domain-editor-confirm-switch = تجاهل التغييرات غير المحفوظة وفتح نطاق آخر؟
domain-editor-confirm-reload = تجاهل التغييرات غير المحفوظة وإعادة التحميل؟
domain-editor-continue = متابعة
domain-editor-delete-help = يزيل الحذف إعدادات هذا النطاق وروابطه. النطاقات المستخدمة أو المعلَّمة كمفضّلة محمية ما لم تفرض الحذف صراحةً.
domain-editor-force = فرض الحذف حتى لو كان هذا النطاق مفضّلًا أو فيه حسابات مسجّلة الدخول
domain-editor-stale = تغيّر هذا النطاق على الخادم. مسودتك محفوظة. أعد تحميل نسخة الخادم قبل المحاولة مجددًا.
domain-editor-none = لا شيء
domain-editor-private-summary = العناوين الخاصة مسموح بها
domain-editor-before = قبل
domain-editor-after = بعد
domain-editor-diagnostics = فحوصات الاتصال وDNS
domain-editor-probe-help = تستخدم الاختبارات إعدادات الاتصال المحفوظة. لا تُرسل بيانات اعتماد تسجيل الدخول ولا بريد. يُسمح بستة فحوصات في الدقيقة على الأكثر.
domain-editor-save-before-probe = طبّق مسودتك أو تجاهلها قبل اختبار الإعدادات المحفوظة.
domain-editor-test-connection = اختبار الاتصالات المحفوظة
domain-editor-test-dns = فحص DNS
domain-editor-probe-ran = آخر فحص للاتصال: { $time }
domain-editor-no-endpoints = لم تُعدّ أي نقاط نهاية خاصة بالنطاق. لا يختبر هذا الفحص الإعداد الافتراضي للخادم.
domain-editor-reachable = نجح فحص الاتصال
domain-editor-unreachable = فشل فحص الاتصال
domain-editor-tls-unavailable = تفاصيل TLS للطرف الآخر غير متاحة
domain-editor-cert-expiry = تنتهي صلاحية الشهادة في { $date } (متبقٍ { $days } يومًا).
domain-editor-capabilities = القدرات المعلَنة
domain-editor-dns-absent = لم يُعثر على سجلات DNS مطابقة.
domain-editor-srv-order = الأولوية { $priority }، الوزن { $weight }
domain-editor-blocked-title = حسابات محظورة بسبب نقص إعدادات الاتصال
domain-editor-blocked-count = تحتاج { $count } حسابات إلى إعداد النطاق قبل أن تتمكن من تسجيل الدخول.
domain-editor-blocked-domain-count = { $count } حسابات متأثرة
domain-editor-import-host = الخادم المستخدم سابقًا: { $host }
domain-editor-upstream-choices = أصول JMAP المُعدّة سابقًا
domain-editor-choose-upstream = اختر أصلًا لمراجعته
domain-editor-back-list = العودة إلى النطاقات
domain-editor-pages = صفحات إعداد النطاق
domain-page-overview = نظرة عامة
domain-page-connections = الاتصالات والاكتشاف
domain-page-policy = سياسة تسجيل الدخول
domain-page-aliases = الأسماء المستعارة للنطاق
domain-page-hosts = أسماء مضيفي تسجيل الدخول
domain-page-diagnostics = التشخيص
domain-editor-overview-help = افتح صفحة إعداد لتغيير الاتصالات أو المصادقة أو قواعد الوصول أو ربط النطاقات. لكل اتصال محرر مخصص.
domain-list-edit = تعديل
domain-list-clone = نسخ
domain-clone-help = انسخ الاتصالات وإعدادات الاكتشاف وقواعد تسجيل الدخول إلى نطاق جديد معطّل. تبقى الأسماء المستعارة للنطاق وأسماء مضيفي تسجيل الدخول وتعيين النطاق المفضّل مع النطاق الأصلي. راجع النطاق الجديد قبل تفعيله.
domain-list-quick-add = إضافة سريعة
domain-list-guided-add = إضافة موجَّهة
domain-list-search = البحث عن نطاق
domain-list-no-match = لا توجد نطاقات تطابق هذا البحث.
domain-list-status = الحالة
domain-list-connections = الاتصالات
domain-list-actions = الإجراءات
domain-list-connections-enabled = الاتصالات المفعّلة ({ $active } من { $total })
domain-list-actions-for = إجراءات { $name }
domain-policy-how-title = كيف تحدد هذه القواعد الوصول
domain-policy-how = تتحكم هذه القواعد في تسجيل الدخول إلى صناديق بريد هذا النطاق. يجب أن تقبل خدمة البريد بيانات الاعتماد أولًا. يرفض النطاق المعطّل تسجيل الدخول؛ وفيما عدا ذلك تتغلب أي قاعدة مطابقة في قائمة الحظر حتى لو طابقت قاعدة في قائمة السماح أيضًا.
domain-policy-pattern-title = أنماط العناوين وأمثلتها
domain-policy-patterns = أدخل عنوان بريد إلكتروني أو نمطًا واحدًا في كل سطر. تتجاهل المطابقة حالة الأحرف. استخدم * لأي تسلسل من الأحرف: يطابق alice@example.com عنوانًا واحدًا، ويطابق *@example.com ذلك النطاق، ويطابق sales*@example.com العناوين التي تبدأ بـ sales. هذه أنماط بدل بسيطة وليست تعابير نمطية؛ ولا معنى خاصًا للرمز ?.
domain-policy-empty-title = معنى القوائم الفارغة
domain-policy-empty = لا تضيف قائمة السماح الفارغة أي قيد على العناوين. وما إن تحتوي قاعدة حتى يجب أن يطابق العنوان قاعدة واحدة على الأقل من قائمة السماح. لا تحظر قائمة الحظر الفارغة أي عناوين إضافية. لا تتجاوز هذه القوائم أبدًا الحسابات المعطّلة أو حمايات تسجيل الدخول الأخرى.
domain-policy-alias-title = الأسماء المستعارة وأسماء المستخدمين المجرّدة
domain-policy-alias = تُطابَق عناوين الأسماء المستعارة باستخدام نطاقها الأصل: يُفحص alice@alias.example على أنه alice@parent.example. تُوسَّع أسماء المستخدمين المجرّدة باستخدام ربط مضيف تسجيل الدخول المُعدّ أو النطاق المفضّل. لا تغيّر فحوصات السياسة هذه صيغة اسم المصادقة المُعدّة لخلفية البريد.
domain-policy-limits-title = النطاق والحفظ واستكشاف الأخطاء
domain-policy-limits = هذه قواعد عناوين وليست قوائم سماح لعناوين IP أو أسماء المضيفين، ولا تمنح وصول المسؤول. راجع التغييرات وطبّقها لحفظها. قد يظهر الرفض مع ذلك كبيانات اعتماد غير صالحة عند تعطيل رسائل الرفض المفصلة. استخدم سجلات تسجيل الدخول للتمييز بين رفض السياسة وإخفاقات المزوّد أو الشبكة أو المصادقة. تبقى سياسة الدولة وقيود عنوان IP المصدر وتنظيم إعادة المحاولة والمصادقة الإضافية ضوابط منفصلة.
domain-alias-new = إضافة اسم مستعار
domain-alias-edit = تعديل الاسم المستعار
domain-alias-clone = نسخ الاسم المستعار
domain-alias-name = نطاق الاسم المستعار
domain-alias-editor-help = ترث الأسماء المستعارة إعدادات النطاق الأصل. أدخل اسم النطاق المستعار كاملًا. يعيد التعديل تسمية الاسم المستعار ذريًا؛ وينشئ النسخ اسمًا مستعارًا آخر للنطاق الأصل نفسه.
domain-alias-forbidden = ليست لديك صلاحية تغيير الأسماء المستعارة للنطاق.

domain-overview-accounts = الحسابات المتصلة

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = افتح إعدادات المرفقات

domain-attachments-scope = يختبر قواعد الخادم والمجال المحفوظ لـ { $domain }. تجاوزات صندوق البريد الفردية تقع خارج هذه المعاينة.

domain-login-test-address = عنوان صندوق البريد

domain-login-test-address-invalid = أدخل عنوان صندوق البريد الكامل في هذا المجال أو أحد الأسماء المستعارة التي تم تكوينها.

domain-login-test-checking = جارٍ اختبار تسجيل الدخول…

domain-login-test-egress = الاتصالات الصادرة

domain-login-test-ews-grants = تأكد من اعتماد Bridge-ews وتمكينه ومنحه إمكانية الوصول إلى الشبكة والحساب الخلفي.

domain-login-test-ews-missing = لم يتم تسجيل جسر EWS. يجب على المسؤول تسجيل Bridge-ews والموافقة عليه ومنح الوصول إلى الواجهة الخلفية للشبكة والحساب قبل تمكينه.

domain-login-test-ews-policy = مراجعة سياسة EWS

domain-login-test-ews-register = تسجيل جسر EWS

domain-login-test-ews-review = تحقق من جسر EWS وأذونات ميزات صندوق البريد والوصول الخارجي إلى Exchange. اسأل المسؤول إذا كنت تفتقر إلى الوصول.

domain-login-test-failed = الخادم { $protocol } لم يكمل عملية التحقق من المصادقة.

domain-login-test-features = أذونات الميزة

domain-login-test-help = تحقق من كلمة المرور باستخدام المنبع المحفوظ لهذا المجال. يقوم هذا باختبار مصادقة IMAP أو POP3 أو JMAP أو EWS. لا ينشئ الفحص أي حساب أو جلسة Mailwoman ولا يحفظ أي كلمة مرور.

domain-login-test-password = كلمة المرور المنبع

domain-login-test-policy = { $protocol } تم رفض المصادقة بموجب السياسة الحالية.

domain-login-test-rejected = رفض الخادم { $protocol } بيانات الاعتماد.

domain-login-test-run = اختبار تسجيل الدخول

domain-login-test-success = قبل الخادم { $protocol } بيانات الاعتماد في { $ms } مللي ثانية.

domain-login-test-timeout = الخادم { $protocol } لم يستجب في الوقت المناسب.

domain-login-test-title = اختبار تسجيل الدخول إلى الحساب

domain-login-test-tls = تعذر على { $protocol } إنشاء اتصال TLS موثوق به.

domain-login-test-unavailable = قم بحفظ وتمكين الواجهة الخلفية للبريد المدعوم لهذا المجال قبل اختبار تسجيل الدخول الخاص به.

domain-login-test-unsupported = لا يدعم التكوين { $protocol } هذا التحقق من كلمة المرور المحمية.
