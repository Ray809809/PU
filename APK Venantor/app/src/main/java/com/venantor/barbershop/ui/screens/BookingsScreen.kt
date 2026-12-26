package com.venantor.barbershop.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.venantor.barbershop.data.model.Barber
import com.venantor.barbershop.data.model.BarberService
import com.venantor.barbershop.data.model.BookingStatus
import com.venantor.barbershop.ui.components.BookingCard
import com.venantor.barbershop.ui.util.formatRupiah
import com.venantor.barbershop.ui.viewmodel.BarberUiState

@Composable
fun BookingsScreen(
    state: BarberUiState,
    onAddBooking: (
        customerName: String,
        customerPhone: String,
        barber: Barber,
        service: BarberService,
        date: String,
        time: String,
        notes: String
    ) -> Unit,
    onUpdateStatus: (String, BookingStatus) -> Unit,
    modifier: Modifier = Modifier
) {
    var selectedFilter by remember { mutableStateOf<BookingStatus?>(null) }
    var showAddDialog by remember { mutableStateOf(false) }

    val filteredBookings = if (selectedFilter == null) {
        state.bookings
    } else {
        state.bookings.filter { it.statusEnum == selectedFilter }
    }

    Scaffold(
        modifier = modifier,
        floatingActionButton = {
            FloatingActionButton(onClick = { showAddDialog = true }) {
                Icon(Icons.Default.Add, contentDescription = "Tambah Booking")
            }
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilterChip(
                    selected = selectedFilter == null,
                    onClick = { selectedFilter = null },
                    label = { Text("Semua (${state.bookings.size})") }
                )
                BookingStatus.entries.forEach { status ->
                    FilterChip(
                        selected = selectedFilter == status,
                        onClick = { selectedFilter = status },
                        label = { Text(status.label) }
                    )
                }
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (filteredBookings.isEmpty()) {
                    item {
                        Text(
                            text = "Tidak ada data booking pada filter ini.",
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                } else {
                    items(filteredBookings, key = { it.id }) { booking ->
                        BookingCard(
                            booking = booking,
                            onUpdateStatus = { newStatus ->
                                onUpdateStatus(booking.id, newStatus)
                            }
                        )
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        AddBookingDialog(
            barbers = state.barbers.filter { it.isActive }.ifEmpty { state.barbers },
            services = state.services,
            onDismiss = { showAddDialog = false },
            onConfirm = { name, phone, barber, service, date, time, notes ->
                onAddBooking(name, phone, barber, service, date, time, notes)
                showAddDialog = false
            }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddBookingDialog(
    barbers: List<Barber>,
    services: List<BarberService>,
    onDismiss: () -> Unit,
    onConfirm: (String, String, Barber, BarberService, String, String, String) -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var customerName by remember { mutableStateOf("") }
    var customerPhone by remember { mutableStateOf("") }
    var selectedBarber by remember { mutableStateOf(barbers.firstOrNull()) }
    var selectedService by remember { mutableStateOf(services.firstOrNull()) }
    var date by remember { mutableStateOf("2026-12-13") }
    var time by remember { mutableStateOf("15:00") }
    var notes by remember { mutableStateOf("") }

    var barberExpanded by remember { mutableStateOf(false) }
    var serviceExpanded by remember { mutableStateOf(false) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = "Booking / Walk-in Baru",
                style = MaterialTheme.typography.titleLarge
            )
            OutlinedTextField(
                value = customerName,
                onValueChange = { customerName = it },
                label = { Text("Nama Pelanggan") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = customerPhone,
                onValueChange = { customerPhone = it },
                label = { Text("No. HP / WhatsApp") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Box(modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = { barberExpanded = true },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(selectedBarber?.name ?: "Pilih Kapster", modifier = Modifier.weight(1f))
                    Icon(Icons.Default.ArrowDropDown, contentDescription = null)
                }
                DropdownMenu(
                    expanded = barberExpanded,
                    onDismissRequest = { barberExpanded = false }
                ) {
                    barbers.forEach { barber ->
                        DropdownMenuItem(
                            text = { Text("${barber.name} (${barber.specialty})") },
                            onClick = {
                                selectedBarber = barber
                                barberExpanded = false
                            }
                        )
                    }
                }
            }

            Box(modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = { serviceExpanded = true },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    val label = selectedService?.let { "${it.name} - ${formatRupiah(it.price)}" }
                        ?: "Pilih Layanan"
                    Text(label, modifier = Modifier.weight(1f))
                    Icon(Icons.Default.ArrowDropDown, contentDescription = null)
                }
                DropdownMenu(
                    expanded = serviceExpanded,
                    onDismissRequest = { serviceExpanded = false }
                ) {
                    services.forEach { service ->
                        DropdownMenuItem(
                            text = { Text("${service.name} (${formatRupiah(service.price)})") },
                            onClick = {
                                selectedService = service
                                serviceExpanded = false
                            }
                        )
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = date,
                    onValueChange = { date = it },
                    label = { Text("Tanggal") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = time,
                    onValueChange = { time = it },
                    label = { Text("Jam") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f)
                )
            }

            OutlinedTextField(
                value = notes,
                onValueChange = { notes = it },
                label = { Text("Catatan Model Rambut") },
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                TextButton(onClick = onDismiss) {
                    Text("Batal")
                }
                Button(
                    enabled = customerName.isNotBlank() && selectedBarber != null && selectedService != null,
                    shape = RoundedCornerShape(14.dp),
                    onClick = {
                        val barber = selectedBarber ?: return@Button
                        val service = selectedService ?: return@Button
                        onConfirm(customerName, customerPhone, barber, service, date, time, notes)
                    }
                ) {
                    Text("Simpan Booking")
                }
            }
            Spacer(modifier = Modifier.height(16.dp))
        }
    }
}

