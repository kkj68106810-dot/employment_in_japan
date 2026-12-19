package app.koho.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Canvas = Color(0xFF09090B)
val Surface = Color(0xFF101012)
val Raised = Color(0xFF17171A)
val Ink = Color(0xFFF4F4F5)
val Muted = Color(0xFFA1A1AA)
val Faint = Color(0xFF71717A)
val Accent = Color(0xFFA5B4FC)
val AccentInk = Color(0xFF0B0C14)
val Line = Color(0x14FFFFFF)
val Danger = Color(0xFFFDA4AF)
val Good = Color(0xFF86EFAC)
val Warn = Color(0xFFFCD34D)

private val DarkColors = darkColorScheme(
    primary = Accent,
    onPrimary = AccentInk,
    background = Canvas,
    onBackground = Ink,
    surface = Surface,
    onSurface = Ink,
    surfaceVariant = Raised,
    onSurfaceVariant = Muted,
    outline = Line,
    error = Danger,
)

@Composable
fun KohoTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DarkColors,
        content = content,
    )
}
