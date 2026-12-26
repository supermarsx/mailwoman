# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: admin-retention. Source: ../en/admin-retention.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-retention-docs = 各ストア、保存している内容、削除の仕組みは docs/admin/retention.md に記載されています。
admin-retention-stats = スイーパー
admin-retention-tile-last = 前回のスイープ
admin-retention-tile-next = 次回のスイープ
admin-retention-tile-removed = 前回のスイープで削除した行数
admin-retention-tile-state = 状態
admin-retention-state-on = オン
admin-retention-state-off = オフ
admin-retention-state-running = 実行中
admin-retention-none = 未スケジュール
admin-retention-run-heading = スイープを実行
admin-retention-dry-run = プレビュー（ドライラン）
admin-retention-dry-running = 集計中…
admin-retention-dry-result = 削除または縮小される行数：{ $total }
admin-retention-dry-none = 期限を過ぎたものはありません。
admin-retention-run-confirm = 今すぐ実行
admin-retention-run-started = スイープを開始しました。完了すると件数が更新されます。
admin-retention-run-refresh = 更新
admin-retention-held = { $count } 件のアカウントが法的保全の対象のため、スキップされます。
admin-retention-stores = ストア
admin-retention-col-store = ストア
admin-retention-col-data = 保存内容
admin-retention-col-limit = 保持期間
admin-retention-col-rows = 行数
admin-retention-col-size = サイズ
admin-retention-col-last = 前回のスイープ
admin-retention-col-purged = 累計削除数
admin-retention-col-owner = 削除の実行元
admin-retention-owner-sweeper = 保持スイープ
admin-retention-owner-existing = 独自のジョブ
admin-retention-limit-days = { $days } 日
admin-retention-limit-grace = 期限切れの { $days } 日後
admin-retention-limit-ip = { $days } 日後に縮小
admin-retention-limit-forever = 無期限に保持
admin-retention-limit-fixed = { $days } 日（固定）
admin-retention-limit-policy = ポリシーに従う
admin-retention-forever-warning = 上限を 0 にすると、このデータは手動で削除するまで保持されます。
admin-retention-edit = 編集
admin-retention-error = このストアの前回のスイープは失敗しました：{ $error }
admin-retention-limits = 上限
admin-retention-limits-note = 変更は設定ごとに保存されます。次回のスイープから使われます。
admin-retention-charts = グラフ
admin-retention-chart-rows = ストアごとの行数
admin-retention-chart-size = ストアごとのサイズ
admin-retention-chart-purged = 累計で削除した行数
admin-retention-chart-empty = まだ表示するものがありません。
admin-retention-logs = ログのローテーション
admin-retention-logs-intro = サーバーログは標準出力に出力され、コンテナープラットフォームが収集してローテーションします。上限はそちらで設定してください。以下の任意のファイルは、サーバーがローテーションします。伏せ字処理とレベルは両方に適用されます。
admin-retention-logs-status = ログディレクトリ { $directory }：現在のファイル { $current }、ローテーション済みファイル { $files } 件、{ $rotated }。
admin-retention-logs-off = ファイルへのログ出力はオフです。サーバーは標準出力のみに書き込みます。
admin-retention-logs-files = ログファイル
admin-retention-logs-redaction = 伏せ字処理
admin-retention-logs-levels = レベル
admin-retention-store-passwordChangeAudit = パスワードの変更
admin-retention-data-passwordChangeAudit = アカウント、方法、結果、時刻
admin-retention-store-ssoLoginAudit = シングルサインオンのログイン
admin-retention-data-ssoLoginAudit = プロバイダー、ハッシュ化したサブジェクト、結果、時刻
admin-retention-store-dlpAudit = データ漏えい防止の一致
admin-retention-data-dlpAudit = アカウント、ルール、操作、時刻
admin-retention-store-assistAudit = アシスタントのアクセス
admin-retention-data-assistAudit = 実行者、機能、スコープの概要、時刻
admin-retention-store-alertEvents = 発生したアラート
admin-retention-data-alertEvents = アラートの概要と配信先
admin-retention-store-jobRuns = バックグラウンドジョブの履歴
admin-retention-data-jobRuns = 実行のトリガー元、概要
admin-retention-store-outbox = 送信記録
admin-retention-data-outbox = アカウント、メッセージ id、ID、時刻、直近のエラー
admin-retention-store-sessions = ブラウザーセッション
admin-retention-data-sessions = アカウント、ユーザーエージェント、IP アドレス、デバイス、最終使用
admin-retention-store-nativeSessions = ネイティブクライアントのセッション
admin-retention-data-nativeSessions = アカウント、クライアントの種類、最終使用
admin-retention-store-rememberedDevices = 記憶されたデバイス
admin-retention-data-rememberedDevices = アカウント、デバイスのラベル、トークンのハッシュ、有効期限
admin-retention-store-signinChallenges = サインインのチャレンジ
admin-retention-data-signinChallenges = ハッシュ化したピアキー、nonce、有効期限
admin-retention-store-oidcTokens = サインインプロバイダーのトークン
admin-retention-data-oidcTokens = トークンのハッシュ、グラント、有効期限
admin-retention-store-oidcCodes = サインインプロバイダーのコード
admin-retention-data-oidcCodes = コードのハッシュ、リダイレクトアドレス、有効期限
admin-retention-store-oauthTokens = OAuth トークン
admin-retention-data-oauthTokens = トークンのハッシュ、クライアント、アカウント、スコープ
admin-retention-store-webhookNonces = Webhook の nonce
admin-retention-data-webhookNonces = Webhook id、nonce、時刻
admin-retention-store-sourceFailures = 送信元アドレスごとの失敗
admin-retention-data-sourceFailures = 送信元 IP アドレス、失敗時刻、ロックの有効期限
admin-retention-store-imageHandles = 画像リンクのハンドル
admin-retention-data-imageHandles = プロキシ経由の画像 1 件に対するクレーム
admin-retention-store-authHistoryIp = 認証履歴内の IP
admin-retention-data-authHistoryIp = 各認証イベントの IP アドレス
admin-retention-store-auditLogIp = 監査エントリー内の IP
admin-retention-data-auditLogIp = 各監査エントリーの IP アドレス
admin-retention-store-auditLog = 監査ログ
admin-retention-data-auditLog = 管理者とセキュリティの操作、実行者、IP アドレス
admin-retention-store-authHistory = 認証履歴
admin-retention-data-authHistory = 試行したユーザー名、結果、IP アドレス、ユーザーエージェント、国
admin-retention-store-requestMetrics = リクエストのメトリクス
admin-retention-data-requestMetrics = ルートクラスごとのレイテンシヒストグラム
admin-retention-store-clientTiming = ブラウザーの読み込み時間
admin-retention-data-clientTiming = 匿名の読み込み時間ヒストグラム
admin-retention-store-protectionEvents = リクエスト保護の判定
admin-retention-data-protectionEvents = ハッシュ化したクライアントごとの判定
admin-retention-store-protectionSubjects = リクエスト保護のカウンター
admin-retention-data-protectionSubjects = ハッシュ化したクライアント、アカウント、管理者ごとのカウンター
admin-retention-store-sessionWatch = セッション監視
admin-retention-data-sessionWatch = 盗用検出のためのセッションフィンガープリント
admin-retention-store-dsrRequests = データリクエスト
admin-retention-data-dsrRequests = リクエストとその履歴
admin-retention-store-openTracking = 開封追跡
admin-retention-data-openTracking = トラッキングトークンと開封イベント
admin-retention-store-diagnostics = 診断の実行
admin-retention-data-diagnostics = 診断結果
admin-retention-store-securityNotices = セキュリティのお知らせ
admin-retention-data-securityNotices = アカウントごとのアプリ内のお知らせ
admin-retention-store-usageCounters = 使用状況カウンター
admin-retention-data-usageCounters = アカウントごとのカウンター
admin-retention-store-accountGeo = サインインした国
admin-retention-data-accountGeo = アカウントがサインインした国
admin-retention-store-uploads = 未添付のアップロード
admin-retention-data-uploads = まだ添付されていないアップロード済みファイル
admin-retention-store-logFiles = サーバーのログファイル
admin-retention-data-logFiles = サーバーが書き込んだログ行
admin-retention-classes = 保持クラス
admin-retention-classes-intro = 各ストアはいずれかのクラスに属します。クラスは日数の上限を定め、クラス上限をオンにすると、ストア独自の上限はそれに収まるよう制限されます。「長期」は「中期」より、「中期」は「短期」より小さくできません。
admin-retention-class-short = 短期：運用データ
admin-retention-class-medium = 中期：セキュリティとサインインの履歴
admin-retention-class-long = 長期：監査記録とリクエストの記録
admin-retention-class-short-about = セッション、トークン、レート制限、ジョブ履歴、メトリクス。
admin-retention-class-medium-about = サインイン履歴、リクエスト保護の履歴、セキュリティのお知らせ、使用状況カウンター。
admin-retention-class-long-about = セキュリティ監査、管理者の操作、データリクエスト、同意記録、削除の痕跡。封印されたアーカイブに移せます。
admin-retention-class-days = 上限：{ $days } 日。
admin-retention-class-days-forever = 無期限に保持。
admin-retention-class-enforce-on = クラス上限はオンです。各ストア独自の上限はクラスの上限に収められ、0 は上限値として扱われます。
admin-retention-class-enforce-off = クラス上限はオフです。各ストアは設定された上限のままです。上限は比較のために表示されています。
admin-retention-exceeds-class = 独自の上限がクラスの上限を超えています
admin-retention-archivable = アーカイブ可能
admin-retention-warn-mediumBelowShort = 「中期」クラスが「短期」クラスより小さく設定されています。同じ値に引き上げられます。
admin-retention-warn-longBelowMedium = 「長期」クラスが「中期」クラスより小さく設定されています。同じ値に引き上げられます。
admin-retention-warn-longForever = 「長期」クラスは無期限に保持されます。アーカイブから行が削除されることはありません。
admin-retention-age-charts = 保存されている行の経過期間
admin-retention-age-chart = { $class }
admin-retention-age-under = { $days } 日未満
admin-retention-age-between = { $from } ～ { $to } 日
admin-retention-age-over = { $days } 日超
admin-retention-archive = 長期アーカイブ
admin-retention-archive-intro = アーカイブをオンにすると、ストアの上限を過ぎた「長期」クラスの行は、削除される代わりに、圧縮された封印ファイルに移されます。各ファイルは前のファイルと連鎖しているため、変更または欠落したファイルはチェックで見つかります。ファイルは「長期」クラスの上限を過ぎると削除されますが、アーカイブが法的保全の対象の場合は削除されません。
admin-retention-archive-stats = アーカイブ
admin-retention-archive-state = アーカイブ
admin-retention-archive-segments = ファイル
admin-retention-archive-rows = 行数
admin-retention-archive-size = サイズ
admin-retention-archive-verified = 前回のチェック
admin-retention-archive-failing = チェックに失敗したファイル
admin-retention-archive-dir-invalid = アーカイブディレクトリが無効です。親ディレクトリのセグメントは含められません。
admin-retention-archive-hold = アーカイブは法的保全の対象です。ファイルは削除されません。
admin-retention-archive-key = 新しいファイルは鍵世代 { $generation } で封印され、{ $directory } に書き込まれます。世代を上げると鍵がローテーションされます。以前のファイルは、それぞれの世代でチェックされます。
admin-retention-archive-verify = 今すぐアーカイブをチェック
admin-retention-verify-ok = { $count } 件のファイルすべてがチェックに合格しました。
admin-retention-verify-failed = { $count } 件のファイルのうち { $failed } 件がチェックに失敗しました。
admin-retention-archive-search = アーカイブ済みの行を検索
admin-retention-archive-store = ストア
admin-retention-archive-row-key = 行 id
admin-retention-archive-account = アカウント id
admin-retention-archive-find = 検索
admin-retention-archive-nohits = 一致するアーカイブ済みの行はありません。
admin-retention-archive-restore = ファイルを復元
admin-retention-restored = { $count } 行を戻しました。
admin-retention-archive-seq = 番号
admin-retention-archive-range = 日付範囲
admin-retention-archive-check = チェック
admin-retention-archive-ok = 合格
admin-retention-archive-purged = 削除済み
admin-retention-archive-export = ダウンロード
admin-retention-userrules = ユーザーが設定したルール
admin-retention-userrules-intro = ユーザーは、自分のフォルダーとメールに保持ルールを設定できます。これらの上限はすべてのルールに適用され、ユーザーのルールはメールエンジン経由で毎日のジョブとして実行されます。
admin-retention-userrules-state = ユーザールール
admin-retention-userrules-users = ルールのあるユーザー
admin-retention-userrules-rules = 有効なルール
admin-retention-userrules-changed = 過去 30 日間に変更されたメッセージ
admin-retention-userrules-lastjob = 前回のジョブ

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
admin-retention-intro = 各ストアが個人データと行動データを保存する期間、およびサーバー ログ ファイルがどのようにローテーションされるか。毎日のスイープでは、以下の制限よりも古い行が削除されます。これらは構成可能なコントロールです。彼ら自身では、いかなる法律にも準拠した展開を行うわけではありません。

