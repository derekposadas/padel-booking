package com.derekposadas.padelbooking.data.remote

import kotlinx.serialization.json.Json
import retrofit2.HttpException
import java.io.IOException
import kotlin.coroutines.cancellation.CancellationException

/** Error ya traducido a un mensaje que se puede enseñar al jugador. */
class ApiError(
    override val message: String,
    val status: Int? = null,
    val fieldErrors: Map<String, String> = emptyMap(),
    cause: Throwable? = null,
) : Exception(message, cause) {
    val isUnauthorized: Boolean get() = status == 401
}

internal val apiJson = Json {
    ignoreUnknownKeys = true
    explicitNulls = false
}

/** Convierte cualquier fallo de red o de la API en un [ApiError] con un mensaje claro. */
fun Throwable.toApiError(): ApiError = when (this) {
    is ApiError -> this
    is CancellationException -> throw this
    is HttpException -> {
        val body = response()?.errorBody()?.string()
        parseProblem(code(), body)
    }
    is IOException -> ApiError("No se puede conectar con el servidor. Revisa tu conexión.", cause = this)
    else -> ApiError("Ha ocurrido un error inesperado.", cause = this)
}

internal fun parseProblem(status: Int, body: String?): ApiError {
    val problem = body?.takeIf { it.isNotBlank() }?.let {
        runCatching { apiJson.decodeFromString(ProblemDetail.serializer(), it) }.getOrNull()
    }
    val message = problem?.errors?.values?.firstOrNull()
        ?: problem?.detail
        ?: problem?.title
        ?: defaultMessage(status)
    return ApiError(message, status, problem?.errors.orEmpty())
}

private fun defaultMessage(status: Int) = when (status) {
    401 -> "Tu sesión ha caducado. Vuelve a iniciar sesión."
    403 -> "No tienes permiso para hacer esto."
    404 -> "No se ha encontrado."
    in 500..599 -> "El servidor no está disponible ahora mismo."
    else -> "No se ha podido completar la operación."
}

/** Ejecuta una llamada a la API devolviendo un [Result] con errores ya traducidos. */
suspend fun <T> apiCall(block: suspend () -> T): Result<T> =
    try {
        Result.success(block())
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        Result.failure(e.toApiError())
    }
