# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: settings. Source: ../en/settings.ftl

settings-title = الإعدادات
settings-appearance = المظهر
settings-close = إغلاق الإعدادات

settings-theme = السمة
settings-density = الكثافة
settings-accent = اللون المميز
settings-font = خط الواجهة
settings-layout = التخطيط

settings-density-compact = مضغوط
settings-density-cozy = مريح
settings-density-relaxed = فسيح

settings-font-default = الافتراضي
settings-font-system = النظام
settings-font-serif = مذيّل
settings-font-mono = أحادي المسافة

settings-layout-default = التركيز
settings-layout-ribbon = القيادة ريبون

settings-cancel = إلغاء
settings-edit = تحرير
settings-delete = حذف
settings-save = حفظ
settings-saved = تم الحفظ

settings-2fa-title = المصادقة الثنائية
settings-2fa-intro = أضِف عاملاً ثانياً ليطلب أكثر من كلمة مرور عند تسجيل الدخول.
settings-2fa-policy-required = تتطلب مؤسستك عاملاً ثانياً على هذا الحساب.
settings-2fa-enabled = مُفعّل
settings-2fa-recovery-title = رموز الاسترداد
settings-2fa-recovery-once = احفظها الآن. تظهر مرة واحدة ولا يمكن استرجاعها. يعمل كل رمز مرة واحدة.
settings-2fa-recovery-ack = لقد حفظت هذه الرموز
settings-2fa-totp-title = تطبيق المصادقة
settings-2fa-totp-enrol = إعداد تطبيق مصادقة
settings-2fa-totp-scan = أضِف هذا السر إلى تطبيق المصادقة، ثم أدخل الرمز الذي يعرضه.
settings-2fa-totp-uri-link = فتح في تطبيق مصادقة
settings-2fa-totp-code-label = رمز المصادقة
settings-2fa-totp-confirm = تأكيد
settings-2fa-totp-disable = إزالة تطبيق المصادقة
settings-2fa-passkey-title = مفاتيح المرور
settings-2fa-passkey-remove = إزالة
settings-2fa-passkey-unsupported = هذا المتصفح لا يدعم مفاتيح المرور.
settings-2fa-passkey-label-placeholder = اسم مفتاح المرور (اختياري)
settings-2fa-passkey-add = إضافة مفتاح مرور
settings-2fa-recovery-remaining = { $count ->
    [zero] لم يتبقَّ أي رمز استرداد
    [one] تبقّى رمز استرداد واحد
    [two] تبقّى رمزا استرداد
    [few] تبقّت { $count } رموز استرداد
    [many] تبقّى { $count } رمزًا للاسترداد
   *[other] تبقّى { $count } رمز استرداد
}
settings-2fa-recovery-regenerate = توليد رموز استرداد جديدة
settings-2fa-recovery-code-label = رمز الاسترداد
settings-2fa-error-generic = لم ينجح ذلك. حاول مرة أخرى.
settings-2fa-error-code = لم يتم التحقق من الرمز.
settings-2fa-error-passkey = تعذّر تسجيل مفتاح المرور.

settings-2fa-challenge-title = المصادقة الثنائية
settings-2fa-challenge-intro = أكِّد عاملك الثاني لإكمال تسجيل الدخول.
settings-2fa-challenge-failed = لم يتم التحقق. حاول مرة أخرى.
settings-2fa-challenge-use-passkey = استخدام مفتاح مرور
settings-2fa-challenge-method = اختر طريقة
settings-2fa-challenge-totp-tab = رمز المصادقة
settings-2fa-challenge-recovery-tab = رمز الاسترداد
settings-2fa-challenge-verify = تحقّق

settings-sessions-title = الجلسات النشطة
settings-sessions-intro = الجلسات المسجّلة دخولها حالياً على هذا الحساب.
settings-sessions-last-seen = آخر نشاط { $when }
settings-sessions-revoke = تسجيل الخروج
settings-sessions-current = هذه الجلسة
settings-sessions-revoke-others = { $count ->
    [zero] تسجيل الخروج من { $count } جلسة أخرى
    [one] تسجيل الخروج من جلسة أخرى واحدة
    [two] تسجيل الخروج من جلستين أخريين
    [few] تسجيل الخروج من { $count } جلسات أخرى
    [many] تسجيل الخروج من { $count } جلسة أخرى
   *[other] تسجيل الخروج من { $count } جلسة أخرى
}
settings-sessions-error = تعذّر تغيير الجلسة.

settings-sig-title = التواقيع
settings-sig-intro = نص يُضاف إلى الرسائل التي ترسلها. يمكن جعل توقيع واحد افتراضياً.
settings-sig-default = افتراضي
settings-sig-new = توقيع جديد
settings-sig-name-label = الاسم
settings-sig-body-label = التوقيع
settings-sig-default-label = استخدامه كافتراضي
settings-sig-error-name = أعطِ التوقيع اسماً.
settings-sig-error-generic = تعذّر حفظ التوقيع.

settings-ident-title = الهويات
settings-ident-virtual-reply = استخدام عنوان التسليم في الردود
settings-ident-virtual-reply-help = استخدم عنوان التسليم الأصلي عندما لا يجد الرد هوية محفوظة مطابقة ويؤكد نظام البريد أن العنوان متاح.
settings-ident-intro = الاسم والعنوان اللذان ترسل بهما. يمكن لكل هوية استخدام توقيعها.
settings-ident-new = هوية جديدة
settings-ident-name-label = الاسم المعروض
settings-ident-email-label = عنوان البريد الإلكتروني
settings-ident-replyto-label = عنوان الرد (اختياري)
settings-ident-signature-label = التوقيع الافتراضي
settings-ident-signature-none = بلا
settings-ident-error-fields = أدخل اسماً وعنوان بريد إلكتروني صالحاً.
settings-ident-error-generic = تعذّر حفظ الهوية.

settings-notif-title = الإشعارات
settings-notif-intro = اختر أي الرسائل الجديدة تُشعرك، ومتى تبقى هادئاً.
settings-notif-enabled-label = إظهار إشعارات البريد الجديد
settings-notif-quiet-title = ساعات الهدوء
settings-notif-quiet-enabled-label = كتم الإشعارات خلال وقت محدد
settings-notif-quiet-start = من
settings-notif-quiet-end = إلى
settings-notif-rules-title = القواعد
settings-notif-rule-match-placeholder = المرسِل أو المجلد أو الموضوع يحتوي…
settings-notif-rule-action-label = الإجراء
settings-notif-rule-notify = إشعار
settings-notif-rule-mute = كتم
settings-notif-rule-add = إضافة قاعدة
settings-notif-error = تعذّر حفظ إعدادات الإشعارات.

settings-search-title = عمليات البحث المحفوظة
settings-search-intro = أظهِر بحثاً محفوظاً كمجلد في قائمة صندوق بريدك.
settings-search-empty = لا توجد لديك عمليات بحث محفوظة بعد.
settings-search-as-folder = إظهار { $name } كمجلد
settings-search-as-folder-label = إظهار كمجلد
settings-search-error = تعذّر تغيير البحث المحفوظ.

settings-kbd-title = اختصارات لوحة المفاتيح
settings-kbd-intro = اختر مجموعة اختصارات. تُطبَّق التغييرات على هذا الجهاز.
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail
settings-kbd-outlook = Outlook
settings-kbd-vim = فيم
settings-kbd-off = إيقاف (بلا اختصارات)
settings-kbd-action-compose = إنشاء
settings-kbd-action-archive = أرشفة
settings-kbd-action-reply = رد
settings-kbd-action-next = الرسالة التالية
settings-kbd-action-previous = الرسالة السابقة
settings-kbd-action-search = بحث

settings-offline-title = التخزين المؤقت دون اتصال
settings-offline-intro = مقدار البريد المحفوظ على هذا الجهاز للاستخدام دون اتصال، وكيفية استعادة المساحة.
settings-offline-budget-label = حد التخزين (ميغابايت)
settings-offline-retention-label = الاحتفاظ لمدة (أيام)
settings-offline-strategy-label = عند بلوغ الحد
settings-offline-lru = إزالة الأقل استخداماً مؤخراً
settings-offline-oldest = إزالة الأقدم أولاً
settings-offline-manual = فقط عند مسحه يدوياً
settings-offline-purge = مسح التخزين المؤقت الآن

settings-dir-title = اتجاه الواجهة
settings-dir-intro = اتبع اللغة، أو افرض اتجاهاً. من اليمين إلى اليسار يعكس التخطيط.
settings-dir-auto = تلقائي
settings-dir-ltr = من اليسار إلى اليمين
settings-dir-rtl = من اليمين إلى اليسار
settings-dir-preview-title = معاينة
settings-dir-preview-body = ينعكس هذا النص عندما يكون الاتجاه من اليمين إلى اليسار.
settings-mail-features = ميزات البريد
settings-mail-feature-allowSend = السماح بإرسال الرسائل
settings-mail-feature-allowSend-help = عند إيقافه، يتعطل «إرسال» واختصاره. ما زال بالإمكان حفظ المسودات.
settings-mail-feature-allowReply = السماح بالرد والرد على الكل
settings-mail-feature-allowReply-help = عند إيقافه، لا تُتاح إجراءات «رد» و«رد على الكل» ولا اختصاراتها.
settings-mail-feature-allowForward = السماح بإعادة التوجيه
settings-mail-feature-allowForward-help = عند إيقافه، لا تُتاح إجراءات «إعادة توجيه» ولا اختصارها.
settings-mail-feature-allowDownload = السماح بتنزيل الرسائل والمرفقات
settings-mail-feature-allowDownload-help = عند إيقافه، لا يُتاح تنزيل الرسائل والمرفقات.
settings-mail-feature-allowPrint = السماح بالطباعة
settings-mail-feature-allowPrint-help = عند إيقافه، لا يُتاح إجراء «طباعة».
settings-mail-feature-showSpam = إظهار مجلد البريد العشوائي
settings-mail-feature-showSpam-help = عند إيقافه، يُخفى مجلد البريد العشوائي والرسائل المصنفة كبريد عشوائي من قائمة المجلدات ومن نتائج البحث. لا يُحذف أي شيء.
settings-mail-feature-showAuthStatus = إظهار نتائج مصادقة المرسل
settings-mail-feature-showAuthStatus-help = يعرض في القارئ نتائج SPF وDKIM وDMARC للرسالة.
settings-mail-feature-closeOnDelete = إغلاق الرسالة عند حذفها
settings-mail-feature-closeOnDelete-help = يغلق الرسالة المفتوحة أو علامة التبويب أو النافذة عند حذف تلك الرسالة أو نقلها إلى المهملات.

