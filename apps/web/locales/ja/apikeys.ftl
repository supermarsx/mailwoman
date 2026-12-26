# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: apikeys. Source: ../en/apikeys.ftl

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = API キー
apikeys-heading = API キー
apikeys-intro = スクリプトや連携用に、範囲を限定したキーを作成します。各キーはハッシュ化して保存され、一度だけ表示され、個別に失効できます。必要最小限の範囲を付与してください。

apikeys-label = ラベル
apikeys-label-aria = キーのラベル
apikeys-label-placeholder = 例：バックアップスクリプト

apikeys-create = キーを作成
apikeys-saved = 保存しました

apikeys-reveal-warning = このシークレットを今すぐコピーしてください — 表示されるのは一度だけで、後から取得することはできません。
apikeys-copy = コピー
apikeys-copy-aria = シークレットをクリップボードにコピー
apikeys-copied = クリップボードにコピーしました

apikeys-error-need-label = 後で識別できるよう、キーにラベルを付けてください
apikeys-error-create = キーを作成できませんでした
apikeys-error-revoke = キーを失効できませんでした

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = 既存のキー
apikeys-existing = 既存のキー
apikeys-none = キーはまだありません。
apikeys-created = 作成日 { $date }
apikeys-last-used = 最終使用 { $date }
apikeys-never-used = 未使用
apikeys-revoked-at = 失効日 { $date }
apikeys-revoke = 失効
apikeys-status-active = 有効
apikeys-status-revoked = 失効済み

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = 範囲
apikeys-capabilities = 権限
apikeys-cap-read = 読み取り
apikeys-cap-send = 送信
apikeys-cap-delete = 削除
apikeys-surface = 対象
apikeys-surface-mail-label = メール
apikeys-surface-pim-label = PIM（カレンダー / タスク / メモ / 連絡先）
apikeys-accounts = アカウント
apikeys-all-accounts = すべてのアカウント
apikeys-folders = フォルダー
apikeys-all-folders = すべてのフォルダー
apikeys-folder-ids = フォルダー ID（カンマ区切り）
apikeys-folder-subset-aria = 対象フォルダー
apikeys-constraints = 制約
apikeys-expiry = 有効期間（日数）
apikeys-expiry-recommended = キーが盗まれた場合に使われる期間を抑えるため、有効期間は短く設定してください。
apikeys-expiry-policy = 管理者は有効期限の設定を必須にしています。上限は { $days } 日です。
apikeys-expiry-never = 無期限（非推奨）
apikeys-expiry-invalid = 日数を正の整数で入力してください。
apikeys-expiry-too-long = 1 から { $days } までの整数で日数を入力してください。
apikeys-rate-limit = レート制限（リクエスト/分、空欄 = 無制限）
apikeys-rate-limit-aria = レート制限
apikeys-ip-allowlist = IP 許可リスト（CIDR/IP、カンマ区切り、空欄 = すべて）
apikeys-ip-allowlist-aria = IP 許可リスト
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = 読み取り
apikeys-verb-send = 送信
apikeys-verb-delete = 削除
apikeys-summary-mail = メール
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = 操作なし
apikeys-summary-nothing = なし
apikeys-summary-none = なし
apikeys-summary-verbs-on = { $surfaces } に対して { $verbs }
apikeys-summary-all-accounts = すべてのアカウント
apikeys-summary-accounts = アカウント：{ $ids }
apikeys-summary-all-folders = すべてのフォルダー
apikeys-summary-folders = フォルダー：{ $ids }
apikeys-summary-expires = 有効期限 { $date }
apikeys-summary-rate = { $n } リクエスト/分
apikeys-summary-ips = IP：{ $ips }
apikeys-summary-mcp-tools = MCP ツール：{ $tools }
apikeys-summary-unattended = 無人送信

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = MCP キー
apikeys-mcp-heading = MCP キー
apikeys-mcp-intro = AI エージェントに（Model Context Protocol 経由で）選択したツールだけを付与します。エージェントに返されるメール本文は、信頼できない入力として明示されます。ツールは 1 つずつ個別に付与されます。
apikeys-mcp-label-aria = MCP キーのラベル
apikeys-mcp-label-placeholder = 例：アシスタントエージェント
apikeys-mcp-create = MCP キーを作成
apikeys-mcp-reveal-warning = このシークレットを今すぐコピーしてください — 表示されるのは一度だけです。
apikeys-mcp-error-need-label = MCP キーにラベルを付けてください
apikeys-mcp-error-need-tool = ツールを 1 つ以上付与してください
apikeys-mcp-error-create = MCP キーを作成できませんでした

