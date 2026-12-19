package app.koho.domain

enum class SourceId(val label: String) {
    FINDY("Findy"),
    GREEN("Green"),
    FORKWELL("Forkwell"),
    LAPRAS("LAPRAS"),
    BIZREACH("BizReach"),
    DODA("doda"),
    MYNAVI("マイナビ転職"),
    JAPANDEV("Japan Dev"),
    WANTEDLY("Wantedly"),
    LINKEDIN("LinkedIn"),
    OTHER("기타"),
    ;

    companion object {
        fun from(raw: String?): SourceId =
            entries.firstOrNull { it.name == raw } ?: OTHER
    }
}

enum class CompanyType(val label: String) {
    INHOUSE("自社開発"),
    SES("SES"),
    CONTRACT("受託"),
    OTHER("기타"),
    UNKNOWN("미확인"),
    ;

    companion object {
        fun from(raw: String?): CompanyType =
            entries.firstOrNull { it.name == raw } ?: UNKNOWN
    }
}

enum class HousingAllowance(val label: String) {
    YES("있음"),
    NO("없음"),
    UNKNOWN("모름"),
    ;

    companion object {
        fun from(raw: String?): HousingAllowance =
            entries.firstOrNull { it.name == raw } ?: UNKNOWN
    }
}

enum class SenderKind(val label: String) {
    RECRUITER("리크루터"),
    AGENT("에이전트"),
    COMPANY("회사"),
    ;

    companion object {
        fun from(raw: String?): SenderKind =
            entries.firstOrNull { it.name == raw } ?: RECRUITER
    }
}

enum class Stage(val label: String) {
    INTEREST("관심"),
    APPLIED("지원"),
    DOC_PASS("서류통과"),
    INTERVIEW("면접"),
    FINAL_INTERVIEW("최종면접"),
    OFFER("내정"),
    CLOSED("보류/불합격"),
    ;

    companion object {
        fun from(raw: String?): Stage =
            entries.firstOrNull { it.name == raw } ?: INTEREST
    }
}

enum class CriterionStatus(val label: String) {
    MATCH("일치"),
    PARTIAL("부분"),
    MISS("불일치"),
    UNKNOWN("미확인"),
}

enum class PostingSort(val label: String) {
    FIT_DESC("적합도 높은 순"),
    NEWEST("최신순"),
}

data class FitInput(
    val salaryMin: Int?,
    val salaryMax: Int?,
    val remoteDays: Int?,
    val companyType: String,
    val housingAllowance: String,
    val location: String,
)

data class CriterionResult(
    val id: String,
    val label: String,
    val description: String,
    val status: CriterionStatus,
    val earned: Int,
    val maxPoints: Int,
    val reason: String,
)

data class FitScore(
    val score: Int,
    val maxScore: Int,
    val salaryTier: String,
    val criteria: List<CriterionResult>,
)

data class Posting(
    val id: Long = 0,
    val companyName: String,
    val position: String,
    val url: String = "",
    val source: SourceId = SourceId.OTHER,
    val salaryMin: Int? = null,
    val salaryMax: Int? = null,
    val remoteDays: Int? = null,
    val companyType: CompanyType = CompanyType.UNKNOWN,
    val housingAllowance: HousingAllowance = HousingAllowance.UNKNOWN,
    val location: String = "",
    val techStack: String = "",
    val notes: String = "",
    val stage: Stage = Stage.INTEREST,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
) {
    fun fitInput(): FitInput = FitInput(
        salaryMin = salaryMin,
        salaryMax = salaryMax,
        remoteDays = remoteDays,
        companyType = if (companyType == CompanyType.UNKNOWN) "" else companyType.name,
        housingAllowance = housingAllowance.name,
        location = location,
    )
}

data class StageEvent(
    val id: Long = 0,
    val postingId: Long,
    val fromStage: Stage?,
    val toStage: Stage,
    val createdAt: Long,
)

data class Scout(
    val id: Long = 0,
    val source: SourceId,
    val senderName: String,
    val senderKind: SenderKind = SenderKind.RECRUITER,
    val companyName: String = "",
    val postingId: Long? = null,
    val receivedAt: Long,
    val summary: String = "",
    val replied: Boolean = false,
    val repliedAt: Long? = null,
)

data class PostingPatch(
    val companyName: String? = null,
    val position: String? = null,
    val url: String? = null,
    val source: SourceId? = null,
    val salaryMin: Int? = null,
    val salaryMax: Int? = null,
    val remoteDays: Int? = null,
    val companyType: CompanyType? = null,
    val housingAllowance: HousingAllowance? = null,
    val location: String? = null,
    val techStack: String? = null,
    val notes: String? = null,
)

data class PageExtraction(
    val loginWall: Boolean,
    val via: String,
    val warnings: List<String>,
    val patch: PostingPatch,
    val salaryKnown: Boolean,
    val remoteKnown: Boolean,
)

data class ExtractedJob(
    val companyName: String,
    val position: String,
    val url: String,
    val salaryMin: Int?,
    val salaryMax: Int?,
    val remoteDays: Int?,
    val location: String,
    val companyType: String,
    val housingAllowance: String,
    val techStack: String,
    val notes: String,
)

data class ParsedNotice(
    val source: SourceId,
    val kind: String,
    val senderName: String,
    val senderKind: SenderKind,
    val parser: String,
    val subject: String,
    val receivedAt: Long,
    val createScout: Boolean,
    val jobs: List<ExtractedJob>,
    val summary: String,
)
