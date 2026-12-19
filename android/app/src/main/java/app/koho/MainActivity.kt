package app.koho

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.koho.ui.KohoRoot
import app.koho.ui.KohoViewModel
import app.koho.ui.theme.KohoTheme

class MainActivity : ComponentActivity() {
    private val app get() = application as KohoApplication
    private val viewModel: KohoViewModel by viewModels {
        KohoViewModel.factory(app.repository, app.fetcher)
    }
    private var sharedText by mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        sharedText = extractShare(intent)
        setContent {
            KohoTheme {
                KohoRoot(viewModel = viewModel, sharedText = sharedText, onShareConsumed = { sharedText = null })
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        sharedText = extractShare(intent)
    }

    private fun extractShare(intent: Intent?): String? {
        if (intent?.action != Intent.ACTION_SEND) return null
        if (intent.type != "text/plain") return null
        return intent.getStringExtra(Intent.EXTRA_TEXT)
    }
}