admin-retention-loading = 保持を読み込み中…

admin-retention-never = 決してしない

admin-retention-title = 保持とログのローテーション

admin-retention-unavailable = このサーバーでは保持を利用できません。

admin-retention-store-complianceMail = メール通知
admin-retention-data-complianceMail = メール通知

admin-retention-store-operationalIncidents = 運用インシデント
admin-retention-data-operationalIncidents = 運用インシデント

# Scheduled retention jobs.
admin-retention-jobs = スケジュールされた保持ジョブ
admin-retention-jobs-intro = サーバーはこの3つのジョブを自動でスケジュールします。アップグレード時にすでにアカウントがあったサーバーでは、各ジョブは最初の7日間プレビューとして実行され、何も変更せずに変更される内容を記録します。オフにしたジョブは再起動後もオフのままです。
admin-retention-jobs-col-job = ジョブ
admin-retention-jobs-col-state = 状態
admin-retention-jobs-col-next = 次回実行
admin-retention-jobs-col-preview = 最新のプレビュー
admin-retention-jobs-starts = プレビューのみ。{ $date } から削除を開始します
admin-retention-jobs-no-preview = プレビューはまだありません
admin-retention-jobs-would = { $count } 件を変更予定（{ $date } のプレビュー）
admin-retention-job-user_retention = ユーザーの保持ルール
admin-retention-job-user_retention-what = 各ユーザー自身のメール・カレンダー・メモのルールと、組織全体のメールルールを実行します。
admin-retention-job-retention_archive = アーカイブの確認
admin-retention-job-retention_archive-what = アーカイブファイルを確認し、長期保持クラスより古いものを削除します。
admin-retention-job-gc_uploads = アップロードの整理
admin-retention-job-gc_uploads-what = 保存済みの下書き、連絡先の写真、送信のいずれからも参照されていない30日より古いアップロードファイルを削除します。

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
admin-retention-evidence-create = 証拠ケースを作成する

