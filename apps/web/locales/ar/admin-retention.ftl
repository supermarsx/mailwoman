# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = يُسرد كل مخزن وما يحتويه وما يزيله في docs/admin/retention.md.
admin-retention-stats = أداة التنظيف
admin-retention-tile-last = آخر تنظيف
admin-retention-tile-next = التنظيف التالي
admin-retention-tile-removed = الصفوف المُزالة في آخر تنظيف
admin-retention-tile-state = الحالة
admin-retention-state-on = مفعّل
admin-retention-state-off = معطّل
admin-retention-state-running = قيد التشغيل
admin-retention-none = غير مجدول
admin-retention-run-heading = تشغيل التنظيف
admin-retention-dry-run = معاينة (تشغيل تجريبي)
admin-retention-dry-running = جارٍ العدّ…
admin-retention-dry-result = الصفوف التي ستُزال أو تُختصر: { $total }
admin-retention-dry-none = لا شيء أقدم من حده.
admin-retention-run-confirm = تشغيل الآن
admin-retention-run-started = بدأ التنظيف. تتحدّث الأعداد عند اكتماله.
admin-retention-run-refresh = تحديث
admin-retention-held = { $count } حساب خاضع لحجز قانوني ويُتخطّى.
admin-retention-stores = المخازن
admin-retention-col-store = المخزن
admin-retention-col-data = يحتوي على
admin-retention-col-limit = الاحتفاظ
admin-retention-col-rows = الصفوف
admin-retention-col-size = الحجم
admin-retention-col-last = آخر تنظيف
admin-retention-col-purged = المُزال إجمالًا
admin-retention-col-owner = يزيله
admin-retention-owner-sweeper = تنظيف الاحتفاظ
admin-retention-owner-existing = مهمته الخاصة
admin-retention-limit-days = { $days } يومًا
admin-retention-limit-grace = { $days } يومًا بعد انتهاء الصلاحية
admin-retention-limit-ip = يُختصر بعد { $days } يومًا
admin-retention-limit-forever = يُحفظ إلى الأبد
admin-retention-limit-fixed = { $days } يومًا (ثابت)
admin-retention-limit-policy = حسب السياسة
admin-retention-forever-warning = يُبقي الحد 0 هذه البيانات إلى أن تُحذف يدويًا.
admin-retention-edit = تحرير
admin-retention-error = فشل آخر تنظيف لهذا المخزن: { $error }
admin-retention-limits = الحدود
admin-retention-limits-note = تُحفظ التغييرات لكل إعداد. يستخدمها التنظيف التالي.
admin-retention-charts = المخططات
admin-retention-chart-rows = الصفوف لكل مخزن
admin-retention-chart-size = الحجم لكل مخزن
admin-retention-chart-purged = الصفوف المُزالة إجمالًا
admin-retention-chart-empty = لا شيء لعرضه بعد.
admin-retention-logs = تدوير السجلات
admin-retention-logs-intro = تذهب سجلات الخادم إلى المخرج القياسي، وتجمعها منصة الحاويات وتديرها؛ اضبط حدودها هناك. أما الملفات الاختيارية أدناه فيديرها الخادم. ينطبق إخفاء البيانات والمستويات على كليهما.
admin-retention-logs-status = دليل السجلات { $directory }: الملف الحالي { $current }، و{ $files } ملف مُدوَّر، { $rotated }.
admin-retention-logs-off = تسجيل الملفات معطّل؛ يكتب الخادم إلى المخرج القياسي فقط.
admin-retention-logs-files = ملفات السجل
admin-retention-logs-redaction = إخفاء البيانات
admin-retention-logs-levels = المستويات
admin-retention-store-passwordChangeAudit = تغييرات كلمة المرور
admin-retention-data-passwordChangeAudit = الحساب، الطريقة، النتيجة، الوقت
admin-retention-store-ssoLoginAudit = عمليات تسجيل الدخول الموحّد
admin-retention-data-ssoLoginAudit = المزوّد، الموضوع المجزَّأ، النتيجة، الوقت
admin-retention-store-dlpAudit = مطابقات منع تسرب البيانات
admin-retention-data-dlpAudit = الحساب، القاعدة، الإجراء، الوقت
admin-retention-store-assistAudit = وصول المساعد
admin-retention-data-assistAudit = الفاعل، القدرة، ملخص النطاق، الوقت
admin-retention-store-alertEvents = التنبيهات المُطلقة
admin-retention-data-alertEvents = ملخص التنبيه وجهات التسليم
admin-retention-store-jobRuns = سجل المهام الخلفية
admin-retention-data-jobRuns = من شغّل التشغيل، الملخص
admin-retention-store-outbox = سجلات الإرسال
admin-retention-data-outbox = الحساب، معرّف الرسالة، الهوية، الوقت، آخر خطأ
admin-retention-store-sessions = جلسات المتصفح
admin-retention-data-sessions = الحساب، وكيل المستخدم، عنوان IP، الجهاز، آخر استخدام
admin-retention-store-nativeSessions = جلسات العملاء الأصليين
admin-retention-data-nativeSessions = الحساب، نوع العميل، آخر استخدام
admin-retention-store-rememberedDevices = الأجهزة المحفوظة
admin-retention-data-rememberedDevices = الحساب، تسمية الجهاز، تجزئة الرمز، انتهاء الصلاحية
admin-retention-store-signinChallenges = تحديات تسجيل الدخول
admin-retention-data-signinChallenges = مفتاح النظير المجزَّأ، nonce، انتهاء الصلاحية
admin-retention-store-oidcTokens = رموز مزوّد تسجيل الدخول
admin-retention-data-oidcTokens = تجزئة الرمز، المنحة، انتهاء الصلاحية
admin-retention-store-oidcCodes = رموز مزوّد تسجيل الدخول المؤقتة
admin-retention-data-oidcCodes = تجزئة الرمز، عنوان إعادة التوجيه، انتهاء الصلاحية
admin-retention-store-oauthTokens = رموز OAuth
admin-retention-data-oauthTokens = تجزئة الرمز، العميل، الحساب، النطاقات
admin-retention-store-webhookNonces = قيم nonce لـ Webhook
admin-retention-data-webhookNonces = معرّف Webhook، nonce، الوقت
admin-retention-store-sourceFailures = حالات الفشل لكل عنوان مصدر
admin-retention-data-sourceFailures = عنوان IP المصدر، أوقات الفشل، انتهاء القفل
admin-retention-store-imageHandles = مقابض روابط الصور
admin-retention-data-imageHandles = مطالبات لصورة واحدة عبر الوكيل
admin-retention-store-authHistoryIp = IP في سجل المصادقة
admin-retention-data-authHistoryIp = عنوان IP في كل حدث مصادقة
admin-retention-store-auditLogIp = IP في إدخالات التدقيق
admin-retention-data-auditLogIp = عنوان IP في كل إدخال تدقيق
admin-retention-store-auditLog = سجل التدقيق
admin-retention-data-auditLog = إجراءات المسؤولين والأمان، الفاعلون، عنوان IP
admin-retention-store-authHistory = سجل المصادقة
admin-retention-data-authHistory = اسم المستخدم المُحاوَل، النتيجة، عنوان IP، وكيل المستخدم، البلد
admin-retention-store-requestMetrics = مقاييس الطلبات
admin-retention-data-requestMetrics = مدرّجات زمن الاستجابة لكل فئة مسار
admin-retention-store-clientTiming = أزمنة تحميل المتصفح
admin-retention-data-clientTiming = مدرّجات مجهولة لأزمنة التحميل
admin-retention-store-protectionEvents = قرارات حماية الطلبات
admin-retention-data-protectionEvents = القرارات لكل عميل مجزَّأ
admin-retention-store-protectionSubjects = عدّادات حماية الطلبات
admin-retention-data-protectionSubjects = العدّادات لكل عميل مجزَّأ أو حساب أو مسؤول
admin-retention-store-sessionWatch = مراقبة الجلسات
admin-retention-data-sessionWatch = بصمات الجلسات لاكتشاف السرقة
admin-retention-store-dsrRequests = طلبات البيانات
admin-retention-data-dsrRequests = الطلبات وسجل مساراتها
admin-retention-store-openTracking = تتبع الفتح
admin-retention-data-openTracking = رموز التتبع وأحداث الفتح
admin-retention-store-diagnostics = تشغيلات التشخيص
admin-retention-data-diagnostics = نتائج التشخيص
admin-retention-store-securityNotices = إشعارات الأمان
admin-retention-data-securityNotices = إشعارات داخل التطبيق لكل حساب
admin-retention-store-usageCounters = عدّادات الاستخدام
admin-retention-data-usageCounters = العدّادات لكل حساب
admin-retention-store-accountGeo = بلدان تسجيل الدخول
admin-retention-data-accountGeo = البلدان التي سجّل منها الحساب الدخول
admin-retention-store-uploads = عمليات الرفع غير المرفقة
admin-retention-data-uploads = ملفات مرفوعة لم تُرفق بعد
admin-retention-store-logFiles = ملفات سجل الخادم
admin-retention-data-logFiles = أسطر السجل التي كتبها الخادم
admin-retention-classes = فئات الاحتفاظ
admin-retention-classes-intro = ينتمي كل مخزن إلى فئة. تحدد الفئة سقفًا بالأيام؛ وعند تفعيل حد الفئة يُقيَّد حد المخزن الخاص بها. يجب ألا تقل الطويلة عن المتوسطة، ولا المتوسطة عن القصيرة.
admin-retention-class-short = قصيرة: بيانات تشغيلية
admin-retention-class-medium = متوسطة: سجل الأمان وتسجيل الدخول
admin-retention-class-long = طويلة: سجلات التدقيق وسجلات الطلبات
admin-retention-class-short-about = الجلسات والرموز وحدود المعدل وسجل المهام والمقاييس.
admin-retention-class-medium-about = سجل تسجيل الدخول وسجل حماية الطلبات وإشعارات الأمان وعدّادات الاستخدام.
admin-retention-class-long-about = تدقيق الأمان وإجراءات المسؤولين وطلبات البيانات وسجلات الموافقة وسجلات الحذف. يمكن نقلها إلى الأرشيف المختوم.
admin-retention-class-days = السقف: { $days } يومًا.
admin-retention-class-days-forever = تُحفظ إلى الأبد.
admin-retention-class-enforce-on = حد الفئة مفعّل: يُقيَّد حد كل مخزن بسقف فئته، ويُحتسب 0 كالسقف.
admin-retention-class-enforce-off = حد الفئة معطّل: يحتفظ كل مخزن بالحد المضبوط له. تُعرض الأسقف للمقارنة.
admin-retention-exceeds-class = حده الخاص أعلى من سقف الفئة
admin-retention-archivable = يمكن أرشفته
admin-retention-warn-mediumBelowShort = ضُبطت الفئة المتوسطة أدنى من القصيرة. رُفعت لتطابقها.
admin-retention-warn-longBelowMedium = ضُبطت الفئة الطويلة أدنى من المتوسطة. رُفعت لتطابقها.
admin-retention-warn-longForever = تُحفظ الفئة الطويلة إلى الأبد. لا تُزال الصفوف من الأرشيف أبدًا.
admin-retention-age-charts = عمر الصفوف المخزّنة
admin-retention-age-chart = { $class }
admin-retention-age-under = أقل من { $days } يومًا
admin-retention-age-between = من { $from } إلى { $to } يومًا
admin-retention-age-over = أكثر من { $days } يومًا
admin-retention-archive = الأرشيف طويل الأمد
admin-retention-archive-intro = عند تفعيل الأرشيف، تنتقل صفوف الفئة الطويلة التي تتجاوز حد مخزنها إلى ملفات مختومة مضغوطة بدلًا من حذفها. يرتبط كل ملف بالذي قبله، فيكشف الفحص أي ملف تغيّر أو فُقد. تُزال الملفات بعد تجاوزها حد الفئة الطويلة، ما لم يكن الأرشيف خاضعًا لحجز قانوني.
admin-retention-archive-stats = الأرشيف
admin-retention-archive-state = الأرشيف
admin-retention-archive-segments = الملفات
admin-retention-archive-rows = الصفوف
admin-retention-archive-size = الحجم
admin-retention-archive-verified = آخر فحص
admin-retention-archive-failing = ملفات فشلت في الفحص
admin-retention-archive-dir-invalid = دليل الأرشيف غير صالح. لا يمكن أن يحتوي على مقاطع الدليل الأصل.
admin-retention-archive-hold = الأرشيف خاضع لحجز قانوني. لا يُزال أي ملف.
admin-retention-archive-key = تُختم الملفات الجديدة بجيل المفتاح { $generation } وتُكتب في { $directory }. ارفع الجيل لتدوير المفتاح؛ وتبقى الملفات الأقدم تُفحص بجيلها الخاص.
admin-retention-archive-verify = فحص الأرشيف الآن
admin-retention-verify-ok = اجتاز الفحص كل الملفات البالغ عددها { $count }.
admin-retention-verify-failed = فشل { $failed } من { $count } ملف في الفحص.
admin-retention-archive-search = البحث عن صفوف مؤرشفة
admin-retention-archive-store = المخزن
admin-retention-archive-row-key = معرّف الصف
admin-retention-archive-account = معرّف الحساب
admin-retention-archive-find = بحث
admin-retention-archive-nohits = لا يوجد صف مؤرشف مطابق.
admin-retention-archive-restore = استعادة الملف
admin-retention-restored = أُعيد { $count } صف.
admin-retention-archive-seq = الرقم
admin-retention-archive-range = نطاق التاريخ
admin-retention-archive-check = فحص
admin-retention-archive-ok = اجتاز
admin-retention-archive-purged = مُزال
admin-retention-archive-export = تنزيل
admin-retention-userrules = قواعد يضعها المستخدمون
admin-retention-userrules-intro = يمكن للمستخدمين وضع قواعد احتفاظ لمجلداتهم وبريدهم. تنطبق هذه الحدود على كل قاعدة؛ وتعمل قواعد المستخدم كمهمة يومية عبر محرّك البريد.
admin-retention-userrules-state = قواعد المستخدمين
admin-retention-userrules-users = المستخدمون الذين لديهم قواعد
admin-retention-userrules-rules = القواعد النشطة
admin-retention-userrules-changed = الرسائل التي تغيّرت، آخر 30 يومًا
admin-retention-userrules-lastjob = آخر مهمة

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
admin-retention-intro = المدة التي يحتفظ فيها كل متجر بالبيانات الشخصية والسلوكية، وكيفية تدوير ملفات سجل الخادم. تؤدي عملية المسح اليومية إلى حذف الصفوف الأقدم من الحدود الموضحة أدناه. هذه عناصر تحكم قابلة للتكوين؛ إنهم لا يجعلون من تلقاء أنفسهم النشر متوافقًا مع أي قانون.

