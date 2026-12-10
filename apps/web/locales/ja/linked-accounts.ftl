# Machine translation (t32, 2026-10). Not reviewed by a native speaker.
# Locale: ja · Module: linked-accounts. Source: ../en/linked-accounts.ftl


# -- Machine translation (2026-11): added to match en ---------------------
linked-accounts-select = メールボックスアカウント
linked-accounts-primary = サインインアカウント
linked-accounts-unavailable = 利用できません
linked-accounts-title = 連携したメールボックス
linked-accounts-description = メインのサインインを維持したまま、別のメールボックスにアクセスします。各メールボックスは、それぞれ独自の設定、ID、署名、フォルダー、下書きを保持します。
linked-accounts-add = メールボックスを連携
linked-accounts-address = ユーザー名またはメールアドレス
linked-accounts-password = パスワード
linked-accounts-name = 表示名（任意）
linked-accounts-verify-help = メールボックスの認証情報を確認します。このアカウントで第二要素が必要な場合は、次のステップで完了してください。メインのサインインは変更されません。
linked-accounts-fields-required = ユーザー名とパスワードを入力してください。任意の表示名は 129 文字未満にしてください。
linked-accounts-submit = 確認して連携
linked-accounts-cancel = キャンセル
linked-accounts-disabled = アカウントのポリシーにより、メールボックスの連携は無効です。
linked-accounts-limit = ポリシーで許可されている連携メールボックスの上限に達しました。
linked-accounts-reauth = このメールボックスへのアクセスの期限が切れました。引き続き使うには更新してください。
linked-accounts-unlink = メールボックスの連携を解除
linked-accounts-unlink-confirm = 連携解除を確認
linked-accounts-open = メールボックスを開く
linked-accounts-unlink-help = メインアカウント経由のアクセスが削除されます。メールボックスやそのメッセージは削除されません。
linked-accounts-switch-failed = メールボックスを開けませんでした。以前のメールボックスに黙って切り替えることはしていません。
linked-accounts-changed = サインインが変更されました。続ける前に、連携したメールボックスを開き直してください。
linked-accounts-factor-title = このメールボックスを確認
linked-accounts-factor-help = 連携したメールボックスの第二要素を完了してください。メインのサインインは変更されません。
linked-accounts-error = メールボックスのリクエストを完了できませんでした。アカウントと接続を確認してから、もう一度お試しください。
linked-accounts-failed-reason = メールボックスのリクエストが完了しませんでした。{ $reason }
linked-accounts-switch-failed-reason = メールボックスを開けませんでした。{ $reason }
linked-accounts-unlink-failed = メールボックスの連携を解除できませんでした。{ $reason }
linked-accounts-renew-gone = このメールボックスはすでに連携されていません。
linked-accounts-enrollment-required = そのメールボックスに別途サインインして必要な第二要素を設定し、もう一度連携してください。
linked-accounts-password-change-required = そのメールボックス自体のサインインでパスワードを変更し、もう一度連携してください。
linked-accounts-challenge-expired = 確認の期限が切れました。メールボックスの連携を最初からやり直してください。
linked-accounts-use = 連携したメールボックスを使う
linked-accounts-use-help = 管理者が許可している場合に、連携したメールボックスへのアクセスを許可します。オフにしても、連携やメールボックスは削除されません。
linked-accounts-primary-preference = この設定を変更するには、メインアカウントに切り替えてください。
linked-accounts-backend-unsupported = 連携メールボックスは現在、確認済みのネイティブ IMAP、POP3、EWS アカウントに対応しています。プロキシと SSO のアカウントには対応していません。
linked-accounts-verification-required = サインインの確認を完了してから、もう一度お試しください。
linked-accounts-retry = 再試行
linked-accounts-first = メイン
linked-accounts-first-help = サインイン後に最初に開きます
linked-accounts-set-first = { $address } をメインに設定
linked-accounts-set-first-short = メインに設定
linked-accounts-unread = { $count ->
   *[other] 未読メッセージ { $count } 件
}
linked-accounts-first-fallback = メインのメールボックスが利用できなくなったため、代わりにサインインアカウントを開きました。
linked-accounts-restore-fallback = ページを再読み込みする前に開いていたメールボックスは、連携が解除されたかオフになっているため、代わりにサインインアカウントを開きました。
linked-accounts-moved = { $name } を { $total } 件中 { $position } 番目に移動しました。
linked-accounts-drag = ドラッグして並べ替え
linked-accounts-reorder-help = メールボックスのハンドルをドラッグして順序を変更します。順序はすべてのデバイスで共通です。
linked-accounts-move-handle = { $name } を並べ替え
linked-accounts-reorder-keys = Alt と上または下矢印キーを押すと、このメールボックスを移動できます。
linked-accounts-rename = { $address } の名前を変更
linked-accounts-rename-short = 名前を変更…
linked-accounts-nickname = ニックネーム（自分にのみ表示）
linked-accounts-nickname-for = { $address } のニックネーム
linked-accounts-nickname-invalid = 制御文字や文字方向の文字を含まない、{ $max } 文字以内にしてください。
linked-accounts-nickname-failed = ニックネームを保存できませんでした。もう一度お試しください。
linked-accounts-primary-mailbox = メインのメールボックス
linked-accounts-primary-mailbox-for = { $address } はメインのメールボックスです
linked-accounts-expired = アクセスの期限切れ
linked-accounts-renew = アクセスを更新
linked-accounts-renew-tooltip = アクセスの期限が切れました。更新してください
linked-accounts-renew-for = { $address } へのアクセスの期限が切れました。アクセスを更新
linked-accounts-renew-title = { $name } へのアクセスを更新
linked-accounts-renew-help = このメールボックスに再度サインインします。連携はそのまま維持され、ニックネーム、順序、メインの設定も変わりません。
linked-accounts-renew-submit = アクセスを更新
linked-accounts-renew-done = { $name } へのアクセスを更新しました。
linked-accounts-renew-mismatch = そのサインインは別のメールボックスのものです。この連携を作成したメールボックスでサインインしてください。
linked-accounts-renew-password-rejected = パスワードが受け付けられませんでした。確認してもう一度お試しください。
linked-accounts-renew-password-only = { $address } のパスワードを入力してください。連携はそのまま維持され、ニックネーム、順序、メインの設定も変わりません。
linked-accounts-renew-other-name = 別の名前でサインイン
linked-accounts-renew-unreachable = メールボックスのサーバーに接続できなかったため、パスワードは確認されていません。しばらくしてからもう一度お試しください。
linked-accounts-renew-limit = このメールボックスの更新の試行回数が多すぎます。数分待ってからもう一度お試しください。
linked-accounts-renew-credential-rejected = メールボックスのサーバーが、保存されたパスワードを受け付けなくなりました。変更された可能性があります。
linked-accounts-renew-factor = このメールボックスは2段階認証を使っているため、アクセスを自動で更新できません。期限が切れたら、ここで更新してください。
linked-accounts-renew-zero-access = ゼロアクセスモードがオンのため、サーバーはこのメールボックスのパスワードを保持しません。期限が切れたら、ここでアクセスを更新してください。
linked-accounts-renew-policy = 管理者がメールボックスのパスワードの保存を許可していないため、期限が切れたら、ここでアクセスを更新してください。
linked-accounts-renew-unsupported = この種類のメールボックスは、アクセスを自動で更新できません。期限が切れたら、ここで更新してください。
linked-accounts-store-help = メールボックスのパスワードはこのサーバーで暗号化して保管されるため、アクセスは自動的に更新され、再起動後も維持されます。パスワードが再表示されたり、ブラウザーに送信されたりすることはありません。2段階認証のメールボックスは、アクセスの期限が切れたら再サインインして更新します。
linked-accounts-store-zero-access = ゼロアクセスモードがオンのため、このサーバーはメールボックスのパスワードを保持しません。期限が切れたらアクセスを更新してください。
linked-accounts-store-policy = 管理者がメールボックスのパスワードの保存を許可していません。期限が切れたらアクセスを更新してください。
linked-accounts-open-for = { $address } を開く
linked-accounts-unlink-for = { $address } の連携を解除
linked-accounts-unlink-title = { $address } の連携を解除しますか？
linked-accounts-renew-revoked = このメールボックスのセッションはサインアウトされたため、ここで再度サインインするまで、アクセスは自動では更新されません。
linked-accounts-empty = 連携したメールボックスはまだありません。連携すると、サインアウトせずにメールボックスの選択から開けます。
linked-accounts-avatar-change = アバターを変更
linked-accounts-avatar-change-for = { $name } のアバターを変更
linked-accounts-avatar-title = アバター
linked-accounts-avatar-kind = アバターの種類
linked-accounts-avatar-letter = 文字
linked-accounts-avatar-icon = アイコン
linked-accounts-avatar-letter-label = 文字
linked-accounts-avatar-letter-help = 1 文字から { $max } 文字まで。空欄にするとイニシャルを表示します。
linked-accounts-avatar-letter-invalid = スペースや非表示の文字を含まない、{ $max } 文字以内にしてください。
linked-accounts-avatar-icon-choose = アイコン
linked-accounts-avatar-background = 背景
linked-accounts-avatar-background-lower = 背景
linked-accounts-avatar-letter-colour = 文字の色
linked-accounts-avatar-icon-colour = アイコンの色
linked-accounts-avatar-default = 既定
linked-accounts-avatar-auto = 自動
linked-accounts-avatar-auto-note = 自動の色：背景に対して { $ratio }:1 で、WCAG AA を満たしています。
linked-accounts-avatar-contrast-ok = 背景に対するコントラストは { $ratio }:1 で、WCAG AA を満たしています。
linked-accounts-avatar-contrast-low = コントラストが低めです：背景に対して { $ratio }:1。WCAG AA には 4.5:1 が必要です。
linked-accounts-avatar-use-auto = 自動を使う
linked-accounts-avatar-reset = リセット
linked-accounts-avatar-save = 保存
linked-accounts-avatar-failed = アバターを保存できませんでした。もう一度お試しください。
linked-accounts-avatar-icon-briefcase = ブリーフケース
linked-accounts-avatar-icon-office = オフィスビル
linked-accounts-avatar-icon-laptop = ノートパソコン
linked-accounts-avatar-icon-team = チーム
linked-accounts-avatar-icon-store = ショップ
linked-accounts-avatar-icon-chart = グラフ
linked-accounts-avatar-icon-house = 家
linked-accounts-avatar-icon-heart-home = ハート付きの家
linked-accounts-avatar-icon-family = 家族
linked-accounts-avatar-icon-person = 人
linked-accounts-avatar-icon-smile = スマイル
linked-accounts-avatar-icon-star = 星
linked-accounts-avatar-icon-lock = 錠前
linked-accounts-avatar-icon-shield = 盾
linked-accounts-avatar-icon-eye-off = 隠れた目
linked-accounts-avatar-icon-key = 鍵
linked-accounts-avatar-icon-gear = 歯車
linked-accounts-avatar-icon-crown = 王冠
linked-accounts-avatar-icon-wrench = レンチ
linked-accounts-avatar-icon-bolt = 稲妻
linked-accounts-avatar-icon-inbox = 受信トレイ
linked-accounts-avatar-icon-receipt = レシート
linked-accounts-avatar-icon-bell = ベル
linked-accounts-avatar-icon-cart = ショッピングカート
linked-accounts-avatar-icon-plane = 飛行機
linked-accounts-avatar-icon-school = 学校
linked-accounts-go-to = アカウントに移動：{ $address }
linked-accounts-go-to-short = アカウントに移動

