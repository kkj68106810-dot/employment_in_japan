package app.koho.domain

object FitCriteria {
    const val SALARY_TARGET = 500
    const val SALARY_TIER_600 = 600
    const val SALARY_TIER_700 = 700
    const val SALARY_NEAR = 450
    const val SALARY_OPEN_FLOOR = 400
    const val SALARY_MATCH = 30
    const val SALARY_STRADDLE = 15
    const val SALARY_NEAR_POINTS = 10
    const val SALARY_OPEN_POINTS = 14
    const val SALARY_MAX_ONLY = 15

    val PREFERRED_REMOTE = setOf(3, 4)
    val PARTIAL_REMOTE = setOf(2, 5)
    const val REMOTE_MATCH = 25
    const val REMOTE_PARTIAL = 12

    const val COMPANY_INHOUSE = 20
    const val COMPANY_CONTRACT = 11
    const val COMPANY_OTHER = 7
    const val COMPANY_SES = 0

    const val HOUSING_YES = 10

    const val LOCATION_MATCH = 15
    const val LOCATION_REMOTE_ONLY = 6

    val TOKYO_HINTS = listOf(
        "tokyo", "東京", "도쿄", "토쿄", "shibuya", "shinjuku", "meguro", "shinagawa",
        "roppongi", "ebisu", "gotanda", "渋谷", "新宿", "目黒", "品川", "港区", "千代田",
        "丸の内", "六本木", "恵比寿", "五反田", "虎ノ門",
    )
    val OUTSIDE_TOKYO = listOf(
        "osaka", "大阪", "오사카", "kyoto", "京都", "교토", "fukuoka", "福岡", "후쿠오카",
        "nagoya", "名古屋", "나고야", "sapporo", "札幌", "yokohama", "横浜", "요코하마",
        "kawasaki", "川崎", "chiba", "千葉", "saitama", "埼玉", "kobe", "神戸",
    )
    val REMOTE_HINTS = listOf("フルリモート", "fullremote", "풀리모트", "완전원격", "원격만", "remote")

    const val MAX_SCORE = SALARY_MATCH + REMOTE_MATCH + COMPANY_INHOUSE + HOUSING_YES + LOCATION_MATCH
}

object FitScoreEngine {
    fun score(input: FitInput): FitScore {
        val rows = listOf(
            salary(input),
            remote(input),
            company(input),
            housing(input),
            location(input),
        )
        return FitScore(
            score = rows.sumOf { it.earned },
            maxScore = FitCriteria.MAX_SCORE,
            salaryTier = salaryTier(input),
            criteria = rows,
        )
    }

    fun headline(fit: FitScore): String {
        val unknown = fit.criteria.filter { it.status == CriterionStatus.UNKNOWN }
        val weak = fit.criteria.filter { it.status == CriterionStatus.MISS || it.status == CriterionStatus.PARTIAL }
        if (weak.isEmpty() && unknown.isEmpty()) return "기준 모두 일치"
        if (weak.isEmpty()) return "미확인: ${unknown.joinToString(", ") { it.label }}"
        return weak.joinToString(" · ") { "${it.label} ${it.status.label}" }
    }

    fun salaryTier(input: FitInput): String {
        val floor = input.salaryMin ?: input.salaryMax ?: return "연봉 미확인"
        return when {
            floor >= FitCriteria.SALARY_TIER_700 -> "700万円 이상"
            floor >= FitCriteria.SALARY_TIER_600 -> "600万円 이상"
            floor >= FitCriteria.SALARY_TARGET -> "500万円 이상"
            else -> "500万円 미만"
        }
    }

    private fun normalize(value: String): String =
        value.replace(" ", "").lowercase()

    private fun includesHint(value: String, hints: List<String>): Boolean {
        val norm = normalize(value)
        return hints.any { norm.contains(normalize(it)) }
    }

    private fun salary(input: FitInput): CriterionResult {
        val base = CriterionResult(
            id = "salary",
            label = "연봉",
            description = "500万円 이상 · 600/700万円 구간",
            status = CriterionStatus.UNKNOWN,
            earned = 0,
            maxPoints = FitCriteria.SALARY_MATCH,
            reason = "",
        )
        val min = input.salaryMin
        val max = input.salaryMax
        if (min == null && max == null) {
            return base.copy(reason = "연봉 정보 없음")
        }
        if ((min != null && min < 0) || (max != null && max < 0) || (min != null && max != null && min > max)) {
            return base.copy(reason = "연봉 범위가 올바르지 않음")
        }
        val tier = salaryTier(input)
        if (min != null && min >= FitCriteria.SALARY_TARGET) {
            return base.copy(status = CriterionStatus.MATCH, earned = FitCriteria.SALARY_MATCH, reason = "하한 ${min}만엔 · $tier")
        }
        if (min != null && max != null && max >= FitCriteria.SALARY_TARGET) {
            return base.copy(
                status = CriterionStatus.PARTIAL,
                earned = FitCriteria.SALARY_STRADDLE,
                reason = "${min}–${max}만엔, ${FitCriteria.SALARY_TARGET}만엔을 걸침 · $tier",
            )
        }
        if (min != null && max == null && min >= FitCriteria.SALARY_OPEN_FLOOR) {
            return base.copy(
                status = CriterionStatus.PARTIAL,
                earned = FitCriteria.SALARY_OPEN_POINTS,
                reason = "${min}만엔〜, 상한 없음 · $tier",
            )
        }
        if (max != null && min == null && max >= FitCriteria.SALARY_TARGET) {
            return base.copy(
                status = CriterionStatus.PARTIAL,
                earned = FitCriteria.SALARY_MAX_ONLY,
                reason = "상한 ${max}만엔, 하한 없음 · $tier",
            )
        }
        if (max != null && max >= FitCriteria.SALARY_NEAR) {
            return base.copy(
                status = CriterionStatus.PARTIAL,
                earned = FitCriteria.SALARY_NEAR_POINTS,
                reason = "상한 ${max}만엔, ${FitCriteria.SALARY_TARGET}만엔에 근접 · $tier",
            )
        }
        val range = when {
            min != null && max != null -> "${min}–${max}만엔"
            min != null -> "${min}만엔〜"
            else -> "〜${max}만엔"
        }
        return base.copy(status = CriterionStatus.MISS, reason = "$range, ${FitCriteria.SALARY_TARGET}만엔 미만")
    }

