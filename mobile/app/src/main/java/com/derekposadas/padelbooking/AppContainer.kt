package com.derekposadas.padelbooking

import android.content.Context
import com.derekposadas.padelbooking.data.remote.PadelApi
import com.derekposadas.padelbooking.data.remote.apiJson
import com.derekposadas.padelbooking.data.repository.AuthRepository
import com.derekposadas.padelbooking.data.repository.BookingRepository
import com.derekposadas.padelbooking.data.repository.DefaultAuthRepository
import com.derekposadas.padelbooking.data.repository.DefaultBookingRepository
import com.derekposadas.padelbooking.data.repository.DefaultShopRepository
import com.derekposadas.padelbooking.data.repository.ShopRepository
import com.derekposadas.padelbooking.data.session.SessionStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.SupervisorJob
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.concurrent.TimeUnit

/**
 * Inyección de dependencias manual: la app es pequeña y así se ve claro qué depende de qué.
 */
class AppContainer(context: Context) {

    private val appScope = CoroutineScope(SupervisorJob())

    val sessionStore = SessionStore(context.applicationContext, appScope)

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .addInterceptor { chain ->
            val token = sessionStore.token
            val request = if (token != null) {
                chain.request().newBuilder().header("Authorization", "Bearer $token").build()
            } else {
                chain.request()
            }
            val response = chain.proceed(request)
            if (response.code == 401 && token != null) sessionStore.expire()
            response
        }
        .apply {
            if (BuildConfig.DEBUG) {
                addInterceptor(HttpLoggingInterceptor().setLevel(HttpLoggingInterceptor.Level.BASIC))
            }
        }
        .build()

    private val api: PadelApi = Retrofit.Builder()
        .baseUrl(BuildConfig.API_BASE_URL)
        .client(httpClient)
        .addConverterFactory(apiJson.asConverterFactory("application/json".toMediaType()))
        .build()
        .create(PadelApi::class.java)

    val authRepository: AuthRepository = DefaultAuthRepository(api, sessionStore)
    val bookingRepository: BookingRepository = DefaultBookingRepository(api)
    val shopRepository: ShopRepository = DefaultShopRepository(api)
}
