package app.koho.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.koho.domain.FitScoreEngine
import app.koho.domain.Posting
import app.koho.domain.Stage
import app.koho.ui.theme.Muted
import app.koho.ui.theme.Raised

@Composable
fun PostingDetailScreen(
    posting: Posting?,
    onBack: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    onMove: (Stage) -> Unit,
) {
    var confirmDelete by remember { mutableStateOf(false) }
    if (posting == null) {
        Column(Modifier.padding(16.dp)) {
            Text("공고를 찾을 수 없습니다.")
            TextButton(onClick = onBack) { Text("돌아가기") }
        }
        return
    }
    val fit = FitScoreEngine.score(posting.fitInput())
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        TextButton(onClick = onBack) { Text("← 목록") }
        Text(posting.position, style = MaterialTheme.typography.headlineSmall)
        Text(posting.companyName, color = Muted)
        Text("적합도 ${fit.score} / ${fit.maxScore} · ${fit.salaryTier}", style = MaterialTheme.typography.titleMedium)
        Text(FitScoreEngine.headline(fit), color = Muted)
        fit.criteria.forEach { row ->
            Column(
                Modifier
                    .fillMaxWidth()
                    .background(Raised)
                    .padding(12.dp),
            ) {
                Text("${row.label} · ${row.status.label} · ${row.earned}/${row.maxPoints}")
                Text(row.description, color = Muted)
                Text(row.reason, color = Muted)
            }
        }
        Text("단계", style = MaterialTheme.typography.titleMedium)
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Stage.entries.forEach { stage ->
                FilterChip(selected = posting.stage == stage, onClick = { onMove(stage) }, label = { Text(stage.label) })
            }
        }
        Info("출처", posting.source.label)
        Info("연봉", salaryLabel(posting.salaryMin, posting.salaryMax))
        Info("리모트", posting.remoteDays?.let { "주 ${it}일" } ?: "미확인")
        Info("회사 유형", posting.companyType.label)
        Info("住宅手当", posting.housingAllowance.label)
        Info("근무지", posting.location.ifBlank { "미확인" })
        Info("기술 스택", posting.techStack.ifBlank { "—" })
        Info("URL", posting.url.ifBlank { "—" })
        Info("메모", posting.notes.ifBlank { "—" })
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onEdit) { Text("수정") }
            OutlinedButton(onClick = { confirmDelete = true }) { Text("삭제") }
        }
    }
    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("공고를 삭제할까요?") },
            text = { Text("이 공고와 단계 기록이 기기에서 지워집니다.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmDelete = false
                    onDelete()
                }) { Text("삭제") }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("취소") } },
        )
    }
}

@Composable
private fun Info(label: String, value: String) {
    Column {
        Text(label, color = Muted)
        Text(value)
    }
}

private fun salaryLabel(min: Int?, max: Int?): String = when {
    min != null && max != null -> "${min}–${max}万円"
    min != null -> "${min}万円〜"
    max != null -> "〜${max}万円"
    else -> "미확인"
}
