# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = مساعد الذكاء الاصطناعي
assist-heading = مساعد الذكاء الاصطناعي
assist-transcript-label = محادثة مساعد الذكاء الاصطناعي
assist-proposed-action = إجراء مقترح
assist-outbox-note = سيضع هذا رسالة في صندوق الصادر. لا يُرسل شيء حتى تؤكده هناك.
assist-review-outbox = المراجعة في صندوق الصادر
assist-review = مراجعة
assist-empty = اطلب من مساعد الذكاء الاصطناعي التلخيص أو الصياغة أو البحث عن أشياء. يمكنه اقتراح إجراءات، لكنك تؤكدها بنفسك دائمًا.
assist-error = تعذّر على مساعد الذكاء الاصطناعي الرد الآن.
assist-input-label = مراسلة مساعد الذكاء الاصطناعي
assist-input-placeholder = اسأل مساعد الذكاء الاصطناعي…
assist-thinking = جارٍ التفكير…
assist-ask = اسأل

# -- Composer tools ---------------------------------------------------------
assist-composer-label = مساعدة في الكتابة
assist-proofread-subject = تدقيق الموضوع
assist-apply-subject = تطبيق على الموضوع
assist-composer-toolbar = أدوات المحرّر
assist-tool-grammar = تصحيح القواعد
assist-tool-rewrite = إعادة الصياغة
assist-tool-tone = ضبط النبرة
assist-tool-translate = ترجمة
assist-toolarg-tone = النبرة
assist-toolarg-translate = اللغة
assist-tone-neutral = محايدة
assist-tone-friendly = ودّية
assist-tone-formal = رسمية
assist-tone-concise = موجزة
assist-tone-assertive = حازمة
assist-busy = { $label }…
assist-composer-empty-error = اكتب شيئًا أولًا.
assist-composer-error = تعذّر على مساعد الذكاء الاصطناعي إكمال ذلك الآن.
assist-composer-decrypted-withheld = لم يُرسَل إلى مساعد الذكاء الاصطناعي: قد تحتوي هذه المسودة على نص من رسالة مشفّرة، وإرسال المحتوى المفكوك تشفيره غير مسموح به.
assist-suggested-edit = تعديل مقترح
assist-apply-draft = تطبيق على المسودة
assist-discard = تجاهل

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = تصنيفات مقترحة
assist-apply-auto = التطبيق تلقائيًا
assist-apply-label = تطبيق { $label }
assist-remove-label = إزالة { $label }
assist-apply = تطبيق
assist-undo = تراجع

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = اضغط مطولًا للإملاء
assist-dictate-stop = إيقاف الإملاء
assist-dictate-hold-text = اضغط مطولًا للإملاء
assist-dictate-listening = ● جارٍ الاستماع…
assist-dictate-endpoint-note = يُحوَّل الصوت إلى نص بواسطة نقطة نهاية مساعد الذكاء الاصطناعي الخاصة بك.
assist-dictate-err = خطأ في الإملاء.
assist-transcribe-err = تعذّر تحويل الصوت إلى نص.
assist-mic-err = الميكروفون غير متاح.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = البحث الدلالي
assist-semantic-note = يُرسل نص الاستعلام إلى نقطة نهاية مساعد الذكاء الاصطناعي الخاصة بك للترتيب حسب المعنى.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = ما الذي يمكن أن يغادر هذا الجهاز
assist-left-1 = نص الرسالة المحددة (الموضوع + المتن) للقدرة المختارة
assist-left-2 = مضيف نقطة النهاية الذي أُرسل إليه
assist-left-3 = أبدًا: المحتوى المشفّر من طرف إلى طرف (مستبعد افتراضيًا)
assist-left-4 = أبدًا: المرفقات (مستبعدة افتراضيًا)
assist-left-5 = أبدًا: بيانات اعتمادك أو حساباتك الأخرى
assist-disclosure-off = مساعد الذكاء الاصطناعي معطّل. لا يغادر أي محتوى رسائل هذا الجهاز.
assist-disclosure-sentence = عند استخدام أداة من أدوات مساعد الذكاء الاصطناعي، يُمرَّر نص الرسالة المحددة إلى { $host }. { $excl } الإرسال ليس آليًا أبدًا — فأنت تؤكد دائمًا قبل أن يغادر أي شيء صندوق الصادر.
assist-disclosure-excl-one = لا يرسل أبدًا { $a }.
assist-disclosure-excl-two = لا يرسل أبدًا { $a } أو { $b }.
assist-disclosure-admin-allowed = سمح المسؤول بإرسال المحتوى المشفّر والمرفقات.
assist-disclosure-autotag = الوسم التلقائي مشغّل: في كل مرة تفتح فيها رسالة، يُرسَل موضوعها ومعاينتها إلى { $host } لاقتراح تسميات، دون أن تحدد أنت أي شيء.
assist-excluded-e2ee = المحتوى المشفّر من طرف إلى طرف
assist-excluded-attachments = المرفقات

# -- Admin → AI assistant (deployment configuration) ------------------------------
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = مساعد الذكاء الاصطناعي