# -- Machine translation (2026-11): added to match en ---------------------
settings-breadcrumb = مسار الإعدادات
settings-crumb-loading = جارٍ تحميل الاسم
settings-crumb-new = جديد
settings-crumb-edit = تعديل
settings-badge-color = لون شارة غير المقروء
settings-badge-color-accent = مثل لون التمييز
settings-badge-color-accent-lighter = لون تمييز أفتح
settings-badge-color-accent-darker = لون تمييز أغمق
settings-badge-color-option = شارات { $color }
settings-appearance-theme-card = السمة والتبديل
settings-appearance-theme-card-help = اختر سمة وحدد هل تتبع النظام أم وقت اليوم.
settings-appearance-colours-card = الألوان
settings-appearance-colours-card-help = لون التمييز المستخدم للإجراءات والتحديد، ولون عدّادات غير المقروء.
settings-appearance-text-card = النص والتخطيط
settings-appearance-text-card-help = مدى كثافة الواجهة، والخط المستخدم، وكيفية عرض البريد.
settings-sig-create-variant = إنشاء صيغة
settings-sig-error-existing = يوجد توقيع بهذا الاسم بالفعل. اختر اسمًا مختلفًا.
settings-sig-save-failed = تعذّر حفظ التوقيع. { $reason }
settings-ident-signature-new = الرسائل الجديدة
settings-ident-signature-account = استخدام توقيع الحساب
settings-ident-signature-replies = الردود
settings-ident-signature-inherit = استخدام توقيع الرسائل الجديدة
settings-ident-signature-unavailable = توقيع غير متاح: { $name }
settings-ident-signature-help = أنشئ صيغ التوقيع في التواقيع، ثم عيّن إحداها هنا. يمكن استخدام الصيغة نفسها للاثنين.
settings-ident-save-failed = تعذّر حفظ الهوية. { $reason }
settings-search-save-failed = تعذّر حفظ البحث المحفوظ. { $reason }
settings-kbd-preset-title = إعداد الاختصارات المسبق
settings-editor-discard-title = تجاهل التغييرات غير المحفوظة؟
settings-editor-discard-detail = لم تُحفظ تغييراتك. تابع التحرير أو تجاهل هذه المسودة لمغادرة المحرر.
settings-editor-keep = متابعة التحرير
settings-editor-discard = تجاهل التغييرات
settings-editor-missing = لم يعد هذا العنصر موجودًا. ارجع إلى القائمة واختر عنصرًا آخر.
settings-editor-back = العودة إلى القائمة
settings-sig-edit-title = تعديل التوقيع
settings-ident-edit-title = تعديل الهوية
settings-sections = أقسام الإعدادات
settings-category-account = الحساب
settings-category-mail = البريد
settings-category-interface = الواجهة
settings-category-integrations = التكاملات
settings-category-about = حول
settings-nav-preferences = لوحة المفاتيح والعرض
settings-nav-rules = قواعد البريد
settings-nav-access = الوصول عبر API
settings-nav-metadata = معلومات الخادم
settings-folders-title = المجلدات والشريط الجانبي
settings-folders-help = ثبّت المجلدات فوق غيرها، واختر أيقونة، واسحب أو استخدم أزرار النقل لترتيب المجلدات داخل كل مجموعة. تُزامَن هذه الاختيارات مع هذا الحساب ولا تنقل الرسائل ولا تعيد تسمية المجلدات.
settings-folders-pin = تثبيت { $name }
settings-folders-icon = أيقونة { $name }
settings-folders-automatic = دور المجلد التلقائي
settings-folders-drag = اسحب { $name } لإعادة الترتيب
settings-folders-up = نقل { $name } لأعلى
settings-folders-down = نقل { $name } لأسفل
settings-folders-sync-idle = سجّل الدخول لمزامنة تفضيلات المجلدات.
settings-folders-sync-loading = جارٍ تحميل تفضيلات الحساب…
settings-folders-sync-saving = جارٍ حفظ تفضيلات الحساب…
settings-folders-sync-synced = زُوملت التفضيلات مع هذا الحساب.
settings-folders-sync-error = تعذّرت مزامنة التفضيلات. تبقى تغييراتك في هذه الجلسة وستُعاد المحاولة عند عودة الاتصال.
settings-folder-icon-folder = مجلد
settings-folder-icon-star = نجمة
settings-folder-icon-flag = علم
settings-folder-icon-tag = وسم
settings-folder-icon-clock = ساعة
settings-folder-icon-calendar = تقويم
settings-folder-icon-file = مستند
settings-folder-icon-image = صورة
settings-folder-icon-lock = قفل
settings-folder-icon-users = أشخاص
settings-folder-icon-archive = أرشيف
settings-folder-icon-mail = مظروف
settings-folder-icon-attachment = مرفق
settings-folder-icon-check = علامة صح
settings-folder-icon-alert = تنبيه
settings-search-new = مجلد بحث جديد
settings-search-editor = مجلد بحث
settings-search-editor-help = يجب أن تطابق الرسائل جميع الشروط. اترك الشرط فارغًا لتجاهله. تعرض مجلدات البحث الرسائل المطابقة دون نقلها أو نسخها.
settings-search-name = اسم المجلد
settings-search-name-required = أدخل اسمًا لمجلد البحث هذا.
settings-search-invalid = يحتوي هذا البحث المحفوظ على عامل تصفية غير صالح. لا يمكن تعديله بأمان.
settings-search-saved = تم حفظ مجلد البحث "{ $name }".
settings-search-field-text = البحث في نص كل الرسائل
settings-search-field-from = المرسل يحتوي على
settings-search-field-to = المستلم يحتوي على
settings-search-field-subject = الموضوع يحتوي على
settings-search-field-body = نص الرسالة يحتوي على
settings-search-field-filename = اسم ملف المرفق يحتوي على
settings-search-field-inMailbox = التقييد بمعرّف صندوق بريد (اختياري)
settings-search-field-after = استُلمت بعد (تاريخ ووقت UTC)
settings-search-field-before = استُلمت قبل (تاريخ ووقت UTC)
settings-search-attachment = المرفقات
settings-search-any = أي رسالة
settings-search-with-attachments = مع مرفقات
settings-search-without-attachments = بدون مرفقات
settings-search-unread = الرسائل غير المقروءة فقط
settings-search-flagged = الرسائل ذات العلامة فقط
settings-sessions-search = البحث عن حساب أو جهاز أو عنوان IP
settings-sessions-account = الحساب
settings-sessions-device = الجهاز والعميل
settings-sessions-location = عنوان IP وآخر بلد معروف
settings-sessions-location-unavailable = البلد غير متاح
settings-sessions-activity = النشاط
settings-sessions-actions = الإجراءات
settings-sessions-revoke-device = تسجيل الخروج من { $device }
settings-font-inter = الـ Inter
settings-font-manrope = مانرو
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = روبوت
settings-font-open-sans = مفتوحة بدون
settings-font-jost = يوسا
settings-compose-title = الكتابة والردود
settings-quote-style = نمط ترويسة الرد وإعادة التوجيه
settings-quote-classic = رد كلاسيكي مع اقتباس
settings-quote-outlook = ترويسة بنمط Outlook
settings-quote-gmail = ترويسة بنمط Gmail
settings-quote-apple-mail = ترويسة بنمط Apple Mail
settings-quote-thunderbird = ترويسة بنمط Thunderbird
settings-quote-help = اختر كيفية تقديم الرسالة الأصلية في الردود وعمليات إعادة التوجيه الجديدة. تحتفظ المسودات الحالية بنصها.
settings-external-warning = تحذيرات المستلمين الخارجيين
settings-external-off = متوقف
settings-external-warn = عرض تحذير
settings-external-confirm = طلب التأكيد قبل الإرسال
settings-external-help = تُقارَن عناوين إلى ونسخة ونسخة مخفية بنطاق الهوية المحددة وبقائمة النطاقات الموثوقة. يحمي هذا الإرسال من هذه النافذة؛ وهو ليس قاعدة تسليم على الخادم.
settings-trusted-domains = نطاقات المستلمين الموثوقة
settings-trusted-domains-help = أدخل حتى 100 نطاق مطابق تمامًا، واحدًا في كل سطر. يجب إدراج النطاقات الفرعية على حدة. نطاق هوية الإرسال نفسها موثوق دائمًا. لا تُقبل عناوين URL ولا عناوين البريد الإلكتروني ولا أحرف البدل.
settings-trusted-domains-invalid = أدخل حتى 100 اسم نطاق صالح، دون عناوين URL أو عناوين بريد إلكتروني أو أحرف بدل.
settings-trusted-domains-save = حفظ النطاقات الموثوقة
settings-shortcuts-enabled = تفعيل اختصارات التطبيق
settings-shortcuts-action = الإجراء
settings-shortcuts-binding = الاختصار
settings-shortcuts-edit = تعديل الاختصار
settings-shortcuts-edit-action = تعديل اختصار { $action }
settings-shortcuts-help = استخدم inherit لاتباع الإعداد المسبق المحدد، أو disabled لعدم وجود اختصار، أو توليفة مثل Ctrl+Shift+K. يعني Ctrl مفتاح Cmd على macOS. الاختصارات المتعارضة غير نشطة. تحتفظ حقول الكتابة والنوافذ بمفاتيحها المعتادة؛ وقد لا تتوفر التوليفات المحجوزة للمتصفح.
settings-shortcuts-invalid = أدخل inherit أو disabled أو مفتاحًا واحدًا صالحًا مع مفاتيح تعديل اختيارية Ctrl وAlt وShift.
settings-shortcuts-conflict = يستخدم إجراءان الاختصار نفسه. غيّر أحد الاختصارين؛ ولن تعمل الاختصارات المتعارضة.
settings-shortcuts-discard = تجاهل تغيير الاختصار غير المحفوظ؟
settings-shortcuts-save = حفظ الاختصار
settings-shortcuts-back = العودة إلى الاختصارات
settings-shortcuts-off = يعطّل إعدادك المسبق "متوقف" كل الاختصارات، بما فيها المخصصة. اختر إعدادًا مسبقًا آخر في التفضيلات لاستخدام هذه الاختصارات.
settings-kbd-action-replyAll = رد على الجميع
settings-kbd-action-forward = إعادة توجيه
settings-kbd-action-refresh = تحديث الرسائل
settings-kbd-action-settings = فتح الإعدادات
settings-kbd-action-trash = نقل إلى المهملات
settings-kbd-action-markRead = وضع علامة مقروء
settings-kbd-action-markUnread = وضع علامة غير مقروء
settings-kbd-action-spam = وضع علامة كرسالة غير مرغوب فيها
settings-kbd-action-zoomIn = تكبير الرسالة
settings-kbd-action-zoomOut = تصغير الرسالة
settings-kbd-action-zoomReset = إعادة ضبط تكبير الرسالة
settings-kbd-action-renameFolder = إعادة تسمية المجلد
settings-kbd-action-openInTab = فتح الرسالة في علامة تبويب مستقلة
settings-notif-device-title = الإذن على هذا الجهاز
settings-notif-device-help = تتبع تفضيلات الإشعارات حسابك. أما إذن المتصفح فيخص هذا الجهاز؛ ولا يسأل Mailwoman إلا عندما تختار السماح.
settings-notif-ask-permission = عرض طلب إذن الإشعارات على الأجهزة الجديدة
settings-notif-ask-permission-help = عرض طلب الإذن عندما لا يكون هذا الجهاز قد سمح بالإشعارات أو حظرها. مفعّل افتراضيًا؛ ويُحفظ هذا التفضيل فورًا.
settings-notif-permission-default = لم يُطلب إذن المتصفح بعد.
settings-notif-permission-granted = إشعارات المتصفح مسموح بها على هذا الجهاز.
settings-notif-permission-denied = الإشعارات محظورة. غيّر إذن هذا الموقع في إعدادات المتصفح للسماح بها.
settings-notif-permission-unsupported = لا يدعم هذا المتصفح إشعارات النظام هنا.
settings-notif-permission-request = السماح بالإشعارات على هذا الجهاز
settings-notif-permission-error = تعذّر على المتصفح طلب إذن الإشعارات.
settings-notif-timezone = المنطقة الزمنية لساعات الهدوء (IANA)
settings-notif-timezone-device = استخدام المنطقة الزمنية لهذا الجهاز
settings-permissions-background-title = الإشعارات في الخلفية على هذا المتصفح
settings-permissions-background-help = فعّل إشعارات البريد الجديد ثم سجّل هذا المتصفح. قد يطلب إذنًا للإشعارات.
settings-permissions-push-unsupported = إشعارات Web Push في الخلفية غير متاحة في هذا المتصفح.
settings-permissions-push-registered = هذا المتصفح مسجل لإشعارات الخلفية لهذا الحساب.
settings-permissions-push-unregistered = ليس لدى هذا المتصفح اشتراك دفع.
settings-permissions-push-register = تسجيل إشعارات الخلفية
settings-permissions-push-remove = إزالة لهذا الحساب
settings-permissions-push-policy = لا يسمح المسؤول بإشعارات الدفع في الخلفية.
settings-permissions-storage-title = تخزين المتصفح
settings-permissions-storage-help = يحمي التخزين الدائم بيانات هذا الموقع المحلية من الإزالة التلقائية عندما يمنحه المتصفح. وهو خاص بالجهاز ولا يغيّر مدة الاحتفاظ على الخادم. يمكنك مسح بيانات الموقع من إعدادات المتصفح؛ وقد تُفقد التغييرات غير المرسلة أثناء عدم الاتصال.
settings-permissions-storage-unsupported = طلبات التخزين الدائم غير متاحة في هذا المتصفح.
settings-permissions-storage-persistent = منح المتصفح هذا الموقع تخزينًا دائمًا.
settings-permissions-storage-evictable = قد يزيل المتصفح بيانات هذا الموقع المحلية تلقائيًا.
settings-permissions-storage-usage = التخزين الحالي للموقع: { $mib } ميبي بايت.
settings-permissions-storage-request = طلب تخزين دائم
settings-permissions-storage-policy = لا يسمح المسؤول بطلبات التخزين الدائم.
settings-permissions-error = تعذّر إكمال إجراء المتصفح. تحقق من إعدادات الحساب المحفوظة وأذونات المتصفح لهذا الموقع.
settings-notif-background-rules = تُقيَّم قواعد المحتوى أثناء فتح Mailwoman. تُكتم إشعارات النظام في الخلفية ما دامت أي قواعد محتوى مهيأة، لأن الإيقاظ المعتم في الخلفية لا يتضمن تفاصيل الرسالة.
settings-nav-regional = الإعدادات الإقليمية
settings-time-title = المناطق الزمنية
settings-time-help = اختر كيفية ظهور أوقات الرسائل ومنطقة مقارنة اختيارية للجدولة. لا تُستنتج المواقع أبدًا من عناوين البريد الإلكتروني.
settings-time-displayZone = المنطقة الزمنية للعرض
settings-time-displayZone-help = استخدم local لهذا الجهاز، أو اسم IANA مثل Europe/Lisbon.
settings-time-comparisonZone = منطقة المقارنة الزمنية
settings-time-comparisonZone-help = أدخل اسم IANA مثل America/New_York، أو اتركه فارغًا لإخفاء المقارنات.
settings-time-helpers = عرض مساعدات المنطقة الزمنية
settings-time-save = حفظ المنطقة الزمنية
settings-time-invalid = أدخل منطقة زمنية IANA صالحة. استخدم local لمنطقة العرض فقط، أو اترك منطقة المقارنة فارغة.
settings-time-discard = تجاهل تغييرات المنطقة الزمنية غير المحفوظة؟
settings-folders-name = المجلد
settings-folders-actions = الإجراءات
settings-folders-edit = تعديل مظهر { $name }
settings-folders-icon-help = اختر واحدة من خمسين أيقونة مواضيعية، أو أبقِ الاختيار التلقائي بحسب غرض المجلد. يتبع هذا حسابك ولا يعيد تسمية صندوق البريد.
settings-folders-save = حفظ مظهر المجلد
settings-folders-back = العودة إلى المجلدات
settings-folders-discard = تجاهل تغييرات مظهر المجلد غير المحفوظة؟
settings-folder-labels = تسميات المجلد
settings-folder-labels-help = نظّم هذا المجلد بما يصل إلى 32 تسمية حساب. لا يضع هذا تسميات على الرسائل داخله ولا ينقلها. أدِر أسماء التسميات وألوانها في التسميات.
settings-folders-leave-pending = ما زالت هذه التغييرات في قائمة انتظار المزامنة. مغادرة هذا المحرر؟
settings-folders-retry = إعادة محاولة الحفظ
settings-folder-role-title = المجلدات الخاصة
settings-folder-role-help = اختر المجلد الفعلي المستخدم لكل دور بريدي. يستخدم "تلقائي" اكتشاف الخادم. يزيل "استخدام الإعداد الافتراضي للمسؤول" تجاوزك. تؤدي الوجهات المتعارضة أو المفقودة إلى تعطيل ذلك الدور بدلًا من اختيار مجلد آخر.

