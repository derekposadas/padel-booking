package com.derekposadas.padelbooking.ui

import com.derekposadas.padelbooking.MainDispatcherRule
import com.derekposadas.padelbooking.ui.bookings.MyBookingsViewModel
import com.derekposadas.padelbooking.ui.common.LoadState
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

class MyBookingsViewModelTest {

    @get:Rule
    val mainDispatcher = MainDispatcherRule()

    private val repository = FakeBookingRepository()

    @Test
    fun `cancelar pide confirmación, cancela y recarga la lista`() = runTest {
        val vm = MyBookingsViewModel(repository)
        vm.refresh()
        val booking = (vm.state.value.bookings as LoadState.Success).data.single()

        vm.askCancel(booking)
        assertEquals(booking, vm.state.value.toCancel)

        val message = launch(UnconfinedTestDispatcher(testScheduler)) { assertEquals("Reserva cancelada", vm.messages.first()) }
        vm.confirmCancel()
        message.join()

        assertEquals(listOf(10L), repository.cancelled)
        assertNull(vm.state.value.toCancel)
        assertEquals(emptyList<Any>(), (vm.state.value.bookings as LoadState.Success).data)
    }

    @Test
    fun `no ofrece cancelar reservas que ya no se pueden cancelar`() {
        val vm = MyBookingsViewModel(repository)
        vm.askCancel(repository.booking(5, cancellable = false))
        assertNull(vm.state.value.toCancel)
    }
}
