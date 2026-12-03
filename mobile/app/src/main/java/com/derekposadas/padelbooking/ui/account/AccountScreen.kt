package com.derekposadas.padelbooking.ui.account

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.derekposadas.padelbooking.BuildConfig
import com.derekposadas.padelbooking.data.remote.UserDto
import com.derekposadas.padelbooking.data.repository.AuthRepository
import com.derekposadas.padelbooking.ui.common.Avatar
import com.derekposadas.padelbooking.ui.common.Logo
import com.derekposadas.padelbooking.ui.common.MessageBox
import com.derekposadas.padelbooking.ui.common.ScreenHeader
import com.derekposadas.padelbooking.util.Format
import kotlinx.coroutines.launch

@Composable
fun AccountScreen(
    user: UserDto?,
    authRepository: AuthRepository,
    onLogin: () -> Unit,
    onRegister: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
    ) {
        ScreenHeader(eyebrow = "Cuenta", title = if (user != null) "Tu perfil" else "Hola")
        Spacer(Modifier.height(20.dp))

        if (user == null) {
            MessageBox(
                "Todavía no has iniciado sesión",
                body = "Puedes ver los turnos libres sin cuenta, pero necesitas una para reservar.",
            )
            Spacer(Modifier.height(16.dp))
            Button(onClick = onLogin, modifier = Modifier.fillMaxWidth().height(52.dp)) { Text("Iniciar sesión") }
            Spacer(Modifier.height(8.dp))
            OutlinedButton(onClick = onRegister, modifier = Modifier.fillMaxWidth().height(52.dp)) { Text("Crear cuenta") }
        } else {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            ) {
                Row(Modifier.padding(16.dp).fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Avatar(Format.initials(user.fullName))
                    Spacer(Modifier.width(16.dp))
                    Column {
                        Text(user.fullName, style = MaterialTheme.typography.titleLarge)
                        Text(user.email, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    InfoRow("Teléfono", user.phone?.ifBlank { null } ?: "Sin teléfono")
                    InfoRow("Tipo de cuenta", if (user.role == "ADMIN") "Club (administrador)" else "Jugador")
                }
            }
            Spacer(Modifier.height(16.dp))
            OutlinedButton(
                onClick = { scope.launch { authRepository.logout() } },
                modifier = Modifier.fillMaxWidth().height(52.dp),
            ) {
                Icon(Icons.AutoMirrored.Filled.ExitToApp, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Cerrar sesión")
            }
        }

        Spacer(Modifier.height(40.dp))
        Logo(Modifier.align(Alignment.CenterHorizontally))
        Text(
            "Versión ${BuildConfig.VERSION_NAME}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 6.dp),
        )
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(Modifier.fillMaxWidth()) {
        Text(label, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
        Text(value)
    }
}