# -- Machine translation (2026-11): added to match en ---------------------
cache-clear = مسح البريد المخزَّن مؤقتًا الآن
settings-compose-window = فتح الرسائل الجديدة في
settings-compose-window-tab = علامة تبويب في مساحة العمل
settings-compose-window-new = نافذة جديدة
settings-compose-window-help = إذا حظر متصفحك النافذة الجديدة، تُفتح نافذة الكتابة في علامة تبويب بمساحة العمل.
settings-compose-read-receipt = طلب إشعارات القراءة دائمًا
settings-compose-delivery-receipt = طلب إشعارات التسليم دائمًا
settings-compose-reply-copy = حفظ نسخة من الردود في المجلد الأصلي
settings-compose-receipts-help = الإشعارات مجرد طلبات. قد يرفضها المستلم أو خادم بريده أو يتجاهلها.
settings-compose-forward = صيغة إعادة التوجيه الافتراضية
settings-compose-forward-inline = نص الرسالة مضمَّنًا
settings-compose-forward-attachment = الرسالة الأصلية كمرفق بصيغة ‎.eml
settings-compose-saving = جارٍ حفظ تفضيل الكتابة…
settings-compose-saved = تم حفظ تفضيل الكتابة
settings-ident-organization = المؤسسة
settings-ident-auto-bcc = نسخة مخفية تلقائية
settings-ident-auto-bcc-help = أضف حتى 20 عنوانًا إلى النسخة المخفية عند الإرسال من هذه الهوية. افصل بين العناوين بفواصل.
settings-ident-pgp-key = مفتاح OpenPGP
settings-ident-pgp-none = استخدام المفتاح الافتراضي
settings-ident-pgp-unavailable = المفتاح المحفوظ غير متاح — اختر مفتاحًا آخر
settings-ident-pgp-help = اختر أحد مفاتيح التوقيع OpenPGP الموجودة لديك. تبقى مادة المفتاح الخاص في خزنة مفاتيحك.
settings-ident-error-optional = تحقق من عناوين الرد والنسخة المخفية التلقائية والمؤسسة والمفتاح المحدد.
settings-compose-open-tracking = تسجيل فتح الرسائل افتراضيًا
settings-compose-open-tracking-help = يضيف صورة تتبع إلى الرسائل المنسَّقة المؤهلة. يعتمد تسجيل الفتح على تحميل المستلم للصور ولا يثبت أن الرسالة قُرئت. يمكن للمسؤول تعطيل التتبع أو قفل هذا الإعداد الافتراضي.
settings-compose-open-tracking-inherit = استخدام إعداد التتبع الافتراضي الموروث
settings-reply-images = الصور في الردود وإعادة التوجيه
settings-reply-images-ask = السؤال في كل مرة
settings-reply-images-allow = التضمين دائمًا
settings-reply-images-trusted = التضمين لنطاقات المرسلين الموثوقة، والسؤال في غيرها
settings-reply-images-deny = عدم التضمين أبدًا
settings-reply-images-help = اختر هل يحمل الرد أو إعادة التوجيه صور الرسالة الأصلية. تُنسخ الصور المضمَّنة إلى المسودة كمرفقات.
settings-reply-image-domains = نطاقات مرسلي الصور الموثوقة
settings-reply-image-domains-help = أدخل حتى 200 نطاق مرسل مطابق تمامًا، واحدًا في كل سطر. يُستخدم عندما يكون الاختيار أعلاه هو النطاقات الموثوقة.
settings-reply-image-domains-save = حفظ نطاقات الصور الموثوقة
settings-ident-group-basics = الأساسيات
settings-ident-group-replies = معالجة الردود
settings-ident-group-signature = التوقيع
settings-ident-group-sending = خيارات الإرسال
settings-ident-name-required = أدخل اسم عرض.
settings-ident-email-invalid = أدخل عنوان بريد إلكتروني صالحًا، مثل name@example.org.
settings-ident-email-duplicate = لديك هوية بهذا العنوان بالفعل.
settings-ident-replyto-invalid = أدخل عنوان بريد إلكتروني صالحًا أو اترك الحقل فارغًا.
settings-ident-replyto-help = تذهب الردود على الرسائل المرسلة من هذه الهوية إلى هذا العنوان بدلًا من عنوان المرسل.
settings-ident-bcc-invalid = تحقق من قائمة النسخة المخفية: استخدم عناوين صالحة مفصولة بفواصل، بحد أقصى 20.
settings-ident-delete-title = حذف الهوية { $email }؟
settings-ident-delete-body = لن تتمكن بعد الآن من الإرسال من هذه الهوية. لا تتأثر المسودات والرسائل المرسلة.
settings-ident-empty = ليس لديك أي هويات بعد. أضف واحدة لاختيار اسمها وعنوانها وتوقيعها عند الكتابة.
settings-sig-delete-title = حذف التوقيع { $name }؟
settings-sig-delete-body = تعود الهويات التي تستخدمه إلى توقيع الحساب. لا تتأثر الرسائل المرسلة بالفعل.
settings-sig-deleted = تم حذف التوقيع.
settings-reply-from = الرد من
settings-reply-from-match = العنوان الذي أُرسلت إليه الرسالة
settings-reply-from-default = هويتي الافتراضية دائمًا
settings-reply-from-ask = اسألني عند تطابق عدة هويات
settings-reply-from-keep = إبقاء الهوية المحددة بالفعل
settings-reply-from-help = عند الرد أو إعادة التوجيه، اختر الهوية المستخدمة. إذا لم تطابق أي هوية العنوان الذي أُرسلت إليه الرسالة، تُستخدم هويتك الافتراضية. العناوين ذات علامة الزائد مثل name+tag@example.org تطابق name@example.org.
settings-ident-default-badge = افتراضية
settings-ident-make-default = جعلها افتراضية
settings-ident-default-set = أصبحت { $email } هويتك الافتراضية.
settings-ident-create-variant = إنشاء صيغة
settings-ident-variant-count = { $count ->
        [zero] لا صيغ
        [one] صيغة واحدة
        [two] صيغتان
        [few] { $count } صيغ
        [many] { $count } صيغة
       *[other] { $count } صيغة
    }
settings-ident-inherits = تستخدم { $base } في: { $fields }
settings-ident-field-replyTo = عنوان الرد
settings-ident-field-autoBcc = النسخة المخفية التلقائية
settings-ident-field-organization = المؤسسة
settings-ident-field-pgpKeyId = مفتاح OpenPGP
settings-ident-field-signatureName = التوقيع
settings-ident-delete-default-body = هذه هي هويتك الافتراضية. ستصبح أقدم هوية متبقية هي الافتراضية. لن تتمكن بعد الآن من الإرسال من هذه الهوية. لا تتأثر المسودات والرسائل المرسلة.
settings-ident-variants-choice-title = حذف { $email }؟
settings-ident-variants-choice-body = لهذه الهوية { $count ->
        [zero] لا صيغ
        [one] صيغة واحدة
        [two] صيغتان
        [few] { $count } صيغ
        [many] { $count } صيغة
       *[other] { $count } صيغة
    }. احذف { $count ->
        [zero] لا شيء
        [one] الصيغة
        [two] الصيغتين
        [few] الصيغ
        [many] الصيغ
       *[other] الصيغ
    } معها، أو أبقِ { $count ->
        [zero] لا شيء
        [one] الصيغة
        [two] الصيغتين
        [few] الصيغ
        [many] الصيغ
       *[other] الصيغ
    } كهويات منفصلة. تنسخ الصيغة المحفوظة الإعدادات التي ورثتها من هذه الهوية.
settings-ident-delete-with-variants = حذف الهوية والصيغ
settings-ident-delete-keep-variants = حذف الهوية وإبقاء الصيغ
settings-ident-new-variant = صيغة جديدة
settings-ident-edit-variant-title = تعديل الصيغة
settings-ident-variant-intro = صيغة من { $base }. اترك الحقل فارغًا لاستخدام القيمة من تلك الهوية.
settings-ident-label-label = تسمية الصيغة
settings-ident-label-required = أدخل تسمية لهذه الصيغة، مثل النشرات الإخبارية.
settings-ident-inherit-hint = فارغ: يستخدم { $value } من الهوية الأساسية.
settings-ident-inherit-none = لا شيء
settings-check-policy-allow = الإرسال دون سؤال
settings-check-policy-warn = السؤال في كل مرة
settings-check-policy-warn-remember = السؤال، مع إتاحة التوقف عن السؤال
settings-check-policy-deny = حظر الإرسال
settings-check-invalid = عناوين مستلمين غير صالحة
settings-check-attachment = ذُكر مرفق لكنه غير موجود
settings-check-subject = موضوع فارغ
settings-check-help = ما يُفعل عندما يجد الفحص مشكلة. يعرض السؤال دائمًا خيار الإرسال على أي حال؛ ولا يوقف الرسالة إلا حظر الإرسال.
settings-external-warn-remember = السؤال، مع إتاحة التوقف عن السؤال
settings-external-deny = حظر الإرسال
settings-auto-chip = إنهاء المستلم عند كتابة مسافة أو فاصلة أو فاصلة منقوطة
settings-auto-chip-help = يتحول العنوان الصالح إلى مستلم مكتمل ويُضاف الفاصل نيابةً عنك.
settings-recipient-separator = فاصل المستلمين
settings-recipient-separator-comma = فاصلة
settings-recipient-separator-semicolon = فاصلة منقوطة
settings-header-collapse = ترويسة الرسالة (إلى، نسخة، الموضوع)
settings-header-collapse-expanded = إظهار دائمًا
settings-header-collapse-collapsed = طيّ إلى سطر ملخص
settings-header-collapse-auto = الطيّ أثناء كتابة النص
settings-header-collapse-help = عند الطيّ، تعرض الترويسة سطرًا واحدًا مثل إلى: Ana +2 وتُفتح عند النقر عليها أو عندما يحتاج حقل إلى انتباه.
settings-retention-title = الاحتفاظ
settings-folder-icon-camera = كاميرا
settings-folder-icon-music = موسيقى
settings-folder-icon-film = فيلم
settings-folder-icon-lightbulb = فكرة
settings-folder-icon-rocket = صاروخ
settings-folder-icon-trophy = كأس
settings-folder-icon-leaf = ورقة شجر
settings-folder-icon-globe = كرة أرضية
settings-folder-icon-cloud = سحابة
settings-folder-icon-bookmark = إشارة مرجعية
settings-folder-icon-wallet = محفظة
settings-folder-icon-medical = طبي
settings-folder-icon-bell = جرس
settings-folder-icon-key = مفتاح
settings-folder-icon-receipt = إيصال
settings-folder-icon-cart = عربة تسوق
settings-folder-icon-package = طرد
settings-folder-icon-wrench = أدوات
settings-folder-icon-chart = مخطط
settings-folder-icon-team = فريق
settings-folder-icon-store = متجر
settings-folder-icon-office = مكتب
settings-folder-icon-laptop = حاسوب محمول
settings-folder-icon-crown = تاج
settings-folder-icon-family = عائلة
settings-folder-icon-group-general = عام
settings-folder-icon-group-mail = البريد
settings-folder-icon-group-work = العمل والشركات
settings-folder-icon-group-finance = التمويل والخدمات المصرفية
settings-folder-icon-group-travel = السفر والمنزل
settings-folder-icon-group-personal = شخصي وترفيه
settings-folder-icon-group-tech = التقنية والأدوات
settings-folder-icon-search-label = البحث في الأيقونات
settings-folder-icon-no-match = لا أيقونات مطابقة

