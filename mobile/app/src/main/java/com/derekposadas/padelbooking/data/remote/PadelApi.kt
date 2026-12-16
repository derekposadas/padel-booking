package com.derekposadas.padelbooking.data.remote

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

interface PadelApi {

    @POST("api/auth/login")
    suspend fun login(@Body request: LoginRequest): AuthResponse

    @POST("api/auth/register")
    suspend fun register(@Body request: RegisterRequest): AuthResponse

    @GET("api/club")
    suspend fun club(): ClubInfo

    @GET("api/availability")
    suspend fun availability(@Query("date") date: String): DayAvailability

    @POST("api/bookings")
    suspend fun createBooking(@Body request: CreateBookingRequest): BookingDto

    @GET("api/bookings/me")
    suspend fun myBookings(@Query("scope") scope: String): List<BookingDto>

    @POST("api/bookings/{id}/cancel")
    suspend fun cancelBooking(@Path("id") id: Long): BookingDto

    @GET("api/shop/products")
    suspend fun products(): List<ProductDto>

    @POST("api/shop/orders")
    suspend fun buy(@Body request: CreateOrderRequest): OrderDto

    @GET("api/shop/orders/me")
    suspend fun myOrders(): List<OrderDto>
}
