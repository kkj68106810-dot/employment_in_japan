package app.koho.extract

import app.koho.domain.CompanyType
import app.koho.domain.HousingAllowance
import app.koho.domain.PageExtraction
import app.koho.domain.PostingPatch
import app.koho.domain.SourceId
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

object JobPageExtractor {
    private val boardNames = setOf(
        "findy", "green", "bizreach", "ビズリーチ", "lapras", "doda",
        "マイナビ転職", "マイナビ", "forkwell", "wantedly", "japan dev", "linkedin",
    )

    fun extractJobText(text: String, pageUrl: String = ""): PageExtraction {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) {
            return PageExtraction(
                loginWall = false,
                via = "붙여넣은 글",
                warnings = listOf("붙여넣은 글이 비어 있습니다."),
                patch = PostingPatch(),
                salaryKnown = false,
                remoteKnown = false,
            )
        }
        return fromText(trimmed, pageUrl, "", "붙여넣은 글")
    }

    fun extractJobPage(html: String, pageUrl: String): PageExtraction {
        val jobs = readJsonLdJobs(html)
        if (jobs.isNotEmpty()) {
            val structured = fromJsonLd(jobs.first(), pageUrl)
            val extra = signalsPatch(SignalExtractor.extract(HtmlText.htmlToText(html)))
            val merged = mergePatch(structured.patch, extra)
            return structured.copy(
                patch = merged,
                salaryKnown = structured.salaryKnown || extra.salaryMin != null || extra.salaryMax != null,
                remoteKnown = structured.remoteKnown || extra.remoteDays != null,
            )
        }
        if (looksLikeLoginWall(html, pageUrl)) {
            return PageExtraction(
                loginWall = true,
                via = "페이지",
                warnings = emptyList(),
                patch = PostingPatch(url = pageUrl, source = SourceFromUrl.sourceFromUrl(pageUrl)),
                salaryKnown = false,
                remoteKnown = false,
            )
        }
        val title = metaContent(html, "og:title").ifEmpty { pageTitle(html) }
        val description = metaContent(html, "og:description").ifEmpty { metaContent(html, "description") }
        val siteName = usableBoardName(metaContent(html, "og:site_name"))
        val text = HtmlText.htmlToText(html)
        val extracted = fromText(
            "$description\n$text",
            pageUrl,
            title,
            if (title.isNotEmpty() && description.isNotEmpty()) "Open Graph" else "페이지 본문",
        )
        var patch = extracted.patch
        if (siteName.isNotEmpty() && patch.companyName.isNullOrEmpty()) {
            patch = patch.copy(companyName = siteName)
        }
        val source = SourceFromUrl.sourceFromUrl(pageUrl)
        patch = if (source != SourceId.OTHER) {
            patch.copy(source = source)
        } else if (patch.source == null) {
            patch.copy(source = SourceId.OTHER)
        } else {
            patch
        }
        return extracted.copy(patch = patch)
    }

    private fun metaContent(html: String, key: String): String {
        val patterns = listOf(
            Regex("""<meta[^>]+(?:property|name)=["']$key["'][^>]+content=["']([^"']*)["'][^>]*>""", RegexOption.IGNORE_CASE),
            Regex("""<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']$key["'][^>]*>""", RegexOption.IGNORE_CASE),
        )
        for (pattern in patterns) {
            val match = pattern.find(html)
            if (match != null) return HtmlText.decode(match.groupValues[1]).trim()
        }
        return ""
    }

    private fun pageTitle(html: String): String {
        val match = Regex("<title[^>]*>([\\s\\S]*?)</title>", RegexOption.IGNORE_CASE).find(html)
        return match?.groupValues?.get(1)?.let { HtmlText.decode(it).replace(Regex("\\s+"), " ").trim() }.orEmpty()
    }

    private fun looksLikeLoginWall(html: String, pageUrl: String): Boolean {
        val url = pageUrl.lowercase()
        if (Regex("""/(login|sign_in|signin|sessions/new|users/sign_in)(/|$|\?)""").containsMatchIn(url)) return true
        val text = HtmlText.htmlToText(html).take(5000)
        val summary = listOf(
            metaContent(html, "og:title"),
            metaContent(html, "og:description"),
            metaContent(html, "description"),
            text,
        ).joinToString("\n")
        val lower = summary.lowercase()
        val loginHits = listOf("ログイン", "ログインしてください", "会員登録", "サインイン", "sign in", "log in")
            .count { lower.contains(it.lowercase()) }
        val hasJob = Regex("年収|職務|応募|給与|万円|jobposting|エンジニア", RegexOption.IGNORE_CASE).containsMatchIn(summary)
        if (loginHits >= 1 && !hasJob && text.length < 2800) return true
        if (loginHits >= 2 && !hasJob) return true
        return false
    }

    private fun readJsonLdJobs(html: String): List<JSONObject> {
        val jobs = mutableListOf<JSONObject>()
        val re = Regex("""<script[^>]*type=["']application/ld\+json["'][^>]*>([\s\S]*?)</script>""", RegexOption.IGNORE_CASE)
        for (match in re.findAll(html)) {
            try {
                val parsed = JSONTokener(HtmlText.decode(match.groupValues[1])).nextValue()
                val nodes = mutableListOf<JSONObject>()
                flattenLd(parsed, nodes)
                jobs += nodes.filter { isJobPosting(it) }
            } catch (_: Exception) {
                // Broken JSON-LD is ignored; the page can still be read as text.
            }
        }
        return jobs
    }

    private fun flattenLd(node: Any?, out: MutableList<JSONObject>) {
        when (node) {
            is JSONArray -> {
                for (i in 0 until node.length()) flattenLd(node.opt(i), out)
            }
            is JSONObject -> {
                if (node.has("@graph")) flattenLd(node.opt("@graph"), out)
                out += node
            }
        }
    }

    private fun isJobPosting(node: JSONObject): Boolean {
        val raw = node.opt("@type") ?: return false
        val types = when (raw) {
            is JSONArray -> (0 until raw.length()).map { raw.opt(it).toString() }
            else -> listOf(raw.toString())
        }
        return types.any { it.lowercase().endsWith("jobposting") }
    }

    private fun textValue(value: Any?): String {
        return when (value) {
            null, JSONObject.NULL -> ""
            is String -> value.trim()
            is Number -> value.toString()
            is JSONObject -> value.optString("name").trim()
            else -> ""
        }
    }

    private fun numberValue(value: Any?): Double? {
        return when (value) {
            is Number -> value.toDouble()
            is String -> value.trim().toDoubleOrNull()
            else -> null
        }
    }

    private fun yenToMan(amount: Double?, unitText: String): Int? {
        if (amount == null || amount <= 0) return null
        val yearly = if (unitText.contains("month", ignoreCase = true)) amount * 12 else amount
        val man = if (yearly >= 100000) Math.round(yearly / 10000.0).toInt() else Math.round(yearly).toInt()
        if (man < 150 || man > 9999) return null
        return man
    }

    private fun salaryFromLd(node: JSONObject): Triple<Int?, Int?, Boolean> {
        val base = node.optJSONObject("baseSalary") ?: return Triple(null, null, false)
        val value = base.optJSONObject("value") ?: base
        val unit = value.optString("unitText")
        val min = yenToMan(numberValue(value.opt("minValue")) ?: numberValue(value.opt("value")), unit)
        val max = yenToMan(numberValue(value.opt("maxValue")), unit)
        if (min == null && max == null) return Triple(null, null, false)
        return Triple(min, max, true)
    }

    private fun tidyLocation(value: String): String {
        val parts = value.split(Regex("\\s+")).filter { it.isNotEmpty() }
        val out = mutableListOf<String>()
        for (part in parts) {
            if (out.lastOrNull()?.equals(part, ignoreCase = true) == true) continue
            out += part
        }
        return out.joinToString(" ").take(120)
    }

    private fun locationFromLd(node: JSONObject): String {
        val raw = node.opt("jobLocation") ?: return ""
        val places = when (raw) {
            is JSONArray -> (0 until raw.length()).map { raw.opt(it) }
            else -> listOf(raw)
        }
        for (place in places) {
            val obj = place as? JSONObject ?: continue
            val address = obj.optJSONObject("address") ?: obj
            val parts = listOf("addressRegion", "addressLocality", "streetAddress")
                .map { address.optString(it).trim() }
                .filter { it.isNotEmpty() }
            if (parts.isNotEmpty()) return tidyLocation(parts.joinToString(" "))
        }
        return ""
    }

    private fun employmentNote(node: JSONObject): String {
        val raw = node.opt("employmentType") ?: return ""
        val types = when (raw) {
            is JSONArray -> (0 until raw.length()).map { raw.opt(it).toString().uppercase() }
            else -> listOf(raw.toString().uppercase())
        }
        val labels = mutableListOf<String>()
        if (types.any { it.contains("FULL_TIME") || it.contains("FULLTIME") }) labels += "正社員"
        if (types.any { it.contains("CONTRACTOR") || it.contains("CONTRACT") }) labels += "契約"
        if (types.any { it.contains("TEMPORARY") }) labels += "派遣"
        if (types.any { it.contains("PART_TIME") }) labels += "アルバイト"
        return if (labels.isEmpty()) "" else "고용 형태: ${labels.joinToString(", ")}"
    }

    private fun fromJsonLd(node: JSONObject, pageUrl: String): PageExtraction {
        val description = HtmlText.htmlToText(textValue(node.opt("description")))
        val signals = SignalExtractor.extract(
            "${textValue(node.opt("title"))}\n$description\n${textValue(node.opt("jobLocationType"))}",
        )
        val salary = salaryFromLd(node)
        val location = locationFromLd(node).ifEmpty { signals.location }
        val warnings = mutableListOf<String>()
        val telecommute = node.optString("jobLocationType").uppercase().contains("TELECOMMUTE")
        if (telecommute && !signals.remoteKnown) {
            warnings += "원격(TELECOMMUTE)이라고만 되어 있습니다. 주간 일수를 확인해 주세요."
        }
        val notes = listOf(employmentNote(node), signals.notes).filter { it.isNotEmpty() }.joinToString("\n")
        val org = textValue(node.opt("hiringOrganization"))
        val title = textValue(node.opt("title"))
        var patch = PostingPatch(
            url = pageUrl,
            source = SourceFromUrl.sourceFromUrl(textValue(node.opt("url")).ifEmpty { pageUrl }),
        )
        if (org.isNotEmpty()) patch = patch.copy(companyName = org.take(80))
        if (title.isNotEmpty()) patch = patch.copy(position = title.take(120))
        if (salary.third || signals.salaryKnown) {
            patch = patch.copy(
                salaryMin = if (salary.third) salary.first else signals.salaryMin,
                salaryMax = if (salary.third) salary.second else signals.salaryMax,
            )
        }
        if (signals.remoteKnown) patch = patch.copy(remoteDays = signals.remoteDays)
        if (location.isNotEmpty()) patch = patch.copy(location = location)
        companyTypeOf(signals.companyType)?.let { patch = patch.copy(companyType = it) }
        housingOf(signals.housingAllowance)?.let { patch = patch.copy(housingAllowance = it) }
        if (signals.techStack.isNotEmpty()) patch = patch.copy(techStack = signals.techStack)
        if (notes.isNotEmpty()) patch = patch.copy(notes = notes)
        if (location.isEmpty() && telecommute) patch = patch.copy(location = "フルリモート")
        return PageExtraction(
            loginWall = false,
            via = "JSON-LD",
            warnings = warnings,
            patch = patch,
            salaryKnown = salary.third || signals.salaryKnown,
            remoteKnown = signals.remoteKnown,
        )
    }

    private fun splitTitle(title: String): Pair<String, String> {
        val cleaned = title.replace(Regex("\\s+"), " ").trim()
        val bracket = Regex("""^【([^】]{2,40})】\s*(.{2,80})$""").find(cleaned)
        if (bracket != null) return bracket.groupValues[1].trim() to bracket.groupValues[2].trim()
        val parts = cleaned.split(Regex("""\s*[/／|｜]\s*|\s+[-–—]\s+""")).map { it.trim() }.filter { it.isNotEmpty() }
        if (parts.size >= 2) {
            val left = parts[0]
            val right = parts[1]
            val leftJob = Regex("エンジニア|デザイナー|マネージャ|マネージャー|職|Engineer|Designer|Manager", RegexOption.IGNORE_CASE)
                .containsMatchIn(left)
            return if (leftJob) right.take(80) to left.take(120) else left.take(80) to right.take(120)
        }
        return "" to cleaned.take(120)
    }

    private fun usableBoardName(name: String): String {
        val trimmed = name.trim()
        if (trimmed.isEmpty() || trimmed.lowercase() in boardNames) return ""
        return trimmed.take(80)
    }

    private fun signalsPatch(signals: Signals): PostingPatch {
        var patch = PostingPatch()
        if (signals.salaryKnown) patch = patch.copy(salaryMin = signals.salaryMin, salaryMax = signals.salaryMax)
        if (signals.remoteKnown) patch = patch.copy(remoteDays = signals.remoteDays)
        if (signals.location.isNotEmpty()) patch = patch.copy(location = signals.location)
        companyTypeOf(signals.companyType)?.let { patch = patch.copy(companyType = it) }
        housingOf(signals.housingAllowance)?.let { patch = patch.copy(housingAllowance = it) }
        if (signals.techStack.isNotEmpty()) patch = patch.copy(techStack = signals.techStack)
        if (signals.notes.isNotEmpty()) patch = patch.copy(notes = signals.notes)
        return patch
    }

    private fun mergePatch(base: PostingPatch, extra: PostingPatch): PostingPatch = PostingPatch(
        companyName = base.companyName ?: extra.companyName,
        position = base.position ?: extra.position,
        url = base.url ?: extra.url,
        source = base.source ?: extra.source,
        salaryMin = base.salaryMin ?: extra.salaryMin,
        salaryMax = base.salaryMax ?: extra.salaryMax,
        remoteDays = base.remoteDays ?: extra.remoteDays,
        companyType = base.companyType ?: extra.companyType,
        housingAllowance = base.housingAllowance ?: extra.housingAllowance,
        location = base.location ?: extra.location,
        techStack = base.techStack ?: extra.techStack,
        notes = base.notes ?: extra.notes,
    )

    private fun fromText(text: String, pageUrl: String, title: String, via: String): PageExtraction {
        val signals = SignalExtractor.extract("$title\n$text")
        val titled = splitTitle(title)
        val labeledCompany = fieldAfter(text, listOf("会社名", "企業名", "社名"))
        val labeledPosition = fieldAfter(text, listOf("募集ポジション", "ポジション", "職種", "募集職種", "募集"))
        var guessedCompany = ""
        var guessedPosition = ""
        if (labeledCompany.isNullOrEmpty() && labeledPosition.isNullOrEmpty() && titled.first.isEmpty() && titled.second.isEmpty()) {
            val lines = text.split(Regex("\\r?\\n"))
                .map { it.trim() }
                .filter { it.isNotEmpty() && !it.startsWith("http") }
                .filter { it.length <= 80 && !Regex("[。！？]").containsMatchIn(it) }
            if (lines.size >= 2) {
                guessedCompany = lines[0]
                guessedPosition = lines[1]
            }
        }
        val seed = PostingPatch(
            url = pageUrl.ifEmpty { null },
            source = if (pageUrl.isNotEmpty()) SourceFromUrl.sourceFromUrl(pageUrl) else null,
            companyName = labeledCompany ?: titled.first.ifEmpty { guessedCompany }.ifEmpty { null },
            position = labeledPosition ?: titled.second.ifEmpty { guessedPosition }.ifEmpty { null },
        )
        val patch = mergePatch(seed, signalsPatch(signals))
        val warnings = mutableListOf<String>()
        if (patch.companyName.isNullOrEmpty() && patch.position.isNullOrEmpty()) {
            warnings += "회사명과 포지션을 특정하지 못했습니다."
        }
        return PageExtraction(
            loginWall = false,
            via = via,
            warnings = warnings,
            patch = patch,
            salaryKnown = signals.salaryKnown,
            remoteKnown = signals.remoteKnown,
        )
    }

    fun fieldAfter(text: String, labels: List<String>): String? {
        val lines = text.split(Regex("\\r?\\n")).map { it.trim() }.filter { it.isNotEmpty() }
        for (i in lines.indices) {
            val line = lines[i]
            for (label in labels) {
                val escaped = Regex.escape(label)
                val inline = Regex("""^(?:【|\[)?$escaped(?:】|\])?\s*[:：]\s*(.+)$""").find(line)
                if (inline != null) return inline.groupValues[1].replace(Regex("\\s+"), " ").trim()
                val heading = Regex("""^(?:【|\[)$escaped(?:】|\])$""").find(line)
                val next = lines.getOrNull(i + 1)
                if (heading != null && next != null && !next.startsWith("【")) {
                    return next.replace(Regex("\\s+"), " ").trim()
                }
            }
        }
        return null
    }

    private fun companyTypeOf(raw: String): CompanyType? =
        if (raw.isBlank()) null else CompanyType.from(raw).takeIf { it != CompanyType.UNKNOWN }

    private fun housingOf(raw: String): HousingAllowance? =
        if (raw == "YES" || raw == "NO") HousingAllowance.from(raw) else null
}