# -- Machine translation (2026-11): added to match en ---------------------
settings-folder-role-auto = اكتشاف تلقائي
settings-folder-role-inherit = استخدام الإعداد الافتراضي للمسؤول
settings-folder-role-path = المسار المهيأ: { $path }
settings-folder-role-missing = المجلد المهيأ غير متاح
settings-folder-role-conflict = هذه الوجهة مفقودة أو تتعارض مع دور آخر. يبقى ذلك الدور غير متاح حتى يُصحَّح الربط.
settings-folder-role-refresh-error = تم الحفظ، لكن تعذّر تحديث قائمة المجلدات. حدّث المجلدات قبل استخدام الربط الجديد.
settings-folder-role-unsupported = تتطلب هذه التجاوزات مجلدات بريد أصلية. تحتفظ حسابات JMAP العليا بأدوار المجلدات الخاصة بخادمها.
settings-folder-role-inbox = الوارد
settings-folder-role-drafts = المسودات
settings-folder-role-sent = البريد المرسل
settings-folder-role-trash = المهملات
settings-folder-role-junk = غير المرغوب فيه
settings-folder-role-archive = الأرشيف
settings-sessions-select = تحديد
settings-sessions-select-device = تحديد جلسة { $device }
settings-sessions-select-visible = تحديد كل الجلسات الأخرى الظاهرة
settings-sessions-current-protected = تبقى هذه الجلسة مسجَّلة الدخول ولا يمكن تحديدها هنا. استخدم تسجيل الخروج لإنهائها.
settings-sessions-selected-title = تسجيل الخروج من الجلسات المحددة ({ $count })
settings-sessions-selected-confirm = إنهاء الجلسات الأخرى المحددة فقط. تبقى هذه الجلسة مسجَّلة الدخول. ستُعرض الطلبات الفاشلة أو المتخطاة دون إعادة محاولة تلقائية.
settings-sessions-selected-action = تسجيل الخروج من الجلسات المحددة
settings-sessions-cancel = إلغاء
settings-sessions-selected-result = تم تسجيل الخروج: { $revoked }. منتهية بالفعل: { $unchanged }. تعذّر التأكد: { $failed }. لم تُجرَّب: { $skipped }.
settings-sessions-refresh-failed = تعذّر تحديث قائمة الجلسات. أعد تحميلها قبل تحديد المزيد من الجلسات.
settings-sig-format = صيغة التوقيع
settings-sig-format-plain = نص عادي
settings-sig-format-html = نص منسّق (HTML)
settings-sig-html-help = يقتصر HTML على 2 ميبي بايت ويُعقَّم قبل الحفظ والإرسال. تُزال الصور البعيدة والمحتوى النشط.
settings-sig-html-source = تعديل مصدر HTML
settings-sig-editor-loading = جارٍ تحميل محرر التوقيع…
settings-sig-rich-body = توقيع منسّق
settings-sig-plain-alternative = البديل بنص عادي
settings-sig-plain-help = تستخدم الرسائل العادية هذا النص. تحدّثه تعديلات النص المنسّق إلى أن تخصصه؛ أما تعديلات مصدر HTML فتحافظ على بديلك.
settings-sig-account-changed = تغيّر الحساب المسجَّل دخولك به. أعد فتح هذا التوقيع في الحساب الصحيح.
settings-sig-image-type = { $name } ليست صورة PNG أو JPEG أو GIF أو WebP.
settings-sig-image-size = { $name } لا تتسع: يقتصر HTML التوقيع، بما فيه الصور، على 2 ميبي بايت.
settings-sig-too-large = يتجاوز HTML هذا التوقيع 2 ميبي بايت. أزل صورة أو بعض التنسيق.
settings-sig-images-help = تُخزَّن الصور في التوقيع وتُرسل كصور مضمَّنة في كل رسالة.
settings-folder-icon-inbox = الوارد
settings-folder-icon-sent = المرسل
settings-folder-icon-edit = تعديل
settings-folder-icon-delete = حذف
settings-folder-icon-spam = غير مرغوب فيه
settings-folder-icon-search = بحث
settings-folder-icon-pin = دبوس
settings-folder-icon-link = رابط
settings-folder-icon-shield = درع
settings-folder-icon-unlock = فتح القفل
settings-folder-icon-fileAudio = صوت
settings-folder-icon-fileVideo = فيديو
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = شيفرة
settings-folder-icon-print = طباعة
settings-folder-icon-download = تنزيل
settings-folder-icon-preferences = التفضيلات
settings-folder-icon-dashboard = لوحة المعلومات
settings-folder-icon-analytics = التحليلات
settings-folder-icon-nextcloud = ملفات سحابية
settings-folder-icon-domains = النطاقات
settings-folder-icon-twofactor = المصادقة
settings-folder-icon-assistant = المساعد
settings-folder-icon-integrations = التكاملات
settings-folder-icon-logs = السجلات
settings-folder-icon-home = الرئيسية
settings-folder-icon-briefcase = حقيبة
settings-folder-icon-heart = قلب
settings-folder-icon-shopping = تسوق
settings-folder-icon-education = تعليم
settings-folder-icon-travel = سفر
settings-folder-icon-coffee = قهوة
settings-folder-icon-gift = هدية
settings-folder-icon-bank = مصرف
settings-folder-icon-book = كتاب
settings-nav-keyboard-display = لوحة المفاتيح والعرض
settings-2fa-passkey-policy-disabled = عطّل المسؤول تسجيل الدخول بمفاتيح المرور وتسجيلها لهذا الحساب. تظل بيانات الاعتماد الحالية مدرجة لتتمكن من إدارتها أو إزالتها.
settings-mail-interactions = تحديد الرسائل ونقلها
settings-mail-modifier-selection = تحديد الرسائل بمفاتيح التعديل
settings-mail-modifier-selection-help = يبدّل Ctrl أو Command تحديد رسائل منفصلة. يحدد Shift نطاقًا، ويوسّعه Shift مع مفاتيح الأسهم. يبقى زر التحديد الظاهر متاحًا عند إيقاف هذا الخيار.
settings-mail-drag-folder = سحب الرسائل إلى المجلدات
settings-mail-drag-folder-help = اسحب رسالة محددة لنقل التحديد كله، أو رسالة غير محددة لنقلها وحدها. لا تُقبل إلا مجلدات هذا الحساب. يمكن لمستخدمي اللمس ولوحة المفاتيح استخدام شريط أدوات التحديد بدلًا من ذلك.
settings-search-sections = البحث في الإعدادات
settings-search-results = نتائج البحث
settings-search-no-results = لا توجد إعدادات مطابقة.
settings-search-result-count = النتائج المطابقة ({ $count })
settings-search-back = العودة إلى الإعدادات
settings-time-local = المنطقة الزمنية المحلية للجهاز
settings-time-none = بلا منطقة مقارنة زمنية
settings-folder-counts = أعداد المجلدات
settings-folder-counts-none = إخفاء الأعداد
settings-folder-counts-unread = الرسائل غير المقروءة
settings-folder-counts-total = إجمالي الرسائل
settings-folder-counts-both = الرسائل غير المقروءة والإجمالي
settings-folder-counts-unreadIfAny = الرسائل غير المقروءة، فقط عند وجودها
settings-folder-count-scope = المجلدات ذات الأعداد
settings-folder-count-scope-all = كل المجلدات
settings-folder-count-scope-main = المجلدات الرئيسية فقط
settings-folder-count-scope-help = المجلدات الرئيسية هي الوارد والمسودات والمرسل والأرشيف وغير المرغوب فيه والمهملات والصادر وغيرها من المجلدات ذات الاستخدام الخاص. لا تعرض المجلدات المخصصة ومجلداتها الفرعية أي عدد.
settings-account-unread-badge = عرض عدد غير المقروء بجانب اسم صندوق البريد
settings-folder-counts-compact = شارات أصغر خارج الوارد
settings-focused-inbox = الوارد المركّز
settings-focused-inbox-help = تقسيم الوارد إلى علامتي تبويب "المركّز" و"الأخرى" فوق القائمة. تذهب رسائل النشرات الإخبارية والمرسلين الآليين إلى "الأخرى". تعرض المجلدات الأخرى ونتائج البحث كل الرسائل.
settings-focused-senders-title = إدارة المرسلين المركّزين
settings-focused-senders-help = المرسلون الذين اخترت نقلهم دائمًا إلى "المركّز" أو "الأخرى". أزل أحدهم ليعود الفرز التلقائي إلى اتخاذ القرار.
settings-focused-senders-empty = لا مرسلين بعد. استخدم "النقل دائمًا إلى المركّز" أو "النقل دائمًا إلى الأخرى" على رسالة.
settings-focused-senders-to-focused = دائمًا مركّز
settings-focused-senders-to-other = دائمًا أخرى
settings-focused-senders-remove = إزالة
settings-focused-senders-remove-label = إزالة { $sender }
settings-focused-senders-remove-failed = تعذّرت إزالة المرسل. حاول مرة أخرى.
settings-folder-counts-reset = وراثة أعداد المجلدات
settings-folder-counts-reset-size = وراثة حجم الشارة
settings-mail-resume-tabs = استئناف علامات التبويب المفتوحة
settings-mail-resume-tabs-help = استعادة مراجع علامات التبويب الخاصة بالحساب بعد إعادة فتح Mailwoman. لا تُحفظ نصوص الرسائل وعناوين URL للمرفقات في سجل مساحة العمل.
settings-row-actions-mode = الإجراءات السريعة لقائمة الرسائل
settings-row-actions-mode-open = مفتوحة دائمًا
settings-row-actions-mode-hover = إظهار عند التمرير
settings-row-actions-mode-click = إظهار عند النقر
settings-row-actions-mode-off = متوقفة
settings-row-actions-mode-help = كيفية ظهور الإجراءات السريعة على كل صف رسالة. يعرض التمرير ثلاثة عناصر تحكم وزر "المزيد"؛ ويعرض النقر زرًا واحدًا يفتحها؛ وعلى شاشات اللمس يعمل التمرير كالنقر. يزيلها الإيقاف من الصفوف (وتبقى القائمة السياقية وشريط الأدوات تحتويان كل الإجراءات).
settings-mail-feature-showGoToTop = عرض زر "الانتقال إلى الأعلى" في قائمة الرسائل
settings-mail-feature-showGoToTop-help = يضيف زرًا يعيد تمرير قائمة الرسائل إلى أول رسالة. متوقف افتراضيًا.
settings-mail-feature-showCreateFolderButton = عرض زر "إنشاء مجلد" بجانب "إنشاء رسالة"
settings-mail-feature-showCreateFolderButton-help = يضيف زرًا بأيقونة فقط في الشريط الجانبي لإنشاء مجلد. متوقف افتراضيًا.
settings-mail-feature-showRibbonCompose = إظهار زر الإنشاء في الشريط
settings-mail-feature-showRibbonCompose-help = يضيف زر إنشاء رسالة إلى علامة التبويب الرئيسية في الشريط.
settings-draft-save = مسودات الحساب
settings-draft-save-help = احفظ في مجلد مسودات حسابك للوصول إليها من جهاز آخر. الحفظ هادئ؛ ولا يظهر إشعار إلا عند الفشل. لا تُرفع أبدًا بصمت الحسابات غير المدعومة ولا المحتوى المفكوك تشفيره المحمي.
settings-draft-save-mode = الحفظ تلقائيًا
settings-draft-save-empty = حفظ المسودات الفارغة
settings-draft-save-empty-help = احفظ تلقائيًا المسودات الفارغة والمسودات التي لا تحتوي إلا على توقيع.
settings-draft-realtime = بعد توقف عن الكتابة
settings-draft-periodic = على فترات منتظمة
settings-draft-manual = فقط عندما أختار حفظ
settings-draft-debounce = مدة التوقف عن الكتابة (بالميلي ثانية)
settings-draft-interval = فترة الحفظ (بالثواني)
settings-permissions-push-other-registration = اشتراك هذا المتصفح تابع لمجموعة حسابات أخرى. أعد ضبط إذن الإشعارات في إعدادات الموقع بالمتصفح، ثم سجّل من جديد.
settings-show-from = عرض حقل من عند الكتابة
settings-show-from-help = ابدأ بإظهار حقل من. ويمكنك أيضًا إظهاره لرسالة واحدة من الشريط. لا تُقبل إلا عناوين الإرسال المصرَّح بها.
settings-sessions-table = جدول الجلسات النشطة
settings-folders-table = قائمة المجلدات
settings-kbd-reference = عرض اختصارات الإعداد المسبق
settings-kbd-reference-help = مرجع للإعداد المسبق فقط. قد تغيّر الاختصارات المخصصة وسياسة المسؤول الاختصارات النشطة.
settings-sessions-client-details = تفاصيل العميل
settings-2fa-passkey-rules = لا تقبل مؤسستك إلا مفاتيح المرور التي:
settings-2fa-passkey-rule-platform = مخزَّنة على هذا الجهاز (Windows Hello أو Touch ID أو قفل شاشة Android)
settings-2fa-passkey-rule-cross-platform = موجودة على مفتاح أمان أو هاتف
settings-2fa-passkey-rule-user-verification = تتحقق من رقمك التعريفي أو بصمتك أو وجهك
settings-2fa-passkey-rule-resident-key = مخزَّنة على أداة المصادقة (قابلة للاكتشاف)
settings-2fa-passkey-gap-allowed = أُضيف قبل السياسة الحالية ولا يستوفيها. ما زال يعمل؛ أضف مفتاح مرور جديدًا وأزل هذا.
settings-2fa-passkey-gap-refused = لا يستوفي السياسة الحالية ولم يعد مقبولًا لتسجيل الدخول. أضف مفتاح مرور جديدًا وأزل هذا.
settings-2fa-passkey-browser-refused-policy = لم يجد متصفحك أداة مصادقة تستوفي سياسة مفاتيح المرور في مؤسستك، أو أُلغي الطلب.
settings-2fa-policy-user-verification = تشترط مؤسستك مفتاح مرور يتحقق من رقمك التعريفي أو بصمتك أو وجهك. لم تتحقق أداة المصادقة هذه من هويتك.
settings-2fa-policy-platform = لا تقبل مؤسستك إلا مفاتيح المرور المخزَّنة على هذا الجهاز (مثل Windows Hello أو Touch ID أو قفل شاشة Android). لا تُقبل مفاتيح الأمان والهواتف.
settings-2fa-policy-cross-platform = لا تقبل مؤسستك إلا مفاتيح الأمان أو مفاتيح المرور على الهاتف. لا تُقبل مفاتيح المرور المخزَّنة على هذا الجهاز.
settings-2fa-policy-attachment-unknown = لم يذكر متصفحك نوع أداة المصادقة هذه، لذا لا يمكن فحصها وفق سياسة مفاتيح المرور في مؤسستك. جرّب متصفحًا آخر.
settings-2fa-policy-resident-key = تشترط مؤسستك مفتاح مرور مخزَّنًا على أداة المصادقة. لم تخزّن هذه الأداة واحدًا.
settings-2fa-policy-legacy = أُضيف مفتاح المرور هذا قبل سياسة مفاتيح المرور الحالية في مؤسستك ولم يعد يستوفيها. سجّل الدخول بعامل آخر أو برمز استرداد، ثم أضف مفتاح مرور جديدًا.
settings-2fa-policy-last-factor-blocked = لا تسمح مؤسستك بإزالة آخر عامل ثانٍ لديك. أضف طريقة تسجيل دخول أخرى أولًا.
settings-2fa-policy-last-factor-required = تشترط مؤسستك المصادقة الثنائية. أضف طريقة تسجيل دخول أخرى قبل إزالة هذه.
settings-2fa-last-factor-hint = أضف طريقة تسجيل دخول أخرى أولًا.
settings-2fa-last-factor-tooltip = أضف طريقة تسجيل دخول أخرى أولًا. تشترط مؤسستك وجود مفتاح مرور أو تطبيق مصادقة واحد على الأقل في حسابك.
settings-2fa-challenge-passkey-not-used = لم يُستخدم مفتاح المرور: أُلغي الطلب أو انتهت مهلته، أو لا تستطيع أداة المصادقة هذه تلبية ما تشترطه مؤسستك (مثل التحقق من الرقم التعريفي أو البصمة أو الوجه). حاول مرة أخرى أو استخدم طريقة أخرى.
settings-folders-hidden-help = تبقى المجلدات المخفية ومجلداتها الفرعية خارج الشريط الجانبي. ولا تُحذف ولا يُقيَّد الوصول إليها. أظهر مجلدًا فرعيًا هنا لإظهار المجلدات الأصلية المخفية له أيضًا. يبقى الوارد متاحًا دائمًا.
settings-folders-collapse-user = طيّ مجلدات المستخدم في الشريط الجانبي
settings-folders-collapse-user-help = تبقى المجلدات التي أنشأتها مطويّة تحت عنوان «مجلدات المستخدم» إلى أن تفتحه.
settings-folders-show = إظهار { $name } في الشريط الجانبي
settings-folders-hide = إخفاء { $name } من الشريط الجانبي
settings-folders-show-short = إظهار
settings-folders-hide-short = إخفاء
settings-folders-search = البحث في المجلدات
settings-folders-select = تحديد المجلد: { $name }
settings-folders-selected = المجلدات المحددة: { $count }
settings-folders-select-visible = تحديد الظاهر
settings-folders-select-all = تحديد كل المجلدات
settings-folders-clear = مسح التحديد
settings-folders-pin-selected = تثبيت المحدد
settings-folders-unpin-selected = إلغاء تثبيت المحدد
settings-folders-show-selected = إظهار المحدد
settings-folders-hide-selected = إخفاء المحدد
settings-folders-visible = ظاهر
settings-folders-hidden = مخفي
settings-folders-pinned = مثبّت
settings-folders-location = الموقع
settings-folders-counts = { $unread } غير مقروءة / { $total } إجمالًا
settings-folders-more = إجراءات إضافية لـ { $name }
settings-folders-empty = لا مجلدات تطابق بحثك.
settings-folders-root = المستوى الأعلى
settings-folders-order-help = اسحب المجلدات لإعادة ترتيبها في الشريط الجانبي. تبقى المجلدات المثبَّتة معًا.
cache-title = ذاكرة البريد المؤقتة والتحميل المسبق
cache-help = احتفظ بالمجلدات والرسائل التي زرتها مؤخرًا في ذاكرة علامة التبويب هذه. يُحدَّث المحتوى المخزَّن مؤقتًا في الخلفية. يمسحه إغلاق علامة التبويب أو تسجيل الخروج. لا يضع التحميل المسبق علامة مقروء على البريد ولا يحمّل الصور البعيدة.
cache-enabled = تفعيل ذاكرة الجلسة المؤقتة
cache-mailboxes = تخزين قوائم رسائل المجلدات مؤقتًا
cache-messages = تخزين الرسائل المفتوحة مؤقتًا
cache-freshSeconds = فترة الحداثة (بالثواني)
cache-maxAgeSeconds = أقصى عمر للمخزَّن مؤقتًا (بالثواني)
cache-maxEntries = أقصى عدد للمدخلات المخزَّنة مؤقتًا
cache-maxBytes = ميزانية الذاكرة (بالبايت)
cache-prefetchEnabled = تفعيل التحميل المسبق الاستباقي
cache-hoverEnabled = التحميل المسبق عند التأشير على مجلد
cache-focusEnabled = التحميل المسبق عند حصول مجلد على تركيز لوحة المفاتيح
cache-dwellMs = تأخير المؤشر والتركيز (بالميلي ثانية)
cache-idleEnabled = تحميل المجلدات مسبقًا أثناء الخمول
cache-idleDelayMs = تأخير الخمول (بالميلي ثانية)
cache-maxConcurrency = أقصى عدد من عمليات التحميل المسبق المتزامنة
cache-maxQueued = أقصى عدد من عمليات التحميل المسبق في قائمة الانتظار
cache-preloadMessages = السماح بتحميل نصوص الرسائل استباقيًا
cache-excludedFolders = المجلدات المستثناة من التحميل المسبق
cache-exclusions-help = قاعدة واحدة في كل سطر: role:trash أو role:junk أو role:inbox أو role:drafts أو role:sent أو role:archive، أو id: متبوعًا بمعرّف المجلد المطابق تمامًا.
cache-refreshOnOpen = تحديث المحتوى المخزَّن مؤقتًا عند الفتح

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
settings-badge-auth = المصادقة (DMARC)

