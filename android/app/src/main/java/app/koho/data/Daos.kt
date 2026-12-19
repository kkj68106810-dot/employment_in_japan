package app.koho.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface PostingDao {
    @Query("SELECT * FROM postings ORDER BY updatedAt DESC")
    fun observeAll(): Flow<List<PostingEntity>>

    @Query("SELECT * FROM postings WHERE id = :id")
    suspend fun get(id: Long): PostingEntity?

    @Query("SELECT COUNT(*) FROM postings")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(entity: PostingEntity): Long

    @Update
    suspend fun update(entity: PostingEntity)

    @Query("DELETE FROM postings WHERE id = :id")
    suspend fun delete(id: Long)
}

@Dao
interface StageEventDao {
    @Query("SELECT * FROM stage_events WHERE postingId = :postingId ORDER BY createdAt ASC")
    fun observeFor(postingId: Long): Flow<List<StageEventEntity>>

    @Query("SELECT * FROM stage_events ORDER BY createdAt DESC LIMIT 12")
    fun observeRecent(): Flow<List<StageEventEntity>>

    @Insert
    suspend fun insert(entity: StageEventEntity): Long
}

@Dao
interface ScoutDao {
    @Query("SELECT * FROM scouts ORDER BY receivedAt DESC")
    fun observeAll(): Flow<List<ScoutEntity>>

    @Query("SELECT * FROM scouts WHERE id = :id")
    suspend fun get(id: Long): ScoutEntity?

    @Query("SELECT COUNT(*) FROM scouts")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(entity: ScoutEntity): Long

    @Update
    suspend fun update(entity: ScoutEntity)

    @Query("DELETE FROM scouts WHERE id = :id")
    suspend fun delete(id: Long)
}
