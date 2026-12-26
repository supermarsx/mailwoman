package com.mailwoman.direct

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Process
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.webkit.*
import android.widget.*
import java.net.URL
import javax.net.ssl.HttpsURLConnection

/**
 * Runs in a private secondary process. The WebView storage suffix must be set
 * before the first WebKit call and cannot be changed in a live process.
 */
class InstanceActivity : Activity() {
    private lateinit var browser: WebView
    private lateinit var server: Instance
    private lateinit var address: TextView
    private var upload: ValueCallback<Array<Uri>>? = null
    private var download: String? = null
    private var saving = false
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        server = Instance(intent.getStringExtra("url")!!, intent.getStringExtra("label")!!,
            intent.getStringExtra("profile")!!)
        if (profile == null) {
            WebView.setDataDirectorySuffix(server.id)
            profile = server.id
        } else if (profile != server.id) {
            // A second launch raced the previous viewer's shutdown. Never
            // navigate another instance in an already initialized profile.
            Toast.makeText(this, "Please reopen the instance.", Toast.LENGTH_SHORT).show()
            finish()
            return
        }
        val panel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val toolbar = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.rgb(23,51,95))
        }
        fun control(title: String, onTap: () -> Unit) = Button(this).apply {
            isAllCaps = false
            text = title
            setTextColor(Color.WHITE)
            minWidth = dp(48)
            minimumWidth = dp(48)
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener { onTap() }
        }
        toolbar.addView(control("‹ Instances") { leave() })
        address = TextView(this).apply {
            setTextColor(Color.WHITE)
            textSize = 14f
            text = server.url
            maxLines = 2
            setOnClickListener {
                AlertDialog.Builder(this@InstanceActivity).setTitle(server.title)
                    .setMessage(text).setPositiveButton("OK",null).show()
            }
        }
        toolbar.addView(address, LinearLayout.LayoutParams(0,-2,1f))
        toolbar.addView(control("↻") { browser.loadUrl(server.url) }.apply {
            textSize = 22f
            contentDescription = "Reopen instance"
        })
        panel.addView(toolbar, -1, dp(52))
        val progress = ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal)
        panel.addView(progress, -1, dp(3))
        browser = WebView(this)
        panel.addView(browser, LinearLayout.LayoutParams(-1,0,1f))
        setContentView(panel)
        with(browser.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(browser,false)
        browser.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (!request.isForMainFrame) return false
                val uri = request.url
                if (uri.scheme != "https" || uri.userInfo != null) return true
                // Keep identity-provider redirects in this profile. A link clicked
                // in a message should open in the user's browser instead.
                if (request.hasGesture() && !request.isRedirect && !server.owns(uri.toString())) {
                    AlertDialog.Builder(this@InstanceActivity).setTitle("Open ${uri.host}?")
                        .setMessage("For single sign-on, continue in this instance.")
                        .setNeutralButton("Cancel",null)
                        .setNegativeButton("Browser") { _,_ -> runCatching { startActivity(Intent(Intent.ACTION_VIEW,uri)) } }
                        .setPositiveButton("Continue") { _,_ -> view.loadUrl(uri.toString()) }.show()
                    return true
                }
                return false
            }
            override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                address.text = if (server.owns(url)) server.url else Uri.parse(url).authority.orEmpty()
                progress.visibility = View.VISIBLE
            }
            override fun onPageFinished(view: WebView, url: String) {
                progress.visibility = View.INVISIBLE
                CookieManager.getInstance().flush()
            }
        }
        browser.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, value: Int) {
                progress.progress = value
                progress.visibility = if (value >= 100) View.INVISIBLE else View.VISIBLE
            }
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                if (!server.owns(view.url.orEmpty()) || upload != null) return false
                upload = callback
                runCatching {
                    startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.mode == FileChooserParams.MODE_OPEN_MULTIPLE), 1)
                }.onFailure { upload = null; callback.onReceiveValue(null) }
                return true
            }
        }
        browser.setDownloadListener { url,_,disposition,mime,_ ->
            if (!server.owns(url) || download != null || saving) {
                toast("Only direct file links on this instance can be saved.")
            } else {
                download = url
                runCatching {
                    startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .setType(mime ?: "application/octet-stream").addCategory(Intent.CATEGORY_OPENABLE)
                        .putExtra(Intent.EXTRA_TITLE,URLUtil.guessFileName(url,disposition,mime)),2)
                }.onFailure { download = null; toast("Unable to open the file picker.") }
            }
        }
        browser.loadUrl(server.url)
    }

    private fun toast(text: String) = Toast.makeText(this,text,Toast.LENGTH_LONG).show()

    @Deprecated("Platform file picker callback")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode,resultCode,data)
        val result = data?.takeIf { resultCode == RESULT_OK }
        if (requestCode == 1) {
            val clips = result?.clipData
            val files = if (clips != null) List(clips.itemCount) { clips.getItemAt(it).uri }
                else listOfNotNull(result?.data)
            upload?.onReceiveValue(files.filter { it?.scheme == "content" }.toTypedArray().takeIf { it.isNotEmpty() })
            upload = null
        }
        if (requestCode == 2) {
            val url = download ?: return
            download = null
            val uri = result?.data?.takeIf { it.scheme == "content" } ?: return
            val cookie = CookieManager.getInstance().getCookie(url)
            saving = true
            Thread {
                val ok = runCatching {
                    val connection = URL(url).openConnection() as HttpsURLConnection
                    try {
                        connection.instanceFollowRedirects = false
                        connection.connectTimeout = 15000
                        connection.readTimeout = 30000
                        cookie?.let { connection.setRequestProperty("Cookie",it) }
                        check(connection.responseCode == 200)
                        connection.inputStream.use { input ->
                            checkNotNull(contentResolver.openOutputStream(uri)).use { input.copyTo(it) }
                        }
                    } finally { connection.disconnect() }
                }.isSuccess
                runOnUiThread { saving = false; toast(if (ok) "File saved" else "Download failed") }
            }.start()
        }
    }

    private fun leave() {
        if (saving) toast("Wait for the file to finish saving.") else finish()
    }

    @Deprecated("Platform back callback")
    override fun onBackPressed() {
        if (browser.canGoBack()) browser.goBack() else leave()
    }

    override fun onDestroy() {
        if (::browser.isInitialized) {
            CookieManager.getInstance().flush()
            browser.destroy()
        }
        super.onDestroy()
        // Only this private viewer process ends. The instance picker stays alive.
        if (isFinishing && android.app.Application.getProcessName().endsWith(":instance")) Process.killProcess(Process.myPid())
    }

    companion object { private var profile: String? = null }
}

