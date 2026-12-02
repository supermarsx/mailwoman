# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = مساعد الذكاء الاصطناعي
assist-admin-intro = يرسل مساعد الذكاء الاصطناعي محتوى البريد إلى نقطة نهاية الذكاء الاصطناعي المضبوطة هنا عندما يستخدم المستخدم إحدى أدواته: المسودة لأدوات الكتابة، وموضوع الرسالة المفتوحة ومعاينتها للدردشة، ونص البحث وموضوع بعض النتائج ونصها للبحث الدلالي. وما دام الوسم التلقائي ممنوحًا، يُرسَل موضوع كل رسالة يفتحها المستخدم ومعاينتها في كل مرة تُفتح فيها، دون أن يطلب المستخدم ذلك. ولا يمكنه إرسال البريد أو حذفه أو قبوله. ويُحجب المحتوى المشفّر من طرف إلى طرف والمرفقات ما لم تسمح بها أدناه.
assist-admin-load-unreadable = تتعذّر قراءة إعدادات مساعد الذكاء الاصطناعي المخزّنة: مفتاح API الخاص بها لا يُفتح بمفتاح هذا الخادم (MW_SERVER_KEY). حُفظت بمفتاح آخر أو تم تغييرها. مساعد الذكاء الاصطناعي معطّل. املأ النموذج، بما في ذلك مفتاح API، واحفظه لاستبدالها.
assist-admin-load-error = تعذّر تحميل إعدادات مساعد الذكاء الاصطناعي. الحفظ معطّل حتى لا تُستبدل الإعدادات المخزّنة.
assist-admin-status-running = مساعد الذكاء الاصطناعي قيد التشغيل. تذهب الطلبات إلى { $host }.
assist-admin-status-running-pending = مساعد الذكاء الاصطناعي يعمل بالإعدادات التي بدأ بها الخادم. تسري التغييرات المحفوظة عند إعادة تشغيل الخادم.
assist-admin-status-off = مساعد الذكاء الاصطناعي معطّل. يُرفض كل طلب إليه.
assist-admin-status-pending = مساعد الذكاء الاصطناعي ليس قيد التشغيل. تسري الإعدادات المحفوظة عند إعادة تشغيل الخادم.
assist-admin-status-local-program-not-allowed = مساعد الذكاء الاصطناعي ليس قيد التشغيل. البرنامج المُعدّ { $program } غير مُدرج في MW_ASSIST_LOCAL_PROGRAMS على الخادم، لذا لم يشغّله الخادم.
assist-admin-status-no-endpoint = مساعد الذكاء الاصطناعي مفعّل لكنه ليس قيد التشغيل لعدم إعداد نقطة نهاية قابلة للاستخدام.
assist-admin-stop = إيقاف مساعد الذكاء الاصطناعي الآن
assist-admin-stop-note = يسري الإيقاف فورًا على جميع المستخدمين ويبقى ساريًا بعد إعادة التشغيل.
assist-admin-resume = تشغيل مساعد الذكاء الاصطناعي
assist-admin-resume-note = إذا بدأ الخادم ومساعد الذكاء الاصطناعي معطّل، فإن تشغيله يسري عند إعادة تشغيل الخادم.
assist-admin-kill-error = تعذّر تغيير حالة تشغيل مساعد الذكاء الاصطناعي.
assist-admin-endpoint = نقطة النهاية
assist-admin-endpoint-note = يتصل الخادم بنقطة النهاية هذه؛ ولا تتصل بها المتصفحات أبدًا. تسري التغييرات عند إعادة تشغيل الخادم.
assist-admin-kind = نوع نقطة النهاية
assist-admin-kind-none = لا شيء
assist-admin-kind-open-ai-compatible = متوافقة مع OpenAI
assist-admin-kind-anthropic = الأنثروبولوجيا
assist-admin-kind-local-process = برنامج محلي
assist-admin-local-program-enable = لكي يشغّل مساعد الذكاء الاصطناعي برنامجًا على هذا الخادم، عيّن MW_ASSIST_LOCAL_PROGRAMS إلى المسار المطلق للبرنامج حيث يُشغَّل الخادم (افصل بين المسارات المتعددة بفواصل)، ثم أعد تشغيل الخادم.
assist-admin-local-program-note = يشغّل الخادم هذا البرنامج لكل طلب إلى مساعد الذكاء الاصطناعي ويمرّر إليه الطلب عبر الإدخال القياسي، بما في ذلك نص الرسالة الذي حدده المستخدم. ويقرأ الرد من الإخراج القياسي للبرنامج. لا يمكن اختيار إلا البرامج المدرجة في MW_ASSIST_LOCAL_PROGRAMS على الخادم.
assist-admin-local-program = البرنامج
assist-admin-local-program-unlisted = { $program } (غير مُدرج)
assist-admin-local-program-unlisted-note = هذا البرنامج غير مُدرج في MW_ASSIST_LOCAL_PROGRAMS، لذا لا يشغّله الخادم ولن يقبله عند الحفظ. اختر برنامجًا مُدرجًا أو نوع نقطة نهاية آخر.
assist-admin-local-program-required = اختر البرنامج المراد تشغيله.
assist-admin-local-args = الوسائط، واحدة في كل سطر
assist-admin-local-args-note = يُمرَّر كل سطر إلى البرنامج كوسيطة واحدة. لا تُستخدم أي صدفة (shell).
assist-admin-base-url = عنوان URL الأساسي
assist-admin-base-url-required = أدخل عنوان URL الأساسي لنقطة النهاية، بدءًا بـ http:// أو https://.
assist-admin-api-key = مفتاح API
assist-admin-api-key-stored = يوجد مفتاح مخزّن. لا يعرضه الخادم مرة أخرى.
assist-admin-api-key-replace = استبدال مفتاح API
assist-admin-api-key-replace-placeholder = اتركه فارغًا للاحتفاظ بالمفتاح المخزّن
assist-admin-api-key-remove = إزالة المفتاح المخزّن
assist-admin-api-key-keep = الاحتفاظ بالمفتاح المخزّن
assist-admin-api-key-remove-pending = ستتم إزالة المفتاح المخزّن عند الحفظ.
assist-admin-chat-model = نموذج المحادثة
assist-admin-embed-model = نموذج التضمين
assist-admin-stt-model = نموذج تحويل الكلام إلى نص
assist-admin-model = النموذج
assist-admin-anthropic-version = إصدار API
assist-admin-max-tokens = الحد الأقصى لرموز الرد
assist-admin-default-placeholder = الإعداد الافتراضي للخادم
assist-admin-grants = القدرات
assist-admin-grants-note = لا يمكن استخدام إلا القدرات المحددة هنا.
assist-admin-cap-summarize = التلخيص
assist-admin-cap-draft = الصياغة وإعادة الصياغة
assist-admin-cap-grammar = القواعد
assist-admin-cap-dictation = الإملاء
assist-admin-cap-search-semantic = البحث الدلالي
assist-admin-cap-auto-tag = التصنيف التلقائي
assist-admin-cap-recap = الخلاصة
assist-admin-cap-assistant = محادثة مساعد الذكاء الاصطناعي
assist-admin-ceilings = حدود البيانات
assist-admin-ceilings-note = تنطبق هذه الحدود على كل طلب، أيًا كانت القدرة.
assist-admin-accounts = معرّفات الحسابات التي يجوز إرسال بريدها، واحد في كل سطر
assist-admin-accounts-note = إذا لم يُدرج أي حساب، فلن يُرسل أي محتوى بريد إلى نقطة النهاية.
assist-admin-folders = معرّفات المجلدات المقصور عليها الإرسال، واحد في كل سطر
assist-admin-folders-note = إذا لم يُدرج أي مجلد، فكل مجلدات الحسابات المدرجة مسموح بها.
assist-admin-allow-e2ee = السماح بإرسال المحتوى المشفّر من طرف إلى طرف
assist-admin-allow-attachments = السماح بإرسال المرفقات
assist-admin-save = حفظ الإعدادات
assist-admin-saved = تم الحفظ.
assist-admin-saved-pending = تم الحفظ. يسري التغيير عند إعادة تشغيل الخادم.
assist-admin-save-error = لم تُحفظ الإعدادات.
assist-admin-save-not-allowed = لم تُحفظ الإعدادات لأن الخادم لا يسمح بهذا البرنامج. لا يمكن استخدام إلا البرامج المدرجة في MW_ASSIST_LOCAL_PROGRAMS.

