# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: admin-domains. Source: ../en/admin-domains.ftl


# -- Machine translation (2026-11): added to match en ---------------------
domain-editor-intro = メールドメインごとに、ユーザーの接続方法とサインイン方法を設定します。
domain-editor-create = 作成して設定
domain-editor-host = ホスト
domain-editor-port = ポート
domain-editor-tls = 接続のセキュリティ
domain-editor-implicit = 接続開始時から TLS
domain-editor-no-tls = 暗号化なし
domain-editor-plaintext-warning = この接続では、認証情報とメールが通信の暗号化なしで送信されます。
domain-editor-auth = 認証
domain-editor-password = パスワード(PLAIN / LOGIN)
domain-editor-oauth-unsupported = OAuth — まだサポートされていません
domain-editor-private = { $protocol } にプライベートネットワークアドレスを許可する
domain-editor-enabled = 有効
domain-editor-disabled = 無効
domain-editor-preferred = 優先
domain-editor-mode = サーバーモード: { $mode }(サーバー全体の設定)
domain-editor-reload = サーバー側のバージョンを再読み込み
domain-editor-enable = ドメインを有効にする
domain-editor-disable = ドメインを無効にする
domain-editor-clear-preferred = 優先ドメインを解除
domain-editor-set-preferred = 優先ドメインに設定
domain-editor-configure = { $name } を設定
domain-editor-upstream = 接続設定
domain-editor-jmap = JMAP セッション URL
domain-editor-mail-protocol = 受信メールのプロトコル
domain-editor-default = サーバーのデフォルトを使用
domain-editor-caldav-url = CalDAV URL
domain-editor-carddav-url = CardDAV URL
domain-editor-use-protocol = { $protocol } を設定
domain-editor-detect = 接続設定を検出
domain-editor-proposal = { $source } から設定を検出しました。適用する前に確認してください。
domain-editor-oauth-warning = このプロバイダーには OAuth が必要ですが、この接続設定ではサポートされていません。この提案は適用できません。
domain-editor-apply-proposal = 提案をエディターで使用
domain-editor-discovery = 検出ポリシー
domain-editor-discovery-off = オフ
domain-editor-discovery-request = 管理者のリクエスト時に検出
domain-editor-signin = サインインポリシー
domain-editor-policy-help = 1 行に 1 つのアドレスパターンを入力してください。ブロックリストのルールが優先されます。
domain-editor-allowlist = 許可リスト
domain-editor-blocklist = ブロックリスト
domain-editor-preview = 変更を確認
domain-editor-preview-error = サーバーが変更のプレビューを返しませんでした。何も保存されていません。
domain-editor-saved = ドメインを更新しました。
domain-editor-aliases = ドメインエイリアス
domain-editor-aliases-help = エイリアスはこのドメインの設定を共有します。ユーザー名は入力されたままアップストリームに送信されます。
domain-editor-hosts = ログインホストのマッピング
domain-editor-hosts-help = これらのログインホストでのユーザー名のみの入力は、このメールドメインに展開されます。
domain-editor-add-aliases = 新しいドメインエイリアス
domain-editor-add-hosts = 新しいログインホスト
domain-editor-remove-mapping = { $value } を削除
domain-editor-remove = 削除
domain-editor-add = 追加
domain-editor-review = ドメインの変更を適用しますか?
domain-editor-review-help = { $name } の次の設定が変更されます。適用するまで、既存のサーバー設定が有効なままです。
domain-editor-apply = 変更を適用
domain-editor-change-upstream = 接続設定
domain-editor-change-settings = 検出ポリシー
domain-editor-change-allowlist = サインイン許可リスト
domain-editor-change-blocklist = サインインブロックリスト
domain-editor-confirm-delete = { $name } を削除しますか?
domain-editor-confirm-disable = { $name } を無効にしますか?
domain-editor-confirm-switch = 未保存の変更を破棄して、別のドメインを開きますか?
domain-editor-confirm-reload = 未保存の変更を破棄して再読み込みしますか?
domain-editor-continue = 続行
domain-editor-delete-help = 削除すると、このドメインの設定とマッピングが削除されます。使用中のドメインや優先ドメインは、削除を明示的に強制しない限り保護されます。
domain-editor-force = このドメインが優先ドメインである場合やサインイン済みのアカウントがある場合でも、削除を強制する
domain-editor-stale = このドメインはサーバー側で変更されました。下書きは保持されています。再試行する前に、サーバー側のバージョンを再読み込みしてください。
domain-editor-none = なし
domain-editor-private-summary = プライベートアドレスを許可
domain-editor-before = 変更前
domain-editor-after = 変更後
domain-editor-diagnostics = 接続と DNS のチェック
domain-editor-probe-help = テストでは、保存済みの接続設定を使用します。ログイン認証情報やメールは送信されません。1 分あたり最大 6 回まで実行できます。
domain-editor-save-before-probe = 保存済みの設定をテストする前に、下書きを適用または破棄してください。
domain-editor-test-connection = 保存済みの接続をテスト
domain-editor-test-dns = DNS を確認
domain-editor-probe-ran = 前回の接続チェック: { $time }
domain-editor-no-endpoints = ドメイン固有のエンドポイントは設定されていません。このチェックはサーバーのデフォルトをテストしません。
domain-editor-reachable = 接続チェックに成功しました
domain-editor-unreachable = 接続チェックに失敗しました
domain-editor-tls-unavailable = ピアの TLS 詳細は利用できません
domain-editor-cert-expiry = 証明書の有効期限は { $date } です(残り { $days } 日)。
domain-editor-capabilities = 通知された機能
domain-editor-dns-absent = 一致する DNS レコードが見つかりませんでした。
domain-editor-srv-order = 優先度 { $priority }、重み { $weight }
domain-editor-blocked-title = 接続設定がないためブロックされているアカウント
domain-editor-blocked-count = { $count } 件のアカウントは、サインインする前にドメインの設定が必要です。
domain-editor-blocked-domain-count = 影響を受けるアカウント { $count } 件
domain-editor-import-host = 以前使用していたサーバー: { $host }
domain-editor-upstream-choices = 以前に設定された JMAP オリジン
domain-editor-choose-upstream = 確認するオリジンを選択
domain-editor-back-list = ドメインに戻る
domain-editor-pages = ドメイン設定ページ
domain-page-overview = 概要
domain-page-connections = 接続と検出
domain-page-policy = サインインポリシー
domain-page-aliases = ドメインエイリアス
domain-page-hosts = ログインホスト名
domain-page-diagnostics = 診断
domain-editor-overview-help = 設定ページを開いて、接続、認証、アクセスルール、ドメインのマッピングを変更します。各接続には専用のエディターがあります。
domain-list-edit = 編集
domain-list-clone = 複製
domain-clone-help = 接続、検出設定、サインインルールを、新しい無効なドメインにコピーします。ドメインエイリアス、ログインホスト名、優先ドメインの割り当ては元のドメインに残ります。有効にする前に新しいドメインを確認してください。
domain-list-quick-add = クイック追加
domain-list-guided-add = ガイド付き追加
domain-list-search = ドメインを検索
domain-list-no-match = この検索に一致するドメインはありません。
domain-list-status = ステータス
domain-list-connections = 接続
domain-list-actions = 操作
domain-list-connections-enabled = 有効な接続（{ $total } 件中 { $active } 件）
domain-list-actions-for = { $name } の操作
domain-policy-how-title = これらのルールによるアクセスの判定方法
domain-policy-how = これらのルールは、このドメインのメールボックスへのサインインを制御します。まず、メールサービスが認証情報を受け付ける必要があります。無効なドメインはサインインを拒否します。それ以外では、一致するブロックリストのルールがあれば、許可リストのルールにも一致していてもブロックリストが優先されます。
domain-policy-pattern-title = アドレスパターンと例
domain-policy-patterns = 1 行に 1 つのメールアドレスまたはパターンを入力してください。照合では大文字と小文字は区別されません。* は任意の文字列を表します。alice@example.com は 1 つのアドレスに、*@example.com はそのドメインに、sales*@example.com は sales で始まるアドレスに一致します。これらは単純なワイルドカードパターンで、正規表現ではありません。? に特別な意味はありません。
domain-policy-empty-title = 空のリストの意味
domain-policy-empty = 空の許可リストは、アドレスの制限を追加しません。ルールが 1 つでもあると、アドレスは少なくとも 1 つの許可リストのルールに一致する必要があります。空のブロックリストは、追加のアドレスをブロックしません。これらのリストが、無効なアカウントやその他のサインイン保護を回避することはありません。
domain-policy-alias-title = エイリアスとユーザー名のみの入力
domain-policy-alias = エイリアスのアドレスは、親ドメインを使って照合されます。alice@alias.example は alice@parent.example としてチェックされます。ユーザー名のみの入力は、設定されたログインホストのマッピングまたは優先ドメインを使って展開されます。これらのポリシーチェックは、メールバックエンドに設定された認証名の形式を変更しません。
domain-policy-limits-title = 範囲、保存、トラブルシューティング
domain-policy-limits = これらはアドレスのルールであり、IP やホスト名の許可リストではなく、管理者アクセスを付与するものでもありません。変更を保存するには、確認して適用してください。詳細な拒否メッセージが無効な場合、拒否が「認証情報が無効」と表示されることがあります。サインインログで、ポリシーによる拒否と、プロバイダー、ネットワーク、認証の失敗を区別してください。国のポリシー、送信元 IP の制限、再試行の間隔制御、追加認証は別のコントロールです。
domain-alias-new = エイリアスを追加
domain-alias-edit = エイリアスを編集
domain-alias-clone = エイリアスを複製
domain-alias-name = エイリアスドメイン
domain-alias-editor-help = エイリアスは親ドメインの設定を継承します。エイリアスのドメイン名をフルで入力してください。編集するとエイリアス名がアトミックに変更され、複製すると同じ親に別のエイリアスが作成されます。
domain-alias-forbidden = ドメインエイリアスを変更する権限がありません。

