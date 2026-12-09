// Mailwoman Android mobile-capability plugin (Tauri v2 · plan t7 §3 e2).
//
// Backs the frozen `Platform` capability methods that need native Android glue:
//   * UnifiedPush registration     → registerUnifiedPush / unregisterUnifiedPush / getDistributor
//   * Share targets & file handlers → takePendingShare (+ the `shareTarget` event)
//   * Badge counts                 → setBadge
//   * New-mail notifications       → notify (+ setNotificationActionHandler: a tap or
//     an action button reaches the Rust side over a Tauri Channel, t32 f25 / D-23)
//   * Secure store (OS keychain)   → keychainGet / keychainSet / keychainDelete
//     (Android EncryptedSharedPreferences, AES-256 keyed by the Android Keystore —
//     the mobile counterpart of desktop's `keyring` DPAPI/Keychain/Secret Service)
//
// This is the counterpart the Rust `commands` plugin (src/commands/) calls via
// `run_mobile_plugin(<command>, …)`. Screen-capture protection (FLAG_SECURE) is
// a SEPARATE plugin owned by e4 (`FlagSecurePlugin.kt`) — not here.
//
// GRADLE DEPENDENCY: keychain* needs `androidx.security:security-crypto` (Apache-2.0)
// — record it in the license gate; merge step in `android-src/README.md`.
//
// BUILD NOTE (plan §1.11 / e0 probe): this Windows machine has the Android
// SDK/NDK but NO JDK, so this file cannot be compiled locally. It is compiled by
// e8's CI `android-apk` job after `tauri android init`. Merge steps + the
// required Gradle dependency (`org.unifiedpush.android:connector`) are in
// `android-src/README.md`.

package com.mailwoman.mobile

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.util.Base64
import android.webkit.WebView
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.JSObject
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import org.json.JSONArray
import org.json.JSONObject
import org.unifiedpush.android.connector.UnifiedPush
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit

private const val BADGE_CHANNEL_ID = "mailwoman_badge"
private const val BADGE_NOTIFICATION_ID = 0x4D57 // 'MW'
// Bound Android provider reads and each native-to-WebView payload.
private const val MAX_INLINE_BYTES = 8 * 1024 * 1024
private const val MAX_PENDING_SHARES = 4
private const val MAX_SHARE_FILES = 32

private val OPEN_FILE_TYPES = mapOf(
    "message/rfc822" to "message/rfc822",
    "application/x-eml" to "message/rfc822",
    "text/calendar" to "text/calendar",
    "text/x-vcalendar" to "text/calendar",
    "application/ics" to "text/calendar",
    "text/vcard" to "text/vcard",
    "text/x-vcard" to "text/vcard",
    "application/vcard" to "text/vcard",
    "application/vnd.ms-outlook" to "application/vnd.ms-outlook",
    "application/x-msg" to "application/vnd.ms-outlook",
    "application/x-msmsg" to "application/vnd.ms-outlook",
)

@InvokeArg
class SetBadgeArgs {
    var count: Int = 0
}

@InvokeArg
class NotificationActionHandlerArgs {
    lateinit var handler: Channel
}

@InvokeArg
class ShareWakeHandlerArgs {
    lateinit var handler: Channel
}

/// Posts new-mail notifications for the plugin (`notify`) and for the UnifiedPush
/// receiver (a wake that carries a notification, posted while no webview runs).
/// A tap opens the app with the notification id and action in the intent extras;
/// the plugin reads them back in `load` / `onNewIntent`.
object MailNotifications {
    private const val CHANNEL_ID = "mailwoman_mail"
    private const val EXTRA_ID = "com.mailwoman.mobile.NOTIFICATION_ID"
    private const val EXTRA_ACTION = "com.mailwoman.mobile.NOTIFICATION_ACTION"
    const val ACTION_DEFAULT = "default"