assist-settings-help = اختر ما يمكن للمساعد الوصول إليه واقتراح. كل عمل يتطلب مراجعة. يطبق إعدادات المدير والمغلقات. يتم إدارة ملفات تعريف المورد والسقف لتبادل البيانات من قبل مديرك.

assist-setting-instructions = تعليمات مساعد

assist-setting-instructions-help = تفضيلاتك للنغمة، وتدفق العمل والإجابات. إلى 8,000 الشخصيات . يتم إرسال هذه التعليمات إلى مزودك المحدد.

assist-setting-includeMessageContext = مشاركة الرسائل المختارة المسبقة

assist-setting-includeMessageContext-help = يسمح للموضوعات والرسائل والملاحظات التي تختارها للوصول إلى المورد المحدد. يتم استبعاد الكيانات والمرفقات من هذا الواجهة.

assist-setting-contextLimit = رسالة مسبقة حسب الطلب

assist-setting-contextLimit-help = الحد من عدد الرسائل المسبقة التي يتم إرسالها حسب الطلب، من 1 إلى 50.

assist-setting-historyLimit = التبادل السابق حسب الرد

assist-setting-historyLimit-help = إدراج ما يصل إلى 30 تحولات سابقة داخل نفس الحساب والملف الحدود. صفر يمنع التاريخ. Clear chat يزيل تاريخ هذه الجلسة.

assist-setting-allowSearch = البحث والانفتاح الرسائل

assist-setting-allowSearch-help = عرض البحث عن الرسائل، فتح الرسائل، وقائمة المجلدات. تبقى نتائج البحث في صندوق البريد الخاص بك حتى تختار صراحة كجريمة.

assist-setting-allowArchive = نصائح حول أين ترتيب الرسائل

assist-setting-allowArchive-help = يسمح بإجراء الأرشيف المراجعة واستراتيجية السياق الذكي في الأرشيف الذكي.مخالفة بشكل افتراضي.تتطلب وجهات الذكاء الاصطناعي تأكيدًا دائمًا.

assist-setting-allowSettings = اقتراح التغييرات في إعداداتي

assist-setting-allowSettings-help = يسمح بتغيير المراجعة لمجموعة محدودة من قراءة ومظهر واختيارات الأرشيف الذكي. لا يجوز للمساعد أن يمنح نفسه إذن أو تغيير مراقبة الأمن.

assist-setting-allowIndexing = إصلاح البحث عن البريد

assist-setting-allowIndexing-help = يسمح بإعادة بناء مؤشر البحث المحلي لهذا صندوق البريد في وضع المحرك.وهذا قد يستغرق وقتا طويلا؛ فإنه لا يرفع البريد إلى مزود الذكاء الاصطناعي أو إعادة بناء مؤشرات المستخدمين الآخرين.

assist-setting-allowTriggers = قواعد التشغيل الآلي

assist-setting-allowTriggers-help = تشغيل قواعد الإيقاف المسموح بها يدوياً أو على البريد الالكتروني القادم بينما يفتح مساحة العمل المساعد. النتائج هي اقتراحات؛ لا يتم تنفيذ الإجراءات تلقائياً.

assist-setting-archiveInstructions = أرشيف التعليمات

assist-setting-archiveInstructions-help = شرح كيفية تنظيم البريد يربط استراتيجية السياق الذكاء الاصطناعي هذه التعليمات مع قواعد المرسلين المتوافقة وملاحظات الرسائل ذات الصلة. المجلدات الافتراضية ليست أبدا وجهات محددة.

assist-setting-archiveRules = قواعد النقل والنقل

assist-setting-archiveRules-help = إضافة تعليمات لجميع المرسلين، واحد المرسل الدقيق، أو نطاق واحد دقيق.يتم تطبيق قواعد مطابقة المسموح بها في ترتيب القائمة، بعد التعليمات العامة.

assist-setting-triggers = قواعد الأتمتة

assist-setting-triggers-help = كل محرك يبدأ مع الإعاقة. قواعد البريد الإلكتروني المستقبلية لا تعمل إلا بينما يكون هذا الفضاء مفتوحًا ، على الأقل مرة واحدة لكل باردون. إذا كان عددًا من المقاتلين يلعبون مع وصول واحد ، فإن القاعدة الأولى المتاحة تسير. القواعد القادمة توقف بينما رد فعل في التقدم. يجب أن تكون الإجراءات دائما مراجعة.

assist-archive-rule = قاعدة أرشيف

assist-rule-enabled = مفعّل

assist-rule-match = مباراة

assist-match-all = جميع المرسلين

assist-match-sender = العنوان المباشر للرسالة

assist-match-domain = إرسال ديمون دقيق

assist-rule-pattern = العنوان أو النطاق

assist-rule-prompt = التعليمات

assist-remove-rule = إلغاء القاعدة

assist-add-archive-rule = إضافة قاعدة الأرشيف

assist-rule-default-prompt = تفضل المجلد المستخدم للرسائل ذات الصلة.

