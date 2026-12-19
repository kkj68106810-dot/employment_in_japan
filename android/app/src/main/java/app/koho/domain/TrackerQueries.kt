package app.koho.domain

data class OverviewSnapshot(
    val stageCounts: Map<Stage, Int>,
    val topFit: List<Pair<Posting, FitScore>>,
    val unanswered: List<Scout>,
    val staleUnanswered: List<Scout>,
    val empty: Boolean,
)

object TrackerQueries {
    fun scoreOf(posting: Posting): FitScore = FitScoreEngine.score(posting.fitInput())

    fun filterAndSort(
        postings: List<Posting>,
        stage: Stage?,
        source: SourceId?,
        inHouseOnly: Boolean,
        sort: PostingSort,
    ): List<Posting> {
        val filtered = postings.filter { posting ->
            (stage == null || posting.stage == stage) &&
                (source == null || posting.source == source) &&
                (!inHouseOnly || posting.companyType == CompanyType.INHOUSE)
        }
        return when (sort) {
            PostingSort.FIT_DESC -> filtered.sortedWith(
                compareByDescending<Posting> { scoreOf(it).score }.thenByDescending { it.updatedAt },
            )
            PostingSort.NEWEST -> filtered.sortedByDescending { it.createdAt }
        }
    }

    fun overview(postings: List<Posting>, scouts: List<Scout>, now: Long): OverviewSnapshot {
        val counts = Stage.entries.associateWith { stage -> postings.count { it.stage == stage } }
        val top = postings
            .filter { it.stage != Stage.CLOSED }
            .map { it to scoreOf(it) }
            .sortedByDescending { it.second.score }
            .take(5)
        val unanswered = scouts.filter { !it.replied }.sortedBy { it.receivedAt }
        val stale = unanswered.filter { ScoutRules.isUnansweredTooLong(it, now) }
        return OverviewSnapshot(
            stageCounts = counts,
            topFit = top,
            unanswered = unanswered,
            staleUnanswered = stale,
            empty = postings.isEmpty() && scouts.isEmpty(),
        )
    }

    fun canFillSample(postings: List<Posting>, scouts: List<Scout>): Boolean =
        postings.isEmpty() && scouts.isEmpty()
}