    /// Show one notification. `actions` are (id, label) pairs for the buttons;
    /// `channelName` is the user-visible name of the Android channel.
    fun post(
        context: Context,
        id: String,
        title: String,
        body: String,
        actions: List<Pair<String, String>>,
        channelName: String,
    ) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            nm.createNotificationChannel(
                NotificationChannel(CHANNEL_ID, channelName, NotificationManager.IMPORTANCE_DEFAULT),
            )
        }
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(context, CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(context)
        }
        builder
            .setSmallIcon(context.applicationInfo.icon)
            .setContentTitle(title)
            .setContentText(body)
            .setAutoCancel(true)
            .setContentIntent(tapIntent(context, id, ACTION_DEFAULT))
        for ((actionId, label) in actions) {
            builder.addAction(
                Notification.Action.Builder(
                    null as android.graphics.drawable.Icon?,
                    label,
                    tapIntent(context, id, actionId),
                ).build(),
            )
        }
        nm.notify(id.hashCode(), builder.build())
    }

    /// The (notification id, action id) a tap put into `intent`, or null. The
    /// extras are removed so a recreated activity does not deliver them twice.
    fun activation(intent: Intent?): Pair<String, String>? {
        val id = intent?.getStringExtra(EXTRA_ID) ?: return null
        val action = intent.getStringExtra(EXTRA_ACTION) ?: ACTION_DEFAULT
        intent.removeExtra(EXTRA_ID)
        intent.removeExtra(EXTRA_ACTION)
        return id to action
    }

    private fun tapIntent(context: Context, id: String, action: String): PendingIntent {
        val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
            ?: Intent().setPackage(context.packageName)
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        launch.putExtra(EXTRA_ID, id)
        launch.putExtra(EXTRA_ACTION, action)
        // One PendingIntent per (notification, action): the request code keeps them
        // apart, so one button's extras never replace another's.
        return PendingIntent.getActivity(
            context,
            (id + "\u0000" + action).hashCode(),
            launch,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }
}

@InvokeArg
class KeychainGetArgs {
    lateinit var service: String
    lateinit var key: String
}

@InvokeArg
class KeychainSetArgs {
    lateinit var service: String
    lateinit var key: String
    lateinit var value: String
}

@InvokeArg
class KeychainDeleteArgs {
    lateinit var service: String
    lateinit var key: String
}

@TauriPlugin
class MailwomanMobilePlugin(private val activity: android.app.Activity) : Plugin(activity) {

    private val shareLock = Any()
    private val pendingShares = ArrayDeque<JSObject>()
    private var shareWakeHandler: Channel? = null
    private var failedShares = 0
    private val shareReader = ThreadPoolExecutor(
        1, 1, 10, TimeUnit.SECONDS, ArrayBlockingQueue(MAX_PENDING_SHARES),
    ) { task -> Thread(task, "mailwoman-share-reader").apply { isDaemon = true } }
        .apply { allowCoreThreadTimeOut(true) }

    // Where notification taps go (set by the Rust side at start), and a tap that
    // arrived before it was set (the app was started by the tap).
    private var notificationActionHandler: Channel? = null
    private var pendingNotificationAction: Pair<String, String>? = null

    override fun load(webView: WebView) {
        super.load(webView)
        PushBridge.plugin = this
        // The launch intent may itself be a share / file-open, or a notification tap.
        captureShareIntent(activity.intent)
        captureNotificationIntent(activity.intent)
    }

