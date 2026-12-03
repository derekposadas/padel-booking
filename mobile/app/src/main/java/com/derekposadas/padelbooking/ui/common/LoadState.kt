package com.derekposadas.padelbooking.ui.common

/** Estado de una carga de datos que se pinta en pantalla. */
sealed interface LoadState<out T> {
    data object Loading : LoadState<Nothing>
    data class Success<T>(val data: T) : LoadState<T>
    data class Error(val message: String) : LoadState<Nothing>
}

fun <T> Result<T>.toLoadState(): LoadState<T> = fold(
    onSuccess = { LoadState.Success(it) },
    onFailure = { LoadState.Error(it.message ?: "Ha ocurrido un error inesperado.") },
)
