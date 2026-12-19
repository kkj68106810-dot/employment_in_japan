package app.koho.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import app.koho.data.KohoRepository
import app.koho.domain.CompanyType
import app.koho.domain.HousingAllowance
import app.koho.domain.ParsedNotice
import app.koho.domain.Posting
import app.koho.domain.PostingPatch
import app.koho.domain.PostingSort
import app.koho.domain.Scout
import app.koho.domain.SenderKind
import app.koho.domain.SourceId
import app.koho.domain.Stage
import app.koho.domain.TrackerQueries
import app.koho.extract.GuardError
import app.koho.extract.HtmlFetcher
import app.koho.extract.HtmlText
import app.koho.extract.JobPageExtractor
import app.koho.ingest.ScoutMailParser
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class ShareDraft(
    val raw: String,
    val url: String?,
)

data class ImportUiState(
    val loading: Boolean = false,
    val message: String? = null,
    val loginWall: Boolean = false,
    val via: String? = null,
    val warnings: List<String> = emptyList(),
    val patch: PostingPatch? = null,
    val notice: ParsedNotice? = null,
)

data class TrackerUiState(
    val postings: List<Posting> = emptyList(),
    val scouts: List<Scout> = emptyList(),
    val stageFilter: Stage? = null,
    val sourceFilter: SourceId? = null,
    val inHouseOnly: Boolean = false,
    val sort: PostingSort = PostingSort.FIT_DESC,
    val shareDraft: ShareDraft? = null,
    val importState: ImportUiState = ImportUiState(),
    val sampleMessage: String? = null,
)

