package app.koho.extract

data class Signals(
    val salaryMin: Int?,
    val salaryMax: Int?,
    val salaryKnown: Boolean,
    val remoteDays: Int?,
    val remoteKnown: Boolean,
    val location: String,
    val housingAllowance: String,
    val companyType: String,
    val employment: String,
    val techStack: String,
    val notes: String,
)

object SignalExtractor {
    private const val PREFECTURE =
        "(?:北海道|東京都|京都府|大阪府|青森県|岩手県|宮城県|秋田県|山形県|福島県|茨城県|栃木県|群馬県|埼玉県|千葉県|神奈川県|新潟県|富山県|石川県|福井県|山梨県|長野県|岐阜県|静岡県|愛知県|三重県|滋賀県|奈良県|和歌山県|鳥取県|島根県|岡山県|広島県|山口県|徳島県|香川県|愛媛県|高知県|福岡県|佐賀県|長崎県|熊本県|大分県|宮崎県|鹿児島県|沖縄県)"

    private val tech = listOf(
        Regex("TypeScript", RegexOption.IGNORE_CASE) to "TypeScript",
        Regex("JavaScript", RegexOption.IGNORE_CASE) to "JavaScript",
        Regex("Next\\.js", RegexOption.IGNORE_CASE) to "Next.js",
        Regex("React", RegexOption.IGNORE_CASE) to "React",
        Regex("Vue(?:\\.js)?", RegexOption.IGNORE_CASE) to "Vue",
        Regex("Node\\.js", RegexOption.IGNORE_CASE) to "Node.js",
        Regex("(?<![A-Za-z])Java(?!Script)(?![A-Za-z])", RegexOption.IGNORE_CASE) to "Java",
        Regex("Kotlin", RegexOption.IGNORE_CASE) to "Kotlin",
        Regex("Spring(?:\\s*Boot)?", RegexOption.IGNORE_CASE) to "Spring",
        Regex("(?<![A-Za-z])Go(?:lang)?(?![A-Za-z])", RegexOption.IGNORE_CASE) to "Go",
        Regex("Python", RegexOption.IGNORE_CASE) to "Python",
        Regex("Ruby(?:\\s*on\\s*Rails)?", RegexOption.IGNORE_CASE) to "Ruby",
        Regex("(?<![A-Za-z])PHP(?![A-Za-z])", RegexOption.IGNORE_CASE) to "PHP",
        Regex("(?<![A-Za-z])Rust(?![A-Za-z])", RegexOption.IGNORE_CASE) to "Rust",
        Regex("Swift", RegexOption.IGNORE_CASE) to "Swift",
        Regex("(?<![A-Za-z])AWS(?![A-Za-z])", RegexOption.IGNORE_CASE) to "AWS",
        Regex("(?<![A-Za-z])GCP(?![A-Za-z])", RegexOption.IGNORE_CASE) to "GCP",
        Regex("Azure", RegexOption.IGNORE_CASE) to "Azure",
        Regex("Docker", RegexOption.IGNORE_CASE) to "Docker",
        Regex("Kubernetes|k8s", RegexOption.IGNORE_CASE) to "Kubernetes",
        Regex("PostgreSQL|Postgres", RegexOption.IGNORE_CASE) to "PostgreSQL",
        Regex("MySQL", RegexOption.IGNORE_CASE) to "MySQL",
        Regex("Redis", RegexOption.IGNORE_CASE) to "Redis",
        Regex("GraphQL", RegexOption.IGNORE_CASE) to "GraphQL",
        Regex("Terraform", RegexOption.IGNORE_CASE) to "Terraform",
        Regex("Elasticsearch", RegexOption.IGNORE_CASE) to "Elasticsearch",
        Regex("(?<![A-Za-z])iOS(?![A-Za-z])", RegexOption.IGNORE_CASE) to "iOS",
        Regex("Android", RegexOption.IGNORE_CASE) to "Android",
    )

    fun extract(value: String): Signals {
        val text = prepare(value)
        val salary = salaryOf(text)
        val remote = remoteOf(text)
        val company = companyOf(text)
        val employment = employmentOf(text)
        val notes = listOf(company.second, if (employment.isNotEmpty()) "고용 형태: $employment" else "")
            .filter { it.isNotEmpty() }
            .joinToString("\n")
        return Signals(
            salaryMin = salary.first,
            salaryMax = salary.second,
            salaryKnown = salary.third,
            remoteDays = remote.first,
            remoteKnown = remote.second,
            location = locationOf(text),
            housingAllowance = housingOf(text),
            companyType = company.first,
            employment = employment,
            techStack = techOf(value),
            notes = notes,
        )
    }

    private fun prepare(value: String): String =
        java.text.Normalizer.normalize(value, java.text.Normalizer.Form.NFKC)
            .replace(",", "")
            .replace(Regex("[〜～~－–—−]"), "-")

    private fun toMan(raw: String): Int? {
        val n = raw.toDoubleOrNull() ?: return null
        if (n <= 0) return null
        val man = if (n >= 100000) Math.round(n / 10000.0).toInt() else Math.round(n).toInt()
        if (man < 150 || man > 9999) return null
        return man
    }

