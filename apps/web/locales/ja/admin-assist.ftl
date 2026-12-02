# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Source: ../en/admin-assist.ftl

# AI assistant administration. Loaded only by the admin console.
assist-admin-title = AI アシスタント
assist-admin-intro = AI アシスタントは、ユーザーがそのツールを使うと、ここで設定した AI エンドポイントにメールの内容を送信します。文章ツールでは下書き、チャットでは開いているメッセージの件名とプレビュー、セマンティック検索では検索テキストと一部の結果の件名と本文です。自動タグ付けが許可されている間は、ユーザーが開いた各メッセージの件名とプレビューが、ユーザーが求めなくても開くたびに送信されます。メールの送信、削除、受け入れはできません。エンドツーエンド暗号化された内容と添付ファイルは、下で許可しない限り送信されません。
assist-admin-load-unreadable = 保存されている AI アシスタントの設定を読み取れません: API キーをこのサーバーの鍵（MW_SERVER_KEY）で開けません。別の鍵で保存されたか、変更されています。AI アシスタントはオフです。API キーを含めてフォームに入力し、保存すると置き換えられます。
assist-admin-load-error = AI アシスタントの設定を読み込めませんでした。保存済みの設定が上書きされないよう、保存は無効になっています。
assist-admin-status-running = AI アシスタントは実行中です。リクエストは { $host } に送られます。
assist-admin-status-running-pending = AI アシスタントは、サーバーの起動時の設定で実行中です。保存した変更はサーバーの再起動時に有効になります。
assist-admin-status-off = AI アシスタントはオフです。AI アシスタントへのリクエストはすべて拒否されます。
assist-admin-status-pending = AI アシスタントは実行されていません。保存した設定はサーバーの再起動時に有効になります。
assist-admin-status-local-program-not-allowed = AI アシスタントは実行されていません。設定されたプログラム { $program } はサーバーの MW_ASSIST_LOCAL_PROGRAMS に含まれていないため、サーバーはこれを起動しませんでした。
assist-admin-status-no-endpoint = AI アシスタントはオンですが、使用可能なエンドポイントが設定されていないため実行されていません。
assist-admin-stop = AI アシスタントを今すぐ停止
assist-admin-stop-note = 停止はすべてのユーザーに対してすぐに有効になり、再起動後も維持されます。
assist-admin-resume = AI アシスタントをオンにする
assist-admin-resume-note = サーバーが AI アシスタントをオフにした状態で起動した場合、オンにする操作はサーバーの再起動時に有効になります。
assist-admin-kill-error = AI アシスタントのオン・オフを変更できませんでした。
assist-admin-endpoint = エンドポイント
assist-admin-endpoint-note = このエンドポイントに接続するのはサーバーで、ブラウザーが接続することはありません。変更はサーバーの再起動時に有効になります。
assist-admin-kind = エンドポイントの種類
assist-admin-kind-none = なし
assist-admin-kind-open-ai-compatible = OpenAI 互換
assist-admin-kind-anthropic = 天文学
assist-admin-kind-local-process = ローカルプログラム
assist-admin-local-program-enable = AI アシスタントにこのサーバー上のプログラムを実行させるには、サーバーを起動する環境で MW_ASSIST_LOCAL_PROGRAMS にプログラムの絶対パスを設定し（複数のパスはカンマで区切ります）、サーバーを再起動してください。
assist-admin-local-program-note = サーバーは AI アシスタントへのリクエストごとにこのプログラムを起動し、ユーザーが選択したメッセージのテキストを含むリクエストを標準入力で渡します。応答はプログラムの標準出力から読み取ります。選択できるのは、サーバーの MW_ASSIST_LOCAL_PROGRAMS に含まれるプログラムだけです。
assist-admin-local-program = プログラム
assist-admin-local-program-unlisted = { $program }（リストにない）
assist-admin-local-program-unlisted-note = このプログラムは MW_ASSIST_LOCAL_PROGRAMS に含まれていないため、サーバーは実行せず、保存時にも受け付けません。リストにあるプログラムか、別のエンドポイントの種類を選んでください。
assist-admin-local-program-required = 実行するプログラムを選んでください。
assist-admin-local-args = 引数（1 行に 1 つ）
assist-admin-local-args-note = 各行が 1 つの引数としてプログラムに渡されます。シェルは使用されません。
assist-admin-base-url = ベース URL
assist-admin-base-url-required = エンドポイントのベース URL を http:// または https:// から入力してください。
assist-admin-api-key = API キー
assist-admin-api-key-stored = キーが保存されています。サーバーはキーを再表示しません。
assist-admin-api-key-replace = API キーを置き換える
assist-admin-api-key-replace-placeholder = 保存済みのキーを維持するには空欄のままにします
assist-admin-api-key-remove = 保存済みのキーを削除
assist-admin-api-key-keep = 保存済みのキーを維持
assist-admin-api-key-remove-pending = 保存すると、保存済みのキーは削除されます。
assist-admin-chat-model = チャットモデル
assist-admin-embed-model = 埋め込みモデル
assist-admin-stt-model = 音声認識モデル
assist-admin-model = モデル
assist-admin-anthropic-version = API バージョン
assist-admin-max-tokens = 応答の最大トークン数
assist-admin-default-placeholder = サーバーの既定値
assist-admin-grants = 機能
assist-admin-grants-note = 使用できるのは、ここでチェックした機能だけです。
assist-admin-cap-summarize = 要約
assist-admin-cap-draft = 下書きと書き直し
assist-admin-cap-grammar = 文法
assist-admin-cap-dictation = 音声入力
assist-admin-cap-search-semantic = セマンティック検索
assist-admin-cap-auto-tag = 自動タグ付け
assist-admin-cap-recap = 振り返り
assist-admin-cap-assistant = AI アシスタントとのチャット
assist-admin-ceilings = データの制限
assist-admin-ceilings-note = これらの制限は、機能にかかわらずすべてのリクエストに適用されます。
assist-admin-accounts = メールの送信を許可するアカウント ID（1 行に 1 つ）
assist-admin-accounts-note = アカウントが 1 つも指定されていない場合、メールの内容はエンドポイントに送信されません。
assist-admin-folders = 送信を限定するフォルダー ID（1 行に 1 つ）
assist-admin-folders-note = フォルダーが 1 つも指定されていない場合、指定したアカウントのすべてのフォルダーが許可されます。
assist-admin-allow-e2ee = エンドツーエンド暗号化されたコンテンツの送信を許可する
assist-admin-allow-attachments = 添付ファイルの送信を許可する
assist-admin-save = 設定を保存
assist-admin-saved = 保存しました。
assist-admin-saved-pending = 保存しました。変更はサーバーの再起動時に有効になります。
assist-admin-save-error = 設定は保存されませんでした。
assist-admin-save-not-allowed = サーバーがこのプログラムを許可していないため、設定は保存されませんでした。使用できるのは MW_ASSIST_LOCAL_PROGRAMS に含まれるプログラムだけです。