assist-admin-unavailable = لا يوفّر هذا الخادم إعدادات مساعد الذكاء الاصطناعي.
assist-admin-off = متوقف
assist-admin-kind-help = الجهة التي يرسل إليها الخادم طلبات مساعد الذكاء الاصطناعي؛ يوقف «لا شيء» نقطة النهاية دون إيقاف المساعد.
assist-admin-kind-help-no-local = الجهة التي يرسل إليها الخادم طلبات مساعد الذكاء الاصطناعي. يمكن اختيار برنامج محلي بمجرد أن يدرج MW_ASSIST_LOCAL_PROGRAMS واحدًا حيث يبدأ الخادم.
assist-admin-base-url-help = عنوان واجهة API لنقطة النهاية؛ مطلوب لنقطة نهاية متوافقة مع OpenAI، واختياري لـ Anthropic.
assist-admin-api-key-help = للكتابة فقط: يخزنه الخادم مختومًا ولا يعرضه مرة أخرى؛ ويؤدي تغيير النوع أو عنوان URL الأساسي إلى إسقاط المفتاح المخزَّن.
assist-admin-chat-model-help = النموذج المستخدم للملخصات والمسودات والمحادثة؛ إذا تُرك فارغًا يُستخدم الافتراضي للخادم.
assist-admin-embed-model-help = النموذج المستخدم للبحث الدلالي؛ إذا تُرك فارغًا يُستخدم الافتراضي للخادم.
assist-admin-stt-model-help = النموذج المستخدم للإملاء؛ إذا تُرك فارغًا يُستخدم الافتراضي للخادم.
assist-admin-model-help = نموذج Anthropic؛ إذا تُرك فارغًا يُستخدم الافتراضي للخادم.
assist-admin-anthropic-version-help = ترويسة anthropic-version المرسلة مع كل طلب؛ إذا تُركت فارغة يُستخدم الافتراضي للخادم.
assist-admin-max-tokens-help = أطول رد يُطلب؛ إذا تُرك فارغًا يُستخدم الافتراضي للخادم.
assist-admin-local-args-label = الوسائط
assist-admin-accounts-label = معرّفات الحسابات التي يجوز إرسال بريدها
assist-admin-accounts-none = لا حساب: لا يُرسل أي محتوى بريد.
assist-admin-folders-label = معرّفات المجلدات لحصر الإرسال فيها
assist-admin-folders-none = لا مجلد: كل مجلدات الحسابات المدرجة.
assist-admin-allow-e2ee-help = يحجب إيقافه المحتوى المشفّر من طرف إلى طرف عن كل طلب.
assist-admin-allow-attachments-help = يحجب إيقافه المرفقات عن كل طلب.
assist-admin-rate-heading = حد المعدل
assist-admin-rate-group-help = عدد الطلبات في الدقيقة التي يمكن لكل حساب إرسالها إلى نقطة نهاية مساعد الذكاء الاصطناعي؛ وقد يُحتسب البحث الدلالي حتى 33 طلبًا. يقرأ الخادم هذه القيمة عند بدء التشغيل؛ وإذا ضُبط MW_ASSIST_RATE_LIMIT_PER_MIN فله الأولوية.
assist-admin-rate-unavailable = لا يوفّر هذا الخادم حد المعدل في وحدة التحكم بعد؛ ويُضبط عبر MW_ASSIST_RATE_LIMIT_PER_MIN حيث يبدأ الخادم.
assist-admin-rate-limit = الطلبات في الدقيقة
assist-admin-rate-limit-help = القيمة 0 تعني بلا حد. والحد الأقصى 10000.
assist-admin-rate-none = 0 (بلا حد)
assist-admin-stop-title = إيقاف مساعد الذكاء الاصطناعي للجميع؟
assist-admin-stop-body = سيُرفض كل طلب إلى مساعد الذكاء الاصطناعي من الآن فصاعدًا، لكل مستخدم، إلى أن يُشغَّل مرة أخرى. يُحتفظ بالإعدادات.
assist-admin-stopped-done = تم إيقاف مساعد الذكاء الاصطناعي.
assist-admin-resumed-done = تم تشغيل مساعد الذكاء الاصطناعي.
assist-profiles-title = ملفات تعريف المزوّد
assist-profiles-intro = ملف التعريف هو نقطة نهاية لمزوّد ذكاء اصطناعي واحد مع نموذجه ومفتاح API وخيارات الطلب. عيّن ملف تعريف للنشر كله، أو لنطاق، أو لمستخدم واحد. إذا لم يُعيَّن ملف تعريف، تُستخدم نقطة النهاية أعلاه. يمر كل طلب لملف تعريف عبر فحوصات العناوين الصادرة: لا يستطيع ملف التعريف الوصول إلى عنوان خاص أو محلي ما لم يُمنح ذلك العنوان أدناه.
assist-profiles-loading = جارٍ تحميل ملفات التعريف…
assist-profiles-empty = لا توجد ملفات تعريف بعد.
assist-profiles-col-name = الاسم
assist-profiles-col-provider = المزوّد
assist-profiles-col-endpoint = نقطة النهاية
assist-profiles-col-model = النموذج
assist-profiles-col-key = مفتاح API
assist-profiles-col-egress = الوصول إلى العناوين
assist-profiles-col-actions = الإجراءات
assist-profiles-key-stored = مخزَّن
assist-profiles-key-none = لا شيء
assist-profiles-egress-granted = مُنح عنوان محلي
assist-profiles-egress-public = العناوين العامة فقط
assist-profiles-test = اختبار ملف التعريف
assist-profiles-test-running = جارٍ الاختبار…
assist-profiles-test-ok-in = تمت الإجابة خلال { $duration }.
assist-profiles-test-failed-after = فشل بعد { $duration }: { $reason } { $detail }
assist-profiles-edit = تعديل
assist-profiles-delete = حذف
assist-profiles-delete-confirm = حذف { $name }؟ سيفقد المستخدمون المعيَّنون له مساعد الذكاء الاصطناعي إلى أن يُعيَّن لهم ملف تعريف آخر.
assist-profiles-cancel = إلغاء
assist-profiles-add = إضافة ملف تعريف
assist-profiles-new-title = ملف تعريف جديد
assist-profiles-edit-title = تعديل { $name }
assist-profiles-preset = إعداد مسبق
assist-profiles-verified-mock = اختُبر مقابل محاكاة محلية لصيغة هذا الطلب، وليس مقابل الخدمة الحية للمزوّد.
assist-profiles-unverified = لم يُختبر. تحقق من نقطة النهاية واسم النموذج لدى المزوّد، ثم استخدم «اختبار ملف التعريف».
assist-profiles-name = الاسم
assist-profiles-endpoint = عنوان URL لنقطة النهاية
assist-profiles-needs-grant = نقطة النهاية هذه على هذا الجهاز أو على الشبكة المحلية. تُرفض الطلبات إلى { $destination } إلى أن تُمنح ضمن «نقاط النهاية المحلية».
assist-profiles-model = النموذج
assist-profiles-api-key = مفتاح API
assist-profiles-key-stored-help = يوجد مفتاح مخزَّن. اترك الحقل فارغًا للإبقاء عليه، أو اكتب مفتاحًا جديدًا لاستبداله. لا يُعرض المفتاح المخزَّن أبدًا.
assist-profiles-remove-key = إزالة المفتاح المخزَّن
assist-profiles-options = خيارات الطلب
assist-profiles-options-help = اترك الحقل فارغًا لاستخدام الافتراضي للمزوّد. يشمل الحد الزمني الطلب كله، من الاتصال إلى آخر كلمة في الرد؛ والافتراضي 60000 مللي ثانية.
assist-profiles-max-tokens = الحد الأقصى لرموز الرد
assist-profiles-temperature = درجة الحرارة (من 0 إلى 2)
assist-profiles-timeout = الحد الزمني (مللي ثانية)
assist-profiles-save = حفظ ملف التعريف
assist-profiles-assign-title = من يستخدم أي ملف تعريف
assist-profiles-assign-help = تتفوق القيمة المعيّنة لمستخدم على قيمة نطاقه، وتتفوق قيمة النطاق على الافتراضي للنشر، ما لم تكن قيمة أوسع مقفلة. المستخدم المعيَّن له ملف تعريف لم يعد موجودًا لا يملك مساعد ذكاء اصطناعي؛ ولا تُرسل طلباته إلى أي مكان آخر.
assist-profiles-assign-unavailable = لا يوفّر هذا الخادم تعيين ملفات التعريف بعد.
assist-profiles-default = الافتراضي للنشر
assist-profiles-default-none = لا شيء (استخدام نقطة النهاية أعلاه)
assist-profiles-default-lock = مقفل: لا تستطيع النطاقات والمستخدمون استخدام ملف تعريف آخر
assist-profiles-default-save = حفظ الافتراضي
assist-profiles-default-saved = تم حفظ الافتراضي للنشر.
assist-profiles-assign-ids = معرّفات ملفات التعريف للجداول أدناه: { $ids }
assist-profiles-assign-label = ملف تعريف مزوّد الذكاء الاصطناعي
assist-profiles-by-domain = حسب النطاق
assist-profiles-by-user = حسب المستخدم
assist-profiles-grants-title = نقاط النهاية المحلية
assist-profiles-grants-help = لا يجوز لملف التعريف الوصول إلى عنوان الحلقة الراجعة أو الشبكة المحلية (Ollama وLM Studio وvLLM) إلا إذا كان مضيفه ومنفذه بالضبط مدرجين هنا. لا يمكن أبدًا منح عناوين الربط المحلي وعناوين البيانات الوصفية للسحابة. تُطلب منك عند الإضافة أو الإزالة الموافقة على أنك أنت.
assist-profiles-grants-empty = لم تُمنح أي نقاط نهاية محلية.
assist-profiles-grant-destination = المضيف والمنفذ
assist-profiles-grant-note = ملاحظة
assist-profiles-grant-add = منح
assist-profiles-grant-remove = إزالة { $destination }
assist-profiles-error-egress-refused = العنوان غير مسموح به (امنحه ضمن «نقاط النهاية المحلية» إن كان عنوانك)
assist-profiles-error-timeout = انقضى الحد الزمني
assist-profiles-error-connect = تعذّر إجراء اتصال
assist-profiles-error-unauthorized = رفض المزوّد مفتاح API
assist-profiles-error-not-found = لم يُعثر على نقطة النهاية أو النموذج
assist-profiles-error-rate-limited = بلغ حد معدل المزوّد
assist-profiles-error-rejected = رفض المزوّد الطلب
assist-profiles-error-upstream = أبلغ المزوّد عن خطأ
assist-profiles-error-bad-response = لم تكن الإجابة بالصيغة المتوقعة
assist-profiles-error-declined = رفض المزوّد الإجابة
assist-profiles-error-unsupported = لا يستطيع ملف التعريف هذا فعل ذلك

