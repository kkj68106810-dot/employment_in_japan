package app.koho.extract

import app.koho.domain.SourceId
import java.net.URI

object SourceFromUrl {
    private val hosts = listOf(
        "findy-code.io" to SourceId.FINDY,
        "findy.co.jp" to SourceId.FINDY,
        "green-japan.com" to SourceId.GREEN,
        "bizreach.jp" to SourceId.BIZREACH,
        "bizreach.co.jp" to SourceId.BIZREACH,
        "lapras.com" to SourceId.LAPRAS,
        "doda.jp" to SourceId.DODA,
        "mynavi.jp" to SourceId.MYNAVI,
        "forkwell.com" to SourceId.FORKWELL,
        "wantedly.com" to SourceId.WANTEDLY,
        "japan-dev.com" to SourceId.JAPANDEV,
        "linkedin.com" to SourceId.LINKEDIN,
    )

    fun hostnameOf(raw: String): String = try {
        URI(raw).host?.removePrefix("[")?.removeSuffix("]")?.lowercase().orEmpty()
    } catch (_: Exception) {
        ""
    }

    fun sourceFromHost(hostname: String): SourceId {
        val host = hostname.lowercase()
        return hosts.firstOrNull { host == it.first || host.endsWith(".${it.first}") }?.second ?: SourceId.OTHER
    }

    fun sourceFromUrl(raw: String): SourceId = sourceFromHost(hostnameOf(raw))
}
