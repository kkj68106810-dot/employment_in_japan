package app.koho.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.koho.domain.CompanyType
import app.koho.domain.HousingAllowance
import app.koho.domain.Posting
import app.koho.domain.SourceId
import app.koho.domain.Stage
import app.koho.ui.KohoViewModel
import app.koho.ui.emptyPosting
import app.koho.ui.postingFromPatch
import app.koho.ui.theme.Muted

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PostingEditScreen(
    postingId: Long?,
    startPaste: Boolean,
    viewModel: KohoViewModel,
    existing: Posting?,
    onBack: () -> Unit,
    onSaved: (Long) -> Unit,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var form by remember(existing?.id) { mutableStateOf(existing ?: emptyPosting()) }
    var urlInput by remember { mutableStateOf(existing?.url.orEmpty()) }
    var paste by remember { mutableStateOf("") }
    var showPaste by remember { mutableStateOf(startPaste) }

    LaunchedEffect(state.importState.patch) {
        state.importState.patch?.let { patch ->
            form = postingFromPatch(form, patch)
            if (!patch.url.isNullOrBlank()) urlInput = patch.url
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        TextButton(onClick = onBack) { Text("← 취소") }
        Text(if (postingId == null) "공고 추가" else "공고 수정", style = MaterialTheme.typography.headlineSmall)
        Text("저장하기 전에는 기록되지 않습니다.", color = Muted)
        OutlinedTextField(urlInput, { urlInput = it }, label = { Text("공고 URL") }, modifier = Modifier.fillMaxWidth())
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { viewModel.fetchUrl(urlInput) }, enabled = urlInput.isNotBlank() && !state.importState.loading) {
                Text(if (state.importState.loading) "읽는 중…" else "이 주소로 채우기")
            }
            OutlinedButton(onClick = { showPaste = !showPaste }) { Text("글 붙여넣기") }
        }
        if (showPaste) {
            OutlinedTextField(
                paste,
                { paste = it },
                label = { Text("페이지 글 또는 스카우트 메일") },
                modifier = Modifier.fillMaxWidth(),
                minLines = 5,
            )
            Button(onClick = { viewModel.parsePasted(paste) }, enabled = paste.isNotBlank()) { Text("붙여넣은 글로 채우기") }
        }
        state.importState.message?.let { Text(it, color = Muted) }
        state.importState.warnings.forEach { Text(it, color = Muted) }
        if (state.importState.notice != null) {
            OutlinedButton(onClick = { viewModel.saveParsedNotice() }) { Text("해석한 메일로 스카우트/공고 저장") }
        }
        Field("회사명", form.companyName) { form = form.copy(companyName = it) }
        Field("포지션", form.position) { form = form.copy(position = it) }
        EnumDropdown("출처", SourceId.entries, form.source, { it.label }) { form = form.copy(source = it) }
        Field("연봉 하한 (万円)", form.salaryMin?.toString().orEmpty()) { form = form.copy(salaryMin = it.toIntOrNull()) }
        Field("연봉 상한 (万円)", form.salaryMax?.toString().orEmpty()) { form = form.copy(salaryMax = it.toIntOrNull()) }
        Field("주간 리모트 일수", form.remoteDays?.toString().orEmpty()) { form = form.copy(remoteDays = it.toIntOrNull()) }
        EnumDropdown("회사 유형", CompanyType.entries, form.companyType, { it.label }) { form = form.copy(companyType = it) }
        EnumDropdown("住宅手当", HousingAllowance.entries, form.housingAllowance, { it.label }) { form = form.copy(housingAllowance = it) }
        Field("근무지", form.location) { form = form.copy(location = it) }
        Field("기술 스택", form.techStack) { form = form.copy(techStack = it) }
        EnumDropdown("단계", Stage.entries, form.stage, { it.label }) { form = form.copy(stage = it) }
        OutlinedTextField(form.notes, { form = form.copy(notes = it) }, label = { Text("메모") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
        Button(
            onClick = {
                if (form.companyName.isBlank() || form.position.isBlank()) return@Button
                viewModel.savePosting(form.copy(url = urlInput.ifBlank { form.url }, id = postingId ?: 0L), onSaved)
            },
            enabled = form.companyName.isNotBlank() && form.position.isNotBlank(),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("저장") }
    }
}

@Composable
private fun Field(label: String, value: String, onChange: (String) -> Unit) {
    OutlinedTextField(value, onChange, label = { Text(label) }, modifier = Modifier.fillMaxWidth())
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun <T> EnumDropdown(label: String, options: List<T>, selected: T, text: (T) -> String, onSelect: (T) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
        OutlinedTextField(
            value = text(selected),
            onValueChange = {},
            readOnly = true,
            label = { Text(label) },
            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
            modifier = Modifier
                .menuAnchor()
                .fillMaxWidth(),
        )
        ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            options.forEach { option ->
                DropdownMenuItem(text = { Text(text(option)) }, onClick = {
                    onSelect(option)
                    expanded = false
                })
            }
        }
    }
}