assist-profiles-tab-profiles = ملفات تعريف المزوّد

assist-profiles-tab-assignments = المستخدم والموضوعات

assist-profiles-tab-limits = سياسات المستخدمين والحدود

assist-profiles-tab-egress = نقاط النهاية المحلية

assist-user-profiles-title = ربط المستخدمين مع ملفات تعريف المورد

assist-user-profiles-help = اختر مستخدم وملف الشخصية المورد المسمى. لا تزال قفلات التخطيط والنطاق تنطبق. إزالة التعيين لتراث اختيار التخطيط أو النطاق.

assist-user-limits-title = طلب المستخدم و حدود الرموز

assist-user-limits-help = وضع سياسات الاستخدام الفردية للمستخدم. وتطبق كل من هذه القيود والحدود المشتركة للمنتج. لا تزال قفلات التخزين والمناطق ذات السلطة.

assist-user-directory-unavailable = لا يتوفر دليل المستخدم مع إمكانياتك الحالية. أدخل معرف الحساب الدقيق إذا كنت مسؤولا عن إدارة إعداداته.

assist-policy-user = حساب المستخدم

assist-policy-profile = الملف الشخصي للمورد

assist-policy-locked = يسيطر إغلاق التخطيط أو النطاق على سياسة هذا المستخدم.تغيير هذه السياسة قبل أن ينقذ المستخدم.

