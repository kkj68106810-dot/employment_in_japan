package app.koho.extract

import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL

data class FetchedPage(val url: String, val html: String)

fun interface HtmlFetcher {
    fun fetch(rawUrl: String): FetchedPage
}

class PageFetcher(
    private val lookup: (String) -> List<String> = { host ->
        java.net.InetAddress.getAllByName(host).mapNotNull { it.hostAddress }
    },
) : HtmlFetcher {
    override fun fetch(rawUrl: String): FetchedPage {
        var current = UrlGuard.assertPublicHttpUrl(rawUrl)
        repeat(6) {
            UrlGuard.assertResolved(current.host.orEmpty(), lookup)
            val connection = (URL(current.toString()).openConnection() as HttpURLConnection).apply {
                instanceFollowRedirects = false
                connectTimeout = UrlGuard.TIMEOUT_MS
                readTimeout = UrlGuard.TIMEOUT_MS
                requestMethod = "GET"
                setRequestProperty("Accept", "text/html,application/xhtml+xml;q=0.9,text/plain;q=0.5")
                setRequestProperty("User-Agent", "koho-job-tracker/0.1 (personal job hunt; android)")
            }
            try {
                val status = connection.responseCode
                if (status in 300..399) {
                    val location = connection.getHeaderField("Location")
                        ?: throw GuardError("리다이렉트 주소가 없습니다.")
                    current = UrlGuard.assertPublicHttpUrl(current.resolve(location).toString())
                    return@repeat
                }
                if (status !in 200..299) {
                    if (UrlGuard.isAuthUrl(current.toString()) || status == 401 || status == 403) {
                        throw UrlGuard.loginWallError()
                    }
                    throw GuardError("페이지를 열지 못했습니다 ($status).")
                }
                if (UrlGuard.isAuthUrl(current.toString())) throw UrlGuard.loginWallError()
                val type = connection.contentType.orEmpty()
                if (type.isNotEmpty() && !Regex("text/html|application/xhtml\\+xml|text/plain", RegexOption.IGNORE_CASE).containsMatchIn(type)) {
                    throw GuardError("HTML 페이지가 아닙니다.")
                }
                val declared = connection.contentLength
                if (declared > UrlGuard.MAX_BYTES) throw GuardError("페이지가 너무 큽니다.")
                val html = readLimited(connection)
                return FetchedPage(current.toString(), html)
            } catch (error: GuardError) {
                throw error
            } catch (error: java.net.SocketTimeoutException) {
                throw GuardError("응답 시간이 초과되었습니다.")
            } catch (_: Exception) {
                throw GuardError("페이지를 가져오지 못했습니다.")
            } finally {
                connection.disconnect()
            }
        }
        if (UrlGuard.isAuthUrl(current.toString())) throw UrlGuard.loginWallError()
        throw GuardError("리다이렉트가 너무 많습니다.")
    }

    private fun readLimited(connection: HttpURLConnection): String {
        val input = connection.inputStream
        val out = ByteArrayOutputStream()
        val buffer = ByteArray(8 * 1024)
        var total = 0
        while (true) {
            val read = input.read(buffer)
            if (read < 0) break
            total += read
            if (total > UrlGuard.MAX_BYTES) throw GuardError("페이지가 너무 큽니다.")
            out.write(buffer, 0, read)
        }
        return out.toString(Charsets.UTF_8.name())
    }
}

fun URI.resolve(location: String): URI = this.resolve(URI(location))
