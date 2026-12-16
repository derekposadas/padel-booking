package com.derekposadas.padelbooking.ui

import android.app.Application
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.derekposadas.padelbooking.data.remote.UserDto
import com.derekposadas.padelbooking.data.repository.AuthRepository
import com.derekposadas.padelbooking.ui.account.AccountScreen
import com.derekposadas.padelbooking.ui.auth.AuthViewModel
import com.derekposadas.padelbooking.ui.auth.LoginScreen
import com.derekposadas.padelbooking.ui.book.BookScreen
import com.derekposadas.padelbooking.ui.book.BookViewModel
import com.derekposadas.padelbooking.ui.bookings.MyBookingsScreen
import com.derekposadas.padelbooking.ui.bookings.MyBookingsViewModel
import com.derekposadas.padelbooking.ui.shop.ShopScreen
import com.derekposadas.padelbooking.ui.shop.ShopViewModel
import com.derekposadas.padelbooking.ui.theme.PadelTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Pinta las pantallas principales con datos falsos y guarda una imagen de cada una
 * (./gradlew recordRoborazziDebug → app/screenshots). Sirve para revisar el diseño sin emulador.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w412dp-h915dp-xxhdpi", application = Application::class)
class ScreenshotTest {

    @get:Rule
    val compose = createComposeRule()

    private val bookings = FakeBookingRepository().apply {
        bookings = mutableListOf(
            booking(10, cancellable = true),
            booking(11, cancellable = false).copy(court = court(3, "Pista 3", false), startTime = "18:30", endTime = "20:00", price = 26.0, date = "2026-06-14"),
        )
    }

    private val user = UserDto(1, "Lucía Martín", "jugador@padelbooking.local", "600 123 456", "PLAYER")

    @Test
    fun reservarOscuro() = capture("reservar_oscuro", dark = true) {
        BookScreen(loggedIn = true, snackbar = SnackbarHostState(), onLoginRequired = {}, viewModel = BookViewModel(bookings))
    }

    @Test
    fun reservarClaro() = capture("reservar_claro", dark = false) {
        BookScreen(loggedIn = true, snackbar = SnackbarHostState(), onLoginRequired = {}, viewModel = BookViewModel(bookings))
    }

    @Test
    fun misReservas() = capture("mis_reservas_oscuro", dark = true) {
        MyBookingsScreen(
            userId = 1,
            snackbar = SnackbarHostState(),
            onLogin = {},
            onBook = {},
            factory = viewModelFactory { initializer { MyBookingsViewModel(bookings) } },
        )
    }

    @Test
    fun tienda() = capture("tienda_oscuro", dark = true) {
        ShopScreen(userId = 1, snackbar = SnackbarHostState(), viewModel = ShopViewModel(FakeShopRepository()))
    }

    @Test
    fun tiendaClaro() = capture("tienda_claro", dark = false) {
        val shop = ShopViewModel(FakeShopRepository())
        shop.add(FakeShopRepository().control)
        ShopScreen(userId = 1, snackbar = SnackbarHostState(), viewModel = shop)
    }

    @Test
    fun login() = capture("login_oscuro", dark = true) {
        LoginScreen(onDone = {}, onBack = {}, onRegister = {}, viewModel = AuthViewModel(NoAuth))
    }

    @Test
    fun cuenta() = capture("cuenta_claro", dark = false) {
        AccountScreen(user = user, authRepository = NoAuth, onLogin = {}, onRegister = {})
    }

    private fun capture(name: String, dark: Boolean, content: @Composable () -> Unit) {
        compose.setContent {
            PadelTheme(darkTheme = dark) {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) { content() }
            }
        }
        compose.waitForIdle()
        compose.onRoot().captureRoboImage("screenshots/$name.png")
    }

    private fun court(id: Long, name: String, indoor: Boolean) =
        com.derekposadas.padelbooking.data.remote.CourtSummary(id, name, indoor)

    private object NoAuth : AuthRepository {
        override suspend fun login(email: String, password: String) = Result.failure<UserDto>(UnsupportedOperationException())
        override suspend fun register(fullName: String, email: String, phone: String?, password: String) =
            Result.failure<UserDto>(UnsupportedOperationException())
        override suspend fun logout() = Unit
    }
}
