# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: admin-security. Source: ../en/admin-security.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-security-tab-overview = نظرة عامة
admin-security-tab-deployment = فحوصات النشر
admin-security-tab-denied = صفحة الأمان هذه غير متاحة بصلاحياتك الحالية.
admin-security-tab-console = عنوان وحدة التحكم
admin-console-path-title = عنوان وحدة التحكم
admin-console-path-help = تستجيب وحدة تحكم المسؤول لهذا العنوان فقط. أي عنوان آخر، بما فيه /admin، يعرض صفحة «غير موجود» نفسها التي يعرضها أي عنوان مجهول.
admin-console-path-limits = العنوان الصعب التخمين يُبعد أدوات الفحص ومحاولات تسجيل الدخول العشوائية عن وحدة التحكم. لكنه لا يفصل وحدة التحكم عن تطبيق البريد: كلاهما يعمل على الموقع نفسه، لذا تبقى كلمة مرور المسؤول والمصادقة الثنائية وقيود الشبكة مهمة.
admin-console-path-current = العنوان الحالي:
admin-console-path-source-env = تم تعيينه بواسطة MW_ADMIN_PATH على الخادم. لنقل وحدة التحكم، غيّر هذا المتغير أو احذفه ثم أعد تشغيل الخادم.
admin-console-path-source-stored = تم اختياره لهذا الخادم.
admin-console-path-source-generated = أُنشئ عند تثبيت هذا الخادم.
admin-console-path-source-upgrade = محفوظ من الفترة التي سبقت إمكانية ضبط العنوان.
admin-console-path-source-default = العنوان المضمّن.
admin-console-path-legacy = وحدة التحكم على /admin، وهو أول عنوان تجربه أدوات الفحص. اختر عنوانًا خاصًا بك.
admin-console-path-pending = ستنتقل إلى { $address } عند إعادة تشغيل الخادم. ستنتهي حينها جميع جلسات المسؤولين؛ سجّل الدخول من جديد عند العنوان الجديد.
admin-console-path-new = المسار الجديد
admin-console-path-new-help = يبدأ بالرمز /، ثم { $min } أحرف على الأقل: أحرف وأرقام و . _ ~ - (استخدم / للفصل بين أربعة أجزاء كحد أقصى).
admin-console-path-invalid = استخدم / متبوعًا بـ { $min } أحرف على الأقل: أحرف وأرقام و . _ ~ -
admin-console-path-generate = إنشاء مسار عشوائي
admin-console-path-save = حفظ العنوان الجديد
admin-console-path-confirm = نقل وحدة تحكم المسؤول؟
admin-console-path-impact = يسري العنوان الجديد عند إعادة تشغيل الخادم؛ وإلى ذلك الحين تبقى وحدة التحكم في مكانها. بعد إعادة التشغيل تنتهي جميع جلسات المسؤولين ويعرض العنوان القديم «غير موجود». دوّن العنوان الجديد أولًا.
admin-console-path-saved = تم الحفظ. ستنتقل وحدة التحكم عند إعادة تشغيل الخادم.
admin-security-tab-requirements = متطلبات المصادقة الثنائية وتسجيل الدخول
admin-crumb-requirements = متطلبات المصادقة الثنائية وتسجيل الدخول
admin-security-requirements-policies = سياسات مفاتيح المرور والجلسات
admin-secdash-lede = ما سجّله الخادم مؤخرًا. تفتح كل بطاقة صفحة تفاصيلها.
admin-secdash-updated = آخر تحديث { $time }
admin-secdash-refresh = تحديث
admin-secdash-on = مفعّل
admin-secdash-off = معطّل
admin-secdash-factors = اعتماد المصادقة الثنائية
admin-secdash-factors-none = لم يسجّل أي حساب بريد الدخول بعد
admin-secdash-factors-detail = مفتاح المرور { $passkey } · تطبيق المصادقة { $totp } · من أصل { $total } حسابًا
admin-secdash-factor-passkey = بمفتاح مرور
admin-secdash-factor-totp = بتطبيق مصادقة
admin-secdash-factor-both = بكليهما
admin-secdash-factor-none = بلا عامل ثانٍ
admin-secdash-factor-required =
    { $count ->
        [0] كل حساب يشمله متطلب لديه عامل ثانٍ.
        [zero] كل حساب يشمله متطلب لديه عامل ثانٍ.
        [one] حساب واحد بلا عامل ثانٍ مع أن متطلبًا يشمله. سيُطلب منه إضافة عامل عند تسجيل دخوله التالي.
        [two] حسابان بلا عامل ثانٍ مع أن متطلبًا يشملهما. سيُطلب منهما إضافة عامل عند تسجيل دخولهما التالي.
        [few] { $count } حسابات بلا عامل ثانٍ مع أن متطلبًا يشملها. سيُطلب منها إضافة عامل عند تسجيل دخولها التالي.
        [many] { $count } حسابًا بلا عامل ثانٍ مع أن متطلبًا يشملها. سيُطلب منها إضافة عامل عند تسجيل دخولها التالي.
       *[other] { $count } حساب بلا عامل ثانٍ مع أن متطلبًا يشملها. سيُطلب منها إضافة عامل عند تسجيل دخولها التالي.
    }
admin-secdash-factor-not-required = لا يوجد متطلب: العامل الثاني اختياري لكل الحسابات.
admin-secdash-admins-no-factor = مسؤولون بلا عامل ثانٍ
admin-secdash-stale-keys = مفاتيح API غير المستخدمة منذ 90 يومًا
admin-secdash-env-admin = تسجيل دخول مسؤول البيئة
admin-secdash-open-requirements = فتح المتطلبات
admin-secdash-failed-24h = محاولات الدخول الفاشلة، 24 ساعة
admin-secdash-failed-detail = { $blocked } محظورة · { $week } خلال 7 أيام
admin-secdash-open-auth-logs = فتح سجلات المصادقة
admin-secdash-signins = محاولات الدخول الفاشلة والمحظورة
admin-secdash-spark-24h = آخر 24 ساعة، لكل ساعة
admin-secdash-spark-7d = آخر 7 أيام، لكل يوم
admin-secdash-top-sources = أكثر المصادر، 7 أيام
admin-secdash-top-countries = أكثر البلدان، 7 أيام
admin-secdash-no-failures = لا شيء مسجّل.
admin-secdash-sources-masked = تُختصر العناوين إلى شبكتها. يرى المسؤولون القادرون على قراءة سجلات المصادقة العناوين كاملة.
admin-secdash-geoip-missing = لم تُحمَّل قاعدة بيانات البلدان، لذا لا يوجد بلد لمحاولات الدخول.
admin-secdash-protection = إجراءات حماية الطلبات، 24 ساعة
admin-secdash-protection-detail = { $observed } للمراقبة فقط · { $bans } حظر عناوين IP · { $locks } أقفال تسجيل دخول
admin-secdash-open-protection = فتح الحماية التكيفية
admin-secdash-locks = أقفال تسجيل الدخول المؤقتة
admin-secdash-locks-detail = { $admin } على وحدة تحكم المسؤول · { $bans } حظر عناوين IP
admin-secdash-open-locks = فتح أقفال تسجيل الدخول
admin-secdash-admin-sessions = جلسات المسؤولين
admin-secdash-admin-sessions-detail =
    { $admins ->
        [zero] لا مسؤول مسجّل الدخول
        [one] مسؤول واحد مسجّل الدخول
        [two] مسؤولان مسجّلا الدخول
        [few] { $admins } مسؤولين مسجّلي الدخول
        [many] { $admins } مسؤولًا مسجّلي الدخول
       *[other] { $admins } مسؤول مسجّلي الدخول
    }
admin-secdash-open-admins = فتح حسابات المسؤولين
admin-secdash-recent-admins = أحدث عمليات دخول المسؤولين
admin-secdash-no-admin-signins = لا عمليات دخول للمسؤولين مسجّلة.
admin-secdash-audit = أحداث الأمان الأخيرة
admin-secdash-no-audit = لا أحداث أمان مسجّلة.
admin-secdash-open-audit = فتح سجل التدقيق
admin-secdash-audit-setting-changed = تغيّر إعداد
admin-secdash-audit-twofa-policy-set = تغيّر متطلب المصادقة الثنائية
admin-secdash-audit-passkey-policy-refused = رفضت السياسة مفتاح مرور
admin-secdash-audit-step-up-refused = رُفض تأكيد الهوية
admin-secdash-audit-step-up-locked = قُفل تأكيد الهوية
admin-secdash-audit-step-up-required = طُلب تأكيد الهوية
admin-secdash-audit-step-up-granted = تم تأكيد الهوية
admin-secdash-audit-admin-console-path-changed = تغيّر عنوان وحدة التحكم
admin-secdash-audit-admin-console-path-applied = طُبّق عنوان وحدة التحكم
admin-secdash-audit-admin-console-path-generated = أُنشئ عنوان وحدة التحكم
admin-secdash-audit-protection-policy-changed = تغيّرت الحماية التكيفية
admin-secdash-posture = الوضع الأمني
admin-secdash-posture-ok = لا تحذيرات
admin-secdash-posture-warnings =
    { $count ->
        [zero] لا تحذيرات
        [one] تحذير واحد
        [two] تحذيران
        [few] { $count } تحذيرات
        [many] { $count } تحذيرًا
       *[other] { $count } تحذير
    }
