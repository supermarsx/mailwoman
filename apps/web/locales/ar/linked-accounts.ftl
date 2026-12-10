# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = حساب البريد
linked-accounts-primary = حساب تسجيل الدخول
linked-accounts-unavailable = غير متاح
linked-accounts-title = صناديق البريد المرتبطة
linked-accounts-description = ادخل إلى صندوق بريد آخر مع الإبقاء على تسجيل دخولك الأساسي. يحتفظ كل صندوق بريد بتفضيلاته وهوياته وتواقيعه ومجلداته ومسوداته.
linked-accounts-add = ربط صندوق بريد
linked-accounts-address = اسم المستخدم أو عنوان البريد الإلكتروني
linked-accounts-password = كلمة المرور
linked-accounts-name = الاسم المعروض (اختياري)
linked-accounts-verify-help = تحقق من بيانات اعتماد صندوق البريد. إذا كان هذا الحساب يتطلب عاملًا ثانيًا، أكمله في الخطوة التالية. يبقى تسجيل دخولك الأساسي دون تغيير.
linked-accounts-fields-required = أدخل اسم مستخدم وكلمة مرور. اجعل الاسم المعروض الاختياري أقل من 129 حرفًا.
linked-accounts-submit = تحقق واربط
linked-accounts-cancel = إلغاء
linked-accounts-disabled = ربط صناديق البريد معطّل بسياسة حسابك.
linked-accounts-limit = بلغت الحد الأقصى لعدد صناديق البريد المرتبطة الذي تسمح به السياسة.
linked-accounts-reauth = انتهت صلاحية الوصول إلى صندوق البريد هذا. جدّد الوصول لمواصلة استخدامه.
linked-accounts-unlink = إلغاء ربط صندوق البريد
linked-accounts-unlink-confirm = تأكيد إلغاء الربط
linked-accounts-open = فتح صندوق البريد
linked-accounts-unlink-help = يزيل هذا الوصول عبر حسابك الأساسي. ولا يحذف صندوق البريد أو رسائله.
linked-accounts-switch-failed = تعذّر فتح صندوق البريد. لم يُستبدل صندوق بريدك السابق بصمت.
linked-accounts-changed = تغيّر تسجيل دخولك. أعد فتح صناديق البريد المرتبطة قبل المتابعة.
linked-accounts-factor-title = التحقق من صندوق البريد هذا
linked-accounts-factor-help = أكمل العامل الثاني لصندوق البريد المرتبط. لا يغيّر هذا تسجيل دخولك الأساسي.
linked-accounts-error = تعذّر إكمال طلب صندوق البريد. حاول مرة أخرى بعد التحقق من حسابك واتصالك.
linked-accounts-failed-reason = لم يكتمل طلب صندوق البريد. { $reason }
linked-accounts-switch-failed-reason = تعذّر فتح صندوق البريد. { $reason }
linked-accounts-unlink-failed = تعذّر إلغاء ربط صندوق البريد. { $reason }
linked-accounts-renew-gone = لم يعد صندوق البريد هذا مرتبطًا.
linked-accounts-enrollment-required = أعدّ العامل الثاني المطلوب بتسجيل الدخول إلى ذلك الصندوق على حدة، ثم حاول ربطه مرة أخرى.
linked-accounts-password-change-required = غيّر كلمة مرور صندوق البريد هذا عبر تسجيل دخوله الخاص، ثم حاول ربطه مرة أخرى.
linked-accounts-challenge-expired = انتهت صلاحية التحقق. ابدأ ربط صندوق البريد من جديد.
linked-accounts-use = استخدام صناديق البريد المرتبطة
linked-accounts-use-help = اسمح بالوصول إلى صناديق بريدك المرتبطة عندما يسمح المسؤول بذلك. لا يحذف إيقاف هذا الخيار الروابط أو صناديق بريدها.
linked-accounts-primary-preference = انتقل إلى حسابك الأساسي لتغيير هذا التفضيل.
linked-accounts-backend-unsupported = تدعم صناديق البريد المرتبطة حاليًا حسابات IMAP وPOP3 وEWS الأصلية التي تم التحقق منها. حسابات الوكيل وSSO غير مدعومة.
linked-accounts-verification-required = أكمل التحقق من تسجيل الدخول ثم حاول مرة أخرى.
linked-accounts-retry = إعادة المحاولة
linked-accounts-first = الأساسي
linked-accounts-first-help = يُفتح أولًا بعد تسجيل الدخول
linked-accounts-set-first = تعيين { $address } كأساسي
linked-accounts-set-first-short = تعيين كأساسي
linked-accounts-unread = { $count ->
    [zero] لا رسائل غير مقروءة
    [one] رسالة واحدة غير مقروءة
    [two] رسالتان غير مقروءتين
    [few] { $count } رسائل غير مقروءة
    [many] { $count } رسالة غير مقروءة
   *[other] { $count } رسالة غير مقروءة
}
linked-accounts-first-fallback = لم يعد صندوق بريدك الأساسي متاحًا، ففُتح حساب تسجيل دخولك بدلًا منه.
linked-accounts-restore-fallback = لم يعد صندوق البريد المفتوح قبل إعادة تحميل الصفحة مرتبطًا أو أنه معطّل، ففُتح حساب تسجيل دخولك بدلًا منه.
linked-accounts-moved = نُقل { $name } إلى الموضع { $position } من { $total }.
linked-accounts-drag = اسحب لإعادة الترتيب
linked-accounts-reorder-help = اسحب صندوق بريد من مقبضه لتغيير الترتيب. الترتيب نفسه على كل جهاز.
linked-accounts-move-handle = إعادة ترتيب { $name }
linked-accounts-reorder-keys = اضغط Alt مع السهم لأعلى أو لأسفل لنقل صندوق البريد هذا.
linked-accounts-rename = إعادة تسمية { $address }
linked-accounts-rename-short = إعادة تسمية…
linked-accounts-nickname = اسم مستعار (لا يراه غيرك)
linked-accounts-nickname-for = اسم مستعار لـ { $address }
linked-accounts-nickname-invalid = استخدم حتى { $max } حرفًا، دون أحرف تحكم أو أحرف اتجاه النص.
linked-accounts-nickname-failed = تعذّر حفظ الاسم المستعار. حاول مرة أخرى.
linked-accounts-primary-mailbox = صندوق البريد الأساسي
linked-accounts-primary-mailbox-for = { $address } هو صندوق بريدك الأساسي
linked-accounts-expired = انتهت صلاحية الوصول
linked-accounts-renew = تجديد الوصول
linked-accounts-renew-tooltip = انتهت صلاحية الوصول — جدّده
linked-accounts-renew-for = انتهت صلاحية الوصول إلى { $address }. جدّد الوصول
linked-accounts-renew-title = تجديد الوصول إلى { $name }
linked-accounts-renew-help = سجّل الدخول إلى صندوق البريد هذا مرة أخرى. يبقى الربط كما هو: الاسم المستعار والترتيب واختيار الأساسي نفسها.
linked-accounts-renew-submit = تجديد الوصول
linked-accounts-renew-done = تم تجديد الوصول إلى { $name }.
linked-accounts-renew-mismatch = تسجيل الدخول هذا لصندوق بريد مختلف. سجّل الدخول بصندوق البريد الذي أُنشئ له هذا الربط.
linked-accounts-renew-password-rejected = لم تُقبل كلمة المرور. تحقق منها وحاول مرة أخرى.
linked-accounts-renew-password-only = أدخل كلمة المرور لـ { $address }. يبقى الربط كما هو: الاسم المستعار والترتيب واختيار الأساسي نفسها.
linked-accounts-renew-other-name = تسجيل الدخول باسم مختلف
linked-accounts-renew-unreachable = تعذّر الوصول إلى خادم صندوق البريد، فلم يُتحقق من كلمة المرور. حاول لاحقًا.
linked-accounts-renew-limit = محاولات كثيرة جدًا لتجديد صندوق البريد هذا. انتظر بضع دقائق ثم حاول مرة أخرى.
linked-accounts-renew-credential-rejected = لم يعد خادم صندوق البريد يقبل كلمة المرور المحفوظة. ربما تغيّرت.
linked-accounts-renew-factor = يستخدم صندوق البريد هذا التحقق بخطوتين، لذا لا يمكن تجديد وصوله تلقائيًا. جدّده هنا عند انتهائه.
linked-accounts-renew-zero-access = وضع عدم الوصول مفعّل، لذا لا يحتفظ الخادم بكلمة مرور صندوق البريد هذا. جدّد الوصول هنا عند انتهائه.
linked-accounts-renew-policy = لا يسمح المسؤول بحفظ كلمات مرور صناديق البريد، لذا جدّد الوصول هنا عند انتهائه.
linked-accounts-renew-unsupported = لا يستطيع هذا النوع من صناديق البريد تجديد وصوله تلقائيًا. جدّده هنا عند انتهائه.
linked-accounts-store-help = تُحفظ كلمة مرور صندوق البريد مشفّرة على هذا الخادم، فيتجدد الوصول تلقائيًا ويبقى بعد إعادة التشغيل. لا تُعرض مرة أخرى ولا تُرسل إلى متصفحك. تُجدَّد صناديق البريد ذات التحقق بخطوتين بتسجيل الدخول مرة أخرى عند انتهاء الوصول.
linked-accounts-store-zero-access = وضع عدم الوصول مفعّل، لذا لن يحتفظ هذا الخادم بكلمة مرور صندوق البريد. جدّد الوصول عند انتهائه.
linked-accounts-store-policy = لا يسمح المسؤول بحفظ كلمات مرور صناديق البريد. جدّد الوصول عند انتهائه.
linked-accounts-open-for = فتح { $address }
linked-accounts-unlink-for = إلغاء ربط { $address }
linked-accounts-unlink-title = إلغاء ربط { $address }؟
linked-accounts-renew-revoked = سُجّل خروج جلسات صندوق البريد هذا، لذا لن يتجدد وصوله تلقائيًا إلى أن تسجّل الدخول هنا مرة أخرى.
linked-accounts-empty = لا توجد صناديق بريد مرتبطة بعد. اربط واحدًا لفتحه من منتقي صناديق البريد دون تسجيل الخروج.
linked-accounts-avatar-change = تغيير الصورة الرمزية
linked-accounts-avatar-change-for = تغيير الصورة الرمزية لـ { $name }
linked-accounts-avatar-title = الصورة الرمزية
linked-accounts-avatar-kind = نوع الصورة الرمزية
linked-accounts-avatar-letter = حرف
linked-accounts-avatar-icon = أيقونة
linked-accounts-avatar-letter-label = الحرف
linked-accounts-avatar-letter-help = من حرف واحد إلى { $max } أحرف. اتركه فارغًا لإظهار الأحرف الأولى.
linked-accounts-avatar-letter-invalid = استخدم حتى { $max } أحرف، دون مسافات أو أحرف مخفية.
linked-accounts-avatar-icon-choose = الأيقونة
linked-accounts-avatar-background = الخلفية
linked-accounts-avatar-background-lower = الخلفية
linked-accounts-avatar-letter-colour = لون الحرف
linked-accounts-avatar-icon-colour = لون الأيقونة
linked-accounts-avatar-default = الافتراضي
linked-accounts-avatar-auto = تلقائي
linked-accounts-avatar-auto-note = اللون التلقائي: { $ratio }:1 مقابل الخلفية، وهو يستوفي WCAG AA.
linked-accounts-avatar-contrast-ok = التباين { $ratio }:1 مقابل الخلفية، وهو يستوفي WCAG AA.
linked-accounts-avatar-contrast-low = تباين منخفض: { $ratio }:1 مقابل الخلفية. يتطلب WCAG AA نسبة 4.5:1.
linked-accounts-avatar-use-auto = استخدام التلقائي
linked-accounts-avatar-reset = إعادة ضبط
linked-accounts-avatar-save = حفظ
linked-accounts-avatar-failed = تعذّر حفظ الصورة الرمزية. حاول مرة أخرى.
linked-accounts-avatar-icon-briefcase = حقيبة
linked-accounts-avatar-icon-office = مبنى مكاتب
linked-accounts-avatar-icon-laptop = حاسوب محمول
linked-accounts-avatar-icon-team = فريق
linked-accounts-avatar-icon-store = متجر
linked-accounts-avatar-icon-chart = مخطط
linked-accounts-avatar-icon-house = منزل
linked-accounts-avatar-icon-heart-home = منزل بقلب
linked-accounts-avatar-icon-family = عائلة
linked-accounts-avatar-icon-person = شخص
linked-accounts-avatar-icon-smile = وجه مبتسم
linked-accounts-avatar-icon-star = نجمة
linked-accounts-avatar-icon-lock = قفل
linked-accounts-avatar-icon-shield = درع
linked-accounts-avatar-icon-eye-off = عين مخفية
linked-accounts-avatar-icon-key = مفتاح
linked-accounts-avatar-icon-gear = ترس
linked-accounts-avatar-icon-crown = تاج
linked-accounts-avatar-icon-wrench = مفتاح ربط
linked-accounts-avatar-icon-bolt = صاعقة
linked-accounts-avatar-icon-inbox = الوارد
linked-accounts-avatar-icon-receipt = إيصال
linked-accounts-avatar-icon-bell = جرس
linked-accounts-avatar-icon-cart = عربة تسوق
linked-accounts-avatar-icon-plane = طائرة
linked-accounts-avatar-icon-school = مدرسة
linked-accounts-go-to = الانتقال إلى الحساب: { $address }
linked-accounts-go-to-short = الانتقال إلى الحساب