apikeys-tools = ツール
apikeys-tools-group = MCP ツール
apikeys-outbox-suffix = （送信トレイで確認）

apikeys-unattended-aria = 無人送信
apikeys-unattended-allow = 無人送信を許可（送信トレイを経由しない — 管理者の副署が必要）
apikeys-unattended-pending = 管理者がこのキーに副署するまで、無人送信は無効のままです。
apikeys-unattended-disclosure = 既定では、付与された送信は送信トレイに入り、アプリ内であなたが確認するまで待機します — 自動処理だけで送信することはできません。無人送信はこの人による確認の手順を「取り除き」、このキーで確認なしにメールを送信できるようにします。さらに、管理者によるキーへの副署が必要です。完全に信頼できる自動処理にのみ付与してください。無人送信キーが漏えいすると、確認なしにあなたとしてメールを送信される可能性があります。

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = メールを検索
apikeys-tool-mail-search-desc = メッセージを検索します。結果は信頼できない入力として明示されます。
apikeys-tool-mail-read-label = メールを読む
apikeys-tool-mail-read-desc = メッセージ本文を読みます。本文は信頼できない入力として明示されます。
apikeys-tool-folders-list-label = フォルダーを一覧表示
apikeys-tool-folders-list-desc = メールボックスのフォルダーを一覧表示します。
apikeys-tool-drafts-create-label = 下書きを作成
apikeys-tool-drafts-create-desc = 下書きメッセージを作成します（自動送信されることはありません）。
apikeys-tool-mail-send-label = メールを送信
apikeys-tool-mail-send-desc = アプリ内で確認するため、メッセージを送信トレイに入れます。
apikeys-tool-calendar-read-label = カレンダーを読む
apikeys-tool-calendar-read-desc = カレンダーの予定を読みます。
apikeys-tool-calendar-propose-label = 予定を提案
apikeys-tool-calendar-propose-desc = カレンダーの予定を提案します（確定はしません）。
apikeys-tool-tasks-read-label = タスクを読む
apikeys-tool-tasks-read-desc = タスクを読みます。
apikeys-tool-tasks-write-label = タスクを書き込む
apikeys-tool-tasks-write-desc = タスクを作成または更新します。
apikeys-tool-contacts-read-label = 連絡先を読む
apikeys-tool-contacts-read-desc = 連絡先を読みます。
apikeys-surface-scripts-label = Sieve スクリプトを管理

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
apikeys-access-heading = API と MCP キー

apikeys-access-intro = スクリプト、統合、MCP クライアントの資格情報を管理します。

apikeys-api-tools = API ツールの権限

apikeys-api-tools-help = GET /api/v1/tools で許可されたツールを検出し、POST /api/v1/tools/ に続けてツール名を付けて呼び出します。ツール許可にはすべてのフォルダーへのアクセスが必要です。

apikeys-clear-filters = フィルターをクリアする

apikeys-column-expires = 有効期限が切れます

apikeys-column-identity = キー

apikeys-column-last-used = 最後に使用した

apikeys-column-permissions = 権限

apikeys-column-status = ステータス

apikeys-date-unknown = 不明

apikeys-empty-help = スクリプトまたは統合用の API キー、またはツールを使用するクライアント用の MCP キーを作成します。

apikeys-filter-all = すべてのキー

apikeys-filter-all-statuses = すべてのステータス

apikeys-filter-api = API キー

apikeys-filter-mcp = MCP キー

apikeys-filter-status = キーのステータス

apikeys-filter-type = キーの種類

apikeys-list-error = キーをロードできませんでした。

apikeys-no-expiry = 有効期限なし

