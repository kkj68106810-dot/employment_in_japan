package app.koho.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class FitScoreTest {
    private val perfect = FitInput(
        salaryMin = 600,
        salaryMax = 800,
        remoteDays = 4,
        companyType = "INHOUSE",
        housingAllowance = "YES",
        location = "東京都渋谷区",
    )

    private fun criterion(input: FitInput, id: String) =
        FitScoreEngine.score(input).criteria.first { it.id == id }

    @Test
    fun perfectPostingScores100() {
        val fit = FitScoreEngine.score(perfect)
        assertEquals(100, FitCriteria.MAX_SCORE)
        assertEquals(100, fit.score)
        assertEquals("기준 모두 일치", FitScoreEngine.headline(fit))
        assertEquals("600万円 이상", fit.salaryTier)
    }

    @Test
    fun salaryTiersAndPartialBands() {
        assertEquals(CriterionStatus.MATCH, criterion(perfect.copy(salaryMin = 500, salaryMax = 500), "salary").status)
        assertEquals("500万円 이상", FitScoreEngine.salaryTier(perfect.copy(salaryMin = 500, salaryMax = 700)))
        assertEquals("700万円 이상", FitScoreEngine.salaryTier(perfect.copy(salaryMin = 700, salaryMax = 900)))
        assertEquals(FitCriteria.SALARY_STRADDLE, criterion(perfect.copy(salaryMin = 400, salaryMax = 600), "salary").earned)
        assertEquals(FitCriteria.SALARY_NEAR_POINTS, criterion(perfect.copy(salaryMin = 420, salaryMax = 480), "salary").earned)
        assertEquals(CriterionStatus.MISS, criterion(perfect.copy(salaryMin = 300, salaryMax = 400), "salary").status)
        assertEquals(CriterionStatus.UNKNOWN, criterion(perfect.copy(salaryMin = null, salaryMax = null), "salary").status)
    }

    @Test
    fun remoteCompanyHousingLocation() {
        assertEquals(CriterionStatus.MATCH, criterion(perfect.copy(remoteDays = 3), "remote").status)
        assertEquals(CriterionStatus.PARTIAL, criterion(perfect.copy(remoteDays = 5), "remote").status)
        assertEquals(CriterionStatus.MISS, criterion(perfect.copy(remoteDays = 0), "remote").status)
        assertEquals(20, criterion(perfect, "companyType").earned)
        assertEquals(0, criterion(perfect.copy(companyType = "SES"), "companyType").earned)
        assertEquals(CriterionStatus.MATCH, criterion(perfect, "housing").status)
        assertEquals(CriterionStatus.MATCH, criterion(perfect.copy(location = "도쿄 시부야"), "location").status)
        assertEquals(CriterionStatus.PARTIAL, criterion(perfect.copy(location = "フルリモート"), "location").status)
        assertEquals(CriterionStatus.MISS, criterion(perfect.copy(location = "大阪府"), "location").status)
    }

    @Test
    fun breakdownListsMatchedAndMissingCriteria() {
        val fit = FitScoreEngine.score(
            FitInput(350, 400, 0, "SES", "NO", "東京"),
        )
        assertEquals(FitCriteria.LOCATION_MATCH, fit.score)
        assertTrue(fit.criteria.any { it.status == CriterionStatus.MISS && it.id == "salary" })
        assertTrue(fit.criteria.any { it.status == CriterionStatus.MATCH && it.id == "location" })
    }
}
