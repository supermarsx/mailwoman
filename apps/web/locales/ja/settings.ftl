# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: settings. Source: ../en/settings.ftl

settings-title = 設定
settings-appearance = 外観
settings-close = 設定を閉じる

settings-theme = テーマ
settings-density = 表示密度
settings-accent = アクセントカラー
settings-font = UI フォント
settings-layout = レイアウト

settings-density-compact = コンパクト
settings-density-cozy = 標準
settings-density-relaxed = ゆったり

settings-font-default = 既定
settings-font-system = システム
settings-font-serif = セリフ
settings-font-mono = 等幅

settings-layout-default = 焦点
settings-layout-ribbon = コマンドリボン

settings-cancel = キャンセル
settings-edit = 編集
settings-delete = 削除
settings-save = 保存
settings-saved = 保存しました

settings-2fa-title = 2 段階認証
settings-2fa-intro = 2 つ目の要素を追加すると、サインイン時にパスワード以外の確認も必要になります。
settings-2fa-policy-required = 組織の方針により、このアカウントでは 2 つ目の要素が必要です。
settings-2fa-enabled = 有効
settings-2fa-recovery-title = リカバリーコード
settings-2fa-recovery-once = 今すぐ保存してください。表示されるのは一度だけで、後から取得することはできません。各コードは 1 回だけ使えます。
settings-2fa-recovery-ack = これらのコードを保存しました
settings-2fa-totp-title = 認証アプリ
settings-2fa-totp-enrol = 認証アプリを設定
settings-2fa-totp-scan = このシークレットを認証アプリに追加し、表示されたコードを入力してください。
settings-2fa-totp-uri-link = 認証アプリで開く
settings-2fa-totp-code-label = 認証コード
settings-2fa-totp-confirm = 確認
settings-2fa-totp-disable = 認証アプリを削除
settings-2fa-passkey-title = パスキー
settings-2fa-passkey-remove = 削除
settings-2fa-passkey-unsupported = このブラウザーはパスキーに対応していません。
settings-2fa-passkey-label-placeholder = パスキーの名前（任意）
settings-2fa-passkey-add = パスキーを追加
settings-2fa-recovery-remaining = 残りのリカバリーコード：{ $count ->
       *[other] { $count } 件
    }
settings-2fa-recovery-regenerate = 新しいリカバリーコードを生成
settings-2fa-recovery-code-label = リカバリーコード
settings-2fa-error-generic = 処理できませんでした。もう一度お試しください。
settings-2fa-error-code = コードを確認できませんでした。
settings-2fa-error-passkey = パスキーを登録できませんでした。

settings-2fa-challenge-title = 2 段階認証
settings-2fa-challenge-intro = サインインを完了するには、2 つ目の要素で確認してください。
settings-2fa-challenge-failed = 確認できませんでした。もう一度お試しください。
settings-2fa-challenge-use-passkey = パスキーを使用
settings-2fa-challenge-method = 方法を選択
settings-2fa-challenge-totp-tab = 認証コード
settings-2fa-challenge-recovery-tab = リカバリーコード
settings-2fa-challenge-verify = 確認

settings-sessions-title = アクティブなセッション
settings-sessions-intro = 現在このアカウントにサインインしているセッション。
settings-sessions-last-seen = 最終アクティブ：{ $when }
settings-sessions-revoke = サインアウト
settings-sessions-current = このセッション
settings-sessions-revoke-others = 他の { $count ->
       *[other] { $count } 件のセッション
    }からサインアウト
settings-sessions-error = セッションを変更できませんでした。

settings-sig-title = 署名
settings-sig-intro = 送信するメッセージの末尾に追加されるテキストです。1 つの署名を既定にできます。
settings-sig-default = 既定
settings-sig-new = 新しい署名
settings-sig-name-label = 名前
settings-sig-body-label = 署名
settings-sig-default-label = 既定として使用
settings-sig-error-name = 署名に名前を付けてください。
settings-sig-error-generic = 署名を保存できませんでした。

settings-ident-title = 差出人情報
settings-ident-virtual-reply = 返信に配信先アドレスを使用
settings-ident-virtual-reply-help = 保存済みの差出人情報に一致するものがなく、メールシステムが利用可能と確認した場合に、元の配信先アドレスを使用します。
settings-ident-intro = 送信時に使う名前とアドレスです。差出人情報ごとに別の署名を使えます。
settings-ident-new = 新しい差出人情報
settings-ident-name-label = 表示名
settings-ident-email-label = メールアドレス
settings-ident-replyto-label = 返信先アドレス（任意）
settings-ident-signature-label = 既定の署名
settings-ident-signature-none = なし
settings-ident-error-fields = 名前と有効なメールアドレスを入力してください。
settings-ident-error-generic = 差出人情報を保存できませんでした。

settings-notif-title = 通知
settings-notif-intro = どの新着メッセージを通知するか、いつ通知を止めるかを選択します。
settings-notif-enabled-label = 新着メールの通知を表示
settings-notif-quiet-title = おやすみ時間
settings-notif-quiet-enabled-label = 指定した時間は通知をミュート
settings-notif-quiet-start = 開始
settings-notif-quiet-end = 終了
settings-notif-rules-title = ルール
settings-notif-rule-match-placeholder = 送信者、メールボックス、件名に含まれる語…
settings-notif-rule-action-label = 動作
settings-notif-rule-notify = 通知
settings-notif-rule-mute = ミュート
settings-notif-rule-add = ルールを追加
settings-notif-error = 通知設定を保存できませんでした。

settings-search-title = 保存した検索
settings-search-intro = 保存した検索を、メールボックス一覧にフォルダーとして表示します。
settings-search-empty = 保存した検索はまだありません。
settings-search-as-folder = { $name } をフォルダーとして表示
settings-search-as-folder-label = フォルダーとして表示
settings-search-error = 保存した検索を変更できませんでした。

settings-kbd-title = キーボードショートカット
settings-kbd-intro = ショートカットのセットを選択します。変更はこのデバイスに適用されます。
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail で
settings-kbd-outlook = 見通し
settings-kbd-vim = ワイム
settings-kbd-off = オフ（ショートカットなし）
settings-kbd-action-compose = 作成
settings-kbd-action-archive = アーカイブ
settings-kbd-action-reply = 返信
settings-kbd-action-next = 次のメッセージ
settings-kbd-action-previous = 前のメッセージ
settings-kbd-action-search = 検索

settings-offline-title = オフラインキャッシュ
settings-offline-intro = オフラインで使うためにこのデバイスに保持するメールの量と、容量の回収方法を設定します。
settings-offline-budget-label = キャッシュ容量（MB）
settings-offline-retention-label = 保持期間（日）
settings-offline-strategy-label = 容量の上限に達したとき
settings-offline-lru = 最近使っていないものから削除
settings-offline-oldest = 古いものから削除
settings-offline-manual = 手動で消去したときのみ
settings-offline-purge = オフラインキャッシュを今すぐ消去

settings-dir-title = UI の方向
settings-dir-intro = 言語に従うか、方向を固定します。右から左にするとレイアウトが反転します。
settings-dir-auto = 自動
settings-dir-ltr = 左から右
settings-dir-rtl = 右から左
settings-dir-preview-title = プレビュー
settings-dir-preview-body = 方向が右から左のとき、このテキストは反転します。
settings-mail-features = メール機能
settings-mail-feature-allowSend = メッセージの送信を許可する
settings-mail-feature-allowSend-help = オフにすると、送信とそのショートカットが無効になります。下書きは引き続き保存できます。
settings-mail-feature-allowReply = 返信と全員に返信を許可する
settings-mail-feature-allowReply-help = オフにすると、返信と全員に返信の操作およびそのショートカットは表示されません。
settings-mail-feature-allowForward = 転送を許可する
settings-mail-feature-allowForward-help = オフにすると、転送の操作とそのショートカットは表示されません。
settings-mail-feature-allowDownload = メッセージと添付ファイルのダウンロードを許可する
settings-mail-feature-allowDownload-help = オフにすると、メッセージと添付ファイルのダウンロードは表示されません。
settings-mail-feature-allowPrint = 印刷を許可する
settings-mail-feature-allowPrint-help = オフにすると、印刷の操作は表示されません。
settings-mail-feature-showSpam = スパムフォルダーを表示する
settings-mail-feature-showSpam-help = オフにすると、スパムフォルダーとスパムとしてマークされたメッセージがフォルダー一覧と検索結果で非表示になります。何も削除されません。
settings-mail-feature-showAuthStatus = 送信者認証の結果を表示する
settings-mail-feature-showAuthStatus-help = リーダーにメッセージの SPF、DKIM、DMARC の結果を表示します。
settings-mail-feature-closeOnDelete = 削除したメッセージを閉じる
settings-mail-feature-closeOnDelete-help = 開いているメッセージが削除またはゴミ箱に移動されたとき、そのメッセージのタブまたはウィンドウを閉じます。

