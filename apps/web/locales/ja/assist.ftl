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
