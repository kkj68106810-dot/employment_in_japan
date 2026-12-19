package app.koho.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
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
fun BoardScreen(
    postings: List<Posting>,
    onOpen: (Long) -> Unit,
    onMove: (Long, Stage) -> Unit,
) {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("보드", style = MaterialTheme.typography.headlineSmall)
        Text("단계를 바꾸면 이동 날짜가 기록됩니다.", color = Muted)
        Row(
            modifier = Modifier
                .fillMaxSize()
                .horizontalScroll(rememberScrollState())
                .padding(top = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Stage.entries.forEach { stage ->
                Column(
                    modifier = Modifier
                        .width(220.dp)
                        .fillMaxHeight()
                        .background(Raised)
                        .padding(10.dp)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text("${stage.label} · ${postings.count { it.stage == stage }}")
                    postings.filter { it.stage == stage }.forEach { posting ->
                        BoardCard(posting, onOpen, onMove)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BoardCard(posting: Posting, onOpen: (Long) -> Unit, onMove: (Long, Stage) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    val fit = FitScoreEngine.score(posting.fitInput())
    Column(
        modifier = Modifier
            .background(MaterialTheme.colorScheme.surface)
            .clickable { onOpen(posting.id) }
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text(posting.position)
        Text("${posting.companyName} · ${fit.score}", color = Muted)
        ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
            OutlinedTextField(
                value = posting.stage.label,
                onValueChange = {},
                readOnly = true,
                label = { Text("단계 이동") },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
                modifier = Modifier.menuAnchor(),
            )
            ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                Stage.entries.forEach { stage ->
                    DropdownMenuItem(
                        text = { Text(stage.label) },
                        onClick = {
                            onMove(posting.id, stage)
                            expanded = false
                        },
                    )
                }
            }
        }
    }
}
