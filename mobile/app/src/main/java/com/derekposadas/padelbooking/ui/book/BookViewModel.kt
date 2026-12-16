package com.derekposadas.padelbooking.ui.book

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.derekposadas.padelbooking.data.remote.CourtDto
import com.derekposadas.padelbooking.data.remote.DayAvailability
import com.derekposadas.padelbooking.data.remote.SlotDto
import com.derekposadas.padelbooking.data.repository.BookingRepository
import com.derekposadas.padelbooking.ui.common.LoadState
import com.derekposadas.padelbooking.ui.common.toLoadState
import com.derekposadas.padelbooking.util.Format
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.ZoneId

enum class CourtFilter(val label: String) { ALL("Todas"), INDOOR("Cubiertas"), OUTDOOR("Exteriores") }

/** Turno elegido por el jugador, pendiente de confirmar. */
data class SlotSelection(val court: CourtDto, val slot: SlotDto, val date: String)

data class BookUiState(
    val today: LocalDate,
    val maxDaysAhead: Int = 14,
    val selectedDate: LocalDate = today,
    val filter: CourtFilter = CourtFilter.ALL,
    val availability: LoadState<DayAvailability> = LoadState.Loading,
    val selection: SlotSelection? = null,
    val booking: Boolean = false,
    val bookingError: String? = null,
) {
    val dates: List<LocalDate> get() = (0..maxDaysAhead).map { today.plusDays(it.toLong()) }
}

sealed interface BookEvent {
    data class Booked(val message: String) : BookEvent
}

class BookViewModel(
    private val repository: BookingRepository,
    today: LocalDate = LocalDate.now(ZoneId.of("Europe/Madrid")),
) : ViewModel() {

    private val _state = MutableStateFlow(BookUiState(today = today))
    val state: StateFlow<BookUiState> = _state.asStateFlow()

    private val _events = MutableSharedFlow<BookEvent>(extraBufferCapacity = 1)
    val events: SharedFlow<BookEvent> = _events.asSharedFlow()

    private var loadJob: Job? = null

    init {
        viewModelScope.launch {
            // El "hoy" y los límites los marca el club (su zona horaria), no el reloj del móvil
            repository.club().onSuccess { club ->
                val clubToday = LocalDate.parse(club.today)
                _state.update { it.copy(today = clubToday, selectedDate = clubToday, maxDaysAhead = club.maxDaysAhead) }
            }
            load()
        }
    }

    fun selectDate(date: LocalDate) {
        if (date == _state.value.selectedDate) return
        _state.update { it.copy(selectedDate = date) }
        load()
    }

    fun setFilter(filter: CourtFilter) = _state.update { it.copy(filter = filter) }

    fun refresh() = load()

    fun select(court: CourtDto, slot: SlotDto) {
        if (!slot.available) return
        _state.update {
            it.copy(selection = SlotSelection(court, slot, Format.iso(it.selectedDate)), bookingError = null)
        }
    }

    fun dismissSelection() = _state.update { it.copy(selection = null, bookingError = null) }

    fun confirm() {
        val selection = _state.value.selection ?: return
        if (_state.value.booking) return
        _state.update { it.copy(booking = true, bookingError = null) }
        viewModelScope.launch {
            repository.book(selection.court.id, selection.date, selection.slot.start).fold(
                onSuccess = { booking ->
                    _state.update { it.copy(booking = false, selection = null) }
                    _events.emit(BookEvent.Booked("${booking.court.name} reservada a las ${booking.startTime}"))
                    load()
                },
                onFailure = { e ->
                    _state.update { it.copy(booking = false, bookingError = e.message) }
                },
            )
        }
    }

    private fun load() {
        loadJob?.cancel()
        val date = Format.iso(_state.value.selectedDate)
        _state.update { it.copy(availability = LoadState.Loading) }
        loadJob = viewModelScope.launch {
            val result = repository.availability(date).toLoadState()
            _state.update { it.copy(availability = result) }
        }
    }
}

/** El filtro solo tiene sentido si el club tiene pistas cubiertas y exteriores a la vez. */
val DayAvailability.hasIndoorAndOutdoor: Boolean
    get() = courts.any { it.court.indoor } && courts.any { !it.court.indoor }

/** Pistas a mostrar según el filtro elegido (si no hay de los dos tipos, se muestran todas). */
fun DayAvailability.filtered(filter: CourtFilter) = courts.filter {
    if (!hasIndoorAndOutdoor) return@filter true
    when (filter) {
        CourtFilter.ALL -> true
        CourtFilter.INDOOR -> it.court.indoor
        CourtFilter.OUTDOOR -> !it.court.indoor
    }
}
