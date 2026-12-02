# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: privacy. Source: ../en/privacy.ftl


# -- Machine translation (2026-11): added to match en ---------------------
privacy-title = プライバシー
privacy-help = リモート画像により、メッセージを開いた時刻が知られる可能性があります。読み込むタイミングと、サーバーが代わりに取得するかどうかを選択してください。
privacy-remote-mode = リモートコンテンツ
privacy-mode-block = リモートコンテンツをブロック
privacy-mode-ask = サーバー経由で読み込む前に確認
privacy-mode-proxy = サーバー経由で読み込む
privacy-mode-direct = 送信者のサーバーから直接読み込む
privacy-trackers = トラッキング画像とビーコンをブロック
privacy-clean-links = リンクからトラッキングパラメーターを削除
privacy-direct-unavailable = 直接の読み込みには管理者の許可が必要です。画像ホストにネットワークアドレスが知られます。
privacy-direct-native = このネイティブアプリでは直接の読み込みは利用できません。画像はサーバー経由で読み込めます。
privacy-inherit = 継承された設定を使用
privacy-content-failed = 一部の画像を承認できませんでした。それらの画像はブロックされますが、メッセージは読めます。
privacy-frame-failed = 分離された画像ビューアーを読み込めませんでした。メッセージを再読み込みしてもう一度お試しください。
privacy-download-file = サーバー経由でダウンロード
privacy-file-failed = このファイルをサーバー経由でダウンロードできませんでした。
privacy-admin-title = プライバシーとリモートコンテンツ
privacy-admin-help = 設定ポリシーで既定値、ロック、制限を設定します。診断カウントはこのサーバープロセスのみが対象です。
privacy-cache-entries = キャッシュされた画像
privacy-cache-bytes = キャッシュサイズ(バイト)
privacy-replaced-trackers = 置き換えたトラッキングピクセル
privacy-edit-setting = ポリシーを編集
privacy-outbound-title = 送信接続
privacy-fail-closed = 設定されたルートが失敗した場合、リクエストはブロックされます。直接接続にフォールバックすることはありません。
privacy-linked-files = このメッセージ内でリンクされているファイル
privacy-allow-direct = 画像の直接読み込みを許可
privacy-max-bytes = 画像の最大サイズ(バイト)
privacy-cache-limit = キャッシュの最大サイズ(バイト)
privacy-rate = 1 分あたりのリクエスト数
privacy-on = オン
privacy-off = オフ
privacy-locked = 管理者のポリシーによりロックされています
privacy-process-stats = このサーバープロセスの起動以降
privacy-refresh = 更新
privacy-traffic-class = トラフィックの種類
privacy-allowed = 許可
privacy-refused = ポリシーにより拒否
privacy-failed = 失敗
privacy-policy-values = リモートコンテンツのポリシー
privacy-cache-summary = キャッシュとトラッキング保護
privacy-traffic-summary = 送信トラフィックの処理
privacy-metric = 指標
privacy-value = 値
privacy-total-duration = 合計時間
privacy-no-traffic = このプロセスの起動以降、送信トラフィックは記録されていません。
privacy-analytics-title = 任意の利用状況カウント
privacy-analytics-help = 既定ではオフです。管理者がコレクターを有効にした場合、メールやカレンダーなどの固定の画面名を共有できます。メッセージ、メールアドレス、検索内容、ルートの詳細、ブラウザー識別子は送信されません。これらはイベント数であり、ユニークな訪問者の統計ではありません。
privacy-analytics-consent = このアカウントについて、画面の利用状況カウントの送信を許可する
privacy-analytics-signal = ブラウザーのプライバシーシグナルにより、同意が保存されていても分析は行われません。
privacy-load-time-title = 読み込み時間
privacy-load-time-help = Mailwoman の体感速度を管理者が把握するのに役立てます。ミリ秒数と、データがキャッシュとネットワークのどちらから来たかのみが、匿名かつ集計して報告されます。フォルダー、メッセージ、送信者、件名は含まれません。
privacy-load-time-folder = フォルダーを開く時間を計測する
privacy-load-time-folder-help = 既定でオンです。フォルダーを選択してからメッセージ一覧が表示されるまでの時間を報告します。
privacy-load-time-message = メッセージを開く時間を計測する
privacy-load-time-message-help = 既定でオンです。メッセージを開いてからヘッダーと本文が表示されるまでの時間を報告します。
privacy-analytics-save-error = 同意を同期できませんでした。変更が保存されるまで、このブラウザーは新しい分析リクエストを停止します。
privacy-analytics-saving = 同意を保存中…
privacy-back-policies = プライバシーポリシーに戻る
privacy-image-toast = リモート画像の読み込み中に通知を表示する
privacy-image-downloads = リモート画像の手動ダウンロード
privacy-image-download-help = 画像が表示されない場合は、このサーバー経由で検査済みのコピーをダウンロードできます。サーバーは、それがこのメッセージのものであることを確認し、プライバシーとセキュリティのルールを引き続き適用します。クライアントで復号される画像は、ここでは利用できません。
privacy-image-download-ready = 画像の準備ができ、ダウンロードを開始しました。
privacy-image-download-failed = 画像をダウンロードできませんでした。利用できないか、プライバシーポリシーによりブロックされた可能性があります。
privacy-strip-mailer-headers = 送信メールのメーラーヘッダーを削除
privacy-strip-mailer-help = ネイティブの SMTP と EWS による送信では、最上位のクライアント指紋ヘッダーを削除します。メッセージ本文、添付されたメッセージ、レポートのペイロードはそのまま残ります。上流の JMAP プロキシ経由の送信や、リレーが後から追加するヘッダーは対象外です。削除されるヘッダーを対象とする署名済みメッセージは、送信前にこの設定を無効にする必要があります。
privacy-frame-compatible = 互換ビューアー: プライバシー保護のため、他のサイトから直接読み込まれる画像はブロックされたままです。埋め込み画像と、サーバー経由で読み込まれる画像には対応しています。
privacy-analytics-tag-custom = カスタム分析スクリプト
privacy-analytics-tag-title = ブラウザー分析: { $provider }
privacy-analytics-tag-help = 管理者は { $provider } も提供しています。これはブラウザー内のこのページで実行されます。上記のカウントとは異なり、そのスクリプトは、画面に表示されるメッセージやアドレスを含め、このアプリで開くページ、ブラウザー、IP アドレスを確認でき、独自の識別子を設定する場合があります。プロバイダーは、あらためて確認することなくスクリプトを更新できます。ここでオンにしない限りオフです。オフにすると、すべてのタブでスクリプトなしでページが再読み込みされます。
privacy-analytics-tag-consent = このアカウントについて、このアプリで { $provider } の実行を許可する
privacy-analytics-tag-changed = 前回同意した後で、分析プロバイダー、またはこのサーバーによる読み込み方法が変更されました。再度同意するまでオフのままです。
privacy-trusted-links-title = 信頼するリンクのドメイン
privacy-trusted-links-help = これらのドメインへのリンクは、リンクの確認から、移動先の確認手順なしで直接開きます。紛らわしいドメインを含むその他のリンクは、引き続き確認されます。プレーンな HTTP や IP アドレスを使うリンクは、常に確認されます。
privacy-trusted-links-domains = ドメイン
privacy-trusted-links-invalid = 2 つ以上のラベルを持ち、スキーム、パス、ポート、ワイルドカードを含まないドメイン名を、最大 100 件まで入力してください。受け付けられなかった項目: { $entries }
privacy-trusted-links-save = 信頼するドメインを保存
privacy-trusted-links-subdomains = サブドメインも信頼する(example.com に対して mail.example.com など)
privacy-trusted-links-subdomains-help = オフ: 完全一致のドメインのみ信頼します。オン: .example.com で終わる名前も信頼します。
privacy-linked-files-count = { $count ->
   *[other] このメッセージ内でリンクされているファイル: { $count } 件
}
privacy-linked-links = このメッセージ内のリンク
privacy-linked-files-show = ファイルを表示
privacy-linked-links-show = リンクをダウンロード
privacy-linked-files-help = ダウンロードはこのサーバーを経由するため、ファイルホストにあなたのアドレスは知られません。ファイルサイズは、ダウンロード後にのみ分かります。
privacy-linked-links-help = このメッセージ内のリンクは、このサーバー経由でファイルとしてダウンロードでき、ホストにあなたのアドレスは知られません。
privacy-linked-file-item = { $host } から { $name } をダウンロード
privacy-linked-other-item = { $link } をダウンロード
privacy-links-enable = リンクを有効にする
privacy-links-options = リンクのオプション
privacy-links-enable-once = 今回のみ有効にする
privacy-links-trust-sender = この送信者のリンクを常に許可
privacy-links-revoke-sender = この送信者のリンクの常時許可を解除
privacy-links-trust-failed = リンクの設定を保存できませんでした。
privacy-trusted-link-senders-title = 信頼するリンク送信者
privacy-trusted-link-senders-help = これらの送信者アドレスと完全に一致する場合に、メッセージ内のリンクを自動的に許可します。リンク先は引き続き検証されます。
privacy-trusted-link-senders-list = 送信者アドレス
privacy-trusted-link-senders-list-help = 1 行に 1 つの完全なメールアドレス。@ より前の部分は、大文字小文字も含めて完全一致で判定されます。信頼を取り消すには、アドレスを削除してください。
privacy-trusted-link-senders-save = 信頼する送信者を保存
privacy-trusted-link-senders-remove = { $sender } を削除
privacy-trusted-link-senders-invalid = 有効な個別のメールアドレスを入力してください: { $entries }
privacy-links-disable = リンクを無効にする
privacy-links-enable-help = このメッセージ内のリンクを新しいタブで開けるようにします。あとで再び無効にできます。
privacy-links-loading = リンクを準備中…
privacy-body-blocked = 安全のため、メッセージの HTML をブロックしました
privacy-body-blocked-detail = この本文には安全でない可能性のあるコンテンツが含まれているか、確認できませんでした。アクティブなコンテンツはブロックされたままです。元のメッセージは変更されません。
privacy-body-show-sanitized = サニタイズ済み HTML を表示
privacy-body-hide-sanitized = 安全なテキストを表示
privacy-body-sanitized-shown = サニタイズ済み HTML を表示中
privacy-unsafe-html = 安全でない可能性のあるメッセージの HTML
privacy-unsafe-html-ask = サニタイズ済み HTML を表示する前に確認
privacy-unsafe-html-strict = 常に安全なテキストを表示
privacy-unsafe-html-sanitized = 常にサニタイズ済み HTML を表示
privacy-unsafe-html-help = サニタイズ済み HTML では、アクティブなコンテンツが削除されます。これらのメッセージでは、リモートリソース、リンク、自動開封確認はブロックされたままです。元のメッセージは変更されません。
privacy-original-html-allow = メッセージごとに元の HTML を許可
privacy-original-html-help = メッセージごとに、元の HTML を表示する操作を提供します。スクリプトとフォームは無効のままで、画像とリンクは引き続きプライバシー設定に従います。既定はサニタイズ済み HTML です。
privacy-original-html = 元の HTML
privacy-original-html-show = 元の HTML を表示
privacy-original-html-hide = サニタイズ済み表示に戻る
privacy-original-html-active = 元の HTML を表示中 — スクリプトは無効、リソースは制御されています
privacy-original-html-offer = このメッセージに限り、元のレイアウトを維持します。
privacy-tracker-choice = メッセージごとのトラッカーの選択を許可
privacy-tracker-choice-help = ブロックされたトラッカーを 1 通のメッセージに限って読み込む操作を提供します。選択するまでトラッカーはブロックされたままで、管理者が保護を必須にすることもできます。
privacy-image-retry-attempts = 画像の自動再試行回数
privacy-image-retry-help = 現在の画像の読み込みが終わった後、一時的な画像エラーのみを再試行します。0 にすると自動再試行は無効になり、手動での再試行は引き続き可能です。管理者のロックが優先されます。
privacy-image-retry-delay = 画像の再試行までの待ち時間(秒)
privacy-concurrency-title = 適応型の画像処理容量
privacy-concurrency-mode-auto = 自動
privacy-concurrency-mode-conservative = 低リソース
privacy-concurrency-mode-balanced = バランス
privacy-concurrency-mode-throughput = 高スループット
privacy-concurrency-mode-manual = 手動
privacy-concurrency-apply = プロファイルを適用
privacy-concurrency-saved = 画像の同時処理プロファイルを保存しました。
privacy-concurrency-unavailable = 利用不可
privacy-concurrency-sizing = CPU コア: { $cpu } · メモリ上限: { $limit } · 利用可能なメモリ: { $available }
privacy-concurrency-running = 有効なプロファイル: { $mode } · 適応型のサイズ調整: { $state }
privacy-concurrency-cap-perMessage = メッセージごと
privacy-concurrency-cap-perAccount = アカウントごと
privacy-concurrency-cap-global = ネットワーク全体
privacy-concurrency-cap-pipeline = 処理パイプライン
privacy-concurrency-cap-decoders = デコーダー
privacy-concurrency-effective-ceiling = 実効 { $effective } / 上限 { $ceiling }
privacy-concurrency-message-bound = メッセージごとの値は、インスタンス全体の上限です。各メッセージは、この上限と承認された画像数のうち小さい方まで使用します。
privacy-concurrency-active = 稼働中: ネットワーク { $network } · パイプライン { $pipeline } · デコーダー { $decoders } · 待機 { $queued }
privacy-image-rate-readout = アカウントごとの取得許容量({ $mode }): バースト { $burst }(設定値 { $configuredBurst })、補充 毎分 { $perMin }(設定値 { $configuredPerMin })
privacy-image-cache-readout = 画像キャッシュ({ $mode }): 最大 { $bytes } と { $entries } 件、保持期間 { $ttl } 秒、ヒット率 { $hit }
privacy-image-hit-unknown = 参照回数がまだ不足しています
privacy-tab-overview = 概要
privacy-tab-remote = リモートコンテンツとトラッカー
privacy-tab-image-proxy = 画像プロキシ
privacy-tab-fetch-limits = 取得の制限
privacy-tab-traffic = トラフィック
privacy-tab-cookies = Cookie
privacy-tab-denied = このタブにアクセスする権限がありません。
privacy-tab-remote-help = リモートコンテンツ、トラッキング保護、リンクのクリーニングについて、既定値、ロック、ドメインごとの値を設定します。各設定は個別に保存されます。
privacy-settings-denied = 設定の読み取りには settings.read 権限が必要ですが、付与されていません。他のタブの統計情報は引き続き利用できます。
privacy-overview-status = ステータス
privacy-overview-figures = 主要な数値
privacy-status-ok = 画像プロキシが状況を報告しています。
privacy-status-unavailable = 画像プロキシの統計情報を読み取れませんでした。
privacy-history-title = 画像プロキシの推移
privacy-history-worker-title = ワーカーの履歴
privacy-history-cache-title = キャッシュと制限
privacy-history-traffic-title = 送信トラフィック
privacy-history-empty = この期間のサンプルはまだありません。
privacy-history-unavailable = このサーバーでは履歴を利用できません。
privacy-history-summary = { $series }: 最新 { $latest }、最大 { $max }。
privacy-history-range = 期間
privacy-history-range-15m = 15 分
privacy-history-range-1h = 1 時間
privacy-history-range-6h = 6 時間
privacy-history-range-24h = 24 時間
privacy-history-updated = 更新: { $time }
privacy-history-not-updated = まだ更新されていません
privacy-history-memory-note = サーバーは { $interval } 秒ごとに 1 つのサンプルを、メモリ内のみで 24 時間保持します。再起動後、履歴は空から始まり、サーバープロセス間で共有されません。
privacy-chart-requests = 配信した画像
privacy-chart-requests-unit = 1 秒あたりのリクエスト数
privacy-chart-bytes = 配信したデータ
privacy-chart-bytes-unit = 1 秒あたりのバイト数
privacy-chart-hit = キャッシュヒット率
privacy-chart-hit-unit = 参照に対する割合(%)
privacy-chart-ram = メモリ
privacy-chart-disk = ディスク
privacy-chart-queue = 実行中と待機中の取得
privacy-chart-queue-unit = 件数
privacy-chart-active = 実行中
privacy-chart-queued = 待機中
privacy-chart-busy = ビジー応答
privacy-chart-busy-unit = 間隔あたりの応答数
privacy-chart-trackers = 置き換えたトラッキングピクセル
privacy-chart-trackers-unit = 間隔あたりの件数
privacy-chart-size = キャッシュサイズ
privacy-chart-size-unit = 保持しているバイト数
privacy-chart-entries = キャッシュエントリ
privacy-chart-entries-unit = 件数
privacy-chart-wait = レート制限の待ち時間
privacy-chart-wait-unit = 待機したリクエストあたりの平均ミリ秒
privacy-chart-rate = レート制限の予算
privacy-chart-rate-unit = バースト許容量とアクティブなアカウント
privacy-chart-burst = バースト許容量
privacy-chart-accounts = アクティブなアカウント
privacy-chart-allowed = 許可されたリクエスト
privacy-chart-refused = 拒否および失敗したリクエスト
privacy-chart-traffic-unit = 間隔あたりの件数
privacy-image-group-rate = リクエストレート
privacy-image-group-cache = キャッシュ
privacy-image-group-ram = メモリ層
privacy-image-group-disk = ディスク層
privacy-image-group-tiering = 階層化とメンテナンス

