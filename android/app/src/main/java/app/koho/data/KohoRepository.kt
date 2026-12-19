package app.koho.data

import app.koho.domain.CompanyType
import app.koho.domain.ExtractedJob
import app.koho.domain.HousingAllowance
import app.koho.domain.Posting
import app.koho.domain.Scout
import app.koho.domain.SourceId
import app.koho.domain.Stage
import app.koho.domain.TrackerQueries
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class KohoRepository(private val db: KohoDatabase) {
    val postings: Flow<List<Posting>> = db.postings().observeAll().map { rows -> rows.map { it.toDomain() } }
    val scouts: Flow<List<Scout>> = db.scouts().observeAll().map { rows -> rows.map { it.toDomain() } }
    val recentEvents = db.stageEvents().observeRecent().map { rows -> rows.map { it.toDomain() } }

    fun eventsFor(postingId: Long) = db.stageEvents().observeFor(postingId).map { rows -> rows.map { it.toDomain() } }

    suspend fun posting(id: Long): Posting? = db.postings().get(id)?.toDomain()

    suspend fun savePosting(posting: Posting, now: Long = System.currentTimeMillis()): Long {
        val entity = PostingEntity.from(posting.copy(updatedAt = now))
        return if (posting.id == 0L) {
            val created = posting.copy(createdAt = now, updatedAt = now)
            val id = db.postings().insert(PostingEntity.from(created))
            db.stageEvents().insert(
                StageEventEntity(postingId = id, fromStage = null, toStage = created.stage.name, createdAt = now),
            )
            id
        } else {
            db.postings().update(entity)
            posting.id
        }
    }

    suspend fun deletePosting(id: Long) {
        db.postings().delete(id)
    }

    suspend fun moveStage(postingId: Long, to: Stage, now: Long = System.currentTimeMillis()) {
        val current = db.postings().get(postingId) ?: return
        if (current.stage == to.name) return
        db.postings().update(current.copy(stage = to.name, updatedAt = now))
        db.stageEvents().insert(
            StageEventEntity(postingId = postingId, fromStage = current.stage, toStage = to.name, createdAt = now),
        )
    }

    suspend fun saveScout(scout: Scout): Long {
        val entity = ScoutEntity.from(scout)
        return if (scout.id == 0L) db.scouts().insert(entity) else {
            db.scouts().update(entity)
            scout.id
        }
    }

    suspend fun markReplied(id: Long, now: Long = System.currentTimeMillis()) {
        val current = db.scouts().get(id) ?: return
        db.scouts().update(current.copy(replied = true, repliedAt = now))
    }

    suspend fun convertScoutToPosting(id: Long, now: Long = System.currentTimeMillis()): Long? {
        val scout = db.scouts().get(id)?.toDomain() ?: return null
        val postingId = savePosting(
            Posting(
                companyName = scout.companyName.ifBlank { scout.senderName },
                position = scout.summary.ifBlank { "포지션 미확인" }.take(120),
                source = scout.source,
                notes = scout.summary,
                stage = Stage.INTEREST,
            ),
            now,
        )
        db.scouts().update(
            ScoutEntity.from(scout.copy(postingId = postingId, replied = true, repliedAt = now)),
        )
        return postingId
    }

    suspend fun importNoticeJobs(jobs: List<ExtractedJob>, source: SourceId, now: Long = System.currentTimeMillis()) {
        for (job in jobs) {
            savePosting(
                Posting(
                    companyName = job.companyName.ifBlank { "미확인" },
                    position = job.position.ifBlank { "포지션 미확인" },
                    url = job.url,
                    source = source,
                    salaryMin = job.salaryMin,
                    salaryMax = job.salaryMax,
                    remoteDays = job.remoteDays,
                    companyType = CompanyType.from(job.companyType.ifBlank { "UNKNOWN" }),
                    housingAllowance = HousingAllowance.from(job.housingAllowance),
                    location = job.location,
                    techStack = job.techStack,
                    notes = job.notes,
                ),
                now,
            )
        }
    }

    suspend fun fillSampleIfEmpty(now: Long = System.currentTimeMillis()): Boolean {
        val postingCount = db.postings().count()
        val scoutCount = db.scouts().count()
        if (postingCount > 0 || scoutCount > 0) return false
        val ids = SampleData.postings(now).map { savePosting(it, it.createdAt) }
        SampleData.scouts(now).forEachIndexed { index, scout ->
            val linked = if (index == 0) ids.getOrNull(0) else null
            saveScout(scout.copy(postingId = linked))
        }
        return true
    }

    suspend fun isEmpty(): Boolean = db.postings().count() == 0 && db.scouts().count() == 0

    fun canFillSample(postings: List<Posting>, scouts: List<Scout>): Boolean =
        TrackerQueries.canFillSample(postings, scouts)
}
