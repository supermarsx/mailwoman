# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: admin-compliance. Source: ../en/admin-compliance.ftl


# -- Machine translation (2026-11): added to match en ---------------------
admin-nav-compliance = コンプライアンス
compliance-title = コンプライアンス
compliance-intro = データ保護に関する管理機能をまとめています。データリクエスト、Cookie の同意、保持期間、保管する記録です。各タブでは設定できる内容を説明しています。設定が特定の法律を満たすかどうかは、運営者が判断してください。
compliance-card-data-requests = リクエストに応じてユーザーのデータをエクスポート・消去し、各リクエストを記録します。
compliance-card-cookies = Cookie のインベントリ、カテゴリ、同意バナー、同意ログ。
compliance-card-retention = 各ストアがデータを保持する期間、日次スイープ、ログのローテーション。
admin-crumb-data-requests = データリクエスト
admin-crumb-cookies = Cookie
admin-crumb-retention = 保持
admin-crumb-breaches = 侵害レジスター
admin-crumb-restrictions = 制限
admin-crumb-processing-records = 処理の記録
admin-crumb-dpia = 影響評価
admin-crumb-erasure-coverage = 消去の対象範囲
admin-crumb-encryption = 暗号化
admin-nav-restrictions = 制限
admin-nav-consents = 同意
admin-crumb-consents = 同意
compliance-card-restrictions = 処理が一時停止されているアカウント。理由を付けて適用・解除します。
compliance-card-consents = 目的別の同意、撤回率、法的根拠、同意台帳のエクスポート。
compliance-tab-policy = ポリシー
compliance-tab-processing-records = 処理の記録
compliance-tab-dpia = 影響評価
compliance-card-policy = 設定から生成されるプライバシーポリシーと Cookie ポリシー(バージョン履歴付き)。
compliance-card-processing-records = 処理活動、受領者、委託先(エクスポート可能)。
compliance-card-dpia = リスクスコアとレビュー日付を備えた、データ保護影響評価の登録簿。
compliance-status-policy-missing = 運営者の入力項目 { $count } 件が未入力
compliance-status-policy-pending = バージョンに未反映の変更 { $count } 件
compliance-status-policy-ok = バージョン { $version } が最新です
compliance-status-records = 活動 { $activities } 件、受領者 { $processors } 件
compliance-status-dpia-due = レビュー期限の評価 { $count } 件
compliance-status-dpia-suggested = 推奨される評価 { $count } 件
compliance-status-dpia = 評価 { $count } 件
compliance-cancel = キャンセル
compliance-close = 閉じる
compliance-policy-intro = プライバシーポリシーと Cookie ポリシーは、現在の設定、Cookie のインベントリ、保持期間の上限、外向き通信のクラスから作成されます。各セクションの文面は言語ごとに置き換えられます。文面はこのサーバーの設定内容を説明するもので、特定の法律を満たすかどうかはあなたが判断してください。
compliance-policy-status = ステータス
compliance-policy-none = まだバージョンが記録されていません。
compliance-policy-version = バージョン { $version }、{ $date } に記録
compliance-policy-pending = 現在のバージョン以降に変更された設定 { $count } 件:
compliance-policy-publish = 新しいバージョンを公開
compliance-policy-open = 公開ページを開く
compliance-policy-md = Markdown をダウンロード
compliance-policy-published = バージョン { $version } を公開しました。
compliance-policy-unchanged = 現在のバージョン以降に変更はありません。
compliance-policy-required = 運営者の入力項目
compliance-policy-required-note = ポリシー側ではこれらを自動で記載できません。入力するまで、公開ページにはプレースホルダーが表示されます。
compliance-policy-required-ok = 必須の運営者項目はすべて入力済みです。
compliance-policy-options = 公開オプション
compliance-policy-preview = プレビューと上書き
compliance-policy-preview-note = プレビューは現在の設定に従います。公開ページには最後に記録されたバージョンが表示されます。
compliance-policy-document = ドキュメント
compliance-policy-doc-privacy = プライバシーポリシー
compliance-policy-doc-cookies = Cookie ポリシー
compliance-policy-language = 言語
compliance-policy-overridden = カスタムテキスト
compliance-policy-needs = 必要なもの:
compliance-policy-override = テキストを置き換え
compliance-policy-override-label = この言語の置き換えテキスト
compliance-policy-override-save = テキストを保存
compliance-policy-override-remove = 生成されたテキストを使用
compliance-policy-history = バージョン履歴
compliance-policy-history-row = バージョン { $version }、{ $date }({ $kind })
compliance-policy-kind-auto = 自動記録
compliance-policy-kind-published = 公開済み
compliance-policy-first = 最初のバージョン。
compliance-records-intro = 活動は設定から生成されます(説明する機能がオフになると、活動もオフになります)。サーバーが把握できない処理は、自分で追加してください。委託先は、外向き通信のクラスと、追加したものから一覧表示されます。
compliance-records-activities = 処理活動
compliance-records-processors = 受領者と委託先
compliance-records-processors-note = 対応する機能を使用すると第三者に到達するクラスです。使用しているプロバイダー名を追加してください。
compliance-records-name = 名前
compliance-records-source = ソース
compliance-records-generated = 生成済み
compliance-records-custom = ユーザーが追加
compliance-records-off = オフ
compliance-records-actions = 操作
compliance-records-enabled = エクスポートとユーザー向けビューに含める
compliance-records-save = 保存
compliance-records-edit = 編集
compliance-records-delete = 削除
compliance-records-add-activity = 活動を追加
compliance-records-add-processor = 委託先を追加
compliance-records-export-csv = CSV をエクスポート
compliance-records-export-json = JSON をエクスポート
compliance-records-export-html = HTML をエクスポート
compliance-records-field-purpose = 目的
compliance-records-field-legalBasis = 法的根拠
compliance-records-field-subjects = 対象者のカテゴリ
compliance-records-field-categories = データのカテゴリ
compliance-records-field-recipients = 受領者
compliance-records-field-transfers = 移転
compliance-records-field-retention = 保持
compliance-records-field-security = セキュリティ対策
compliance-records-field-location = 所在地
compliance-records-field-safeguards = 保護措置
compliance-records-field-url = リンク
compliance-records-field-notes = メモ
compliance-dpia-intro = 機能または処理活動の影響評価を記録します。内容を記述し、各リスクを可能性と重大度でスコア化し、軽減策を書き留め、レビューを追跡します。この登録簿はあなたの評価を記録するものであり、評価が必要かどうかを判断するものではありません。
compliance-dpia-suggested = 推奨される評価
compliance-dpia-suggested-note = これらの機能はオンになっていますが、登録簿に評価がありません。
compliance-dpia-start = テンプレートから開始
compliance-dpia-feature-assistant = AI アシスタント
compliance-dpia-feature-openTracking = 開封トラッキング
compliance-dpia-feature-analytics = アナリティクス
compliance-dpia-register = 登録簿
compliance-dpia-empty = まだ評価がありません。
compliance-dpia-title = タイトル
compliance-dpia-status = ステータス
compliance-dpia-version = バージョン
compliance-dpia-review-date = レビュー日
compliance-dpia-due = レビュー期限
compliance-dpia-overdue = 期限超過
compliance-dpia-new = 新しい評価
compliance-dpia-template = テンプレート
compliance-dpia-create = 作成
compliance-dpia-saved = 保存しました。
compliance-dpia-status-draft = 下書き
compliance-dpia-status-review = レビュー中
compliance-dpia-status-approved = 承認済み
compliance-dpia-status-needs-prior-consultation = 事前協議が必要
compliance-dpia-template-generic = 汎用
compliance-dpia-template-assistant = AI アシスタント
compliance-dpia-template-email-tracking = メールのトラッキング
compliance-dpia-template-large-scale-monitoring = 大規模モニタリング
compliance-dpia-template-new-processor = 新しい委託先
compliance-dpia-field-description = 処理の説明
compliance-dpia-field-purposes = 目的
compliance-dpia-field-necessity = 必要性
compliance-dpia-field-proportionality = 比例性
compliance-dpia-field-mitigations = 全体的な軽減策
compliance-dpia-field-dpoOpinion = データ保護責任者の意見
compliance-dpia-field-consultation = 協議(協議した相手、監督機関)
compliance-dpia-field-notes = メモ
compliance-dpia-risks = リスク
compliance-dpia-matrix = リスクマトリクス(可能性と重大度別のリスク番号)
compliance-dpia-risk = リスク
compliance-dpia-risk-description = リスクの説明
compliance-dpia-likelihood = 可能性
compliance-dpia-severity = 重大度
compliance-dpia-score = スコア
compliance-dpia-mitigations = 軽減策
compliance-dpia-residual-likelihood = 残存する可能性
compliance-dpia-residual-severity = 残存する重大度
compliance-dpia-residual = 残存リスク
compliance-dpia-add-risk = リスクを追加
compliance-dpia-level-low = 低
compliance-dpia-level-medium = 中
compliance-dpia-level-high = 高
compliance-dpia-level-veryHigh = 非常に高
compliance-dpia-attachments = 添付(リンクまたはテキスト)
compliance-dpia-link-label = ラベル
compliance-dpia-link-url = リンク
compliance-dpia-link-text = テキスト
compliance-dpia-add-link = 添付を追加
compliance-dpia-history-row = バージョン { $version }: { $status }、{ $by }、{ $date }
compliance-dpia-export-html = HTML をエクスポート
compliance-dpia-export-json = JSON をエクスポート
compliance-card-breaches = 個人データ侵害を記録し、通知期限を追跡し、監督機関への通知と影響を受けた人々へのメッセージを準備します。
admin-nav-breaches = 侵害レジスター
compliance-card-encryption = 保存時に暗号化されているもの、その確認方法、データベースキー、実行できるチェック。

