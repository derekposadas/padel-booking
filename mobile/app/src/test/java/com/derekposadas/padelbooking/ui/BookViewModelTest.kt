package com.derekposadas.padelbooking.ui

import com.derekposadas.padelbooking.MainDispatcherRule
import com.derekposadas.padelbooking.data.remote.ApiError
import com.derekposadas.padelbooking.ui.book.BookEvent
import com.derekposadas.padelbooking.ui.book.BookViewModel
import com.derekposadas.padelbooking.ui.book.CourtFilter
import com.derekposadas.padelbooking.ui.book.filtered
import com.derekposadas.padelbooking.ui.book.hasIndoorAndOutdoor
import com.derekposadas.padelbooking.ui.common.LoadState
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.LocalDate

class BookViewModelTest {

    @get:Rule
    val mainDispatcher = MainDispatcherRule()

    private val repository = FakeBookingRepository()

    // El móvil cree que es otro día: manda la fecha del club
    private fun viewModel() = BookViewModel(repository, today = LocalDate.of(2020, 1, 1))

    @Test
    fun `carga los turnos del día del club al empezar`() {
        val vm = viewModel()
        val state = vm.state.value
        assertEquals(LocalDate.of(2026, 6, 10), state.selectedDate)
        assertEquals(15, state.dates.size)
        assertEquals(listOf("2026-06-10"), repository.requestedDates)
        assertTrue(state.availability is LoadState.Success)
    }

    @Test
    fun `al cambiar de día pide la disponibilidad de ese día`() {
        val vm = viewModel()
        vm.selectDate(LocalDate.of(2026, 6, 12))
        vm.selectDate(LocalDate.of(2026, 6, 12))
        assertEquals(listOf("2026-06-10", "2026-06-12"), repository.requestedDates)
    }

    @Test
    fun `filtra pistas cubiertas y exteriores`() {
        val vm = viewModel()
        val day = (vm.state.value.availability as LoadState.Success).data
        assertEquals(listOf("Pista 1"), day.filtered(CourtFilter.INDOOR).map { it.court.name })
        assertEquals(listOf("Pista 3"), day.filtered(CourtFilter.OUTDOOR).map { it.court.name })
        assertEquals(2, day.filtered(CourtFilter.ALL).size)
    }

    @Test
    fun `si todas las pistas son cubiertas el filtro no oculta ninguna`() {
        val vm = viewModel()
        val mixed = (vm.state.value.availability as LoadState.Success).data
        val allIndoor = mixed.copy(courts = mixed.courts.map { it.copy(court = it.court.copy(indoor = true)) })

        assertEquals(false, allIndoor.hasIndoorAndOutdoor)
        assertEquals(2, allIndoor.filtered(CourtFilter.OUTDOOR).size)
        assertEquals(true, mixed.hasIndoorAndOutdoor)
    }

    @Test
    fun `no deja seleccionar un turno ocupado`() {
        val vm = viewModel()
        val busy = (vm.state.value.availability as LoadState.Success).data.courts[0].slots[1]
        vm.select(repository.indoor, busy)
        assertNull(vm.state.value.selection)
    }

    @Test
    fun `reservar avisa, cierra el diálogo y recarga los turnos`() = runTest {
        val vm = viewModel()
        val free = (vm.state.value.availability as LoadState.Success).data.courts[0].slots[0]
        vm.select(repository.indoor, free)
        assertEquals("2026-06-10", vm.state.value.selection?.date)

        val received = mutableListOf<BookEvent>()
        val collector = launch(UnconfinedTestDispatcher(testScheduler)) { received += vm.events.first() }
        vm.confirm()
        collector.join()

        assertEquals(BookEvent.Booked("Pista 1 reservada a las 08:00"), received.single())
        assertNull(vm.state.value.selection)
        assertFalse(vm.state.value.booking)
        assertEquals(2, repository.requestedDates.size)
    }

    @Test
    fun `si la API rechaza la reserva enseña el motivo en el diálogo`() {
        repository.bookError = ApiError("Ya tienes 3 reservas activas", 422)
        val vm = viewModel()
        val free = (vm.state.value.availability as LoadState.Success).data.courts[0].slots[0]
        vm.select(repository.indoor, free)
        vm.confirm()
        assertEquals("Ya tienes 3 reservas activas", vm.state.value.bookingError)
        assertTrue(vm.state.value.selection != null)
    }
}
