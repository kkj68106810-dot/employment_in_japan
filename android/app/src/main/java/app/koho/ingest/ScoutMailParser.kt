package app.koho.ingest

import app.koho.domain.ExtractedJob
import app.koho.domain.ParsedNotice
import app.koho.domain.SenderKind
import app.koho.domain.SourceId
import app.koho.extract.HtmlText
import app.koho.extract.JobPageExtractor
import app.koho.extract.SignalExtractor
import java.text.SimpleDateFormat
import java.util.Locale

data class MailDocument(
    val from: String,
    val fromName: String,
    val fromEmail: String,
    val subject: String,
    val date: Long?,
    val text: String,
    val links: List<String>,
)

private data class SiteSpec(
    val id: String,
    val source: SourceId,
    val domains: List<String>,
    val subjectHints: Regex,
    val linkHosts: List<String>,
    val senderKind: SenderKind,
    val scout: Boolean,
    val companyFromSubject: ((String) -> String?)? = null,
)

object ScoutMailParser {
    private val sites = listOf(
        SiteSpec("findy", SourceId.FINDY, listOf("findy-code.io", "findy.co.jp"), Regex("""【\s*Findy\s*】|ファインディ""", RegexOption.IGNORE_CASE), listOf("findy-code.io", "findy.co.jp"), SenderKind.RECRUITER, true),
        SiteSpec("green", SourceId.GREEN, listOf("green-japan.com"), Regex("""【\s*Green\s*】""", RegexOption.IGNORE_CASE), listOf("green-japan.com"), SenderKind.RECRUITER, false),
        SiteSpec("lapras", SourceId.LAPRAS, listOf("lapras.com"), Regex("""【\s*LAPRAS\s*】""", RegexOption.IGNORE_CASE), listOf("lapras.com"), SenderKind.RECRUITER, true),
        SiteSpec("doda", SourceId.DODA, listOf("doda.jp"), Regex("""【\s*doda\s*】""", RegexOption.IGNORE_CASE), listOf("doda.jp"), SenderKind.AGENT, false),
        SiteSpec("mynavi", SourceId.MYNAVI, listOf("mynavi.jp"), Regex("""マイナビ転職|【\s*マイナビ\s*】"""), listOf("mynavi.jp"), SenderKind.AGENT, false),
        SiteSpec("forkwell", SourceId.FORKWELL, listOf("forkwell.com"), Regex("""【\s*Forkwell\s*】""", RegexOption.IGNORE_CASE), listOf("forkwell.com"), SenderKind.RECRUITER, true),
        SiteSpec(
            "wantedly",
            SourceId.WANTEDLY,
            listOf("wantedly.com"),
            Regex("""【\s*Wantedly\s*】|Wantedly""", RegexOption.IGNORE_CASE),
            listOf("wantedly.com"),
            SenderKind.COMPANY,
            true,
            companyFromSubject = { subject ->
                Regex("""^(.+?)があなたに""").find(subject)?.groupValues?.get(1)?.trim()
            },
        ),
    )

    fun parseRaw(raw: String): ParsedNotice = parseMail(parseRawMail(raw))

    fun parseMail(mail: MailDocument): ParsedNotice {
        if (matchesBizReach(mail)) {
            parseBizReach(mail)?.let { return it }
            return parseGeneric(mail, SourceId.BIZREACH, "generic")
        }
        for (site in sites) {
            if (!matches(mail, site)) continue
            val parsed = parseStandard(mail, site)
            if (parsed != null && (parsed.jobs.isNotEmpty() || parsed.createScout)) return parsed
            return parseGeneric(mail, site.source, "generic")
        }
        return parseGeneric(mail, SourceId.OTHER, "generic")
    }

    fun parseRawMail(raw: String): MailDocument {
        val normalized = raw.removePrefix("\uFEFF").replace("\r\n", "\n")
        val splitAt = normalized.indexOf("\n\n")
        var header = ""
        var body = normalized.trim()
        if (splitAt >= 0 && Regex("""^(from|subject|date|to|x-koho-fixture)\s*:""", setOf(RegexOption.IGNORE_CASE, RegexOption.MULTILINE))
                .containsMatchIn(normalized.take(splitAt))
        ) {
            header = normalized.take(splitAt)
            body = normalized.substring(splitAt + 2)
        }
        val from = headerValue(header, "from")
        val subject = headerValue(header, "subject")
        val date = parseEmailDate(headerValue(header, "date"))
        val decodedBody = decodeQuotedPrintable(body)
        val text = if (Regex("<[a-z][\\s\\S]*>", RegexOption.IGNORE_CASE).containsMatchIn(decodedBody)) {
            HtmlText.htmlToText(decodedBody)
        } else {
            decodedBody.trim()
        }
        val address = parseAddress(from)
        val links = HtmlText.extractLinks("$decodedBody\n$text")
        return MailDocument(from, address.first, address.second, subject, date, text, links)
    }