    private fun salaryOf(text: String): Triple<Int?, Int?, Boolean> {
        val monthly = Regex(
            """月(?:給|収)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*万?\s*(?:円)?\s*(?:-\s*(\d+(?:\.\d+)?)\s*万?\s*(?:円)?)?""",
        ).find(text)
        if (monthly != null) {
            val min = Math.round(monthly.groupValues[1].toDouble() * 12).toInt()
            val max = monthly.groupValues.getOrNull(2)?.takeIf { it.isNotEmpty() }?.let {
                Math.round(it.toDouble() * 12).toInt()
            }
            if (min in 150..9999) return Triple(min, max?.takeIf { it >= min }, true)
        }

        val labeled = Regex(
            """(?:年収|想定年収|給与|報酬|年俸)\s*[:：]?\s*(\d{3,7})\s*万?\s*(?:円)?\s*-\s*(\d{3,7})\s*万?\s*(?:円)?""",
        ).find(text)
        val bare = Regex("""(\d{3,7})\s*万円\s*-\s*(\d{3,7})\s*万円""").find(text)
        val manRange = Regex("""(\d{3,5})\s*万\s*-\s*(\d{3,5})\s*万""").find(text)
        val range = labeled ?: bare ?: manRange
        if (range != null) {
            val min = toMan(range.groupValues[1])
            val max = toMan(range.groupValues[2])
            if (min != null && max != null) {
                return if (min <= max) Triple(min, max, true) else Triple(max, min, true)
            }
        }

        val open = Regex("""(?:年収|想定年収|給与|報酬|年俸)?\s*[:：]?\s*(\d{3,7})\s*万\s*(?:円)?\s*以上""").find(text)
        if (open != null) {
            val min = toMan(open.groupValues[1])
            if (min != null) return Triple(min, null, true)
        }

        val maxOnly = Regex("""(?:年収|想定年収|給与|報酬|年俸)\s*[:：]?\s*-\s*(\d{3,7})\s*万""").find(text)
        if (maxOnly != null) {
            val max = toMan(maxOnly.groupValues[1])
            if (max != null) return Triple(null, max, true)
        }
        return Triple(null, null, false)
    }

    private fun remoteOf(text: String): Pair<Int?, Boolean> {
        Regex("""週\s*([0-5])\s*日?\s*(?:リモート|在宅|テレワーク)""").find(text)?.let {
            return it.groupValues[1].toInt() to true
        }
        Regex("""(?:リモート|在宅|テレワーク)\s*(?:週\s*)?([0-5])\s*日""").find(text)?.let {
            return it.groupValues[1].toInt() to true
        }
        Regex("""週\s*([0-5])\s*(?:日\s*)?出社""").find(text)?.let {
            return (5 - it.groupValues[1].toInt()) to true
        }
        if (Regex("フルリモート|フル在宅|完全在宅|完全リモート").containsMatchIn(text)) return 5 to true
        if (Regex("リモート(?:ワーク)?(?:なし|不可)|在宅(?:なし|不可)|出社のみ|原則出社").containsMatchIn(text)) return 0 to true
        return null to false
    }

    private fun locationOf(text: String): String {
        val pref = Regex("$PREFECTURE[^\\n。]{0,24}").find(text)
        val city = Regex("(?:東京|大阪|渋谷|新宿|品川|目黒|横浜|名古屋|福岡|京都)[^\\n。]{0,16}").find(text)
        val raw = (pref?.value ?: city?.value ?: "").trim()
        val cleaned = raw.replace(Regex("[（(][^）)\\n]*(?:リモート|在宅|テレワーク|出社)[^）)\\n]*[）)]"), "").trim()
        if (cleaned.isNotEmpty()) return cleaned.take(120)
        if (Regex("フルリモート|フル在宅|完全リモート").containsMatchIn(text)) return "フルリモート"
        return ""
    }

    private fun housingOf(text: String): String {
        if (Regex("""(住宅手当|住宅補助|家賃補助)\s*[:：]?\s*(なし|無し|ありません)""").containsMatchIn(text)) return "NO"
        if (Regex("住宅手当|住宅補助|家賃補助").containsMatchIn(text)) return "YES"
        if (Regex("do not provide housing|without housing|no housing allowance", RegexOption.IGNORE_CASE).containsMatchIn(text)) return "NO"
        if (Regex("housing allowance|rent subsidy|rent allowance", RegexOption.IGNORE_CASE).containsMatchIn(text)) return "YES"
        return "UNKNOWN"
    }

    private fun companyOf(text: String): Pair<String, String> {
        val inhouse = Regex("自社開発|自社サービス|自社プロダクト").containsMatchIn(text)
        val sesNeg = Regex("""(?:SES|客先常駐)\s*(?:なし|無し|ではない|ではありません|NG)""").containsMatchIn(text)
        val ses = Regex("""(?:^|[^A-Za-z])SES(?:[^A-Za-z]|$)|客先常駐""").containsMatchIn(text) && !sesNeg
        val contract = Regex("受託開発|受託").containsMatchIn(text)
        if (inhouse && ses) return "OTHER" to "본문에 自社開発와 SES가 함께 있습니다."
        if (inhouse) return "INHOUSE" to ""
        if (ses) return "SES" to ""
        if (contract) return "CONTRACT" to ""
        return "" to ""
    }

    private fun employmentOf(text: String): String =
        listOf("正社員", "契約社員", "業務委託", "派遣", "アルバイト").filter { text.contains(it) }.joinToString(", ")

    private fun techOf(original: String): String {
        val labels = mutableListOf<String>()
        for ((re, label) in tech) {
            if (re.containsMatchIn(original) && label !in labels) labels += label
            if (labels.size >= 12) break
        }
        return labels.joinToString(", ")
    }
}
