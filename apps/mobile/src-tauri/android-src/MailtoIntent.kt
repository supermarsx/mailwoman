package com.mailwoman.mobile

import android.content.Intent

/** Tauri handles VIEW. Keep Android's SENDTO mailto entry point equivalent. */
internal fun normalizeMailtoIntent(intent: Intent?): Intent? =
    if (intent?.action == Intent.ACTION_SENDTO &&
        intent.data?.scheme?.equals("mailto", ignoreCase = true) == true
    ) {
        Intent(intent).setAction(Intent.ACTION_VIEW)
    } else intent