apikeys-no-matches = フィルターに一致するキーがありません。

apikeys-release-disclosure = 送信トレイのリリースには、無人送信と管理者の承認が必要です。審査待ちのメールを送信できます。

apikeys-results = { $total } キー中 { $shown } を表示中 · { $active } がアクティブです

apikeys-revoke-detail = このキーはすぐに機能しなくなります。これを使用するクライアントには交換キーが必要です。

apikeys-revoke-key = 取り消し: { $name }

apikeys-revoke-success = キーが取り消されました。

apikeys-revoke-title = { $name } を取り消しますか?

apikeys-search = 検索キー

apikeys-status-expired = 期限切れ

apikeys-status-inactive = 非アクティブ

apikeys-tool-attachments-download-desc = メールボックスの添付ファイル ポリシーに基づいて、最大 512 KiB の添付ファイルを読み取ります。

apikeys-tool-attachments-download-label = 添付ファイルをダウンロードする

apikeys-tool-attachments-forward-desc = ポリシーで承認された添付ファイルを 1 つ転送して、送信トレイで確認します。

apikeys-tool-attachments-forward-label = 添付ファイルを転送キューに入れる

apikeys-tool-attachments-list-desc = メッセージの添付ファイル名、MIME タイプ、サイズをリストします。

apikeys-tool-attachments-list-label = 添付ファイルの一覧表示

apikeys-tool-calendar-list-desc = アカウントのカレンダーを一覧表示します。

apikeys-tool-calendar-list-label = カレンダーの一覧表示

apikeys-tool-contacts-books-desc = アカウントのアドレス帳を一覧表示します。

apikeys-tool-contacts-books-label = アドレス帳を一覧表示する

apikeys-tool-contacts-delete-desc = ID ごとに 1 件の連絡先を削除します。

apikeys-tool-contacts-delete-label = 連絡先を削除する

apikeys-tool-contacts-export-desc = 名前付き連絡先を vCard または CSV としてエクスポートします。

apikeys-tool-contacts-export-label = 選択した連絡先をエクスポートする

apikeys-tool-contacts-write-desc = 1 つの連絡先を作成または更新します。更新する連絡先 ID を指定します。

apikeys-tool-contacts-write-label = 連絡先の保存

apikeys-tool-count = { $count ->
       *[other] { $count } ツール
    }

apikeys-tool-drafts-discard-desc = 未送信の下書きをゴミ箱に移動します。

apikeys-tool-drafts-discard-label = 下書きを破棄

apikeys-tool-drafts-list-desc = [下書き] フォルダー内のメッセージを一覧表示します。

apikeys-tool-drafts-list-label = ドラフトをリストする

apikeys-tool-drafts-queue-desc = レビューのためにドラフトを送信ボックスに送信します。

apikeys-tool-drafts-queue-label = 既存の下書きをキューに入れる

apikeys-tool-events-delete-desc = カレンダーのイベントまたは定期的なシリーズを削除します。

apikeys-tool-events-delete-label = イベントの削除

apikeys-tool-events-write-desc = 招待状を送信せずにカレンダーのイベントを保存します。

apikeys-tool-events-write-label = イベントの作成または編集

apikeys-tool-folders-create-desc = ユーザーフォルダーを作成します。ネストするには親 ID を指定します。

apikeys-tool-folders-create-label = フォルダーの作成

apikeys-tool-folders-delete-desc = ユーザー フォルダーを削除し、必要に応じてそのメッセージを削除します。

apikeys-tool-folders-delete-label = ユーザーフォルダを削除する

apikeys-tool-folders-rename-desc = 1 つのユーザー フォルダーの名前を変更します。

apikeys-tool-folders-rename-label = フォルダーの名前を変更する

apikeys-tool-group-attachments = 添付ファイル

apikeys-tool-group-calendar = カレンダー

apikeys-tool-group-contacts = 連絡先

apikeys-tool-group-drafts = 下書き

apikeys-tool-group-events = イベント

apikeys-tool-group-folders = ユーザーフォルダー

apikeys-tool-group-keys = キー

apikeys-tool-group-messages = メッセージ

