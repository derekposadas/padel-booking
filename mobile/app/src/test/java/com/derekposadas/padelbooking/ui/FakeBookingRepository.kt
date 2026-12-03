package com.derekposadas.padelbooking.ui

import com.derekposadas.padelbooking.data.remote.ApiError
import com.derekposadas.padelbooking.data.remote.BookingDto
import com.derekposadas.padelbooking.data.remote.ClubInfo
import com.derekposadas.padelbooking.data.remote.CourtAvailability
import com.derekposadas.padelbooking.data.remote.CourtDto
import com.derekposadas.padelbooking.data.remote.CourtSummary
import com.derekposadas.padelbooking.data.remote.DayAvailability
import com.derekposadas.padelbooking.data.remote.SlotDto
import com.derekposadas.padelbooking.data.repository.BookingRepository
import com.derekposadas.padelbooking.data.repository.BookingScope

/** Repositorio en memoria para probar los ViewModels sin red. */
class FakeBookingRepository : BookingRepository {

    val indoor = CourtDto(1, "Pista 1", indoor = true, price = 24.0, peakPrice = 32.0)
    val outdoor = CourtDto(3, "Pista 3", indoor = false, price = 18.0, peakPrice = 26.0)

    val requestedDates = mutableListOf<String>()
    var bookError: ApiError? = null
    var cancelled = mutableListOf<Long>()
    var bookings = mutableListOf(booking(10, cancellable = true))

    override suspend fun club() = Result.success(
        ClubInfo("Club", "Europe/Madrid", "2026-06-10", "08:00", "23:00", 90, "17:00", 14, 3, 2),
    )

    override suspend fun availability(date: String): Result<DayAvailability> {
        requestedDates += date
        // Un día completo: el segundo turno está ocupado y desde las 17:00 es hora punta
        fun slots(court: CourtDto) = listOf("08:00", "09:30", "11:00", "12:30", "14:00", "15:30", "17:00", "18:30", "20:00", "21:30")
            .mapIndexed { i, start ->
                val peak = i >= 6
                val booked = i == 1 || i == 7
                val end = java.time.LocalTime.parse(start).plusMinutes(90).toString()
                SlotDto(start, end, if (peak) court.peakPrice else court.price, peak, booked, available = !booked)
            }
        return Result.success(
            DayAvailability(date, true, listOf(CourtAvailability(indoor, slots(indoor)), CourtAvailability(outdoor, slots(outdoor)))),
        )
    }

    override suspend fun book(courtId: Long, date: String, startTime: String): Result<BookingDto> =
        bookError?.let { Result.failure(it) } ?: Result.success(booking(99, cancellable = true))

    override suspend fun myBookings(scope: BookingScope) = Result.success(bookings.toList())

    override suspend fun cancel(bookingId: Long): Result<BookingDto> {
        cancelled += bookingId
        bookings.removeAll { it.id == bookingId }
        return Result.success(booking(bookingId, cancellable = false).copy(status = "CANCELLED"))
    }

    fun booking(id: Long, cancellable: Boolean) = BookingDto(
        id = id,
        court = CourtSummary(1, "Pista 1", true),
        date = "2026-06-12",
        startTime = "08:00",
        endTime = "09:30",
        price = 24.0,
        status = "CONFIRMED",
        cancellable = cancellable,
        past = false,
    )
}