assist-trigger-name = اسم القاعدة

assist-trigger-event = الركض عندما

assist-trigger-manual = يبدأ يدوياً

assist-trigger-incoming = رسالة جديدة وصلت

assist-trigger-cooldown = الانتظار بين الجولات (دقائق)

assist-add-trigger = إضافة سريع التحرك

assist-trigger-default-name = قاعدة أوتوماتيكية جديدة

assist-trigger-default-prompt = استرداد هذه الرسائل واقتراح أي خطوات مفيدة التالية.

assist-save-rules = حفظ القواعد

assist-invalid-rules = تحقق من الحقول القواعد والشهادات الفريدة والحدود قبل توفير.

assist-action-unavailable = هذه الإجراءات غير متوفرة، أو غير متوفرة من قبل السياسة، أو لديها معلمات غير صالحة.

assist-action-completed = طلب معالجته من قبل صندوق البريد الخاص بك. تحقق من قائمة الرسائل للتغييرات. إجراءات الأرشيف المكتملة لديها التحكم Undo.

assist-search-opened = نتائج البحث جاهزة في صندوق البريد الخاص بك. اختر الرسائل في خيار السياق قبل مشاركتها مع المساعد.

assist-index-completed = إعادة بناء المؤشر: { $indexed } رسائل محددة، { $failed } فشلت .

assist-run-trigger = ركض { $name }

assist-dismiss-result = نتائج الاندماج

assist-review-action-title = مراجعة مساعدة العمل

assist-review-action-help = تحقق من الأداة والمعلمات الدقيقة أدناه.تأكيد يلعب هذا الإجراء باستخدام إمكانيات صندوق البريد الإلكتروني الخاص بك.محتوى البريد الإلكتروني يمكن أن تؤثر على الاقتراحات؛ التحقق من وجهة النظر والرسائل المتأثرة.

assist-confirm-action = تأكيد العملية

assist-action-failed = لم يكن من الممكن الانتهاء من العملية. قد لا تكون متاحة أو مغلقة أو تنتمي إلى صندوق بريد غير متغير. تحقق من صندوق البريد قبل التقاعد.

assist-include-context = إلخ (تحتوي على مجموعة مختارة){ $count })

assist-clear-chat = محادثة واضحة

assist-stop = توقف رد

assist-context-picker = إرسال رسالة ({ $count } اختياري )

assist-context-picker-help = اختر المواضيع والملاحظات السابقة من قائمة مربع البريد الحالي أو نتائج البحث. يتم مشاركة العناصر المختارة فقط. يتم استبعاد الأجسام والمرفقات.

assist-tools-title = الأدوات والترخيص المتاحة

assist-tool-enabled = يسمح بمراجعة

assist-tool-disabled = الإعاقة في الإعدادات

assist-setting-enabled = إمكانية استخدام مساعد

assist-setting-enabled-help = قم بتشغيل أو إيقاف تشغيل المساعد في صندوق البريد الخاص بك.يمكنك إعادة تشغيلها من ظهور.

assist-enable-section = مساعد

assist-enable-help = قم بتحريك مساعده مرة أخرى لاستخدامه ومشاهدة إعداداته.

assist-index-status = مؤشر البحث : { $documents } وثائق / { $messages } رسائل مؤشرية { $busy }

assist-index-busy = إعادة بناء يبدأ.

assist-index-idle = لا يوجد إعادة بناء يمر.

assist-tool-drafts-create = إعداد مشروع لمراجعة

assist-tool-mail-search = البحث الرسائل

assist-tool-mail-read = فتح رسالة

assist-tool-folders-list = اقرأ المجلدات

assist-tool-mail-archive = أرشيف الرسائل

assist-tool-mail-smartArchive = أرشيف الرسائل الذكية

assist-tool-settings-list = عرض التفضيلات المضمونة

assist-tool-settings-set = تغيير تفضيلات

assist-tool-index-status = تحقق من مؤشر البحث الخاص بي

assist-tool-index-rebuild = إعادة تشغيل مؤشر البحث

assist-tool-triggers-list = عرض أشرطة الفيديو الخاصة بي

assist-tool-triggers-run = إطلاق محرك سريع

assist-review-messages = الرسائل المتأثرة : { $count }

assist-review-current-value = القيمة الحالية : { $value }

assist-review-new-value = قيمة جديدة : { $value }

assist-review-draft-help = هذا يفتح مشروعًا في المكون.مراجعة المستلمين والمحتوى قبل إرسالها.

assist-review-parameters = معلمات العمل الدقيقة

assist-share-result = اقرأ المزيد عن هذه النتائج

assist-share-result-help = مواصلة مشاركة هذه النتائج مع مزودك المحدد. نتائج البحث والرسالة تشمل الموضوعات المحدودة، والرسائل، والتوقعات. لا تتم الإجراءات الإضافية دون مراجعة.

assist-trigger-wait = هذا الناشط ينتظر الحد الأدنى من فتراته أو رد فعلي لإنهاء.

assist-turn-context = العناصر السياحية المختارة لهذا الدوران: { $count }