settings-badge-auth-help = النتيجة DMARC؛ يفتح تفاصيل الأمان الكاملة.

settings-badge-density = حجم الشارة

settings-badge-density-comfortable = مريح

settings-badge-density-compact = مدمج

settings-badge-density-help = ارتفاع وتباعد صغير أو مريح لكل شارة.

settings-badge-folder = مجلد

settings-badge-folder-help = حيث يتم تخزين الرسالة. فقط عندما يعرضها ملحوظًا للملفات غير المرغوب فيها والمهملات.

settings-badge-labels = تسميات شارة

settings-badge-labels-help = أيقونة تحتوي على نص، أو الأيقونة وحدها (يظل النص الكامل في تلميح الأدوات ولبرامج قراءة الشاشة).

settings-badge-labels-icon = أيقونة فقط

settings-badge-labels-text = أيقونة والنص

settings-badge-list = القائمة البريدية

settings-badge-list-help = القائمة البريدية التي جاءت منها الرسالة؛ يفتح تفاصيل وإجراءات الاشتراك. فقط عندما يظهر ملحوظًا عندما يستمر وصول البريد بعد إلغاء الاشتراك.

settings-badge-mode-always = دائما

settings-badge-mode-never = أبدا

settings-badge-mode-notable = فقط عندما تكون ملحوظة

settings-badge-sanitized = معقمة HTML

settings-badge-sanitized-help = ماذا فعل معقم HTML بالرسالة. فقط عندما يظهر ذلك بشكل ملحوظ عندما تم حظر شيء ما.

settings-badge-spam = نقاط البريد العشوائي

settings-badge-spam-help = النتيجة التي كتبها الخادم المتلقي في رؤوس الرسالة.

settings-folders-hide-empty = إخفاء المجلدات الفارغة في الشريط الجانبي

settings-folders-hide-empty-help = تظهر المجلدات مرة أخرى عندما تحتوي على رسائل. يظل البريد الوارد، ومجلدات البحث، والمجلدات ذات الأعداد غير المعروفة، والمجلدات الأصلية للمجلدات المرئية معروضة. تجاوز المجلدات الفردية ضمن خصائص، عرض؛ يبقى كل مجلد في هذه القائمة.

settings-folders-list-card = قائمة المجلدات والنظام

settings-header-auto-collapse = قم بطي الرأس بعد الكتابة (ثواني)

settings-header-auto-collapse-help = عندما يركز الجسم على هذه الثواني العديدة ويكون الرأس به مستلم وموضوع، يتم طيه إلى سطر الملخص. 0 يوقف هذا.

settings-message-badges = شارات الرسالة

settings-message-badges-help = اختر الشارات التي تظهر في رأس الرسالة المفتوحة. يتم تعيين علامات الأولوية ضمن المجلدات والشريط الجانبي. يمكنك أيضًا النقر بزر الماوس الأيمن على الشارة لإخفائها.

settings-reply-from-headers = الرؤوس التي تختار الهوية

settings-reply-from-headers-help = اسم رأس واحد لكل سطر، تمت تجربته بالترتيب التالي: تم التسليم إلى، X-Original-To، Envelope-To، X-Forwarded-To، Resent-To، To، Cc. لا تتم قراءة الرأس المتروك.

settings-reply-from-headers-invalid = استخدم هذه الأسماء فقط، واحد في كل سطر: Deliveryed-To، X-Original-To، Envelope-To، X-Forwarded-To، Resent-To، To، Cc.

settings-reply-from-headers-save = حفظ ترتيب الرأس

settings-sessions-linked-created = تم إنشاء الرابط

settings-sessions-linked-details = تفاصيل الارتباط

settings-sessions-linked-kind = نوع الرابط

settings-sessions-linked-kind-linked = صندوق البريد المرتبط

settings-sessions-linked-last-used = آخر استخدام

settings-sessions-linked-line = الوصول إلى صندوق البريد المرتبط · من { $origin }

settings-sessions-linked-line-hidden = الوصول إلى صندوق البريد المرتبط

settings-sessions-linked-origin = يأتي من

settings-sessions-linked-removed = غير معروف (تمت إزالة الحساب)

settings-sessions-linked-revoke = إبطال الوصول إلى الارتباط

settings-sessions-linked-revoke-label = إبطال الوصول إلى الرابط لـ { $mailbox }

settings-sessions-linked-target = تم فتح صندوق البريد

settings-sessions-origin-full = العنوان الكامل

settings-sessions-origin-help = التحكم في كيفية تسمية هذا الجدول للحساب الذي تأتي منه جلسة صندوق البريد المرتبطة. أنت فقط تراه، في جلساتك الخاصة.

settings-sessions-origin-hidden = مخفي

settings-sessions-origin-masked-local-part = عنوان مع الجزء الأول ملثمين

settings-sessions-origin-setting = أظهر من أين يأتي الوصول إلى صندوق البريد المرتبط

settings-shortcuts-search = اختصارات البحث

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
cache-help-durable = احتفظ بالمجلدات والرسائل التي تمت زيارتها مؤخرًا جاهزة للفتح. بشكل افتراضي، تبقى النسخ في ذاكرة علامة التبويب هذه. تمكين التخزين غير المحدود للاحتفاظ بنسخ مشفرة عبر عمليات إعادة التحميل. لا يؤدي التحميل المسبق إلى وضع علامة على قراءة البريد أو تحميل الصور البعيدة.

cache-keepIndefinitely = احتفظ بالبريد المخزن مؤقتًا إلى أجل غير مسمى

cache-keepIndefinitely-help = إيقاف بشكل افتراضي. احتفظ بنسخ مشفرة في هذا المتصفح عبر عمليات إعادة التحميل دون انتهاء الصلاحية. لا تزال الرسائل عبر الإنترنت يتم تحديثها. لا تزال حدود الإدخال والبايت سارية. يؤدي إيقاف تشغيل هذا أو مسح البريد المخزن مؤقتًا إلى إزالة النسخ المحفوظة. يمكن أيضًا لمسح بيانات المتصفح إزالتها. لا يتم تنزيل المرفقات للاستخدام دون اتصال بالإنترنت.

settings-notif-view-enabled = تمكين عرض الإشعارات
settings-notif-view-sidebar = إظهار الإشعارات في الشريط الجانبي
settings-notif-view-help = يتحكم في عرض مركز الإشعارات. تحتفظ تنبيهات الأمان والبريد والمتصفح بإعداداتها الخاصة.