admin-secdash-posture-detail = { $count } من فحوصات النشر
admin-secdash-open-deployment = فتح فحوصات النشر
admin-secdash-open-diagnostics = فتح التشخيص
admin-secdash-check-https = HTTPS
admin-secdash-check-hsts = HSTS (تبقى المتصفحات على HTTPS)
admin-secdash-check-cookies = ملفات تعريف الارتباط الآمنة
admin-secdash-check-csrf = فحوصات صارمة للطلبات عبر المواقع
admin-secdash-check-admin-factors = لكل مسؤول عامل ثانٍ
admin-secdash-check-geoip-ready = قاعدة بيانات البلدان محمّلة
admin-secdash-check-geoip-missing = لا قاعدة بيانات بلدان محمّلة
admin-secdash-check-analytics-on = وسم التحليلات مفعّل
admin-secdash-check-analytics-off = وسم التحليلات معطّل
admin-secdash-check-console-default = وحدة التحكم على عنوان /admin الافتراضي
admin-secdash-check-console-custom = وحدة التحكم على عنوان خاص بك
admin-secdash-status-pass = ناجح
admin-secdash-status-warning = تحذير
admin-secdash-status-info = للعلم
admin-protect-not-country = تعتمد هذه الحماية على حجم الطلبات والرفض المصنّف ومسارات الفحص المعروفة. عندما يكون وضع مسارات الفحص المعروفة في وضع الفرض (بصرف النظر عن الوضع التكيفي)، فإن طلب مسار فحص معروف مثل /.env أو /.git/config أو /wp-admin أو /cmd_sco يحظر مصدره فورًا؛ أما العناوين المجهولة العادية وحدها فلا تُحتسب. البلدان المعروضة للعلم فقط ولا تؤثر في هذه القرارات. للتحكم بحسب البلد أو الجهاز، راجع سياسة بلد تسجيل الدخول وأقفال تسجيل الدخول المؤقتة.
admin-protection-country = البلد
admin-protection-country-unknown = غير معروف
admin-protection-country-not-applicable = لا ينطبق
admin-protect-summary-title = ما يحدث اليوم
admin-protect-summary-budget = حصة الطلبات: { $mode }.
admin-protect-summary-budget-off = الطلبات غير محسوبة.
admin-protect-summary-budget-on = يمكن لعنوان غير مسجّل الدخول إرسال { $client } طلبًا في كل { $window }؛ ولصندوق بريد مسجّل الدخول { $account } وللمسؤول المسجّل { $admin }، من أي مكان يتصلان منه. تُحسب طلبات تسجيل الدخول دائمًا على العنوان. يُبطَّأ أول طلب يتجاوز الحصة حتى تنتهي النافذة. القيمة 0 تعني عدم وجود حصة لذلك النوع.
admin-protect-summary-unusual = الطلبات غير المعتادة: { $mode }.
admin-protect-summary-unusual-off = الطلبات غير المعتادة غير محسوبة.
admin-protect-summary-unusual-on = تُحتسب كغير معتادة: { $signals }. يبدأ الإجراء عند { $shortCount } طلبًا غير معتاد أو { $shortRatio }٪ من الطلبات خلال { $shortWindow }، أو عند { $longCount } أو { $longRatio }٪ خلال { $longWindow } (القيمة 0 تعطّل ذلك المحفّز).
admin-protect-summary-step = تُبطَّأ الطلبات غير المعتادة المتكررة ثم تُحظر.
admin-protect-summary-step-detail = عند بلوغ محفّز الطلبات المتكررة لأول مرة، تنتظر الطلبات { $throttle }. وإذا بُلغ مجددًا قبل مرور { $decay } بلا طلبات غير معتادة، تُرفض الطلبات لمدة { $block }. عندما يكون وضع مسارات الفحص المعروفة في وضع الفرض (بصرف النظر عن الوضع التكيفي)، تؤدي مسارات الفحص المعروفة إلى حظر من الطلب الأول لمدة { $block }؛ وتبقى استثناءات العملاء سارية. لا شيء دائم.
admin-protect-summary-observe = في وضع «المراقبة فقط»، يُسجَّل كل إجراء أعلاه في السجل أدناه دون إبطاء أي طلب أو رفضه. استخدمه لتجربة سياسة بأمان.
admin-protect-presets-title = القوالب الجاهزة
admin-protect-presets-help = ابدأ من قالب جاهز، وراجع ما يغيّره، ثم طبّقه. لا يغيّر القالب الاستثناءات ولا سلوك الإخفاق في التخزين أبدًا.
admin-protect-preset-relaxed = متساهل
admin-protect-preset-relaxed-help = يسجّل ما كان سيحدث دون إبطاء أحد، بحدود واسعة.
admin-protect-preset-balanced = متوازن
admin-protect-preset-balanced-help = يطبّق الحدود المضمّنة. يناسب معظم الخوادم.
admin-protect-preset-strict = صارم
admin-protect-preset-strict-help = حدود أقل وفترات حظر أطول. لخادم تحت الهجوم أو بعدد قليل من المستخدمين.
admin-protect-preset-same = القواعد الحالية تطابق هذا القالب بالفعل.
admin-protect-preset-diff = ما الذي يغيّره { $preset }
admin-protect-preset-apply =
    { $count ->
        [zero] لا تغييرات للتطبيق
        [one] تطبيق تغيير واحد
        [two] تطبيق تغييرين
        [few] تطبيق { $count } تغييرات
        [many] تطبيق { $count } تغييرًا
       *[other] تطبيق { $count } تغيير
    }
admin-protect-preset-applied = تم تطبيق { $preset }.
admin-protect-diff-rule = القاعدة
admin-protect-diff-now = الآن
admin-protect-diff-preset = القالب
admin-protect-readonly = يمكنك رؤية هذه القواعد لكن لا يمكنك تغييرها. تغييرها يتطلب صلاحية كتابة الإعدادات.
admin-protect-global-only = تسري هذه القواعد على الخادم كله؛ ولا يمكن ضبطها لكل نطاق.
admin-protect-saved =
    { $count ->
        [zero] لم تُحفظ قواعد.
        [one] تم حفظ القاعدة.
        [two] تم حفظ القاعدتين.
        [few] تم حفظ { $count } قواعد.
        [many] تم حفظ { $count } قاعدة.
       *[other] تم حفظ { $count } قاعدة.
    }

