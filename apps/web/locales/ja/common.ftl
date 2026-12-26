# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: common. Source: ../en/common.ftl

# -- Generic actions ---------------------------------------------------------
common-ok = OK
common-cancel = キャンセル
common-close = 閉じる
common-save = 保存
common-delete = 削除
common-remove = 削除
common-edit = 編集
common-add = 追加
common-back = 戻る
common-next = 次へ
common-done = 完了
common-apply = 適用
common-confirm = 確認
common-retry = 再試行
common-contact-administrator = この問題が続く場合は、管理者に問い合わせてください。
common-shell-not-configured = このアプリはサーバー用に設定されていません。管理者に問い合わせてください。
common-copy = コピー
common-search = 検索
common-more = その他
common-yes = はい
common-no = いいえ

# -- Generic states ----------------------------------------------------------
common-loading = 読み込んでいます…
common-saving = 保存しています…
common-empty = まだ何もありません
common-error = 問題が発生しました
common-error-network = サーバーに接続できません。接続を確認して、もう一度お試しください。
common-offline = オフラインです

# -- Connection banner (realtime/ConnectionToast.tsx). Shown for a signed-in
common-conn-connecting = 接続しています…
common-conn-degraded = リアルタイム更新を一時停止中 — 再接続しています
common-conn-offline = オフラインです — 再接続すると変更が同期されます
common-conn-auth-expired = セッションの有効期限が切れました — もう一度サインインしてください
common-conn-reconnect = 再接続
common-conn-sign-in-again = もう一度サインイン
common-conn-reconnected = 再接続しました

# -- New-mail notification (App.tsx). The native desktop or mobile notification
common-notify-new-message = 新しいメッセージ
common-notify-no-subject = (件名なし)

# -- Generic labels ----------------------------------------------------------
common-required = 必須
common-optional = 任意

# -- Narrow-viewport shell (the top bar renders with the entry bundle, before
common-nav-open = フォルダーとアプリを開く
common-nav-close = フォルダーとアプリを閉じる

# -- Attachments (global, cross-account view; rides the entry bundle so the
common-attach-title = 添付ファイル
common-attach-search = 添付ファイルを検索
common-attach-search-placeholder = ファイル名:レポート タイプ:pdf より大きい:1mb から:alice
common-attach-filter-type = 種類で絞り込み
common-attach-loading = 添付ファイルを読み込んでいます…
common-attach-empty = 一致する添付ファイルはありません。
common-attach-cat-all = すべて
common-attach-cat-image = 画像
common-attach-cat-pdf = PDF
common-attach-cat-text = テキスト
common-attach-cat-audio = 音声
common-attach-cat-video = 動画
common-attach-cat-other = その他

# -- Password fields (components/PasswordInput.tsx): the button at the end of
common-password-show = パスワードを表示
common-password-hide = パスワードを隠す

# -- App modules: the nav-rail names of the modules beside mail (shell/modules.ts)
common-module-mail = メール
common-module-calendar = カレンダー
common-module-tasks = タスク
common-module-notes = メモ
common-module-contacts = 連絡先
common-module-keys = 鍵

# -- Attachment viewers (viewers/): the in-app preview of one attachment and the
common-viewer-loading = ビューアーを読み込んでいます…
common-viewer-loading-audio = 音声を読み込んでいます…
common-viewer-loading-image = 画像を読み込んでいます…
common-viewer-loading-video = 動画を読み込んでいます…
common-viewer-rendering-pdf = PDF を描画しています…
common-viewer-pdf-failed = この PDF を描画できませんでした。
common-viewer-no-preview = この種類のファイルはプレビューできません。
common-viewer-unknown-type = 不明な種類
common-viewer-download = ダウンロード
common-viewer-attachments = 添付ファイル