apikeys-tool-group-notes = 注意事項

apikeys-tool-group-notifications = 通知

apikeys-tool-group-outbox = 送信ボックス

apikeys-tool-group-sent = 送信済み

apikeys-tool-group-settings = メールボックスの設定

apikeys-tool-group-spam = スパムメール

apikeys-tool-group-tasks = タスク

apikeys-tool-group-templates = テンプレート

apikeys-tool-group-trash = ゴミ箱

apikeys-tool-keys-list-desc = アカウントの API と MCP キー ラベル、パブリック プレフィックス、ステータス メタデータを一覧表示します。

apikeys-tool-keys-list-label = 主要なメタデータをリストする

apikeys-tool-keys-public-list-desc = アカウントの暗号化キーのフィンガープリントと ID メタデータをリストします。

apikeys-tool-keys-public-list-label = 公開鍵 ID をリストする

apikeys-tool-mail-archive-desc = 1 つのメッセージをアーカイブに移動します。

apikeys-tool-mail-archive-label = メッセージをアーカイブする

apikeys-tool-mail-delete-desc = ID に基づいてメッセージを削除し、すべてのフォルダーから削除します。

apikeys-tool-mail-delete-label = メールを完全に削除する

apikeys-tool-mail-flag-desc = 1 つのメッセージにフラグを設定します。

apikeys-tool-mail-flag-label = フラグを立てるかフラグを外すか

apikeys-tool-mail-forward-desc = 確認のために送信トレイでメッセージ テキストを転送します。純正付属品は省略させていただきます。

apikeys-tool-mail-forward-label = メッセージを転送キューに入れる

apikeys-tool-mail-mark-read-desc = 1 つのメッセージの既読状態を設定します。

apikeys-tool-mail-mark-read-label = 既読または未読のマークを付ける

apikeys-tool-mail-move-desc = フォルダー ID を使用して 1 つのメッセージをメールボックスに移動します。

apikeys-tool-mail-move-label = メッセージを移動する

apikeys-tool-mail-smart-archive-desc = 1 つのメッセージをレビュー済みのスマート アーカイブ先に移動します。

apikeys-tool-mail-smart-archive-label = スマートアーカイブを適用する

apikeys-tool-mail-smart-archive-preview-desc = 最近の申請履歴から目的地を提案します。

apikeys-tool-mail-smart-archive-preview-label = スマート アーカイブのプレビュー

apikeys-tool-mailbox-settings-list-desc = サポートされているメールボックスの設定、その値の種類、およびそれらが変更可能かどうかを確認します。

apikeys-tool-mailbox-settings-list-label = メールボックス設定の読み取り

apikeys-tool-mailbox-settings-write-desc = メッセージのプレビュー、引用スタイル、スマート アーカイブの動作など、サポートされている設定を更新します。

apikeys-tool-mailbox-settings-write-label = メールボックスの設定を変更する

apikeys-tool-notes-list-desc = アカウントのメモを読みます。

apikeys-tool-notes-list-label = メモをリストする

apikeys-tool-notes-write-desc = 1 つのメモを作成または更新します。更新するノート ID を指定します。

apikeys-tool-notes-write-label = メモを保存する

apikeys-tool-notifications-list-desc = アカウントの通知センターからの通知を読みます。

apikeys-tool-notifications-list-label = リスト通知

apikeys-tool-notifications-mark-read-desc = 1 つの通知の読み取り状態を設定します。

apikeys-tool-notifications-mark-read-label = 通知を既読としてマークする

apikeys-tool-outbox-cancel-desc = 保留中の送信トレイの送信をキャンセルします。

apikeys-tool-outbox-cancel-label = 保留中の送信をキャンセルする

apikeys-tool-outbox-list-desc = 保留中のメールを含む保留中の送信トレイの送信をリストします。

apikeys-tool-outbox-list-label = 保留中の提出をリストする

apikeys-tool-outbox-release-desc = レビューのために保留されているアイテムを解放し、配送を試みます。

apikeys-tool-outbox-release-label = 保留メールを解除する

apikeys-tool-sensitive = 敏感

