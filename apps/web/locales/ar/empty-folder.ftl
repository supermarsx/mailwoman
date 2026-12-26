# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ar · Module: empty-folder. Source: ../en/empty-folder.ftl


# -- Machine translation (2026-11): added to match en ---------------------
empty-folder-action = إفراغ المجلد…
empty-folder-title = إفراغ "{ $name }"؟
empty-folder-body-trash = { $count ->
    [zero] لا توجد رسائل في { $name }.
    [one] ستُنقل الرسالة الموجودة في { $name } إلى المهملات، حيث يمكنك استعادتها.
    [two] ستُنقل الرسالتان الموجودتان في { $name } إلى المهملات، حيث يمكنك استعادتهما.
    [few] ستُنقل جميع الرسائل البالغ عددها { $count } في { $name } إلى المهملات، حيث يمكنك استعادتها.
    [many] ستُنقل جميع الرسائل البالغ عددها { $count } في { $name } إلى المهملات، حيث يمكنك استعادتها.
   *[other] ستُنقل جميع الرسائل البالغ عددها { $count } في { $name } إلى المهملات، حيث يمكنك استعادتها.
} لا تتأثر المجلدات الفرعية ولا الرسائل الموجودة فيها.
empty-folder-body-destroy-trash = { $count ->
    [zero] لا توجد رسائل في المهملات.
    [one] ستُحذف الرسالة الموجودة في المهملات نهائيًا. لا يمكن التراجع عن هذا.
    [two] ستُحذف الرسالتان الموجودتان في المهملات نهائيًا. لا يمكن التراجع عن هذا.
    [few] ستُحذف جميع الرسائل البالغ عددها { $count } في المهملات نهائيًا. لا يمكن التراجع عن هذا.
    [many] ستُحذف جميع الرسائل البالغ عددها { $count } في المهملات نهائيًا. لا يمكن التراجع عن هذا.
   *[other] ستُحذف جميع الرسائل البالغ عددها { $count } في المهملات نهائيًا. لا يمكن التراجع عن هذا.
} لا تتأثر المجلدات الفرعية ولا الرسائل الموجودة فيها.
empty-folder-body-destroy-junk = { $count ->
    [zero] لا توجد رسائل في { $name }.
    [one] ستُحذف الرسالة الموجودة في { $name } نهائيًا. لا يمكن التراجع عن هذا.
    [two] ستُحذف الرسالتان الموجودتان في { $name } نهائيًا. لا يمكن التراجع عن هذا.
    [few] ستُحذف جميع الرسائل البالغ عددها { $count } في { $name } نهائيًا. لا يمكن التراجع عن هذا.
    [many] ستُحذف جميع الرسائل البالغ عددها { $count } في { $name } نهائيًا. لا يمكن التراجع عن هذا.
   *[other] ستُحذف جميع الرسائل البالغ عددها { $count } في { $name } نهائيًا. لا يمكن التراجع عن هذا.
} لا تتأثر المجلدات الفرعية ولا الرسائل الموجودة فيها.
empty-folder-body-destroy-no-trash = لا يحتوي هذا الحساب على مجلد مهملات، لذا { $count ->
    [zero] لا توجد رسائل في { $name }.
    [one] ستُحذف الرسالة الموجودة في { $name } نهائيًا.
    [two] ستُحذف الرسالتان الموجودتان في { $name } نهائيًا.
    [few] ستُحذف جميع الرسائل البالغ عددها { $count } في { $name } نهائيًا.
    [many] ستُحذف جميع الرسائل البالغ عددها { $count } في { $name } نهائيًا.
   *[other] ستُحذف جميع الرسائل البالغ عددها { $count } في { $name } نهائيًا.
} لا يمكن التراجع عن هذا. لا تتأثر المجلدات الفرعية ولا الرسائل الموجودة فيها.
empty-folder-confirm-trash = نقل إلى المهملات
empty-folder-confirm-destroy = حذف نهائيًا
empty-folder-cancel = إلغاء
empty-folder-already-empty = "{ $name }" فارغ بالفعل.
empty-folder-prepare-failed = تعذّر عدّ رسائل "{ $name }"، لذا لم يتغير شيء. تحقق من اتصالك وحاول مرة أخرى.
empty-folder-syncing = لا يزال "{ $name }" قيد المزامنة، لذا لا يمكن عدّ رسائله بعد. لم يتغير شيء؛ حاول مرة أخرى بعد قليل.
empty-folder-running = يجري إفراغ مجلد بالفعل. أوقفه من إشعاره قبل بدء مجلد آخر.
empty-folder-progress-trash = جارٍ نقل الرسائل من { $name } إلى المهملات: { $done } من { $total }.
empty-folder-progress-destroy = جارٍ حذف الرسائل من { $name }: { $done } من { $total }.
empty-folder-stop = إيقاف
empty-folder-stopping = سيتوقف بعد الدفعة الحالية. اكتمل { $done } من { $total } حتى الآن.
empty-folder-done-trash = { $done ->
    [zero] لم تُنقل أي رسالة من { $name } إلى المهملات.
    [one] تم نقل رسالة واحدة من { $name } إلى المهملات.
    [two] تم نقل رسالتين من { $name } إلى المهملات.
    [few] تم نقل { $done } رسائل من { $name } إلى المهملات.
    [many] تم نقل { $done } رسالة من { $name } إلى المهملات.
   *[other] تم نقل { $done } رسالة من { $name } إلى المهملات.
}
empty-folder-done-destroy = { $done ->
    [zero] لم تُحذف أي رسالة من { $name } نهائيًا.
    [one] تم حذف رسالة واحدة من { $name } نهائيًا.
    [two] تم حذف رسالتين من { $name } نهائيًا.
    [few] تم حذف { $done } رسائل من { $name } نهائيًا.
    [many] تم حذف { $done } رسالة من { $name } نهائيًا.
   *[other] تم حذف { $done } رسالة من { $name } نهائيًا.
}
empty-folder-stopped = تم الإيقاف. اكتملت { $done } من { $total } رسالة؛ لا يزال { $remaining } في { $name }.
empty-folder-refused = تم الإيقاف. اكتملت { $done } من { $total } رسالة؛ رفض خادم البريد { $refused }. لا يزال { $remaining } في { $name }.
empty-folder-failed = توقف إفراغ { $name } بخطأ بعد { $done } رسالة. قد تكون الدفعة الأخيرة اكتملت أو لم تكتمل؛ تحقق من المجلد قبل المحاولة مرة أخرى.

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
empty-folder-preparing = التحقق من الرسائل في "{ $name }"...
