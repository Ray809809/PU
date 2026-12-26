package com.venantor.barbershop.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.venantor.barbershop.data.model.Booking
import com.venantor.barbershop.data.model.BookingStatus
import com.venantor.barbershop.ui.theme.BarberBorder
import com.venantor.barbershop.ui.theme.BarberCharcoal
import com.venantor.barbershop.ui.util.formatRupiah

@Composable
fun BookingCard(
    booking: Booking,
    onUpdateStatus: (BookingStatus) -> Unit,
    modifier: Modifier = Modifier
) {
    val status = booking.statusEnum
    val badgeBg = when (status) {
        BookingStatus.IN_PROGRESS -> BarberCharcoal
        else -> Color(0xFFF4F4F5)
    }
    val badgeText = when (status) {
        BookingStatus.IN_PROGRESS -> Color.White
        BookingStatus.PENDING -> BarberCharcoal
        else -> Color(0xFF71717A)
    }

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(22.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(2.dp, BarberCharcoal),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = booking.customerName,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    if (booking.customerPhone.isNotBlank()) {
                        Text(
                            text = booking.customerPhone,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                Surface(
                    color = badgeBg,
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Text(
                        text = status.label,
                        color = badgeText,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            Text(
                text = "${booking.serviceName} • Kapster: ${booking.barberName}",
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.Medium
            )
            Text(
                text = "Jadwal: ${booking.bookingDate} pukul ${booking.bookingTime}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            if (booking.notes.isNotBlank()) {
                Text(
                    text = "Catatan: ${booking.notes}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = formatRupiah(booking.totalPrice),
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = BarberCharcoal
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    when (status) {
                        BookingStatus.PENDING -> {
                            OutlinedButton(
                                onClick = { onUpdateStatus(BookingStatus.CANCELLED) }
                            ) {
                                Text("Batal")
                            }
                            Button(
                                onClick = { onUpdateStatus(BookingStatus.IN_PROGRESS) },
                                colors = ButtonDefaults.buttonColors(containerColor = BarberCharcoal)
                            ) {
                                Text("Mulai", color = Color.White)
                            }
                        }

                        BookingStatus.IN_PROGRESS -> {
                            Button(
                                onClick = { onUpdateStatus(BookingStatus.COMPLETED) },
                                colors = ButtonDefaults.buttonColors(containerColor = BarberCharcoal)
                            ) {
                                Text("Selesai", color = Color.White)
                            }
                        }

                        else -> Unit
                    }
                }
            }
        }
    }
}