settings-badge-importance = الأهمية
settings-badge-importance-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-follow-up = المتابعة
settings-badge-follow-up-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-snooze = التأجيل
settings-badge-snooze-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-receipts = إيصالات القراءة
settings-badge-receipts-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-delivery = حالة التسليم
settings-badge-delivery-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-dates = تواريخ الرسالة
settings-badge-dates-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-sensitivity = السرية
settings-badge-sensitivity-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-reply-by = موعد الرد
settings-badge-reply-by-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-expires = انتهاء الصلاحية
settings-badge-expires-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.
settings-badge-supersedes = الرسائل المستبدلة
settings-badge-supersedes-help = اختر دائمًا أو عند الأهمية فقط أو أبدًا. يبرز القيم غير المعتادة والتذكيرات النشطة والإيصالات وأحداث التسليم والمواعيد القريبة. تُحفظ بيانات الرسالة.

settings-shortcuts-activation-toast = عرض تنبيهات اختصارات لوحة المفاتيح
settings-shortcuts-activation-toast-help = يعرض الإجراء والمفاتيح المستخدمة لفترة وجيزة. يؤكد التفعيل وليس اكتمال الإجراء. لا تُظهر الكتابة أو نقرات القوائم أو تكرار الضغط المستمر تنبيهات. معطل افتراضيًا.
settings-shortcut-activated = اختصار: { $action } ({ $keys })

settings-permissions-push-worker-error = تعذر بدء الخدمة في الخلفية. أعد تحميل التطبيق وحاول مجددًا.
settings-permissions-push-server-error = تعذر على الخادم تسجيل إشعارات الخلفية. تحقق من إعدادات الحساب وحاول مجددًا.
settings-permissions-push-browser-error = تعذر على المتصفح إنشاء اشتراك دفع. تحقق من أذونات الموقع ودعم المتصفح واتصال الشبكة.
settings-permissions-push-unlinked = لهذا المتصفح اشتراك دفع لم يُربط بهذا الحساب بعد.

cache-prefetchEnabled-help = تجهيز المجلدات التالية قبل فتحها. مفعّل افتراضيًا؛ يتطلب ذاكرة التخزين المؤقت للجلسة.
cache-hoverEnabled-help = يحمل المجلد عند بقاء المؤشر فوقه بعد المهلة المحددة. يتطلب التحميل المسبق.
cache-focusEnabled-help = يحمل المجلد عند تركيز لوحة المفاتيح بعد المهلة المحددة. يتطلب التحميل المسبق.
cache-dwellMs-help = مدة بقاء المؤشر أو التركيز قبل بدء التحميل المسبق.
cache-idleEnabled-help = يحمل المجلدات القريبة أثناء عدم التفاعل. يتطلب التحميل المسبق.
cache-idleDelayMs-help = مدة الانتظار بعد آخر تفاعل قبل التحميل أثناء الخمول.
cache-maxConcurrency-help = أقصى عدد طلبات خلفية متزامنة. القيم الأقل تقلل استهلاك الشبكة والخادم.
cache-maxQueued-help = أقصى عدد مهام تحميل منتظرة. تُهمل المهام الزائدة وتستمر المهام الجارية.
cache-preloadMessages-help = يحمل محتوى الرسائل أيضًا. مفعّل افتراضيًا؛ يستهلك بيانات وذاكرة أكثر. تبقى الاستثناءات والحدود سارية.

settings-badge-auth-sent = المصادقة على الرسائل المرسلة
settings-badge-spam-sent = درجات البريد المزعج للرسائل المرسلة
settings-badge-sent-help = لا تحتوي الرسائل المرسلة عادةً على نتائج مصادقة أو بريد مزعج من المستلم. اختر إظهار هذه التصنيفات في المرسلة.

settings-offline-enabled = الوصول دون اتصال
settings-offline-enabled-help = احتفظ بنسخ مشفرة من البريد والتقويمات والمهام والملاحظات وجهات الاتصال المخزنة مؤقتًا على هذا الجهاز. يتاح دون اتصال المحتوى المحفوظ فقط، وتنتظر التغييرات اتصالًا تم التحقق منه.

settings-offline-usage = المخزّن مؤقتًا: { $size } في { $count } عناصر · المحمي: { $protected }
settings-offline-storage-error = تعذّر الوصول إلى التخزين المشفّر. تحقّق من أذونات التخزين في المتصفح وحاول مجددًا.

settings-sync-headers-window = مدة رؤوس الرسائل دون اتصال
settings-sync-headers-window-help = تتم مزامنة الرؤوس الحديثة ضمن حد التخزين المشفّر. يبقى البريد الأقدم متاحًا عبر الإنترنت.
settings-sync-bodies = محتوى الرسائل
settings-sync-bodies-help = جلب المحتوى عند فتحه أو تنزيله مسبقًا للقراءة دون اتصال.
settings-sync-attachments = المرفقات
settings-sync-attachments-help = حفظ الملفات المفتوحة أو جلب الصور المضمّنة أو المرفقات المسموحة مسبقًا حتى 10 ميبيبايت لكل ملف. لا يتم قبول التحذيرات تلقائيًا.
settings-sync-option-30 = 30 يومًا
settings-sync-option-90 = 90 يومًا
settings-sync-option-365 = 365 يومًا
settings-sync-option-all = كل البريد المتاح
settings-sync-option-on-demand = عند الفتح
settings-sync-option-prefetch = جلب مسبق للاستخدام دون اتصال
settings-sync-option-inline = الصور المضمّنة
settings-sync-option-all-attachments = كل المرفقات المسموحة

settings-row-actions-custom-title = تخطيط الإجراءات السريعة
settings-row-actions-custom-help = اختر الإجراءات السريعة ورتّبها أو ضعها في قائمة المزيد. تبقى الإجراءات المخفية متاحة في قائمة سياق الرسالة.
settings-row-action-up = نقل { $name } لأعلى
settings-row-action-down = نقل { $name } لأسفل

settings-permissions-push-account-help = اختر صندوق البريد المراد إعداده. إذن المتصفح مشترك، لكن التسجيل والإزالة يطبّقان على الحساب المحدد فقط.

cache-preloadHeaders = تحميل رؤوس الرسائل مسبقًا
cache-preloadHeaders-help = جلب المستلمين وعناوين التسليم والتواريخ ورؤوس الرد مع قوائم الرسائل.

settings-folder-icon-stethoscope = سماعة طبية
settings-folder-icon-pill = الأدوية
settings-folder-icon-hospital = المستشفى
settings-folder-icon-heartbeat = نبض القلب
settings-folder-icon-firstAid = الإسعافات الأولية
settings-folder-icon-tooth = العناية بالأسنان
settings-folder-icon-clipboard = لوح كتابة
settings-folder-icon-presentation = العروض التقديمية
settings-folder-icon-hardHat = البناء
settings-folder-icon-handshake = الشراكات
settings-folder-icon-gamepad = ألعاب الفيديو
settings-folder-icon-bicycle = ركوب الدراجات
settings-folder-icon-dumbbell = اللياقة البدنية
settings-folder-icon-guitar = الغيتار
settings-folder-icon-scissors = الحرف والخياطة
settings-folder-icon-ball = الرياضة
settings-folder-icon-microscope = البحث
settings-folder-icon-flask = مختبر العلوم
settings-folder-icon-atom = الفيزياء
settings-folder-icon-ruler = التصميم والقياسات
settings-folder-icon-creditCard = البطاقات المصرفية
settings-folder-icon-coins = المدخرات والمدفوعات
settings-folder-icon-piggyBank = المدخرات
settings-folder-icon-calculator = المحاسبة
settings-folder-icon-basket = البقالة
settings-folder-icon-barcode = الطلبات والمخزون
settings-folder-icon-truck = التوصيل
settings-folder-icon-coupon = العروض والقسائم
settings-folder-icon-scales = الشؤون القانونية
settings-folder-icon-stamp = المستندات الرسمية
settings-folder-icon-certificate = الشهادات
settings-folder-icon-ballot = الخدمات العامة والتصويت
settings-folder-icon-passport = جوازات السفر والتأشيرات
settings-folder-icon-paw = الحيوانات الأليفة
settings-folder-icon-cat = القطط
settings-folder-icon-dog = الكلاب
settings-folder-icon-flower = البستنة
settings-folder-icon-tree = الطبيعة
settings-folder-icon-tent = التخييم
settings-folder-icon-planet = الفضاء
settings-folder-icon-dice = ألعاب الطاولة
settings-folder-icon-puzzle = الألغاز
settings-folder-icon-car = القيادة
settings-folder-icon-boat = الإبحار
settings-folder-icon-terminal = الطرفية
settings-folder-icon-database = قاعدة البيانات
settings-folder-icon-code = البرمجة
settings-folder-icon-chip = الإلكترونيات
settings-folder-icon-network = الشبكات
settings-folder-icon-usb = التخزين وUSB
settings-folder-icon-bug = الأخطاء والاختبار
settings-folder-icon-phone = الهاتف
settings-folder-icon-smartphone = خدمات الهاتف المحمول
settings-folder-icon-antenna = الاتصالات
settings-folder-icon-satellite = خدمات الأقمار الصناعية
settings-folder-icon-router = الإنترنت والنطاق العريض
settings-folder-icon-headset = دعم العملاء
settings-folder-icon-kanban = المشاريع والتخطيط
settings-folder-icon-target = الأهداف
settings-folder-icon-milestone = المراحل الرئيسية
settings-folder-icon-shapes = الأشكال
settings-folder-icon-personAdd = جهة اتصال جديدة
settings-folder-icon-teamAdd = فريق جديد
settings-folder-icon-idCard = الهوية
settings-folder-icon-policy = السياسات
settings-folder-icon-audit = التدقيق
settings-folder-icon-compliance = الامتثال
settings-folder-icon-privacy = الخصوصية
settings-folder-icon-roles = الأدوار
settings-folder-icon-admins = المسؤولون
settings-folder-icon-palette = الفن والرسم
settings-folder-icon-person = الأشخاص
settings-folder-icon-heartHome = المنزل والعائلة
settings-folder-icon-keyboard = لوحة المفاتيح
settings-folder-icon-serverMetadata = الخوادم
settings-folder-icon-diagnostics = التشخيص
settings-folder-icon-bolt = الطاقة
settings-folder-icon-smile = المرح
settings-folder-icon-apple = أبل
settings-folder-icon-linux = لينكس
settings-folder-icon-windows = ويندوز
settings-folder-icon-android = Android
settings-folder-icon-docker = دكور
settings-folder-icon-github = GitHub
settings-folder-icon-group-projects = المشاريع والأهداف
settings-folder-icon-group-partners = الشركاء وجهات الاتصال
settings-folder-icon-group-administration = الحكومة والإدارة
settings-folder-icon-group-shopping = التسوق والتوصيل
settings-folder-icon-group-health = الصحة والطب
settings-folder-icon-group-education = التعليم والبحث
settings-folder-icon-group-hobbies = الهوايات والرياضة
settings-folder-icon-group-family = العائلة والحيوانات
settings-folder-icon-group-platforms = المنصات
settings-folder-icon-group-telecom = الاتصالات والدعم

settings-signature-position = موضع التوقيع
settings-signature-position-help = يوضع التوقيع افتراضيًا بعد نصك وقبل الرسائل المقتبسة. في الرسائل الجديدة، يوضع في النهاية.
settings-signature-position-own = بعد نصي وقبل الرسائل المقتبسة
settings-signature-position-end = نهاية الرسالة كاملة

# Sign-in mail summary
settings-alert-loginSummary-title = البريد منذ آخر تحقق
settings-alert-notifications-login-summary-enabled = ملخص البريد عند تسجيل الدخول
settings-alert-help-notifications-login-summary-enabled = يعرض الرسائل الجديدة منذ آخر تحقق ناجح. ينشئ التحقق الأول نقطة بداية دون تنبيه.
settings-alert-notifications-login-summary-inbox = تضمين الوارد
settings-alert-help-notifications-login-summary-inbox = يعد الرسائل الواردة منذ التحقق السابق.
settings-alert-notifications-login-summary-spam = تضمين البريد المزعج
settings-alert-help-notifications-login-summary-spam = يتضمن عدادا منفصلا للبريد المزعج مستقلا عن التنبيهات الفورية.
settings-alert-notifications-login-summary-unread-only = عد الرسائل غير المقروءة فقط
settings-alert-help-notifications-login-summary-unread-only = يستبعد الرسائل المقروءة بالفعل.
settings-alert-notifications-login-summary-linked-accounts = تضمين صناديق البريد المرتبطة
settings-alert-help-notifications-login-summary-linked-accounts = يتحقق أيضا من الصناديق المرتبطة وفقا لتفضيلات وسياسات كل منها.
settings-alert-notifications-login-summary-quiet-hours = احترام ساعات الهدوء
settings-alert-help-notifications-login-summary-quiet-hours = يخفي الملخص خلال ساعات الهدوء مع تسجيل التحقق.
settings-alert-notifications-login-summary-show-empty = إظهار ملخص فارغ
settings-alert-help-notifications-login-summary-show-empty = يعرض الملخص حتى دون رسائل جديدة.
settings-alert-notifications-login-summary-duration-seconds = مدة عرض الملخص (ثوانٍ)
settings-alert-help-notifications-login-summary-duration-seconds = مدة العرض بالثواني؛ يوقف التحويم أو التركيز الإغلاق مؤقتا.
settings-alert-notifications-login-summary-minimum-away-minutes = الحد الأدنى للغياب (دقائق)
settings-alert-help-notifications-login-summary-minimum-away-minutes = يتجاوز عمليات إعادة التحميل السريعة. يسمح الصفر بكل عودة.
settings-alert-notifications-login-summary-lookback-days = أقصى فترة مراجعة (أيام)
settings-alert-help-notifications-login-summary-lookback-days = أقصى عدد أيام للمراجعة بعد غياب طويل.

