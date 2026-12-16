package com.derekposadas.padelbooking.ui.shop

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.derekposadas.padelbooking.data.remote.OrderDto
import com.derekposadas.padelbooking.data.remote.ProductDto
import com.derekposadas.padelbooking.ui.PadelViewModelFactory
import com.derekposadas.padelbooking.ui.common.LoadState
import com.derekposadas.padelbooking.ui.common.LoadingBox
import com.derekposadas.padelbooking.ui.common.MessageBox
import com.derekposadas.padelbooking.ui.common.Pill
import com.derekposadas.padelbooking.ui.common.ScreenHeader
import com.derekposadas.padelbooking.ui.theme.LocalPadelColors
import com.derekposadas.padelbooking.ui.theme.padelCardColors
import com.derekposadas.padelbooking.util.Format

private val CATEGORY_LABELS = mapOf("PALA" to "Pala", "PELOTAS" to "Pelotas", "PALETERO" to "Paletero", "ACCESORIO" to "Accesorio")
private val CATEGORY_FILTERS = mapOf("PALA" to "Palas", "PELOTAS" to "Pelotas", "PALETERO" to "Paleteros", "ACCESORIO" to "Accesorios")

/**
 * Tienda del club. Solo se llega con la sesión iniciada (la pestaña no aparece si no), así que
 * siempre se puede comprar. El pedido se paga y se recoge en recepción.
 */
@Composable
fun ShopScreen(
    userId: Long,
    snackbar: SnackbarHostState,
    factory: ViewModelProvider.Factory = PadelViewModelFactory,
    viewModel: ShopViewModel = viewModel(key = "shop-$userId", factory = factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    LaunchedEffect(viewModel) { viewModel.messages.collect { snackbar.showSnackbar(it) } }

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(
            eyebrow = "Tienda del club",
            title = "Palas y accesorios",
            subtitle = "Compra desde la app y recógelo en recepción.",
            modifier = Modifier.padding(start = 20.dp, end = 20.dp, top = 20.dp, bottom = 8.dp),
        )
        when (val products = state.products) {
            LoadState.Loading -> LoadingBox()
            is LoadState.Error -> Box(Modifier.padding(20.dp)) {
                MessageBox(
                    "La tienda no se ha podido cargar",
                    body = "Puede que el servidor se esté despertando. Vuelve a intentarlo en unos segundos.",
                    actionLabel = "Reintentar",
                    onAction = viewModel::load,
                )
            }
            is LoadState.Success -> Box(Modifier.weight(1f)) {
                LazyVerticalGrid(
                    columns = GridCells.Adaptive(160.dp),
                    contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 8.dp, bottom = 96.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    item(span = { GridItemSpan(maxLineSpan) }) {
                        Filters(
                            query = state.query,
                            category = state.category,
                            categories = state.categories,
                            onQuery = viewModel::setQuery,
                            onCategory = viewModel::setCategory,
                        )
                    }
                    if (state.visible.isEmpty() && products.data.isNotEmpty()) {
                        item(span = { GridItemSpan(maxLineSpan) }) {
                            MessageBox(
                                "No hay productos que coincidan",
                                body = "Prueba con otra búsqueda o con otra categoría.",
                                actionLabel = "Quitar filtros",
                                onAction = viewModel::clearFilters,
                            )
                        }
                    }
                    items(state.visible, key = { it.id }) { product ->
                        ProductCard(
                            product = product,
                            inCart = state.cart[product.id] ?: 0,
                            canAdd = state.canAdd(product),
                            onOpen = { viewModel.showDetail(product) },
                            onAdd = { viewModel.add(product) },
                        )
                    }
                    if (state.orders.isNotEmpty()) {
                        item(span = { GridItemSpan(maxLineSpan) }) { OrdersSection(state.orders) }
                    }
                }
                if (state.units > 0) {
                    CartBar(
                        units = state.units,
                        total = state.total,
                        onOpen = { viewModel.setCartOpen(true) },
                        modifier = Modifier.align(Alignment.BottomCenter).padding(16.dp),
                    )
                }
            }
        }
    }

    state.detail?.let { product ->
        ProductSheet(
            product = product,
            inCart = state.cart[product.id] ?: 0,
            canAdd = state.canAdd(product),
            onAdd = { viewModel.add(product) },
            onDismiss = { viewModel.showDetail(null) },
        )
    }
    if (state.cartOpen) {
        CartSheet(
            lines = state.lines,
            total = state.total,
            buying = state.buying,
            onQuantity = viewModel::setQuantity,
            onBuy = viewModel::buy,
            onDismiss = { viewModel.setCartOpen(false) },
        )
    }
}

