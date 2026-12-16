package com.derekposadas.padelbooking.ui.shop

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.derekposadas.padelbooking.data.remote.OrderDto
import com.derekposadas.padelbooking.data.remote.ProductDto
import com.derekposadas.padelbooking.data.repository.ShopRepository
import com.derekposadas.padelbooking.ui.common.LoadState
import com.derekposadas.padelbooking.ui.common.toLoadState
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** Máximo de unidades de un mismo producto por pedido (lo mismo que exige la API). */
const val MAX_UNITS = 10

val CATEGORY_ORDER = listOf("PALA", "PELOTAS", "PALETERO", "ACCESORIO")

/** "Muñequeras" → "munequeras": para buscar sin preocuparse de acentos ni mayúsculas. */
internal fun normalize(text: String): String =
    java.text.Normalizer.normalize(text, java.text.Normalizer.Form.NFD)
        .replace(Regex("\\p{M}+"), "")
        .lowercase()
        .trim()

data class CartLine(val product: ProductDto, val quantity: Int) {
    val subtotal: Double get() = product.price * quantity
}

data class ShopUiState(
    val products: LoadState<List<ProductDto>> = LoadState.Loading,
    /** Id de producto → unidades en el carrito. */
    val cart: Map<Long, Int> = emptyMap(),
    val detail: ProductDto? = null,
    val cartOpen: Boolean = false,
    val buying: Boolean = false,
    val orders: List<OrderDto> = emptyList(),
    /** Filtros del catálogo: texto (nombre o marca) y categoría (null = todas). */
    val query: String = "",
    val category: String? = null,
) {
    /** Categorías que hay en el catálogo, en el orden de la tienda. */
    val categories: List<String>
        get() = CATEGORY_ORDER.filter { c -> (products as? LoadState.Success)?.data.orEmpty().any { it.category == c } }

    /** Productos que pasan los filtros (sin distinguir mayúsculas ni acentos). */
    val visible: List<ProductDto>
        get() {
            val words = normalize(query).split(Regex("\\s+")).filter { it.isNotBlank() }
            return (products as? LoadState.Success)?.data.orEmpty().filter { product ->
                (category == null || product.category == category) &&
                    normalize("${product.name} ${product.brand.orEmpty()}").let { text -> words.all { it in text } }
            }
        }

    /** Líneas del carrito con los productos que siguen a la venta. */
    val lines: List<CartLine>
        get() = (products as? LoadState.Success)?.data.orEmpty()
            .filter { (cart[it.id] ?: 0) > 0 }
            .map { CartLine(it, cart.getValue(it.id)) }

    val units: Int get() = lines.sumOf { it.quantity }
    val total: Double get() = lines.sumOf { it.subtotal }

    /** Cuántas unidades más se pueden añadir de un producto (stock y límite por pedido). */
    fun canAdd(product: ProductDto): Boolean = (cart[product.id] ?: 0) < minOf(product.stock, MAX_UNITS)
}

class ShopViewModel(private val repository: ShopRepository) : ViewModel() {

    private val _state = MutableStateFlow(ShopUiState())
    val state: StateFlow<ShopUiState> = _state.asStateFlow()

    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 1)
    val messages: SharedFlow<String> = _messages.asSharedFlow()

    init {
        load()
    }

    fun load() {
        viewModelScope.launch {
            val products = repository.products().toLoadState()
            _state.update { it.copy(products = products) }
        }
        loadOrders()
    }

    fun setQuery(query: String) = _state.update { it.copy(query = query) }

    fun setCategory(category: String?) = _state.update { it.copy(category = category) }

    fun clearFilters() = _state.update { it.copy(query = "", category = null) }

    fun showDetail(product: ProductDto?) = _state.update { it.copy(detail = product) }

    fun setCartOpen(open: Boolean) = _state.update { it.copy(cartOpen = open) }

    fun add(product: ProductDto) {
        if (!_state.value.canAdd(product)) return
        setQuantity(product, (_state.value.cart[product.id] ?: 0) + 1)
    }

    fun setQuantity(product: ProductDto, quantity: Int) = _state.update { state ->
        val clamped = quantity.coerceIn(0, minOf(product.stock, MAX_UNITS))
        val cart = if (clamped == 0) state.cart - product.id else state.cart + (product.id to clamped)
        state.copy(cart = cart, cartOpen = state.cartOpen && cart.isNotEmpty())
    }

    fun buy() {
        val state = _state.value
        val lines = state.lines
        if (lines.isEmpty() || state.buying) return
        _state.update { it.copy(buying = true) }
        viewModelScope.launch {
            val result = repository.buy(lines.associate { it.product.id to it.quantity })
            result.fold(
                onSuccess = { order ->
                    _state.update { it.copy(buying = false, cart = emptyMap(), cartOpen = false) }
                    _messages.emit("¡Compra hecha! Pedido nº ${order.id}: recógelo y págalo en recepción")
                },
                onFailure = { error ->
                    _state.update { it.copy(buying = false) }
                    _messages.emit(error.message ?: "No se ha podido hacer la compra")
                },
            )
            // Tanto si ha ido bien como si no (p. ej. se ha agotado algo), se actualiza el stock
            load()
        }
    }

    private fun loadOrders() {
        viewModelScope.launch {
            repository.myOrders().onSuccess { orders -> _state.update { it.copy(orders = orders) } }
        }
    }
}