assist-profile-missing = الملفات غير المتاحة ({ $id })

assist-profile-selection-invalid = اختر ملف تعريف متاح أو نقطة نهاية التخطيط.

assist-user-policy-saved = إنقاذ السياسة من { $user }.

assist-user-policy-removed = إزالة الارتفاع عن { $user }.

assist-user-policy-save = حفظ سياسة المستخدم

assist-user-policy-remove = إزالة المبالغة

assist-user-policy-remove-title = إزالة الارتفاع عن { $user }?

assist-user-policy-remove-help = سيستأثر المستخدم سياسة التوزيع أو النطاق.تتغير بيانات صندوق البريد الخاص بهم.

assist-user-policy-empty = لا يتم تخزين أي مبالغ فائقة المستخدم الفردية.

assist-user-limits-summary = طلب فردي وسياسة الرموز

assist-profile-include-usage = طلب استخدام الرموز المتصلة

assist-profile-include-usage-help = لا يتم تمكينها إلا عندما يدعم هذا المورد OpenAI stream_options.include_usage. يتم استبدال الحسابات التي يبلغها المورد بالحجوزات المتوقعة بعد استجابة كاملة.

assist-profile-discover-models = اكتشاف النماذج

assist-profile-discover-models-help = اقرأ الهوية النموذجية باستخدام نقطة النهاية لهذا الملف المضيف ومفتاح التخزين. حفظ نقطة النهاية التغييرات أولا. يمكنك دائما إدخال نموذج يدويا.

