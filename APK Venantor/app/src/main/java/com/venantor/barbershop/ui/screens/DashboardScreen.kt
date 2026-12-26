package com.venantor.barbershop.ui.screens

import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.venantor.barbershop.data.model.BookingStatus
import com.venantor.barbershop.ui.components.BookingCard
import com.venantor.barbershop.ui.theme.BarberAmber
import com.venantor.barbershop.ui.theme.BarberEmerald
import com.venantor.barbershop.ui.theme.BarberGold
import com.venantor.barbershop.ui.util.formatRupiah
import com.venantor.barbershop.ui.viewmodel.BarberUiState

@Composable
fun DashboardScreen(
    state: BarberUiState,
    onUpdateBookingStatus: (String, BookingStatus) -> Unit,
    modifier: Modifier = Modifier
) {
    val activeQueue = state.bookings.filter {
        it.statusEnum == BookingStatus.PENDING || it.statusEnum == BookingStatus.IN_PROGRESS
    }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            ConnectionStatusBanner(isUsingSupabase = state.isUsingSupabase)
        }

        item {
            Text(
                text = "Ringkasan Operasional",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                KpiCard(
                    title = "Pendapatan",
                    value = formatRupiah(state.totalRevenue),
                    subtitle = "${state.completedCount} transaksi selesai",
                    accent = BarberEmerald,
                    modifier = Modifier.weight(1f)
                )
                KpiCard(
                    title = "Kapster Aktif",
                    value = "${state.activeBarbersCount}/${state.barbers.size}",
                    subtitle = "Siap melayani",
                    accent = BarberGold,
                    modifier = Modifier.weight(1f)
                )
            }
            Spacer(modifier = Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                KpiCard(
                    title = "Antrean",
                    value = "${state.pendingCount}",
                    subtitle = "Menunggu giliran",
                    accent = BarberAmber,
                    modifier = Modifier.weight(1f)
                )
                KpiCard(
                    title = "Sedang Dicukur",
                    value = "${state.inProgressCount}",
                    subtitle = "Di kursi barber",
                    accent = BarberGold,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        item {
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Antrean & Jadwal Aktif (${activeQueue.size})",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
        }

        if (activeQueue.isEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text(
                        text = "Belum ada antrean aktif saat ini.",
                        modifier = Modifier.padding(16.dp),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(activeQueue, key = { it.id }) { booking ->
                BookingCard(
                    booking = booking,
                    onUpdateStatus = { newStatus ->
                        onUpdateBookingStatus(booking.id, newStatus)
                    }
                )
            }
        }
    }
}

@Composable
private fun ConnectionStatusBanner(isUsingSupabase: Boolean) {
    val bgColor = if (isUsingSupabase) {
        BarberEmerald.copy(alpha = 0.12f)
    } else {
        BarberAmber.copy(alpha = 0.14f)
    }
    val textColor = if (isUsingSupabase) BarberEmerald else BarberAmber
    val message = if (isUsingSupabase) {
        "Terhubung ke Supabase REST API"
    } else {
        "Mode Demo Lokal — Isi SUPABASE_URL & SUPABASE_ANON_KEY di app/build.gradle.kts untuk sinkronisasi cloud."
    }

    Surface(
        color = bgColor,
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Text(
            text = message,
            color = textColor,
            style = MaterialTheme.typography.bodySmall,
            fontWeight = FontWeight.Medium,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp)
        )
    }
}

@Composable
private fun KpiCard(
    title: String,
    value: String,
    subtitle: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = accent
            )
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

