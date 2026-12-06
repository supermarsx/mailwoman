# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = المرفقات
compose-attachments-summary-label = ملخص المرفقات
compose-attachments-summary =
    { $count ->
        [zero] لا ملفات
        [one] ملف واحد
        [two] ملفان
        [few] { $count } ملفات
        [many] { $count } ملفًا
       *[other] { $count } ملف
    } · { $size } من { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [zero] لا ملفات
        [one] ملف واحد
        [two] ملفان
        [few] { $count } ملفات
        [many] { $count } ملفًا
       *[other] { $count } ملف
    } · { $size } على الأقل من { $limit }
compose-attachments-summary-inline = الصور في نص الرسالة: { $count } ({ $size })
compose-attachments-limit-near = قريب من حد الرسالة البالغ { $limit }.
compose-attachments-limit-over = تجاوز حد الرسالة البالغ { $limit }؛ سيُرفض الإرسال.
compose-attachments-row-over = يتجاوز وحده حد الرسالة البالغ { $limit }.
compose-attachments-size-unknown = الحجم غير معروف
compose-attachments-selected = المحدد: { $count } · { $size }
compose-attachments-clear-selection = مسح التحديد
compose-attachments-view-chips = عرض مضغوط
compose-attachments-view-list = عرض القائمة

# Row controls.
compose-attachments-select-row = تحديد { $name }
compose-attachments-remove-row = إزالة { $name }
compose-attachments-row-menu = إجراءات { $name }
compose-attachments-list-menu = إجراءات قائمة المرفقات
compose-attachments-menu-label = إجراءات المرفقات

# Menu items.
compose-attachments-menu-open = فتح
compose-attachments-menu-download = تنزيل
compose-attachments-menu-archive = تنزيل الكل كأرشيف
compose-attachments-menu-archive-cancel = إلغاء التنزيل
compose-attachments-menu-download-selected = تنزيل المحدد كأرشيف
compose-attachments-menu-rename = إعادة التسمية…
compose-attachments-menu-replace = استبدال الملف…
compose-attachments-menu-copy-name = نسخ الاسم
compose-attachments-menu-copy-names = نسخ الأسماء
compose-attachments-menu-move = نقل
compose-attachments-menu-move-selection = نقل المحدد
compose-attachments-menu-move-earlier = موضع واحد للأمام
compose-attachments-menu-move-later = موضع واحد للخلف
compose-attachments-menu-move-first = إلى البداية
compose-attachments-menu-move-last = إلى النهاية
compose-attachments-menu-sort = فرز الكل
compose-attachments-menu-sort-selection = فرز المحدد
compose-attachments-menu-sort-name-asc = الاسم، من أ إلى ي
compose-attachments-menu-sort-name-desc = الاسم، من ي إلى أ
compose-attachments-menu-sort-size-asc = الحجم، الأصغر أولًا
compose-attachments-menu-sort-size-desc = الحجم، الأكبر أولًا
compose-attachments-menu-sort-type-asc = النوع، من أ إلى ي
compose-attachments-menu-sort-type-desc = النوع، من ي إلى أ
compose-attachments-menu-sort-added = ترتيب الإضافة
compose-attachments-menu-sort-added-unavailable = ليس لكل ملف سجل بوقت إضافته.
compose-attachments-menu-sort-reverse = عكس الترتيب
compose-attachments-menu-view = العرض
compose-attachments-menu-attach = إرفاق ملفات…
compose-attachments-menu-select = تحديد
compose-attachments-menu-select-all = تحديد الكل
compose-attachments-menu-remove = إزالة
compose-attachments-menu-remove-all = إزالة الكل
compose-attachments-menu-remove-selected = إزالة المحدد
compose-attachments-menu-properties = الخصائص…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = في البداية بالفعل.
compose-attachments-reason-at-end = في النهاية بالفعل.
compose-attachments-reason-single = يوجد ملف واحد فقط.
compose-attachments-reason-all-selected = كل الملفات محددة.
compose-attachments-reason-unavailable = غير متاح لهذا الملف الآن.
compose-attachments-reason-download-off = التنزيل معطل بموجب السياسة.
compose-attachments-reason-nothing-to-archive = لا يُسمح بتنزيل أي ملف.

# Rename.
compose-attachments-rename-label = اسم جديد لـ { $name }
compose-attachments-rename-refused-empty = أدخل اسمًا.
compose-attachments-rename-refused-control = يحتوي الاسم على حرف تحكم.
compose-attachments-rename-refused-separator = لا يمكن أن يحتوي الاسم على / أو \.
compose-attachments-rename-refused-reserved = لا يمكن أن يحتوي الاسم على : * ? " < > |
compose-attachments-rename-refused-bidi = يحتوي الاسم على حرف لاتجاه النص قد يخفي الامتداد الحقيقي.
compose-attachments-rename-refused-long = الاسم أطول من { $max } بايت.
compose-attachments-rename-refused-blocked = سياسة المرفقات لا تسمح بهذا الاسم.
compose-attachments-rename-extension-warning = تغيير الامتداد لا يحوّل الملف. يبقى النوع { $type }.
compose-attachments-rename-extension-keep = الإبقاء على { $extension }
compose-attachments-rename-extension-change = التغيير إلى { $extension }
compose-attachments-rename-extension-remove = إزالة الامتداد