    private fun matches(mail: MailDocument, site: SiteSpec): Boolean =
        domainMatches(mail.fromEmail, site.domains) || site.subjectHints.containsMatchIn(mail.subject)

    private fun matchesBizReach(mail: MailDocument): Boolean {
        val domains = listOf("bizreach.jp", "bizreach.co.jp", "cr-support.jp")
        return domainMatches(mail.fromEmail, domains) || Regex("ビズリーチ|BizReach", RegexOption.IGNORE_CASE).containsMatchIn(mail.subject)
    }

    private fun parseBizReach(mail: MailDocument): ParsedNotice? {
        val domains = listOf("bizreach.jp", "bizreach.co.jp", "cr-support.jp")
        val companyField = JobPageExtractor.fieldAfter(mail.text, listOf("企業名", "会社名"))
        val concealed = hidden(companyField) || mail.text.contains("開封すると表示")
        val company = if (concealed) "非公開" else companyField.orEmpty()
        val position = JobPageExtractor.fieldAfter(mail.text, listOf("職種", "ポジション", "募集職種")).orEmpty()
        val url = firstLink(mail.links, domains)
        if (company.isEmpty() && position.isEmpty() && url.isEmpty()) return null
        val hunter = Regex("""ヘッドハンター\s+(.+?)\s*様""").find(mail.text)
        val senderName = hunter?.groupValues?.get(1) ?: mail.fromName.ifEmpty { "ビズリーチ" }
        return notice(
            mail = mail,
            source = SourceId.BIZREACH,
            kind = "scout",
            senderName = senderName,
            senderKind = if (Regex("ヘッドハンター|エージェント").containsMatchIn(mail.text)) SenderKind.AGENT else SenderKind.RECRUITER,
            parser = "bizreach",
            createScout = true,
            jobs = listOf(
                jobFromSignals(
                    mail.text,
                    company.ifEmpty { "非公開" },
                    position.ifEmpty { mail.subject },
                    url,
                    if (concealed) "회사명은 메일을 열어야 보입니다." else "",
                ),
            ),
        )
    }

    private fun parseStandard(mail: MailDocument, site: SiteSpec): ParsedNotice? {
        val blocks = splitMarkedBlocks(mail.text)
        if (blocks.isNotEmpty() && Regex("""^\s*[■◆▼●]""", RegexOption.MULTILINE).containsMatchIn(mail.text)) {
            val jobs = blocks.mapNotNull { jobFromBlock(it, site.linkHosts) }
                .filter { it.companyName.isNotEmpty() || it.position.isNotEmpty() }
            if (jobs.isNotEmpty()) {
                val singleScout = site.scout && jobs.size == 1
                return notice(
                    mail = mail,
                    source = site.source,
                    kind = if (singleScout) "scout" else "digest",
                    senderName = mail.fromName.ifEmpty { site.id },
                    senderKind = site.senderKind,
                    parser = site.id,
                    createScout = singleScout,
                    jobs = jobs,
                )
            }
        }
        val company = JobPageExtractor.fieldAfter(mail.text, listOf("会社名", "企業名", "社名"))
            ?: site.companyFromSubject?.invoke(mail.subject)
            ?: subjectCompany(mail.subject)
            ?: ""
        val position = JobPageExtractor.fieldAfter(mail.text, listOf("募集ポジション", "ポジション", "職種", "募集職種", "募集")).orEmpty()
        val url = firstLink(mail.links, site.linkHosts)
        if (company.isEmpty() && position.isEmpty()) return null
        val senderName = JobPageExtractor.fieldAfter(mail.text, listOf("担当者", "担当"))
            ?: mail.fromName.ifEmpty { site.id }
        return notice(
            mail = mail,
            source = site.source,
            kind = if (site.scout) "scout" else "digest",
            senderName = senderName,
            senderKind = site.senderKind,
            parser = site.id,
            createScout = site.scout,
            jobs = listOf(
                jobFromSignals(
                    mail.text,
                    company.ifEmpty { mail.fromName.ifEmpty { "미확인" } },
                    position.ifEmpty { mail.subject },
                    url,
                    "",
                ),
            ),
        )
    }