class KohoViewModel(
    private val repository: KohoRepository,
    private val fetcher: HtmlFetcher,
    private val clock: () -> Long = { System.currentTimeMillis() },
) : ViewModel() {
    private val filters = MutableStateFlow(TrackerUiState())

    val state: StateFlow<TrackerUiState> = combine(
        repository.postings,
        repository.scouts,
        filters,
    ) { postings, scouts, ui ->
        ui.copy(postings = postings, scouts = scouts)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), TrackerUiState())

    fun visiblePostings(ui: TrackerUiState = state.value): List<Posting> =
        TrackerQueries.filterAndSort(ui.postings, ui.stageFilter, ui.sourceFilter, ui.inHouseOnly, ui.sort)

    fun overview(ui: TrackerUiState = state.value) =
        TrackerQueries.overview(ui.postings, ui.scouts, clock())

    fun setStageFilter(stage: Stage?) {
        filters.value = filters.value.copy(stageFilter = stage)
    }

    fun setSourceFilter(source: SourceId?) {
        filters.value = filters.value.copy(sourceFilter = source)
    }

    fun setInHouseOnly(value: Boolean) {
        filters.value = filters.value.copy(inHouseOnly = value)
    }

    fun setSort(sort: PostingSort) {
        filters.value = filters.value.copy(sort = sort)
    }

    fun consumeShare(raw: String?) {
        if (raw.isNullOrBlank()) return
        val url = HtmlText.firstHttpUrl(raw)
        filters.value = filters.value.copy(shareDraft = ShareDraft(raw = raw, url = url))
        if (url != null) fetchUrl(url) else parsePasted(raw)
    }

    fun clearShare() {
        filters.value = filters.value.copy(shareDraft = null)
    }

    fun fetchUrl(url: String) {
        viewModelScope.launch {
            filters.value = filters.value.copy(importState = ImportUiState(loading = true, message = "페이지를 읽는 중…"))
            val result = withContext(Dispatchers.IO) {
                try {
                    val page = fetcher.fetch(url)
                    JobPageExtractor.extractJobPage(page.html, page.url)
                } catch (error: GuardError) {
                    return@withContext JobPageExtractor.extractJobText("", url).copy(
                        loginWall = error.loginWall,
                        warnings = listOf(error.message ?: "페이지를 가져오지 못했습니다."),
                        patch = PostingPatch(url = url),
                    )
                } catch (error: Exception) {
                    return@withContext JobPageExtractor.extractJobText("", url).copy(
                        warnings = listOf(error.message ?: "페이지를 가져오지 못했습니다."),
                        patch = PostingPatch(url = url),
                    )
                }
            }
            filters.value = filters.value.copy(
                importState = ImportUiState(
                    loading = false,
                    message = if (result.loginWall) GuardErrorMessage.LOGIN else "저장하기 전에 칸을 확인하세요. (${result.via})",
                    loginWall = result.loginWall,
                    via = result.via,
                    warnings = result.warnings,
                    patch = result.patch,
                ),
            )
        }
    }

    fun parsePasted(text: String) {
        val looksLikeMail = Regex("""^(from|subject|date)\s*:""", setOf(RegexOption.IGNORE_CASE, RegexOption.MULTILINE))
            .containsMatchIn(text) || Regex("スカウト|Findy|Green|BizReach|LAPRAS|Wantedly|Forkwell|doda|マイナビ", RegexOption.IGNORE_CASE)
            .containsMatchIn(text)
        if (looksLikeMail) {
            val notice = ScoutMailParser.parseRaw(text)
            val job = notice.jobs.firstOrNull()
            val patch = job?.let {
                PostingPatch(
                    companyName = it.companyName,
                    position = it.position,
                    url = it.url.ifBlank { null },
                    source = notice.source,
                    salaryMin = it.salaryMin,
                    salaryMax = it.salaryMax,
                    remoteDays = it.remoteDays,
                    companyType = it.companyType.takeIf { type -> type.isNotBlank() }?.let(CompanyType::from),
                    housingAllowance = HousingAllowance.from(it.housingAllowance).takeIf { housing -> housing != HousingAllowance.UNKNOWN },
                    location = it.location.ifBlank { null },
                    techStack = it.techStack.ifBlank { null },
                    notes = it.notes.ifBlank { null },
                )
            }
            filters.value = filters.value.copy(
                importState = ImportUiState(
                    message = "메일/붙여넣은 글을 기기에서 해석했습니다. 저장 전에 확인하세요.",
                    via = notice.parser,
                    patch = patch,
                    notice = notice,
                ),
            )
        } else {
            val extracted = JobPageExtractor.extractJobText(text, HtmlText.firstHttpUrl(text).orEmpty())
            filters.value = filters.value.copy(
                importState = ImportUiState(
                    message = "붙여넣은 글로 칸을 채웠습니다. 저장 전에 확인하세요.",
                    via = extracted.via,
                    warnings = extracted.warnings,
                    patch = extracted.patch,
                ),
            )
        }
    }

    fun clearImport() {
        filters.value = filters.value.copy(importState = ImportUiState())
    }

    fun savePosting(posting: Posting, onSaved: (Long) -> Unit = {}) {
        viewModelScope.launch {
            val id = repository.savePosting(posting)
            clearImport()
            clearShare()
            onSaved(id)
        }
    }

    fun deletePosting(id: Long) {
        viewModelScope.launch { repository.deletePosting(id) }
    }

    fun moveStage(id: Long, stage: Stage) {
        viewModelScope.launch { repository.moveStage(id, stage) }
    }

    fun saveScout(scout: Scout) {
        viewModelScope.launch { repository.saveScout(scout) }
    }

    fun markReplied(id: Long) {
        viewModelScope.launch { repository.markReplied(id) }
    }

    fun convertScout(id: Long, onConverted: (Long) -> Unit = {}) {
        viewModelScope.launch {
            val postingId = repository.convertScoutToPosting(id) ?: return@launch
            onConverted(postingId)
        }
    }

    fun saveParsedNotice() {
        val notice = filters.value.importState.notice ?: return
        viewModelScope.launch {
            if (notice.createScout) {
                repository.saveScout(
                    Scout(
                        source = notice.source,
                        senderName = notice.senderName,
                        senderKind = notice.senderKind,
                        companyName = notice.jobs.firstOrNull()?.companyName.orEmpty(),
                        receivedAt = notice.receivedAt,
                        summary = notice.summary,
                    ),
                )
            }
            repository.importNoticeJobs(notice.jobs, notice.source)
            clearImport()
        }
    }

    fun fillSample() {
        viewModelScope.launch {
            val filled = repository.fillSampleIfEmpty()
            filters.value = filters.value.copy(
                sampleMessage = if (filled) {
                    "가짜 예시 데이터를 넣었습니다. 실제 지원 기록이 아닙니다."
                } else {
                    "이미 저장된 기록이 있어 예시 데이터를 넣지 않았습니다."
                },
            )
        }
    }

    fun clearSampleMessage() {
        filters.value = filters.value.copy(sampleMessage = null)
    }

    companion object {
        fun factory(repository: KohoRepository, fetcher: HtmlFetcher): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    KohoViewModel(repository, fetcher) as T
            }
    }
}

private object GuardErrorMessage {
    const val LOGIN = "이 페이지는 로그인 뒤에 있습니다. 화면의 글을 붙여 넣으면 같은 방식으로 채웁니다."
}

fun emptyPosting(): Posting = Posting(companyName = "", position = "")

fun postingFromPatch(base: Posting, patch: PostingPatch?): Posting {
    if (patch == null) return base
    return base.copy(
        companyName = patch.companyName ?: base.companyName,
        position = patch.position ?: base.position,
        url = patch.url ?: base.url,
        source = patch.source ?: base.source,
        salaryMin = patch.salaryMin ?: base.salaryMin,
        salaryMax = patch.salaryMax ?: base.salaryMax,
        remoteDays = patch.remoteDays ?: base.remoteDays,
        companyType = patch.companyType ?: base.companyType,
        housingAllowance = patch.housingAllowance ?: base.housingAllowance,
        location = patch.location ?: base.location,
        techStack = patch.techStack ?: base.techStack,
        notes = patch.notes ?: base.notes,
    )
}

fun emptyScout(): Scout = Scout(
    source = SourceId.FINDY,
    senderName = "",
    senderKind = SenderKind.RECRUITER,
    receivedAt = System.currentTimeMillis(),
)
