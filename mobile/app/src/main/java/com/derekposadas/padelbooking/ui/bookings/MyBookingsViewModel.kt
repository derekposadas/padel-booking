package com.derekposadas.padelbooking.ui.bookings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.derekposadas.padelbooking.data.remote.BookingDto
import com.derekposadas.padelbooking.data.repository.BookingRepository
import com.derekposadas.padelbooking.data.repository.BookingScope
import com.derekposadas.padelbooking.ui.common.LoadState
import com.derekposadas.padelbooking.ui.common.toLoadState
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MyBookingsUiState(
    val scope: BookingScope = BookingScope.UPCOMING,
    val bookings: LoadState<List<BookingDto>> = LoadState.Loading,
    val toCancel: BookingDto? = null,
    val cancelling: Boolean = false,
)

class MyBookingsViewModel(private val repository: BookingRepository) : ViewModel() {

    private val _state = MutableStateFlow(MyBookingsUiState())
    val state: StateFlow<MyBookingsUiState> = _state.asStateFlow()

    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 1)
    val messages: SharedFlow<String> = _messages.asSharedFlow()

    private var loadJob: Job? = null

    // La pantalla llama a refresh() cada vez que se muestra, para ver al momento lo que se acaba de reservar

    fun setScope(scope: BookingScope) {
        if (scope == _state.value.scope) return
        _state.update { it.copy(scope = scope) }
        load()
    }

    fun refresh() = load()

    fun askCancel(booking: BookingDto) {
        if (booking.cancellable) _state.update { it.copy(toCancel = booking) }
    }

    fun dismissCancel() = _state.update { it.copy(toCancel = null) }

    fun confirmCancel() {
        val booking = _state.value.toCancel ?: return
        if (_state.value.cancelling) return
        _state.update { it.copy(cancelling = true) }
        viewModelScope.launch {
            val result = repository.cancel(booking.id)
            _state.update { it.copy(cancelling = false, toCancel = null) }
            result.fold(
                onSuccess = {
                    _messages.emit("Reserva cancelada")
                    load()
                },
                onFailure = { _messages.emit(it.message ?: "No se ha podido cancelar") },
            )
        }
    }

    private fun load() {
        loadJob?.cancel()
        val scope = _state.value.scope
        _state.update { it.copy(bookings = LoadState.Loading) }
        loadJob = viewModelScope.launch {
            val result = repository.myBookings(scope).toLoadState()
            _state.update { it.copy(bookings = result) }
        }
    }
}
