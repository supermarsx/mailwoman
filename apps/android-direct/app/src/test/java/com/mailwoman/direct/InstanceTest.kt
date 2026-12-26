package com.mailwoman.direct

import org.junit.Assert.*
import org.junit.Test

class InstanceTest {
    @Test fun canonicalBasePreservesDeployments() {
        assertEquals("https://example.org/", canonicalServer(" example.ORG:443 "))
        assertEquals("https://example.org:8443/work/", canonicalServer("https://Example.org:8443/work/"))
        assertNotEquals(canonicalServer("mail.example/a"),canonicalServer("mail.example/b"))
    }

    @Test fun unsafeAddressesAreRejected() {
        for (invalid in listOf("", "http://host", "file:///test", "https://a@b", "https://a/?token=1",
            "https://foo/#route", "a:99999", "a b", "a/../secret", "a/%2e%2e/b", "foo\\bar", "a:")) {
            assertThrows(IllegalArgumentException::class.java) {
                try { canonicalServer(invalid) } catch (_: java.net.URISyntaxException) { throw IllegalArgumentException() }
            }
        }
    }

    @Test fun eachRegistrationUsesAnIndependentStorageKey() {
        val a = Instance("https://mail.example/","Work")
        assertNotEquals(a.id, a.copy(id = Instance(a.url,"Work").id).id)
        assertThrows(IllegalArgumentException::class.java) { Instance(a.url,"", "../x") }
        assertTrue(a.owns("https://mail.example:443/api/me"))
        assertFalse(a.owns("https://mail.example.bad/"))
        assertFalse(a.owns("http://mail.example/"))
        assertFalse(a.owns("https://mail.example:444/"))
    }
}