linked-settings-inheritance-title = プライマリアカウントの設定を継承
linked-settings-inheritance-help = 選択したグループは、このメールボックスに個別設定がない場合にプライマリアカウントの値を使用します。個別設定と管理者ポリシーが優先されます。テーマ、署名、認証情報、フォルダーIDは継承されません。
linked-settings-inherited = プライマリアカウントから継承
linked-settings-primary-title = サインインアカウントで管理
linked-settings-primary-help = このセクションはサインインアカウントを管理します。設定するにはプライマリアカウントに切り替えてください。メールボックス設定は個別に保持されます。
linked-settings-primary-open = プライマリアカウントの設定を開く

linked-login-title = 直接サインイン
linked-login-inherit = 管理者の既定値を使う
linked-login-allow = 直接サインインを許可
linked-login-block = リンク経由のアクセスのみ
linked-login-enforced = 管理者が管理

linked-accounts-preload = リンク済みメールボックスを先読み
linked-accounts-preload-help = リンク済みメールボックスのフォルダーと最近のメールをセッション中メモリーに保持し、切り替えを高速化します。メールキャッシュも有効にする必要があります。

provider-oauth-title = プロバイダー接続
provider-oauth-help = 自分のアプリ登録でこのメールボックスをMicrosoft GraphまたはGmail APIに接続します。管理者が先にブリッジを有効にする必要があります。このメールボックスと同じメールアドレスを承認してください。
provider-oauth-provider = プロバイダー
provider-oauth-client-id = アプリケーションのクライアントID
provider-oauth-tenant = Microsoftテナント（任意）
provider-oauth-connect = 安全に接続
provider-oauth-device = デバイスコードを使用
provider-oauth-device-help = プロバイダーのページを開き、このコードを入力してください。このページで承認を自動確認します。
provider-oauth-connected = 接続しました。新しい接続を使うには再読み込みしてください。
provider-oauth-failed = 接続できませんでした。アプリ登録、ブリッジの権限、メールボックスのアドレスを確認して再試行してください。
provider-oauth-migration = このメールボックスには別のバックエンドのメールが既にあります。プロバイダー変更には移行が必要です。メールと接続は保持されています。

linked-accounts-connection-indicator = メールボックスの接続アイコンを表示
linked-accounts-connection-indicator-help = メールボックス名の横に小さな状態アイコンを表示します。接続状態は、リンク済みメールボックスの設定でいつでも確認できます。管理者はこの設定を指定またはロックできます。
linked-accounts-connection-unknown = 未確認

linked-accounts-preferences-title = メールボックスの設定

linked-accounts-selector-visible = ショー { $address } 会計の選択

linked-accounts-show-selector = 会計選択者を表示する

linked-accounts-hide-selector = 会計選択者から隠す

linked-accounts-hover-folder-counts = マイルボックスホーバーでフォルダーを数える

linked-accounts-hover-folder-counts-help = アカウントピクターのメールボックスを休憩して、読み取れていないと、インボックス、スパム、および通知フォルダーの総数を見る。

linked-accounts-folder-inbox = 受信トレイ

linked-accounts-folder-spam = スパム

linked-accounts-folder-count-line = { $folder } — { $unread } 未読 { $total } 総合
linked-accounts-backend-unavailable = メールサーバーでサインインを完了できませんでした。メールボックスの接続設定を管理者に確認してもらってください。