# -- Machine translation (2026-11): added to match en ---------------------
settings-breadcrumb = 設定のパス
settings-crumb-loading = 名前を読み込み中
settings-crumb-new = 新規
settings-crumb-edit = 編集
settings-badge-color = 未読バッジの色
settings-badge-color-accent = アクセントカラーと同じ
settings-badge-color-accent-lighter = アクセントカラーより明るく
settings-badge-color-accent-darker = アクセントカラーより暗く
settings-badge-color-option = { $color }のバッジ
settings-appearance-theme-card = テーマと切り替え
settings-appearance-theme-card-help = テーマを選び、システムまたは時間帯に合わせるかどうかを設定します。
settings-appearance-colours-card = 色
settings-appearance-colours-card-help = 操作や選択に使うアクセントカラーと、未読カウンターの色です。
settings-appearance-text-card = 文字とレイアウト
settings-appearance-text-card-help = インターフェースの密度、使用するフォント、メールのレイアウトを設定します。
settings-sig-create-variant = バリエーションを作成
settings-sig-error-existing = この名前の署名はすでに存在します。別の名前を選択してください。
settings-sig-save-failed = 署名を保存できませんでした。{ $reason }
settings-ident-signature-new = 新規メッセージ
settings-ident-signature-account = アカウントの署名を使用
settings-ident-signature-replies = 返信
settings-ident-signature-inherit = 新規メッセージの署名を使用
settings-ident-signature-unavailable = 利用できない署名: { $name }
settings-ident-signature-help = 「署名」で署名のバリエーションを作成し、ここで割り当てます。同じバリエーションを両方に使用できます。
settings-ident-save-failed = 差出人情報を保存できませんでした。{ $reason }
settings-search-save-failed = 保存済み検索を保存できませんでした。{ $reason }
settings-kbd-preset-title = ショートカットのプリセット
settings-editor-discard-title = 未保存の変更を破棄しますか?
settings-editor-discard-detail = 変更はまだ保存されていません。編集を続けるか、この下書きを破棄してエディターを閉じてください。
settings-editor-keep = 編集を続ける
settings-editor-discard = 変更を破棄
settings-editor-missing = この項目はすでに存在しません。一覧に戻って別の項目を選択してください。
settings-editor-back = 一覧に戻る
settings-sig-edit-title = 署名を編集
settings-ident-edit-title = 差出人情報を編集
settings-sections = 設定のセクション
settings-category-account = アカウント
settings-category-mail = メール
settings-category-interface = インターフェース
settings-category-integrations = 連携
settings-category-about = 情報
settings-nav-preferences = キーボードと表示
settings-nav-rules = メールルール
settings-nav-access = API アクセス
settings-nav-metadata = サーバー情報
settings-folders-title = フォルダーとサイドバー
settings-folders-help = フォルダーを他より上に固定し、アイコンを選び、ドラッグまたは移動ボタンで各グループ内の順序を調整します。これらの設定はこのアカウントと同期され、メッセージの移動やフォルダー名の変更は行われません。
settings-folders-pin = { $name }を固定
settings-folders-icon = { $name }のアイコン
settings-folders-automatic = 自動のフォルダーの役割
settings-folders-drag = { $name }をドラッグして並べ替え
settings-folders-up = { $name }を上へ移動
settings-folders-down = { $name }を下へ移動
settings-folders-sync-idle = フォルダーの設定を同期するにはログインしてください。
settings-folders-sync-loading = アカウントの設定を読み込み中…
settings-folders-sync-saving = アカウントの設定を保存中…
settings-folders-sync-synced = 設定をこのアカウントと同期しました。
settings-folders-sync-error = 設定を同期できませんでした。変更はこのセッションに保持され、接続が回復したときに再試行されます。
settings-folder-icon-folder = フォルダー
settings-folder-icon-star = スター
settings-folder-icon-flag = フラグ
settings-folder-icon-tag = タグ
settings-folder-icon-clock = 時計
settings-folder-icon-calendar = カレンダー
settings-folder-icon-file = ドキュメント
settings-folder-icon-image = 画像
settings-folder-icon-lock = 鍵
settings-folder-icon-users = ユーザー
settings-folder-icon-archive = アーカイブ
settings-folder-icon-mail = 封筒
settings-folder-icon-attachment = 添付ファイル
settings-folder-icon-check = チェックマーク
settings-folder-icon-alert = 警告
settings-search-new = 新しい検索フォルダー
settings-search-editor = 検索フォルダー
settings-search-editor-help = メッセージはすべての条件に一致する必要があります。条件を空にすると無視されます。検索フォルダーは、一致するメッセージを移動やコピーをせずに表示します。
settings-search-name = フォルダー名
settings-search-name-required = この検索フォルダーの名前を入力してください。
settings-search-invalid = この保存済み検索には無効なフィルターがあり、安全に編集できません。
settings-search-saved = 検索フォルダー「{ $name }」を保存しました。
settings-search-field-text = すべてのメッセージ本文を検索
settings-search-field-from = 送信者に含む
settings-search-field-to = 宛先に含む
settings-search-field-subject = 件名に含む
settings-search-field-body = メッセージ本文に含む
settings-search-field-filename = 添付ファイル名に含む
settings-search-field-inMailbox = メールボックス識別子で絞り込む(任意)
settings-search-field-after = 受信日時が次より後(UTC の日付と時刻)
settings-search-field-before = 受信日時が次より前(UTC の日付と時刻)
settings-search-attachment = 添付ファイル
settings-search-any = すべてのメッセージ
settings-search-with-attachments = 添付ファイルあり
settings-search-without-attachments = 添付ファイルなし
settings-search-unread = 未読メッセージのみ
settings-search-flagged = フラグ付きメッセージのみ
settings-sessions-search = アカウント、デバイス、IP を検索
settings-sessions-account = アカウント
settings-sessions-device = デバイスとクライアント
settings-sessions-location = IP と最後に確認された国
settings-sessions-location-unavailable = 国を取得できません
settings-sessions-activity = アクティビティ
settings-sessions-actions = 操作
settings-sessions-revoke-device = { $device }からログアウト
settings-font-inter = インター
settings-font-manrope = マノー
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = ロボット
settings-font-open-sans = オープンなし
settings-font-jost = ジャスティン
settings-compose-title = 作成と返信
settings-quote-style = 返信と転送のヘッダー形式
settings-quote-classic = 従来の引用返信
settings-quote-outlook = Outlook 形式のヘッダー
settings-quote-gmail = Gmail 形式のヘッダー
settings-quote-apple-mail = Apple Mail 形式のヘッダー
settings-quote-thunderbird = Thunderbird 形式のヘッダー
settings-quote-help = 新しい返信や転送で元のメッセージを示す形式を選択します。既存の下書きの本文はそのまま残ります。
settings-external-warning = 外部受信者への警告
settings-external-off = オフ
settings-external-warn = 警告を表示
settings-external-confirm = 送信前に確認を必須にする
settings-external-help = 宛先、Cc、Bcc を、選択した差出人情報のドメインと信頼するドメインの一覧と照合します。この作成画面からの送信を保護するもので、サーバーの配信ルールではありません。
settings-trusted-domains = 信頼する受信者のドメイン
settings-trusted-domains-help = 完全一致のドメインを 1 行に 1 つ、最大 100 件入力します。サブドメインは別々に記載する必要があります。送信する差出人情報自身のドメインは常に信頼されます。URL、メールアドレス、ワイルドカードは使用できません。
settings-trusted-domains-invalid = URL、メールアドレス、ワイルドカードを含まない有効なドメイン名を、最大 100 件まで入力してください。
settings-trusted-domains-save = 信頼するドメインを保存
settings-shortcuts-enabled = アプリのショートカットを有効にする
settings-shortcuts-action = 操作
settings-shortcuts-binding = キー割り当て
settings-shortcuts-edit = ショートカットを編集
settings-shortcuts-edit-action = ショートカット「{ $action }」を編集
settings-shortcuts-help = 選択したプリセットに従う場合は inherit、ショートカットなしの場合は disabled、または Ctrl+Shift+K のようなキーの組み合わせを入力します。macOS では Ctrl は Cmd を意味します。競合する割り当ては無効になります。入力欄とダイアログでは通常のキーが維持されます。ブラウザーが予約している組み合わせは使用できない場合があります。
settings-shortcuts-invalid = inherit、disabled、または Ctrl、Alt、Shift の修飾キーを任意で付けた有効な 1 つのキーを入力してください。
settings-shortcuts-conflict = 2 つの操作が同じショートカットを使用しています。どちらかの割り当てを変更してください。競合するショートカットは動作しません。
settings-shortcuts-discard = 未保存のショートカットの変更を破棄しますか?
settings-shortcuts-save = ショートカットを保存
settings-shortcuts-back = ショートカットに戻る
settings-shortcuts-off = プリセットが「オフ」の場合、カスタム割り当てを含むすべてのショートカットが無効になります。これらの割り当てを使うには、環境設定で別のプリセットを選択してください。
settings-kbd-action-replyAll = 全員に返信
settings-kbd-action-forward = 転送
settings-kbd-action-refresh = メッセージを更新
settings-kbd-action-settings = 設定を開く
settings-kbd-action-trash = ゴミ箱に移動
settings-kbd-action-markRead = 既読にする
settings-kbd-action-markUnread = 未読にする
settings-kbd-action-spam = 迷惑メールにする
settings-kbd-action-zoomIn = メッセージを拡大
settings-kbd-action-zoomOut = メッセージを縮小
settings-kbd-action-zoomReset = メッセージの拡大率をリセット
settings-kbd-action-renameFolder = フォルダー名を変更
settings-kbd-action-openInTab = メッセージを専用のタブで開く
settings-notif-device-title = このデバイスでの許可
settings-notif-device-help = 通知の設定はアカウントに紐づきます。ブラウザーの許可はこのデバイスに属し、Mailwoman は、許可を選択したときにのみ確認します。
settings-notif-ask-permission = 新しいデバイスで通知の許可を求める
settings-notif-ask-permission-help = このデバイスで通知が許可も拒否もされていない場合に、許可の確認を表示します。既定で有効です。この設定はすぐに保存されます。
settings-notif-permission-default = ブラウザーの許可はまだ要求されていません。
settings-notif-permission-granted = このデバイスでブラウザー通知が許可されています。
settings-notif-permission-denied = 通知はブロックされています。許可するには、ブラウザーの設定でこのサイトの権限を変更してください。
settings-notif-permission-unsupported = このブラウザーでは、ここでシステム通知を利用できません。
settings-notif-permission-request = このデバイスで通知を許可
settings-notif-permission-error = ブラウザーが通知の許可を要求できませんでした。
settings-notif-timezone = 通知を控える時間帯のタイムゾーン(IANA)
settings-notif-timezone-device = このデバイスのタイムゾーンを使用
settings-permissions-background-title = このブラウザーでのバックグラウンド通知
settings-permissions-background-help = 新着メールの通知を有効にしてから、このブラウザーを登録してください。通知の許可を求められる場合があります。
settings-permissions-push-unsupported = このブラウザーではバックグラウンドの Web Push を利用できません。
settings-permissions-push-registered = このブラウザーは、このアカウントのバックグラウンド通知に登録されています。
settings-permissions-push-unregistered = このブラウザーにはプッシュ購読がありません。
settings-permissions-push-register = バックグラウンド通知を登録
settings-permissions-push-remove = このアカウントの登録を解除
settings-permissions-push-policy = 管理者はバックグラウンドのプッシュ通知を許可していません。
settings-permissions-storage-title = ブラウザーのストレージ
settings-permissions-storage-help = 永続ストレージは、ブラウザーが許可した場合に、このサイトのローカルデータが自動的に削除されるのを防ぎます。これはデバイス内のみで、サーバーの保持期間は変わりません。ブラウザーの設定でサイトデータを消去できますが、未送信のオフライン変更が失われる場合があります。
settings-permissions-storage-unsupported = このブラウザーでは永続ストレージのリクエストを利用できません。
settings-permissions-storage-persistent = ブラウザーがこのサイトに永続ストレージを許可しています。
settings-permissions-storage-evictable = ブラウザーがこのサイトのローカルデータを自動的に削除する場合があります。
settings-permissions-storage-usage = サイトの現在のストレージ使用量: { $mib } MiB。
settings-permissions-storage-request = 永続ストレージを要求
settings-permissions-storage-policy = 管理者は永続ストレージのリクエストを許可していません。
settings-permissions-error = ブラウザーの操作を完了できませんでした。保存済みのアカウント設定と、このサイトのブラウザー権限を確認してください。
settings-notif-background-rules = コンテンツルールは Mailwoman を開いている間に評価されます。コンテンツルールが設定されている間は、バックグラウンドのシステム通知は抑制されます。不透明なバックグラウンドの起動には、メッセージの詳細が含まれないためです。
settings-nav-regional = 地域設定
settings-time-title = タイムゾーン
settings-time-help = メッセージの時刻の表示方法と、スケジュール調整用の比較タイムゾーン(任意)を選択します。場所がメールアドレスから推測されることはありません。
settings-time-displayZone = 表示タイムゾーン
settings-time-displayZone-help = このデバイスの場合は local、または Europe/Lisbon のような IANA 名を使用します。
settings-time-comparisonZone = 比較タイムゾーン
settings-time-comparisonZone-help = America/New_York のような IANA 名を入力します。比較を非表示にする場合は空のままにします。
settings-time-helpers = タイムゾーンの補助情報を表示
settings-time-save = タイムゾーンを保存
settings-time-invalid = 有効な IANA タイムゾーンを入力してください。local は表示タイムゾーンにのみ使用でき、比較タイムゾーンは空のままにできます。
settings-time-discard = 未保存のタイムゾーンの変更を破棄しますか?
settings-folders-name = フォルダー
settings-folders-actions = 操作
settings-folders-edit = { $name }の外観を編集
settings-folders-icon-help = 50 種類のテーマアイコンから 1 つ選ぶか、フォルダーの用途に基づく自動選択のままにします。この設定はアカウントに紐づき、メールボックス名は変更されません。
settings-folders-save = フォルダーの外観を保存
settings-folders-back = フォルダーに戻る
settings-folders-discard = 未保存のフォルダーの外観の変更を破棄しますか?
settings-folder-labels = フォルダーのラベル
settings-folder-labels-help = アカウントのラベルを最大 32 個使って、このフォルダーを整理します。フォルダー内のメッセージにラベルを付けたり、移動したりすることはありません。ラベル名と色は「ラベル」で管理します。
settings-folders-leave-pending = これらの変更はまだ同期待ちです。このエディターを閉じますか?
settings-folders-retry = 保存を再試行
settings-folder-role-title = 特別なフォルダー
settings-folder-role-help = メールの各役割に使う実際のフォルダーを選択します。「自動」はサーバーの検出を使用します。「管理者の既定値を使用」は、あなたの上書き設定を削除します。移動先が競合している、または存在しない場合は、別のフォルダーを選ぶのではなく、その役割が無効になります。