# -- Machine translation (2026-11): added to match en ---------------------
admin-protect-invalid-choice = اختر إحدى القيم المدرجة.
admin-protect-invalid-list = أدخل قيمة واحدة في كل سطر.
admin-protect-invalid-max-items = { $items } إدخالات كحد أقصى.
admin-protect-signal-normal = طلب عادي
admin-protect-signal-malformed = طلب مشوّه
admin-protect-signal-oversized = الطلب كبير جدًا
admin-protect-signal-credential-rejected = كلمة مرور أو مفتاح خاطئ
admin-protect-signal-permission-denied = تم رفض الإذن
admin-protect-signal-body-deadline = جسم الطلب بطيء جدًا
admin-protect-signal-admin-route-miss = عنوان مجهول لوحدة تحكم المسؤول
admin-protect-signal-probe-path = مسار فحص معروف
admin-protect-signal-bot-user-agent = User-Agent لروبوت معروف
admin-protection-source-ip = عنوان IP المصدر
admin-protection-last-source-ip = آخر عنوان IP مصدر
admin-protection-ip-unknown = عنوان IP غير معروف
admin-protect-group-budget = حصة الطلبات
admin-protect-group-budget-help = عدد ثابت من الطلبات في كل نافذة زمنية، يُحسب عبر جميع نسخ الخادم.
admin-protect-group-unusual = الطلبات غير المعتادة
admin-protect-group-unusual-help = تُحتسب الطلبات التي يرفضها الخادم لسبب واضح على نافذة قصيرة وأخرى طويلة. إذا كثرت أو ارتفعت نسبتها جدًا يبدأ إجراء.
admin-protect-group-actions = ما الذي يحدث
admin-protect-group-actions-help = مدة التبطيء والحظر، ومتى يبدأ العميل من جديد بسجل نظيف.
admin-protect-group-exceptions = الاستثناءات والإخفاقات
admin-protect-group-exceptions-help = من لا يُحتسب أبدًا، وما يُفعل إذا تعذّرت قراءة العدّادات.
admin-protect-rule-rate-mode = حصة الطلبات
admin-protect-rule-rate-mode-help = معطّل: لا يُحتسب شيء. المراقبة فقط: يُسجَّل تجاوز الحصة. فرض: يؤدي تجاوزها إلى إبطاء الطلبات بالرد «429 طلبات كثيرة جدًا».
admin-protect-rule-rate-mode-example = مع الفرض وحصة 600 في الدقيقة، ينتظر الطلب رقم 601 في الدقيقة حتى الدقيقة التالية.
admin-protect-rule-client-requests = الطلبات لكل عنوان (غير مسجّل الدخول)
admin-protect-rule-client-requests-help = عدد الطلبات التي يمكن لعنوان IP واحد إرسالها في كل نافذة وهو غير مسجّل الدخول، بما فيها محاولات تسجيل الدخول. الطلبات ذات الجلسة الصالحة تستخدم حصة صندوق البريد أو المسؤول بدلًا من ذلك. القيمة 0 تعطّل هذه الحصة.
admin-protect-rule-client-requests-example = 600 في الدقيقة أكثر بكثير مما تحتاجه صفحة تسجيل الدخول، بينما يُبطَّأ نص برمجي يرسل آلاف الطلبات المجهولة. لا يتأثر الموظفون المسجّلون خلف عنوان مكتب واحد.
admin-protect-rule-account-requests = الطلبات لكل صندوق بريد
admin-protect-rule-account-requests-help = عدد الطلبات التي يمكن لصندوق بريد واحد مسجّل الدخول إرسالها في كل نافذة، عبر كل جلساته وأجهزته وعناوينه. أبقِها أعلى من حصة العنوان. القيمة 0 تعطّل هذه الحصة.
admin-protect-rule-account-requests-example = 1800 في الدقيقة تتسع لبريد الويب وهاتف وتطبيق سطح مكتب تتزامن في آن واحد.
admin-protect-rule-admin-requests = الطلبات لكل مسؤول
admin-protect-rule-admin-requests-help = عدد الطلبات التي يمكن لمسؤول واحد مسجّل الدخول إرسالها في كل نافذة. أبقِها أعلى من حصة العنوان. القيمة 0 تعطّل هذه الحصة.
admin-protect-rule-admin-requests-example = 1200 في الدقيقة تتسع لصفحات وحدة التحكم المزدحمة مع الحد من جلسة مسؤول مسروقة.
admin-protect-rule-rate-window-secs = نافذة الحصة
admin-protect-rule-rate-window-secs-help = مدة كل نافذة حصة بالثواني. يبدأ العدّ من جديد مع بداية كل نافذة.
admin-protect-rule-rate-window-secs-example = 60 تعني «في الدقيقة».
admin-protect-rule-adaptive-mode = حماية الطلبات غير المعتادة
admin-protect-rule-adaptive-mode-help = إيقاف التشغيل: لا يتم احتساب شيء. المراقبة: تُسجَّل الإجراءات فقط. الإنفاذ: يبطئ العملاء الذين يرسلون طلبات غير معتادة كثيرة ويحظرهم مؤقتًا. لمسارات الفحص المعروفة وضع مستقل.
admin-protect-rule-adaptive-mode-example = استخدم «المراقبة فقط» لأسبوع، واقرأ السجل، ثم انتقل إلى «فرض».
admin-protect-rule-signals = ما يُعدّ غير معتاد
admin-protect-rule-signals-help = تتحكم هذه الخيارات في أدلة الطلبات المتكررة. تؤدي مسارات الفحص المعروفة إلى حظر فوري بمعزل عن هذه الخيارات والعتبات والوضع التكيفي عندما يكون وضعها الخاص في وضع الفرض. لا تُحتسب أبدًا إجابات «غير موجود» العادية ولا رفض الخادم المشغول ولا أسماء المتصفحات.
admin-protect-rule-signals-example = احتساب كلمات المرور الخاطئة يكشف تخمين كلمات المرور؛ واحتساب عناوين وحدة التحكم المجهولة يكشف أدوات الفحص التي تبحث عن وحدة التحكم.
admin-protect-rule-adaptive-clients = العدّ لكل عميل
admin-protect-rule-adaptive-clients-help = عدّ الطلبات غير المعتادة لكل عنوان IP.
admin-protect-rule-adaptive-clients-example = تُبطَّأ أداة فحص تجرّب عناوين كثيرة من عنوان IP واحد.
admin-protect-rule-adaptive-accounts = العدّ لكل صندوق بريد
admin-protect-rule-adaptive-accounts-help = عدّ الطلبات غير المعتادة لكل صندوق بريد مسجّل الدخول، من أي عنوان.
admin-protect-rule-adaptive-accounts-example = يُبطَّأ صندوق بريد ترسل جلسته طلبات مشوّهة من عناوين كثيرة.
admin-protect-rule-adaptive-admins = العدّ لكل مسؤول
admin-protect-rule-adaptive-admins-help = عدّ الطلبات غير المعتادة لكل مسؤول مسجّل الدخول.
admin-protect-rule-adaptive-admins-example = تُبطَّأ جلسة مسؤول تواصل الاصطدام بصفحات مرفوضة.
admin-protect-rule-short-window-secs = النافذة القصيرة
admin-protect-rule-short-window-secs-help = الفترة الأخيرة التي تُحتسب فيها دفعات الطلبات، بالثواني.
admin-protect-rule-short-window-secs-example = 300 تنظر في آخر 5 دقائق.
admin-protect-rule-short-absolute-anomalies = الطلبات غير المعتادة في النافذة القصيرة
admin-protect-rule-short-absolute-anomalies-help = يُتخذ إجراء عند وصول هذا العدد من الطلبات غير المعتادة خلال النافذة القصيرة، مهما بلغ عدد الطلبات العادية المصاحبة لها. القيمة 0 تعطّل هذا المحفّز.
admin-protect-rule-short-absolute-anomalies-example = 20 كلمة مرور خاطئة في 5 دقائق من عنوان واحد تبدأ تبطيئًا.
admin-protect-rule-short-ratio-percent = نسبة الطلبات غير المعتادة، النافذة القصيرة
admin-protect-rule-short-ratio-percent-help = يُتخذ إجراء عندما تبلغ الطلبات غير المعتادة هذه النسبة من كل الطلبات في النافذة القصيرة، متى توفّر عدد كافٍ من الطلبات للحكم. القيمة 0 تعطّل هذا المحفّز.
admin-protect-rule-short-ratio-percent-example = عند 50٪، يُبطَّأ عميل يُرفض نصف طلباته.
admin-protect-rule-short-minimum-samples = الطلبات اللازمة للحكم على النسبة، النافذة القصيرة
admin-protect-rule-short-minimum-samples-help = تنتظر قاعدة النسبة حتى يُرصد هذا العدد على الأقل من الطلبات في النافذة القصيرة.
admin-protect-rule-short-minimum-samples-example = مع 30، لا يكفي رفض طلب واحد من اثنين لاتخاذ إجراء.
admin-protect-rule-long-window-secs = النافذة الطويلة
admin-protect-rule-long-window-secs-help = الفترة الأطول التي تُحتسب فيها المحاولات البطيئة الصبورة، بالثواني.
admin-protect-rule-long-window-secs-example = 604800 تنظر في آخر 7 أيام.
admin-protect-rule-long-absolute-anomalies = الطلبات غير المعتادة في النافذة الطويلة
admin-protect-rule-long-absolute-anomalies-help = يُتخذ إجراء عند تراكم هذا العدد من الطلبات غير المعتادة خلال النافذة الطويلة. القيمة 0 تعطّل هذا المحفّز.
admin-protect-rule-long-absolute-anomalies-example = 100 كلمة مرور خاطئة خلال أسبوع تكشف من يجرّب بضع كلمات مرور كل ساعة.
admin-protect-rule-long-ratio-percent = نسبة الطلبات غير المعتادة، النافذة الطويلة
admin-protect-rule-long-ratio-percent-help = يُتخذ إجراء عندما تبلغ الطلبات غير المعتادة هذه النسبة من كل الطلبات في النافذة الطويلة، متى توفّر عدد كافٍ للحكم. القيمة 0 تعطّل هذا المحفّز.
admin-protect-rule-long-ratio-percent-example = عند 25٪، يُبطَّأ عميل رُفض طلب من كل أربعة من طلباته خلال الأسبوع.
admin-protect-rule-long-minimum-samples = الطلبات اللازمة للحكم على النسبة، النافذة الطويلة
admin-protect-rule-long-minimum-samples-help = تنتظر قاعدة النسبة حتى يُرصد هذا العدد على الأقل من الطلبات في النافذة الطويلة.
admin-protect-rule-long-minimum-samples-example = مع 100، لا يُحكم أبدًا على نسبة عميل لم يرسل سوى طلبات قليلة.
admin-protect-rule-normal-cap-per-bucket = حد الطلبات العادية المحتسبة
admin-protect-rule-normal-cap-per-bucket-help = يحدّ من عدد الطلبات العادية المحتسبة في كل جزء من النافذة، فلا يستطيع سيل من الطلبات الصالحة إخفاء الطلبات غير المعتادة.
admin-protect-rule-normal-cap-per-bucket-example = مع 1000، لا يخفف إرسال آلاف الطلبات الصالحة نسبة الطلبات المرفوضة.
admin-protect-rule-throttle-secs = التبطيء
admin-protect-rule-throttle-secs-help = مدة انتظار الطلبات عند بلوغ المحفّز لأول مرة، بالثواني.
admin-protect-rule-throttle-secs-example = 3 تجعل كل طلب ينتظر 3 ثوانٍ: بالكاد يلاحظها شخص، لكنها مكلفة لنص برمجي.
admin-protect-rule-block-secs = الحظر
admin-protect-rule-block-secs-help = مدة رفض الطلبات عند بلوغ المحفّز مجددًا قبل أن يصبح السجل نظيفًا، بالثواني.
admin-protect-rule-block-secs-example = 300 ترفض الطلبات لمدة 5 دقائق ثم تسمح بها مجددًا.
admin-protect-rule-decay-secs = سجل نظيف بعد
admin-protect-rule-decay-secs-help = بعد هذا العدد من الثواني بلا طلبات غير معتادة، يُعامل المحفّز التالي كأنه الأول من جديد (تبطيء لا حظر).
admin-protect-rule-decay-secs-example = 86400 تصفح بعد يوم هادئ واحد.
admin-protect-rule-exempt-clients = العناوين المستثناة
admin-protect-rule-exempt-clients-help = عناوين IP أو شبكات لا تُحتسب أبدًا لكل عميل. تظل حدود صندوق البريد والمسؤول سارية. واحد في كل سطر.
admin-protect-rule-exempt-clients-example = 203.0.113.0/24 لمكتب يتشارك كل موظفيه عنوانًا واحدًا.
admin-protect-rule-exempt-accounts = صناديق البريد المستثناة
admin-protect-rule-exempt-accounts-help = معرّفات حسابات صناديق البريد التي لا تُحتسب أبدًا لكل صندوق. يظل عنوان عميلها محتسبًا. واحد في كل سطر.
admin-protect-rule-exempt-accounts-example = معرّف صندوق بريد مراقبة يسجّل الدخول كل دقيقة.
admin-protect-rule-exempt-admins = المسؤولون المستثنون
admin-protect-rule-exempt-admins-help = معرّفات المسؤولين التي لا تُحتسب أبدًا لكل مسؤول. تظل أقفال تسجيل الدخول وحدود الجلسات سارية. واحد في كل سطر.
admin-protect-rule-exempt-admins-example = معرّف حساب أتمتة يستدعي API المسؤول كثيرًا.
admin-protect-rule-storage-failure = إذا تعذّرت قراءة العدّادات
admin-protect-rule-storage-failure-help = ما يُفعل عندما يتعذّر فحص حد مفروض لأن قاعدة البيانات غير متاحة.
admin-protect-rule-storage-failure-example = «رفض الطلب» أكثر أمانًا؛ و«السماح بمرور الطلب» يُبقي البريد يعمل أثناء مشكلة في قاعدة البيانات.
admin-protect-sim-title = ماذا سيحدث؟
admin-protect-sim-help = صِف طلبًا تجريبيًا لترى ما ستقرره القواعد وأي قاعدة تقرره. لا يُخزَّن شيء ولا يتغيّر أي عدّاد.
admin-protect-sim-kind = من يرسله
admin-protect-sim-kind-client = عميل (عنوان IP)
admin-protect-sim-kind-account = صندوق بريد مسجّل الدخول
admin-protect-sim-kind-admin = مسؤول مسجّل الدخول
admin-protect-sim-ip = عنوان IP (اختياري)
admin-protect-sim-id = المعرّف (اختياري)
admin-protect-sim-signal = ماهية الطلب
admin-protect-sim-requests = الطلبات في نافذة الحصة الحالية، بما فيها هذا الطلب
admin-protect-sim-short-bad = الطلبات غير المعتادة الموجودة في النافذة القصيرة
admin-protect-sim-short-good = الطلبات العادية الموجودة في النافذة القصيرة
admin-protect-sim-long-bad = الطلبات غير المعتادة الموجودة في النافذة الطويلة
admin-protect-sim-long-good = الطلبات العادية الموجودة في النافذة الطويلة
admin-protect-sim-throttled = سبق تبطيئه مؤخرًا
admin-protect-sim-use-draft = استخدام تغييراتي غير المحفوظة والقالب المحدد
admin-protect-sim-run = فحص
admin-protect-sim-off = مسموح: كلتا الحمايتين معطّلتان.
admin-protect-sim-exempt = مسموح: هذا المرسل مستثنى أو غير محتسب.
admin-protect-sim-allow = مسموح: لا تنطبق أي قاعدة.
admin-protect-sim-enforced = { $action } لمدة { $duration }، بسبب: { $rule }.
admin-protect-sim-observed = سيكون { $action } لمدة { $duration } بسبب: { $rule }. المراقبة فقط: يُسجَّل ولا يُطبَّق.
admin-protect-sim-action-throttle = مُبطَّأ
admin-protect-sim-action-block = محظور
admin-protect-sim-not-counted = هذا النوع من الطلبات لا يُحتسب غير معتاد وفق القواعد الحالية.
admin-protect-sim-rules = القواعد المفحوصة
admin-protect-sim-value = هذه العينة
admin-protect-sim-threshold = الحد
admin-protect-sim-outcome = النتيجة
admin-protect-sim-fired = تم بلوغها
admin-protect-sim-not-fired = لم تُبلغ
admin-protect-sim-rule-off = معطّلة
admin-protect-decision-request-rate = تجاوز حصة الطلبات: { $requests } طلبًا في { $window }. تبطيء لمدة { $duration }.
admin-protect-decision-short-absolute = { $bad } طلبًا غير معتاد في { $window } (الأخير: { $signal }). إجراء لمدة { $duration }.
admin-protect-decision-short-ratio = كان { $bad } من أصل { $total } طلبًا في { $window } غير معتاد (الأخير: { $signal }). إجراء لمدة { $duration }.
admin-protect-decision-long-absolute = { $bad } طلبًا غير معتاد في { $window } (الأخير: { $signal }). إجراء لمدة { $duration }.
admin-protect-decision-long-ratio = كان { $bad } من أصل { $total } طلبًا في { $window } غير معتاد (الأخير: { $signal }). إجراء لمدة { $duration }.
admin-protect-decision-probe-path = مسار فحص معروف في الطلب الأول؛ حظر مؤقت لمدة { $duration }.
admin-protection-reason-probe-path = مسار فحص معروف (الطلب الأول)
admin-protect-decision-bot-user-agent = User-Agent لروبوت معروف في الطلب الأول؛ حظر مؤقت لمدة { $duration }.
admin-protection-reason-bot-user-agent = User-Agent لروبوت معروف (الطلب الأول)
admin-security-tab-geoip = قاعدة بيانات البلدان
admin-obs-geo-open-database = فتح صفحة قاعدة بيانات البلدان
admin-secdash-admin-probe = عمليات حظر الفحص
admin-secdash-admin-probe-off = معطّل
admin-secdash-admin-probe-detail = { $day } في 24 ساعة · { $refused } طلبًا مرفوضًا
admin-secdash-open-admin-probe = فتح الحماية من الفحص
admin-probe-title = الحماية من الفحص
admin-probe-intro = يكتشف مجلدات وموارد أنظمة إدارة المحتوى ومثبتات بريد الويب ووحدات تحكم الخادم والملفات الحساسة، إضافة إلى محاولات اكتشاف لوحة التحكم وتسجيل دخول المسؤول المرفوضة. تحظر سياسة مستقلة مسارات الفحص المعروفة من أول طلب. تسمح قواعد النقاط أدناه بهامش لبعض الإخفاقات الأخرى.
admin-probe-mail-app-warning = يرفض الحظر كل طلب من ذلك العنوان، بما فيه تطبيق البريد. إذا كان موظفوك يتشاركون عنوانًا واحدًا (مكتب أو VPN أو مشغّل هاتف)، فأضف تلك الشبكة إلى «الشبكات التي لا تُحظر أبدًا» حتى لا تتسبب أداة فحص واحدة أو إشارة مرجعية خاطئة في منع الجميع.
admin-probe-summary-on = مفعّل.
admin-probe-summary-off = معطّل: لا تُحتسب المحاولات الفاشلة ولا يُحظر شيء.
admin-probe-summary-grace = فترة السماح: يُتغاضى عن { $grace } محاولة فاشلة لكل { $window }.
admin-probe-summary-tarpit = بعد ذلك يُرد على كل محاولة فاشلة بعد { $delay }؛ وتبدأ { $after } محاولات فاشلة أخرى حظرًا.