admin-retention-loading = جارٍ تحميل الاحتفاظ…

admin-retention-never = أبدا

admin-retention-title = الاحتفاظ وتدوير السجل

admin-retention-unavailable = الاحتفاظ غير متوفر على هذا الخادم.

admin-retention-store-complianceMail = إشعارات البريد الإلكتروني
admin-retention-data-complianceMail = إشعارات البريد الإلكتروني

admin-retention-store-operationalIncidents = الحوادث التشغيلية
admin-retention-data-operationalIncidents = الحوادث التشغيلية

# Scheduled retention jobs.
admin-retention-jobs = مهام الاحتفاظ المجدولة
admin-retention-jobs-intro = يجدول الخادم هذه المهام الثلاث بنفسه. على خادم كانت لديه حسابات عند ترقيته، تعمل كل مهمة أولًا لمدة 7 أيام كمعاينة لا تغيّر شيئًا وتسجّل ما كانت ستغيّره. تبقى المهمة التي أوقفتها متوقفة بعد إعادة التشغيل.
admin-retention-jobs-col-job = المهمة
admin-retention-jobs-col-state = الحالة
admin-retention-jobs-col-next = التشغيل التالي
admin-retention-jobs-col-preview = آخر معاينة
admin-retention-jobs-starts = معاينة فقط؛ يبدأ الحذف في { $date }
admin-retention-jobs-no-preview = لا توجد معاينة بعد
admin-retention-jobs-would = سيُغيّر { $count } (معاينة { $date })
admin-retention-job-user_retention = قواعد الاحتفاظ للأشخاص
admin-retention-job-user_retention-what = تشغّل قواعد كل شخص الخاصة بالبريد والتقويم والملاحظات وقواعد البريد على مستوى المؤسسة.
admin-retention-job-retention_archive = فحص الأرشيف
admin-retention-job-retention_archive-what = تفحص ملفات الأرشيف وتزيل الأقدم من فئة الاحتفاظ الطويلة.
admin-retention-job-gc_uploads = تنظيف الملفات المرفوعة
admin-retention-job-gc_uploads-what = تزيل الملفات المرفوعة الأقدم من 30 يومًا التي لا يشير إليها أي مسودة محفوظة أو صورة جهة اتصال أو عملية إرسال.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = إنشاء قضية الأدلة

