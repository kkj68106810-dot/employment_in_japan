package app.koho

import android.app.Application
import app.koho.data.KohoDatabase
import app.koho.data.KohoRepository
import app.koho.extract.PageFetcher

class KohoApplication : Application() {
    lateinit var repository: KohoRepository
        private set
    val fetcher = PageFetcher()

    override fun onCreate() {
        super.onCreate()
        repository = KohoRepository(KohoDatabase.create(this))
    }
}