# -- Machine translation (2026-11): added to match en ---------------------
admin-probe-summary-block = يستمر الحظر الأول { $first }؛ والحظر الذي يبدأ خلال { $repeat } من سابقه يتضاعف حتى { $max }. يتلقى المصدر المحظور الحالة { $status } لكل مسار.
admin-probe-summary-allowlist =
    { $count ->
        [0] لا شبكات مستثناة.
        [zero] لا شبكات مستثناة.
        [one] شبكة واحدة لا تُحتسب ولا تُحظر أبدًا.
        [two] شبكتان لا تُحتسبان ولا تُحظران أبدًا.
        [few] { $count } شبكات لا تُحتسب ولا تُحظر أبدًا.
        [many] { $count } شبكة لا تُحتسب ولا تُحظر أبدًا.
       *[other] { $count } شبكة لا تُحتسب ولا تُحظر أبدًا.
    }
admin-probe-stat-active = المحظور الآن
admin-probe-stat-24h = الحظر، 24 ساعة
admin-probe-stat-total = الحظر منذ البدء
admin-probe-stat-refused = الطلبات المرفوضة
admin-probe-stat-tarpitted = الطلبات المُبطَّأة
admin-probe-stat-cleared = رُفع بتسجيل الدخول
admin-probe-stat-scope = محتسب على هذا الخادم منذ { $since }؛ يجري تتبّع { $tracked } من أصل { $capacity } مصدرًا. تصل التغييرات إلى كل خادم خلال { $seconds } ثانية.
admin-probe-trust-table = المصادر المعروفة (مستويات الثقة): { $entries } محفوظ، و{ $restored } استُعيد عند البدء، وآخر حفظ { $saved }. الحفظ { $persist }.
admin-probe-trust-table-on = مفعّل
admin-probe-trust-table-off = معطّل
admin-probe-blocks-title = المحظور الآن
admin-probe-blocks-empty = لا مصدر محظور.
admin-probe-offenders-title = أكثر المخالفين
admin-probe-offenders-empty = لا محاولات فاشلة مسجّلة.
admin-probe-col-source = المصدر
admin-probe-col-until = محظور حتى
admin-probe-col-strikes = مرات الحظر حتى الآن
admin-probe-col-last = آخر محاولة فاشلة
admin-probe-col-reason = السبب
admin-probe-col-actions = الإجراءات
admin-probe-col-score = الدرجة
admin-probe-col-misses = المحاولات الفاشلة
admin-probe-col-state = الحالة
admin-probe-score = { $score } (سماح { $grace })
admin-probe-state-blocked = محظور
admin-probe-state-watched = تحت المراقبة، آخر ظهور { $last }
admin-probe-unblock = رفع الحظر
admin-probe-unblock-target = رفع الحظر عن { $source }
admin-probe-unblock-body = تُقبل الطلبات من هذا المصدر مجددًا فورًا. يبقى عدد مرات حظره محفوظًا، فيكون الحظر المتكرر أطول.
admin-probe-unblocked = تم رفع الحظر عن { $source }.
admin-probe-settings-title = الإعدادات
admin-probe-readonly = يمكنك رؤية هذه الإعدادات لكن لا يمكنك تغييرها. تغييرها يتطلب صلاحية إدارة حظر عناوين IP.
admin-probe-saved = تم حفظ { $setting }.
admin-probe-default = الافتراضي: { $value }
admin-probe-allowlist-example = 203.0.113.0/24 للمكتب، و2001:db8:42::/48 لـ VPN.
admin-probe-value-429 = 429 طلبات كثيرة جدًا
admin-probe-value-403 = 403 محظور
admin-probe-value-masked = الشبكة فقط (/24، /48)
admin-probe-value-full = العنوان الكامل
admin-probe-signal-probe-path = مسار فحص معروف
admin-probe-signal-slug-guess = تخمين لعنوان وحدة التحكم
admin-probe-signal-admin-signin-failed = فشل تسجيل دخول المسؤول
admin-probe-signal-admin-unauthenticated = طلب مسؤول بلا جلسة
admin-probe-invalid-whole = أدخل عددًا صحيحًا.
admin-probe-invalid-min = أصغر قيمة مسموح بها هي { $min }.
admin-probe-invalid-max = أكبر قيمة مسموح بها هي { $max }.
admin-probe-invalid-block-order = يجب ألا تقل أطول مدة حظر عن مدة الحظر الأول.
admin-probe-invalid-items = { $items } إدخالات كحد أقصى.
admin-probe-invalid-path = يبدأ كل مسار بـ /.
admin-protect-group-user-agent = المتصفحات وزواحف الويب
admin-protect-group-user-agent-help = مفعّل افتراضيًا: ترويسات الروبوتات المعروفة المحددة تؤدي إلى حظر مؤقت عند الطلب الأول. الترويسات المفقودة أو غير المألوفة تبقى خاضعة لحصص الطلبات. ادعاءات الترويسة غير موثّقة ويمكن انتحالها. تبقى أوضاع الحماية الحالية مستقلة.
admin-protect-rule-user-agent-mode = حماية User-Agent
admin-protect-rule-user-agent-mode-help = «فرض» مفعّل افتراضيًا. تُحظر الروبوتات المعروفة المحددة فورًا عند تفعيل حظر الروبوتات في الطلب الأول؛ وتستخدم الفئات المحددة الأخرى الحصص. هذا الوضع مستقل عن وضعي حصة الطلبات والطلبات غير المعتادة.
admin-protect-rule-user-agent-mode-example = «فرض» يحظر ترويسات الروبوتات المحددة ويبطّئ التجاوز المتكرر؛ و«المراقبة فقط» تسجّل القرارات دون فرضها.
admin-protect-rule-user-agent-block-bots = حظر الروبوتات المعروفة عند الطلب الأول
admin-protect-rule-user-agent-block-bots-help = مفعّل افتراضيًا. في وضع «فرض»، تؤدي ترويسات روبوتات البحث والذكاء الاصطناعي والأتمتة والروبوتات المخصصة المحددة إلى حظر مؤقت بالحالة HTTP 429 عند الطلب الأول. «المراقبة فقط» تسجّل القرار فقط. تبقى الترويسات المفقودة وغير الشائعة خاضعة للحصص؛ وتعطيل هذا الخيار يعيد الحصص لترويسات الروبوتات أيضًا. يظل النطاق والاستثناءات سارية.
admin-protect-rule-user-agent-block-bots-example = يُحظر أول طلب من Googlebot محدد؛ عطّل هذا الخيار لاستخدام حصة طلباته بدلًا من ذلك.
admin-protect-rule-user-agent-categories = الفئات المراد عدّها
admin-protect-rule-user-agent-categories-help = الأسماء ادعاءات من ترويسة الطلب، وليست هويات زواحف موثّقة. لا تتسبب ترويسة غير شائعة أو مفقودة وحدها في حظر فوري.
admin-protect-rule-user-agent-categories-example = تفعيل زواحف تدريب الذكاء الاصطناعي مع استبعاد جلب الذكاء الاصطناعي الذي يطلقه المستخدم.
admin-protect-rule-user-agent-weak-requests = حصة الطلبات المفقودة وغير الشائعة والآلية
admin-protect-rule-user-agent-weak-requests-help = أقصى عدد من الطلبات في النافذة المضبوطة للترويسات المفقودة أو غير الشائعة قبل تبطيء هذا المصدر. تستخدم فئات الأتمتة والفئات المخصصة هذه الحصة عندما يكون حظر الروبوتات في الطلب الأول معطّلًا.
admin-protect-rule-user-agent-weak-requests-example = 600 طلب في الدقيقة.
admin-protect-rule-user-agent-crawler-requests = حصة طلبات الزواحف
admin-protect-rule-user-agent-crawler-requests-help = أقصى عدد من الطلبات لفئات زواحف البحث والذكاء الاصطناعي في النافذة المضبوطة عندما يكون حظر الروبوتات في الطلب الأول معطّلًا.
admin-protect-rule-user-agent-crawler-requests-example = 300 طلب في الدقيقة.
admin-protect-rule-user-agent-window-secs = نافذة عدّ User-Agent
admin-protect-rule-user-agent-window-secs-help = المدة التي تتراكم فيها أعداد طلبات الفئات.
admin-protect-rule-user-agent-window-secs-example = 60 ثانية.
admin-protect-rule-user-agent-max-action = أقوى إجراء لـ User-Agent
admin-protect-rule-user-agent-max-action-help = يحدّ من التصعيد عند وجود أدلة ضعيفة أو طلبات متكررة. لا يحدّ هذا السقف من حظر الروبوتات في الطلب الأول. استنفاد حصة الطلبات يؤدي دائمًا إلى تبطيء مؤقت.
admin-protect-rule-user-agent-max-action-example = لا تؤدي الحالات الشاذة المتكررة إلا إلى تبطيء الطلبات افتراضيًا؛ وتُحظر الروبوتات المعروفة المحددة بشكل منفصل.
admin-protect-rule-user-agent-scope = الطلبات المشمولة
admin-protect-rule-user-agent-scope-help = «مجهول» يسري قبل تسجيل الدخول؛ و«الكل» يشمل الطلبات الموثّقة أيضًا.
admin-protect-rule-user-agent-scope-example = إبقاء القرّاء المسجّلين الدخول خارج عدّ الزواحف.
admin-protect-rule-user-agent-adaptive = الدمج مع الطلبات غير المعتادة المتكررة
admin-protect-rule-user-agent-adaptive-help = يدمج الطلبات المتكررة مع إشارات الشذوذ المصنّفة ونوافذها الحالية. الترويسات المفقودة أو غير المألوفة ليست شذوذًا بحد ذاتها. حظر الروبوتات في الطلب الأول مستقل عن هذا المفتاح.
admin-protect-rule-user-agent-adaptive-example = قد تتصاعد الطلبات المشوّهة المتكررة؛ أما اسم متصفح غير مألوف وحده فلا.
admin-protect-rule-user-agent-patterns = أنماط User-Agent إضافية
admin-protect-rule-user-agent-patterns-help = تعابير نمطية، واحد في كل سطر؛ 32 نمطًا كحد أقصى بطول 256 حرفًا. تُحتسب كأتمتة مخصصة.
admin-protect-rule-user-agent-patterns-example = مثال بوت / [0-9]{ "{" }2,4{ "}" }
admin-protect-rule-user-agent-exceptions = استثناءات User-Agent
admin-protect-rule-user-agent-exceptions-help = تعابير نمطية، واحد في كل سطر. تستثني هذه حماية User-Agent فقط؛ وتبقى الحصص الأخرى والفحوصات التكيفية سارية.
admin-protect-rule-user-agent-exceptions-example = الـمراقبة الداخلية
admin-protect-ua-category-missing = ترويسة مفقودة
admin-protect-ua-category-uncommon = متصفح أو عميل غير شائع
admin-protect-ua-category-automation = الأتمتة والأنماط المخصصة
admin-protect-ua-category-search = محركات البحث
admin-protect-ua-category-ai-training = زواحف تدريب الذكاء الاصطناعي
admin-protect-ua-category-ai-search = زواحف بحث الذكاء الاصطناعي
admin-protect-ua-category-ai-user = جلب الذكاء الاصطناعي الذي يطلقه المستخدم
admin-protect-value-throttle = تبطيء
admin-client-access-title = وصول العملاء
admin-client-access-help = يمكنك اشتراط عنوان دخول خاص أو مفتاح مشترك مسبقًا أو كليهما قبل فتح عميل البريد. كلا الضبطين معطّل افتراضيًا.
admin-client-access-scope = تشمل هذه الضوابط عميل البريد وتسجيل الدخول إلى البريد وJMAP. يظل استرداد المسؤول متاحًا. تحتفظ التكاملات المنفصلة بمصادقتها الخاصة.
admin-client-access-entry = مدخل العميل الحالي:
admin-client-access-slug-enable = اشتراط عنوان خاص للعميل
admin-client-access-slug = جزء عنوان العميل
admin-client-access-slug-help = استخدم من 4 إلى 64 حرفًا صغيرًا أو رقمًا أو شرطة، على أن يبدأ وينتهي بحرف أو رقم. لا تضمّن شرطات مائلة. يرفض الخادم المسارات المحجوزة. أبقِ هذا العنوان خاصًا.
admin-client-access-psk-enable = اشتراط مفتاح مشترك مسبقًا
admin-client-access-psk-stored = يوجد مفتاح مشترك مسبقًا محفوظ. لا تُعاد قيمته أبدًا.
admin-client-access-psk-empty = لا يوجد مفتاح مشترك مسبقًا محفوظ.
admin-client-access-psk = مفتاح مشترك مسبقًا جديد
admin-client-access-psk-help = استخدم من 16 إلى 256 بايتًا بترميز UTF-8. تُحفظ المسافات. اتركه فارغًا للإبقاء على المفتاح المحفوظ. لا يحل مفتاح الدخول هذا محل كلمات مرور الحسابات.
admin-client-access-psk-clear = نسيان المفتاح المشترك مسبقًا المحفوظ
admin-client-access-hours = مدة صلاحية منح وصول العملاء (بالساعات)
admin-client-access-revoke = يؤدي تغيير العنوان أو متطلبات الوصول إلى إبطال الأذونات الحالية. استخدم العنوان الحالي وافتح القفل مجددًا إذا كان المفتاح مطلوبًا.
admin-client-access-readonly = يمكنك عرض هذه السياسة لكن لا يمكنك تغييرها.
admin-client-access-save = حفظ وصول العملاء
admin-client-access-reload = إعادة تحميل السياسة المحفوظة
admin-client-access-saving = جارٍ حفظ وصول العملاء…
admin-client-access-saved = تم حفظ وصول العملاء.
admin-client-rotation-title = تدوير العنوان تلقائيًا
admin-client-rotation-enable = تغيير عنوان العميل وفق جدول زمني
admin-client-rotation-help = يتوقف العنوان السابق عن العمل عند استبداله.
admin-client-rotation-needs-slug = فعّل عنوان العميل الخاص لحفظ هذا الجدول.
admin-client-rotation-needs-public-url = اضبط عنوان URL العام للخادم قبل تفعيل هذا الجدول.
admin-client-rotation-period = التدوير كل
admin-client-rotation-unit = وحدة الوقت
admin-client-rotation-unit-hours = ساعات
admin-client-rotation-unit-days = أيام
admin-client-rotation-delivery = تسليم العنوان الجديد عبر
admin-client-rotation-delivery-email = البريد الإلكتروني
admin-client-rotation-delivery-file = ملف خاص على الخادم
admin-client-rotation-recipient = عنوان البريد الإلكتروني للمستلم
admin-client-rotation-file-help = يكتب الخادم العنوان الكامل في ملفه الخاص المحدد.
admin-client-rotation-file-unavailable = اضبط ملف إخراج خاصًا على الخادم لاستخدام هذا الخيار.
admin-client-rotation-email-unavailable = اضبط البريد الإلكتروني الصادر للامتثال لاستخدام هذا الخيار.
admin-client-rotation-next = موعد التدوير التالي: { $time }.
admin-client-rotation-pending = يُكمل الخادم تسليم العنوان الجديد.
admin-protect-value-block = حظر
admin-protect-value-anonymous = الطلبات المجهولة
admin-protect-value-all = كل الطلبات
admin-protect-ua-category-custom = أتمتة مخصصة
admin-protect-sim-ua-result = تصنيف ترويسة غير موثّقة: { $category }.
admin-protect-sim-ua-exempt = مستثنى من حماية User-Agent فقط.
admin-protection-kind-ua-missing = ترويسة مفقودة
admin-protection-kind-ua-uncommon = عميل غير شائع
admin-protection-kind-ua-automation = أتمتة
admin-protection-kind-ua-search = زاحف بحث
admin-protection-kind-ua-ai-training = زاحف تدريب الذكاء الاصطناعي
admin-protection-kind-ua-ai-search = زاحف بحث الذكاء الاصطناعي
admin-protection-kind-ua-ai-user = جلب ذكاء اصطناعي يطلقه المستخدم
admin-protection-kind-ua-custom = أتمتة مخصصة
admin-protect-sim-ua-enable = اختبار حماية User-Agent
admin-protect-sim-ua = ترويسة User-Agent
admin-protect-sim-ua-help = اترك الترويسة فارغة لاختبار ترويسة مفقودة. «عميل» يعني مجهولًا؛ و«حساب» أو «مسؤول» يعني مسجّل الدخول. أسماء الترويسات ادعاءات غير موثّقة.
admin-secdash-audit-actor = المنفّذ
admin-secdash-audit-target = الحساب أو الإعداد المتأثر
admin-secdash-audit-unknown = منفّذ غير معروف
admin-probe-reason-geo = اكتشاف المسؤول من بلد غير معروف
admin-session-watch-title = مراقبة الجلسات
admin-session-watch-note = للقراءة فقط. تتبّع رش كلمات المرور، والكشف عن الارتفاعات على مستوى النسخة، وربط الجلسات، والكشف عن سرقة الجلسات، وتنبيهات تغيّر البلد. الإعدادات ضمن الإعدادات ثم الأمان.
admin-session-watch-error = تعذّر تحميل مراقبة الجلسات.
admin-session-watch-on = مفعّل
admin-session-watch-off = معطّل
admin-session-watch-spike = الكشف عن الارتفاعات على مستوى النسخة
admin-session-watch-heightened = الوضع المشدّد حتى { $until }.
admin-session-watch-normal = الوضع العادي.
admin-session-watch-spike-off = الكشف عن الارتفاعات معطّل.
admin-session-watch-warm = اكتمل تسخين خط الأساس.
admin-session-watch-warming = خط الأساس قيد التسخين: رُصدت { $done } من أصل { $total } فترات، ولا فرض بعد.
admin-session-watch-metric = المقياس
admin-session-watch-current = الحالي
admin-session-watch-baseline = خط الأساس
admin-session-watch-floor = الحد الأدنى
admin-session-watch-spray = رش كلمات المرور
admin-session-watch-spray-line = يجري تتبّع { $tracked } من المصادر، منها { $atChallenge } عند خطوة التحدي أو أعلى. العتبات في { $window } ث: التحدي عند { $challenge } من أسماء المستخدمين، والتبطيء عند { $pace }، والقفل عند { $lock }.
admin-session-watch-spray-off = تتبّع الرش معطّل.
admin-session-watch-policy = السياسة
admin-session-watch-binding = ربط الجلسة { $state }: الصرامة { $strictness }، بريد الويب { $webmail }، المسؤول { $admin }، السمات { $attributes }.
admin-session-watch-theft = الكشف عن السرقة { $state }: الحد الأدنى لوقت التنقل { $travel } ث، الاستخدام المتزامن { $concurrent }، بريد الويب { $webmail }، المسؤول { $admin }.
admin-session-watch-country = تنبيه تغيّر البلد { $state }: كتم المستخدم { $mute }، فترة التهدئة { $cooldown } ث، البريد الإلكتروني { $email }.
admin-session-watch-recent = أحدث التنبيهات
admin-session-watch-recent-empty = لا تنبيهات حديثة.
admin-session-watch-time = الوقت
admin-session-watch-kind = النوع
admin-session-watch-countries = البلدان
admin-session-watch-session = الجلسة
admin-session-watch-action = الإجراء
admin-session-watch-surface = الواجهة
admin-session-watch-caveat = قد يكون الكشف عن البلد غير دقيق؛ يمكن أن تتسبب شبكات VPN والشبكات الخلوية في تغيّرات زائفة.
admin-session-watch-loading = جارٍ تحميل مراقبة الجلسات.
admin-session-watch-ready = جاهز
admin-session-watch-warming-value = قيد التسخين
admin-session-watch-spike-help = يقارن إخفاقات تسجيل الدخول الآن بخط أساس هذه النسخة. يشدّد الوضع المشدّد حماية تسجيل الدخول حتى يزول الارتفاع.
admin-session-watch-baseline-help = الشكل المعتاد لهذه النسخة، يُتعلَّم بمرور الوقت. لا يتصرف الكشف عن الارتفاعات قبل اكتمال التسخين.
admin-session-watch-floor-help = أدنى قيمة تُعدّ ارتفاعًا، حتى لا تطلق النسخ الهادئة إنذارًا بسبب أرقام صغيرة.
admin-session-watch-tile-sources = المصادر المتتبَّعة
admin-session-watch-tile-sources-help = عناوين متمايزة لها إخفاقات تسجيل دخول حديثة.
admin-session-watch-tile-challenged = عند خطوة التحدي أو أعلى
admin-session-watch-tile-challenged-help = مصادر جرّبت أسماء مستخدمين كافية لتُتحدّى أو تُبطَّأ أو تُقفل.
admin-session-watch-tile-alerts = أحدث التنبيهات
admin-session-watch-metrics = مقاييس الارتفاع
admin-session-watch-over-floor = عند الحد الأدنى أو أعلى
admin-session-watch-metric-failures = محاولات الدخول الفاشلة
admin-session-watch-metric-sources = المصادر الفاشلة
admin-session-watch-metric-usernames = أسماء المستخدمين المجرَّبة
admin-session-watch-metric-failureRatio = نسبة الفشل
admin-session-watch-metric-distributedSources = المصادر الموزّعة
admin-session-watch-metric-help-failures = محاولات الدخول الفاشلة في الفترة الزمنية الحالية.