assist-profile-capabilities = إمكانية التقديم : { $capabilities }

assist-profile-documentation = وثائق المزود

assist-profile-transcription-model = نموذج القراءة (اختياري)

assist-profile-transcription-help = إعداد فقط إذا كان المورد يدعم الصوت / الترجمة متوافقة مع OpenAI. لا توفر API الرسائل الأنثروبية التصريح.

assist-profile-api-version = نسخة Azure API (اختياري)

assist-profile-anthropic-version = نسخة API الأنثروبية (اختياري)

assist-profile-auth-mode = التحقق والتحصيل

assist-profile-auth-api = مفتاح API / نقطة النهاية المحلية

assist-profile-subscription-help = يستخدم عميل رسمي غير محدد ووافق عليه المسؤول. كل ملف تعريف يربط حساب واحد مع مصداقية معزولة؛ أن المستخدم يربط الاشتراك الخاص بهم في إعدادات الذكاء الاصطناعي. لا يتم استخدام أي إعادة حساب API.

assist-profile-subscription-program = المستخدم المعتمد (المسار المطلق)

assist-profile-subscription-home = دليل أساس الاعتماد الخاص (طريق مطلق)

assist-profile-subscription-owner = الاشتراك في حساب المالك ID

assist-profiles-tab-statistics = الإحصاءات