apikeys-tool-sent-list-desc = 送信済みフォルダー内のメッセージを一覧表示します。

apikeys-tool-sent-list-label = 送信されたメッセージを一覧表示する

apikeys-tool-spam-list-desc = 迷惑メールフォルダー内のメッセージを一覧表示します。

apikeys-tool-spam-list-label = スパムをリストする

apikeys-tool-spam-mark-desc = 1 つのメッセージをスパムとしてマークし、迷惑メールに移動します。

apikeys-tool-spam-mark-label = スパムとしてマークする

apikeys-tool-spam-not-spam-desc = スパム マークをクリアし、1 つのメッセージをスパムではないとしてマークし、受信トレイに移動します。

apikeys-tool-spam-not-spam-label = スパムではないとしてマークする

apikeys-tool-templates-delete-desc = ID ごとに個人応答テンプレートを削除します。

apikeys-tool-templates-delete-label = 個人用テンプレートを削除する

apikeys-tool-templates-list-desc = このアカウントで利用可能な応答テンプレートを読んでください。

apikeys-tool-templates-list-label = リストテンプレート

apikeys-tool-templates-personal-list-desc = 個人的な応答テンプレートを読んでください。

apikeys-tool-templates-personal-list-label = 個人用テンプレートを読む

apikeys-tool-templates-replace-personal-desc = 完全な個人用テンプレート コレクションを保存します。コレクションが空になるとクリアされます。

apikeys-tool-templates-replace-personal-label = 個人用テンプレートを置き換える

apikeys-tool-templates-write-desc = 1 つの個人的な応答テンプレートのタイトルと本文を保存します。

apikeys-tool-templates-write-label = 個人用テンプレートの作成または編集

apikeys-tool-trash-empty-desc = 通話ごとに最大 100 件のレビュー済みゴミ箱メッセージを完全に削除します。

apikeys-tool-trash-empty-label = ゴミ箱を空にする

apikeys-tool-trash-list-desc = ゴミ箱フォルダー内のメッセージを一覧表示します。

apikeys-tool-trash-list-label = ゴミ箱に捨てられたメッセージをリストする

apikeys-tool-trash-move-desc = 1 つのメッセージをゴミ箱に移動します。

apikeys-tool-trash-move-label = ゴミ箱に移動

apikeys-tool-trash-restore-desc = ゴミ箱に入れられたメッセージを 1 つ受信箱に移動します。

apikeys-tool-trash-restore-label = ゴミ箱から復元

apikeys-tool-warning-archive = メッセージを現在のフォルダーから移動します。目的地を確認します。

apikeys-tool-warning-calendar = カレンダーの詳細を変更します。まずはイベントと参加者を確認してください。

apikeys-tool-warning-delete-folder = フォルダーを完全に削除し、フォルダー内のメッセージを削除できます。フォルダーとその内容を削除するかどうかを確認します。

apikeys-tool-warning-delete-mail = メッセージを完全に削除します。クライアントにメッセージの削除を許可する前に、正確なメッセージを確認してください。

apikeys-tool-warning-delete-record = アカウントレコードを削除します。まず正確な項目を確認してください。

apikeys-tool-warning-export = このクライアントと連絡先の詳細を共有します。どの連絡先をエクスポートするかを確認します。

apikeys-tool-warning-release = 保留された電子メールを、さらに確認することなく送信できます。管理者の承認が必要です。

apikeys-tool-warning-settings = メールボックスの動作を変更します。設定とその新しい値を確認します。

apikeys-tool-warning-share = プライベートな可能性のあるコンテンツをキューに入れます。受信者と受信する内容を確認します。

apikeys-tool-warning-template-edit = 個人用テンプレートを上書きできます。まずはテンプレートIDと内容を確認してください。

apikeys-tool-warning-templates = すべての個人用テンプレートを置き換えます。保存する前に、新しいコレクションを確認してください。

apikeys-tools-no-matches = 検索に一致するツールはありません。

apikeys-tools-search = ツールを探す

apikeys-type-api = API

apikeys-type-mcp = MCP

apikeys-unattended-approved = 無人送信が承認されました