# -- Machine translation (2026-11): added to match en ---------------------
admin-session-watch-metric-help-sources = مصادر متمايزة لها محاولات دخول فاشلة.
admin-session-watch-metric-help-usernames = أسماء مستخدمين متمايزة جُرّبت.
admin-session-watch-metric-help-failureRatio = نسبة عمليات تسجيل الدخول التي فشلت.
admin-session-watch-metric-help-distributedSources = مصادر جرّب كل منها عدة أسماء مستخدمين، وهي سمة الرش الموزّع.
admin-session-watch-policy-binding = ربط الجلسة
admin-session-watch-policy-theft = الكشف عن السرقة
admin-session-watch-policy-country = تنبيه تغيّر البلد
admin-session-watch-kind-countryChange = تغيّر البلد
admin-session-watch-kind-impossibleTravel = تنقّل مستحيل
admin-session-watch-kind-concurrentUse = استخدام متزامن
admin-session-watch-kind-countryUnavailable = البلد غير متاح
admin-session-watch-kind-fingerprintMismatch = تغيّرت سمات العميل
admin-session-watch-kind-rotationReuse = أُعيد استخدام رمز التحديث
admin-signin-title = سياسة تسجيل الدخول
admin-signin-intro = اختر من يحق له إنشاء حساب عند أول تسجيل دخول، لكل نوع من أنواع تسجيل الدخول. يمكن للنطاقات تجاوز كل صف.
admin-signin-existing-unaffected = تشديد قاعدة لا يؤثر في الحسابات الموجودة: تواصل تسجيل الدخول. تحدد القاعدة فقط ما إذا كان سيُنشأ حساب جديد.
admin-signin-preprovision-hint = ضمن «مُعدّ مسبقًا» أو «مُوفَّر»، أضف أدناه العناوين المتوقعة، وإلا سيُرفض الأشخاص الجدد.
admin-signin-matrix = قاعدة أول تسجيل دخول بحسب النوع
admin-signin-type = النوع
admin-signin-global = الافتراضي لكل النطاقات
admin-signin-domain = النطاق
admin-signin-value = القاعدة
admin-signin-address = العنوان
admin-signin-saved = تم حفظ سياسة تسجيل الدخول.
admin-signin-remove = إزالة
admin-signin-domain-overrides = تجاوزات النطاقات
admin-signin-no-overrides = لا تجاوزات للنطاقات.
admin-signin-add-override = إضافة تجاوز
admin-signin-other = حالات الرفض والمستخدمون المضافون مسبقًا
admin-signin-refusal-explain = مع شرح (403، يذكر أن العنوان غير مُوفَّر)
admin-signin-refusal-uniform = موحّد (401، مثل كلمة مرور خاطئة)
admin-signin-value-inherit = وراثة
admin-signin-value-open = مفتوح
admin-signin-value-preprovisioned = مُعدّ مسبقًا
admin-signin-value-provisioned = مُوفَّر
admin-signin-value-closed = مغلق
admin-signin-value-help-inherit = استخدم القاعدة الأعلى التالية: النوع لكل النطاقات، ثم المستخدمون الجدد.
admin-signin-value-help-open = يمكن لأي شخص يُصادَق عليه لدى خادم بريده أو مزوّد هويته إنشاء حساب.
admin-signin-value-help-preprovisioned = لا يمكن إنشاء حساب عند أول تسجيل دخول إلا للعناوين التي أضافها مسؤول مسبقًا كمستخدمين معلّقين.
admin-signin-value-help-provisioned = يمكن للمستخدمين المعلّقين من أي مصدر، بمن فيهم المستوردون والمتزامنون من الدليل، إنشاء حساب.
admin-signin-value-help-closed = لا حسابات جديدة. يسجّل الدخول أصحاب الحسابات الموجودة فقط.
admin-signin-simulator = هل سيُرفض تسجيل دخول جديد؟
admin-signin-simulator-help = للقراءة فقط. يعرض ما سيحصل عليه أول تسجيل دخول لهذا العنوان وفق القواعد المحفوظة. لا يتغيّر شيء.
admin-signin-simulate = فحص
admin-signin-sim-refused = مرفوض وفق قاعدة {$rule}.
admin-signin-sim-admitted = مقبول وفق قاعدة {$rule}.
admin-signin-pending-title = المستخدمون المضافون مسبقًا
admin-signin-pending-help = عناوين أُضيفت مسبقًا. يستهلك أول تسجيل دخول الإدخال. تنتهي صلاحية الإدخالات؛ ولا توجد رسائل دعوة أو رموز.
admin-signin-pending-addresses = العناوين (واحد في كل سطر، أو مفصولة بفاصلة أو فاصلة منقوطة)
admin-signin-pending-note = ملاحظة
admin-signin-pending-ttl = صالح لمدة (أيام)
admin-signin-pending-add = إضافة مستخدمين معلّقين
admin-signin-pending-added = أُضيف {$added} من أصل {$total}.
admin-signin-pending-none = لا مستخدمون مضافون مسبقًا.
admin-signin-pending-state = الحالة
admin-signin-pending-expires = تنتهي صلاحيته
admin-signin-pending-consumed = استُخدم عند أول تسجيل دخول
admin-signin-pending-extend = تمديد
admin-signin-pending-revoke = إلغاء
admin-signin-pending-state-pending = معلّق
admin-signin-pending-state-expired = منتهي الصلاحية
admin-signin-pending-state-consumed = مستخدَم
admin-protect-sim-tier-enable = تضمين مستوى الثقة وفئة user-agent والبلد
admin-protect-sim-tier = مستوى الثقة
admin-protect-sim-tier-unknown = مصدر غير معروف
admin-protect-sim-tier-known = مصدر معروف (تسجيل دخول ناجح حديث)
admin-protect-sim-tier-authenticated = مسجّل الدخول
admin-protect-sim-uaclass = فئة user-agent المُدّعاة
admin-protect-sim-uaclass-normal = متصفح عادي
admin-protect-sim-uaclass-missing = ترويسة مفقودة
admin-protect-sim-uaclass-uncommon = عميل غير شائع
admin-protect-sim-uaclass-automation = أتمتة
admin-protect-sim-uaclass-search = زاحف بحث
admin-protect-sim-uaclass-ai-training = زاحف تدريب الذكاء الاصطناعي
admin-protect-sim-uaclass-ai-search = زاحف بحث الذكاء الاصطناعي
admin-protect-sim-uaclass-ai-user = أداة جلب ذكاء اصطناعي يطلقها المستخدم
admin-protect-sim-uaclass-custom = نمط مخصص
admin-protect-sim-country-state = البحث عن البلد
admin-protect-sim-country-state-found = عُثر على البلد
admin-protect-sim-country-state-notFound = القاعدة محمّلة، والعنوان غير موجود
admin-protect-sim-country-state-noDatabase = لا قاعدة بيانات بلدان محمّلة
admin-protect-sim-country-state-local = عنوان شبكة محلية
admin-protect-sim-country = رمز البلد
admin-protect-sim-admin-probe = الطلب فحص لاكتشاف وحدة تحكم المسؤول
admin-protect-sim-yes = نعم
admin-protect-sim-no = لا
admin-protect-sim-ua-action-allow = مسموح
admin-protect-sim-ua-action-limit = محدود بحصة user-agent
admin-protect-sim-ua-action-block = محظور
admin-protect-sim-tier-percent = يحصل { $tier } على { $percent }٪ من الحدود المضبوطة.
admin-protect-sim-tier-budget = حصة كل عنوان: { $base } طلبًا لكل { $window } تصبح { $effective }.
admin-protect-sim-tier-ua-budget = حصة user-agent: { $base } طلبًا لكل { $window } تصبح { $effective }.
admin-protect-sim-tier-cooldown = مهلة تسجيل الدخول: { $base } تصبح { $effective }.
admin-protect-sim-tier-challenge = صعوبة التحدي: { $base } تصبح { $effective }.
admin-protect-sim-tier-ua-action = فئة user-agent { $class }: { $action } (المضبوط: { $configured }).
admin-protect-sim-tier-ua-signed-in = فئة user-agent { $class } مضبوطة على { $configured }، لكن الجلسة المسجّلة الدخول لا تُحظر أبدًا بحسب الفئة: { $action }.
admin-protect-sim-probe-disabled = حظر المسؤول من بلد مجهول: متوقف.
admin-protect-sim-probe-notApplicable = حظر المسؤول من بلد مجهول: لا ينطبق على مصدر معروف أو مسؤول مسجّل الدخول.
admin-protect-sim-probe-localNetwork = حظر المسؤول من بلد مجهول: لا بلد لعنوان الشبكة المحلية ولا يُحتسب أبدًا.
admin-protect-sim-probe-knownCountry = حظر المسؤول من بلد مجهول: لهذا البلد تسجيل دخول ناجح حديث أو هو في قائمة السماح، لذا لا يُحتسب.
admin-protect-sim-probe-unresolvedNotBlocked = حظر المسؤول من بلد مجهول: تعذّر تحديد البلد ({ $cause }) وتنص السياسة على عدم الحظر.
admin-protect-sim-probe-counted = حظر المسؤول من بلد مجهول: يُحتسب الفحص. { $threshold } فحوصات خلال { $window } تبدأ حظرًا مدته { $block }. البحث عن البلد: { $cause }.
admin-protect-sim-cause-known = عُثر على البلد
admin-protect-sim-cause-local-network = شبكة محلية
admin-protect-sim-cause-no-database = لا قاعدة بيانات محمّلة
admin-protect-sim-cause-not-found = العنوان غير موجود في القاعدة
admin-protect-sim-heightened-off = الوضع المشدّد لتسجيل الدخول معطّل.
admin-protect-sim-heightened-on = الوضع المشدّد لتسجيل الدخول مفعّل: تُضبط المهلة على { $pace } ({ $cooldown })، والتحدي إلزامي: { $challenge }.

