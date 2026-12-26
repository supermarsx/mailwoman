package com.mailwoman.direct

import java.net.URI
import java.util.Locale
import java.util.UUID

/** An opaque local profile ID, never derived from an account or URL. */
data class Instance(val url: String, val name: String, val id: String = UUID.randomUUID().toString()) {
    init {
        require(UUID.fromString(id).toString() == id && canonicalServer(url) == url)
        require(name.length <= 60 && name.none { it.isISOControl() })
    }

    val title get() = name.ifBlank { URI(url).host }

    fun owns(link: String): Boolean = runCatching {
        val target = URI(link)
        val home = URI(url)
        target.scheme.equals("https", true) && target.userInfo == null &&
            target.host.equals(home.host, true) && target.port in
            (if (home.port == -1) listOf(-1, 443) else listOf(home.port))
    }.getOrDefault(false)
}

/** The trailing slash matters for instances served below a deployment prefix. */
fun canonicalServer(input: String): String {
    val value = input.trim()
    require(value.length in 1..2048 && value.none { it.isWhitespace() || it.isISOControl() || it == '\\' })
    val uri = URI(if (value.contains("://")) value else "https://$value")
    require(uri.scheme.equals("https", true) && uri.rawUserInfo == null && uri.rawQuery == null && uri.rawFragment == null)
    val host = requireNotNull(uri.host).lowercase(Locale.ROOT)
    require(!host.endsWith('.') && '%' !in host && !uri.rawAuthority.endsWith(':'))
    require(uri.port == -1 || uri.port in 1..65535)
    val port = if (uri.port in listOf(-1, 443)) "" else ":${uri.port}"
    val path = uri.rawPath.trimEnd('/')
    require(!path.contains("//") && path.split('/').all {
        it != "." && it != ".." && it.matches(Regex("[a-zA-Z0-9._~-]*"))
    })
    return "https://$host$port$path/"
}