settings-folders-user-section-collapsible = السماح بطي مجلدات المستخدم
settings-folders-user-section-collapsible-help = عند التعطيل يبقى القسم موسعًا ويختفي الزر.
settings-storage-pressure-request = مساحة التخزين شبه ممتلئة. اطلب الحماية من الحذف التلقائي وراجع الذاكرة المؤقتة. هذا لا يضمن مساحة إضافية.
settings-storage-pressure-cleanup = مساحة التخزين شبه ممتلئة. راجع البريد المخزن مؤقتًا وامسحه؛ تحافظ أدوات الذاكرة المؤقتة على التغييرات غير المرسلة.
settings-storage-review = مراجعة التخزين

settings-sig-image-filenames = صور فيلماة

settings-sig-image-filename = اسم الفيل للصورة { $number }

smart-archive-title = أرشيف ذكي

smart-archive-help = رسائل الملف حيث يتم تخزين البريد المرتبط بالفعل.مخالفة بشكل افتراضي.لا يزال الملف العادي متاحا في قائمة السياق.تدفق الذكي دعم Undo؛ لا يتم إنشاء قواعد متوقعة.

smart-archive-enabled = إمكانية إدخال الأرشيف الذكي

smart-archive-enabled-help = عرض الأرشيف الذكي في قائمة السياق والعمل السريع. تحت القائمة يحتوي فقط على استراتيجيات متطابقة. إلغاء الافتراض

smart-archive-replaceArchive = استبدال الأرشيف الرئيسي

smart-archive-replaceArchive-help = استخدم Smart Archive لقطع الأرشيف، شريط الأدوات، والعمل الكلي.إيقاف بشكل افتراضي.لا يزال قائمة السياق يقدم الأرشيف العادي.إمكانية هذا لا تأتي حتى يتم تمكين Smart Archive.

smart-archive-strategy = استراتيجية المطابقة المفضلة

smart-archive-strategy-help = اختر كيف يجد الأرشيف الذكي إجراءات سريعة الرسائل ذات الصلة.وقد يقدم قائمة السياق أيضًا كل استراتيجية بشكل فردي.

smart-archive-option-strategy-sender = ملف آخر رسائل البريد الإلكتروني من هذا المرسل

smart-archive-option-strategy-domain = ملف آخر رسائل البريد الإلكتروني من هذا النطاق

smart-archive-option-strategy-conversation = ملف آخر رسائل البريد الإلكتروني في هذا المحادثة

smart-archive-option-strategy-sender-frequency = المجلد المستخدم في معظم الأحيان لهذا المرسل

smart-archive-multipleFolders = عندما يلتقي العديد من المجلدات

smart-archive-multipleFolders-help = اسأل أي مجلد لاستخدامها، أو اختر تلقائيًا مجلدًا أحدث أو الأكثر شيوعًا.

smart-archive-option-multipleFolders-ask = سألتني أن أختار

smart-archive-option-multipleFolders-latest = استخدم أحدث المجلدات

smart-archive-option-multipleFolders-most-used = استخدم المجلد الأكثر شيوعاً

smart-archive-confirmation = تأكيد البوب

smart-archive-confirmation-help = التحكم في مقصود التوقعات.الخيارات المطلوبة مجلد دائما تسأل، حتى عندما يتم إلغاء التحقق.إلغاء لا يحرك شيئا.

smart-archive-option-confirmation-always = دائما عرض الوجهات

smart-archive-option-confirmation-when-needed = إغلاق الملايين ومجموعات الوجه المتعددة

smart-archive-option-confirmation-never = لا تأكيد إضافي

smart-archive-fallback = عندما لا يتم العثور على رسائل متصلة

smart-archive-fallback-help = استخدم المجلد الأرشيف العادي، واختر مجلدًا آخر مؤهلًا، أو قم بتفريغ الرسالة. الرسائل المزعجة تبقى حيث هي.

smart-archive-option-fallback-archive = استخدم المجلد الأرشيف

smart-archive-option-fallback-choose = سألتني عن اختيار مجلد

smart-archive-option-fallback-cancel = إلغاء الرسالة

smart-archive-historyLimit = الحد الأقصى للرسائل التاريخية لكل مجلد

smart-archive-historyLimit-help = فحص إلى 10–100,000 سجلات التاريخ الأخيرة في كل مجلد مؤهل، بشكل مستقل. الافتراض : 1,000 بواسطة المجلد يتم التقاط البيانات الميتا فقط ؛ يتم تحديد الفحص غير الكامل بوضوح.

smart-archive-includeSubdomains = إدراج النطاقات الفرعية

smart-archive-includeSubdomains-help = بالنسبة لتطابق النطاق ، يمكن لـ example.com أيضًا مطابقة المرسلين في team.example.comإلغاء الافتراض: لا تتطابق المجالات غير ذات الصلة أبداً.

smart-archive-excludedFolders = المجلدات المستبعدة من الاقتراحات

smart-archive-excludedFolders-help = إضافة الإعفاءات كID:folder-id أو role:name، واحد لكل خط. يتم إبعاد جميع المجلدات الافتراضية، بما في ذلك الأرشيف، دائما من المقترحات المتطابقة والمجلدات، جنبا إلى جنب مع المجلدين الحاليين للرسالة، ومجلدات البحث والمجلدين غير القابلة للكتابة. لا يتوفر الأرشيف العادي إلا كإعادة التدوير المحدد بشكل منفصل؛ يُستبعد أيضًا دور:أرشيف هذا الإعادة التدويره.

settings-folder-colour = ملصق الألوان

settings-folders-colour = ملعقة ملعقة ملعقة ملعقة

settings-folders-colour-help = الألوان المجلد أيقونات وأسماء. تحرير المجلد لإعطائه لونها الخاص.

settings-alert-notifications-incoming-toast = البريد الإلكتروني توست

settings-alert-help-notifications-incoming-toast = إظهار تحذير في التطبيق عند وصول البريد المطابق.

settings-alert-notifications-incoming-native = إشعار البريد الإلكتروني الجديد

settings-alert-help-notifications-incoming-native = استخدام إشعارات المتصفح أو نظام التشغيل.يتطلب إذن المتصفح.

settings-alert-notifications-incoming-tab = وميض علامة تبويب المتصفح

settings-alert-help-notifications-incoming-tab = يبدّل عنوان علامة التبويب حتى تنتقل إليها أو تنتهي مهلة التنبيه. عند تفعيل تقليل الحركة، يظهر مؤشر ثابت.

settings-alert-notifications-incoming-highlight = إرسال رسائل متوفرة

settings-alert-help-notifications-incoming-highlight = تبرز قصيرة الصفوف التي تم الحصول عليها حديثا دون تغيير في الاختيار.

settings-alert-notifications-incoming-foreground = إشعارات الأصلية أثناء التركيز

settings-alert-help-notifications-incoming-foreground = كما يظهر التحذيرات الأصلية أثناء استخدام هذا النافذة.

settings-alert-notifications-incoming-include-junk = إمكانية إرسال هدايا ملف البريد المزعج

settings-alert-help-notifications-incoming-include-junk = يتم تحويل البريد المزعج ما لم يتم تمكين ذلك. لا تزال قواعد نطاق المجلد والملفات المزعجة سارية المفعول.

settings-alert-notifications-incoming-duration-seconds = مدة انتباه البريد الإلكتروني

settings-alert-help-notifications-incoming-duration-seconds = ثانية قبل علامة التبويب الاهتمام و توقف ترتيب الارتباطات (2–120).

settings-alert-notifications-incoming-scope = مجلد البريد الإلكتروني الجديد

settings-alert-help-notifications-incoming-scope = اختر مربع الإدخال فقط، جميع المجلدات التي تتلقاها، أو المجلدات المختارة.الخطط، إرسال و إزالة لا يطلق أبدا تحذيرات البريد الإلكتروني الجديدة.

settings-alert-notifications-events-queued = رسالة متوقعة أو مدرجة

settings-alert-help-notifications-events-queued = اختر التحذيرات بعد أن يتم إرسال رسالة بنجاح أو التخطيط لها.يمكنك إلغاء إرسال رسالة إرسالها من مربع الخروج عندما تكون التحذيرات مخفية.

settings-alert-notifications-events-sent = الرسالة التي يقبلها خادم البريد

settings-alert-help-notifications-events-sent = اختيار التحذيرات بعد تقديم ناجح.هذا لا يثبت تسليم المستلم.

settings-alert-notifications-events-failed = إرسال غير مؤكد أو غير مؤكد

settings-alert-help-notifications-events-failed = اختر تحذيرات لإرسال الفشل والنتائج غير المؤكدة؛ يحتفظ Outbox بالظروف.

settings-alert-notifications-events-security = إشعارات أمنية جديدة

settings-alert-help-notifications-events-security = اختر تحذيرات تسجيلات مركز أمن جديد.تظل السجلات متاحة عندما يتم تحريك التحذيرات.

settings-alert-notifications-events-update = نسخة تطبيق جديدة

settings-alert-help-notifications-events-update = اختر التحذيرات عند إدخال نسخة جديدة من التطبيق.

settings-alert-notifications-toasts-enabled = إظهار الإشعارات المنبثقة

settings-alert-help-notifications-toasts-enabled = إظهار إشعارات مؤقتة داخل التطبيق. تظل مؤشرات التقدّم وأزرار التراجع متاحة.

settings-alert-notifications-toasts-success = إشعارات النجاح

settings-alert-help-notifications-toasts-success = إظهار تأكيدات النجاح.

settings-alert-notifications-toasts-info = إشعارات المعلومات

settings-alert-help-notifications-toasts-info = إظهار الإشعارات المعلوماتية.

settings-alert-notifications-toasts-warning = إشعارات التحذير

settings-alert-help-notifications-toasts-warning = إظهار تحذيرات مؤقتة.

settings-alert-notifications-toasts-error = إشعارات الخطأ

settings-alert-help-notifications-toasts-error = إظهار إشعارات خطأ مؤقتة. تظل الأخطاء ظاهرة في مواضعها في التطبيق.

settings-alert-notifications-toasts-duration-seconds = مدة عرض الإشعار

settings-alert-help-notifications-toasts-duration-seconds = المدة الافتراضية للإشعارات العادية بالثواني. تظل المهل الخاصة بالإجراءات المؤقتة سارية.

settings-alert-notifications-toasts-limit = الحد الأقصى للإشعارات المرئية

settings-alert-help-notifications-toasts-limit = الحد الأقصى للإشعارات العادية التي تظهر في وقت واحد (1–8).

settings-alert-notifications-toasts-swipe = سباق إلى الإقالة

settings-alert-help-notifications-toasts-swipe = إخفاء الإشعارات المنبثقة بالسحب الأفقي بالإصبع أو القلم.

settings-alert-offline-request-persistence = توفير التخزين المستمر للمتصفح

settings-alert-help-offline-request-persistence = عندما يتم تشغيل البريد المشفّع عبر الإنترنت، يقدم طلب استمرارية المتصفح لحماية الكاش من التخلص التلقائي.

settings-alert-notifications-incoming-folders = المجلدات التحذيرية المختارة

settings-alert-help-notifications-incoming-folders = يتم تضمين معرفات المجلد عند استخدام نطاق المجلد المحدد.

settings-alert-notifications-incoming-muted-folders = المجلدات المتحولة

settings-alert-help-notifications-incoming-muted-folders = لا تنبيه أبدا عن الرسائل في هذه المجلدات، بما في ذلك عندما يتطابق قاعدة الإشعار.

settings-alert-channels-title = قنوات البريد الإلكتروني

settings-alert-events-title = أحداث إشعار أخرى

settings-alert-toasts-title = ظاهرة التوت والسلوك

settings-alert-folder-help = المجلدات المختلطة تأخذ الأولوية.التوافق مع القواعد المختلطة يمنع جميع قنوات البريد الإلكتروني الجديدة.الرسالة، والخطط، والخسائر دائما محظورة.

settings-alert-scope-received = جميع المجلدات المقبولة

settings-alert-scope-inbox = إدخال فقط

settings-alert-scope-selected = المجلدات المختارة

settings-alert-mode-none = لا تحذير

settings-alert-mode-toast = تطبيق توست

settings-alert-mode-native = إشعار الأصلي

settings-alert-mode-both = التهاب المفاصل والتحذير الأصلي

settings-alert-folders-title = إشعارات المجلدات

settings-storage-offer = حماية كاش البريد غير المباشر لهذا الجهاز من التخلص التلقائي من المتصفح؟

settings-storage-request = طلب تخزين دائم

settings-storage-granted = التخزين المستمر الممنوح لهذا الموقع.

settings-storage-refused = لا يمنح المتصفح استمرارية.الرسائل المختبئة قد يتم إزالتها؛ يمكنك الانسحاب في الإعدادات.

settings-storage-quota = تخزين البريد الالكتروني : { $used } المستخدمة من { $quota } متوفرة على هذا الموقع.

settings-storage-quota-help = يتحكم المتصفح في حصة ويمكن أن يمنح الاستمرارية دون عرض حوار. لا يحتفظ الاستمرارية بمساحة إضافية على القرص. تنطبق ميزانية التخزين على هذا الجهاز؛ تشارك صناديق البريد المرتبطة بتخزين الموقع.