# -- Machine translation (2026-11): added to match en ---------------------
admin-protect-save = حفظ
admin-protect-saving = جارٍ الحفظ…
admin-protect-save-rule = حفظ { $rule }
admin-protect-cancel = إلغاء
admin-protect-reset = إعادة إلى الافتراضي
admin-protect-reset-rule = إعادة { $rule } إلى افتراضيه
admin-protect-is-default = هذا هو الافتراضي.
admin-protect-default-is = الافتراضي: { $value }
admin-protect-pinned = تم تعيينه بواسطة { $name } على الخادم، لذا لا يمكن تغييره هنا.
admin-protect-example = مثال:
admin-protect-on = مفعّل
admin-protect-off = معطّل
admin-protect-none = لا شيء
admin-protect-disabled = معطّل
admin-protect-value-off = معطّل
admin-protect-value-observe = المراقبة فقط
admin-protect-value-enforce = فرض
admin-protect-value-closed = رفض الطلب
admin-protect-value-open = السماح بمرور الطلب
admin-protect-invalid-whole = أدخل عددًا صحيحًا.
admin-protect-invalid-min = أصغر قيمة مسموح بها هي { $min }.
admin-protect-invalid-max = أكبر قيمة مسموح بها هي { $max }.

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
admin-secdash-sessions = الجلسات وإعادة التشغيل