# -- Machine translation (2026-11): added to match en ---------------------
cache-clear = キャッシュされたメールを今すぐ消去
settings-compose-window = 新規メッセージを開く場所
settings-compose-window-tab = ワークスペースのタブ
settings-compose-window-new = 新しいウィンドウ
settings-compose-window-help = ブラウザーが新しいウィンドウをブロックした場合は、作成画面がワークスペースのタブで開きます。
settings-compose-read-receipt = 常に開封確認を要求
settings-compose-delivery-receipt = 常に配信確認を要求
settings-compose-reply-copy = 返信のコピーを元のフォルダーに保存
settings-compose-receipts-help = 確認の通知はあくまで要求です。受信者またはそのメールサーバーが拒否または無視する場合があります。
settings-compose-forward = 既定の転送形式
settings-compose-forward-inline = メッセージ本文をインラインで転送
settings-compose-forward-attachment = 元のメッセージを .eml 添付ファイルとして転送
settings-compose-saving = 作成の設定を保存中…
settings-compose-saved = 作成の設定を保存しました
settings-ident-organization = 組織
settings-ident-auto-bcc = 自動的に Bcc に追加
settings-ident-auto-bcc-help = この差出人情報から送信するときに、最大 20 件のアドレスを Bcc に追加します。アドレスはカンマで区切ります。
settings-ident-pgp-key = OpenPGP 鍵
settings-ident-pgp-none = 既定の鍵を使用
settings-ident-pgp-unavailable = 保存済みの鍵を利用できません — 別の鍵を選択してください
settings-ident-pgp-help = 既存の OpenPGP 署名鍵から 1 つ選択します。秘密鍵のデータは鍵ボールトに残ります。
settings-ident-error-optional = Reply-To と自動 Bcc のアドレス、組織、選択した鍵を確認してください。
settings-compose-open-tracking = 既定でメッセージの開封を記録する
settings-compose-open-tracking-help = 対象となる書式付きメッセージに、トラッキング画像を追加します。開封の記録は、受信者が画像を読み込むかどうかに依存し、メッセージが読まれたことの証明にはなりません。管理者はトラッキングを無効にしたり、この既定値をロックしたりできます。
settings-compose-open-tracking-inherit = 継承されたトラッキングの既定値を使用
settings-reply-images = 返信と転送での画像
settings-reply-images-ask = 毎回確認
settings-reply-images-allow = 常に含める
settings-reply-images-trusted = 信頼する送信者のドメインでは含め、それ以外は確認
settings-reply-images-deny = 含めない
settings-reply-images-help = 返信や転送に、元のメッセージの画像を含めるかどうかを選択します。含めた画像は、添付ファイルとして下書きにコピーされます。
settings-reply-image-domains = 信頼する画像の送信者ドメイン
settings-reply-image-domains-help = 完全一致の送信者ドメインを 1 行に 1 つ、最大 200 件入力します。上の選択が「信頼するドメイン」のときに使用されます。
settings-reply-image-domains-save = 信頼する画像のドメインを保存
settings-ident-group-basics = 基本
settings-ident-group-replies = 返信の処理
settings-ident-group-signature = 署名
settings-ident-group-sending = 送信オプション
settings-ident-name-required = 表示名を入力してください。
settings-ident-email-invalid = name@example.org のような有効なメールアドレスを入力してください。
settings-ident-email-duplicate = このアドレスの差出人情報はすでにあります。
settings-ident-replyto-invalid = 有効なメールアドレスを入力するか、空のままにしてください。
settings-ident-replyto-help = この差出人情報から送信したメッセージへの返信は、送信者アドレスではなくこのアドレスに届きます。
settings-ident-bcc-invalid = Bcc のリストを確認してください。有効なアドレスをカンマで区切り、最大 20 件までです。
settings-ident-delete-title = 差出人情報 { $email } を削除しますか?
settings-ident-delete-body = この差出人情報から送信できなくなります。下書きと送信済みメッセージには影響しません。
settings-ident-empty = 差出人情報はまだありません。追加すると、作成時に名前、アドレス、署名を選択できます。
settings-sig-delete-title = 署名 { $name } を削除しますか?
settings-sig-delete-body = この署名を使用している差出人情報は、アカウントの署名に切り替わります。送信済みのメッセージには影響しません。
settings-sig-deleted = 署名を削除しました。
settings-reply-from = 返信の差出人
settings-reply-from-match = メッセージが送信された宛先のアドレス
settings-reply-from-default = 常に既定の差出人情報
settings-reply-from-ask = 複数の差出人情報が一致する場合は確認
settings-reply-from-keep = すでに選択されている差出人情報を維持
settings-reply-from-help = 返信または転送するときに、使用する差出人情報を選択します。メッセージの宛先アドレスに一致する差出人情報がない場合は、既定の差出人情報が使用されます。name+tag@example.org のようなプラス付きアドレスは、name@example.org に一致します。
settings-ident-default-badge = 既定
settings-ident-make-default = 既定にする
settings-ident-default-set = { $email } が既定の差出人情報になりました。
settings-ident-create-variant = バリエーションを作成
settings-ident-variant-count = { $count } { $count ->
       *[other] 件のバリエーション
    }
settings-ident-inherits = { $base } から次を引き継ぎ: { $fields }
settings-ident-field-replyTo = Reply-To
settings-ident-field-autoBcc = 自動 Bcc
settings-ident-field-organization = 組織
settings-ident-field-pgpKeyId = OpenPGP 鍵
settings-ident-field-signatureName = 署名
settings-ident-delete-default-body = これは既定の差出人情報です。残りの差出人情報のうち最も古いものが既定になります。この差出人情報から送信できなくなります。下書きと送信済みメッセージには影響しません。
settings-ident-variants-choice-title = { $email } を削除しますか?
settings-ident-variants-choice-body = この差出人情報には { $count } { $count ->
       *[other] 件のバリエーション
    }があります。{ $count ->
       *[other] それらも一緒に削除
    }するか、独立した差出人情報として残すことができます。残したバリエーションには、この差出人情報から引き継いでいた設定がコピーされます。
settings-ident-delete-with-variants = 差出人情報とバリエーションを削除
settings-ident-delete-keep-variants = 差出人情報を削除し、バリエーションは残す
settings-ident-new-variant = 新しいバリエーション
settings-ident-edit-variant-title = バリエーションを編集
settings-ident-variant-intro = { $base } のバリエーションです。項目を空にすると、その差出人情報の値が使用されます。
settings-ident-label-label = バリエーションのラベル
settings-ident-label-required = このバリエーションのラベルを入力してください(例: ニュースレター)。
settings-ident-inherit-hint = 空の場合: 元の差出人情報の { $value } を使用します。
settings-ident-inherit-none = なし
settings-check-policy-allow = 確認せずに送信
settings-check-policy-warn = 毎回確認
settings-check-policy-warn-remember = 確認する(今後は確認しない設定も可能)
settings-check-policy-deny = 送信をブロック
settings-check-invalid = 無効な受信者アドレス
settings-check-attachment = 添付ファイルに言及しているが添付されていない
settings-check-subject = 件名が空
settings-check-help = チェックで問題が見つかったときの動作です。「確認」では常に「このまま送信」が表示されます。メッセージを止めるのは「送信をブロック」だけです。
settings-external-warn-remember = 確認する(今後は確認しない設定も可能)
settings-external-deny = 送信をブロック
settings-auto-chip = スペース、カンマ、セミコロンを入力したら受信者を確定する
settings-auto-chip-help = 有効なアドレスは確定した受信者になり、区切り文字が自動的に追加されます。
settings-recipient-separator = 受信者の区切り文字
settings-recipient-separator-comma = カンマ
settings-recipient-separator-semicolon = セミコロン
settings-header-collapse = メッセージヘッダー(宛先、Cc、件名)
settings-header-collapse-expanded = 常に表示
settings-header-collapse-collapsed = 1 行の概要に折りたたむ
settings-header-collapse-auto = 本文の入力中は折りたたむ
settings-header-collapse-help = 折りたたむと、ヘッダーは「宛先: Ana +2」のような 1 行で表示され、クリックしたとき、または入力欄に注意が必要なときに開きます。
settings-retention-title = 保持
settings-folder-icon-camera = カメラ
settings-folder-icon-music = 音楽
settings-folder-icon-film = 映画
settings-folder-icon-lightbulb = アイデア
settings-folder-icon-rocket = ロケット
settings-folder-icon-trophy = トロフィー
settings-folder-icon-leaf = 葉
settings-folder-icon-globe = 地球
settings-folder-icon-cloud = 雲
settings-folder-icon-bookmark = ブックマーク
settings-folder-icon-wallet = 財布
settings-folder-icon-medical = 医療
settings-folder-icon-bell = ベル
settings-folder-icon-key = 鍵
settings-folder-icon-receipt = 領収書
settings-folder-icon-cart = ショッピングカート
settings-folder-icon-package = 荷物
settings-folder-icon-wrench = ツール
settings-folder-icon-chart = グラフ
settings-folder-icon-team = チーム
settings-folder-icon-store = ストア
settings-folder-icon-office = オフィス
settings-folder-icon-laptop = ノートパソコン
settings-folder-icon-crown = 王冠
settings-folder-icon-family = 家族
settings-folder-icon-group-general = 一般
settings-folder-icon-group-mail = メール
settings-folder-icon-group-work = 仕事と企業
settings-folder-icon-group-finance = 金融と銀行
settings-folder-icon-group-travel = 旅行と家
settings-folder-icon-group-personal = 個人と趣味
settings-folder-icon-group-tech = テクノロジーとツール
settings-folder-icon-search-label = アイコンを検索
settings-folder-icon-no-match = 一致するアイコンがありません

