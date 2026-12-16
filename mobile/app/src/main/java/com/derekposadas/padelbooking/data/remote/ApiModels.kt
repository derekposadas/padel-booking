package com.derekposadas.padelbooking.data.remote

import kotlinx.serialization.Serializable

// Modelos de la API REST. Fechas como "AAAA-MM-DD", horas como "HH:mm" e instantes en ISO-8601.

@Serializable
data class LoginRequest(val email: String, val password: String)

@Serializable
data class RegisterRequest(
    val fullName: String,
    val email: String,
    val phone: String?,
    val password: String,
)

@Serializable
data class UserDto(
    val id: Long,
    val fullName: String,
    val email: String,
    val phone: String? = null,
    val role: String,
)

@Serializable
data class AuthResponse(val token: String, val expiresAt: String, val user: UserDto)

@Serializable
data class ClubInfo(
    val name: String,
    val timeZone: String,
    val today: String,
    val openingTime: String,
    val closingTime: String,
    val slotMinutes: Int,
    val peakStart: String,
    val maxDaysAhead: Int,
    val maxActiveBookingsPerUser: Int,
    val cancelMinHours: Int,
)

@Serializable
data class CourtDto(
    val id: Long,
    val name: String,
    val description: String? = null,
    val indoor: Boolean,
    val price: Double,
    val peakPrice: Double,
    val active: Boolean = true,
)

@Serializable
data class SlotDto(
    val start: String,
    val end: String,
    val price: Double,
    val peak: Boolean,
    val booked: Boolean,
    val available: Boolean,
)

@Serializable
data class CourtAvailability(val court: CourtDto, val slots: List<SlotDto>)

@Serializable
data class DayAvailability(val date: String, val bookable: Boolean, val courts: List<CourtAvailability>)

@Serializable
data class CreateBookingRequest(val courtId: Long, val date: String, val startTime: String)

@Serializable
data class CourtSummary(val id: Long, val name: String, val indoor: Boolean)

@Serializable
data class BookingDto(
    val id: Long,
    val court: CourtSummary,
    val date: String,
    val startTime: String,
    val endTime: String,
    val price: Double,
    val status: String,
    val cancellable: Boolean,
    val past: Boolean,
) {
    val isCancelled: Boolean get() = status == "CANCELLED"
}

/** Cuerpo de error de la API (Problem Details, RFC 9457). */
@Serializable
data class ProblemDetail(
    val title: String? = null,
    val status: Int? = null,
    val detail: String? = null,
    val errors: Map<String, String> = emptyMap(),
)

// --- Tienda ---

@Serializable
data class ProductDto(
    val id: Long,
    val name: String,
    val brand: String? = null,
    val category: String,
    val description: String? = null,
    val price: Double,
    val stock: Int,
    /** Modelo con el que se dibuja: PADDLE, BALLS, BAG, GRIP o WRISTBAND. */
    val model: String,
    val color: String,
    val accent: String? = null,
    /** Forma de la pala: ROUND, TEARDROP o DIAMOND. */
    val variant: String? = null,
)

@Serializable
data class OrderLineRequest(val productId: Long, val quantity: Int)

@Serializable
data class CreateOrderRequest(val items: List<OrderLineRequest>)

@Serializable
data class OrderLineDto(
    val productId: Long,
    val productName: String,
    val quantity: Int,
    val unitPrice: Double,
    val subtotal: Double,
)

@Serializable
data class OrderDto(val id: Long, val total: Double, val createdAt: String, val items: List<OrderLineDto>)