# Announcements (live region) and toasts.
compose-attachments-renamed = أُعيدت تسمية { $old } إلى { $new }.
compose-attachments-renamed-duplicate = ملف آخر في القائمة يحمل هذا الاسم.
compose-attachments-renamed-flagged = سياسة المرفقات تضع علامة على هذا الاسم.
compose-attachments-stale = تغيّرت القائمة؛ لم يُنفَّذ شيء.
compose-attachments-moved = نُقل { $name } إلى الموضع { $position } من { $total }.
compose-attachments-moved-block = نُقل المحدد إلى المواضع من { $from } إلى { $to } من { $total }.
compose-attachments-sorted = تم الفرز: { $order }.
compose-attachments-sorted-selection = تم فرز المحدد: { $order }.
compose-attachments-reversed = تم عكس الترتيب.
compose-attachments-removed = أُزيل { $name }.
compose-attachments-removed-count = الملفات المُزالة: { $count }.
compose-attachments-selected-count = المحدد: { $count }.
compose-attachments-selection-cleared = تم مسح التحديد.
compose-attachments-undo = تراجع
compose-attachments-undone = تم التراجع.
compose-attachments-undo-stale = تغيّرت القائمة؛ لم يُتراجع عن شيء.
compose-attachments-copied = تم النسخ.
compose-attachments-copy-failed = تعذّر النسخ إلى الحافظة.
compose-attachments-replaced = استُبدل { $old } بـ { $new }.
compose-attachments-replace-failed = تعذّر رفع { $name }؛ أُبقي على الملف.
compose-attachments-replace-refused-empty = { $name } فارغ.
compose-attachments-replace-refused-size = { $name } أكبر من { $limit }.
compose-attachments-replace-refused-blocked = سياسة المرفقات لا تسمح بـ { $name }.

# Archive download.
compose-attachments-archive-busy = جارٍ تحضير التنزيل…
compose-attachments-archive-done = الملفات المحفوظة في { $name }: { $count }.
compose-attachments-archive-single = حُفظ { $name }.
compose-attachments-archive-left-out = المستبعد بموجب سياسة المرفقات: { $count }.
compose-attachments-archive-refused-files = أكثر من { $max } ملف؛ لم يُنزَّل شيء.
compose-attachments-archive-refused-bytes = الإجمالي أكثر من { $size }؛ لم يُنزَّل شيء.
compose-attachments-archive-refused-none = لا يُسمح بتنزيل أي ملف؛ لم يُحفظ شيء.
compose-attachments-archive-failed-file = تعذّرت قراءة { $name }؛ لم يُحفظ شيء.
compose-attachments-archive-failed = فشل التنزيل؛ لم يُحفظ شيء.
compose-attachments-archive-cancelled = أُلغي التنزيل.

# Properties dialog.
compose-attachments-props-title = خصائص المرفق
compose-attachments-props-title-selection = خصائص المحدد ({ $count })
compose-attachments-props-name = الاسم
compose-attachments-props-size = الحجم
compose-attachments-props-size-value = { $size } ({ $bytes } بايت)
compose-attachments-props-size-at-least = { $size } على الأقل
compose-attachments-props-encoded = الحجم داخل الرسالة
compose-attachments-props-encoded-value = نحو { $size } (تقدير)
compose-attachments-props-type = النوع المُعلن
compose-attachments-props-types = الأنواع
compose-attachments-props-kind = الفئة
compose-attachments-props-kind-attachment = مرفق
compose-attachments-props-position = الموضع
compose-attachments-props-position-value = { $position } من { $total }
compose-attachments-props-storage = التخزين
compose-attachments-props-storage-local = محفوظ مؤقتًا على هذا الجهاز حتى الاتصال
compose-attachments-props-storage-server = مخزَّن على الخادم
compose-attachments-props-policy = سياسة المرفقات
compose-attachments-props-policy-allowed = مسموح
compose-attachments-props-policy-flagged = موسوم
compose-attachments-props-policy-blocked = محظور
compose-attachments-props-policy-unknown = غير متاح
compose-attachments-props-source = المصدر
compose-attachments-props-source-upload = رُفع من هذا الجهاز
compose-attachments-props-source-drop = أُضيف بالسحب والإفلات
compose-attachments-props-source-paste = أُضيف باللصق
compose-attachments-props-source-forward = أُعيد توجيهه من { $subject }
compose-attachments-props-source-forward-plain = أُعيد توجيهه من رسالة
compose-attachments-props-source-message = من الرسالة { $subject }
compose-attachments-props-source-message-plain = من رسالة
compose-attachments-props-source-missing = رسالة لم تعد متاحة
compose-attachments-props-source-cloud = من Nextcloud
compose-attachments-props-source-replace = ملف مستبدَل
compose-attachments-props-source-import = مسودة مستوردة
compose-attachments-props-source-none = غير مسجَّل
compose-attachments-props-source-open = فتح تلك الرسالة
compose-attachments-props-added = وقت الإضافة
compose-attachments-props-detected = النوع المكتشَف
compose-attachments-props-detected-none = غير معروف
compose-attachments-props-detected-zip = أرشيف ZIP أو مستند Office
compose-attachments-props-detected-exe = برنامج أو مكتبة Windows
compose-attachments-props-mismatch = المحتوى لا يطابق الامتداد { $extension }.
compose-attachments-props-dimensions = الأبعاد
compose-attachments-props-dimensions-value = { $width } × { $height } بكسل
compose-attachments-props-show-details = إظهار التفاصيل
compose-attachments-props-details-loading = جارٍ قراءة الملف…
compose-attachments-props-details-failed = تعذّرت قراءة الملف.
compose-attachments-props-count = عدد الملفات
compose-attachments-props-files = الملفات
compose-attachments-props-close = إغلاق
