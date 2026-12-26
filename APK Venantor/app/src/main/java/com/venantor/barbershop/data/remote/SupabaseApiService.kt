package com.venantor.barbershop.data.remote

import com.venantor.barbershop.data.model.Barber
import com.venantor.barbershop.data.model.BarberService
import com.venantor.barbershop.data.model.Booking
import com.venantor.barbershop.data.model.CreateBarberRequest
import com.venantor.barbershop.data.model.CreateBookingRequest
import com.venantor.barbershop.data.model.CreateServiceRequest
import com.venantor.barbershop.data.model.UpdateBarberActiveRequest
import com.venantor.barbershop.data.model.UpdateBookingStatusRequest
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Headers
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Query

interface SupabaseApiService {

    @GET("rest/v1/barbers?select=*&order=created_at.asc")
    suspend fun getBarbers(): List<Barber>

    @Headers("Prefer: return=representation")
    @POST("rest/v1/barbers")
    suspend fun createBarber(@Body request: CreateBarberRequest): List<Barber>

    @Headers("Prefer: return=representation")
    @PATCH("rest/v1/barbers")
    suspend fun updateBarberActive(
        @Query("id") idFilter: String,
        @Body request: UpdateBarberActiveRequest
    ): List<Barber>

    @DELETE("rest/v1/barbers")
    suspend fun deleteBarber(@Query("id") idFilter: String)

    @GET("rest/v1/services?select=*&order=created_at.asc")
    suspend fun getServices(): List<BarberService>

    @Headers("Prefer: return=representation")
    @POST("rest/v1/services")
    suspend fun createService(@Body request: CreateServiceRequest): List<BarberService>

    @DELETE("rest/v1/services")
    suspend fun deleteService(@Query("id") idFilter: String)

    @GET("rest/v1/bookings?select=*&order=booking_date.desc,booking_time.asc")
    suspend fun getBookings(): List<Booking>

    @Headers("Prefer: return=representation")
    @POST("rest/v1/bookings")
    suspend fun createBooking(@Body request: CreateBookingRequest): List<Booking>

    @Headers("Prefer: return=representation")
    @PATCH("rest/v1/bookings")
    suspend fun updateBookingStatus(
        @Query("id") idFilter: String,
        @Body request: UpdateBookingStatusRequest
    ): List<Booking>
}