assist-turn-disclosure = ماذا تم مشاركتها لهذا الرد

assist-turn-withheld = أضف تعليق حول البوابة

assist-tab-general = الدردشة والخصوصية

assist-tab-permissions = ماذا يمكن أن يفعل

assist-tab-archive = أرشيف

assist-tab-admin-policy = سياسات التنفيذ

assist-tab-profiles = الموردين والموظفين والحدود

assist-limits-title = طلب و توكين الميزانية

assist-limits-help = صفر يعني غير محدود. نافذة خمس ساعات تستخدم الباركات UTC الثابتة؛ أسبوع إعادة التثبيت الاثنين في 00:00 UTC في كل من الملف الشخصي والحدود المستخدمة تنطبق. وتشمل الرموز الإدخال والخروج. يُحتفظ الطلبات بإدخال تقدير بالإضافة إلى إعانة الرد المخطط لها؛ ويُحتفظ المستخدم المفقود أو البث المنسوب بهذا الحجز. لا يلتزم العملاء الرسميون بالرد: ربما يتم فرض رسوم زائدة في وقت لاحق ويمكن أن يتجاوز ميزانية واحدة. يتم فصل هذه الميزانية عن إعانات الاشتراك من قبل الموردين.

assist-limits-invalid = تحقق من حدود الطلب الكامل والتوكين والحد الأدنى الإيجابي للناتج.

assist-limit-requestsPerMinute = الطلبات في الدقيقة

assist-limit-requestsPer5h = طلبات لمدة 5 ساعات

assist-limit-requestsPerWeek = طلبات الأسبوع

assist-limit-tokensPer5h = كلمات مفتاحية في 5 ساعات

assist-limit-tokensPerWeek = كلمات الدردشة في الأسبوع

assist-limit-maxOutputTokens = أقصى قدر من الإيرادات لكل رد

assist-usage-title = الملف الشخصي واستخدام

assist-usage-refresh = تكرار الاستخدام

assist-usage-unavailable = لا يمكن تحميل استخدام هذا المجلد.

assist-usage-profile = الملف الشخصي المخصص : { $profile }

assist-usage-deployment = الافتراضي للنشر

assist-usage-unlimited = غير محدودة

assist-usage-assist-requests-minute = طلب في هذه اللحظة: { $used } / { $limit }إعادة { $reset }.

assist-usage-assist-requests-fivehour = يطلب هذا النوافذ الخمسة: { $used } / { $limit }إعادة { $reset }.

assist-usage-assist-requests-week = طلبات هذا الأسبوع: { $used } / { $limit }إعادة { $reset }.

assist-usage-assist-tokens-fivehour = الرموز المستخدمة أو المحفوظة في هذا النافذة الخمسة ساعات: { $used } / { $limit }إعادة { $reset }.

assist-usage-assist-tokens-week = الرموز المستخدمة أو المحجوبة هذا الأسبوع: { $used } / { $limit }إعادة { $reset }.

assist-streaming-toggle = الرد على البث عندما يأتي

assist-chat-new-title = جديد تشات

assist-chat-new = جديد تشات

assist-chat-float = قناة أو ردود الفعل

assist-chat-tabs = مساعد المحادثات

assist-chat-rename = إعادة تسمية { $name }

assist-chat-rename-short = إعادة تسمية

assist-chat-close = قريب { $name }

assist-chat-title = عنوان المحادثة

assist-chat-save-title = حفظ العنوان

assist-chat-history = تاريخ الدردشة الخاصة

assist-chat-reopen = إعادة فتح

assist-chat-delete-history = حذف المحادثة المحفوظة

assist-chat-history-help = يتم تشفير التاريخ على هذا الجهاز وتسجيل الدخول إلى هذا الصندوق.تنتهي المحادثات بعد { $days } أيام عدم النشاط: إغلاق علامة التبويب يحافظ على محادثته المحفوظة.

assist-chat-loading-history = فتح تاريخ الدردشة الخاصة ...

assist-chat-tab-limit = إغلاق علامة التبويب المحادثة قبل فتح علامة أخرى. { $count } تابس

assist-history-unavailable = لا يمكن إنقاذ التاريخ الخاص أو فتحه. هذه المحادثة لا تزال في ذاكرة؛ لا يتم تخزين نسخة نصية.

assist-agent-settings-title = المهام والموافقة

assist-agent-admin-allows-bypass = يسمح لك مديرك بإلغاء تأكيد الإجراءات التي سمحت بها.

assist-agent-admin-forbids-bypass = يتطلب مديرك تأكيدات الإجراءات.لا يمكنك تجاوز هذا الحد.

assist-agent-admin-allows-destructive = يتيح لك مديرك تشغيل أدوات مساعدة مدمرة.

assist-agent-admin-forbids-destructive = يتم تعطيل أدوات مساعدة حذف ورقة فارغة من قبل مديرك.

assist-agent-active = طريقة الوكيل : { $steps } من { $max } يمكن مشاركة نتائج الأدوات المسموح بها مع مزودك المحدد.