admin-retention-evidence-create-confirm = 選択したアーカイブ セグメントのケースを記録します。ケースとチェックサムは、世界中の証拠管理者に表示されます。

admin-retention-evidence-download-confirm = この事件から証拠をダウンロードしてください。ダウンロードは監査ログに記録されます。

admin-retention-evidence-empty = 証拠のない事件

admin-retention-evidence-failed = 一部のセグメントは検証できませんでした。

admin-retention-evidence-intro = アーカイブ セグメントを選択して、そのメタデータとチェックサムを証拠マニフェストに記録します。既存のアーカイブ保持と法的ホールドが引き続きファイルを管理します。

admin-retention-evidence-loading = 証拠ケースを読み込み中…

admin-retention-evidence-manifest = マニフェストをダウンロードする

admin-retention-evidence-match = すべてのセグメントがマニフェストと一致します。

admin-retention-evidence-more = さらにケースをロードする

admin-retention-evidence-reference = 事例紹介

admin-retention-evidence-select = 証拠として { $store } セグメント { $sequence } を選択してください

admin-retention-evidence-selected = 16 セグメント中 { $count } が選択されました

admin-retention-evidence-status-changed = チェックサムまたはメタデータが変更されました

admin-retention-evidence-status-match = 確認済み

admin-retention-evidence-status-unavailable = 利用できない、または読み取れない

admin-retention-evidence-title = 証拠事件

admin-retention-evidence-verify = 証拠を検証する
