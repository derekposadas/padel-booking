package com.derekposadas.padelbooking.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Tema "pista nocturna", el mismo que la web: grafito, lima de pelota de pádel y azul pista.

private val Graphite = Color(0xFF0D0F12)
private val GraphiteSurface = Color(0xFF15181D)
private val GraphiteBorder = Color(0xFF262B33)
private val Lime = Color(0xFFD4F53C)
private val LimeLight = Color(0xFFC8EC2B)
private val LimeText = Color(0xFF4F6B00)
private val CourtBlue = Color(0xFF4D8BF5)
private val CourtBlueLight = Color(0xFF2563EB)

private val DarkColors = darkColorScheme(
    primary = Lime,
    onPrimary = Graphite,
    primaryContainer = Color(0x1FD4F53C),
    onPrimaryContainer = Lime,
    secondary = CourtBlue,
    onSecondary = Color.White,
    secondaryContainer = Color(0x244D8BF5),
    onSecondaryContainer = Color(0xFFBFD5FF),
    background = Graphite,
    onBackground = Color(0xFFECEEF1),
    surface = Graphite,
    onSurface = Color(0xFFECEEF1),
    surfaceVariant = GraphiteSurface,
    onSurfaceVariant = Color(0xFF8D95A3),
    surfaceContainer = GraphiteSurface,
    surfaceContainerHigh = Color(0xFF1B1F25),
    outline = Color(0xFF353C47),
    outlineVariant = GraphiteBorder,
    error = Color(0xFFF87171),
    onError = Graphite,
    errorContainer = Color(0x1FF87171),
    onErrorContainer = Color(0xFFF87171),
)

private val LightColors = lightColorScheme(
    // En claro, el lima no se lee como texto: los botones y textos usan un verde oliva
    // y el lima se reserva para rellenos (PadelExtraColors.accent)
    primary = LimeText,
    onPrimary = Color.White,
    primaryContainer = Color(0x29A0C800),
    onPrimaryContainer = LimeText,
    secondary = CourtBlueLight,
    onSecondary = Color.White,
    secondaryContainer = Color(0x1A2563EB),
    onSecondaryContainer = CourtBlueLight,
    background = Color(0xFFF5F6F2),
    onBackground = Color(0xFF15181D),
    surface = Color(0xFFF5F6F2),
    onSurface = Color(0xFF15181D),
    surfaceVariant = Color.White,
    onSurfaceVariant = Color(0xFF5F6774),
    surfaceContainer = Color.White,
    surfaceContainerHigh = Color(0xFFF0F1EC),
    outline = Color(0xFFCDD2C6),
    outlineVariant = Color(0xFFE1E4DC),
    error = Color(0xFFDC2626),
    onError = Color.White,
    errorContainer = Color(0x14DC2626),
    onErrorContainer = Color(0xFFDC2626),
)

/** Colores propios que Material no tiene: el texto en lima legible en ambos modos. */
@Immutable
data class PadelExtraColors(
    /** Lima como relleno: día elegido, avatar, logo, pestaña activa. */
    val accent: Color,
    val onAccent: Color,
    /** Lima como texto, legible sobre el fondo de cada modo. */
    val accentText: Color,
)

val LocalPadelColors = staticCompositionLocalOf { PadelExtraColors(Lime, Graphite, Lime) }

private val base = Typography()

private val PadelTypography = Typography(
    displaySmall = base.displaySmall.copy(fontWeight = FontWeight.ExtraBold, letterSpacing = (-1).sp),
    headlineMedium = base.headlineMedium.copy(fontWeight = FontWeight.ExtraBold, letterSpacing = (-0.5).sp),
    headlineSmall = base.headlineSmall.copy(fontWeight = FontWeight.Bold),
    titleLarge = base.titleLarge.copy(fontWeight = FontWeight.Bold),
    titleMedium = base.titleMedium.copy(fontWeight = FontWeight.SemiBold),
    labelLarge = base.labelLarge.copy(fontWeight = FontWeight.SemiBold),
    labelSmall = TextStyle(fontSize = 11.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 1.sp),
)

private val PadelShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(20.dp),
)

@Composable
fun PadelTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val extra = if (darkTheme) {
        PadelExtraColors(accent = Lime, onAccent = Graphite, accentText = Lime)
    } else {
        PadelExtraColors(accent = LimeLight, onAccent = Color(0xFF15181D), accentText = LimeText)
    }
    androidx.compose.runtime.CompositionLocalProvider(LocalPadelColors provides extra) {
        MaterialTheme(
            colorScheme = if (darkTheme) DarkColors else LightColors,
            typography = PadelTypography,
            shapes = PadelShapes,
            content = content,
        )
    }
}

/** Colores de tarjeta con el texto principal explícito (Material lo deduciría como gris). */
@Composable
fun padelCardColors() = androidx.compose.material3.CardDefaults.cardColors(
    containerColor = MaterialTheme.colorScheme.surfaceContainer,
    contentColor = MaterialTheme.colorScheme.onSurface,
)
