package app.koho.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [PostingEntity::class, StageEventEntity::class, ScoutEntity::class],
    version = 1,
    exportSchema = false,
)
abstract class KohoDatabase : RoomDatabase() {
    abstract fun postings(): PostingDao
    abstract fun stageEvents(): StageEventDao
    abstract fun scouts(): ScoutDao

    companion object {
        fun create(context: Context): KohoDatabase =
            Room.databaseBuilder(context, KohoDatabase::class.java, "koho.db").build()
    }
}