compliance-record-guide-step-0 = 記録を記述する

compliance-record-guide-step-1 = 詳細を記録する

compliance-record-guide-step-2 = レビュー&保存

compliance-record-guide-activity-0 = 処理活動を説明し、組織がなぜそれを実行しているのかを説明します。

compliance-record-guide-activity-1 = 誰のデータを処理するか、どこに送るか、どれくらいの期間保存するかを記録してください。組織で実際に適用されている方針に従ってください。

compliance-record-guide-activity-2 = 登録に追加する前に活動をチェックします. 白いフィールドはダッシュとして表示されます。

compliance-record-guide-processor-0 = プロバイダーとその組織のために提供するサービスを特定します。

compliance-record-guide-processor-1 = 保証書を記録し、プロバイダーの関連する条件またはプライバシー文書にリンクします。

compliance-record-guide-processor-2 = プロバイダーの詳細をチェックする前に、それを登録に追加します. ブラックフィールドは、ダッシュとして表示されます。

compliance-record-guide-name-activity = 特定のタイトル、例えばニュースレターの配信を使用します。

compliance-record-guide-name-processor = プロバイダーの法的または登録名を入力します。

compliance-record-guide-field-purpose = 処理が必要な理由、またはプロバイダーが何をしているかを説明します。

compliance-record-guide-field-legalBasis = あなたの組織がこの活動のために設立した法的根拠を記録します。

compliance-record-guide-field-subjects = 従業員やサブスクリプションなどの影響を受けた人々のグループをリストします。

compliance-record-guide-field-categories = 関与する個人データの種類、例えば電子メールアドレスやアカウント識別子を記載します。

compliance-record-guide-field-recipients = データを受け取るチームや外部組織を特定します。

compliance-record-guide-field-transfers = 国際移転及び適用される保証を記述する。

compliance-record-guide-field-retention = 保存期間または削除を引き起こすイベントを指定します。

compliance-record-guide-field-security = アクセスコントロール、暗号化、監査ログなどの措置を説明します。

compliance-record-guide-field-location = プロバイダーがデータを処理または保存する場所のリスト。

compliance-record-guide-field-safeguards = 確認した契約および技術的保証を記録します。

compliance-record-guide-field-url = 関連するプロバイダーの文書または条件へのリンクを提供します。

compliance-record-guide-field-notes = 将来のレビュー、例えばオーナーまたはレビューの日付のためのコンテキストを追加します。
