# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: assist. Source: ../en/assist.ftl

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = AI アシスタント
assist-heading = AI アシスタント
assist-transcript-label = AI アシスタントとの会話
assist-proposed-action = 提案された操作
assist-outbox-note = これにより、メッセージが送信トレイに入ります。そこで確認するまで何も送信されません。
assist-review-outbox = 送信トレイで確認
assist-review = 確認
assist-empty = AI アシスタントに要約、下書き、検索を依頼できます。操作を提案することはありますが、確定するのは常にあなた自身です。
assist-error = AI アシスタントは現在応答できません。
assist-input-label = AI アシスタントにメッセージを送る
assist-input-placeholder = AI アシスタントに質問…
assist-thinking = 考えています…
assist-ask = 質問

# -- Composer tools ---------------------------------------------------------
assist-composer-label = 作成支援
assist-proofread-subject = 件名を校正
assist-apply-subject = 件名に適用
assist-composer-toolbar = 作成ツール
assist-tool-grammar = 文法を修正
assist-tool-rewrite = 書き直す
assist-tool-tone = トーンを調整
assist-tool-translate = 翻訳
assist-toolarg-tone = トーン
assist-toolarg-translate = 言語
assist-tone-neutral = 中立的
assist-tone-friendly = 親しみやすい
assist-tone-formal = フォーマル
assist-tone-concise = 簡潔
assist-tone-assertive = はっきりした
assist-busy = { $label }…
assist-composer-empty-error = 先に何か入力してください。
assist-composer-error = AI アシスタントは現在その処理を完了できません。
assist-composer-decrypted-withheld = AI アシスタントには送信されませんでした。この下書きには暗号化されたメッセージのテキストが含まれている可能性があり、復号済みの内容の送信は許可されていません。
assist-suggested-edit = 提案された編集
assist-apply-draft = 下書きに適用
assist-discard = 破棄

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = 提案されたラベル
assist-apply-auto = 自動的に適用
assist-apply-label = { $label } を適用
assist-remove-label = { $label } を削除
assist-apply = 適用
assist-undo = 元に戻す

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = 長押しで音声入力
assist-dictate-stop = 音声入力を停止
assist-dictate-hold-text = 長押しで音声入力
assist-dictate-listening = ● 聞き取り中…
assist-dictate-endpoint-note = 音声は AI アシスタントのエンドポイントで文字起こしされます。
assist-dictate-err = 音声入力のエラーです。
assist-transcribe-err = 音声を文字起こしできませんでした。
assist-mic-err = マイクを使用できません。

# -- Semantic search --------------------------------------------------------
assist-semantic-label = セマンティック検索
assist-semantic-note = 意味に基づいて順位付けするため、検索語は AI アシスタントのエンドポイントに送信されます。

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = このデバイスから送信される可能性があるもの
assist-left-1 = 選択した機能のために選んだメッセージのテキスト（件名と本文）
assist-left-2 = 送信先のエンドポイントのホスト
assist-left-3 = 送信しない: エンドツーエンド暗号化されたコンテンツ（既定で除外）
assist-left-4 = 送信しない: 添付ファイル（既定で除外）
assist-left-5 = 送信しない: あなたの認証情報や他のアカウント
assist-disclosure-off = AI アシスタントはオフです。メッセージの内容はこのデバイスから送信されません。
assist-disclosure-sentence = AI アシスタントのツールを使用すると、選択したメッセージのテキストが { $host } に中継されます。{ $excl } 送信が自動で行われることはありません。送信トレイから何かが出ていく前に、必ずあなたが確認します。
assist-disclosure-excl-one = { $a }は決して送信しません。
assist-disclosure-excl-two = { $a }や{ $b }は決して送信しません。
assist-disclosure-admin-allowed = 管理者が、暗号化されたコンテンツと添付ファイルの送信を許可しています。
assist-disclosure-autotag = 自動タグ付けがオンです。メッセージを開くたびに、その件名とプレビューがラベルの提案のために { $host } に送信されます。あなたが何かを選択する必要はありません。
assist-excluded-e2ee = エンドツーエンド暗号化されたコンテンツ
assist-excluded-attachments = 添付ファイル

# -- Admin → AI assistant (deployment configuration) ------------------------------
# -- Machine translation (2026-11): added to match en ---------------------

