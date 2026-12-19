package app.koho.data

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import app.koho.domain.CompanyType
import app.koho.domain.HousingAllowance
import app.koho.domain.Posting
import app.koho.domain.Scout
import app.koho.domain.SenderKind
import app.koho.domain.SourceId
import app.koho.domain.Stage
import app.koho.domain.StageEvent

@Entity(tableName = "postings")
data class PostingEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val companyName: String,
    val position: String,
    val url: String,
    val source: String,
    val salaryMin: Int?,
    val salaryMax: Int?,
    val remoteDays: Int?,
    val companyType: String,
    val housingAllowance: String,
    val location: String,
    val techStack: String,
    val notes: String,
    val stage: String,
    val createdAt: Long,
    val updatedAt: Long,
) {
    fun toDomain(): Posting = Posting(
        id = id,
        companyName = companyName,
        position = position,
        url = url,
        source = SourceId.from(source),
        salaryMin = salaryMin,
        salaryMax = salaryMax,
        remoteDays = remoteDays,
        companyType = CompanyType.from(companyType),
        housingAllowance = HousingAllowance.from(housingAllowance),
        location = location,
        techStack = techStack,
        notes = notes,
        stage = Stage.from(stage),
        createdAt = createdAt,
        updatedAt = updatedAt,
    )

    companion object {
        fun from(posting: Posting): PostingEntity = PostingEntity(
            id = posting.id,
            companyName = posting.companyName,
            position = posting.position,
            url = posting.url,
            source = posting.source.name,
            salaryMin = posting.salaryMin,
            salaryMax = posting.salaryMax,
            remoteDays = posting.remoteDays,
            companyType = posting.companyType.name,
            housingAllowance = posting.housingAllowance.name,
            location = posting.location,
            techStack = posting.techStack,
            notes = posting.notes,
            stage = posting.stage.name,
            createdAt = posting.createdAt,
            updatedAt = posting.updatedAt,
        )
    }
}

@Entity(
    tableName = "stage_events",
    foreignKeys = [
        ForeignKey(
            entity = PostingEntity::class,
            parentColumns = ["id"],
            childColumns = ["postingId"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
    indices = [Index("postingId")],
)
data class StageEventEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val postingId: Long,
    val fromStage: String?,
    val toStage: String,
    val createdAt: Long,
) {
    fun toDomain(): StageEvent = StageEvent(
        id = id,
        postingId = postingId,
        fromStage = fromStage?.let { Stage.from(it) },
        toStage = Stage.from(toStage),
        createdAt = createdAt,
    )
}

@Entity(tableName = "scouts")
data class ScoutEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val source: String,
    val senderName: String,
    val senderKind: String,
    val companyName: String,
    val postingId: Long?,
    val receivedAt: Long,
    val summary: String,
    val replied: Boolean,
    val repliedAt: Long?,
) {
    fun toDomain(): Scout = Scout(
        id = id,
        source = SourceId.from(source),
        senderName = senderName,
        senderKind = SenderKind.from(senderKind),
        companyName = companyName,
        postingId = postingId,
        receivedAt = receivedAt,
        summary = summary,
        replied = replied,
        repliedAt = repliedAt,
    )

    companion object {
        fun from(scout: Scout): ScoutEntity = ScoutEntity(
            id = scout.id,
            source = scout.source.name,
            senderName = scout.senderName,
            senderKind = scout.senderKind.name,
            companyName = scout.companyName,
            postingId = scout.postingId,
            receivedAt = scout.receivedAt,
            summary = scout.summary,
            replied = scout.replied,
            repliedAt = scout.repliedAt,
        )
    }
}