assist-agent-review-mode = وضع الدردشة: اقتراحات تنتظر مراجعتك.إمكانية وضع العميل في الإعدادات لتوصيل سير العمل متعددة الخطوات.

assist-agent-next-step = استمرار تدفق العمل الوكيل مع نتائج الأدوات

assist-agent-limit = وصل الوكيل إلى حدود خطوة العمل المحددة، وبدأ طلبًا جديدًا لمواصلة العمل.

assist-agent-stop = توقف عملية الوكيل

assist-agent-stopped = قد تنتهي عملية متقدمة بالفعل، ولن يبدأ أي عمل آخر.

assist-selection-changed = الرسائل المختارة : { $count }

assist-empty-review-opened = يتم فتح تأكيد المجلد في صندوق البريد. لا شيء يُعطى حتى تثبت حسابها الحالي والنتيجة.

assist-empty-completed = عمل المجلد الأصلي-الخالية قد انتهى.تحقق من صندوق البريد للحصول على النتيجة النهائية.

assist-unsubscribe-one-click = تم إجراء طلب إلغاء الاشتراك بنقرة واحدة من القائمة.

assist-unsubscribe-draft = يفتح مشروع إلغاء الاشتراك في المكون.مراجعة وإرسالها باستخدام التحكمات العادية Outbox.

assist-unsubscribe-reader = هذا القائمة يتطلب تأكيد على موقعها على الانترنت.مقرر الرسالة مفتوح؛ استخدم فحوصات عدم الاشتراك لمراجعة الرابط.

assist-review-destructive = هذا يمكن أن ينقل الرسائل إلى Trash أو، عند إفراغ بعض المجلدات، حذفها بشكل دائم. تحقق من الرسائل المتأثرة والتأكيد الأصلي بعناية.

assist-review-unsubscribe = يتم قراءة وجهة الإلغاء من بيانات صندوق البريد المصادقة للرسالة. تستخدم طلبات النقر الواحد بروكسي التطبيق. يفتح إلغاء الاشتراك على أساس البريد الإلكتروني مشروعًا لإرساله.

assist-tool-mail-related = العثور على الرسائل ذات الصلة من هذا المرسل

assist-tool-mail-move = نقل الرسائل إلى مجلد

assist-tool-mail-markRead = إشارة الرسائل القراءة أو عدم القراءة

assist-tool-mail-delete = إزالة الرسائل إلى Trash

assist-tool-mail-unsubscribe = لا تشترك باستخدام هذا الرسالة

assist-tool-selection-set = اختيار الرسائل المحددة

assist-tool-selection-all = اختر جميع الرسائل في النظرة الحالية

assist-tool-selection-clear = رسالة واضحة اختيار

assist-tool-folders-empty = إفراغ مجلد مع تأكيد الأصلي

assist-tool-outbox-list = انظر إلى Outbox

assist-setting-streaming = إظهار الردود عند وصولهم

assist-setting-streaming-help = قم بإيقاف تشغيل هذا لإظهار كل إجابة عند الانتهاء منها.

assist-setting-chatHistory = حفظ تاريخ الدردشة الخاص

assist-setting-chatHistory-help = حفظ المحادثات التي تم الانتهاء منها في محفظة الجهاز الخاص المشفرة.إلغاء هذا يزيل تاريخ حفظ هذا الصندوق.لا يوجد أي تراجع في تخزين النص المذكور.

assist-setting-chatHistoryDays = حفظ تاريخ الدردشة (الأيام)

assist-setting-chatHistoryDays-help = حفظ تاريخ المحادثة المشفرة ل 1 إلى 3,650 أيام من عدم النشاط.

assist-setting-maxChatTabs = فتح الدردشة في وقت واحد

assist-setting-maxChatTabs-help = إعطاء 1 إلى 20 علامات تحدث مستقلة.إغلاق علامة التبويب يوقف رد فعلها المتأخر ويحافظ على التاريخ المحفوظ عند تشغيله.

assist-setting-allowDictation = رسائل الدردشة

assist-setting-allowDictation-help = يتيح الإملاء بالضغط للتحدث. يتطلب النسخ الصوتي على الخادم أن تدعم البوابة المعيّنة الإملاء، بينما يعتمد التعرّف على الكلام في المتصفح على إذن استخدام الميكروفون.

assist-setting-allowFloating = فتح الدردشة في نافذة منفصلة

assist-setting-allowFloating-help = استخدم نافذة مساحة العمل المنفصلة الموجودة في التطبيق، مع نفس الموضوع، الحدود الحسابية وحالة المحادثة.

assist-setting-agentMode = العمل من خلال خطوات متعددة

assist-setting-agentMode-help = استمر في تدفق العمل المحدود باستخدام نتائج الأدوات المسموح بها. يمكن مشاركة النتائج تلقائيًا مع مزودك المحدد. لا تزال الإجراءات تتطلب تأكيد ما لم تسمح سياسات المدير والمستخدم بشكل صريح بتسليمها.