assist-settings-title = AI アシスタント

assist-settings-help = アドバイザーがアクセスできるものを選択し、提案します. すべての行動はレビューを必要とします. 管理者のデフォルトとロックが適用されます. プロバイダーのプロファイルとデータ共有の天井は管理者によって管理されます。

assist-setting-instructions = アシスタント指示

assist-setting-instructions-help = あなたのトーン、ワークフロー、および回答の好み。 アップへ 8,000 キャラクター これらの指示は、あなたの設定されたプロバイダーに送信されます。

assist-setting-includeMessageContext = 選ばれたメッセージの予報を共有する

assist-setting-includeMessageContext-help = 設定されたプロバイダーにアクセスするために選択した主体、送信者、予測を許可します. このインターフェイスからボディや付属が排除されます。

assist-setting-contextLimit = メッセージ予報 要請

assist-setting-contextLimit-help = 要請に応じて送信されるメッセージの予報数を制限し、 1 に 50.

assist-setting-historyLimit = 前回の回答交換

assist-setting-historyLimit-help = 含む 30 前回の変換は、同じアカウントとフォルダーの境界線内です。 ゼロの歴史が欠けている。 Clear chat は、このセッションの歴史を削除します。

assist-setting-allowSearch = メッセージを検索・開く

assist-setting-allowSearch-help = メッセージ検索、メッセージを開き、フォルダーをリストすることを提供します. 検索結果は、コンテキストとして明示的に選択するまで、メールボックスに留まります。

assist-setting-allowArchive = メッセージをアーカイブする場所を提案する

assist-setting-allowArchive-help = スマートアーカイブでレビューされたアーカイブ行動とAIコンテキストラジーを許可します. デフォルトで無効です. AI 目的地は常に確認が必要です。

assist-setting-allowSettings = 設定の変更を提案する

assist-setting-allowSettings-help = 読み込み、外観、スマートアーカイブの設定の限られたセットに改正を許可します. アシスタントは許可を自ら与えることはできず、セキュリティコントロールを変更することはできません。

assist-setting-allowIndexing = メールボックス検索の修正

assist-setting-allowIndexing-help = このメールボックスの地元検索インデックスをエンジンモードで確認された再構築を可能にします.これは時間がかかる可能性があります.それはAIプロバイダーにメールをアップロードしたり、他のユーザーのインデックスを再構築したりしない。

assist-setting-allowTriggers = 自動化ルール実行

assist-setting-allowTriggers-help = 有効なプロンプトルールを手動で実行できます。アシスタントのワークスペースが開いている間は、新着メールに対しても実行できます。結果は提案として表示され、操作が自動適用されることはありません。既定で無効です。

assist-setting-archiveInstructions = 指示アーカイブ

assist-setting-archiveInstructions-help = あなたがメールを組織する方法を説明します. AI コンテキスト 戦略は、これらの指示を配信ルールと関連するメッセージの予測と一致させます. デフォルト フォルダーは決して目的地を指定しない。

assist-setting-archiveRules = 送信とドメインのルール

assist-setting-archiveRules-help = すべての送信者、正確な送信者または正確なドメインに指示を追加します。 適合可能なルールは、一般指示に従ってリスト順序で適用されます。

assist-setting-triggers = 自動化ルール

assist-setting-triggers-help = 各発行器が障害を発揮します. 入力メールのルールは、このワークスペースが開いている間にのみ実行されます. 最も冷却時に一度は実行されます. 複数の到着が対戦する場合、最初の利用可能なルールが実行されます. 入力ルールは、回答が進んでいるときに休憩します. 行動は常にレビューが必要です。

assist-archive-rule = ルールアーカイブ

assist-rule-enabled = 有効

assist-rule-match = 試合

assist-match-all = すべての送信者

assist-match-sender = 正確な送信アドレス

assist-match-domain = 正確なドメイン送信

assist-rule-pattern = 送信アドレスまたはドメイン

assist-rule-prompt = 指示

assist-remove-rule = ルールを取り除く

assist-add-archive-rule = 追加アーカイブルール

assist-rule-default-prompt = 関連メッセージに使用されるフォルダーを好む。

assist-trigger-name = ルール名

assist-trigger-event = 走る時

