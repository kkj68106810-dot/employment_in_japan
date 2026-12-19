package app.koho.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class TrackerQueriesTest {
    private val now = 1_800_000_000_000L

    private fun posting(
        id: Long,
        scoreSalary: Int,
        stage: Stage = Stage.INTEREST,
        source: SourceId = SourceId.FINDY,
        type: CompanyType = CompanyType.INHOUSE,
        createdAt: Long = now,
    ) = Posting(
        id = id,
        companyName = "Example $id",
        position = "Engineer $id",
        source = source,
        salaryMin = scoreSalary,
        salaryMax = scoreSalary + 100,
        remoteDays = 4,
        companyType = type,
        housingAllowance = HousingAllowance.YES,
        location = "東京",
        stage = stage,
        createdAt = createdAt,
        updatedAt = createdAt,
    )

    @Test
    fun filtersByStageSiteAndInHouseThenSorts() {
        val rows = listOf(
            posting(1, 700, stage = Stage.APPLIED, createdAt = now - 10),
            posting(2, 500, stage = Stage.INTEREST, source = SourceId.GREEN, type = CompanyType.SES, createdAt = now),
            posting(3, 600, stage = Stage.INTEREST, createdAt = now - 5),
        )
        val filtered = TrackerQueries.filterAndSort(rows, Stage.INTEREST, null, true, PostingSort.FIT_DESC)
        assertEquals(listOf(3L), filtered.map { it.id })
        val newest = TrackerQueries.filterAndSort(rows, null, null, false, PostingSort.NEWEST)
        assertEquals(listOf(2L, 3L, 1L), newest.map { it.id })
        val green = TrackerQueries.filterAndSort(rows, null, SourceId.GREEN, false, PostingSort.FIT_DESC)
        assertEquals(listOf(2L), green.map { it.id })
    }

    @Test
    fun overviewCountsStagesAndStaleScouts() {
        val postings = listOf(
            posting(1, 700, stage = Stage.INTERVIEW),
            posting(2, 400, stage = Stage.CLOSED, type = CompanyType.SES),
        )
        val scouts = listOf(
            Scout(id = 1, source = SourceId.FINDY, senderName = "A", receivedAt = now - ScoutRules.REPLY_WINDOW_MS - 1),
            Scout(id = 2, source = SourceId.GREEN, senderName = "B", receivedAt = now - 1_000, replied = true),
        )
        val overview = TrackerQueries.overview(postings, scouts, now)
        assertEquals(1, overview.stageCounts[Stage.INTERVIEW])
        assertEquals(1, overview.stageCounts[Stage.CLOSED])
        assertEquals(1, overview.topFit.size)
        assertEquals(1L, overview.topFit.first().first.id)
        assertEquals(1, overview.staleUnanswered.size)
        assertFalse(overview.empty)
        assertTrue(TrackerQueries.canFillSample(emptyList(), emptyList()))
        assertFalse(TrackerQueries.canFillSample(postings, emptyList()))
    }

    @Test
    fun unansweredWindowIsThreeDays() {
        val fresh = Scout(source = SourceId.LAPRAS, senderName = "C", receivedAt = now - ScoutRules.REPLY_WINDOW_MS + 5)
        val stale = Scout(source = SourceId.LAPRAS, senderName = "D", receivedAt = now - ScoutRules.REPLY_WINDOW_MS - 5)
        assertFalse(ScoutRules.isUnansweredTooLong(fresh, now))
        assertTrue(ScoutRules.isUnansweredTooLong(stale, now))
        assertFalse(ScoutRules.isUnansweredTooLong(stale.copy(replied = true), now))
    }
}