# -- Machine translation (2026-11): added to match en ---------------------
settings-folder-role-auto = 自動検出
settings-folder-role-inherit = 管理者の既定値を使用
settings-folder-role-path = 設定されたパス: { $path }
settings-folder-role-missing = 設定されたフォルダーを利用できません
settings-folder-role-conflict = この移動先が存在しない、または別の役割と競合しています。マッピングが修正されるまで、その役割は利用できません。
settings-folder-role-refresh-error = 保存しましたが、フォルダー一覧を更新できませんでした。新しいマッピングを使う前にフォルダーを更新してください。
settings-folder-role-unsupported = これらの上書き設定には、ネイティブのメールフォルダーが必要です。上流の JMAP アカウントでは、サーバーのフォルダーの役割がそのまま使われます。
settings-folder-role-inbox = 受信トレイ
settings-folder-role-drafts = 下書き
settings-folder-role-sent = 送信済みメール
settings-folder-role-trash = ゴミ箱
settings-folder-role-junk = 迷惑メール
settings-folder-role-archive = アーカイブ
settings-sessions-select = 選択
settings-sessions-select-device = { $device }のセッションを選択
settings-sessions-select-visible = 表示中の他のセッションをすべて選択
settings-sessions-current-protected = このセッションはログインしたままで、ここでは選択できません。終了するには「ログアウト」を使用してください。
settings-sessions-selected-title = 選択したセッションをログアウト({ $count })
settings-sessions-selected-confirm = 選択した他のセッションのみを終了します。このセッションはログインしたままです。失敗またはスキップしたリクエストは報告され、自動的には再試行されません。
settings-sessions-selected-action = 選択したセッションをログアウト
settings-sessions-cancel = キャンセル
settings-sessions-selected-result = ログアウト済み: { $revoked }。すでに終了: { $unchanged }。確認できず: { $failed }。未実行: { $skipped }。
settings-sessions-refresh-failed = セッション一覧を更新できませんでした。さらにセッションを選択する前に、再読み込みしてください。
settings-sig-format = 署名の形式
settings-sig-format-plain = プレーンテキスト
settings-sig-format-html = リッチテキスト(HTML)
settings-sig-html-help = HTML は 2 MiB までに制限され、保存時と送信時にサニタイズされます。リモート画像とアクティブなコンテンツは削除されます。
settings-sig-html-source = HTML ソースを編集
settings-sig-editor-loading = 署名エディターを読み込み中…
settings-sig-rich-body = リッチ署名
settings-sig-plain-alternative = プレーンテキストの代替
settings-sig-plain-help = プレーンテキストのメッセージにはこのテキストが使われます。カスタマイズするまでは、リッチ編集の内容が反映されます。HTML ソースの編集では、代替テキストは保持されます。
settings-sig-account-changed = ログインしているアカウントが変更されました。正しいアカウントでこの署名を開き直してください。
settings-sig-image-type = { $name } は PNG、JPEG、GIF、WebP のいずれの画像でもありません。
settings-sig-image-size = { $name } は収まりません。画像を含む署名の HTML は 2 MiB までです。
settings-sig-too-large = この署名の HTML が 2 MiB を超えています。画像または書式の一部を削除してください。
settings-sig-images-help = 画像は署名内に保存され、各メッセージにインライン画像として送信されます。
settings-folder-icon-inbox = 受信トレイ
settings-folder-icon-sent = 送信済み
settings-folder-icon-edit = 編集
settings-folder-icon-delete = 削除
settings-folder-icon-spam = 迷惑メール
settings-folder-icon-search = 検索
settings-folder-icon-pin = ピン
settings-folder-icon-link = リンク
settings-folder-icon-shield = 盾
settings-folder-icon-unlock = ロック解除
settings-folder-icon-fileAudio = オーディオ
settings-folder-icon-fileVideo = ビデオ
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = コード
settings-folder-icon-print = 印刷
settings-folder-icon-download = ダウンロード
settings-folder-icon-preferences = 環境設定
settings-folder-icon-dashboard = ダッシュボード
settings-folder-icon-analytics = 分析
settings-folder-icon-nextcloud = クラウドファイル
settings-folder-icon-domains = ドメイン
settings-folder-icon-twofactor = 認証
settings-folder-icon-assistant = アシスタント
settings-folder-icon-integrations = 連携
settings-folder-icon-logs = ログ
settings-folder-icon-home = ホーム
settings-folder-icon-briefcase = ブリーフケース
settings-folder-icon-heart = ハート
settings-folder-icon-shopping = ショッピング
settings-folder-icon-education = 教育
settings-folder-icon-travel = 旅行
settings-folder-icon-coffee = コーヒー
settings-folder-icon-gift = ギフト
settings-folder-icon-bank = 銀行
settings-folder-icon-book = 本
settings-nav-keyboard-display = キーボードと表示
settings-2fa-passkey-policy-disabled = 管理者が、このアカウントでのパスキーによるログインと登録を無効にしています。既存の認証情報は一覧に残るため、管理または削除できます。
settings-mail-interactions = メッセージの選択と移動
settings-mail-modifier-selection = 修飾キーでメッセージを選択
settings-mail-modifier-selection-help = Ctrl または Command で個別のメッセージの選択を切り替えます。Shift で範囲を選択し、Shift と矢印キーで範囲を広げます。オフの場合でも、表示されている選択ボタンは引き続き使えます。
settings-mail-drag-folder = メッセージをフォルダーにドラッグ
settings-mail-drag-folder-help = 選択済みのメッセージをドラッグすると選択全体を移動し、未選択のメッセージをドラッグするとそのメッセージだけを移動します。このアカウント内のフォルダーのみ受け付けます。タッチ操作やキーボードで操作する場合は、選択ツールバーを使用できます。
settings-search-sections = 設定を検索
settings-search-results = 検索結果
settings-search-no-results = 一致する設定がありません。
settings-search-result-count = { $count } 件
settings-search-back = 設定に戻る
settings-time-local = このデバイスのタイムゾーン
settings-time-none = 比較タイムゾーンなし
settings-folder-counts = フォルダーの件数
settings-folder-counts-none = 件数を非表示
settings-folder-counts-unread = 未読メッセージ
settings-folder-counts-total = メッセージの合計
settings-folder-counts-both = 未読と合計のメッセージ
settings-folder-counts-unreadIfAny = 未読メッセージ(ある場合のみ)
settings-folder-count-scope = 件数を表示するフォルダー
settings-folder-count-scope-all = すべてのフォルダー
settings-folder-count-scope-main = 主要なフォルダーのみ
settings-folder-count-scope-help = 主要なフォルダーは、受信トレイ、下書き、送信済み、アーカイブ、迷惑メール、ゴミ箱、送信トレイ、その他の特別な用途のフォルダーです。カスタムフォルダーとそのサブフォルダーには件数が表示されません。
settings-account-unread-badge = メールボックス名の横に未読数を表示
settings-folder-counts-compact = 受信トレイ以外は小さいバッジにする
settings-focused-inbox = 優先受信トレイ
settings-focused-inbox-help = 受信トレイを、一覧の上で「優先」と「その他」のタブに分けます。ニュースレターや自動送信者からのメッセージは「その他」に入ります。他のフォルダーと検索結果には、すべてのメッセージが表示されます。
settings-focused-senders-title = 優先する送信者を管理
settings-focused-senders-help = 常に「優先」または「その他」に移動するよう選択した送信者です。削除すると、自動の振り分けが再び判断します。
settings-focused-senders-empty = 送信者はまだありません。メッセージで「常に優先に移動」または「常にその他に移動」を使用してください。
settings-focused-senders-to-focused = 常に優先
settings-focused-senders-to-other = 常にその他
settings-focused-senders-remove = 削除
settings-focused-senders-remove-label = { $sender }を削除
settings-focused-senders-remove-failed = 送信者を削除できませんでした。もう一度お試しください。
settings-folder-counts-reset = フォルダー件数の設定を継承
settings-folder-counts-reset-size = バッジサイズの設定を継承
settings-mail-resume-tabs = 開いていたタブを再開する
settings-mail-resume-tabs-help = Mailwoman を開き直したときに、アカウントに紐づくタブの参照を復元します。メッセージ本文と添付ファイルの URL は、ワークスペースの記録には保存されません。
settings-row-actions-mode = メッセージ一覧のクイックアクション
settings-row-actions-mode-open = 常に表示
settings-row-actions-mode-hover = ホバー時に表示
settings-row-actions-mode-click = クリック時に表示
settings-row-actions-mode-off = オフ
settings-row-actions-mode-help = 各メッセージ行のクイックアクションの表示方法です。ホバー時は 3 つのコントロールと「その他」ボタンを表示し、クリック時はそれらを開く 1 つのボタンを表示します。タッチ画面では、ホバーはクリックと同じ動作になります。オフにすると行から削除されます(コンテキストメニューとツールバーには、すべての操作が残ります)。
settings-mail-feature-showGoToTop = メッセージ一覧に「先頭へ移動」ボタンを表示
settings-mail-feature-showGoToTop-help = メッセージ一覧を最初のメッセージまでスクロールして戻すボタンを追加します。既定ではオフです。
settings-mail-feature-showCreateFolderButton = 「作成」の横に「フォルダーを作成」ボタンを表示
settings-mail-feature-showCreateFolderButton-help = フォルダーを作成する、アイコンのみのボタンをサイドバーに追加します。既定ではオフです。
settings-mail-feature-showRibbonCompose = リボンに「作成」を表示
settings-mail-feature-showRibbonCompose-help = リボンの「ホーム」タブにメールの作成ボタンを追加します。
settings-draft-save = アカウントの下書き
settings-draft-save-help = 別のデバイスからアクセスできるよう、アカウントの下書きフォルダーに保存します。保存は目立たずに行われ、失敗したときだけ通知が表示されます。対応していないアカウントや、保護された復号済みコンテンツが、気づかないうちにアップロードされることはありません。
settings-draft-save-mode = 自動保存
settings-draft-save-empty = 空の下書きを保存する
settings-draft-save-empty-help = 空の下書きと署名だけが入った下書きを自動的に保存します。
settings-draft-realtime = 入力が止まったとき
settings-draft-periodic = 一定の間隔で
settings-draft-manual = 「保存」を選択したときのみ
settings-draft-debounce = 入力の停止時間(ミリ秒)
settings-draft-interval = 保存間隔(秒)
settings-permissions-push-other-registration = このブラウザーの購読は別のアカウントグループに属しています。ブラウザーのサイト設定で通知の許可をリセットし、再登録してください。
settings-show-from = 作成時に差出人を表示
settings-show-from-help = 差出人フィールドを表示した状態で開始します。リボンから、1 通のメッセージに限って表示することもできます。承認された送信アドレスのみ使用できます。
settings-sessions-table = アクティブなセッションの表
settings-folders-table = フォルダー一覧
settings-kbd-reference = プリセットの割り当てを表示
settings-kbd-reference-help = プリセットの参照用です。カスタム割り当てや管理者のポリシーにより、実際に有効なショートカットが変わる場合があります。
settings-sessions-client-details = クライアントの詳細
settings-2fa-passkey-rules = 組織では、次の条件を満たすパスキーのみを受け付けます:
settings-2fa-passkey-rule-platform = このデバイスに保存されている(Windows Hello、Touch ID、Android の画面ロック)
settings-2fa-passkey-rule-cross-platform = セキュリティキーまたはスマートフォンにある
settings-2fa-passkey-rule-user-verification = PIN、指紋、顔を確認する
settings-2fa-passkey-rule-resident-key = 認証器に保存されている(検出可能)
settings-2fa-passkey-gap-allowed = 現在のポリシーより前に追加されたもので、ポリシーを満たしていません。引き続き使用できます。新しいパスキーを追加して、これを削除してください。
settings-2fa-passkey-gap-refused = 現在のポリシーを満たしておらず、ログインには使用できなくなりました。新しいパスキーを追加して、これを削除してください。
settings-2fa-passkey-browser-refused-policy = ブラウザーが、組織のパスキーポリシーを満たす認証器を見つけられなかったか、リクエストがキャンセルされました。
settings-2fa-policy-user-verification = 組織では、PIN、指紋、顔を確認するパスキーが必要です。この認証器では本人確認が行われませんでした。
settings-2fa-policy-platform = 組織では、このデバイスに保存されたパスキー(Windows Hello、Touch ID、Android の画面ロックなど)のみを受け付けます。セキュリティキーやスマートフォンは使用できません。
settings-2fa-policy-cross-platform = 組織では、セキュリティキーまたはスマートフォンのパスキーのみを受け付けます。このデバイスに保存されたパスキーは使用できません。
settings-2fa-policy-attachment-unknown = ブラウザーが認証器の種類を通知しなかったため、組織のパスキーポリシーと照合できません。別のブラウザーをお試しください。
settings-2fa-policy-resident-key = 組織では、認証器に保存されるパスキーが必要です。この認証器には保存されませんでした。
settings-2fa-policy-legacy = このパスキーは、組織の現在のパスキーポリシーより前に追加されたもので、要件を満たさなくなりました。別の要素またはリカバリーコードでログインし、新しいパスキーを追加してください。
settings-2fa-policy-last-factor-blocked = 組織では、最後の第 2 要素を削除することは許可されていません。先に別のログイン方法を追加してください。
settings-2fa-policy-last-factor-required = 組織では、2 要素認証が必須です。これを削除する前に、別のログイン方法を追加してください。
settings-2fa-last-factor-hint = 先に別のログイン方法を追加してください。
settings-2fa-last-factor-tooltip = 先に別のログイン方法を追加してください。組織では、アカウントに少なくとも 1 つのパスキーまたは認証アプリが必要です。
settings-2fa-challenge-passkey-not-used = パスキーは使用されませんでした。リクエストがキャンセルまたはタイムアウトしたか、この認証器が組織の要件(PIN、指紋、顔の確認など)を満たせません。もう一度お試しいただくか、別の方法を使用してください。
settings-folders-hidden-help = 非表示のフォルダーとそのサブフォルダーは、サイドバーに表示されません。削除やアクセス制限はされません。サブフォルダーをここで表示すると、非表示の親フォルダーも表示されます。受信トレイは常に利用できます。
settings-folders-collapse-user = サイドバーでユーザーフォルダーを折りたたむ
settings-folders-collapse-user-help = 自分で作成したフォルダーは、「ユーザーフォルダー」の見出しを開くまで折りたたまれたままになります。
settings-folders-show = { $name }をサイドバーに表示
settings-folders-hide = { $name }をサイドバーから非表示
settings-folders-show-short = 表示
settings-folders-hide-short = 非表示
settings-folders-search = フォルダーを検索
settings-folders-select = フォルダーを選択: { $name }
settings-folders-selected = 選択したフォルダー: { $count }
settings-folders-select-visible = 表示中のものを選択
settings-folders-select-all = すべてのフォルダーを選択
settings-folders-clear = 選択を解除
settings-folders-pin-selected = 選択したものを固定
settings-folders-unpin-selected = 選択したものの固定を解除
settings-folders-show-selected = 選択したものを表示
settings-folders-hide-selected = 選択したものを非表示
settings-folders-visible = 表示中
settings-folders-hidden = 非表示
settings-folders-pinned = 固定済み
settings-folders-location = 場所
settings-folders-counts = 未読 { $unread } / 合計 { $total }
settings-folders-more = { $name }のその他の操作
settings-folders-empty = 検索に一致するフォルダーがありません。
settings-folders-root = 最上位
settings-folders-order-help = フォルダーをドラッグして、サイドバー内の順序を変更します。固定したフォルダーはまとまって表示されます。
cache-title = メールのキャッシュとプリロード
cache-help = 最近開いたフォルダーとメッセージを、このタブのメモリに保持します。キャッシュされた内容はバックグラウンドで更新されます。タブを閉じるかログアウトすると消去されます。プリロードでメールが既読になったり、リモート画像が読み込まれたりすることはありません。
cache-enabled = セッションキャッシュを有効にする
cache-mailboxes = フォルダーのメッセージ一覧をキャッシュ
cache-messages = 開いたメッセージをキャッシュ
cache-freshSeconds = 鮮度の間隔(秒)
cache-maxAgeSeconds = キャッシュの最大保持時間(秒)
cache-maxEntries = キャッシュエントリの最大数
cache-maxBytes = メモリの上限(バイト)
cache-prefetchEnabled = 先読みプリロードを有効にする
cache-hoverEnabled = フォルダーにポインターを合わせたときにプリロード
cache-focusEnabled = フォルダーにキーボードフォーカスが移ったときにプリロード
cache-dwellMs = ポインターとフォーカスの待ち時間(ミリ秒)
cache-idleEnabled = アイドル時にフォルダーをプリロード
cache-idleDelayMs = アイドルまでの待ち時間(ミリ秒)
cache-maxConcurrency = 同時プリロードの最大数
cache-maxQueued = 待機中プリロードの最大数
cache-preloadMessages = メッセージ本文の先読みを許可
cache-excludedFolders = プリロードから除外するフォルダー
cache-exclusions-help = 1 行に 1 つのルール: role:trash、role:junk、role:inbox、role:drafts、role:sent、role:archive、または id: に続けて正確なフォルダー ID。
cache-refreshOnOpen = 開いたときにキャッシュされた内容を更新

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
settings-badge-auth = 認証 (DMARC)