assist-trigger-manual = 手動で走る

assist-trigger-incoming = 新しいメールが届きます。

assist-trigger-cooldown = レース間の待機(分)

assist-add-trigger = 急速トリガーを追加

assist-trigger-default-name = 新規自動化

assist-trigger-default-prompt = これらのメッセージを返信し、有用な次のステップを提案します。

assist-save-rules = ルール保存

assist-invalid-rules = 節約前にルールフィールド、ユニークなID、および制限をチェックします。

assist-action-unavailable = このアクションは不利用、ポリシーによって無効、または不適切なパラメーターがあります。

assist-action-completed = メールボックスで処理されたリクエスト. 変更のためのメッセージリストをチェック. 完成したアーカイブアクションには Undo コントロールがあります。

assist-search-opened = 検索結果はメールボックスで準備が整っています。 コンテキストピッカーでメッセージを選択し、アシスタントと共有する前に。

assist-index-completed = インデックスの再構築が完了: { $indexed } インデックスされたメッセージ { $failed } 失敗

assist-run-trigger = 走る { $name }

assist-dismiss-result = ディスミス結果

assist-review-action-title = 監査アシスタントアクション

assist-review-action-help = ツールと正確なパラメーターをチェックします. 確認はメールボックスの許可を使用してこの操作を実行します. メールコンテンツは提案に影響を与える可能性があります. 目的地と影響を受けたメッセージを確認します。

assist-confirm-action = 行動確認

assist-action-failed = 手続きは完了できません. 手続きは不利用、閉鎖、または変更されたメールボックスに属する可能性があります. 退職前にメールボックスをチェックします。

assist-include-context = 選択したコンテンツ({ $count })

assist-clear-chat = 明確な会話

assist-stop = 反応停止

assist-context-picker = メッセージ({ $count } 選び)

assist-context-picker-help = 現在のメールボックスリストまたは検索結果からテーマや予測を選択します. 選択された項目のみが共有されます. ボディや付属物が除外されます。

assist-tools-title = 利用可能なツールと許可

assist-tool-enabled = レビューで許可

assist-tool-disabled = 障害者設定

assist-setting-enabled = 助手を許可する

assist-setting-enabled-help = メールボックスのアシスタントを起動またはオフにします. 表示から再起動できます。

assist-enable-section = 助手の

assist-enable-help = 助手を振り返って使用して設定を表示します。

assist-index-status = 検索インデックス: { $documents } 文書 / { $messages } インデックスメッセージ { $busy }

assist-index-busy = 再建が進んでいます。

assist-index-idle = 再建は実行されていない。

assist-tool-drafts-create = レビューのためのプロジェクトを作成する

assist-tool-mail-search = 検索メッセージ

assist-tool-mail-read = メッセージを開く

assist-tool-folders-list = フォルダーをリストする

assist-tool-mail-archive = メッセージアーカイブ

assist-tool-mail-smartArchive = スマートアーカイブメッセージ

assist-tool-settings-list = サポートされた好みを表示

assist-tool-settings-set = 好みを変更する

assist-tool-index-status = 検索インデックスをチェック

assist-tool-index-rebuild = 検索インデックスを再構築

assist-tool-triggers-list = すぐにトリガーを表示する

assist-tool-triggers-run = 急速トリガーを起動

assist-review-messages = 影響を受けたメッセージ: { $count }

assist-review-current-value = 現在の価値: { $value }

assist-review-new-value = 新しい価値: { $value }

assist-review-draft-help = これは作曲家にプロジェクトを開きます 受信者とコンテンツを送信する前に見直す。

assist-review-parameters = 正確な行動パラメーター

assist-share-result = これらの結果を継続する

assist-share-result-help = これらの結果を設定されたプロバイダーと共有し続ける。 検索とメッセージの結果には、限定されたテーマ、送信者、予測が含まれています。 再度の行動は、見直しなしでは行われません。

assist-trigger-wait = このスリッカーは、最小の間隔または現在の反応を待っているので、後で再度試してみてください。

assist-turn-context = この回転のために選択されたコンテキスト項目: { $count }

assist-turn-disclosure = この回答に何が共有されたか

assist-turn-withheld = ゲートウォールで取り上げた

assist-tab-general = チャットとプライバシー

