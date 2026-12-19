package app.koho.extract

import java.net.InetAddress
import java.net.URI

class GuardError(message: String, val loginWall: Boolean = false) : Exception(message)

object UrlGuard {
    const val LOGIN_MESSAGE = "이 페이지는 로그인 뒤에 있습니다. 화면의 글을 붙여 넣으면 같은 방식으로 채웁니다."
    const val MAX_BYTES = 1_500_000
    const val TIMEOUT_MS = 8_000

    fun isAuthUrl(raw: String): Boolean {
        val url = try {
            URI(raw)
        } catch (_: Exception) {
            return false
        }
        val host = url.host?.lowercase().orEmpty()
        val path = url.path?.lowercase().orEmpty()
        if (Regex("""/(login|sign_in|signin|sessions/new|users/sign_in)(/|$)""").containsMatchIn(path)) return true
        if (Regex("""/auth(/|$)""").containsMatchIn(path) || Regex("""/u/login(/|$)""").containsMatchIn(path)) return true
        if (host.startsWith("auth.")) return true
        if (Regex("""/error/\d+""").containsMatchIn(path) && (host.startsWith("id.") || host.contains("auth"))) return true
        return false
    }

    fun loginWallError(): GuardError = GuardError(LOGIN_MESSAGE, loginWall = true)

    fun isBlockedAddress(address: String): Boolean {
        val host = address.trim().removePrefix("[").removeSuffix("]").lowercase()
        if (host.isEmpty()) return true
        if (host == "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true
        if (host == "0.0.0.0" || host == "::" || host == "::1" || host == "metadata.google.internal") return true
        val v4 = ipv4Parts(host)
        if (v4 != null) {
            val a = v4[0]
            val b = v4[1]
            if (a == 0 || a == 10 || a == 127) return true
            if (a == 169 && b == 254) return true
            if (a == 172 && b in 16..31) return true
            if (a == 192 && b == 168) return true
            if (a == 100 && b in 64..127) return true
            if (a >= 224) return true
            return false
        }
        if (host.contains(":")) {
            val head = host.substringBefore("::")
            if (host == "::1" || head.startsWith("fc") || head.startsWith("fd") || head.startsWith("fe80")) return true
        }
        return false
    }

    fun assertPublicHttpUrl(raw: String): URI {
        val trimmed = raw.trim()
        val url = try {
            URI(trimmed)
        } catch (_: Exception) {
            throw GuardError("주소를 확인해 주세요.")
        }
        val scheme = url.scheme?.lowercase()
        if (scheme != "http" && scheme != "https") {
            throw GuardError("http 또는 https 주소만 가져올 수 있습니다.")
        }
        if (!url.userInfo.isNullOrEmpty()) {
            throw GuardError("이 주소는 가져올 수 없습니다.")
        }
        val host = url.host?.removePrefix("[")?.removeSuffix("]")?.lowercase().orEmpty()
        if (host.isEmpty() || isBlockedAddress(host)) {
            throw GuardError("이 주소는 가져올 수 없습니다.")
        }
        return url
    }

    fun assertResolved(hostname: String, lookup: (String) -> List<String> = ::defaultLookup) {
        val host = hostname.removePrefix("[").removeSuffix("]")
        if (isBlockedAddress(host)) throw GuardError("이 주소는 가져올 수 없습니다.")
        if (Regex("""^\d{1,3}(\.\d{1,3}){3}$""").matches(host) || host.contains(":")) return
        val records = try {
            lookup(host)
        } catch (_: Exception) {
            throw GuardError("주소를 찾지 못했습니다.")
        }
        if (records.isEmpty() || records.any { isBlockedAddress(it) }) {
            throw GuardError("이 주소는 가져올 수 없습니다.")
        }
    }

    private fun defaultLookup(host: String): List<String> =
        InetAddress.getAllByName(host).mapNotNull { it.hostAddress }

    private fun ipv4Parts(host: String): IntArray? {
        val match = Regex("""^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$""").matchEntire(host) ?: return null
        val parts = match.groupValues.drop(1).map { it.toInt() }
        if (parts.any { it > 255 }) return null
        return parts.toIntArray()
    }
}
