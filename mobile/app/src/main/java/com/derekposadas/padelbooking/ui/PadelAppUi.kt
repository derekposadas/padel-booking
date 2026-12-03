package com.derekposadas.padelbooking.ui

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.derekposadas.padelbooking.data.repository.AuthRepository
import com.derekposadas.padelbooking.data.session.SessionState
import com.derekposadas.padelbooking.data.session.SessionStore
import com.derekposadas.padelbooking.ui.account.AccountScreen
import com.derekposadas.padelbooking.ui.auth.LoginScreen
import com.derekposadas.padelbooking.ui.auth.RegisterScreen
import com.derekposadas.padelbooking.ui.book.BookScreen
import com.derekposadas.padelbooking.ui.bookings.MyBookingsScreen
import com.derekposadas.padelbooking.ui.common.LoadingBox
import com.derekposadas.padelbooking.ui.theme.LocalPadelColors

object Routes {
    const val BOOK = "reservar"
    const val MY_BOOKINGS = "mis-reservas"
    const val ACCOUNT = "cuenta"
    const val LOGIN = "login"
    const val REGISTER = "registro"
}

private data class Tab(val route: String, val label: String, val icon: ImageVector)

private val tabs = listOf(
    Tab(Routes.BOOK, "Reservar", Icons.Filled.DateRange),
    Tab(Routes.MY_BOOKINGS, "Mis reservas", Icons.AutoMirrored.Filled.List),
    Tab(Routes.ACCOUNT, "Cuenta", Icons.Filled.Person),
)

@Composable
fun PadelAppUi(sessionStore: SessionStore, authRepository: AuthRepository) {
    val session by sessionStore.state.collectAsStateWithLifecycle()
    if (session is SessionState.Loading) {
        LoadingBox()
        return
    }
    val loggedIn = session as? SessionState.LoggedIn

    val navController = rememberNavController()
    val snackbar = remember { SnackbarHostState() }
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route
    val showBottomBar = tabs.any { it.route == currentRoute }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
                    tabs.forEach { tab ->
                        NavigationBarItem(
                            selected = currentRoute == tab.route,
                            onClick = { navController.navigateToTab(tab.route) },
                            icon = { Icon(tab.icon, contentDescription = null) },
                            label = { Text(tab.label) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = LocalPadelColors.current.onAccent,
                                selectedTextColor = MaterialTheme.colorScheme.onSurface,
                                indicatorColor = LocalPadelColors.current.accent,
                            ),
                        )
                    }
                }
            }
        },
    ) { padding ->
        NavHost(navController, startDestination = Routes.BOOK, modifier = Modifier.padding(padding)) {
            composable(Routes.BOOK) {
                BookScreen(
                    loggedIn = loggedIn != null,
                    snackbar = snackbar,
                    onLoginRequired = { navController.navigate(Routes.LOGIN) },
                )
            }
            composable(Routes.MY_BOOKINGS) {
                // Cada sesión tiene su propia lista: al cambiar de usuario se vuelve a crear la pantalla
                MyBookingsScreen(
                    userId = loggedIn?.session?.user?.id,
                    snackbar = snackbar,
                    onLogin = { navController.navigate(Routes.LOGIN) },
                    onBook = { navController.navigateToTab(Routes.BOOK) },
                )
            }
            composable(Routes.ACCOUNT) {
                AccountScreen(
                    user = loggedIn?.session?.user,
                    authRepository = authRepository,
                    onLogin = { navController.navigate(Routes.LOGIN) },
                    onRegister = { navController.navigate(Routes.REGISTER) },
                )
            }
            composable(Routes.LOGIN) {
                LoginScreen(
                    onDone = { navController.popBackStack() },
                    onBack = { navController.popBackStack() },
                    onRegister = {
                        navController.navigate(Routes.REGISTER) { popUpTo(Routes.LOGIN) { inclusive = true } }
                    },
                )
            }
            composable(Routes.REGISTER) {
                RegisterScreen(
                    onDone = { navController.popBackStack() },
                    onBack = { navController.popBackStack() },
                    onLogin = {
                        navController.navigate(Routes.LOGIN) { popUpTo(Routes.REGISTER) { inclusive = true } }
                    },
                )
            }
        }
    }
}

private fun NavHostController.navigateToTab(route: String) = navigate(route) {
    popUpTo(graph.findStartDestination().id) { saveState = true }
    launchSingleTop = true
    restoreState = true
}