admin-secdash-sessions-admin = جلسات وحدة التحكم

admin-secdash-sessions-mailbox = جلسات صندوق البريد

admin-secdash-sessions-native = جلسات التطبيق

admin-secdash-sessions-reason-persisted = المخزنة في قاعدة البيانات، مختومة بمفتاح الخادم

admin-secdash-sessions-reason-server-key-changed = لا يتم فتح الجلسات المخزنة باستخدام مفتاح الخادم الحالي؛ استعادة ملف المفتاح الأصلي

admin-secdash-sessions-reason-server-key-ephemeral = لا يتم الاحتفاظ بمفتاح الخادم خلال عمليات إعادة التشغيل

admin-secdash-sessions-reason-setting-off = تم إيقاف session.persistAcrossRestarts، لذا تنتهي الجلسات عند بدء تشغيل الخادم

admin-secdash-sessions-survive-no = جلسات البقاء على قيد الحياة عند إعادة التشغيل: لا ({ $reason })

admin-secdash-sessions-survive-yes = تستمر الجلسات في إعادة التشغيل: نعم ({ $reason })

admin-console-path-copy = نسخ عنوان وحدة التحكم
admin-console-path-share = مشاركة عنوان وحدة التحكم
admin-console-path-email = إرسال العنوان بالبريد
admin-console-path-copied = تم نسخ عنوان وحدة التحكم.
admin-console-path-share-failed = تعذرت مشاركة العنوان. حدده وانسخه يدويًا.