# -- Machine translation (2026-11): added to match en ---------------------
common-retrying = 再試行しています…
common-waiting-online = 接続を待機しています…
common-failure-offline = オフラインです。再接続してから再試行してください。
common-failure-network = サーバーに接続できませんでした。
common-failure-server = サーバーが時間内に応答しませんでした。
common-failure-rate = 短時間にリクエストが多すぎます。しばらく待ってから再試行してください。
common-failure-conflict = 同時に別の場所で変更されました。再読み込みしてから再試行してください。
common-failure-account = サインイン中のアカウントが変更されました。ページを再読み込みしてください。
common-failure-linked = リンクされたメールボックスを開いている間は利用できません。
common-failure-refused = サーバーが変更を拒否しました。
common-new-version = Mailwoman の新しいバージョンがあります。閉じると1時間後に再度お知らせします。
common-new-version-reload = 今すぐ再読み込み
common-toast-close = 通知を閉じる
common-toast-seconds = { $seconds } 秒
common-attach-refresh = 添付ファイルを更新
common-attach-open-message = この添付ファイルを含むメッセージを開く
common-attach-page-filter-note = フィルターはこのページに適用されます。「次へ」で、添付ファイル付きの古いメッセージを表示できます。
common-attach-pages = 添付ファイルのページ
common-attach-previous = 前へ
common-attach-next = 次へ
common-attach-page = { $page } ページ
common-attach-column-name = ファイル
common-attach-column-type = 種類
common-attach-column-size = サイズ
common-attach-column-sender = 差出人
common-attach-column-subject = 件名
common-attach-column-date = 受信日時
common-pdf-preview = PDF プレビュー
common-pdf-link-title = この PDF のリンクを開きますか？
common-pdf-link-help = リンク先は Mailwoman の外の新しいタブで開きます。
common-pdf-link-open = リンクを開く
common-open-event = 予定を開く
common-message-preview-too-large = メッセージ添付のプレビューは 4 MiB までです。元の添付ファイルはダウンロードできます。
common-message-preview-failed = このメッセージ添付をプレビューできませんでした。ファイルが未対応か破損しているか、プレビュー処理が利用できない可能性があります。元のファイルはダウンロードできます。
common-message-preview-attachments = このメッセージ内のファイル
common-message-preview-download = ファイルをダウンロード
common-message-preview-size-bytes = { $count } バイト
common-attach-cat-message = メッセージ / Outlook の添付ファイル
common-error-retry-help = このセクションは一時的に利用できません。もう一度お試しください。
common-error-network-help = 接続を確認してから、もう一度お試しください。サーバーが一時的に利用できない可能性があります。
common-error-page = このページを読み込めませんでした
common-error-page-help = ページのリソースをダウンロードできませんでした。もう一度お試しください。問題が続く場合は、アプリケーションを再読み込みして最新バージョンを取得してください。
common-reload-app = アプリケーションを再読み込み
common-new-version-reloading = 新しいバージョンがあります。再読み込みしています…
common-attach-account-changed = 添付ファイルの読み込み中にアカウントが変更されました。現在のアカウントで添付ファイルを開き直してください。
common-attach-search-account = アカウント全体を検索
common-attach-scanning =
    Searching all attachments… { $count ->
        [one] 1 ファイル見つかりました
       *[other] { $count } ファイル見つかり
    }
common-attach-scan-cancelled =
    Search cancelled · { $count ->
        [one] 1 ファイルが見つかり、結果は不完全です。
       *[other] { $count } ファイルが表示され、結果は不完全です。
    }
common-attach-scan-incomplete = 検索が中断されました · { $count } 件のファイルが見つかりました。アカウント全体を検索するには再試行してください。
common-attach-scan-limited = 一致する最初の 1,000 件のファイルを表示しています。フィルターを絞り込むと、目的のファイルを見つけやすくなります。
common-attach-scan-complete =
    Search complete · { $count ->
        [one] 1 ファイル見つかりました
       *[other] { $count } ファイル見つかり
    }
common-attach-browse-pages = ページを閲覧
common-attach-cancel-search = 検索をキャンセル
multiselect-selected = 選択済み: { $label }
multiselect-remove = { $label } を削除
multiselect-no-match = 一致する選択肢がありません
common-notification-permission-title = 通知を許可しますか？
common-notification-permission-help = このデバイスで新着メッセージの通知を受け取ります。設定でいつでも変更できます。
common-notification-permission-allow = 通知を許可
common-notification-permission-later = 今はしない
common-notification-permission-error = 通知を有効にできませんでした。権限と通知の設定を確認してから、もう一度お試しください。
common-notifications-enabled = このデバイスで通知が有効になりました。

# -- Machine translation (2026-11): added to match en ---------------------
multiselect-count = { $count ->
   *[other] { $count } 件選択中
}

# -- Machine translation (2026-11): added to match en ---------------------
common-rate-limited = サーバーが混み合っています。数秒待ってからもう一度お試しください。

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
combobox-empty = 一致しません

combobox-toggle = { $label } のオプションを表示

common-attach-cat-archive = アーカイブ

common-attach-cat-document = 書類

common-attach-cat-spreadsheet = スプレッドシート

common-conn-reconnecting = 再接続中…

common-viewer-pdf-details = 技術的な詳細

common-viewer-pdf-details-help = 問題を報告するときは、次の行を含めてください。文書コンテンツは含まれていません。

