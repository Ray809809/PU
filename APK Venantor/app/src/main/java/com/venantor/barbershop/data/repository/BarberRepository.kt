package com.venantor.barbershop.data.repository

import com.venantor.barbershop.data.model.Barber
import com.venantor.barbershop.data.model.BarberService
import com.venantor.barbershop.data.model.Booking
import com.venantor.barbershop.data.model.BookingStatus
import com.venantor.barbershop.data.model.CreateBarberRequest
import com.venantor.barbershop.data.model.CreateBookingRequest
import com.venantor.barbershop.data.model.CreateServiceRequest
import com.venantor.barbershop.data.model.UpdateBarberActiveRequest
import com.venantor.barbershop.data.model.UpdateBookingStatusRequest
import com.venantor.barbershop.data.remote.SupabaseClient
import java.util.UUID

class BarberRepository {

    val isUsingSupabase: Boolean
        get() = SupabaseClient.isConfigured

    // Data demo lokal jika Supabase URL & Key belum diisi
    private val demoBarbers = mutableListOf(
        Barber("b1", "Rizky Pratama", "Skin Fade & Beard Trim", "081234567890", true, 4.9),
        Barber("b2", "Dimas Saputra", "Classic Pompadour & Taper", "081298765432", true, 4.8),
        Barber("b3", "Bagas Wijaya", "Hair Coloring & Perm", "081355566677", false, 4.7)
    )

    private val demoServices = mutableListOf(
        BarberService("s1", "Gentleman Cut", 45000, 30, "Potong rambut rapi + keramas + styling pomade"),
        BarberService("s2", "Skin Fade + Wash", 55000, 40, "Gradasi fade presisi + hair wash & tonic"),
        BarberService("s3", "Beard Trim & Shave", 30000, 20, "Rapikan jenggot & kumis dengan hot towel"),
        BarberService("s4", "Full Grooming Package", 75000, 60, "Potong, cukur jenggot, keramas, pijat kepala")
    )

    private val demoBookings = mutableListOf(
        Booking(
            id = "bk1",
            customerName = "Andi Kusuma",
            customerPhone = "081211112222",
            barberId = "b1",
            serviceId = "s2",
            barberName = "Rizky Pratama",
            serviceName = "Skin Fade + Wash",
            bookingDate = "2026-12-13",
            bookingTime = "10:30",
            status = BookingStatus.COMPLETED.apiValue,
            totalPrice = 55000,
            notes = "Mid fade, atas dirapikan sedikit"
        ),
        Booking(
            id = "bk2",
            customerName = "Fajar Ramadhan",
            customerPhone = "081322223333",
            barberId = "b2",
            serviceId = "s4",
            barberName = "Dimas Saputra",
            serviceName = "Full Grooming Package",
            bookingDate = "2026-12-13",
            bookingTime = "13:00",
            status = BookingStatus.IN_PROGRESS.apiValue,
            totalPrice = 75000,
            notes = "Pomade matte"
        ),
        Booking(
            id = "bk3",
            customerName = "Budi Santoso",
            customerPhone = "085733334444",
            barberId = "b1",
            serviceId = "s1",
            barberName = "Rizky Pratama",
            serviceName = "Gentleman Cut",
            bookingDate = "2026-12-13",
            bookingTime = "14:30",
            status = BookingStatus.PENDING.apiValue,
            totalPrice = 45000,
            notes = "Walk-in"
        )
    )

    suspend fun getBarbers(): List<Barber> {
        return if (isUsingSupabase) {
            SupabaseClient.api.getBarbers()
        } else {
            demoBarbers.toList()
        }
    }

    suspend fun addBarber(request: CreateBarberRequest): Barber {
        return if (isUsingSupabase) {
            SupabaseClient.api.createBarber(request).first()
        } else {
            val created = Barber(
                id = UUID.randomUUID().toString(),
                name = request.name,
                specialty = request.specialty,
                phone = request.phone,
                isActive = request.isActive,
                rating = 5.0
            )
            demoBarbers.add(created)
            created
        }
    }

    suspend fun toggleBarberActive(barberId: String, isActive: Boolean) {
        if (isUsingSupabase) {
            SupabaseClient.api.updateBarberActive("eq.$barberId", UpdateBarberActiveRequest(isActive))
        } else {
            val index = demoBarbers.indexOfFirst { it.id == barberId }
            if (index >= 0) {
                demoBarbers[index] = demoBarbers[index].copy(isActive = isActive)
            }
        }
    }

    suspend fun deleteBarber(barberId: String) {
        if (isUsingSupabase) {
            SupabaseClient.api.deleteBarber("eq.$barberId")
        } else {
            demoBarbers.removeAll { it.id == barberId }
        }
    }

    suspend fun getServices(): List<BarberService> {
        return if (isUsingSupabase) {
            SupabaseClient.api.getServices()
        } else {
            demoServices.toList()
        }
    }

    suspend fun addService(request: CreateServiceRequest): BarberService {
        return if (isUsingSupabase) {
            SupabaseClient.api.createService(request).first()
        } else {
            val created = BarberService(
                id = UUID.randomUUID().toString(),
                name = request.name,
                price = request.price,
                durationMinutes = request.durationMinutes,
                description = request.description,
                isActive = request.isActive
            )
            demoServices.add(created)
            created
        }
    }

    suspend fun deleteService(serviceId: String) {
        if (isUsingSupabase) {
            SupabaseClient.api.deleteService("eq.$serviceId")
        } else {
            demoServices.removeAll { it.id == serviceId }
        }
    }

    suspend fun getBookings(): List<Booking> {
        return if (isUsingSupabase) {
            SupabaseClient.api.getBookings()
        } else {
            demoBookings.toList()
        }
    }

    suspend fun addBooking(request: CreateBookingRequest): Booking {
        return if (isUsingSupabase) {
            SupabaseClient.api.createBooking(request).first()
        } else {
            val created = Booking(
                id = UUID.randomUUID().toString(),
                customerName = request.customerName,
                customerPhone = request.customerPhone,
                barberId = request.barberId,
                serviceId = request.serviceId,
                barberName = request.barberName,
                serviceName = request.serviceName,
                bookingDate = request.bookingDate,
                bookingTime = request.bookingTime,
                status = request.status,
                totalPrice = request.totalPrice,
                notes = request.notes
            )
            demoBookings.add(0, created)
            created
        }
    }

    suspend fun updateBookingStatus(bookingId: String, newStatus: BookingStatus) {
        if (isUsingSupabase) {
            SupabaseClient.api.updateBookingStatus(
                idFilter = "eq.$bookingId",
                request = UpdateBookingStatusRequest(newStatus.apiValue)
            )
        } else {
            val index = demoBookings.indexOfFirst { it.id == bookingId }
            if (index >= 0) {
                demoBookings[index] = demoBookings[index].copy(status = newStatus.apiValue)
            }
        }
    }
}

