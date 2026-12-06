# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: compose-attachments. Source: ../en/compose-attachments.ftl Added for t124 (2026-12).


# Summary line above the rows.
compose-attachments-list-label = 添付ファイル
compose-attachments-summary-label = 添付ファイルの概要
compose-attachments-summary =
    { $count ->
        *[other] { $count } 件のファイル
    } · { $size }（上限 { $limit }）
compose-attachments-summary-at-least =
    { $count ->
        *[other] { $count } 件のファイル
    } · { $size } 以上（上限 { $limit }）
compose-attachments-summary-inline = 本文中の画像: { $count }（{ $size }）
compose-attachments-limit-near = メッセージの上限 { $limit } に近づいています。
compose-attachments-limit-over = メッセージの上限 { $limit } を超えています。送信は拒否されます。
compose-attachments-row-over = このファイルだけでメッセージの上限 { $limit } を超えています。
compose-attachments-size-unknown = サイズ不明
compose-attachments-selected = 選択中: { $count } · { $size }
compose-attachments-clear-selection = 選択を解除
compose-attachments-view-chips = コンパクト表示
compose-attachments-view-list = リスト表示

# Row controls.
compose-attachments-select-row = { $name } を選択
compose-attachments-remove-row = { $name } を削除
compose-attachments-row-menu = { $name } の操作
compose-attachments-list-menu = 添付ファイル一覧の操作
compose-attachments-menu-label = 添付ファイルの操作

# Menu items.
compose-attachments-menu-open = 開く
compose-attachments-menu-download = ダウンロード
compose-attachments-menu-archive = すべてをアーカイブでダウンロード
compose-attachments-menu-archive-cancel = ダウンロードをキャンセル
compose-attachments-menu-download-selected = 選択したものをアーカイブでダウンロード
compose-attachments-menu-rename = 名前を変更…
compose-attachments-menu-replace = ファイルを置き換え…
compose-attachments-menu-copy-name = 名前をコピー
compose-attachments-menu-copy-names = 名前をコピー
compose-attachments-menu-move = 移動
compose-attachments-menu-move-selection = 選択したものを移動
compose-attachments-menu-move-earlier = 1 つ前へ
compose-attachments-menu-move-later = 1 つ後ろへ
compose-attachments-menu-move-first = 先頭へ
compose-attachments-menu-move-last = 末尾へ
compose-attachments-menu-sort = すべて並べ替え
compose-attachments-menu-sort-selection = 選択したものを並べ替え
compose-attachments-menu-sort-name-asc = 名前（昇順）
compose-attachments-menu-sort-name-desc = 名前（降順）
compose-attachments-menu-sort-size-asc = サイズ（小さい順）
compose-attachments-menu-sort-size-desc = サイズ（大きい順）
compose-attachments-menu-sort-type-asc = 種類（昇順）
compose-attachments-menu-sort-type-desc = 種類（降順）
compose-attachments-menu-sort-added = 追加した順
compose-attachments-menu-sort-added-unavailable = 追加日時が記録されていないファイルがあります。
compose-attachments-menu-sort-reverse = 順序を逆にする
compose-attachments-menu-view = 表示
compose-attachments-menu-attach = ファイルを添付…
compose-attachments-menu-select = 選択
compose-attachments-menu-select-all = すべて選択
compose-attachments-menu-remove = 削除
compose-attachments-menu-remove-all = すべて削除
compose-attachments-menu-remove-selected = 選択したものを削除
compose-attachments-menu-properties = プロパティ…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = すでに先頭です。
compose-attachments-reason-at-end = すでに末尾です。
compose-attachments-reason-single = ファイルは 1 件だけです。
compose-attachments-reason-all-selected = すべてのファイルが選択されています。
compose-attachments-reason-unavailable = 現在このファイルでは利用できません。
compose-attachments-reason-download-off = ポリシーによりダウンロードは無効です。
compose-attachments-reason-nothing-to-archive = ダウンロードできるファイルがありません。

# Rename.
compose-attachments-rename-label = { $name } の新しい名前
compose-attachments-rename-refused-empty = 名前を入力してください。
compose-attachments-rename-refused-control = 名前に制御文字が含まれています。
compose-attachments-rename-refused-separator = 名前に / や \ は使えません。
compose-attachments-rename-refused-reserved = 名前に : * ? " < > | は使えません。
compose-attachments-rename-refused-bidi = 名前に、実際の拡張子を隠せる文字方向の制御文字が含まれています。
compose-attachments-rename-refused-long = 名前が { $max } バイトを超えています。
compose-attachments-rename-refused-blocked = この名前は添付ファイルのポリシーで許可されていません。
compose-attachments-rename-extension-warning = 拡張子を変えてもファイルは変換されません。種類は { $type } のままです。
compose-attachments-rename-extension-keep = { $extension } のままにする
compose-attachments-rename-extension-change = { $extension } に変更
compose-attachments-rename-extension-remove = 拡張子を削除