    private fun remote(input: FitInput): CriterionResult {
        val base = CriterionResult(
            id = "remote",
            label = "리모트",
            description = "주 3–4일",
            status = CriterionStatus.UNKNOWN,
            earned = 0,
            maxPoints = FitCriteria.REMOTE_MATCH,
            reason = "",
        )
        val days = input.remoteDays ?: return base.copy(reason = "주간 리모트 일수 없음")
        if (days < 0) return base.copy(reason = "리모트 일수가 올바르지 않음")
        if (days in FitCriteria.PREFERRED_REMOTE) {
            return base.copy(status = CriterionStatus.MATCH, earned = FitCriteria.REMOTE_MATCH, reason = "주 ${days}일")
        }
        if (days in FitCriteria.PARTIAL_REMOTE) {
            return base.copy(
                status = CriterionStatus.PARTIAL,
                earned = FitCriteria.REMOTE_PARTIAL,
                reason = "주 ${days}일, 선호는 3–4일",
            )
        }
        return base.copy(
            status = CriterionStatus.MISS,
            reason = if (days == 0) "리모트 없음" else "주 ${days}일",
        )
    }

    private fun company(input: FitInput): CriterionResult {
        val points = mapOf(
            "INHOUSE" to FitCriteria.COMPANY_INHOUSE,
            "CONTRACT" to FitCriteria.COMPANY_CONTRACT,
            "OTHER" to FitCriteria.COMPANY_OTHER,
            "SES" to FitCriteria.COMPANY_SES,
        )
        val labels = mapOf(
            "INHOUSE" to "自社開発",
            "SES" to "SES",
            "CONTRACT" to "受託",
            "OTHER" to "기타",
        )
        val base = CriterionResult(
            id = "companyType",
            label = "회사 유형",
            description = "自社開発 우대",
            status = CriterionStatus.UNKNOWN,
            earned = 0,
            maxPoints = FitCriteria.COMPANY_INHOUSE,
            reason = "",
        )
        val earned = points[input.companyType] ?: return base.copy(reason = "회사 유형 정보 없음")
        val name = labels[input.companyType] ?: input.companyType
        return when {
            earned == FitCriteria.COMPANY_INHOUSE -> base.copy(status = CriterionStatus.MATCH, earned = earned, reason = name)
            earned == 0 -> base.copy(status = CriterionStatus.MISS, earned = 0, reason = "$name, 선호 기준 밖")
            else -> base.copy(status = CriterionStatus.PARTIAL, earned = earned, reason = name)
        }
    }

    private fun housing(input: FitInput): CriterionResult {
        val base = CriterionResult(
            id = "housing",
            label = "주택수당",
            description = "住宅手当 있으면 가산",
            status = CriterionStatus.UNKNOWN,
            earned = 0,
            maxPoints = FitCriteria.HOUSING_YES,
            reason = "",
        )
        return when (input.housingAllowance) {
            "YES" -> base.copy(status = CriterionStatus.MATCH, earned = FitCriteria.HOUSING_YES, reason = "있음")
            "NO" -> base.copy(status = CriterionStatus.MISS, reason = "없음")
            "UNKNOWN" -> base.copy(reason = "미확인")
            else -> base.copy(reason = "주택수당 정보 없음")
        }
    }

    private fun location(input: FitInput): CriterionResult {
        val base = CriterionResult(
            id = "location",
            label = "근무지",
            description = "도쿄",
            status = CriterionStatus.UNKNOWN,
            earned = 0,
            maxPoints = FitCriteria.LOCATION_MATCH,
            reason = "",
        )
        val location = input.location.trim()
        if (location.isEmpty()) return base.copy(reason = "근무지 없음")
        if (includesHint(location, FitCriteria.TOKYO_HINTS)) {
            return base.copy(status = CriterionStatus.MATCH, earned = FitCriteria.LOCATION_MATCH, reason = location)
        }
        if (includesHint(location, FitCriteria.OUTSIDE_TOKYO)) {
            return base.copy(status = CriterionStatus.MISS, reason = location)
        }
        if (includesHint(location, FitCriteria.REMOTE_HINTS)) {
            return base.copy(
                status = CriterionStatus.PARTIAL,
                earned = FitCriteria.LOCATION_REMOTE_ONLY,
                reason = "풀리모트, 도쿄 사무실은 확인 안 됨",
            )
        }
        return base.copy(status = CriterionStatus.MISS, reason = location)
    }
}

object ScoutRules {
    const val REPLY_WINDOW_MS = 3L * 24 * 60 * 60 * 1000

    fun isUnansweredTooLong(scout: Scout, now: Long): Boolean {
        if (scout.replied) return false
        return now - scout.receivedAt > REPLY_WINDOW_MS
    }
}
