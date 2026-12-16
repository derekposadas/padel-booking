package com.derekposadas.padelbooking.ui.book

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.derekposadas.padelbooking.data.remote.CourtAvailability
import com.derekposadas.padelbooking.data.remote.CourtDto
import com.derekposadas.padelbooking.data.remote.SlotDto
import com.derekposadas.padelbooking.ui.PadelViewModelFactory
import com.derekposadas.padelbooking.ui.common.LoadState
import com.derekposadas.padelbooking.ui.common.LoadingBox
import com.derekposadas.padelbooking.ui.common.MessageBox
import com.derekposadas.padelbooking.ui.common.Pill
import com.derekposadas.padelbooking.ui.common.ScreenHeader
import com.derekposadas.padelbooking.ui.theme.LocalPadelColors
import com.derekposadas.padelbooking.ui.theme.padelCardColors
import com.derekposadas.padelbooking.util.Format
import java.time.LocalDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BookScreen(
    loggedIn: Boolean,
    snackbar: SnackbarHostState,
    onLoginRequired: () -> Unit,
    viewModel: BookViewModel = viewModel(factory = PadelViewModelFactory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                is BookEvent.Booked -> snackbar.showSnackbar(event.message)
            }
        }
    }

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(
            eyebrow = "Reservar",
            title = "Elige tu pista",
            subtitle = "Turnos de 90 minutos. Toca uno libre para reservarlo.",
            modifier = Modifier.padding(start = 20.dp, end = 20.dp, top = 20.dp),
        )
        Spacer(Modifier.height(16.dp))
        DateStrip(state.dates, state.selectedDate, viewModel::selectDate)
        // Con todas las pistas cubiertas (como ahora en el club) el filtro no aporta nada y se oculta
        val showFilter = (state.availability as? LoadState.Success)?.data?.hasIndoorAndOutdoor == true
        if (showFilter) Row(
            Modifier.padding(horizontal = 20.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            CourtFilter.entries.forEach { filter ->
                FilterChip(
                    selected = state.filter == filter,
                    onClick = { viewModel.setFilter(filter) },
                    label = { Text(filter.label) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = MaterialTheme.colorScheme.secondaryContainer,
                        selectedLabelColor = MaterialTheme.colorScheme.onSecondaryContainer,
                    ),
                )
            }
        }

        val availability = state.availability
        PullToRefreshBox(
            isRefreshing = false,
            onRefresh = viewModel::refresh,
            modifier = Modifier.fillMaxSize(),
        ) {
            when (availability) {
                LoadState.Loading -> LoadingBox()
                is LoadState.Error -> Box(Modifier.padding(20.dp)) {
                    MessageBox(
                        "No se han podido cargar los turnos",
                        body = availability.message,
                        actionLabel = "Reintentar",
                        onAction = viewModel::refresh,
                    )
                }
                is LoadState.Success -> {
                    val courts = availability.data.filtered(state.filter)
                    LazyColumn(
                        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 8.dp, bottom = 24.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp),
                        modifier = Modifier.fillMaxSize(),
                    ) {
                        if (!availability.data.bookable) {
                            item {
                                MessageBox(
                                    "Este día todavía no se puede reservar",
                                    body = "Las reservas se abren con ${state.maxDaysAhead} días de antelación.",
                                )
                            }
                        }
                        if (courts.isEmpty()) {
                            item { MessageBox("No hay pistas con este filtro") }
                        }
                        items(courts, key = { it.court.id }) { court ->
                            CourtCard(court, onSlot = { slot -> viewModel.select(court.court, slot) })
                        }
                    }
                }
            }
        }
    }

    state.selection?.let { selection ->
        ConfirmDialog(
            selection = selection,
            today = state.today,
            loggedIn = loggedIn,
            booking = state.booking,
            error = state.bookingError,
            onConfirm = viewModel::confirm,
            onLogin = {
                viewModel.dismissSelection()
                onLoginRequired()
            },
            onDismiss = viewModel::dismissSelection,
        )
    }
}

