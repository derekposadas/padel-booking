package com.derekposadas.padelbooking.ui

import com.derekposadas.padelbooking.data.remote.ApiError
import com.derekposadas.padelbooking.data.remote.OrderDto
import com.derekposadas.padelbooking.data.remote.OrderLineDto
import com.derekposadas.padelbooking.data.remote.ProductDto
import com.derekposadas.padelbooking.data.repository.ShopRepository

/** Tienda en memoria para probar el ViewModel y las capturas sin red. */
class FakeShopRepository : ShopRepository {

    val paddle = ProductDto(9, "Adidas Metalbone 3.3", "Adidas", "PALA", "Diamante de potencia.", 299.95, 4, "PADDLE", "#141414", "#e5302d", "DIAMOND")
    val control = ProductDto(12, "Nox ML10 Pro Cup", "Nox", "PALA", "Redonda de control.", 159.95, 10, "PADDLE", "#202326", "#c8102e", "ROUND")
    val balls = ProductDto(4, "Bote de 3 pelotas", "Padel Booking", "PELOTAS", null, 6.5, 60, "BALLS", "#e4f04a", "#15181d")
    val bag = ProductDto(5, "Paletero del club", "Padel Booking", "PALETERO", null, 59.9, 0, "BAG", "#15181d", "#d4f53c")

    var products = listOf(paddle, control, balls, bag)
    var buyError: ApiError? = null
    val purchases = mutableListOf<Map<Long, Int>>()
    var orders = mutableListOf<OrderDto>()

    override suspend fun products() = Result.success(products)

    override suspend fun buy(cart: Map<Long, Int>): Result<OrderDto> {
        buyError?.let { return Result.failure(it) }
        purchases += cart
        val lines = cart.map { (id, qty) ->
            val product = products.first { it.id == id }
            OrderLineDto(id, product.name, qty, product.price, product.price * qty)
        }
        val order = OrderDto(40 + purchases.size.toLong(), lines.sumOf { it.subtotal }, "2026-06-10T10:00:00Z", lines)
        orders.add(0, order)
        return Result.success(order)
    }

    override suspend fun myOrders() = Result.success(orders.toList())
}