assist-admin-unavailable = このサーバーは AI アシスタントの設定を提供していません。
assist-admin-off = オフ
assist-admin-kind-help = サーバーが AI アシスタントのリクエストを送信する先です。「なし」を選ぶと、アシスタントを停止せずにエンドポイントだけをオフにします。
assist-admin-kind-help-no-local = サーバーが AI アシスタントのリクエストを送信する先です。ローカルプログラムは、サーバーの起動時に MW_ASSIST_LOCAL_PROGRAMS で指定すると選べるようになります。
assist-admin-base-url-help = エンドポイントの API のアドレスです。OpenAI 互換のエンドポイントでは必須、Anthropic では任意です。
assist-admin-api-key-help = 書き込み専用：サーバーは暗号化して保存し、再表示しません。種類またはベース URL を変更すると、保存済みのキーは破棄されます。
assist-admin-chat-model-help = 要約、下書き、チャットに使うモデルです。空欄の場合はサーバーの既定値を使います。
assist-admin-embed-model-help = セマンティック検索に使うモデルです。空欄の場合はサーバーの既定値を使います。
assist-admin-stt-model-help = 音声入力に使うモデルです。空欄の場合はサーバーの既定値を使います。
assist-admin-model-help = Anthropic のモデルです。空欄の場合はサーバーの既定値を使います。
assist-admin-anthropic-version-help = 各リクエストに付ける anthropic-version ヘッダーです。空欄の場合はサーバーの既定値を使います。
assist-admin-max-tokens-help = 要求する返信の最大長です。空欄の場合はサーバーの既定値を使います。
assist-admin-local-args-label = 引数
assist-admin-accounts-label = メールの送信を許可するアカウント ID
assist-admin-accounts-none = アカウントなし：メールの内容は送信されません。
assist-admin-folders-label = 送信対象を限定するフォルダー ID
assist-admin-folders-none = フォルダーなし：一覧のアカウントのすべてのフォルダー。
assist-admin-allow-e2ee-help = オフにすると、エンドツーエンド暗号化された内容をすべてのリクエストから除外します。
assist-admin-allow-attachments-help = オフにすると、添付ファイルをすべてのリクエストから除外します。
assist-admin-rate-heading = レート制限
assist-admin-rate-group-help = 各アカウントが AI アシスタントのエンドポイントに送信できる 1 分あたりのリクエスト数です。セマンティック検索は最大 33 リクエストと数えられます。サーバーは起動時にこの値を読み込みます。MW_ASSIST_RATE_LIMIT_PER_MIN が設定されている場合はそちらが優先されます。
assist-admin-rate-unavailable = このサーバーはコンソールでのレート制限をまだ提供していません。サーバーの起動時に MW_ASSIST_RATE_LIMIT_PER_MIN で設定します。
assist-admin-rate-limit = 1分あたりのリクエスト数
assist-admin-rate-limit-help = 0 は制限なしを意味します。最大 10000 です。
assist-admin-rate-none = 0（制限なし）
assist-admin-stop-title = 全員の AI アシスタントを停止しますか？
assist-admin-stop-body = 再びオンにするまで、今後すべてのユーザーの AI アシスタントのリクエストが拒否されます。設定は保持されます。
assist-admin-stopped-done = AI アシスタントを停止しました。
assist-admin-resumed-done = AI アシスタントをオンにしました。
assist-profiles-title = プロバイダープロファイル
assist-profiles-intro = プロファイルは、AI プロバイダーのエンドポイント、モデル、API キー、リクエストオプションをまとめたものです。プロファイルは、デプロイ全体、ドメイン、または個々のユーザーに割り当てられます。割り当てがない場合は、上のエンドポイントが使われます。プロファイルのリクエストはすべて外向きアドレスのチェックを通ります。下で許可しない限り、プロファイルはプライベートアドレスやローカルアドレスに接続できません。
assist-profiles-loading = プロファイルを読み込み中…
assist-profiles-empty = プロファイルはまだありません。
assist-profiles-col-name = 名前
assist-profiles-col-provider = プロバイダー
assist-profiles-col-endpoint = エンドポイント
assist-profiles-col-model = モデル
assist-profiles-col-key = API キー
assist-profiles-col-egress = アドレスへのアクセス
assist-profiles-col-actions = 操作
assist-profiles-key-stored = 保存済み
assist-profiles-key-none = なし
assist-profiles-egress-granted = ローカルアドレスを許可済み
assist-profiles-egress-public = 公開アドレスのみ
assist-profiles-test = プロファイルをテスト
assist-profiles-test-running = テスト中…
assist-profiles-test-ok-in = { $duration } で応答がありました。
assist-profiles-test-failed-after = { $duration } 後に失敗しました：{ $reason } { $detail }
assist-profiles-edit = 編集
assist-profiles-delete = 削除
assist-profiles-delete-confirm = { $name } を削除しますか？割り当てられているユーザーは、別のプロファイルが割り当てられるまで AI アシスタントを使えなくなります。
assist-profiles-cancel = キャンセル
assist-profiles-add = プロファイルを追加
assist-profiles-new-title = 新しいプロファイル
assist-profiles-edit-title = { $name } を編集
assist-profiles-preset = プリセット
assist-profiles-verified-mock = このリクエスト形式のローカルモックに対してテストしたもので、プロバイダーの実サービスに対するものではありません。
assist-profiles-unverified = 未テストです。プロバイダーでエンドポイントとモデル名を確認してから、「プロファイルをテスト」を使ってください。
assist-profiles-name = 名前
assist-profiles-endpoint = エンドポイント URL
assist-profiles-needs-grant = このエンドポイントはこのマシンまたはローカルネットワーク上にあります。「ローカルエンドポイント」で許可するまで、{ $destination } へのリクエストは拒否されます。
assist-profiles-model = モデル
assist-profiles-api-key = API キー
assist-profiles-key-stored-help = キーは保存済みです。そのままにするには空欄にし、置き換えるには新しいキーを入力してください。保存済みのキーは表示されません。
assist-profiles-remove-key = 保存済みのキーを削除
assist-profiles-options = リクエストオプション
assist-profiles-options-help = 空欄にすると、プロバイダーの既定値を使います。時間制限は、接続から返信の最後の語までのリクエスト全体に適用されます。既定値は 60000 ms です。
assist-profiles-max-tokens = 返信の最大トークン数
assist-profiles-temperature = 温度（0〜2）
assist-profiles-timeout = 時間制限（ms）
assist-profiles-save = プロファイルを保存
assist-profiles-assign-title = どのプロファイルを誰が使うか
assist-profiles-assign-help = ユーザーの値はそのドメインの値より優先され、ドメインの値はデプロイの既定値より優先されます。ただし、より広い範囲の値がロックされている場合を除きます。存在しなくなったプロファイルが割り当てられているユーザーは AI アシスタントを使えず、そのリクエストが他の場所に送られることもありません。
assist-profiles-assign-unavailable = このサーバーはプロファイルの割り当てをまだ提供していません。
assist-profiles-default = デプロイの既定値
assist-profiles-default-none = なし（上のエンドポイントを使う）
assist-profiles-default-lock = ロック中：ドメインとユーザーは別のプロファイルを使えません
assist-profiles-default-save = 既定値を保存
assist-profiles-default-saved = デプロイの既定値を保存しました。
assist-profiles-assign-ids = 下の表で使うプロファイル ID：{ $ids }
assist-profiles-assign-label = AI プロバイダープロファイル
assist-profiles-by-domain = ドメイン別
assist-profiles-by-user = ユーザー別
assist-profiles-grants-title = ローカルエンドポイント
assist-profiles-grants-help = プロファイルがループバックまたはローカルネットワークのアドレス（Ollama、LM Studio、vLLM）に接続できるのは、そのホストとポートが正確にここに登録されている場合だけです。リンクローカルアドレスとクラウドのメタデータアドレスは許可できません。追加または削除する際は、本人であることの確認を求められます。
assist-profiles-grants-empty = 許可されたローカルエンドポイントはありません。
assist-profiles-grant-destination = ホストとポート
assist-profiles-grant-note = メモ
assist-profiles-grant-add = 許可
assist-profiles-grant-remove = { $destination } を削除
assist-profiles-error-egress-refused = このアドレスは許可されていません（自分のものであれば、「ローカルエンドポイント」で許可してください）
assist-profiles-error-timeout = 時間制限を超えました
assist-profiles-error-connect = 接続できませんでした
assist-profiles-error-unauthorized = プロバイダーが API キーを拒否しました
assist-profiles-error-not-found = エンドポイントまたはモデルが見つかりませんでした
assist-profiles-error-rate-limited = プロバイダーのレート制限に達しました
assist-profiles-error-rejected = プロバイダーがリクエストを拒否しました
assist-profiles-error-upstream = プロバイダーがエラーを報告しました
assist-profiles-error-bad-response = 応答が想定した形式ではありませんでした
assist-profiles-error-declined = プロバイダーが回答を辞退しました
assist-profiles-error-unsupported = このプロファイルではそれはできません

