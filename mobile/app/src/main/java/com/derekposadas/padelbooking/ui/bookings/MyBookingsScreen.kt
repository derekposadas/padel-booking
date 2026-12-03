package com.derekposadas.padelbooking.ui.bookings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.derekposadas.padelbooking.data.remote.BookingDto
import com.derekposadas.padelbooking.data.repository.BookingScope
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

@Composable
fun MyBookingsScreen(
    userId: Long?,
    snackbar: SnackbarHostState,
    onLogin: () -> Unit,
    onBook: () -> Unit,
    factory: ViewModelProvider.Factory = PadelViewModelFactory,
) {
    Column(Modifier.fillMaxSize()) {
        ScreenHeader(
            eyebrow = "Tus partidos",
            title = "Mis reservas",
            modifier = Modifier.padding(start = 20.dp, end = 20.dp, top = 20.dp, bottom = 8.dp),
        )
        if (userId == null) {
            Box(Modifier.padding(20.dp)) {
                MessageBox(
                    "Inicia sesión para ver tus reservas",
                    body = "Aquí verás tus próximos partidos y podrás cancelarlos.",
                    actionLabel = "Iniciar sesión",
                    onAction = onLogin,
                )
            }
        } else {
            // Un ViewModel por usuario, para no enseñar las reservas de la sesión anterior
            BookingsContent(
                snackbar = snackbar,
                onBook = onBook,
                viewModel = viewModel(key = "bookings-$userId", factory = factory),
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BookingsContent(snackbar: SnackbarHostState, onBook: () -> Unit, viewModel: MyBookingsViewModel) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    LaunchedEffect(viewModel) {
        viewModel.refresh()
        viewModel.messages.collect { snackbar.showSnackbar(it) }
    }

    Row(Modifier.padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf(BookingScope.UPCOMING to "Próximas", BookingScope.PAST to "Historial").forEach { (scope, label) ->
            FilterChip(
                selected = state.scope == scope,
                onClick = { viewModel.setScope(scope) },
                label = { Text(label) },
                colors = FilterChipDefaults.filterChipColors(
                    selectedContainerColor = MaterialTheme.colorScheme.secondaryContainer,
                    selectedLabelColor = MaterialTheme.colorScheme.onSecondaryContainer,
                ),
            )
        }
    }

    PullToRefreshBox(isRefreshing = false, onRefresh = viewModel::refresh, modifier = Modifier.fillMaxSize()) {
        when (val bookings = state.bookings) {
            LoadState.Loading -> LoadingBox()
            is LoadState.Error -> Box(Modifier.padding(20.dp)) {
                MessageBox("No se han podido cargar", body = bookings.message, actionLabel = "Reintentar", onAction = viewModel::refresh)
            }
            is LoadState.Success -> LazyColumn(
                contentPadding = PaddingValues(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                if (bookings.data.isEmpty()) {
                    item {
                        if (state.scope == BookingScope.UPCOMING) {
                            MessageBox(
                                "No tienes partidos pendientes",
                                body = "Busca un hueco libre y reserva tu próxima pista.",
                                actionLabel = "Reservar pista",
                                onAction = onBook,
                            )
                        } else {
                            MessageBox("Todavía no hay partidos en tu historial")
                        }
                    }
                }
                items(bookings.data, key = { it.id }) { booking ->
                    BookingCard(booking, onCancel = { viewModel.askCancel(booking) })
                }
            }
        }
    }

    state.toCancel?.let { booking ->
        AlertDialog(
            onDismissRequest = { if (!state.cancelling) viewModel.dismissCancel() },
            title = { Text("¿Cancelar la reserva?") },
            text = {
                Text("${booking.court.name}, ${Format.longDate(booking.date, LocalDate.now())} a las ${booking.startTime}. El turno quedará libre para otros jugadores.")
            },
            confirmButton = {
                Button(
                    onClick = viewModel::confirmCancel,
                    enabled = !state.cancelling,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.error,
                        contentColor = MaterialTheme.colorScheme.onError,
                    ),
                ) { Text("Sí, cancelar") }
            },
            dismissButton = {
                TextButton(onClick = viewModel::dismissCancel, enabled = !state.cancelling) { Text("Mantener") }
            },
        )
    }
}

@Composable
private fun BookingCard(booking: BookingDto, onCancel: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Card(
        colors = padelCardColors(),
        border = BorderStroke(1.dp, colors.outlineVariant),
    ) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            // Hora grande a la izquierda, como un marcador
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(booking.startTime, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.ExtraBold)
                Text(booking.endTime, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
            }
            Spacer(Modifier.width(16.dp))
            Column(Modifier.weight(1f)) {
                Text(booking.court.name, style = MaterialTheme.typography.titleMedium)
                Text(
                    Format.longDate(booking.date, LocalDate.now()),
                    style = MaterialTheme.typography.bodyMedium,
                    color = colors.onSurfaceVariant,
                )
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        Format.money(booking.price),
                        style = MaterialTheme.typography.labelLarge,
                        color = LocalPadelColors.current.accentText,
                    )
                    when {
                        booking.isCancelled -> Pill("Cancelada", colors.onErrorContainer, colors.errorContainer)
                        booking.past -> Pill("Jugada", colors.onSurfaceVariant, colors.surfaceContainerHigh)
                        else -> Pill("Confirmada", colors.onSecondaryContainer, colors.secondaryContainer)
                    }
                }
            }
            if (booking.cancellable) {
                OutlinedButton(onClick = onCancel) { Text("Cancelar") }
            }
        }
    }
}