linked-settings-inheritance-title = وراثة تفضيلات الحساب الأساسي
linked-settings-inheritance-help = تستخدم المجموعات المحددة قيم الحساب الأساسي عند عدم وجود تجاوز محلي. تتقدم الخيارات المحلية وسياسة المسؤول. لا تتم وراثة السمات والتوقيعات وبيانات الاعتماد ومعرفات المجلدات.
linked-settings-inherited = موروث من الحساب الأساسي
linked-settings-primary-title = يديره حساب تسجيل الدخول
linked-settings-primary-help = يدير هذا القسم حساب تسجيل الدخول. انتقل إلى الحساب الأساسي لإعداده. تبقى تفضيلات صناديق البريد منفصلة.
linked-settings-primary-open = فتح إعدادات الحساب الأساسي

linked-login-title = تسجيل الدخول المباشر
linked-login-inherit = استخدام إعداد المسؤول
linked-login-allow = السماح بتسجيل الدخول المباشر
linked-login-block = الوصول المرتبط فقط
linked-login-enforced = يتحكم فيه المسؤول

linked-accounts-preload = تحميل صناديق البريد المرتبطة مسبقًا
linked-accounts-preload-help = يحتفظ بالمجلدات والرسائل الحديثة للصناديق المرتبطة في ذاكرة الجلسة لتسريع التبديل. يجب أيضًا تمكين التخزين المؤقت للبريد.