assist-tab-permissions = 何ができるか

assist-tab-archive = アルカイブ

assist-tab-admin-policy = 利用政策

assist-tab-profiles = プロバイダー、任務及び制限

assist-limits-title = 請求とトークン予算

assist-limits-help = ゼロは無制限を意味します. 5 時間のウィンドウは固定 UTC バケットを使用します. 月曜日の午後 00:00 UTC に週のリセット プロフィールとユーザーの制限の両方が適用されます. トークンには入力と出力が含まれます. リクエストは予想された入力と予定された返信補助金を予約します. 欠けているプロバイダーの使用または捨てられたストリームはその予約を保持します. 公式サブスクリプションのクライアントは返信カップを履行しません: 確かに過剰は後で請求され、予算を超える可能性があります. これらの予算は、プロバイダーのサブスクリプション補助金から別です。

assist-limits-invalid = 完全なリクエストとトークン制限とポジティブな出力制限をチェックします。

assist-limit-requestsPerMinute = 1分あたりのリクエスト数

assist-limit-requestsPer5h = 5時間の要請

assist-limit-requestsPerWeek = 毎週の要請

assist-limit-tokensPer5h = チャットトークン5時間

assist-limit-tokensPerWeek = 週にチャットトークン

assist-limit-maxOutputTokens = 最大回転 回答 トークン

assist-usage-title = プロフィールと使用

assist-usage-refresh = リフレッシュ利用

assist-usage-unavailable = このメールボックスには使用はできません。

assist-usage-profile = 割り当てのプロフィール: { $profile }

assist-usage-deployment = デプロイの既定値

assist-usage-unlimited = 無制限

assist-usage-assist-requests-minute = この瞬間の要望: { $used } / { $limit }リセット { $reset }.

assist-usage-assist-requests-fivehour = この5時間のウィンドウを要求する: { $used } / { $limit }リセット { $reset }.

assist-usage-assist-requests-week = 今週の要望: { $used } / { $limit }リセット { $reset }.

assist-usage-assist-tokens-fivehour = この5時間ウィンドウを使用または予約したトークン: { $used } / { $limit }リセット { $reset }.

assist-usage-assist-tokens-week = 今週使用または予約されたトークン: { $used } / { $limit }リセット { $reset }.

assist-streaming-toggle = 流れが来るときに反応する。

assist-chat-new-title = 新チャット

assist-chat-new = 新チャット

assist-chat-float = フラットまたはリタッチチャット

assist-chat-tabs = アシスタント会話

assist-chat-rename = { $name } の名前を変更

assist-chat-rename-short = 名前の変更

assist-chat-close = 近く { $name }

assist-chat-title = 会話タイトル

assist-chat-save-title = タイトル保存

assist-chat-history = プライベートチャット歴史

assist-chat-reopen = 再開

assist-chat-delete-history = 保存された会話の削除

assist-chat-history-help = 履歴はこのデバイス上で暗号化され、このメールボックスに限定されます。{ $days }日間操作のない会話は期限切れになります。タブを閉じても、保存済みの会話は残ります。

assist-chat-loading-history = プライベートチャットの歴史をオープンする

assist-chat-tab-limit = 会話タブを閉じる前に別のタブを開く。 { $count } タブ

assist-history-unavailable = プライベートストーリーは保存され、開くことはできません. この会話は記憶に残ります. 文書のコピーは保存されません。

assist-agent-settings-title = 課題と承認

assist-agent-admin-allows-bypass = 管理者は、あなたが許可した行動に対する確認を無効にすることを許可します。

assist-agent-admin-forbids-bypass = 管理者は行動確認を必要とします. この制限を超えることはできません。

assist-agent-admin-allows-destructive = 管理者は、破壊的なアシスタントツールを有効にすることを許可します。

assist-agent-admin-forbids-destructive = 削除および空のフォルダーアシスタントツールは管理者によって無効になります。

assist-agent-active = エージェントモード: { $steps } から { $max } 許可されたツールの結果は、設定されたプロバイダーと共有される可能性があります。

assist-agent-review-mode = チャットモード: 提案はレビューを待つ。 設定でエージェントモードを有効にし、複数のステップのワークフローを制限します。

assist-agent-next-step = ツール結果でエージェントワークフローを継続

