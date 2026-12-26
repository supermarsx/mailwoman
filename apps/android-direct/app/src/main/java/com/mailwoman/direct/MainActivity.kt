package com.mailwoman.direct

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.InputType
import android.view.View
import android.widget.*
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class MainActivity : Activity() {
    private val prefs by lazy { getSharedPreferences("mailwoman.instances", MODE_PRIVATE) }
    private var servers = listOf<Instance>()
    private lateinit var content: LinearLayout
    private var adding = false
    private val blue = Color.rgb(32, 82, 162)
    private val ink = Color.rgb(18, 38, 73)
    private val muted = Color.rgb(75, 96, 123)
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun rounded(fill: Int) = GradientDrawable().apply {
        setColor(fill)
        cornerRadius = dp(15).toFloat()
    }
    private fun column() = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    private fun LinearLayout.put(child: View, gap: Int = 8) {
        addView(child, LinearLayout.LayoutParams(-1,-2).apply { topMargin = dp(gap) })
    }
    private fun label(value: String, size: Int = 15, tint: Int = muted, bold: Boolean = false) =
        TextView(this).apply {
            text = value
            textSize = size.toFloat()
            setTextColor(tint)
            if (bold) setTypeface(typeface, Typeface.BOLD)
        }

    private fun button(value: String, primary: Boolean = false, action: () -> Unit) =
        Button(this).apply {
            isAllCaps = false
            text = value
            setTextColor(if (primary) Color.WHITE else blue)
            background = rounded(if (primary) blue else Color.WHITE)
            minHeight = dp(48)
            setOnClickListener { action() }
        }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val rows = JSONArray(prefs.getString("servers", "[]"))
        servers = List(rows.length()) { i ->
            val item = rows.getJSONObject(i)
            Instance(item.getString("url"), item.getString("name"), item.getString("id"))
        }
        cleanRemoved()
        showList()
    }

    // Keep failed or interrupted removals queued across process restarts.
    private fun cleanRemoved() {
        val pending = prefs.getStringSet("removed", emptySet()).orEmpty().toSet()
        if (pending.isEmpty()) return
        Thread {
            val cleaned = pending.filter { id ->
                if (runCatching { java.util.UUID.fromString(id).toString() }.getOrNull() != id) return@filter false
                val profile = "webview_$id"
                runCatching {
                    for (dir in listOf(File(dataDir,"app_$profile"), File(cacheDir,profile))) {
                        // Do not follow symlinks, including links inside the profile.
                        if (dir.exists()) java.nio.file.Files.walk(dir.toPath()).use { entries ->
                            entries.sorted(Comparator.reverseOrder()).forEach { java.nio.file.Files.deleteIfExists(it) }
                        }
                    }
                }.isSuccess
            }.toSet()
            runOnUiThread {
                val remaining = prefs.getStringSet("removed", emptySet()).orEmpty() - cleaned
                prefs.edit().putStringSet("removed",remaining).apply()
                if (remaining.isNotEmpty()) Toast.makeText(this, "Some local data is still being cleared. Reopen Mailwoman to retry.", Toast.LENGTH_LONG).show()
            }
        }.start()
    }

    private fun save(next: List<Instance>): Boolean {
        val rows = JSONArray()
        next.forEach { rows.put(JSONObject().put("url",it.url).put("name",it.name).put("id",it.id)) }
        val removed = prefs.getStringSet("removed", emptySet()).orEmpty() + (servers - next.toSet()).map { it.id }
        if (!prefs.edit().putString("servers",rows.toString()).putStringSet("removed",removed).commit()) {
            Toast.makeText(this, "Unable to save instances", Toast.LENGTH_LONG).show()
            return false
        }
        servers = next
        return true
    }

    private fun screen(title: String, hint: String) {
        val inset = maxOf(dp(20), (resources.displayMetrics.widthPixels - dp(560)) / 2)
        content = column().apply {
            setPadding(inset, dp(36), inset, dp(36))
            put(label("MAILWOMAN", 13, blue, true).apply { letterSpacing = 0.14f })
            put(label(title, 28, ink, true))
            put(label(hint), 10)
        }
        setContentView(ScrollView(this).apply {
            setBackgroundColor(Color.rgb(241,246,252))
            addView(content)
        })
    }

    private fun showList() {
        adding = false
        if (servers.isEmpty()) return add()
        screen("Your instances", "Choose where to open your mailbox. Each instance has its own sign-in.")
        for (server in servers) {
            val card = column().apply {
                background = rounded(Color.WHITE)
                setPadding(dp(16),dp(12),dp(16),dp(8))
                put(label(server.title, 19, ink, true))
                put(label(server.url, 14), 3)
                val row = LinearLayout(this@MainActivity)
                row.addView(button("Open",true) { open(server) }, LinearLayout.LayoutParams(0,-2,1f))
                row.addView(button("Remove") { remove(server) }, LinearLayout.LayoutParams(0,-2,1f))
                put(row, 14)
                setOnClickListener { open(server) }
            }
            content.put(card, 18)
        }
        content.put(button("+ Add instance") { add() }, 22)
    }

    private fun open(server: Instance) {
        startActivity(Intent(this, InstanceActivity::class.java)
            .putExtra("url",server.url).putExtra("profile",server.id).putExtra("label",server.name))
    }

    private fun remove(server: Instance) {
        AlertDialog.Builder(this).setTitle("Remove ${server.title}?")
            .setMessage("Remove this sign-in and local data, including offline drafts, from this device? Mail on the server will be kept.")
            .setNegativeButton("Cancel",null).setPositiveButton("Remove") { _,_ ->
                if (save(servers - server)) {
                    showList()
                    cleanRemoved()
                }
            }.show()
    }

    private fun add() {
        adding = true
        screen("Add instance", "Enter the HTTPS address you use to open Mailwoman in a browser. Sign in on that site.")
        fun field(title: String, placeholder: String, type: Int): EditText {
            content.put(label(title, 14, ink, true), 22)
            return EditText(this).apply {
                setSingleLine(true)
                inputType = type
                hint = placeholder
                contentDescription = title
                setTextColor(ink)
                setHintTextColor(muted)
                textSize = 16f
                background = rounded(Color.WHITE)
                setPadding(dp(14),dp(14),dp(14),dp(14))
                content.put(this)
            }
        }
        val url = field("Mailwoman address", "https://mail.example.org", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI)
        val name = field("Display name (optional)", "Work or personal", InputType.TYPE_CLASS_TEXT)
        val error = label("", 14, Color.rgb(157, 36, 47)).apply { accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE }
        content.put(error)
        content.put(button("Save and open",true) {
            val server = runCatching { Instance(canonicalServer(url.text.toString()),name.text.toString().trim()) }.getOrNull()
            if (server == null) {
                error.text = "Use an HTTPS address without credentials, query or fragment and a name up to 60 characters."
            } else if (servers.any { it.url == server.url }) {
                error.text = "This instance is already saved."
            } else if (save(servers + server)) {
                showList()
                open(server)
            }
        }, 12)
        if (servers.isNotEmpty()) content.put(button("Cancel") { showList() })
    }

    @Deprecated("Platform back callback")
    override fun onBackPressed() {
        if (adding && servers.isNotEmpty()) showList() else finish()
    }
}