provider-oauth-title = الاتصال بمزوّد الخدمة
provider-oauth-help = اربط هذا الصندوق بـ Microsoft Graph أو Gmail API باستخدام تسجيل تطبيقك. يجب أن يُفعّل المسؤول الجسر أولًا. فوّض عنوان البريد نفسه لهذا الصندوق.
provider-oauth-provider = مزوّد الخدمة
provider-oauth-client-id = معرّف عميل التطبيق
provider-oauth-tenant = مستأجر Microsoft (اختياري)
provider-oauth-connect = اتصال آمن
provider-oauth-device = استخدام رمز جهاز
provider-oauth-device-help = افتح صفحة المزوّد وأدخل هذا الرمز. تتحقق هذه الصفحة من الموافقة تلقائيًا.
provider-oauth-connected = تم الاتصال بالمزوّد. أعد التحميل لاستخدام الاتصال الجديد.
provider-oauth-failed = تعذّر إكمال الاتصال. تحقق من تسجيل التطبيق وأذونات الجسر وهوية الصندوق ثم أعد المحاولة.
provider-oauth-migration = يحتوي هذا الصندوق على بريد من خلفية أخرى. يلزم ترحيل قبل تغيير المزوّد. تم الاحتفاظ بالبريد والاتصال.

linked-accounts-connection-indicator = إظهار رموز اتصال صناديق البريد
linked-accounts-connection-indicator-help = إظهار رمز حالة صغير بجوار أسماء صناديق البريد. تظل حالة الاتصال متاحة في إعدادات صناديق البريد المرتبطة. يمكن للمسؤولين تعيين هذا التفضيل أو قفله.
linked-accounts-connection-unknown = لم يتم التحقق بعد

linked-accounts-preferences-title = تفضيلات صناديق البريد

linked-accounts-selector-visible = عرض { $address } في حساب المختار

linked-accounts-show-selector = عرض في حساب اختيار

linked-accounts-hide-selector = إخفاء من حساب اختيار

linked-accounts-hover-folder-counts = عرض المجلدات في mailbox hover

linked-accounts-hover-folder-counts-help = استراحة عبر صندوق البريد في حساب التوقيف لمعرفة غير قراءة ومجموع الحسابات لملفات البريد الإلكتروني، البريد المزعج، وإشعار المجلدات.

linked-accounts-folder-inbox = الوارد

linked-accounts-folder-spam = بريد عشوائي

linked-accounts-folder-count-line = { $folder } — { $unread } غير قراءة { $total } الكل
linked-accounts-backend-unavailable = تعذّر على خادم البريد إكمال تسجيل الدخول. اطلب من المسؤول مراجعة إعدادات اتصال صندوق البريد.
