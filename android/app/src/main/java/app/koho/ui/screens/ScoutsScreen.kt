package app.koho.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.koho.domain.Scout
import app.koho.domain.ScoutRules
import app.koho.domain.SenderKind
import app.koho.domain.SourceId
import app.koho.ui.ImportUiState
import app.koho.ui.emptyScout
import app.koho.ui.theme.Danger
import app.koho.ui.theme.Muted
import app.koho.ui.theme.Raised

private val scoutSources = listOf(
    SourceId.FINDY, SourceId.GREEN, SourceId.BIZREACH, SourceId.LAPRAS,
    SourceId.DODA, SourceId.MYNAVI, SourceId.FORKWELL, SourceId.WANTEDLY,
)

@Composable
fun ScoutsScreen(
    scouts: List<Scout>,
    onAdd: () -> Unit,
    onReply: (Long) -> Unit,
    onConvert: (Long) -> Unit,
) {
    val now = System.currentTimeMillis()
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text("스카우트", style = MaterialTheme.typography.headlineSmall)
        Text("Findy, Green, BizReach, LAPRAS, doda, マイナビ転職, Forkwell, Wantedly", color = Muted)
        Button(onClick = onAdd) { Text("스카우트 추가 / 메일 붙여넣기") }
        if (scouts.isEmpty()) Text("아직 스카우트가 없습니다.", color = Muted)
        scouts.forEach { scout ->
            val stale = ScoutRules.isUnansweredTooLong(scout, now)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Raised)
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(scout.senderName, color = if (stale) Danger else MaterialTheme.colorScheme.onSurface)
                Text(
                    "${scout.source.label} · ${scout.companyName.ifBlank { "회사 미연결" }} · ${if (scout.replied) "회신함" else "미회신"}",
                    color = if (stale) Danger else Muted,
                )
                if (stale) Text("3일 넘게 회신하지 않았습니다.", color = Danger)
                Text(scout.summary, color = Muted)
                if (!scout.replied) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { onReply(scout.id) }) { Text("회신함") }
                        OutlinedButton(onClick = { onConvert(scout.id) }) { Text("공고로 전환") }
                    }
                }
            }
        }
    }
}

@Composable
fun ScoutEditScreen(
    onBack: () -> Unit,
    onSave: (Scout) -> Unit,
    onParse: (String) -> Unit,
    importState: ImportUiState,
    onSaveParsed: () -> Unit,
) {
    var form by remember { mutableStateOf(emptyScout()) }
    var paste by remember { mutableStateOf("") }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        TextButton(onClick = onBack) { Text("← 취소") }
        Text("스카우트 추가", style = MaterialTheme.typography.headlineSmall)
        OutlinedTextField(
            paste,
            { paste = it },
            label = { Text("스카우트 메일 원문") },
            modifier = Modifier.fillMaxWidth(),
            minLines = 6,
        )
        Button(onClick = { onParse(paste) }, enabled = paste.isNotBlank()) { Text("메일 해석") }
        importState.message?.let { Text(it, color = Muted) }
        importState.notice?.let { notice ->
            Text("${notice.source.label} · ${notice.senderName} · 공고 ${notice.jobs.size}건", color = Muted)
            Button(onClick = onSaveParsed) { Text("해석 결과 저장") }
        }
        OutlinedTextField(form.senderName, { form = form.copy(senderName = it) }, label = { Text("보낸 사람") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(form.companyName, { form = form.copy(companyName = it) }, label = { Text("회사") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(form.summary, { form = form.copy(summary = it) }, label = { Text("요약") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
        Text("출처", color = Muted)
        scoutSources.chunked(2).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                row.forEach { source ->
                    OutlinedButton(onClick = { form = form.copy(source = source) }) {
                        Text(if (form.source == source) "✓ ${source.label}" else source.label)
                    }
                }
            }
        }
        Text("보낸 사람 유형", color = Muted)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            SenderKind.entries.forEach { kind ->
                OutlinedButton(onClick = { form = form.copy(senderKind = kind) }) {
                    Text(if (form.senderKind == kind) "✓ ${kind.label}" else kind.label)
                }
            }
        }
        Button(
            onClick = { if (form.senderName.isNotBlank()) onSave(form) },
            enabled = form.senderName.isNotBlank(),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("저장") }
    }
}
