package com.derekposadas.padelbooking.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.derekposadas.padelbooking.data.remote.ApiError
import com.derekposadas.padelbooking.data.repository.AuthRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AuthUiState(
    val loading: Boolean = false,
    val error: String? = null,
    val fieldErrors: Map<String, String> = emptyMap(),
    val done: Boolean = false,
)

class AuthViewModel(private val repository: AuthRepository) : ViewModel() {

    private val _state = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = _state.asStateFlow()

    fun login(email: String, password: String) {
        val errors = buildMap {
            if (email.isBlank()) put("email", "El email es obligatorio")
            if (password.isBlank()) put("password", "La contraseña es obligatoria")
        }
        submit(errors) { repository.login(email, password) }
    }

    fun register(fullName: String, email: String, phone: String, password: String) {
        val errors = buildMap {
            if (fullName.isBlank()) put("fullName", "El nombre es obligatorio")
            if (!EMAIL.matches(email.trim())) put("email", "El email no es válido")
            if (phone.isNotBlank() && !PHONE.matches(phone.trim())) put("phone", "El teléfono no es válido")
            if (password.length < 8) put("password", "La contraseña debe tener al menos 8 caracteres")
        }
        submit(errors) { repository.register(fullName, email, phone, password) }
    }

    fun clearError() = _state.update { it.copy(error = null) }

    private fun submit(localErrors: Map<String, String>, call: suspend () -> Result<*>) {
        if (_state.value.loading) return
        if (localErrors.isNotEmpty()) {
            _state.update { it.copy(fieldErrors = localErrors, error = null) }
            return
        }
        _state.update { it.copy(loading = true, error = null, fieldErrors = emptyMap()) }
        viewModelScope.launch {
            call().fold(
                onSuccess = { _state.update { it.copy(loading = false, done = true) } },
                onFailure = { e ->
                    val apiError = e as? ApiError
                    _state.update {
                        it.copy(
                            loading = false,
                            error = if (apiError?.fieldErrors.isNullOrEmpty()) e.message else null,
                            fieldErrors = apiError?.fieldErrors.orEmpty(),
                        )
                    }
                },
            )
        }
    }

    private companion object {
        val EMAIL = Regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")
        val PHONE = Regex("^\\+?[0-9 ]{9,20}$")
    }
}