@Composable
private fun ProductCard(product: ProductDto, inCart: Int, canAdd: Boolean, onOpen: () -> Unit, onAdd: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Card(
        colors = padelCardColors(),
        border = BorderStroke(1.dp, if (inCart > 0) LocalPadelColors.current.accent else colors.outlineVariant),
        modifier = Modifier.clickable(onClick = onOpen),
    ) {
        Column(Modifier.padding(12.dp)) {
            ProductArt(
                product,
                Modifier
                    .fillMaxWidth()
                    .height(130.dp)
                    .background(colors.surfaceContainerHigh, RoundedCornerShape(12.dp))
                    .padding(8.dp)
                    .semantics { contentDescription = "Dibujo de ${product.name}" },
            )
            Spacer(Modifier.height(8.dp))
            Text(
                listOfNotNull(CATEGORY_LABELS[product.category], product.brand?.takeIf { product.category == "PALA" }).joinToString(" · "),
                style = MaterialTheme.typography.labelMedium,
                color = colors.onSurfaceVariant,
            )
            Text(
                product.name,
                style = MaterialTheme.typography.titleSmall,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.height(40.dp),
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    if (product.stock == 0) "Agotado" else Format.money(product.price),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = if (product.stock == 0) colors.error else LocalPadelColors.current.accentText,
                    modifier = Modifier.weight(1f),
                )
                FilledIconButton(
                    onClick = onAdd,
                    enabled = canAdd,
                    colors = IconButtonDefaults.filledIconButtonColors(
                        containerColor = LocalPadelColors.current.accent,
                        contentColor = LocalPadelColors.current.onAccent,
                    ),
                    modifier = Modifier.size(36.dp),
                ) { Icon(Icons.Filled.Add, contentDescription = "Añadir ${product.name} al carrito") }
            }
            if (inCart > 0) {
                Text("En el carrito: $inCart", style = MaterialTheme.typography.labelSmall, color = colors.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun Filters(
    query: String,
    category: String?,
    categories: List<String>,
    onQuery: (String) -> Unit,
    onCategory: (String?) -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
            value = query,
            onValueChange = onQuery,
            placeholder = { Text("Buscar por nombre o marca") },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            trailingIcon = {
                if (query.isNotEmpty()) {
                    IconButton(onClick = { onQuery("") }) { Icon(Icons.Filled.Clear, contentDescription = "Borrar búsqueda") }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(24.dp),
            modifier = Modifier.fillMaxWidth(),
        )
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            item {
                FilterChip(
                    selected = category == null,
                    onClick = { onCategory(null) },
                    label = { Text("Todas") },
                    colors = chipColors(),
                )
            }
            items(categories) { c ->
                FilterChip(
                    selected = category == c,
                    onClick = { onCategory(c) },
                    label = { Text(CATEGORY_FILTERS[c] ?: c) },
                    colors = chipColors(),
                )
            }
        }
    }
}

@Composable
private fun chipColors() = FilterChipDefaults.filterChipColors(
    selectedContainerColor = MaterialTheme.colorScheme.secondaryContainer,
    selectedLabelColor = MaterialTheme.colorScheme.onSecondaryContainer,
)

@Composable
private fun CartBar(units: Int, total: Double, onOpen: () -> Unit, modifier: Modifier = Modifier) {
    Surface(
        color = MaterialTheme.colorScheme.inverseSurface,
        contentColor = MaterialTheme.colorScheme.inverseOnSurface,
        shape = RoundedCornerShape(20.dp),
        shadowElevation = 6.dp,
        modifier = modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(start = 18.dp, end = 8.dp, top = 8.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.ShoppingCart, contentDescription = null)
            Spacer(Modifier.width(10.dp))
            Text(
                "${if (units == 1) "1 producto" else "$units productos"} · ${Format.money(total)}",
                style = MaterialTheme.typography.titleSmall,
                modifier = Modifier.weight(1f),
            )
            Button(
                onClick = onOpen,
                colors = ButtonDefaults.buttonColors(
                    containerColor = LocalPadelColors.current.accent,
                    contentColor = LocalPadelColors.current.onAccent,
                ),
            ) { Text("Ver carrito") }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ProductSheet(product: ProductDto, inCart: Int, canAdd: Boolean, onAdd: () -> Unit, onDismiss: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(Modifier.padding(horizontal = 24.dp).padding(bottom = 32.dp)) {
            ProductArt(
                product,
                Modifier
                    .fillMaxWidth()
                    .height(240.dp)
                    .background(colors.surfaceContainerHigh, RoundedCornerShape(16.dp))
                    .padding(16.dp),
            )
            Spacer(Modifier.height(16.dp))
            Pill(
                listOfNotNull(CATEGORY_LABELS[product.category], product.brand?.takeIf { product.category == "PALA" }).joinToString(" · "),
                colors.onSurfaceVariant,
                colors.surfaceContainerHigh,
            )
            Spacer(Modifier.height(8.dp))
            Text(product.name, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            product.description?.let {
                Spacer(Modifier.height(6.dp))
                Text(it, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant)
            }
            Spacer(Modifier.height(16.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    Format.money(product.price),
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = LocalPadelColors.current.accentText,
                )
                Spacer(Modifier.width(12.dp))
                Text(
                    when {
                        product.stock == 0 -> "Agotado"
                        product.stock <= 5 -> "¡Quedan ${product.stock}!"
                        else -> "En stock"
                    },
                    color = if (product.stock == 0) colors.error else colors.onSurfaceVariant,
                )
            }
            Spacer(Modifier.height(16.dp))
            Button(
                onClick = onAdd,
                enabled = canAdd,
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(
                    containerColor = LocalPadelColors.current.accent,
                    contentColor = LocalPadelColors.current.onAccent,
                ),
            ) { Text(if (inCart > 0) "Añadir otra ($inCart en el carrito)" else "Añadir al carrito") }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CartSheet(
    lines: List<CartLine>,
    total: Double,
    buying: Boolean,
    onQuantity: (ProductDto, Int) -> Unit,
    onBuy: () -> Unit,
    onDismiss: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(Modifier.padding(horizontal = 24.dp).padding(bottom = 32.dp)) {
            Text("Carrito", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(12.dp))
            lines.forEach { line ->
                Row(Modifier.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(line.product.name, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                    IconButton(onClick = { onQuantity(line.product, line.quantity - 1) }) {
                        if (line.quantity == 1) {
                            Icon(Icons.Filled.Delete, contentDescription = "Quitar ${line.product.name}")
                        } else {
                            Text("−", style = MaterialTheme.typography.titleLarge)
                        }
                    }
                    Text("${line.quantity}", style = MaterialTheme.typography.titleMedium)
                    IconButton(
                        onClick = { onQuantity(line.product, line.quantity + 1) },
                        enabled = line.quantity < minOf(line.product.stock, MAX_UNITS),
                    ) { Icon(Icons.Filled.Add, contentDescription = "Añadir uno") }
                    Text(
                        Format.money(line.subtotal),
                        style = MaterialTheme.typography.bodyLarge,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.width(88.dp),
                    )
                }
            }
            HorizontalDivider(Modifier.padding(vertical = 12.dp))
            Row {
                Text("Total", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                Text(Format.money(total), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(16.dp))
            Button(
                onClick = onBuy,
                enabled = lines.isNotEmpty() && !buying,
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(
                    containerColor = LocalPadelColors.current.accent,
                    contentColor = LocalPadelColors.current.onAccent,
                ),
            ) { Text(if (buying) "Comprando…" else "Comprar por ${Format.money(total)}") }
            Spacer(Modifier.height(8.dp))
            Text("Pagas y recoges el pedido en recepción.", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
        }
    }
}

@Composable
private fun OrdersSection(orders: List<OrderDto>) {
    val colors = MaterialTheme.colorScheme
    Card(colors = padelCardColors(), border = BorderStroke(1.dp, colors.outlineVariant)) {
        Column(Modifier.padding(16.dp)) {
            Text("Tus compras", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            orders.take(5).forEach { order ->
                Row(Modifier.padding(top = 8.dp)) {
                    Text(
                        "Pedido nº ${order.id} · " + order.items.joinToString(", ") { "${it.quantity}× ${it.productName}" },
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.onSurfaceVariant,
                        modifier = Modifier.weight(1f),
                    )
                    Text(Format.money(order.total), style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}