settings-badge-auth-help = DMARC の結果。セキュリティの詳細がすべて表示されます。

settings-badge-density = バッジのサイズ

settings-badge-density-comfortable = 快適

settings-badge-density-compact = コンパクト

settings-badge-density-help = すべてのバッジのコンパクトまたは快適な高さと間隔。

settings-badge-folder = フォルダー

settings-badge-folder-help = メッセージが保存される場所。重要な場合にのみ、ジャンクとゴミ箱に表示されます。

settings-badge-labels = バッジラベル

settings-badge-labels-help = テキスト付きのアイコン、またはアイコンのみ (全文はツールヒントとスクリーン リーダーに表示されます)。

settings-badge-labels-icon = アイコンのみ

settings-badge-labels-text = アイコンとテキスト

settings-badge-list = メーリングリスト

settings-badge-list-help = メッセージの送信元のメーリング リスト。サブスクリプションの詳細とアクションが開きます。購読を解除した後もメールが届き続ける場合にのみ表示されます。

settings-badge-mode-always = いつも

settings-badge-mode-never = 決してしない

settings-badge-mode-notable = 目立った時のみ

settings-badge-sanitized = サニタイズ済み HTML

settings-badge-sanitized-help = HTML サニタイザーがメッセージに対して行ったこと。何かがブロックされたときにそれが表示されるのは、注目に値する場合のみです。

settings-badge-spam = スパムスコア

settings-badge-spam-help = 受信サーバーがメッセージ ヘッダーに書き込んだスコア。

settings-folders-hide-empty = サイドバーの空のフォルダーを非表示にする

settings-folders-hide-empty-help = フォルダーにメッセージが含まれている場合、フォルダーが再表示されます。受信トレイ、検索フォルダー、数が不明なフォルダー、および表示されているフォルダーの親は表示されたままになります。 [プロパティ]、[表示] で個々のフォルダーをオーバーライドします。すべてのフォルダーがこのリストに残ります。

settings-folders-list-card = フォルダーのリストと順序

settings-header-auto-collapse = 書き込み後にヘッダーを折ります(秒)

settings-header-auto-collapse-help = 本文にこの秒数フォーカスがあり、ヘッダーに受信者と件名がある場合、本文は概要行に折りたたまれます。 0 はこれをオフにします。

settings-message-badges = メッセージバッジ

settings-message-badges-help = 開いているメッセージのヘッダーに表示するバッジを選択します。優先マークはフォルダーとサイドバーの下に設定されます。バッジを右クリックして非表示にすることもできます。

settings-reply-from-headers = ID を選択するヘッダー

settings-reply-from-headers-help = 1 行に 1 つのヘッダー名が次の順序で試行されます: Delivered-To、X-Original-To、Envelope-To、X-Forwarded-To、Resent-To、To、Cc。省略されたヘッダーは読み込まれません。

settings-reply-from-headers-invalid = 次の名前のみを 1 行に 1 つ使用します: Delivered-To、X-Original-To、Envelope-To、X-Forwarded-To、Resent-To、To、Cc。

settings-reply-from-headers-save = ヘッダーの順序を保存する

settings-sessions-linked-created = リンクが作成されました

settings-sessions-linked-details = リンクの詳細

settings-sessions-linked-kind = リンクタイプ

settings-sessions-linked-kind-linked = リンクされたメールボックス

settings-sessions-linked-last-used = 最後に使用した

settings-sessions-linked-line = リンクされたメールボックスへのアクセス · { $origin } から

settings-sessions-linked-line-hidden = リンクされたメールボックスへのアクセス

settings-sessions-linked-origin = 由来

settings-sessions-linked-removed = 不明 (アカウントが削除されました)

settings-sessions-linked-revoke = リンクへのアクセスを取り消す

settings-sessions-linked-revoke-label = { $mailbox } のリンク アクセスを取り消します

settings-sessions-linked-target = メールボックスが開かれました

settings-sessions-origin-full = 完全な住所

settings-sessions-origin-help = このテーブルが、リンクされたメールボックス セッションの元のアカウントにどのような名前を付けるかを制御します。あなた自身のセッションで、あなただけがそれを見ることができます。

settings-sessions-origin-hidden = 隠された

settings-sessions-origin-masked-local-part = 最初の部分をマスクしたアドレス

settings-sessions-origin-setting = リンクされたメールボックスへのアクセス元を表示する

settings-shortcuts-search = 検索ショートカット

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
cache-help-durable = 最近アクセスしたフォルダーとメッセージをいつでも開けるようにしておきます。デフォルトでは、コピーはこのタブのメモリに残ります。無期限のストレージを有効にして、リロード後も暗号化されたコピーを保持します。プリロードでは、メールに既読のマークが付けられたり、リモート画像が読み込まれたりすることはありません。

cache-keepIndefinitely = キャッシュされたメールを無期限に保持する

cache-keepIndefinitely-help = デフォルトではオフです。リロード後も有効期限なしで暗号化されたコピーをこのブラウザに保持します。オンラインメッセージは引き続き更新されます。エントリ制限とバイト制限は引き続き適用されます。これをオフにするか、キャッシュされたメールをクリアすると、保存されているコピーが削除されます。ブラウザのデータを消去することでも削除できます。添付ファイルはオフラインで使用するためにダウンロードされません。

settings-notif-view-enabled = 通知ビューを有効にする
settings-notif-view-sidebar = サイドバーに通知を表示する
settings-notif-view-help = 通知センターの表示を制御します。セキュリティ通知、メール通知、ブラウザー通知はそれぞれの設定に従います。