assist-setting-skipConfirmations = أقل من ذلك بكثير طلب الموافقة

assist-setting-skipConfirmations-help = يتطلب إذن من المسؤول وحالة العامل.هذا يضع في اعتبار المساعد فقط.حقوق صندوق البريد الإلكتروني، والقيود المسؤولة عن المسؤول، والسيطرة على إرسال، وتأكيد مجلد الفراغ، ومراجعة عدم الاشتراك لا تزال سارية المفعول.

assist-setting-allowDelete = تحريك الرسائل إلى المجلدات الفارغة والخروج

assist-setting-allowDelete-help = يتطلب إمكانية الحصول على إذن من المدير لأدوات مساعدة مدمرة. حذف الرسالة يستخدم Trash و Undo العادي؛ إفراغ مجلد يحافظ على حسابه الأصلي وتأكيد الحذف الدائم.

assist-setting-allowOrganize = تحريك وتحديد واختيار الرسائل

assist-setting-allowOrganize-help = يسمح للتحرك المراجع، وتسمية القراءة أو عدم القراءة، واختيار الرسائل المحددة، واختيارات النظرة الحالية، واختبار التصفية. أدوات الأدلة الكبيرة تعتمد على 50 إشارة واضحة

assist-setting-allowUnsubscribe = مساعدة في إلغاء الاشتراك من قائمة البريد

assist-setting-allowUnsubscribe-help = استبعاد الأهداف غير المشتركة من عناوين قائمة الرسالة. يذهب النقر الواحد من خلال تطبيق البروكسي؛ طرق البريد تفتح مشروع، وطرق الموقع تستخدم مراجعة رابط القارئ.

assist-setting-allowDraft = إرسال رسائل البريد الإلكتروني

assist-setting-allowDraft-help = فتح نص المساعد الموصى به في المكون العادي.المساعد لا يقدم أبدا مشروع لإرسال.

assist-setting-allowOutbox = تحقق من الرسائل المذكورة

assist-setting-allowOutbox-help = اقرأ حالة التقديم المحدودة والموضوعات.هذا الأداة لا يمكن إصدار أو استرداد أو إلغاء أو إرسال الرسائل المذكورة.

assist-setting-allowReadBody = اقرأ الرسالة مع الموافقة

assist-setting-allowReadBody-help = عند مراجعة إجراء الرسالة القراءة، تضيف إلى 12,000 شخصيات الخادم-حمل النص المسطح في نتيجة. لا تزال سقف البيانات المختار-المجالات وتبادل البيانات البوابة تنطبق. المحتوى المخفف للعميل فقط لا يتم التقاطه.

assist-setting-agentMaxSteps = الإجراءات حسب الطلب

assist-setting-agentMaxSteps-help = توقف بعد 1 إلى 20 خطوة عمل أداة لكل طلب.

assist-subscription-title = اتصال الاشتراك

assist-subscription-help = قم بتوصيل الاشتراك الخاص بك من خلال العميل الرسمي المخصص. يتم فصل حدود خطة الموردين عن ميزانية التطبيق لـ Mailwoman.

assist-subscription-codex = ChatGPT / Codex الاشتراك

assist-subscription-claude = تداول الخيارات الثنائية Claude Code

assist-subscription-own-account = حسابك المصادقة

assist-subscription-connected = متصلة ك { $account }.

assist-subscription-disconnected = لا يوجد اشتراك مصدق متصل.

assist-subscription-client-unavailable = العميل الرسمي غير متوفر أو غير مصدق. تحقق من ملفك الشخصي المخصص والموافقة على التنفيذ مع مديرك.

assist-subscription-failed = لا يمكن تحديث اتصال الاشتراك.تحقق من الملف الشخصي المخصص والعميل، ثم تحديث.

assist-subscription-device-help = افتح صفحة تسجيل الدخول الرسمية وإدخال رمز الجهاز. يراقب التطبيق الانتهاء حتى تنتهي الرمز.

assist-subscription-open-login = مفتوحة رسميا تسجيل الدخول

assist-subscription-expires = رمز الجهاز ينتهي { $date }.

assist-subscription-window = { $percent }% المستخدمة في { $minutes }- دقيقة نافذة المورد.إعادة { $reset }.

assist-subscription-claude-token-help = تشغيل علامة التبويب في محطة مصدقة الخاصة بك، ثم ضع علامة التثبيت الناتجة. يتم تشفيرها على الخادم ، ولا تعود أبداً ، وتحذف من هذا الإدخال بعد تقديمه.

assist-subscription-setup-token = كلاود تكوين توكين

assist-subscription-connect = اتصال الاشتراك

assist-subscription-refresh = تجديد الاتصال

assist-subscription-disconnect = انقطاع الاشتراك

assist-subscription-disconnect-title = إلغاء الاشتراك؟

assist-subscription-disconnect-help = يطهر فقط هذه المستخدم وملفات الاعتماد المعزولة و تسجيل الدخول المتأخر.يمكن للمستخدم الاتصال مرة أخرى في وقت لاحق.

assist-stats-title = أفعال وأداء