assist-agent-limit = エージェントは、設定された行動ステップ制限に達し、新たな要請を開始しました。

assist-agent-stop = エージェントワークフロー停止

assist-agent-stopped = エージェントの作業流が停止され、すでに進歩している行動が終わり、さらなる行動が始まらない。

assist-selection-changed = 選ばれたメッセージ: { $count }

assist-empty-review-opened = メールボックスのフォルダー確認が開かれています. 現在の数と結果を確認するまで、何も発行されません。

assist-empty-completed = オリジナルフォルダーのオフ作業が完了しました 最終結果のためのメールボックスをチェックします。

assist-unsubscribe-one-click = リストの1クリックのサブスクリプションのリクエストが成功しました。

assist-unsubscribe-draft = コンポーネントでサブスクリプションのプロジェクトが開きます. レビューして通常のオートボックスコントロールを使用して送信します。

assist-unsubscribe-reader = このリストには、そのウェブサイトでの確認が必要です メッセージリーダーが開いている; リンクをチェックするために、その Unsubscribe コントロールを使用します。

assist-review-destructive = これにより、メッセージをトラッシュに移動するか、特定のフォルダーを空白すると永久に削除することができます。 影響を受けたメッセージと先住民の確認を慎重にチェックします。

assist-review-unsubscribe = サブスクリプションの目的地は、メッセージの認証されたメールボックスデータから読み取られます. アプリのプロキシを使用して1クリックのリクエストが表示されます. メールベースのサブスクリプションは、あなたが送信するためのプロジェクトを開きます。

assist-tool-mail-related = この送信者からの関連メッセージを検索する

assist-tool-mail-move = メッセージをフォルダーに移動する

assist-tool-mail-markRead = メッセージをマークして読み、または読みません。

assist-tool-mail-delete = トレイへのメッセージを削除する

assist-tool-mail-unsubscribe = 未登録 このメッセージを使用

assist-tool-selection-set = 特定のメッセージを選択

assist-tool-selection-all = 現在の視点のすべてのメッセージを選択します。

assist-tool-selection-clear = 明確なメッセージ選択

assist-tool-folders-empty = 原住民確認を含むフォルダーを空にする

assist-tool-outbox-list = オートボックスをチェック

assist-setting-streaming = 来る時に返信する

assist-setting-streaming-help = これをオフにして、すべての回答が完了したときに表示されます。

assist-setting-chatHistory = プライベートチャット歴史を保存

assist-setting-chatHistory-help = 暗号化されたプライベートデバイス ボックスで完了した会話を保存します. このオフを削除すると、このメールボックスの保存された歴史が明らかになります. 文書のストレージのリバックはありません。

assist-setting-chatHistoryDays = チャット 歴史を保持する(日)

assist-setting-chatHistoryDays-help = 暗号化された会話の歴史を保存する 1 に 3,650 無活性の日々

assist-setting-maxChatTabs = オープンチャットは一瞬で

assist-setting-maxChatTabs-help = 独立した会話タブを1～20個まで許可します。タブを閉じると進行中の応答は停止します。履歴を有効にしている場合、保存済みの会話は残ります。

assist-setting-allowDictation = チャットメッセージの定義

assist-setting-allowDictation-help = プッシュ・トゥ・タルクの独裁を提供する。 サーバーのトランスクリプションには、指定されたゲートウェイのディクタンス能力が依然として必要であり、ブラウザのスピーチ認識はブラウザマイクロフォン許可に従います。

assist-setting-allowFloating = 別々の窓で開くチャット

assist-setting-allowFloating-help = アプリの既存の解散ワークスペースウィンドウを使用し、同じテーマ、アカウントの境界線、会話状態を有します。

assist-setting-agentMode = 複数のステップを通じて作業

assist-setting-agentMode-help = 許可されたツールの結果を使用して制限されたワークフローを継続します. 結果は、設定されたプロバイダーと自動的に共有される可能性があります. アクションは、管理者とユーザーの両方のポリシーが明示的にそれを切り離すことを許可しない限り、確認が必要です。

assist-setting-skipConfirmations = 認定を頻繁に求める

