package app.koho.extract

object HtmlText {
    private val named = mapOf(
        "amp" to "&",
        "lt" to "<",
        "gt" to ">",
        "quot" to "\"",
        "apos" to "'",
        "nbsp" to " ",
    )

    fun decode(value: String): String {
        var out = Regex("&#x([0-9a-f]+);", RegexOption.IGNORE_CASE).replace(value) { match ->
            safeChar(match.groupValues[1].toInt(16))
        }
        out = Regex("&#(\\d+);").replace(out) { match ->
            safeChar(match.groupValues[1].toInt())
        }
        return Regex("&([a-z]+);", RegexOption.IGNORE_CASE).replace(out) { match ->
            named[match.groupValues[1].lowercase()] ?: match.value
        }
    }

    private fun safeChar(code: Int): String {
        if (code < 0 || code > 0x10FFFF) return ""
        return try {
            String(Character.toChars(code))
        } catch (_: Exception) {
            ""
        }
    }

    fun htmlToText(html: String): String {
        val withLinks = Regex("""<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>""", RegexOption.IGNORE_CASE)
            .replace(html) { " ${it.groupValues[1]} " }
        return decode(withLinks)
            .replace(Regex("<script[\\s\\S]*?</script>", RegexOption.IGNORE_CASE), " ")
            .replace(Regex("<style[\\s\\S]*?</style>", RegexOption.IGNORE_CASE), " ")
            .replace(Regex("<br\\s*/?>", RegexOption.IGNORE_CASE), "\n")
            .replace(Regex("</(p|div|tr|li|h[1-6]|table|section|article)>", RegexOption.IGNORE_CASE), "\n")
            .replace(Regex("<[^>]+>"), " ")
            .replace(Regex("[ \\t]+\\n"), "\n")
            .replace(Regex("\\n{3,}"), "\n\n")
            .replace(Regex("[ \\t]{2,}"), " ")
            .trim()
    }

    private val urlRe = Regex("""https?://[^\s<>"')\]]+""", RegexOption.IGNORE_CASE)

    fun extractLinks(value: String): List<String> {
        val found = urlRe.findAll(value).map { it.value.replace(Regex("[.,;:，。]+$"), "") }.toList()
        return found.distinct()
    }

    fun clipLine(value: String, max: Int): String {
        val trimmed = value.trim().replace(Regex("\\s+"), " ")
        return if (trimmed.length <= max) trimmed else trimmed.take(max)
    }

    fun firstHttpUrl(value: String): String? = extractLinks(value).firstOrNull()
}