settings-storage-budget-warning = الميزانية المعدلة للكاش تتجاوز حصة المتصفح المتوقعة. قد يرفض المتصفح بيانات إضافية مخفية.

settings-alert-new-update = نسخة جديدة من التطبيق متاحة.

settings-alert-new-security = إعلان أمن جديد يحتاج إلى انتباهك.

settings-alert-tab-mail = البريد الجديد

settings-alert-tab-events = الأحداث & توست

settings-alert-tab-browser = البريد الإلكتروني & storage

settings-alert-tab-quiet = ساعات الهدوء والقواعد

settings-alert-manage-rules = إدارة قواعد الإخطار

settings-alert-back = العودة إلى الإشعارات

settings-alert-rule-intro = يلائم النص في اسم المرسل أو الموضوع أو المجلد. يلائم قواعد الصمت يولي الأولوية. يتم حفظ القواعد فقط بعد التحقق.

settings-alert-rule-empty = لا توجد قواعد إخطار حتى الآن. إضافة قاعدة لتغيير المطابقة البريد الإلكتروني أو السماح صراحة في مجلداتك المختارة.

settings-alert-rule-editor = قاعدة الإشعار

settings-alert-rule-name = اسم القاعدة (اختياري)

settings-alert-rule-invalid = أدخل النص المقابل (حتى 256 حرفًا) واسم يصل إلى 128 حرفًا.

settings-alert-rule-deleted = قاعدة الإخطار محذوفة.

settings-alert-background-scope = يتم تقييم تحذيرات المجلدات أو المجلدات المختلطة بينما يفتح Mailwoman. يتم قمع تحذيرات نظام الخلفية المجانية للمحتوى لهذه النقاط بحيث لا يمكنها أن تتجاوز تفضيلاتك.

settings-alert-notifications-incoming-only-matching-rules = إشعار فقط بالقواعد المتوافقة

settings-alert-help-notifications-incoming-only-matching-rules = إبلاغ البريد فقط يتوافق مع قاعدة إبلاغ. لا يزال الامتثال لقواعد الصمت والساعات الصمتية والملفات الصمتية يولي الأولوية.

smart-archive-option-strategy-ai-context = الذكاء الاصطناعي مع سياق الرسالة (يتطلب إذن مساعد؛ دائما مراجعة)

smart-archive-historyDays = تاريخ العصر في الأيام

smart-archive-historyDays-help = البحث فقط هذا العديد من الأيام التاريخية في كل مجلد مؤهل. 0 البحث عن جميع المواعدة الحد الأقصى : 36,500 أيام .

smart-archive-history-per-folder = الحد الأقصى للرسائل التاريخية لكل مجلد

smart-archive-history-per-folder-help = فحص إلى 10–100,000 تسجيل التاريخ الأخير بشكل مستقل في كل مجلد مؤهل. الافتراض : 1,000 بواسطة المجلد يتم التقاط البيانات الميتا فقط ؛ تتطلب فحص المجلدات المقبولة أو غير متوفر مراجعة.

cache-persistLists = حفظ قائمة الرسائل في هذا المتصفح

cache-persistLists-help = تمكينها بشكل افتراضي.حفظ المجلدات المشفرة وقائمة البحث البيانات الميتا بين الزيارات، ضمن حدود حجم الخزانة.الرسائل الهيئات تستخدم إعدادات التخزين منفصلة.إلغاء هذا يزيل القوائم المحفوظة للحساب الحالي.

cache-listRetentionSeconds = قائمة الرسائل ( ثواني )

cache-listRetentionSeconds-help = الحفاظ على القوائم المحفوظة لمدة 30 يومًا بشكل افتراضي.اختر من ساعة إلى ثلاث سنوات.تجدد القوائم عند فتحها.يتم إلغاء التقاط الصور النادرة المتأخرة.

cache-deltaUpdates = تجديد القوائم باستخدام التغييرات

cache-deltaUpdates-help = إعادة استخدام استرداد استعلام وتغيير الرسالة حالات وتغيير العناوين. غير مدعومة أو انتهاء الصلاحية حالات تغيير يثير التجديد الكامل.

smart-archive-rules = قواعد الأرشيف المضمون

smart-archive-rules-help = يتم فحص القواعد في ترتيب. يجب أن تتوافق جميع المعايير، وتجاهل حالة الرسالة. تنطبق القواعد فقط على صندوق البريد المحدد ومصدر التخزين. تستخدم معايير الجسم الكاملة، لا تحددها أبدا، وربما تتطلب مراجعة.

smart-archive-rules-invalid = أدخل مربع البريد ومصدر التخزين ومعيار واحد على الأقل صالح للتطابق. قواعد السباحة لا يمكن أن يكون لها وجهة. في معظم 100 قواعد فريدة من نوعها مسموح بها.

smart-archive-rule-enabled = مفعّل

smart-archive-rule-edit = تحرير القاعدة

smart-archive-rule-up = تحرك القواعد

smart-archive-rule-down = تحريك القاعدة إلى أسفل

smart-archive-rule-remove = إلغاء القاعدة

smart-archive-rule-add = إضافة قاعدة

smart-archive-rule-accountId = Mailbox حساب ID

smart-archive-rule-storageAuthority = سلطة مصدر التخزين

smart-archive-rule-sender = العنوان المباشر للرسالة

smart-archive-rule-senderDomain = إرسال ديمون دقيق

smart-archive-rule-subjectContains = الموضوع يحتوي على

smart-archive-rule-bodyContains = كاملة الرسالة الجسم يحتوي على

smart-archive-rule-folderId = ID المجلد الوجهة (أرشيف فقط)

smart-archive-rule-action = الإجراء

smart-archive-rule-archive = أرشيف إلى folder

smart-archive-rule-skip = سكاي أرشيف

smart-archive-rule-save-help = يتم وضع قواعد جديدة أولاً. يحافظ التحرير على الأولوية الحالية. يتم تجاهل المعايير الفارغة. يستخدم التوافق النص الحرفي، دون تعبيرات منتظمة. يبقى صندوق البريد ومصدر التخزين صريحًا عند التحرير.

smart-archive-rule-save = حفظ القاعدة أولاً

smart-archive-rule-cancel = إلغاء التحرير

settings-mailing-lists-title = تذكر قائمة البريد

settings-mailing-lists-help = قوائم تم العثور عليها في الرسائل التي فتحتها.مراجعة الأوامر التي تم توفيرها من قبل المرسلين قبل اتخاذ الإجراءات؛ هذا ليس دليل الاشتراك الحي.

settings-mailing-lists-private = يتم تخزينها بشكل خاص في التخزين المشفر لهذا المتصفح عند توفره؛ لا يتم مزامنتها مع أجهزة أخرى.

settings-mailing-lists-session = تذكر هذه الجلسة.مخزن المتصفح الخاص غير متوفر حاليا.

settings-mailing-lists-search = البحث عن القوائم المذكورة

settings-mailing-lists-empty = لا تذكر قائمة المباريات.

settings-mailing-lists-manage = إدارة

settings-mailing-lists-forget = نسيان

settings-mailing-lists-requested = عدم الاشتراك المطلوب؛ حالة التسليم غير مسجلة

settings-mailing-lists-still-receiving = البريد الإلكتروني الذي تم استلامه بعد طلب الإلغاء

settings-mailing-lists-observed = انظر في البريد الإلكتروني الخاص بك؛ حالة الاشتراك غير مسجلة

settings-mailing-lists-kept = كيب المرسلة

settings-mailing-lists-subscribe = Subscribe (الروابط المقدمة من الناقل)

cache-help-browser-storage = الحفاظ على المجلدات التي زرتها والبحث جاهز للانفتاح. يتم تشفير قائمة الرسائل وتخزينها في هذا المتصفح لمدة 30 يوما بشكل افتراضي، ضمن حدود الإدخال والبايت. يبقى الكيانات المفتوحة في ذاكرة الجلسة ما لم يتم تمكين التخزين غير المحدود. لا يظهر تحميل الرسائل قراءة أو تحميل الصور عن بعد.

cache-retention-indefinite-help = إلغاء الافتراض. الحفاظ على أجهزة الرسائل المفتوحة في تخزين المتصفح المشفر دون حد عمر. القوائم المحفوظة أيضا تجاهل وقت الاحتفاظ الخاصة بهم بينما يتم تشغيل محول التخزين منفصل. إلغاء هذا يزيل الأجهزة المحفوظة ويعيد حدود الاحتفاظ القائمة. إزالة البريد المنسد المفتوح كلاهما. لا يتم تنزيل الارتباطات للاستخدام غير المباشر.

smart-archive-rule-save-existing = حفظ القاعدة

settings-compose-writing-background = خلفية الكتابة
settings-compose-writing-background-help = اختر الخلفية التي تراها أثناء كتابة المسودة.
settings-compose-writing-background-theme = حسب المظهر
settings-compose-writing-background-light = فاتحة
settings-compose-writing-background-dark = داكنة

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
settings-compose-auto-pairs = استكمال علامات الترقيم المقترنة

settings-compose-auto-pairs-help = قم بإغلاق علامات الاقتباس والأقواس والأقواس والأقواس تلقائيًا أثناء الكتابة.

settings-compose-continue-lists = متابعة القوائم على Enter

settings-compose-continue-lists-help = ابدأ عنصر القائمة التالي عند الضغط على Enter.

settings-compose-focus-on-typing = ركز على الرسالة أثناء الكتابة

settings-compose-focus-on-typing-help = إخفاء رؤوس الملحن وعناصر التحكم في مساحة العمل أثناء الكتابة. قم بالتمرير لأعلى لإعادتهم.

settings-compose-formatting-context-menu = إظهار التنسيق عند النقر بزر الماوس الأيمن

settings-compose-formatting-context-menu-help = افتح إجراءات تحرير النص وتنسيقه من قائمة سياق الملحن.

settings-compose-letter-layout = استخدم تخطيط الحروف بشكل افتراضي

settings-compose-letter-layout-help = قم بتوسيط الرسائل النصية المنسقة الجديدة في جدول يناسب الشاشات الصغيرة. يبقى النص العادي دون تغيير.

settings-compose-letter-width = الحد الأقصى لعرض الحروف (بكسل)

settings-compose-letter-width-help = اختر عرضًا من 320 إلى 960 بكسل. الافتراضي هو 600.

settings-compose-office-shortcuts = استخدم اختصارات التنسيق بنمط Office

settings-compose-office-shortcuts-help = استخدم اختصارات لوحة المفاتيح مثل Ctrl+B، وCtrl+I، وCtrl+U في النص المنسق.

settings-kbd-action-closeAllTabs = أغلق كافة علامات تبويب مساحة العمل

settings-kbd-action-closeOtherTabs = أغلق علامات تبويب مساحة العمل الأخرى

settings-kbd-action-closeTab = أغلق علامة تبويب مساحة العمل الحالية

settings-reply-all-exclude-own = استبعاد عناويني من الرد على الكل

settings-reply-all-exclude-own-help = اترك عنوان صندوق البريد هذا وهويات الإرسال المحفوظة والأسماء المستعارة الخاصة به عند الرد على الجميع.
settings-mail-feature-showRibbonSidebarCompose = إظهار «إنشاء» في الشريط الجانبي عند استخدام الشريط
settings-mail-feature-showRibbonSidebarCompose-help = يضيف زرًا إلى الشريط الجانبي دون تغيير شريط الأوامر.
settings-mail-feature-showRibbonSidebarCreateFolder = إظهار «إنشاء مجلد» في الشريط الجانبي عند استخدام الشريط
settings-mail-feature-showRibbonSidebarCreateFolder-help = يضيف زرًا إلى الشريط الجانبي دون تغيير شريط الأوامر.
settings-mail-feature-showRibbonSidebarSettings = إظهار «الإعدادات» في الشريط الجانبي عند استخدام الشريط
settings-mail-feature-showRibbonSidebarSettings-help = يضيف زرًا إلى الشريط الجانبي دون تغيير شريط الأوامر.
settings-mail-feature-showRibbonSidebarLogout = إظهار «تسجيل الخروج» في الشريط الجانبي عند استخدام الشريط
settings-mail-feature-showRibbonSidebarLogout-help = يضيف زرًا إلى الشريط الجانبي دون تغيير شريط الأوامر.

settings-shortcuts-record = تسجيل اختصار
settings-shortcuts-listening = اضغط على مفاتيح الاختصار. اضغط على Escape للإلغاء.
settings-shortcuts-preset = استخدام الإعداد المسبق
settings-shortcuts-disabled = تعطيل الاختصار
settings-shortcuts-unassigned = غير معيّن
settings-shortcuts-conflict-with = يُستخدم أيضًا في { $actions }.
settings-recipient-autocomplete = الإكمال التلقائي للمستلمين
settings-recipient-autocomplete-help = عرض اقتراحات أثناء الكتابة في حقول المستلمين والنسخة والنسخة المخفية.
settings-suggest-sent-recipients = تضمين المستلمين مؤخرًا
settings-suggest-sent-recipients-help = استخدام عناوين الرسائل المرسلة. يؤدي إيقاف هذا الخيار إلى مسح الاقتراحات الأخيرة مع إبقاء جهات الاتصال المحفوظة متاحة.