assist-profiles-tab-profiles = プロバイダープロファイル

assist-profiles-tab-assignments = ユーザーとドメインの任務

assist-profiles-tab-limits = ユーザーポリシーと制限

assist-profiles-tab-egress = ローカルエンドポイント

assist-user-profiles-title = ユーザーとプロフィールを結びつける

assist-user-profiles-help = ユーザーとプロバイダーの名前を指定するプロフィールを選択します。 デポジションとドメインロックはまだ適用されます。 任務を削除して、デポレーションまたはドメインの選択を継承します。

assist-user-limits-title = ユーザーごとに要求とトークン制限

assist-user-limits-help = ユーザーの個々の利用方針を設定します. これらの制限と共有プロフィールの制限の両方が適用されます. デポジションとドメインロックは権限を有するままです。

assist-user-directory-unavailable = ユーザーディレクトリは現在の許可を含め利用できません. 設定を管理する権限があれば、正確なアカウントIDを入力します。

assist-policy-user = ユーザーアカウント

assist-policy-profile = プロバイダープロフィール

assist-policy-locked = デポレーションまたはドメインロックは、このユーザーのポリシーをコントロールします. ユーザーを超越する前にそのポリシーを変更します。

assist-profile-missing = 未定のプロフィール({ $id })

assist-profile-selection-invalid = 利用可能なプロフィールまたは実装ターゲットを選択します。