assist-setting-skipConfirmations-help = 管理者の許可とエージェントモードが必要です. このスケープはアシスタントのレビューのみです. メールボックスの権利、管理者の制限、送信コントロール、フォルダーの空白確認、およびサブスクリプションのレビューはまだ適用されます。

assist-setting-allowDelete = メッセージをトラッシュと空っぽのフォルダーに移動する

assist-setting-allowDelete-help = 破壊的なアシスタントツールの管理者の許可が必要です。 メッセージ削除は、Trash と normal Undo を使用し、フォルダーを空白すると、その先住民数と永久削除確認が保存されます。

assist-setting-allowOrganize = 移動、マーク、メッセージを選択

assist-setting-allowOrganize-help = 確認後に、メッセージの移動、既読・未読の変更、個別のメッセージや現在のビューの選択、選択解除を許可します。一括操作で明示的に指定できるIDは50件までです。

assist-setting-allowUnsubscribe = メールリストからサブスクリプションを解除するのを助ける

assist-setting-allowUnsubscribe-help = メッセージのリストのタイトルからデリブのデリブの目的地を取得します. One-click はアプリプロキシを通過します. メールベースの方法はプロジェクトを開く、 ウェブサイトの方法は読者リンクのレビューを使用します。

assist-setting-allowDraft = メールのプロジェクトを書く

assist-setting-allowDraft-help = 一般作曲家でオープンアシスタント提案テキスト アシスタントは決して送信のためのプロジェクトを提出しない。

assist-setting-allowOutbox = コインメッセージチェック

assist-setting-allowOutbox-help = 限定された提出状態と対象を読み取る このツールは、リリース、リリース、キャンセル、またはクエウされたメッセージを送信することはできません。

assist-setting-allowReadBody = 承認によるメッセージの読み方

assist-setting-allowReadBody-help = 読書メッセージのアクションを検討するとき、アップを含む 12,000 サーバーが持っている文字のキャラクターは、その結果に直線テキスト。 選択されたコンテキスト共有とゲートウェイデータの天井はまだ適用されます。 クライアントのみの暗号化されたコンテンツは、捕獲されません。

assist-setting-agentMaxSteps = 要請による行動

assist-setting-agentMaxSteps-help = 止まって後 1 に 20 要請によるツール・アクションステップ 新しい明確な要求が新鮮な限界を始める。

assist-subscription-title = サブスクリプション接続

assist-subscription-help = サブスクリプションを任命された公式クライアントを通じて接続します プロバイダープランの制限は Mailwoman のアプリケーション予算から別々にあります。

assist-subscription-codex = コード / コードのサブスクリプション

assist-subscription-claude = クロード・コードによるクロード・サブスクリプション

assist-subscription-own-account = あなたの認証アカウント

assist-subscription-connected = つながるように { $account }.

assist-subscription-disconnected = 認証されたサブスクリプションは接続されていません。

assist-subscription-client-unavailable = 公式クライアントは未利用または認証されていません。 あなたの割り当てされたプロフィールをチェックし、管理者と実行可能に承認しました。

assist-subscription-failed = サブスクリプションの接続は更新されません. 割り当てられたプロフィールとクライアントをチェックし、更新します。

assist-subscription-device-help = 公式登録ページを開いて、このデバイスコードを入力します. アプリはコードが終了するまで完了をチェックします。

assist-subscription-open-login = オープン 公式サインイン

assist-subscription-expires = デバイスコード終了 { $date }.

assist-subscription-window = { $percent }使用する割合は、 { $minutes }プロバイダーウィンドウ リセット { $reset }.

assist-subscription-claude-token-help = クロードセットアップトークンを自分の認証ターミナルで実行し、その後結果のセットアップトークンを貼り付けます。それはサーバーに暗号化され、決して返却されず、提出後にこの入力から削除されます。

assist-subscription-setup-token = クロッド セットアップ トークン

assist-subscription-connect = サブスクリプションを接続

assist-subscription-refresh = 接続新鮮

assist-subscription-disconnect = サブスクリプションを解除

assist-subscription-disconnect-title = このサブスクリプションを解除する?

assist-subscription-disconnect-help = ユーザーとプロフィールの孤立した認証と即時ログインのみをクリーンします. ユーザーは後で再び接続することができます。

assist-stats-title = AI活動とパフォーマンス