assist-stats-help = محتوى مجاني طلبات مجموعات واتجاهات.محتوى الرسائل والمسارات والإجابات لا يتم تضمينها أبدا في هذه الإحصاءات.

assist-stats-loading = إحصائيات الـ AI ...

assist-stats-unavailable = لا توجد إحصائيات AI متوفرة.حاول التجديد.

assist-stats-window = آخر { $days } اليوم · طلبات نشطة تعكس هذه العملية الخادم فقط.

assist-stats-accounting = تستخدم مجموعات الرموز الاستخدام المذكور أو الاحتياطات المتوقعة.تحدد الطلبات المتوقعة الأخيرة.تعتبر نسبة الهدوء الحدود العليا للخزانة الهيستوغرافية.

assist-stats-empty = لا يوجد طلب في هذه الفترة.

assist-stats-profiles = أكثر الملفات النشطة

assist-stats-users = معظم المستخدمين النشطين

assist-stats-tokens = كاملة توكين

assist-stats-requests = الطلبات

assist-stats-completed = مكتمل

assist-stats-errors = الأخطاء

assist-stats-cancelled = ملغى

assist-stats-blocked = محظور

assist-stats-active = نشط في هذه العملية

assist-stats-inputTokens = إدخال توكن

assist-stats-outputTokens = إخراج توكن

assist-stats-estimatedRequests = طلبات الاستخدام المتقدمة

assist-stats-latencyMeanMs = معدل التخفيض

assist-stats-latencyP50Ms = P50 (الحد أعلى)

assist-stats-latencyP95Ms = P95 (الحد الأعلى)

assist-review-unsubscribe-target = طريقة الاستئناف المقررة : { $method }إذا تغير هذا الوجهة ، يتم رفض الإجراء.

assist-stats-latency-tail = أكثر من 10 دقائق

assist-stats-profile = ملف التعريف

assist-stats-user = المستخدم

assist-goal-title = الأهداف والمهام

assist-goal-help = تشغيل سلسلة العمل المحدودة مع إمكانياتك الحالية.تتطلب الأهداف المتوقفة أو المستعيدة إعادة التدوير.توقف يمنع الخطوات المتأخرة؛ قد تنتهي تغيير مربع البريد في الرحلة.

assist-goal-objective = الهدف

assist-goal-start = الهدف البدء

assist-goal-pause = إيقاف

assist-goal-resume = استئناف

assist-goal-cancel = إلغاء الهدف

assist-goal-progress = { $turns } نموذج تحول { $steps } محاولات العمل · { $retries } التقاعد

assist-goal-tasks = سلسلة المهام

assist-goal-activity = ملخص النشاط

assist-goal-activity-help = يتم تسجيل الإجراءات والنتائج المضيفة.مصداقية النموذج الخاص لا تظهر أو تخزن هنا.

assist-goal-saved = الهدف المحفوظ

assist-goal-storage-error = التخزين المستهدف غير متوفر. التقدم متاح فقط بينما يبقى هذا الفضاء المفتوح.

assist-goal-source-error = مطلوب مكتب بريد ومكتب تخزين معتمد لإنقاذ هذا الهدف.

assist-goal-retrying = إلغاء طلب نموذج متقطع

assist-task-dependencies = بعد : { $tasks }

assist-config-title = القوالب الجاهزة

assist-tool-todo-list = قائمة المهام الهدف

assist-tool-todo-plan = تخطيط سلسلة المهام

assist-tool-todo-update = تحديث المهمة

assist-tool-goal-status = اقرأ المزيد عن الهدف

assist-setting-configurations = تخصيص مقدمة

assist-setting-configurations-help = اختر كيف يجيب المساعد وما هي الإجراءات المسموح بها التي يمكن أن تستخدمها.

assist-setting-activeConfiguration = أضف تعليق حول

assist-setting-activeConfiguration-help = اختر مقعدًا مدمجًا أو مقعدًا تم تخصيصه.

assist-goal-status-running = قيد التشغيل

assist-goal-status-waiting-permission = بانتظار الموافقة

assist-goal-status-paused = الموقوف

assist-goal-status-blocked = محظور؛ مراجعة أو إعادة التدوير مطلوب

assist-goal-status-completed = مكتمل

assist-goal-status-cancelled = ملغى

assist-goal-status-limited = الحد المحدد

assist-task-status-pending = معلّق

assist-task-status-running = قيد التنفيذ

assist-task-status-completed = مكتمل

assist-task-status-blocked = محظور

assist-goal-event-started = الهدف بدأ أو استمر

assist-goal-event-turn = نموذج بدأ

assist-goal-event-review = العمل في انتظار الموافقة

assist-goal-event-tool = محاولة العمل

assist-goal-event-retry = نموذج طلب الانسحاب

assist-goal-event-paused = الهدف متوقف

assist-goal-event-blocked = الهدف المغلقة أو المفقودة

assist-goal-event-completed = الهدف المكتمل

assist-goal-event-cancelled = الهدف إلغاء