    // Tauri forwards new intents (e.g. a share while the app is already running).
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        captureShareIntent(intent)
        captureNotificationIntent(intent)
    }

    // ── New-mail notifications ───────────────────────────────────────────────

    @Command
    fun notify(invoke: Invoke) {
        try {
            val args = invoke.getArgs()
            val actions = mutableListOf<Pair<String, String>>()
            val list = args.optJSONArray("actions")
            if (list != null) {
                for (i in 0 until list.length()) {
                    val a = list.optJSONObject(i) ?: continue
                    actions.add(a.optString("id") to a.optString("label"))
                }
            }
            MailNotifications.post(
                activity,
                args.optString("id"),
                args.optString("title"),
                args.optString("body"),
                actions,
                args.optString("channelName", "Mail"),
            )
            invoke.resolve(JSObject())
        } catch (e: Exception) {
            invoke.reject("notify: ${e.message}")
        }
    }

    @Command
    fun setNotificationActionHandler(invoke: Invoke) {
        val args = invoke.parseArgs(NotificationActionHandlerArgs::class.java)
        val pending = synchronized(this) {
            notificationActionHandler = args.handler
            pendingNotificationAction.also { pendingNotificationAction = null }
        }
        pending?.let { (id, action) -> sendNotificationAction(args.handler, id, action) }
        invoke.resolve(JSObject())
    }

    private fun captureNotificationIntent(intent: Intent?) {
        val (id, action) = MailNotifications.activation(intent) ?: return
        val handler = synchronized(this) {
            notificationActionHandler ?: run {
                pendingNotificationAction = id to action
                null
            }
        }
        handler?.let { sendNotificationAction(it, id, action) }
    }

    private fun sendNotificationAction(handler: Channel, id: String, action: String) {
        handler.send(JSObject().apply {
            put("notificationId", id)
            put("actionId", action)
        })
    }

    // ── Share targets + file handlers ────────────────────────────────────────

    @Command
    fun takePendingShare(invoke: Invoke) {
        val payload = synchronized(shareLock) {
            pendingShares.removeFirstOrNull() ?: if (failedShares > 0) {
                failedShare("share", failedShares).also { failedShares = 0 }
            } else null
        }
        invoke.resolve(JSObject().apply { put("payload", payload ?: JSONObject.NULL) })
    }

    @Command
    fun setShareWakeHandler(invoke: Invoke) {
        val args = invoke.parseArgs(ShareWakeHandlerArgs::class.java)
        val ready = synchronized(shareLock) {
            shareWakeHandler = args.handler
            pendingShares.isNotEmpty() || failedShares > 0
        }
        if (ready) wakeShares(args.handler)
        invoke.resolve(JSObject())
    }

    private fun captureShareIntent(intent: Intent?) {
        if (intent == null) return
        val kind = when (intent.action) {
            Intent.ACTION_SEND, Intent.ACTION_SEND_MULTIPLE -> "share"
            Intent.ACTION_VIEW -> when (intent.data?.scheme) {
                "content", "file" -> "open"
                else -> return
            }
            else -> return
        }
        val received = Intent(intent)
        // The launch intent can be seen again when the webview is recreated.
        intent.action = null
        try {
            shareReader.execute {
                val payload = runCatching { sharePayload(received, kind) }
                    .getOrElse { failedShare(kind, 1) }
                if (payload != null) queueShare(payload)
            }
        } catch (_: RejectedExecutionException) {
            queueShare(failedShare(kind, 1))
        }
    }

    private fun queueShare(payload: JSObject) {
        val handler = synchronized(shareLock) {
            if (pendingShares.size < MAX_PENDING_SHARES) pendingShares.addLast(payload)
            else failedShares = failedShares.coerceAtMost(Int.MAX_VALUE - 1) + 1
            shareWakeHandler
        }
        handler?.let(::wakeShares)
    }

    private fun wakeShares(handler: Channel) {
        // Payloads are pulled exactly once through the FIFO, even after a cold launch.
        runCatching { handler.send(JSObject()) }
    }

    private fun failedShare(kind: String, count: Int) = JSObject().apply {
        put("kind", kind)
        put("failedFiles", count)
    }

    @Suppress("DEPRECATION")
    private fun sharePayload(intent: Intent, kind: String): JSObject? {
        val out = JSObject()
        val uris = linkedSetOf<Uri>()
        var failed = 0
        if (kind == "open") {
            intent.data?.let(uris::add)
        } else {
            val clip = intent.clipData
            intent.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.take(1024)
                ?.toString()?.takeIf(String::isNotBlank)?.let { out.put("title", it) }
            val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)
                ?: clip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.text
            text?.take(64 * 1024)?.toString()?.takeIf(String::isNotBlank)
                ?.let { out.put("text", it) }
            if (intent.action == Intent.ACTION_SEND_MULTIPLE) {
                val streams = intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM).orEmpty()
                streams.take(MAX_SHARE_FILES).forEach(uris::add)
                failed += (streams.size - MAX_SHARE_FILES).coerceAtLeast(0)
            } else {
                intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)?.let(uris::add)
            }
            if (clip != null) {
                for (i in 0 until clip.itemCount.coerceAtMost(MAX_SHARE_FILES)) {
                    clip.getItemAt(i).uri?.let(uris::add)
                }
                failed += (clip.itemCount - MAX_SHARE_FILES).coerceAtLeast(0)
            }
        }
        var remaining = MAX_INLINE_BYTES
        val files = JSONArray()
        for (uri in uris.take(MAX_SHARE_FILES)) {
            val entry = runCatching { readSharedFile(uri, intent.type, kind == "open", remaining) }
                .getOrNull()
            if (entry == null) failed += 1
            else {
                remaining -= entry.first
                files.put(entry.second)
            }
        }
        failed += (uris.size - MAX_SHARE_FILES).coerceAtLeast(0)
        if (files.length() > 0) out.put("files", files)
        if (failed > 0) out.put("failedFiles", failed)
        if (out.length() == 0) return null
        return out.apply { put("kind", kind) }
    }

    private fun readSharedFile(
        uri: Uri, declaredType: String?, open: Boolean, limit: Int,
    ): Pair<Int, JSObject>? {
        if (!canReadSharedUri(uri)) return null
        val resolver = activity.contentResolver
        val name = (queryDisplayName(uri) ?: uri.lastPathSegment ?: "shared")
            .replace(Regex("[\\\\/\\p{Cntrl}]"), "_").take(255)
        val providerType = mimeType(runCatching { resolver.getType(uri) }.getOrNull())
        val intentType = mimeType(declaredType)
        val detected = guessMime(name) ?: providerType?.let(OPEN_FILE_TYPES::get)
            ?: intentType?.let(OPEN_FILE_TYPES::get)
        if (open && detected == null) return null
        val mime = detected ?: providerType ?: intentType ?: "application/octet-stream"
        val bytes = resolver.openInputStream(uri)?.use { input ->
            val result = ByteArrayOutputStream()
            val chunk = ByteArray(32 * 1024)
            while (true) {
                val count = input.read(chunk, 0, minOf(chunk.size, limit - result.size() + 1))
                if (count < 0) break
                if (count == 0 || count > limit - result.size()) return null
                result.write(chunk, 0, count)
            }
            result.toByteArray()
        } ?: return null
        return bytes.size to JSObject().apply {
            put("name", name)
            put("mime", mime)
            put("bytesB64", Base64.encodeToString(bytes, Base64.NO_WRAP))
        }
    }

    private fun mimeType(value: String?): String? =
        value?.substringBefore(';')?.trim()?.lowercase()?.takeIf { it.isNotEmpty() && !it.contains('*') }

    @Suppress("DEPRECATION")
    private fun canReadSharedUri(uri: Uri): Boolean {
        if (uri.scheme == "content") {
            val authority = uri.authority?.substringAfterLast('@') ?: return false
            val provider = activity.packageManager.resolveContentProvider(authority, 0)
            return provider?.packageName != activity.packageName
        }
        if (uri.scheme != "file" || !uri.authority.isNullOrEmpty()) return false
        val file = File(uri.path ?: return false).canonicalFile
        val public = Environment.getExternalStorageDirectory().canonicalPath + File.separator
        return file.path.startsWith(public)
            && !file.path.startsWith(public + "Android" + File.separator)
    }

    private fun queryDisplayName(uri: Uri): String? {
        return try {
            activity.contentResolver.query(uri, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                val idx = c.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
                if (idx >= 0 && c.moveToFirst()) c.getString(idx) else null
            }
        } catch (e: Exception) {
            null
        }
    }

    private fun guessMime(name: String): String? = when (name.substringAfterLast('.', "").lowercase()) {
        "eml" -> "message/rfc822"
        "ics" -> "text/calendar"
        "vcf" -> "text/vcard"
        "msg" -> "application/vnd.ms-outlook"
        else -> null
    }

    // ── Badge ────────────────────────────────────────────────────────────────
    //
    // Android has no universal launcher-badge API. We update a low-importance
    // notification carrying `setNumber(count)`; whether it renders as a numeric
    // badge, a dot, or nothing is launcher-dependent (honest — reported as
    // `supported = true` only in that the API call succeeded). count == 0 clears.

    @Command
    fun setBadge(invoke: Invoke) {
        val args = invoke.parseArgs(SetBadgeArgs::class.java)
        val count = args.count.coerceAtLeast(0)
        val nm = activity.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val ch = NotificationChannel(
                    BADGE_CHANNEL_ID,
                    "Unread badge",
                    NotificationManager.IMPORTANCE_MIN,
                )
                ch.setShowBadge(true)
                nm.createNotificationChannel(ch)
            }
            if (count == 0) {
                nm.cancel(BADGE_NOTIFICATION_ID)
            } else {
                val builder = android.app.Notification.Builder(activity, BADGE_CHANNEL_ID)
                    .setSmallIcon(activity.applicationInfo.icon)
                    // The app label, which Tauri generates from productName
                    // (MW_SHELL_PRODUCT_NAME at build time, t32).
                    .setContentTitle(activity.applicationInfo.loadLabel(activity.packageManager))
                    .setContentText("$count unread")
                    .setNumber(count)
                    .setOngoing(false)
                nm.notify(BADGE_NOTIFICATION_ID, builder.build())
            }
            invoke.resolve(JSObject().apply { put("supported", true) })
        } catch (e: Exception) {
            invoke.resolve(JSObject().apply { put("supported", false) })
        }
    }

    // ── Secure store (OS keychain) ───────────────────────────────────────────
    //
    // EncryptedSharedPreferences (AES-256-GCM value encryption, keyed by a MasterKey
    // in the hardware-backed Android Keystore) is the mobile counterpart of desktop's
    // `keyring` (DPAPI / Keychain / Secret Service). The `service` namespaces the
    // store into a distinct prefs file (`mailwoman.session` vs `mailwoman.secure`) so
    // the bearer token and the key-vault-passphrase wrap never collide; `key` is the
    // item within it. The Rust `commands::keychain` module calls these via
    // `run_mobile_plugin`.

    private fun securePrefs(service: String): android.content.SharedPreferences {
        // Sanitize the service into a safe prefs file name.
        val fileName = "mw_" + service.replace(Regex("[^A-Za-z0-9_.-]"), "_")
        val masterKey = MasterKey.Builder(activity)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        return EncryptedSharedPreferences.create(
            activity,
            fileName,
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    }

    @Command
    fun keychainGet(invoke: Invoke) {
        val args = invoke.parseArgs(KeychainGetArgs::class.java)
        try {
            val value = securePrefs(args.service).getString(args.key, null)
            invoke.resolve(JSObject().apply {
                put("value", value ?: JSONObject.NULL)
            })
        } catch (e: Exception) {
            invoke.reject("keychain get ${args.service}/${args.key}: ${e.message}")
        }
    }

    @Command
    fun keychainSet(invoke: Invoke) {
        val args = invoke.parseArgs(KeychainSetArgs::class.java)
        try {
            securePrefs(args.service).edit().putString(args.key, args.value).apply()
            invoke.resolve(JSObject())
        } catch (e: Exception) {
            invoke.reject("keychain set ${args.service}/${args.key}: ${e.message}")
        }
    }

    @Command
    fun keychainDelete(invoke: Invoke) {
        val args = invoke.parseArgs(KeychainDeleteArgs::class.java)
        try {
            securePrefs(args.service).edit().remove(args.key).apply()
            invoke.resolve(JSObject())
        } catch (e: Exception) {
            invoke.reject("keychain delete ${args.service}/${args.key}: ${e.message}")
        }
    }

    // ── UnifiedPush ──────────────────────────────────────────────────────────

    @Command
    fun getDistributor(invoke: Invoke) {
        val distributor = UnifiedPush.getDistributor(activity)
        invoke.resolve(JSObject().apply {
            put("distributor", if (distributor.isNullOrEmpty()) JSONObject.NULL else distributor)
        })
    }

    @Command
    fun registerUnifiedPush(invoke: Invoke) {
        // Ensure a distributor is selected. If none is saved, auto-pick the only
        // installed one (a UI picker for the multi-distributor case is an e6/e7
        // follow-up; a single self-hosted distributor is the common path).
        if (UnifiedPush.getDistributor(activity).isNullOrEmpty()) {
            val available = UnifiedPush.getDistributors(activity)
            if (available.isEmpty()) {
                invoke.reject("no UnifiedPush distributor installed")
                return
            }
            UnifiedPush.saveDistributor(activity, available.first())
        }
        UnifiedPush.registerApp(activity)
        // The endpoint is delivered asynchronously to UnifiedPushReceiver, which
        // caches it and fires `unifiedpush://new-endpoint`. Return any cached one.
        val cached = PushBridge.cachedEndpoint(activity)
        invoke.resolve(JSObject().apply {
            put("endpoint", cached ?: JSONObject.NULL)
            put("appId", PushBridge.instance)
        })
    }

    @Command
    fun unregisterUnifiedPush(invoke: Invoke) {
        UnifiedPush.unregisterApp(activity)
        PushBridge.clearEndpoint(activity)
        invoke.resolve(JSObject())
    }

    // Called by UnifiedPushReceiver (via PushBridge) when an endpoint arrives.
    fun emitEndpoint(endpoint: String, instance: String) {
        trigger("newEndpoint", JSObject().apply {
            put("transport", "unifiedpush")
            put("endpoint", endpoint)
            put("keys", JSONObject.NULL)
            put("appId", instance)
            put("expiresAt", JSONObject.NULL)
        })
    }

    // Called on an opaque push wake — the SPA responds with a JMAP `/changes`
    // refetch (frozen §2.3). No content is carried.
    fun emitWake() {
        trigger("pushWake", JSObject())
    }
}
