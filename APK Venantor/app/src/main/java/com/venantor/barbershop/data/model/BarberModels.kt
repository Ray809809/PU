package com.venantor.barbershop.data.model

import com.google.gson.annotations.SerializedName

enum class BookingStatus(val apiValue: String, val label: String) {
    PENDING("pending", "Menunggu"),
    IN_PROGRESS("in_progress", "Sedang Dicukur"),
    COMPLETED("completed", "Selesai"),
    CANCELLED("cancelled", "Dibatalkan");

    companion object {
        fun fromApi(value: String?): BookingStatus {
            return entries.firstOrNull { it.apiValue == value } ?: PENDING
        }
    }
}

data class Barber(
    val id: String = "",
    val name: String,
    val specialty: String,
    val phone: String = "",
    @SerializedName("is_active") val isActive: Boolean = true,
    val rating: Double = 5.0
)

data class BarberService(
    val id: String = "",
    val name: String,
    val price: Int,
    @SerializedName("duration_minutes") val durationMinutes: Int = 30,
    val description: String = "",
    @SerializedName("is_active") val isActive: Boolean = true
)

data class Booking(
    val id: String = "",
    @SerializedName("customer_name") val customerName: String,
    @SerializedName("customer_phone") val customerPhone: String = "",
    @SerializedName("barber_id") val barberId: String? = null,
    @SerializedName("service_id") val serviceId: String? = null,
    @SerializedName("barber_name") val barberName: String,
    @SerializedName("service_name") val serviceName: String,
    @SerializedName("booking_date") val bookingDate: String,
    @SerializedName("booking_time") val bookingTime: String,
    val status: String = BookingStatus.PENDING.apiValue,
    @SerializedName("total_price") val totalPrice: Int,
    val notes: String = ""
) {
    val statusEnum: BookingStatus
        get() = BookingStatus.fromApi(status)
}

data class CreateBarberRequest(
    val name: String,
    val specialty: String,
    val phone: String,
    @SerializedName("is_active") val isActive: Boolean = true
)

data class UpdateBarberActiveRequest(
    @SerializedName("is_active") val isActive: Boolean
)

data class CreateServiceRequest(
    val name: String,
    val price: Int,
    @SerializedName("duration_minutes") val durationMinutes: Int,
    val description: String,
    @SerializedName("is_active") val isActive: Boolean = true
)

data class CreateBookingRequest(
    @SerializedName("customer_name") val customerName: String,
    @SerializedName("customer_phone") val customerPhone: String,
    @SerializedName("barber_id") val barberId: String?,
    @SerializedName("service_id") val serviceId: String?,
    @SerializedName("barber_name") val barberName: String,
    @SerializedName("service_name") val serviceName: String,
    @SerializedName("booking_date") val bookingDate: String,
    @SerializedName("booking_time") val bookingTime: String,
    val status: String = BookingStatus.PENDING.apiValue,
    @SerializedName("total_price") val totalPrice: Int,
    val notes: String = ""
)

data class UpdateBookingStatusRequest(
    val status: String
)

