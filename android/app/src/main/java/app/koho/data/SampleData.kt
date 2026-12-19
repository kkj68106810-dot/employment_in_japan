package app.koho.data

import app.koho.domain.CompanyType
import app.koho.domain.HousingAllowance
import app.koho.domain.Posting
import app.koho.domain.Scout
import app.koho.domain.SenderKind
import app.koho.domain.SourceId
import app.koho.domain.Stage

object SampleData {
    const val NOTE = "[가짜 예시] 실존 회사나 실제 스카우트가 아닙니다."

    fun postings(now: Long): List<Posting> = listOf(
        Posting(
            companyName = "Example Cloud",
            position = "Backend Engineer",
            url = "https://example.com/jobs/example-cloud",
            source = SourceId.FINDY,
            salaryMin = 600,
            salaryMax = 850,
            remoteDays = 4,
            companyType = CompanyType.INHOUSE,
            housingAllowance = HousingAllowance.YES,
            location = "東京都渋谷区",
            techStack = "Go, TypeScript, AWS",
            notes = NOTE,
            stage = Stage.INTERVIEW,
            createdAt = now - days(6),
            updatedAt = now - days(1),
        ),
        Posting(
            companyName = "Placeholder Works",
            position = "Frontend Engineer",
            url = "https://example.com/jobs/placeholder-works",
            source = SourceId.GREEN,
            salaryMin = 500,
            salaryMax = 700,
            remoteDays = 3,
            companyType = CompanyType.INHOUSE,
            housingAllowance = HousingAllowance.UNKNOWN,
            location = "東京",
            techStack = "React, TypeScript",
            notes = NOTE,
            stage = Stage.APPLIED,
            createdAt = now - days(3),
            updatedAt = now - days(2),
        ),
        Posting(
            companyName = "Fictional Labs",
            position = "Platform Engineer",
            url = "https://example.com/jobs/fictional-labs",
            source = SourceId.FORKWELL,
            salaryMin = 700,
            salaryMax = 900,
            remoteDays = 5,
            companyType = CompanyType.INHOUSE,
            housingAllowance = HousingAllowance.YES,
            location = "フルリモート",
            techStack = "Kotlin, Kubernetes",
            notes = NOTE,
            stage = Stage.INTEREST,
            createdAt = now - days(1),
            updatedAt = now - days(1),
        ),
        Posting(
            companyName = "Demo SES Partners",
            position = "Java Engineer",
            url = "https://example.com/jobs/demo-ses",
            source = SourceId.DODA,
            salaryMin = 380,
            salaryMax = 450,
            remoteDays = 0,
            companyType = CompanyType.SES,
            housingAllowance = HousingAllowance.NO,
            location = "大阪府大阪市",
            techStack = "Java, Spring",
            notes = NOTE,
            stage = Stage.CLOSED,
            createdAt = now - days(10),
            updatedAt = now - days(4),
        ),
    )

    fun scouts(now: Long): List<Scout> = listOf(
        Scout(
            source = SourceId.FINDY,
            senderName = "Example Recruiter",
            senderKind = SenderKind.RECRUITER,
            companyName = "Example Cloud",
            receivedAt = now - days(5),
            summary = "[가짜 예시] Findy 스카우트. 회신이 필요합니다.",
        ),
        Scout(
            source = SourceId.BIZREACH,
            senderName = "Placeholder Hunter",
            senderKind = SenderKind.AGENT,
            companyName = "非公開",
            receivedAt = now - days(1),
            summary = "[가짜 예시] BizReach 스카우트.",
        ),
        Scout(
            source = SourceId.LAPRAS,
            senderName = "Fictional Scout",
            senderKind = SenderKind.RECRUITER,
            companyName = "Fictional Labs",
            receivedAt = now - days(8),
            summary = "[가짜 예시] 이미 회신한 LAPRAS 스카우트.",
            replied = true,
            repliedAt = now - days(7),
        ),
    )

    private fun days(value: Int): Long = value * 24L * 60 * 60 * 1000
}