admin-protect-rule-probe-path-mode = مسارات الفحص المعروفة
admin-protect-rule-probe-path-mode-help = يحظر وضع الإنفاذ المصدر عند أول محاولة معروفة لفحص نظام إدارة محتوى أو بريد ويب أو لوحة خادم أو ملف حساس. مستقل عن حماية الطلبات غير المعتادة. تبقى استثناءات المصادر سارية. وضع المراقبة يسجل فقط؛ وإيقاف التشغيل يعطل القاعدة.
admin-protect-rule-probe-path-mode-example = يؤدي طلب /wp-admin أو /roundcube/installer إلى حظر المصدر فورًا.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-console-path-rotation-due = مؤهل للتناوب عند إعادة التشغيل في أو بعد { $time }.

admin-console-path-rotation-off = التدوير المجدول متوقف. قم بتعيين MW_ADMIN_PATH_ROTATION_HOURS على الخادم لتمكينه.

admin-console-path-rotation-on = الفاصل الزمني للدوران هو { $hours } ساعة. يتم تدوير العنوان عند إعادة التشغيل الأولى بعد انقضاء الفاصل الزمني.

admin-console-path-rotation-pinned = يتم إيقاف التدوير المجدول بينما يقوم MW_ADMIN_PATH بتثبيت هذا العنوان.