admin-retention-evidence-create-confirm = تسجيل حالة لقطاعات الأرشيف المحددة. ستكون القضية والمجاميع الاختبارية مرئية لمسؤولي الأدلة العالمية.

admin-retention-evidence-download-confirm = تحميل الأدلة من هذه القضية. يتم تسجيل التنزيل في سجل التدقيق.

admin-retention-evidence-empty = لا توجد حالات أدلة

admin-retention-evidence-failed = لا يمكن التحقق من بعض القطاعات.

admin-retention-evidence-intro = حدد قطاعات الأرشيف لتسجيل البيانات الوصفية والمجاميع الاختبارية الخاصة بها في بيان الأدلة. لا يزال الاحتفاظ بالأرشيف الحالي والاحتجاز القانوني يحكم الملفات.

admin-retention-evidence-loading = جارٍ تحميل حالات الأدلة…

admin-retention-evidence-manifest = تحميل البيان

admin-retention-evidence-match = جميع الشرائح تتطابق مع البيان.

admin-retention-evidence-more = تحميل المزيد من الحالات

admin-retention-evidence-reference = مرجع الحالة

admin-retention-evidence-select = اختر { $store } شريحة { $sequence } للحصول على الأدلة

admin-retention-evidence-selected = { $count } من 16 شريحة مختارة

admin-retention-evidence-status-changed = تم تغيير المجموع الاختباري أو بيانات التعريف

admin-retention-evidence-status-match = تم التحقق منه

admin-retention-evidence-status-unavailable = غير متوفر أو غير قابل للقراءة

admin-retention-evidence-title = حالات الأدلة

admin-retention-evidence-verify = التحقق من الأدلة