assist-user-policy-saved = 政策を守るために { $user }.

assist-user-policy-removed = 過剰なスイッチを削除する { $user }.

assist-user-policy-save = ユーザーポリシー保存

assist-user-policy-remove = 過剰を削除

assist-user-policy-remove-title = 過剰なスイッチを削除する { $user }?

assist-user-policy-remove-help = ユーザーは、デポレーションまたはドメインポリシーを相続します. メールボックスデータは変更されません。

assist-user-policy-empty = 個々のユーザーの過剰なレポートは保存されません。

assist-user-limits-summary = 個別要求とトークン政策

assist-profile-include-usage = ストリーミングトークンの使用を要求する

assist-profile-include-usage-help = このプロバイダーが OpenAI stream_options.include_usage をサポートしている場合のみ有効です。 プロバイダーが報告した計算は、完全な回答の後、推定予約を置き換える。

assist-profile-discover-models = モデル発見

assist-profile-discover-models-help = モデルID を保存したプロフィールのエンドポイントと保存されたキーを使用して読み取る エンドポイントの変更を保存する まず、モデルを入力することも常に手動でできます。

assist-profile-capabilities = 能力を予測する: { $capabilities }

assist-profile-documentation = プロバイダーのドキュメント

assist-profile-transcription-model = 独裁モデル(オプション)

assist-profile-transcription-help = プロバイダーが OpenAI 互換性のあるオーディオ/トランスクリプションをサポートしている場合にのみ設定します. エントロピック メッセージ API は、ディクトリを提供しません。

assist-profile-api-version = Azure API バージョン(オプション)

assist-profile-anthropic-version = エントロピック API バージョン(オプション)

assist-profile-auth-mode = 認証と請求

assist-profile-auth-api = エンドポイント / エンドポイント

assist-profile-subscription-help = 管理者によって承認されていない公式クライアントを使用します. 各プロフィールは、単一のアカウントに接続され、それらのユーザーはAI設定で自分のサブスクリプションを接続します. APIの請求回収は使用されません。

assist-profile-subscription-program = 認定クライアント実行可能(絶対パス)

assist-profile-subscription-home = プライベート認証ベースディレクトリ(絶対パス)

assist-profile-subscription-owner = サブスクリプション オーナーアカウント ID

assist-profiles-tab-statistics = 統計
