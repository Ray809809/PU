package com.venantor.barbershop.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BarberGold = Color(0xFF0A0A0A)
val BarberCharcoal = Color(0xFF111113)
val BarberSurface = Color(0xFFF5F5F5)
val BarberCard = Color(0xFFFFFFFF)
val BarberEmerald = Color(0xFF0A0A0A)
val BarberAmber = Color(0xFF52525B)
val BarberRed = Color(0xFF71717A)
val BarberBorder = Color(0xFFE4E4E7)

private val LightColors = lightColorScheme(
    primary = BarberGold,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFF4F4F5),
    onPrimaryContainer = BarberCharcoal,
    secondary = BarberCharcoal,
    onSecondary = Color.White,
    background = BarberSurface,
    onBackground = BarberCharcoal,
    surface = BarberCard,
    onSurface = BarberCharcoal
)

private val DarkColors = darkColorScheme(
    primary = BarberGold,
    onPrimary = BarberCharcoal,
    secondary = Color(0xFFE5DFD3),
    background = Color(0xFF121212),
    surface = Color(0xFF1E1E1E)
)

@Composable
fun VenantorBarberTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}