settings-badge-importance = 重要度
settings-badge-importance-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-follow-up = フォローアップ
settings-badge-follow-up-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-snooze = スヌーズ
settings-badge-snooze-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-receipts = 開封確認
settings-badge-receipts-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-delivery = 配信状態
settings-badge-delivery-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-dates = メッセージの日付
settings-badge-dates-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-sensitivity = 機密度
settings-badge-sensitivity-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-reply-by = 返信期限
settings-badge-reply-by-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-expires = 有効期限
settings-badge-expires-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。
settings-badge-supersedes = 置き換えられたメッセージ
settings-badge-supersedes-help = 常に表示、重要な場合のみ、非表示から選択します。通常と異なる値、有効なリマインダー、確認、配信イベント、近い期限を強調表示します。メッセージのデータは保持されます。

settings-shortcuts-activation-toast = キーボードショートカットの通知を表示
settings-shortcuts-activation-toast-help = 使用した操作とキーを短時間表示します。操作の完了ではなく起動を確認します。文字入力、メニューのクリック、キーの長押しでは通知しません。初期設定では無効です。
settings-shortcut-activated = ショートカット: { $action } ({ $keys })

settings-permissions-push-worker-error = バックグラウンドサービスを起動できませんでした。アプリを再読み込みして再試行してください。
settings-permissions-push-server-error = サーバーでバックグラウンド通知を登録できませんでした。アカウント設定を確認して再試行してください。
settings-permissions-push-browser-error = ブラウザーでプッシュ購読を作成できませんでした。サイトの権限、ブラウザーの対応状況、ネットワークを確認してください。
settings-permissions-push-unlinked = このブラウザーには、このアカウントにまだ関連付けられていないプッシュ購読があります。

cache-prefetchEnabled-help = 次のフォルダーを開く前に準備します。既定で有効です。セッションキャッシュが必要です。
cache-hoverEnabled-help = 指定時間ポインターを置いたフォルダーを先読みします。先読みの有効化が必要です。
cache-focusEnabled-help = 指定時間キーボードフォーカスを置いたフォルダーを先読みします。先読みの有効化が必要です。
cache-dwellMs-help = 先読み開始までポインターやフォーカスをフォルダーに置く時間です。
cache-idleEnabled-help = 操作していない間に近くのフォルダーを先読みします。先読みの有効化が必要です。
cache-idleDelayMs-help = 最後の操作からアイドル時の先読みまでの待ち時間です。
cache-maxConcurrency-help = 同時に実行するバックグラウンド要求の上限です。少ないほど通信量とサーバー負荷を抑えます。
cache-maxQueued-help = 待機する先読みジョブの上限です。超過分は破棄し、実行中の処理は続けます。
cache-preloadMessages-help = メッセージ本文も先読みします。既定は有効で、通信量とキャッシュ使用量が増えます。除外設定とサイズ制限は引き続き適用されます。

settings-badge-auth-sent = 送信済みメールの認証
settings-badge-spam-sent = 送信済みメールの迷惑メールスコア
settings-badge-sent-help = 送信済みメールには通常、受信側の認証や迷惑メールの判定結果がありません。送信済みでの表示を選択します。

settings-offline-enabled = オフラインアクセス
settings-offline-enabled-help = キャッシュ済みのメール、カレンダー、タスク、メモ、連絡先の暗号化コピーをこの端末に保存します。オフラインでは保存済みの内容のみ利用でき、変更は接続の確認後に送信されます。

settings-offline-usage = キャッシュ：{ $size }、{ $count } 件 · 保護：{ $protected }
settings-offline-storage-error = 暗号化ストレージにアクセスできません。ブラウザーのストレージ権限を確認してください。

settings-sync-headers-window = オフラインのヘッダー期間
settings-sync-headers-window-help = 暗号化ストレージの上限内で最近のヘッダーを同期します。古いメールはオンラインで閲覧できます。
settings-sync-bodies = メッセージ本文
settings-sync-bodies-help = 開くときに本文を取得するか、オフライン閲覧用に事前取得します。
settings-sync-attachments = 添付ファイル
settings-sync-attachments-help = 開いたファイルを保存するか、埋め込み画像または許可された添付を事前取得します。各ファイルは最大10 MiBで、警告を自動承認しません。
settings-sync-option-30 = 30日
settings-sync-option-90 = 90日
settings-sync-option-365 = 365日
settings-sync-option-all = 利用可能なすべてのメール
settings-sync-option-on-demand = 開くとき
settings-sync-option-prefetch = オフライン用に事前取得
settings-sync-option-inline = 埋め込み画像
settings-sync-option-all-attachments = 許可されたすべての添付

settings-row-actions-custom-title = クイック操作の配置
settings-row-actions-custom-help = クイック操作を選択し、順序を変更するか、「その他」に配置します。非表示の操作はメッセージのコンテキストメニューから引き続き利用できます。
settings-row-action-up = { $name } を上へ移動
settings-row-action-down = { $name } を下へ移動

settings-permissions-push-account-help = 設定するメールボックスを選択してください。ブラウザーの権限は共有されますが、登録と解除は選択したアカウントにのみ適用されます。

cache-preloadHeaders = メッセージヘッダーを先読み
cache-preloadHeaders-help = 一覧とともに宛先、配信先、日時、返信ヘッダーを取得します。

settings-folder-icon-stethoscope = 聴診器
settings-folder-icon-pill = 薬
settings-folder-icon-hospital = 病院
settings-folder-icon-heartbeat = 心拍
settings-folder-icon-firstAid = 応急処置
settings-folder-icon-tooth = 歯科
settings-folder-icon-clipboard = クリップボード
settings-folder-icon-presentation = プレゼンテーション
settings-folder-icon-hardHat = 建設
settings-folder-icon-handshake = パートナーシップ
settings-folder-icon-gamepad = ビデオゲーム
settings-folder-icon-bicycle = サイクリング
settings-folder-icon-dumbbell = フィットネス
settings-folder-icon-guitar = ギター
settings-folder-icon-scissors = 手芸と裁縫
settings-folder-icon-ball = スポーツ
settings-folder-icon-microscope = 研究
settings-folder-icon-flask = 科学実験室
settings-folder-icon-atom = 物理学
settings-folder-icon-ruler = デザインと測定
settings-folder-icon-creditCard = 銀行カード
settings-folder-icon-coins = 貯蓄と支払い
settings-folder-icon-piggyBank = 貯蓄
settings-folder-icon-calculator = 会計
settings-folder-icon-basket = 食料品
settings-folder-icon-barcode = 注文と在庫
settings-folder-icon-truck = 配達
settings-folder-icon-coupon = 特典とクーポン
settings-folder-icon-scales = 法律関係
settings-folder-icon-stamp = 公的書類
settings-folder-icon-certificate = 証明書
settings-folder-icon-ballot = 公共サービスと投票
settings-folder-icon-passport = パスポートとビザ
settings-folder-icon-paw = ペット
settings-folder-icon-cat = 猫
settings-folder-icon-dog = 犬
settings-folder-icon-flower = 園芸
settings-folder-icon-tree = 自然
settings-folder-icon-tent = キャンプ
settings-folder-icon-planet = 宇宙
settings-folder-icon-dice = ボードゲーム
settings-folder-icon-puzzle = パズル
settings-folder-icon-car = 運転
settings-folder-icon-boat = セーリング
settings-folder-icon-terminal = ターミナル
settings-folder-icon-database = データベース
settings-folder-icon-code = プログラミング
settings-folder-icon-chip = 電子機器
settings-folder-icon-network = ネットワーク
settings-folder-icon-usb = ストレージとUSB
settings-folder-icon-bug = 不具合とテスト
settings-folder-icon-phone = 電話
settings-folder-icon-smartphone = モバイルサービス
settings-folder-icon-antenna = 電気通信
settings-folder-icon-satellite = 衛星サービス
settings-folder-icon-router = インターネットとブロードバンド
settings-folder-icon-headset = カスタマーサポート
settings-folder-icon-kanban = プロジェクトと計画
settings-folder-icon-target = 目標
settings-folder-icon-milestone = マイルストーン
settings-folder-icon-shapes = 図形
settings-folder-icon-personAdd = 新しい連絡先
settings-folder-icon-teamAdd = 新しいチーム
settings-folder-icon-idCard = 本人確認
settings-folder-icon-policy = ポリシー
settings-folder-icon-audit = 監査
settings-folder-icon-compliance = コンプライアンス
settings-folder-icon-privacy = プライバシー
settings-folder-icon-roles = 役割
settings-folder-icon-admins = 管理者
settings-folder-icon-palette = 美術と絵画
settings-folder-icon-person = 人物
settings-folder-icon-heartHome = 家庭と家族
settings-folder-icon-keyboard = キーボード
settings-folder-icon-serverMetadata = サーバー
settings-folder-icon-diagnostics = 診断
settings-folder-icon-bolt = エネルギー
settings-folder-icon-smile = 娯楽
settings-folder-icon-apple = アップル
settings-folder-icon-linux = Linux について
settings-folder-icon-windows = ウィンドウ
settings-folder-icon-android = Android で
settings-folder-icon-docker = ドッカー
settings-folder-icon-github = GitHub
settings-folder-icon-group-projects = プロジェクトと目標
settings-folder-icon-group-partners = パートナーと連絡先
settings-folder-icon-group-administration = 行政と公的機関
settings-folder-icon-group-shopping = 買い物と配送
settings-folder-icon-group-health = 健康と医療
settings-folder-icon-group-education = 教育と研究
settings-folder-icon-group-hobbies = 趣味とスポーツ
settings-folder-icon-group-family = 家族とペット
settings-folder-icon-group-platforms = プラットフォーム
settings-folder-icon-group-telecom = 通信とサポート

settings-signature-position = 署名の位置
settings-signature-position-help = 既定では自分の本文の後、引用メッセージの前に署名を配置します。新規メッセージでは末尾に配置します。
settings-signature-position-own = 自分の本文の後、引用の前
settings-signature-position-end = メッセージ全体の末尾

# Sign-in mail summary
settings-alert-loginSummary-title = 前回の確認以降のメール
settings-alert-notifications-login-summary-enabled = ログイン時のメール概要
settings-alert-help-notifications-login-summary-enabled = 前回の確認成功以降の新着を表示します。初回は通知せず基準のみ保存します。
settings-alert-notifications-login-summary-inbox = 受信トレイを含める
settings-alert-help-notifications-login-summary-inbox = 前回の確認以降に受信トレイに届いたメッセージを数えます。
settings-alert-notifications-login-summary-spam = 迷惑メールを含める
settings-alert-help-notifications-login-summary-spam = リアルタイム通知とは別に迷惑メールの件数を表示します。
settings-alert-notifications-login-summary-unread-only = 未読メッセージのみ数える
settings-alert-help-notifications-login-summary-unread-only = 既読メッセージを除外します。
settings-alert-notifications-login-summary-linked-accounts = リンク済みメールボックスを含める
settings-alert-help-notifications-login-summary-linked-accounts = 各メールボックスの設定とポリシーでリンク済みアカウントも確認します。
settings-alert-notifications-login-summary-quiet-hours = 通知休止時間を尊重
settings-alert-help-notifications-login-summary-quiet-hours = 通知休止時間中は概要を表示しません。確認時刻は保存します。
settings-alert-notifications-login-summary-show-empty = 新着がなくても表示
settings-alert-help-notifications-login-summary-show-empty = 新着がない場合も概要を表示します。
settings-alert-notifications-login-summary-duration-seconds = 表示時間 (秒)
settings-alert-help-notifications-login-summary-duration-seconds = 表示秒数。ポインターを重ねるかフォーカスすると閉じるまでの時間を一時停止します。
settings-alert-notifications-login-summary-minimum-away-minutes = 最短不在時間 (分)
settings-alert-help-notifications-login-summary-minimum-away-minutes = 短い再読み込みでは表示しません。0で毎回表示可能になります。
settings-alert-notifications-login-summary-lookback-days = 最大集計期間 (日)
settings-alert-help-notifications-login-summary-lookback-days = 長期間不在だった場合に集計する最大日数です。

