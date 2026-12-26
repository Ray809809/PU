package com.venantor.barbershop.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.venantor.barbershop.data.model.Barber
import com.venantor.barbershop.data.model.BarberService
import com.venantor.barbershop.data.model.Booking
import com.venantor.barbershop.data.model.BookingStatus
import com.venantor.barbershop.data.model.CreateBarberRequest
import com.venantor.barbershop.data.model.CreateBookingRequest
import com.venantor.barbershop.data.model.CreateServiceRequest
import com.venantor.barbershop.data.repository.BarberRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class BarberUiState(
    val barbers: List<Barber> = emptyList(),
    val services: List<BarberService> = emptyList(),
    val bookings: List<Booking> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val isUsingSupabase: Boolean = false
) {
    val totalRevenue: Int
        get() = bookings
            .filter { it.statusEnum == BookingStatus.COMPLETED }
            .sumOf { it.totalPrice }

    val pendingCount: Int
        get() = bookings.count { it.statusEnum == BookingStatus.PENDING }

    val inProgressCount: Int
        get() = bookings.count { it.statusEnum == BookingStatus.IN_PROGRESS }

    val completedCount: Int
        get() = bookings.count { it.statusEnum == BookingStatus.COMPLETED }

    val activeBarbersCount: Int
        get() = barbers.count { it.isActive }
}

class BarberViewModel(
    private val repository: BarberRepository = BarberRepository()
) : ViewModel() {

    private val _uiState = MutableStateFlow(
        BarberUiState(isUsingSupabase = repository.isUsingSupabase)
    )
    val uiState: StateFlow<BarberUiState> = _uiState.asStateFlow()

    init {
        refreshAll()
    }

    fun clearError() {
        _uiState.update { it.copy(errorMessage = null) }
    }

    fun refreshAll() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                val barbers = repository.getBarbers()
                val services = repository.getServices()
                val bookings = repository.getBookings()
                _uiState.update {
                    it.copy(
                        barbers = barbers,
                        services = services,
                        bookings = bookings,
                        isLoading = false,
                        isUsingSupabase = repository.isUsingSupabase
                    )
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = "Gagal memuat data: ${e.localizedMessage ?: "Unknown error"}"
                    )
                }
            }
        }
    }

    fun addBarber(name: String, specialty: String, phone: String) {
        viewModelScope.launch {
            runMutation("Gagal menambah kapster") {
                repository.addBarber(
                    CreateBarberRequest(
                        name = name.trim(),
                        specialty = specialty.trim().ifEmpty { "Classic & Fade Cut" },
                        phone = phone.trim()
                    )
                )
            }
        }
    }

    fun toggleBarberActive(barber: Barber) {
        viewModelScope.launch {
            runMutation("Gagal mengubah status kapster") {
                repository.toggleBarberActive(barber.id, !barber.isActive)
            }
        }
    }

    fun deleteBarber(barberId: String) {
        viewModelScope.launch {
            runMutation("Gagal menghapus kapster") {
                repository.deleteBarber(barberId)
            }
        }
    }

    fun addService(name: String, price: Int, durationMinutes: Int, description: String) {
        viewModelScope.launch {
            runMutation("Gagal menambah layanan") {
                repository.addService(
                    CreateServiceRequest(
                        name = name.trim(),
                        price = price,
                        durationMinutes = durationMinutes,
                        description = description.trim()
                    )
                )
            }
        }
    }

    fun deleteService(serviceId: String) {
        viewModelScope.launch {
            runMutation("Gagal menghapus layanan") {
                repository.deleteService(serviceId)
            }
        }
    }

    fun addBooking(
        customerName: String,
        customerPhone: String,
        barber: Barber,
        service: BarberService,
        date: String,
        time: String,
        notes: String
    ) {
        viewModelScope.launch {
            runMutation("Gagal membuat booking") {
                repository.addBooking(
                    CreateBookingRequest(
                        customerName = customerName.trim(),
                        customerPhone = customerPhone.trim(),
                        barberId = barber.id,
                        serviceId = service.id,
                        barberName = barber.name,
                        serviceName = service.name,
                        bookingDate = date.trim(),
                        bookingTime = time.trim(),
                        status = BookingStatus.PENDING.apiValue,
                        totalPrice = service.price,
                        notes = notes.trim()
                    )
                )
            }
        }
    }

    fun updateBookingStatus(bookingId: String, status: BookingStatus) {
        viewModelScope.launch {
            runMutation("Gagal memperbarui status booking") {
                repository.updateBookingStatus(bookingId, status)
            }
        }
    }

    private suspend fun runMutation(errorPrefix: String, block: suspend () -> Unit) {
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        try {
            block()
            val barbers = repository.getBarbers()
            val services = repository.getServices()
            val bookings = repository.getBookings()
            _uiState.update {
                it.copy(
                    barbers = barbers,
                    services = services,
                    bookings = bookings,
                    isLoading = false
                )
            }
        } catch (e: Exception) {
            _uiState.update {
                it.copy(
                    isLoading = false,
                    errorMessage = "$errorPrefix: ${e.localizedMessage ?: "Unknown error"}"
                )
            }
        }
    }
}