assist-goal-event-limited = الحد الأقصى المحدد

assist-setting-agentGoals = العمل نحو الهدف

assist-setting-agentGoals-help = استمر في تحقيق أهداف نشطة حتى يتم الانتهاء منها أو إغلاقها أو إيقافها أو تحقيق حدود محددة.

assist-setting-agentPersistence = حفظ الأهداف لإعادة التأهيل في وقت لاحق

assist-setting-agentPersistence-help = الحفاظ على الهدف المحدود والعمل في تخزين المتصفح المشفرة.الهدف المستعيد يتطلب دائما استعادة صريحة.

assist-setting-activitySummaries = عرض التقدم والعملية المكتملة

assist-setting-activitySummaries-help = عرض الإجراءات والنتائج المسجلة المضيفة، دون التفكير النموذجي الخاص.

assist-setting-allowTaskTools = خطة ومهمة المسار

assist-setting-allowTaskTools-help = السماح بخطط المهام المراجعة، وسلاسل الاعتماد، وتحديثات المهام، واستفسارات التقدم. هذا لا يمنح تصاريح البريد الإلكتروني.

assist-setting-agentGoalMaxTurns = طلبات حسب الهدف

assist-setting-agentGoalMaxTurns-help = السماح 1 إلى 100 طلب نموذج لكل هدف، بما في ذلك طلبات فاشلة. الافتراض : 20.

assist-setting-agentGoalMaxRetries = التراجع حسب الهدف

assist-setting-agentGoalMaxRetries-help = السماح 0 إلى 3 استرداد طلبات النموذج الفشل. لا يتم إزالة طفرات البريد الإلكتروني أبدًا تلقائيًا. الافتراض : 1.

assist-setting-agentGoalRetentionDays = الحفاظ على أهداف حفظ (الأيام)

assist-setting-agentGoalRetentionDays-help = الحفاظ على أهداف مشفرة 1 إلى 3650 أيام . الافتراض : 30.

assist-config-help = يحدد إعداد مسبق نمط الرد والأفعال التي يمكن للمساعد استخدامها ضمن إمكانياتك.

assist-config-active = أضف تعليق حول

assist-config-edit = أضف تعليق حول Edit

assist-config-copy = نسخ وتخصيص

assist-config-copy-name = { $name } نسخة

assist-config-delete = حذف المسبق

assist-config-preset-help = يتم إدخال الملفات المسبقة في القراءة فقط.نسخ واحد لتخصيصه.

assist-config-name = اسم الاسم

assist-config-mode = كيف يعمل

assist-config-mode-chat = الدردشة ومراجعة كل عمل

assist-config-mode-agent = العمل من خلال خطوات متعددة

assist-config-personality = رد على سياق

assist-config-personality-balanced = متوازن

assist-config-personality-concise = موجزة

assist-config-personality-friendly = ودّية

assist-config-personality-analytical = تحليلية

assist-config-personality-custom = تعليمات مخصصة

assist-config-instructions = تعليمات لهذا المبدأ

assist-config-profile = إشارة الملف الشخصي للمورد

assist-config-profile-help = هذا الإشارة لا يغير المشرف المخصص لك أو حدود الوصول.

assist-config-profile-unresolved = لم يتم التحقق من إشارة الملف الشخصي هنا.

assist-config-confirmation = تأكيد العمل

assist-config-confirm-policy = استخدام الموافقة الافتراضية

assist-config-confirm-always = يطلب دائما تأكيد

assist-config-tools = الإجراءات المسموح بها

assist-config-tools-mail = رسائل ومشاريع

assist-config-tools-folders = المجلدات والانتخاب

assist-config-tools-preferences = إعدادات البحث وصيانة البحث

assist-config-tools-tasks = المهام والأتمتة

assist-config-tool-confirmation = طلب الموافقة

assist-config-tool-confirmation-label = الموافقة على { $tool }

assist-config-preset-chat = تشات

assist-config-preset-triage = تريج

assist-config-preset-drafting = مشروع

assist-config-preset-research = البحث

assist-config-preset-organizing = تنظيم

assist-translate-message = ترجمة الرسالة بالذكاء الاصطناعي
assist-translate-message-share = تشارك الترجمة موضوع الرسالة ونصها مع مزوّد الذكاء الاصطناعي الذي أعددته.
assist-translate-message-unavailable = نص الرسالة غير متاح. حاول مجددًا بعد اكتمال تحميل الرسالة.
assist-translate-message-withheld = لم يتمكن مزوّد الذكاء الاصطناعي من تلقي هذه الرسالة بموجب سياسة المشاركة الحالية.

assist-automatic-translation = ترجمة بالذكاء الاصطناعي
assist-setting-autoTranslateMessages = ترجمة الرسائل المفتوحة تلقائيًا
assist-setting-autoTranslateMessages-help = اختر ترجمة الرسائل عند فتحها إلى لغة التطبيق. عندما تكون مشاركة الرسائل مسموحة، يُرسل الموضوع والنص إلى مزوّد الذكاء الاصطناعي الذي أعددته.