assist-stats-help = リクエスト件数と推移を表示します。統計にはメッセージの内容、プロンプト、応答は一切含まれません。

assist-stats-loading = 統計の充電...

assist-stats-unavailable = 情報情報は無しです!更新してみてください。

assist-stats-window = 最後の { $days } アクティブなリクエストは、サーバープロセスだけを反映します。

assist-stats-accounting = トークン総数は、使用を報告または予想される予約を使用します。 推定されたリクエストは、後者を特定します。 遅い割合は、ヒストグラムのバケットの上限です。

assist-stats-empty = この期間に求めることはありません。

assist-stats-profiles = 最も活発なプロフィール

assist-stats-users = アクティブユーザーの多く

assist-stats-tokens = トークン総合

assist-stats-requests = 請求

assist-stats-completed = 完了

assist-stats-errors = エラー

assist-stats-cancelled = キャンセル済み

assist-stats-blocked = ブロックされました

assist-stats-active = このプロセスで活躍する

assist-stats-inputTokens = 入力トークン

assist-stats-outputTokens = 出力トークン

assist-stats-estimatedRequests = 利用要件の推定

assist-stats-latencyMeanMs = ラテンシーの意味

assist-stats-latencyP50Ms = P50 ラテンシー(上限)

assist-stats-latencyP95Ms = P95 ラテンシー(上限)

assist-review-unsubscribe-target = 未登録方法を参照: { $method }この目的地が変更された場合、行動は拒否されます。

assist-stats-latency-tail = 超越 10 数分

assist-stats-profile = プロファイル

assist-stats-user = ユーザー

assist-goal-title = 目標と課題

assist-goal-help = 既存の許可を有する限られたアクションチェーンを実行します 休憩または回復された目標は再生を必要とします 停止は後期のステップを防ぐ; フライト中のメールボックスの変更が完了する可能性があります。

assist-goal-objective = 目標

assist-goal-start = 目標開始

assist-goal-pause = 停止する処理

assist-goal-resume = 再開

assist-goal-cancel = 目標キャンセル

assist-goal-progress = { $turns } モデル回転 { $steps } 行動試み · { $retries } 退職

assist-goal-tasks = タスクチェーン

assist-goal-activity = 活動概要

assist-goal-activity-help = ホスト記録された行動と結果 プライベートモデル論理は、ここでは決して表示され、保存されません。

assist-goal-saved = 節約目標

assist-goal-storage-error = 暗号化されたターゲットストレージは利用できません. 進歩はこのワークスペースが開いている間にのみ利用できます。

assist-goal-source-error = この目標を保存するために、確認されたメールボックスとストレージ当局が必要です。

assist-goal-retrying = 断ったモデル要求の撤回

assist-task-dependencies = 後: { $tasks }

assist-config-title = プリセット

assist-tool-todo-list = 目標課題リスト

assist-tool-todo-plan = タスクチェーン計画

assist-tool-todo-update = タスク更新

assist-tool-goal-status = 目標進歩の読み方

assist-setting-configurations = プレセットをカスタマイズ

assist-setting-configurations-help = 助手がどのように反応するか、どのような許可された行動を使用できるかを選択します。

assist-setting-activeConfiguration = 使用前提

assist-setting-activeConfiguration-help = 内蔵プレセットまたはカスタマイズしたプレセットを選択します。

assist-goal-status-running = 実行中

assist-goal-status-waiting-permission = 承認待ち

assist-goal-status-paused = 停止中

assist-goal-status-blocked = ブロック; レビューまたはリサイクルが必要

assist-goal-status-completed = 完了

assist-goal-status-cancelled = キャンセル済み

assist-goal-status-limited = 限界達成

assist-task-status-pending = 保留中

assist-task-status-running = 処理中

assist-task-status-completed = 完了

assist-task-status-blocked = ブロックされました

assist-goal-event-started = 目標開始または再開

assist-goal-event-turn = モデルターン開始

assist-goal-event-review = 承認を待つ活動

assist-goal-event-tool = 行動試み

assist-goal-event-retry = モデルリトリの要求

assist-goal-event-paused = 目標休憩

assist-goal-event-blocked = 目標が阻止または減少

assist-goal-event-completed = 目標完成

assist-goal-event-cancelled = 目標キャンセル

assist-goal-event-limited = 設定制限が達成

