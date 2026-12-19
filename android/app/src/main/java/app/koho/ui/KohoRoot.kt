package app.koho.ui

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.ViewKanban
import androidx.compose.material.icons.outlined.WorkOutline
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import app.koho.ui.screens.BoardScreen
import app.koho.ui.screens.OverviewScreen
import app.koho.ui.screens.PostingDetailScreen
import app.koho.ui.screens.PostingEditScreen
import app.koho.ui.screens.PostingsScreen
import app.koho.ui.screens.ScoutEditScreen
import app.koho.ui.screens.ScoutsScreen

private data class Tab(val route: String, val label: String, val icon: ImageVector)

private val tabs = listOf(
    Tab("overview", "개요", Icons.Outlined.Dashboard),
    Tab("postings", "공고", Icons.Outlined.WorkOutline),
    Tab("board", "보드", Icons.Outlined.ViewKanban),
    Tab("scouts", "스카우트", Icons.AutoMirrored.Outlined.Chat),
)

@Composable
fun KohoRoot(
    viewModel: KohoViewModel,
    sharedText: String?,
    onShareConsumed: () -> Unit,
) {
    val nav = rememberNavController()
    val state by viewModel.state.collectAsStateWithLifecycle()
    val backStack by nav.currentBackStackEntryAsState()
    val current = backStack?.destination?.route.orEmpty()
    val showBar = tabs.any { current == it.route }

    LaunchedEffect(sharedText) {
        if (!sharedText.isNullOrBlank()) {
            viewModel.consumeShare(sharedText)
            nav.navigate("posting/new")
            onShareConsumed()
        }
    }

    Scaffold(
        modifier = Modifier.fillMaxSize(),
        bottomBar = {
            if (showBar) {
                NavigationBar(modifier = Modifier.navigationBarsPadding()) {
                    tabs.forEach { tab ->
                        NavigationBarItem(
                            selected = current == tab.route,
                            onClick = {
                                nav.navigate(tab.route) {
                                    popUpTo(nav.graph.findStartDestination().id) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) },
                        )
                    }
                }
            }
        },
    ) { padding ->
        NavHost(
            navController = nav,
            startDestination = "overview",
            modifier = Modifier
                .padding(padding)
                .statusBarsPadding()
                .then(if (showBar) Modifier else Modifier.navigationBarsPadding()),
        ) {
            composable("overview") {
                OverviewScreen(
                    state = state,
                    overview = viewModel.overview(state),
                    onAdd = { nav.navigate("posting/new") },
                    onPaste = { nav.navigate("posting/new?paste=1") },
                    onFillSample = viewModel::fillSample,
                    onOpenPosting = { nav.navigate("posting/$it") },
                    onOpenScouts = { nav.navigate("scouts") },
                    onDismissSample = viewModel::clearSampleMessage,
                )
            }
            composable("postings") {
                PostingsScreen(
                    state = state,
                    postings = viewModel.visiblePostings(state),
                    onAdd = { nav.navigate("posting/new") },
                    onOpen = { nav.navigate("posting/$it") },
                    onStage = viewModel::setStageFilter,
                    onSource = viewModel::setSourceFilter,
                    onInHouse = viewModel::setInHouseOnly,
                    onSort = viewModel::setSort,
                )
            }
            composable("board") {
                BoardScreen(
                    postings = state.postings,
                    onOpen = { nav.navigate("posting/$it") },
                    onMove = viewModel::moveStage,
                )
            }
            composable("scouts") {
                ScoutsScreen(
                    scouts = state.scouts,
                    onAdd = { nav.navigate("scout/new") },
                    onReply = viewModel::markReplied,
                    onConvert = { id ->
                        viewModel.convertScout(id) { postingId -> nav.navigate("posting/$postingId") }
                    },
                )
            }
            composable(
                route = "posting/new?paste={paste}",
                arguments = listOf(navArgument("paste") { type = NavType.StringType; defaultValue = "0" }),
            ) { entry ->
                PostingEditScreen(
                    postingId = null,
                    startPaste = entry.arguments?.getString("paste") == "1",
                    viewModel = viewModel,
                    existing = null,
                    onBack = { nav.popBackStack() },
                    onSaved = { id ->
                        nav.popBackStack()
                        nav.navigate("posting/$id")
                    },
                )
            }
            composable("posting/new") {
                PostingEditScreen(
                    postingId = null,
                    startPaste = false,
                    viewModel = viewModel,
                    existing = null,
                    onBack = { nav.popBackStack() },
                    onSaved = { id ->
                        nav.popBackStack()
                        nav.navigate("posting/$id")
                    },
                )
            }
            composable(
                route = "posting/{id}",
                arguments = listOf(navArgument("id") { type = NavType.LongType }),
            ) { entry ->
                val id = entry.arguments?.getLong("id") ?: return@composable
                val posting = state.postings.firstOrNull { it.id == id }
                PostingDetailScreen(
                    posting = posting,
                    onBack = { nav.popBackStack() },
                    onEdit = { nav.navigate("posting/$id/edit") },
                    onDelete = {
                        viewModel.deletePosting(id)
                        nav.popBackStack()
                    },
                    onMove = { viewModel.moveStage(id, it) },
                )
            }
            composable(
                route = "posting/{id}/edit",
                arguments = listOf(navArgument("id") { type = NavType.LongType }),
            ) { entry ->
                val id = entry.arguments?.getLong("id") ?: return@composable
                PostingEditScreen(
                    postingId = id,
                    startPaste = false,
                    viewModel = viewModel,
                    existing = state.postings.firstOrNull { it.id == id },
                    onBack = { nav.popBackStack() },
                    onSaved = { nav.popBackStack() },
                )
            }
            composable("scout/new") {
                ScoutEditScreen(
                    onBack = { nav.popBackStack() },
                    onSave = {
                        viewModel.saveScout(it)
                        nav.popBackStack()
                    },
                    onParse = viewModel::parsePasted,
                    importState = state.importState,
                    onSaveParsed = {
                        viewModel.saveParsedNotice()
                        nav.popBackStack()
                    },
                )
            }
        }
    }
}