    private fun parseGeneric(mail: MailDocument, source: SourceId, parser: String): ParsedNotice {
        val blob = "${mail.subject}\n${mail.text}"
        val signals = SignalExtractor.extract(blob)
        val scoutish = Regex("スカウト|scout", RegexOption.IGNORE_CASE).containsMatchIn(blob)
        val looksLikeJob = mail.links.any { it.startsWith("http") } ||
            Regex("年収|万円|エンジニア|職種|求人|ポジション|スカウト|募集").containsMatchIn(blob)
        val jobs = if (looksLikeJob) {
            listOf(
                jobFromSignals(
                    blob,
                    mail.fromName.ifEmpty { mail.fromEmail.substringAfter("@").ifEmpty { "미확인" } },
                    mail.subject.ifEmpty { "포지션 미확인" },
                    mail.links.firstOrNull { it.startsWith("http") }.orEmpty(),
                    "[메일 수집·확인 필요] 제목, 보낸 사람, 링크에서 만들었습니다.",
                ).let { job ->
                    if (signals.companyType.isNotEmpty()) job.copy(companyType = signals.companyType) else job
                },
            )
        } else {
            emptyList()
        }
        return notice(
            mail = mail,
            source = source,
            kind = if (scoutish || jobs.isEmpty()) "scout" else "digest",
            senderName = mail.fromName.ifEmpty { mail.fromEmail.ifEmpty { "알 수 없는 보낸 사람" } },
            senderKind = if (Regex("ヘッドハンター|エージェント").containsMatchIn(mail.text)) SenderKind.AGENT else SenderKind.RECRUITER,
            parser = parser,
            createScout = scoutish || jobs.isEmpty(),
            jobs = jobs,
        )
    }

    private fun notice(
        mail: MailDocument,
        source: SourceId,
        kind: String,
        senderName: String,
        senderKind: SenderKind,
        parser: String,
        createScout: Boolean,
        jobs: List<ExtractedJob>,
    ): ParsedNotice {
        val kept = jobs.filter { it.companyName.isNotEmpty() || it.position.isNotEmpty() || it.url.isNotEmpty() }
        val summary = buildString {
            if (mail.subject.isNotBlank()) append(mail.subject)
            kept.firstOrNull()?.let { job ->
                if (isNotEmpty()) append(" · ")
                append(listOf(job.companyName, job.position).filter { it.isNotBlank() }.joinToString(" / "))
            }
        }.ifBlank { mail.text.take(180) }
        return ParsedNotice(
            source = source,
            kind = kind,
            senderName = HtmlText.clipLine(senderName.ifEmpty { mail.fromName.ifEmpty { mail.fromEmail.ifEmpty { "알 수 없는 보낸 사람" } } }, 80),
            senderKind = senderKind,
            parser = parser,
            subject = mail.subject,
            receivedAt = mail.date ?: System.currentTimeMillis(),
            createScout = createScout,
            jobs = kept,
            summary = summary,
        )
    }

    private fun jobFromSignals(
        text: String,
        companyName: String,
        position: String,
        url: String,
        notes: String,
    ): ExtractedJob {
        val signals = SignalExtractor.extract(text)
        val mergedNotes = listOf(notes, signals.notes).filter { it.isNotEmpty() }.joinToString("\n")
        return ExtractedJob(
            companyName = HtmlText.clipLine(companyName, 80),
            position = HtmlText.clipLine(position, 120),
            url = if (url.startsWith("http")) url.take(500) else "",
            salaryMin = signals.salaryMin,
            salaryMax = signals.salaryMax,
            remoteDays = signals.remoteDays,
            location = signals.location,
            companyType = signals.companyType,
            housingAllowance = signals.housingAllowance,
            techStack = signals.techStack,
            notes = mergedNotes,
        )
    }

    private fun jobFromBlock(block: String, hosts: List<String>): ExtractedJob? {
        val first = block.split(Regex("\\r?\\n")).firstOrNull { it.trim().isNotEmpty() }.orEmpty()
        val title = markerTitle(first)
        val company = title?.first ?: JobPageExtractor.fieldAfter(block, listOf("会社名", "企業名", "社名")).orEmpty()
        val position = title?.second
            ?: JobPageExtractor.fieldAfter(block, listOf("募集ポジション", "ポジション", "職種", "募集職種", "募集")).orEmpty()
        val links = HtmlText.extractLinks(block)
        val url = firstLink(links, hosts).ifEmpty { links.firstOrNull { it.startsWith("http") }.orEmpty() }
        if (company.isEmpty() && position.isEmpty() && url.isEmpty()) return null
        return jobFromSignals(block, company, position, url, "")
    }