@Composable
private fun DateStrip(dates: List<LocalDate>, selected: LocalDate, onSelect: (LocalDate) -> Unit) {
    val listState = rememberLazyListState()
    val padel = LocalPadelColors.current
    LazyRow(
        state = listState,
        contentPadding = PaddingValues(horizontal = 20.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        items(dates, key = { it.toEpochDay() }) { date ->
            val isSelected = date == selected
            val colors = MaterialTheme.colorScheme
            Column(
                Modifier
                    .width(58.dp)
                    .clip(MaterialTheme.shapes.medium)
                    .background(if (isSelected) padel.accent else colors.surfaceContainer)
                    .border(
                        1.dp,
                        if (isSelected) padel.accent else colors.outlineVariant,
                        MaterialTheme.shapes.medium,
                    )
                    .clickable { onSelect(date) }
                    .padding(vertical = 10.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                val textColor = if (isSelected) padel.onAccent else colors.onSurfaceVariant
                Text(Format.shortWeekday(date), style = MaterialTheme.typography.labelMedium, color = textColor)
                Text(
                    date.dayOfMonth.toString(),
                    style = MaterialTheme.typography.titleLarge,
                    color = if (isSelected) padel.onAccent else colors.onSurface,
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CourtCard(item: CourtAvailability, onSlot: (SlotDto) -> Unit) {
    val court = item.court
    Card(
        colors = padelCardColors(),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(court.name, style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                CourtTypePill(court)
            }
            Text(
                "${Format.money(court.price)} · punta ${Format.money(court.peakPrice)}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(12.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                item.slots.forEach { slot -> SlotChip(slot, onClick = { onSlot(slot) }) }
            }
        }
    }
}

@Composable
private fun CourtTypePill(court: CourtDto) {
    val colors = MaterialTheme.colorScheme
    if (court.indoor) {
        Pill("Cubierta", colors.onSecondaryContainer, colors.secondaryContainer)
    } else {
        Pill("Exterior", LocalPadelColors.current.accentText, colors.primaryContainer)
    }
}

@Composable
private fun SlotChip(slot: SlotDto, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val shape = MaterialTheme.shapes.small
    Column(
        Modifier
            .width(86.dp)
            .clip(shape)
            .background(if (slot.available) colors.surfaceContainerHigh else colors.surfaceContainer)
            .border(1.dp, if (slot.available) colors.outline else colors.outlineVariant, shape)
            .clickable(enabled = slot.available, onClick = onClick)
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                slot.start,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = if (slot.available) colors.onSurface else colors.onSurfaceVariant.copy(alpha = 0.6f),
                textDecoration = if (slot.booked) TextDecoration.LineThrough else null,
            )
            if (slot.peak && slot.available) {
                Spacer(Modifier.width(4.dp))
                Box(Modifier.size(6.dp).background(colors.secondary, CircleShape))
            }
        }
        Text(
            when {
                slot.booked -> "Ocupada"
                !slot.available -> "No disponible"
                else -> Format.money(slot.price)
            },
            style = MaterialTheme.typography.labelSmall,
            color = if (slot.available) LocalPadelColors.current.accentText else colors.onSurfaceVariant.copy(alpha = 0.6f),
        )
    }
}

@Composable
private fun ConfirmDialog(
    selection: SlotSelection,
    today: LocalDate,
    loggedIn: Boolean,
    booking: Boolean,
    error: String?,
    onConfirm: () -> Unit,
    onLogin: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = { if (!booking) onDismiss() },
        title = { Text(if (loggedIn) "Confirmar reserva" else "Inicia sesión para reservar") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(selection.court.name + if (selection.court.indoor) " · cubierta" else " · exterior",
                    style = MaterialTheme.typography.titleMedium)
                Text("${Format.longDate(selection.date, today)} · ${selection.slot.start}–${selection.slot.end}")
                Text(
                    Format.money(selection.slot.price) + if (selection.slot.peak) " (hora punta)" else "",
                    color = LocalPadelColors.current.accentText,
                    fontWeight = FontWeight.Bold,
                )
                if (!loggedIn) {
                    Text(
                        "Necesitas una cuenta para guardar la reserva.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (error != null) {
                    Text(error, color = MaterialTheme.colorScheme.error)
                }
            }
        },
        confirmButton = {
            if (loggedIn) {
                Button(onClick = onConfirm, enabled = !booking) {
                    if (booking) {
                        CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                    } else {
                        Text("Reservar")
                    }
                }
            } else {
                Button(onClick = onLogin) { Text("Iniciar sesión") }
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !booking) { Text("Cancelar") }
        },
    )
}
