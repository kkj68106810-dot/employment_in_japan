package app.koho.ui

import app.koho.domain.CompanyType
import app.koho.domain.HousingAllowance
import app.koho.domain.PostingPatch
import app.koho.domain.SourceId
import app.koho.extract.HtmlText
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PostingFormStateTest {
    @Test
    fun patchPrefillsOnlyKnownFields() {
        val base = emptyPosting().copy(companyName = "직접 입력", notes = "메모")
        val filled = postingFromPatch(
            base,
            PostingPatch(
                companyName = "Fixture Harbor",
                position = "Backend Engineer",
                url = "https://findy-code.io/jobs/1",
                source = SourceId.FINDY,
                salaryMin = 600,
                salaryMax = 900,
                remoteDays = 3,
                companyType = CompanyType.INHOUSE,
                housingAllowance = HousingAllowance.YES,
                location = "東京都港区",
            ),
        )
        assertEquals("Fixture Harbor", filled.companyName)
        assertEquals("Backend Engineer", filled.position)
        assertEquals(600, filled.salaryMin)
        assertEquals(CompanyType.INHOUSE, filled.companyType)
        assertEquals("메모", filled.notes)
    }

    @Test
    fun shareTextYieldsFirstHttpUrl() {
        assertEquals(
            "https://www.green-japan.com/job/1",
            HtmlText.firstHttpUrl("이 공고 보세요 https://www.green-japan.com/job/1 감사합니다"),
        )
        assertNull(HtmlText.firstHttpUrl("링크 없는 메모"))
    }
}
