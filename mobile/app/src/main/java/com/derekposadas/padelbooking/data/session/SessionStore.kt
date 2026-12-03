package com.derekposadas.padelbooking.data.session

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.derekposadas.padelbooking.data.remote.UserDto
import com.derekposadas.padelbooking.data.remote.apiJson
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

data class Session(val token: String, val user: UserDto)

/** Estado de la sesión: todavía leyendo del disco, sin sesión o con sesión. */
sealed interface SessionState {
    data object Loading : SessionState
    data object LoggedOut : SessionState
    data class LoggedIn(val session: Session) : SessionState
}

private val Context.dataStore by preferencesDataStore(name = "session")
private val TOKEN = stringPreferencesKey("token")
private val USER = stringPreferencesKey("user")

/**
 * Guarda el token JWT y el usuario con DataStore. Mantiene una copia en memoria para que el
 * interceptor HTTP pueda leer el token sin bloquear.
 */
class SessionStore(private val context: Context, private val scope: CoroutineScope) {

    private val _state = MutableStateFlow<SessionState>(SessionState.Loading)
    val state: StateFlow<SessionState> = _state.asStateFlow()

    val token: String?
        get() = (_state.value as? SessionState.LoggedIn)?.session?.token

    init {
        scope.launch {
            val prefs = context.dataStore.data.first()
            val token = prefs[TOKEN]
            val user = prefs[USER]?.let { runCatching { apiJson.decodeFromString(UserDto.serializer(), it) }.getOrNull() }
            _state.value = if (token != null && user != null) {
                SessionState.LoggedIn(Session(token, user))
            } else {
                SessionState.LoggedOut
            }
        }
    }

    suspend fun save(session: Session) {
        _state.value = SessionState.LoggedIn(session)
        context.dataStore.edit {
            it[TOKEN] = session.token
            it[USER] = apiJson.encodeToString(UserDto.serializer(), session.user)
        }
    }

    suspend fun clear() {
        _state.value = SessionState.LoggedOut
        context.dataStore.edit { it.clear() }
    }

    /** Para el interceptor: la API ha rechazado el token (caducado o revocado). */
    fun expire() {
        if (_state.value is SessionState.LoggedIn) {
            scope.launch { clear() }
        }
    }
}