# -- Machine translation (2026-11): added to match en ---------------------
privacy-trusted-links-domains-help = 1 行に 1 つのドメイン(例: example.com)。完全一致で判定されます。example.com は examples.com や example.com.other.net を信頼しません。国際化ドメイン名には ASCII 形式(xn--)を使用してください。

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
privacy-error-reports-help = Mailウーマンの一部に障害が発生した場合、ブラウザは管理者に短い技術レポートを送信して修正できるようにします。エラーの種類、アプリ内のどこで発生したか、アプリのバージョン、ブラウザーの種類が保持されます。メッセージの内容、アドレス、添付ファイル名、または入力した内容は保持されません。

privacy-error-reports-send = このブラウザからエラー レポートを送信する

privacy-error-reports-send-help = デフォルトではオンです。これらのレポートをデバイス上に保持するにはオフにします。エラー パネルには、コピーできる参照が表示されています。

privacy-error-reports-title = エラーレポート

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
privacy-links-revoke-domain = この送信者ドメインからのリンクを常に許可しないようにする

privacy-links-trust-domain = この送信者ドメインからのリンクを常に許可します

privacy-trusted-link-sender-domains = 送信者ドメイン

privacy-trusted-link-sender-domains-help = これらの正確な送信者ドメインからのメッセージ内のレビュー済みリンクを許可します。 1 行に 1 つのドメイン。サブドメインは別です。これは宛先 Web サイトを信頼したり、画像をロードしたりしません。空のリストは各メッセージを要求します。