domain-overview-accounts = 接続済みアカウント

# Machine translation refresh (2026-12-26). Not reviewed by a native speaker.
domain-attachments-open-settings = 添付ファイルの設定を開く

domain-attachments-scope = { $domain } の保存されたサーバーとドメイン アタッチメント ルールをテストします。個々のメールボックスの上書きはこのプレビューの対象外です。

domain-login-test-address = メールボックスアドレス

domain-login-test-address-invalid = このドメインの完全なメールボックス アドレス、またはその構成されたエイリアスの 1 つを入力します。

domain-login-test-checking = ログインをテストしています…

domain-login-test-egress = アウトバウンド接続

domain-login-test-ews-grants = Bridge-ews が承認、有効化され、ネットとアカウント バックエンドの両方のアクセスが許可されていることを確認します。

domain-login-test-ews-missing = EWS ブリッジが登録されていません。管理者は、ブリッジ EW を有効にする前に、ブリッジ EW を登録して承認し、ネットワークとアカウントのバックエンド アクセスを許可する必要があります。

domain-login-test-ews-policy = EWS ポリシーを確認する

domain-login-test-ews-register = EWSブリッジを登録する

domain-login-test-ews-review = EWS ブリッジ、メールボックス機能のアクセス許可、Exchange への送信アクセスを確認してください。アクセスできない場合は、管理者に問い合わせてください。

domain-login-test-failed = { $protocol } サーバーは認証チェックを完了しませんでした。

domain-login-test-features = 機能の権限

domain-login-test-help = このドメインに保存されているアップストリームを使用してパスワードを確認してください。これは、暗号化された IMAP、POP3、JMAP、または EWS 認証をテストします。このチェックでは、Mailwomen アカウントまたはセッションは作成されず、パスワードも保存されません。

domain-login-test-password = アップストリームパスワード

domain-login-test-policy = { $protocol } 認証は現在のポリシーによって拒否されました。

domain-login-test-rejected = { $protocol } サーバーは資格情報を拒否しました。

domain-login-test-run = テストログイン

domain-login-test-success = { $protocol } サーバーは、{ $ms } ミリ秒以内に資格情報を受け入れました。

domain-login-test-timeout = { $protocol } サーバーは時間内に応答しませんでした。

domain-login-test-title = アカウントログインをテストする

domain-login-test-tls = { $protocol } は信頼できる TLS 接続を確立できませんでした。

domain-login-test-unavailable = ログインをテストする前に、このドメインでサポートされているメール バックエンドを保存して有効にします。

domain-login-test-unsupported = この { $protocol } 構成は、保護されたパスワードのチェックをサポートしていません。
