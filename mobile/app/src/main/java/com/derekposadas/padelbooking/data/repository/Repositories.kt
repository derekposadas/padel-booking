package com.derekposadas.padelbooking.data.repository

import com.derekposadas.padelbooking.data.remote.BookingDto
import com.derekposadas.padelbooking.data.remote.ClubInfo
import com.derekposadas.padelbooking.data.remote.CreateBookingRequest
import com.derekposadas.padelbooking.data.remote.DayAvailability
import com.derekposadas.padelbooking.data.remote.LoginRequest
import com.derekposadas.padelbooking.data.remote.PadelApi
import com.derekposadas.padelbooking.data.remote.RegisterRequest
import com.derekposadas.padelbooking.data.remote.UserDto
import com.derekposadas.padelbooking.data.remote.apiCall
import com.derekposadas.padelbooking.data.session.Session
import com.derekposadas.padelbooking.data.session.SessionStore

interface AuthRepository {
    suspend fun login(email: String, password: String): Result<UserDto>
    suspend fun register(fullName: String, email: String, phone: String?, password: String): Result<UserDto>
    suspend fun logout()
}

enum class BookingScope(val apiValue: String) { UPCOMING("upcoming"), PAST("past") }

interface BookingRepository {
    suspend fun club(): Result<ClubInfo>
    suspend fun availability(date: String): Result<DayAvailability>
    suspend fun book(courtId: Long, date: String, startTime: String): Result<BookingDto>
    suspend fun myBookings(scope: BookingScope): Result<List<BookingDto>>
    suspend fun cancel(bookingId: Long): Result<BookingDto>
}

class DefaultAuthRepository(
    private val api: PadelApi,
    private val sessionStore: SessionStore,
) : AuthRepository {

    override suspend fun login(email: String, password: String) = apiCall {
        val response = api.login(LoginRequest(email.trim(), password))
        sessionStore.save(Session(response.token, response.user))
        response.user
    }

    override suspend fun register(fullName: String, email: String, phone: String?, password: String) = apiCall {
        val response = api.register(
            RegisterRequest(fullName.trim(), email.trim(), phone?.trim()?.ifEmpty { null }, password),
        )
        sessionStore.save(Session(response.token, response.user))
        response.user
    }

    override suspend fun logout() = sessionStore.clear()
}

class DefaultBookingRepository(private val api: PadelApi) : BookingRepository {

    override suspend fun club() = apiCall { api.club() }

    override suspend fun availability(date: String) = apiCall { api.availability(date) }

    override suspend fun book(courtId: Long, date: String, startTime: String) =
        apiCall { api.createBooking(CreateBookingRequest(courtId, date, startTime)) }

    override suspend fun myBookings(scope: BookingScope) = apiCall { api.myBookings(scope.apiValue) }

    override suspend fun cancel(bookingId: Long) = apiCall { api.cancelBooking(bookingId) }
}