privacy-trusted-link-sender-domains-save = 信頼できる送信者ドメインを保存する

# Machine translation refresh (2026-11-09). Not reviewed by a native speaker.
privacy-feedback-image-host = イメージホスト設定が保存されました。

privacy-feedback-images-off = 画像の許可が削除されました。

privacy-feedback-images-on = 画像の許可が保存されました。許可された画像を読み込めるようになりました。

privacy-feedback-link-domain-off = { $address } のドメイン リンクの信頼が削除されました。

privacy-feedback-link-domain-on = ドメイン { $address } からのメッセージではリンクが許可されます。

privacy-feedback-link-sender-off = { $address } の送信者リンクの信頼が削除されました。

privacy-feedback-link-sender-on = { $address } からのメッセージではリンクが許可されます。

privacy-feedback-links-off = このメッセージに対するリンクは無効になっています。

privacy-feedback-links-on = このメッセージに対してリンクが有効になっています。

privacy-body-image-cache = このブラウザのキャッシュメッセージボディ画像

privacy-body-image-cache-help = デフォルトで メッセージを再開する際に、ダウンロードされたリモートおよびインライン画像を再利用します。 これを削除することは、新しくアップロードされた画像に適用されます; サーバーイメージキャッシュは変更されません。

privacy-body-image-cache-ttl = 体のイメージキャッシュ 寿命

privacy-body-image-cache-ttl-help = 1分から3年まで設定できます（既定値は10分）。1年は365日として計算します。有効期限の切れた画像は再検証されます。管理者が設定をロックしている場合はその設定が優先されます。空き容量が必要な場合、ブラウザーが期限前にキャッシュ画像を削除することがあります。

privacy-body-image-cache-unit = ボディイメージキャッシュユニット

privacy-body-image-cache-unit-minutes = ミニ

privacy-body-image-cache-unit-hours = 時間

privacy-body-image-cache-unit-days = 日数

privacy-body-image-cache-unit-years = 年

privacy-tab-content = メッセージコンテンツ

privacy-tab-consent = クッキーと同意

privacy-tab-diagnostics = 診断

privacy-tab-data = あなたのデータ

privacy-tab-requests = データリクエスト

privacy-tabs-label = プライバシー設定