    private fun markerTitle(line: String): Pair<String, String>? {
        val stripped = line.replace(Regex("""^\s*[■◆▼●]\s*"""), "").trim()
        val parts = stripped.split(Regex("""\s*[/／|｜]\s*""")).map { it.trim() }.filter { it.isNotEmpty() }
        if (parts.size < 2) return null
        return parts[0] to parts.drop(1).joinToString(" / ")
    }

    private fun splitMarkedBlocks(text: String): List<String> {
        val lines = text.split(Regex("\\r?\\n"))
        val blocks = mutableListOf<MutableList<String>>()
        var current: MutableList<String>? = null
        for (line in lines) {
            if (Regex("""^\s*[■◆▼●]""").containsMatchIn(line)) {
                if (!current.isNullOrEmpty()) blocks += current
                current = mutableListOf(line)
            } else if (current != null) {
                current += line
            }
        }
        if (!current.isNullOrEmpty()) blocks += current
        return blocks.map { it.joinToString("\n").trim() }.filter { it.isNotEmpty() }
    }

    private fun firstLink(links: List<String>, hosts: List<String>): String {
        return links.firstOrNull { link ->
            try {
                val host = java.net.URI(link).host?.lowercase().orEmpty()
                hosts.any { host == it || host.endsWith(".$it") }
            } catch (_: Exception) {
                false
            }
        }.orEmpty()
    }

    private fun subjectCompany(subject: String): String? {
        val stripped = subject.replace(Regex("【[^】]+】"), "").trim()
        val match = Regex("""^(.+?)から""").find(stripped) ?: return null
        val name = match.groupValues[1].trim()
        if (name.length !in 2..80) return null
        return name
    }

    private fun hidden(value: String?): Boolean {
        if (value.isNullOrEmpty()) return false
        return Regex("非公開|非表示|開封すると").containsMatchIn(value)
    }

    private fun headerValue(header: String, name: String): String {
        val lines = header.split('\n')
        val unfolded = mutableListOf<String>()
        for (line in lines) {
            if (line.startsWith(" ") || line.startsWith("\t")) {
                if (unfolded.isNotEmpty()) unfolded[unfolded.lastIndex] += " ${line.trim()}"
            } else {
                unfolded += line
            }
        }
        val prefix = Regex("^$name\\s*:\\s*", RegexOption.IGNORE_CASE)
        val found = unfolded.firstOrNull { prefix.containsMatchIn(it) } ?: return ""
        return found.replace(prefix, "").trim()
    }

    private fun parseAddress(from: String): Pair<String, String> {
        val decoded = from.trim()
        val match = Regex("""^(.*)<([^>]+)>\s*$""").find(decoded)
        if (match == null) {
            if (decoded.contains("@")) return "" to decoded.removePrefix("mailto:").trim()
            return decoded to ""
        }
        val name = match.groupValues[1].replace(Regex("""^["'\s]+|["'\s]+$"""), "").trim()
        return name to match.groupValues[2].trim()
    }

    private fun parseEmailDate(value: String): Long? {
        if (value.isBlank()) return null
        val formats = listOf(
            "EEE, dd MMM yyyy HH:mm:ss Z",
            "EEE, d MMM yyyy HH:mm:ss Z",
        )
        for (pattern in formats) {
            try {
                val parsed = SimpleDateFormat(pattern, Locale.US).parse(value)
                if (parsed != null) return parsed.time
            } catch (_: Exception) {
            }
        }
        return try {
            java.time.Instant.parse(value).toEpochMilli()
        } catch (_: Exception) {
            null
        }
    }

    private fun decodeQuotedPrintable(input: String): String {
        val marks = Regex("=[0-9A-F]{2}", RegexOption.IGNORE_CASE).findAll(input).count()
        if (marks < 4) return input
        val stripped = input.replace(Regex("=\r?\n"), "")
        val bytes = ArrayList<Byte>()
        var i = 0
        while (i < stripped.length) {
            if (stripped[i] == '=' && i + 2 < stripped.length && stripped.substring(i + 1, i + 3).matches(Regex("[0-9A-F]{2}", RegexOption.IGNORE_CASE))) {
                bytes += stripped.substring(i + 1, i + 3).toInt(16).toByte()
                i += 3
                continue
            }
            val code = stripped[i].code
            bytes += if (code <= 0xFF) code.toByte() else '?'.code.toByte()
            i += 1
        }
        return bytes.toByteArray().toString(Charsets.UTF_8)
    }

    private fun emailDomain(email: String): String = email.substringAfter("@", "").trim().lowercase()

    private fun domainMatches(email: String, domains: List<String>): Boolean {
        val host = emailDomain(email)
        return domains.any { host == it || host.endsWith(".$it") }
    }
}
