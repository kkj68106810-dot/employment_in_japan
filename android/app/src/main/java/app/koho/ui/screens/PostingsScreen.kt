package app.koho.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.koho.domain.FitScoreEngine
import app.koho.domain.Posting
import app.koho.domain.PostingSort
import app.koho.domain.SourceId
import app.koho.domain.Stage
import app.koho.ui.TrackerUiState
import app.koho.ui.theme.Accent
import app.koho.ui.theme.Muted
import app.koho.ui.theme.Raised

@Composable
fun PostingsScreen(
    state: TrackerUiState,
    postings: List<Posting>,
    onAdd: () -> Unit,
    onOpen: (Long) -> Unit,
    onStage: (Stage?) -> Unit,
    onSource: (SourceId?) -> Unit,
    onInHouse: (Boolean) -> Unit,
    onSort: (PostingSort) -> Unit,
) {
    Scaffold(
        floatingActionButton = { FloatingActionButton(onClick = onAdd) { Text("+") } },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("공고", style = MaterialTheme.typography.headlineSmall)
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = state.sort == PostingSort.FIT_DESC, onClick = { onSort(PostingSort.FIT_DESC) }, label = { Text("적합도") })
                FilterChip(selected = state.sort == PostingSort.NEWEST, onClick = { onSort(PostingSort.NEWEST) }, label = { Text("최신순") })
                FilterChip(selected = state.inHouseOnly, onClick = { onInHouse(!state.inHouseOnly) }, label = { Text("自社開発") })
            }
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = state.stageFilter == null, onClick = { onStage(null) }, label = { Text("단계 전체") })
                Stage.entries.forEach { stage ->
                    FilterChip(selected = state.stageFilter == stage, onClick = { onStage(stage) }, label = { Text(stage.label) })
                }
            }
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = state.sourceFilter == null, onClick = { onSource(null) }, label = { Text("사이트 전체") })
                SourceId.entries.forEach { source ->
                    FilterChip(selected = state.sourceFilter == source, onClick = { onSource(source) }, label = { Text(source.label) })
                }
            }
            if (postings.isEmpty()) {
                Text("조건에 맞는 공고가 없습니다.", color = Muted)
            }
            postings.forEach { posting ->
                val fit = FitScoreEngine.score(posting.fitInput())
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Raised)
                        .clickable { onOpen(posting.id) }
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(posting.position)
                        Text("${posting.companyName} · ${posting.source.label} · ${posting.stage.label}", color = Muted)
                        Text(fit.salaryTier, color = Muted)
                    }
                    Text("${fit.score}", color = Accent, style = MaterialTheme.typography.headlineSmall)
                }
            }
        }
    }
}
