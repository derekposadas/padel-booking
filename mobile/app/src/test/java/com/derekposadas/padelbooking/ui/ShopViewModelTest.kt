package com.derekposadas.padelbooking.ui

import com.derekposadas.padelbooking.MainDispatcherRule
import com.derekposadas.padelbooking.data.remote.ApiError
import com.derekposadas.padelbooking.ui.common.LoadState
import com.derekposadas.padelbooking.ui.shop.MAX_UNITS
import com.derekposadas.padelbooking.ui.shop.ShopViewModel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class ShopViewModelTest {

    @get:Rule
    val dispatcher = MainDispatcherRule()

    private val repository = FakeShopRepository()

    @Test
    fun `carga el catálogo y las compras al abrir la tienda`() {
        val vm = ShopViewModel(repository)
        val products = (vm.state.value.products as LoadState.Success).data
        assertEquals(listOf("Adidas Metalbone 3.3", "Nox ML10 Pro Cup", "Bote de 3 pelotas", "Paletero del club"), products.map { it.name })
    }

    @Test
    fun `filtra por nombre o marca sin acentos y por categoría`() {
        val vm = ShopViewModel(repository)
        assertEquals(listOf("PALA", "PELOTAS", "PALETERO"), vm.state.value.categories)

        vm.setQuery("NOX")
        assertEquals(listOf("Nox ML10 Pro Cup"), vm.state.value.visible.map { it.name })

        vm.setQuery("adidas metalbone")
        assertEquals(listOf("Adidas Metalbone 3.3"), vm.state.value.visible.map { it.name })

        vm.setQuery("")
        vm.setCategory("PELOTAS")
        assertEquals(listOf("Bote de 3 pelotas"), vm.state.value.visible.map { it.name })

        vm.setQuery("paletero")
        assertTrue(vm.state.value.visible.isEmpty())
        vm.clearFilters()
        assertEquals(4, vm.state.value.visible.size)
    }

    @Test
    fun `el carrito respeta el stock, el máximo por pedido y lo agotado`() {
        val vm = ShopViewModel(repository)
        repeat(6) { vm.add(repository.paddle) }
        assertEquals(4, vm.state.value.cart[repository.paddle.id])
        assertFalse(vm.state.value.canAdd(repository.paddle))

        repeat(15) { vm.add(repository.balls) }
        assertEquals(MAX_UNITS, vm.state.value.cart[repository.balls.id])

        vm.add(repository.bag)
        assertEquals(null, vm.state.value.cart[repository.bag.id])

        assertEquals(4 * 299.95 + MAX_UNITS * 6.5, vm.state.value.total, 0.001)
        assertEquals(4 + MAX_UNITS, vm.state.value.units)
    }

    @Test
    fun `quitar la última unidad saca el producto del carrito`() {
        val vm = ShopViewModel(repository)
        vm.add(repository.control)
        vm.setCartOpen(true)
        vm.setQuantity(repository.control, 0)
        assertTrue(vm.state.value.cart.isEmpty())
        // Con el carrito vacío la hoja del carrito se cierra sola
        assertFalse(vm.state.value.cartOpen)
    }

    @Test
    fun `comprar envía el carrito, lo vacía y enseña el pedido`() = runTest {
        val vm = ShopViewModel(repository)
        vm.add(repository.control)
        vm.add(repository.balls)
        vm.add(repository.balls)
        val message = launch(UnconfinedTestDispatcher(testScheduler)) { assertTrue(vm.messages.first().contains("Pedido nº 41")) }

        vm.buy()

        message.join()
        assertEquals(listOf(mapOf(12L to 1, 4L to 2)), repository.purchases)
        assertTrue(vm.state.value.cart.isEmpty())
        assertEquals(41L, vm.state.value.orders.first().id)
    }

    @Test
    fun `si la compra falla se mantiene el carrito y se avisa`() = runTest {
        repository.buyError = ApiError("Solo quedan 4 unidades de «Adidas Metalbone 3.3»", 422)
        val vm = ShopViewModel(repository)
        vm.add(repository.paddle)
        val message = launch(UnconfinedTestDispatcher(testScheduler)) {
            assertEquals("Solo quedan 4 unidades de «Adidas Metalbone 3.3»", vm.messages.first())
        }

        vm.buy()

        message.join()
        assertEquals(1, vm.state.value.cart[repository.paddle.id])
        assertFalse(vm.state.value.buying)
    }

    @Test
    fun `la pestaña de la tienda solo aparece con la sesión iniciada`() {
        assertFalse(Routes.SHOP in tabsFor(loggedIn = false))
        assertEquals(listOf(Routes.BOOK, Routes.SHOP, Routes.MY_BOOKINGS, Routes.ACCOUNT), tabsFor(loggedIn = true))
    }
}