assist-setting-agentGoals = 目標に向けて働く

assist-setting-agentGoals-help = 目標が完了、ブロック、停止、または設定制限が達成されるまで、積極的に目標を維持します。

assist-setting-agentPersistence = 目標を保存して後で再現する

assist-setting-agentPersistence-help = 目標とタスクの状態を暗号化されたブラウザストレージで保持します。 復元された目標は、常に明確な概要を必要とします。

assist-setting-activitySummaries = 進歩と完成した行動を示す

assist-setting-activitySummaries-help = ホスト記録された行動と結果を、プライベートモデル論理なしで表示します。

assist-setting-allowTaskTools = 計画とトラックタスク

assist-setting-allowTaskTools-help = レビューされたタスクプラン、依存チェーン、タスクアップデート、進歩の要望を許可します。これはメールボックスの許可を提供しません。

assist-setting-agentGoalMaxTurns = 目標に応じて要求

assist-setting-agentGoalMaxTurns-help = 許可 1 に 100 目標ごとにモデル要請、失敗した要請を含む。 デフォルト: 20.

assist-setting-agentGoalMaxRetries = ゴールによる退職

assist-setting-agentGoalMaxRetries-help = 失敗したモデルリクエストの 0 から 3 リクエストを許可します. メールボックスの変異は自動的にリクエストされません. デフォルト: 1.

assist-setting-agentGoalRetentionDays = 目標を保存する(日)

assist-setting-agentGoalRetentionDays-help = 暗号化された目標を維持する 1 に 3650 日々 デフォルト: 30.

assist-config-help = プレセットは、アシスタントがあなたの許可の範囲内で使用できる回答スタイルと行動を設定します。

assist-config-active = 使用前提

assist-config-edit = 編集する前編

assist-config-copy = コピー・カスタマイズ

assist-config-copy-name = { $name } コピー

assist-config-delete = プレスティック削除

assist-config-preset-help = インストールされたプレセットは読み取れのみです。コピー1つをカスタマイズするために。

assist-config-name = 名前の前提

assist-config-mode = どのように機能するか

assist-config-mode-chat = チャット&各アクションのレビュー

assist-config-mode-agent = 複数のステップを通じて作業

assist-config-personality = スタイル回答

assist-config-personality-balanced = 標準

assist-config-personality-concise = 簡潔

assist-config-personality-friendly = 親しみやすい

assist-config-personality-analytical = 分析

assist-config-personality-custom = 定制指示

assist-config-instructions = 前の記事 前の記事 前の記事

assist-config-profile = プロフィール プロフィール 参考

assist-config-profile-help = この参照は、管理者によって指定されたプロバイダーまたはそのアクセス制限を変更しません。

assist-config-profile-unresolved = プロフィールの参照はここでは確認されていません。

assist-config-confirmation = アクション確認

assist-config-confirm-policy = デフォルト認証の使用

assist-config-confirm-always = 常に確認を求める

assist-config-tools = 許可するアクション

assist-config-tools-mail = メッセージとプロジェクト

assist-config-tools-folders = フォルダーと選択

assist-config-tools-preferences = 設定と検索の維持

assist-config-tools-tasks = 課題と自動化

assist-config-tool-confirmation = 承認を求める

assist-config-tool-confirmation-label = 承認のための { $tool }

assist-config-preset-chat = チャット

assist-config-preset-triage = トライアング

assist-config-preset-drafting = 計画

assist-config-preset-research = 研究

assist-config-preset-organizing = 組織

assist-translate-message = AIでメッセージを翻訳
assist-translate-message-share = 翻訳すると、件名と本文が設定済みのAIプロバイダーに送信されます。
assist-translate-message-unavailable = メッセージの本文を取得できません。読み込みが完了してから、もう一度お試しください。
assist-translate-message-withheld = 現在の共有ポリシーにより、AIプロバイダーはこのメッセージを受信できませんでした。

assist-automatic-translation = AI翻訳
assist-setting-autoTranslateMessages = 開いたメッセージを自動翻訳する
assist-setting-autoTranslateMessages-help = 有効にすると、開いたメッセージがアプリの言語に翻訳されます。メッセージの共有が許可されている場合は、件名と本文が設定済みのAIプロバイダーに送信されます。