settings-folders-user-section-collapsible = ユーザーフォルダーを折りたたむ
settings-folders-user-section-collapsible-help = 無効にすると、セクションは展開されたままとなり、ボタンは非表示になります。
settings-storage-pressure-request = ストレージがほぼ満杯です。自動削除からの保護をリクエストし、キャッシュを確認してください。容量の追加は保証されません。
settings-storage-pressure-cleanup = ストレージがほぼ満杯です。キャッシュを確認して削除してください。キャッシュ操作では未送信の変更を保持します。
settings-storage-review = ストレージを確認

settings-sig-image-filenames = 内蔵画像フィルネーム

settings-sig-image-filename = フィルネーム イメージ { $number }

smart-archive-title = スマートアーカイブ

smart-archive-help = 関連するメールがすでに保存されているファイルメッセージ. デフォルトで無効. 通常のアーカイブはコンテキストメニューで利用可能です. スマートな動きはサポート Undo; 予定規則が作成されていません。

smart-archive-enabled = スマートアーカイブの設定

smart-archive-enabled-help = コンテキストメニューとスピードアクションでスマートアーカイブを表示します.そのサブメニューには、適合する戦略のみが含まれています. デフォルトでオフ。

smart-archive-replaceArchive = 主なアーカイブの変更

smart-archive-replaceArchive-help = ファイルの短縮、ツールバー、および大規模なアクションのためにスマートアーカイブを使用します. デフォルトでオフ. コンテキストメニューは常識アーカイブを提供しています. スマートアーカイブが有効になるまで、このアクティベーションは有効ではありません。

smart-archive-strategy = 優先戦略 合成戦略

smart-archive-strategy-help = スマートアーカイブの迅速な行動が関連するメッセージを見つける方法を選択します コンテキストメニューはそれぞれの戦略を個別に提供します。

smart-archive-option-strategy-sender = この送信者からの最新のメールのフォルダー

smart-archive-option-strategy-domain = この送信ドメインから最新のメールのフォルダー

smart-archive-option-strategy-conversation = この会話における最新のメールのフォルダー

smart-archive-option-strategy-sender-frequency = この送信に最も頻繁に使用されるフォルダー

smart-archive-multipleFolders = 複数のフォルダーが合うとき

smart-archive-multipleFolders-help = どのフォルダーを使用するかを尋ねるか、または自動的に最新または最も頻繁に使用されるフォルダーを選択します。

smart-archive-option-multipleFolders-ask = 選べるようにお願いします。

smart-archive-option-multipleFolders-latest = 最新のフォルダーを活用

smart-archive-option-multipleFolders-most-used = 最も頻繁に使用されるフォルダーを使用する

smart-archive-confirmation = 確認ポップ

smart-archive-confirmation-help = 目的地の予測をチェックします. 必要なフォルダーの選択は、確認がオフになった場合でも常に尋ねます. キャンセルは何も動かない。

smart-archive-option-confirmation-always = 常に目的地を予測

smart-archive-option-confirmation-when-needed = フラッシュバックと複数の目的地グループの予測

smart-archive-option-confirmation-never = 追加確認なし

smart-archive-fallback = 関連するメッセージが発見されていない場合

smart-archive-fallback-help = 通常のアーカイブフォルダーを使用して、別の有効なフォルダーを選択するか、メッセージを無視します。 メッセージは、どこにいても残ります。

smart-archive-option-fallback-archive = ファイルフォルダーを使用する

smart-archive-option-fallback-choose = フォルダーを選択するようにお願いします。

smart-archive-option-fallback-cancel = メッセージを削除

smart-archive-historyLimit = フォルダーごとに最大の歴史メッセージ

smart-archive-historyLimit-help = チェックアップ 10–100,000 各有効なフォルダーに最新の歴史記録を、独立して記録します。 デフォルト: 1,000 フォルダーで メタデータのみが捕獲され、不完全なスキャンは明確に特定されます。

smart-archive-includeSubdomains = サブドメインを送信する

smart-archive-includeSubdomains-help = ドメインの合致のために、example.com はまた、配信者と合致することができます。 team.example.comデフォルトでオフ: 関連していないドメインは決して合わない。

smart-archive-excludedFolders = 提案から除外されたフォルダー

smart-archive-excludedFolders-help = ID:フォルダーIDまたはRole:name、1 つ一行としての排除を追加します. ファイルを含むすべてのデフォルトフォルダーは、メッセージの現在のフォルダー、検索フォルダー、未書きのフォルダーとともに、常にフィードバックとフォルダーの提案から排除されます. 通常のアーカイブは、別々に設定されたフィードバックとしてのみ利用できます. ファイル:archiveはまた、フィードバックを排除します。

settings-folder-colour = フォルダー色

settings-folders-colour = デフォルトフォルダー色

settings-folders-colour-help = 色フォルダーアイコンと名前を編集し、それに自分の色を与えるフォルダーを編集します。

settings-alert-notifications-incoming-toast = 新メールトースト

settings-alert-help-notifications-incoming-toast = 適合メールが到着したときにアプリ内の警告を表示します。

settings-alert-notifications-incoming-native = 原産地新メール通知

settings-alert-help-notifications-incoming-native = ブラウザまたはオペレーティングシステム通知を使用するブラウザの許可が必要です。

settings-alert-notifications-incoming-tab = ブラウザーのタブを点滅させる

settings-alert-help-notifications-incoming-tab = タブにフォーカスが移るか、通知の表示時間が過ぎるまで、タブのタイトルを交互に表示します。動きを減らす設定では固定の表示になります。

settings-alert-notifications-incoming-highlight = 到着メッセージを強調

settings-alert-help-notifications-incoming-highlight = 短く、選択を変更せずに新しく受け取った行を強調します。

settings-alert-notifications-incoming-foreground = 集中する際の先住民の通知

settings-alert-help-notifications-incoming-foreground = また、このウィンドウが使用されている間に先住民の警告を表示します。

settings-alert-notifications-incoming-include-junk = スパムフォルダーの警告を許可する

settings-alert-help-notifications-incoming-include-junk = スパムが有効でない限り、スパムが変換されます フォルダー範囲および変換ルールはまだ適用されます。

settings-alert-notifications-incoming-duration-seconds = 新メール注意期間

settings-alert-help-notifications-incoming-duration-seconds = 注意をタブに置く前に数秒、順番のハイキングが止まります(2−120)。

settings-alert-notifications-incoming-scope = 新しいメールフォルダーの範囲

settings-alert-help-notifications-incoming-scope = インボックスを選択するだけで、すべての受信フォルダー、または選択されたフォルダーを選択します デザイン、送信、トラッシュは決して新しいメールの通知を引き起こすことはありません。

settings-alert-notifications-events-queued = 予定または予定のメッセージ

settings-alert-help-notifications-events-queued = メッセージが成功してクエイドまたはスケジュールされた後に警告を選択します. 警告が隠されている場合、オートボックスからクエイドメールをキャンセルすることができます。

settings-alert-notifications-events-sent = メールサーバーによるメッセージを受け入れる

settings-alert-help-notifications-events-sent = 成功した配達後、警告を選択します.これは受信者の配達を証明しません。

settings-alert-notifications-events-failed = 失敗または不確実な送信

settings-alert-help-notifications-events-failed = 失敗と不確実な結果を送信するための警告を選択し、Outbox はその状態を維持します。

settings-alert-notifications-events-security = 新しいセキュリティ通知

settings-alert-help-notifications-events-security = 新しいセキュリティセンターレコードのための警告を選択します. 警告が変動されたときにレコードが利用可能になります。

settings-alert-notifications-events-update = 新しいアプリケーション版

settings-alert-help-notifications-events-update = 新しいアプリケーションバージョンが利用可能になるときに警告を選択します。

settings-alert-notifications-toasts-enabled = 一時通知を表示

settings-alert-help-notifications-toasts-enabled = アプリ内に一時通知を表示します。進行状況の表示や操作の取り消しは引き続き利用できます。

settings-alert-notifications-toasts-success = 成功通知

settings-alert-help-notifications-toasts-success = 操作が成功したことを知らせます。

settings-alert-notifications-toasts-info = 情報通知

settings-alert-help-notifications-toasts-info = 情報通知を表示します。

settings-alert-notifications-toasts-warning = 警告通知

settings-alert-help-notifications-toasts-warning = 一時的な警告を表示します。

settings-alert-notifications-toasts-error = エラー通知

settings-alert-help-notifications-toasts-error = 一時的なエラー通知を表示します。エラーは該当する画面にも残ります。

settings-alert-notifications-toasts-duration-seconds = 表示時間

settings-alert-help-notifications-toasts-duration-seconds = 通常の通知を表示する秒数の既定値です。制限時間のある操作にはそれぞれの期限が適用されます。

settings-alert-notifications-toasts-limit = 同時表示の上限

settings-alert-help-notifications-toasts-limit = 通常の通知を同時に表示できる最大数です（1～8件）。

settings-alert-notifications-toasts-swipe = スイッチ 辞任

settings-alert-help-notifications-toasts-swipe = 指やペンで左右にスワイプして通知を閉じます。

settings-alert-offline-request-persistence = 持続可能なブラウザストレージを提供

settings-alert-help-offline-request-persistence = 暗号化されたオフラインメールが有効になると、自動排除からキャッシュを保護するためのブラウザの持続可能性の要請を提供します。

settings-alert-notifications-incoming-folders = 選ばれた警告ファイル

settings-alert-help-notifications-incoming-folders = フォルダーIDは、選択されたフォルダー範囲が使用されるときに含まれています。

settings-alert-notifications-incoming-muted-folders = ムーティンフォルダー

settings-alert-help-notifications-incoming-muted-folders = これらのフォルダーに含まれるメッセージについては、通知ルールが一致する場合を含む、決して警告しないでください。

settings-alert-channels-title = 新しいメールチャンネル

settings-alert-events-title = 他の通知イベント

settings-alert-toasts-title = トウストの外観と行動

settings-alert-folder-help = ムーテルフォルダーが優先されます. ムーテルルールに合致するすべての新しいメールチャンネルを抑制します. 送信、ドラフト、トラッシュは常に排除されます。

settings-alert-scope-received = すべての受信ファイル

settings-alert-scope-inbox = 入力ボックスのみ

settings-alert-scope-selected = 選ばれたフォルダー

settings-alert-mode-none = 警告なし

settings-alert-mode-toast = イン・アプリ・トースト

settings-alert-mode-native = 原産地通知

settings-alert-mode-both = トーストと先住民の通知

settings-alert-folders-title = フォルダー通知

settings-storage-offer = このデバイスのオフラインメールキャッシュを自動ブラウザの排除から保護する?

settings-storage-request = 永続ストレージを要求

settings-storage-granted = このサイトに与えられた持続可能な保管

settings-storage-refused = ブラウザは持続性を認めていません. 隠されたメールは削除される可能性があります; 設定でリリースすることができます。

settings-storage-quota = ブラウザの保存: { $used } 使用する { $quota } このサイトで利用可能。