# Announcements (live region) and toasts.
compose-attachments-renamed = { $old } を { $new } に変更しました。
compose-attachments-renamed-duplicate = 一覧の別のファイルも同じ名前です。
compose-attachments-renamed-flagged = 添付ファイルのポリシーがこの名前に注意を付けています。
compose-attachments-stale = 一覧が変更されたため、何も行いませんでした。
compose-attachments-moved = { $name } を { $total } 件中 { $position } 番目に移動しました。
compose-attachments-moved-block = 選択したものを { $total } 件中 { $from }〜{ $to } 番目に移動しました。
compose-attachments-sorted = 並べ替えました: { $order }。
compose-attachments-sorted-selection = 選択したものを並べ替えました: { $order }。
compose-attachments-reversed = 順序を逆にしました。
compose-attachments-removed = { $name } を削除しました。
compose-attachments-removed-count = 削除したファイル: { $count }。
compose-attachments-selected-count = 選択中: { $count }。
compose-attachments-selection-cleared = 選択を解除しました。
compose-attachments-undo = 元に戻す
compose-attachments-undone = 元に戻しました。
compose-attachments-undo-stale = 一覧が変更されたため、元に戻せませんでした。
compose-attachments-copied = コピーしました。
compose-attachments-copy-failed = クリップボードにコピーできませんでした。
compose-attachments-replaced = { $old } を { $new } に置き換えました。
compose-attachments-replace-failed = { $name } をアップロードできませんでした。元のファイルはそのままです。
compose-attachments-replace-refused-empty = { $name } は空です。
compose-attachments-replace-refused-size = { $name } は { $limit } を超えています。
compose-attachments-replace-refused-blocked = { $name } は添付ファイルのポリシーで許可されていません。

# Archive download.
compose-attachments-archive-busy = ダウンロードを準備しています…
compose-attachments-archive-done = { $name } に保存したファイル: { $count }。
compose-attachments-archive-single = { $name } を保存しました。
compose-attachments-archive-left-out = 添付ファイルのポリシーにより除外: { $count }。
compose-attachments-archive-refused-files = { $max } 件を超えています。何もダウンロードしませんでした。
compose-attachments-archive-refused-bytes = 合計が { $size } を超えています。何もダウンロードしませんでした。
compose-attachments-archive-refused-none = ダウンロードできるファイルがありません。何も保存しませんでした。
compose-attachments-archive-failed-file = { $name } を読み取れませんでした。何も保存しませんでした。
compose-attachments-archive-failed = ダウンロードに失敗しました。何も保存しませんでした。
compose-attachments-archive-cancelled = ダウンロードをキャンセルしました。

# Properties dialog.
compose-attachments-props-title = 添付ファイルのプロパティ
compose-attachments-props-title-selection = 選択したもののプロパティ（{ $count }）
compose-attachments-props-name = 名前
compose-attachments-props-size = サイズ
compose-attachments-props-size-value = { $size }（{ $bytes } バイト）
compose-attachments-props-size-at-least = { $size } 以上
compose-attachments-props-encoded = メッセージ内でのサイズ
compose-attachments-props-encoded-value = 約 { $size }（推定）
compose-attachments-props-type = 宣言された種類
compose-attachments-props-types = 種類
compose-attachments-props-kind = 区分
compose-attachments-props-kind-attachment = 添付ファイル
compose-attachments-props-position = 位置
compose-attachments-props-position-value = { $total } 件中 { $position } 番目
compose-attachments-props-storage = 保存場所
compose-attachments-props-storage-local = オンラインになるまでこの端末に保管
compose-attachments-props-storage-server = サーバーに保存
compose-attachments-props-policy = 添付ファイルのポリシー
compose-attachments-props-policy-allowed = 許可
compose-attachments-props-policy-flagged = 注意
compose-attachments-props-policy-blocked = ブロック
compose-attachments-props-policy-unknown = 利用不可
compose-attachments-props-source = 入手元
compose-attachments-props-source-upload = この端末からアップロード
compose-attachments-props-source-drop = ドラッグ＆ドロップ
compose-attachments-props-source-paste = 貼り付け
compose-attachments-props-source-forward = { $subject } から転送
compose-attachments-props-source-forward-plain = メッセージから転送
compose-attachments-props-source-message = メッセージ { $subject } から
compose-attachments-props-source-message-plain = メッセージから
compose-attachments-props-source-missing = 利用できなくなったメッセージ
compose-attachments-props-source-cloud = Nextcloud から
compose-attachments-props-source-replace = 置き換えたファイル
compose-attachments-props-source-import = インポートした下書き
compose-attachments-props-source-none = 記録なし
compose-attachments-props-source-open = そのメッセージを開く
compose-attachments-props-added = 追加日時
compose-attachments-props-detected = 検出された種類
compose-attachments-props-detected-none = 判別できません
compose-attachments-props-detected-zip = ZIP アーカイブまたは Office 文書
compose-attachments-props-detected-exe = Windows のプログラムまたはライブラリ
compose-attachments-props-mismatch = 内容が拡張子 { $extension } と一致しません。
compose-attachments-props-dimensions = 画像サイズ
compose-attachments-props-dimensions-value = { $width } × { $height } ピクセル
compose-attachments-props-show-details = 詳細を表示
compose-attachments-props-details-loading = ファイルを読み込んでいます…
compose-attachments-props-details-failed = ファイルを読み取れませんでした。
compose-attachments-props-count = ファイル数
compose-attachments-props-files = ファイル
compose-attachments-props-close = 閉じる
