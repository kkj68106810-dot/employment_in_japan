package app.koho.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.koho.domain.OverviewSnapshot
import app.koho.domain.ScoutRules
import app.koho.domain.Stage
import app.koho.ui.TrackerUiState
import app.koho.ui.theme.Danger
import app.koho.ui.theme.Muted
import app.koho.ui.theme.Raised

@Composable
fun OverviewScreen(
    state: TrackerUiState,
    overview: OverviewSnapshot,
    onAdd: () -> Unit,
    onPaste: () -> Unit,
    onFillSample: () -> Unit,
    onOpenPosting: (Long) -> Unit,
    onOpenScouts: () -> Unit,
    onDismissSample: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("kōho", style = MaterialTheme.typography.headlineMedium)
        Text("도쿄 IT 이직 트래커 · 기기 안에만 저장됩니다.", color = Muted)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(onClick = onAdd, modifier = Modifier.weight(1f)) { Text("공고 추가") }
            OutlinedButton(onClick = onPaste, modifier = Modifier.weight(1f)) { Text("메일/URL 붙여넣기") }
        }
        if (overview.empty) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Raised)
                    .padding(12.dp),
            ) {
                Text("아직 기록이 없습니다.")
                Text("아래 버튼은 가짜 예시 데이터만 넣습니다. 실제 회사 기록이 아닙니다.", color = Muted)
                Spacer(Modifier.height(8.dp))
                OutlinedButton(onClick = onFillSample) { Text("예시 데이터 채우기") }
            }
        }
        state.sampleMessage?.let { message ->
            Text(message, color = Muted, modifier = Modifier.clickable(onClick = onDismissSample))
        }
        Text("전형 단계", style = MaterialTheme.typography.titleMedium)
        Stage.entries.chunked(2).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                row.forEach { stage ->
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .background(Raised)
                            .padding(12.dp),
                    ) {
                        Text(stage.label, color = Muted)
                        Text("${overview.stageCounts[stage] ?: 0}", style = MaterialTheme.typography.headlineSmall)
                    }
                }
                if (row.size == 1) Spacer(Modifier.weight(1f))
            }
        }
        Text("적합도 높은 공고", style = MaterialTheme.typography.titleMedium)
        if (overview.topFit.isEmpty()) {
            Text("진행 중인 공고가 없습니다.", color = Muted)
        } else {
            overview.topFit.forEach { (posting, fit) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Raised)
                        .clickable { onOpenPosting(posting.id) }
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(posting.position)
                        Text(posting.companyName, color = Muted)
                    }
                    Text("${fit.score}")
                }
            }
        }
        Text("미회신 스카우트", style = MaterialTheme.typography.titleMedium)
        if (overview.unanswered.isEmpty()) {
            Text("미회신 스카우트가 없습니다.", color = Muted)
        } else {
            overview.unanswered.take(6).forEach { scout ->
                val stale = ScoutRules.isUnansweredTooLong(scout, System.currentTimeMillis())
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Raised)
                        .clickable(onClick = onOpenScouts)
                        .padding(12.dp),
                ) {
                    Text(scout.senderName, color = if (stale) Danger else MaterialTheme.colorScheme.onSurface)
                    Text(
                        if (stale) "3일 넘게 회신하지 않음 · ${scout.source.label}" else scout.source.label,
                        color = if (stale) Danger else Muted,
                    )
                    Text(scout.summary, color = Muted)
                }
            }
        }
    }
}