settings-storage-quota-help = ブラウザは割合を制御し、対話を示さずに持続性を提供することができます. 持続性は追加のディスクスペースを予約しません. キャッシュ予算はこのデバイスに適用されます. リンクされたメールボックスはサイトのストレージを共有します。

settings-storage-budget-warning = 設定されたキャッシュ予算は、ブラウザの推定割合を超えています。 ブラウザは追加のカッシュデータを拒否することができます。

settings-alert-new-update = 新しいアプリケーション版が利用可能。

settings-alert-new-security = 新しいセキュリティ通知は、あなたの注意を必要とします。

settings-alert-tab-mail = 新しいメール

settings-alert-tab-events = イベント&トースト

settings-alert-tab-browser = ブラウザ&ストレージ

settings-alert-tab-quiet = 静かな時間とルール

settings-alert-manage-rules = 管理通知規則

settings-alert-back = 通知に戻る

settings-alert-rule-intro = 送信者、主題またはフォルダー名でテキストをマッチします。 ムーティルルールに合致することは優先事項です。 ルールは、有効化後にのみ保存されます。

settings-alert-rule-empty = 通知規則はまだありません. メールを変換するためのルールを追加するか、選択したフォルダー内でそれを明示的に許可します。

settings-alert-rule-editor = 通知ルール

settings-alert-rule-name = ルール名(オプション)

settings-alert-rule-invalid = テキストを入力する(Up to 256 名称(名称)と名称(名前)の 128 キャラクター

settings-alert-rule-deleted = 通知ルールが削除されました。

settings-alert-background-scope = フォルダースコープまたはミュートフォルダーの警告は、 Mailwoman が開いている間に評価されます. コンテンツフリーの背景システムの警告は、これらのスコープのために抑制されますので、それらはあなたの好みを超えることはできません。

settings-alert-notifications-incoming-only-matching-rules = 規則に合致するだけを通知する

settings-alert-help-notifications-incoming-only-matching-rules = Notify ルールに合致するメールのみを通知します. ムートルール、静かな時間、ムートフォルダーを満たすことは、まだ優先順位です。

smart-archive-option-strategy-ai-context = メッセージコンテキストを持つAI(アシスタントの許可が必要です;常に検討)

smart-archive-historyDays = 歴史の時代は日々

smart-archive-historyDays-help = 各有効なフォルダーでこの数日間の歴史を検索するだけです. ゼロはすべての日付を検索します. 最大: 36,500 日間。

smart-archive-history-per-folder = フォルダーごとに最大の歴史メッセージ

smart-archive-history-per-folder-help = チェックアップ 10–100,000 最近の歴史は、各有効なフォルダーに独立して記録されます。 デフォルト: 1,000 フォルダーで メタデータのみが収集されます;キャプテッドまたは不利用フォルダースキャンはレビューが必要です。

cache-persistLists = このブラウザでメッセージリストを保持する

cache-persistLists-help = デフォルトで有効です. 訪問の間で暗号化されたフォルダーと検索リストのメタデータを保存し、キャッシュサイズの範囲内です. メッセージ ボディはそれらの別々のストレージ設定を使用します. これを無効にすることは、現在のアカウントの保存リストを削除します。

cache-listRetentionSeconds = メッセージリストの保持(秒)

cache-listRetentionSeconds-help = 保存リストを 30 日間保管する デフォルトで 1 時間から 3 年間を選択します リストが開いたときに更新されます 終了したスナップショットが削除されます。

cache-deltaUpdates = 変更を用いてリストを更新する

cache-deltaUpdates-help = 既定で有効です. 保存された問い合わせとメッセージの変更状態を再利用し、ヘッドヘッドを変更しました. サポートされていないまたは終了した変更状態は完全な更新を引き起こします。

smart-archive-rules = 保存アーカイブ規則

smart-archive-rules-help = ルールは順序でチェックされます. すべての基準は、手紙のケースを無視して、一致しなければなりません. ルールは、指定されたメールボックスとストレージソースにのみ適用されます. 体の基準は、完全な体を使用し、決してその予測を必要とし、検査を必要とする場合があります。

smart-archive-rules-invalid = メールボックス、ストレージソース、および少なくとも1つの有効な合致基準を入力します。 スキールールには目的地がありません。 ほとんどの場合 100 独特のルールが許可されています。

smart-archive-rule-enabled = 有効

smart-archive-rule-edit = ルールを編集

smart-archive-rule-up = ルールを上げる

smart-archive-rule-down = ルールを下げる

smart-archive-rule-remove = ルールを取り除く

smart-archive-rule-add = ルールを追加

smart-archive-rule-accountId = メールボックス ID

smart-archive-rule-storageAuthority = 保管源当局

smart-archive-rule-sender = 正確な送信アドレス

smart-archive-rule-senderDomain = 正確なドメイン送信

smart-archive-rule-subjectContains = 件名に含まれる文字列

smart-archive-rule-bodyContains = 全メッセージ ボディが含まれる

smart-archive-rule-folderId = 目的地フォルダーID(アーカイブのみ)

smart-archive-rule-action = 操作

smart-archive-rule-archive = フォルダーへのアーカイブ

smart-archive-rule-skip = スキーアーカイブ

smart-archive-rule-save-help = 新規則が最初に置かれます. 編集は現在の優先順位を維持します. 空き基準は無視されます. 適合は文字通りのテキストを使用し、通常の表現はありません. メールボックスとストレージソースは編集時に明確に残ります。

smart-archive-rule-save = ルールを守る第一

smart-archive-rule-cancel = 編集キャンセル

settings-mailing-lists-title = メッセージリストを覚えています。

settings-mailing-lists-help = 開いたメッセージで見つかったメーリングリストです。操作前に、送信者が指定した保存済みのコマンドを確認してください。現在の購読状況を示す一覧ではありません。

settings-mailing-lists-private = このブラウザの暗号化されたストレージにプライベートに保存され、利用可能なときに保存され、他のデバイスに同期されません。

settings-mailing-lists-session = このセッションを思い出しました. プライベートブラウザストレージは現在利用できません。

settings-mailing-lists-search = 記憶に残るリストを検索

settings-mailing-lists-empty = 記憶に残る試合リスト

settings-mailing-lists-manage = 管理

settings-mailing-lists-forget = 登録解除

settings-mailing-lists-requested = 無登録要求; 配達状態は未確認

settings-mailing-lists-still-receiving = メールは、無登録申請の後、受け取りました。

settings-mailing-lists-observed = メールでご覧ください; サブスクリプションの状態は未確認です。

settings-mailing-lists-kept = メッセンジャー

settings-mailing-lists-subscribe = Subscribe(送信者提供リンク)

cache-help-browser-storage = 訪問したフォルダーや検索をオープンする準備が整っています。 メッセージリストは暗号化され、このブラウザで保存されます。 30 入力とバイテの制限の範囲内で、デフォルトで日々。 オープンボディは、無期限のストレージが有効でない限りセッションメモリに留まる。 プレロードは、メッセージを読み取ることも、遠隔画像をアップロードすることもありません。

cache-retention-indefinite-help = デフォルトでオフ。 開いたメッセージボディを年齢制限なしに暗号化されたブラウザストレージで保管します。 保存されたリストは、それらの別々のストレージスイッチが有効である間に、その保管タイマーを無視します。 これを削除すると、保存された体を取り除きリストの保持制限を回復します。 明確なキャッシュメールは両方削除します。 関連付属はオフライン使用にはダウンロードされません。

smart-archive-rule-save-existing = ルールを保存

settings-compose-writing-background = 作成画面の背景
settings-compose-writing-background-help = 下書きの作成中に表示する背景を選びます。
settings-compose-writing-background-theme = アプリのテーマに合わせる
settings-compose-writing-background-light = ライト
settings-compose-writing-background-dark = ダーク

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
settings-compose-auto-pairs = 完全な句読点のペア

settings-compose-auto-pairs-help = 入力時に引用符、括弧、括弧、中括弧を自動的に閉じます。

settings-compose-continue-lists = Enter でリストを続行

settings-compose-continue-lists-help = Enter キーを押すと、次のリスト項目が開始されます。

settings-compose-focus-on-typing = 入力中はメッセージに集中してください

settings-compose-focus-on-typing-help = 作成中はコンポーザーのヘッダーとワークスペース コントロールを非表示にします。上にスクロールして元に戻します。

settings-compose-formatting-context-menu = 右クリックで書式設定を表示

settings-compose-formatting-context-menu-help = コンポーザーのコンテキスト メニューからテキスト編集および書式設定アクションを開きます。

settings-compose-letter-layout = デフォルトで文字レイアウトを使用する

settings-compose-letter-layout-help = 新しいリッチ テキスト メッセージを、小さな画面に合わせて表の中央に配置します。プレーンテキストは変更されません。

settings-compose-letter-width = 最大文字幅 (px)

settings-compose-letter-width-help = 320 ～ 960 ピクセルの幅を選択します。デフォルトは 600 です。

settings-compose-office-shortcuts = Office スタイルの書式設定ショートカットを使用する

settings-compose-office-shortcuts-help = リッチ テキストでは、Ctrl+B、Ctrl+I、Ctrl+U などのキーボード ショートカットを使用します。

settings-kbd-action-closeAllTabs = すべてのワークスペースタブを閉じます

settings-kbd-action-closeOtherTabs = 他のワークスペースタブを閉じる

settings-kbd-action-closeTab = 現在のワークスペースタブを閉じる

settings-reply-all-exclude-own = 自分のアドレスを全員に返信から除外する

settings-reply-all-exclude-own-help = 全員に返信するときは、このメールボックス アドレス、保存されている送信 ID、およびそれらのプラス エイリアスを省略します。
settings-mail-feature-showRibbonSidebarCompose = リボン表示のサイドバーに「作成」を表示
settings-mail-feature-showRibbonSidebarCompose-help = リボンは変更せず、サイドバーにボタンを追加します。
settings-mail-feature-showRibbonSidebarCreateFolder = リボン表示のサイドバーに「フォルダーを作成」を表示
settings-mail-feature-showRibbonSidebarCreateFolder-help = リボンは変更せず、サイドバーにボタンを追加します。
settings-mail-feature-showRibbonSidebarSettings = リボン表示のサイドバーに「設定」を表示
settings-mail-feature-showRibbonSidebarSettings-help = リボンは変更せず、サイドバーにボタンを追加します。
settings-mail-feature-showRibbonSidebarLogout = リボン表示のサイドバーに「ログアウト」を表示
settings-mail-feature-showRibbonSidebarLogout-help = リボンは変更せず、サイドバーにボタンを追加します。

settings-shortcuts-record = ショートカットを記録
settings-shortcuts-listening = キーの組み合わせを押してください。Esc でキャンセルします。
settings-shortcuts-preset = プリセットを使用
settings-shortcuts-disabled = ショートカットを無効にする
settings-shortcuts-unassigned = 未割り当て
settings-shortcuts-conflict-with = { $actions } でも使用されています。
settings-recipient-autocomplete = 宛先の自動補完
settings-recipient-autocomplete-help = 宛先、Cc、Bcc の入力中に候補を表示します。
settings-suggest-sent-recipients = 最近の宛先を含める
settings-suggest-sent-recipients-help = 送信済みメールのアドレスを使用します。オフにすると最近の候補が消去され、保存済みの連絡先は引き続き利用できます。