timezone-group-other = その他

timezone-use-browser = ブラウザのタイムゾーン ({ $zone }) を使用する

common-context-actions = { $name } の操作
common-open = 開く
common-new = 新しい項目
common-refresh = 更新
common-duplicate = 複製
common-copy-fingerprint = フィンガープリントをコピー
common-export-public-key = 公開鍵または証明書をエクスポート
common-context-show = 表示
common-context-show-only = このカレンダーのみ表示
common-context-color = 色
common-context-import = インポート
common-context-export = エクスポート
common-context-pinned = ピン留めした項目
common-context-unpin = ピン留めを解除
common-context-my-day = 今日の予定に追加
common-context-remove-my-day = 今日の予定から削除
common-notify-new-count = 新着メッセージ: { $count }
common-network-internal = 内部ネットワーク
common-module-notifications = 通知
common-actions = 操作

attach-action-forward-files = ファイルを転送
attach-action-forward-messages = 関連するメッセージを転送
attach-action-delete-messages = 関連するメッセージを削除
attach-action-locate = メッセージの場所を開く
attach-action-select = 添付ファイルを選択

workspace-view-properties = ビューのプロパティ
workspace-view-help = サイドバーの表示、名前、件数を選択します。管理者の制限は常に適用されます。
workspace-view-visibility = 表示
workspace-view-mode-visible = 常に表示
workspace-view-mode-hidden = 非表示
workspace-view-mode-notable = 該当する内容がある場合のみ
workspace-view-name = 表示名
workspace-view-count = 件数を表示
workspace-view-notable-notifications = 未読の通知がある場合に表示します。
workspace-view-notable-calendar = 今後7日間に予定がある場合に表示します。
workspace-view-notable-tasks = 未完了のタスクがある場合に表示します。
workspace-view-notable-notes = 保存済みメモがある場合に表示します。
workspace-view-notable-contacts = 連絡先がある場合に表示します。
workspace-view-notable-keys = 保存済みの鍵がある場合に表示します。
workspace-view-notable-attachments = 添付ファイルがある場合に表示します。
workspace-view-notable-outbox = 送信待ちのメッセージがある場合に表示します。
workspace-view-notable-templates = 保存済みテンプレートがある場合に表示します。

common-conn-accounts = メールボックスの接続
common-conn-account-online = 最新
common-conn-account-syncing = 同期中
common-conn-account-offline = オフライン
common-conn-account-degraded = 一時的に利用できません
common-conn-account-auth-expired = サインインが必要です
common-conn-account-retry = { $seconds } 秒後に再試行
common-conn-account-recovered = { $account }：接続が復元されました
common-conn-offline-queued = オフライン — { $count } 件の変更が待機中
common-conn-account-problem = { $account }: { $status }

common-conn-background-unavailable = この端末の保留中の変更を同期するには、Mailwoman を開いたままにしてください。

notification-center-action-success = { $action } · { $count }

common-loading-still = このページはまだ読み込み中です。しばらくお待ちください…

attach-action-open-split = 分割表示で開く
attach-action-forward-new = 新しいメールで転送

common-conn-unstable = 接続が不安定です — 切断が頻発しています。安定した接続を待っています。
common-conn-account-unstable = 不安定な接続
common-conn-account-instability = { $account } への接続が不安定で、再接続を繰り返しています。

# Error reporting controls must work even when a lazy page/catalog cannot load.
ce-copied = コピーされました
ce-copy = 詳細をコピーする
ce-ref = エラー参照
ce-status-failed = レポートは送信されませんでした
ce-status-off = レポートはオフです
ce-status-pending = レポートを送信中…
ce-status-reported = 報告済み
ce-send = レポートを送信
ce-send-retry = 送信を再試行
ce-report-help = 管理者はこの参照番号を使い、「オブザーバビリティ → クライアントエラー」で送信済みレポートを検索できます。
common-signed-out = ログアウトしました

common-toast-expand = 拡張通知

common-toast-collapse = 破損通知

common-toast-count = { $count } 通知

common-toast-dismiss-all = すべて閉じる

common-toast-dismiss-all-label = すべての通知を解除する

common-module-assistant = AI アシスタント

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
common-message-preview-back = メッセージに戻る

common-message-preview-date = 日付

common-message-preview-file-failed = このファイルはプレビューで開くことができませんでした。

common-message-preview-from = から

common-message-preview-open-file = { $name } を開く

common-message-preview-save-file = { $name }をダウンロード

common-message-preview-show-formatted = フォーマットされたメッセージ

common-message-preview-show-text = プレーンテキスト

common-message-preview-to = に
