package com.derekposadas.padelbooking.ui.shop

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import com.derekposadas.padelbooking.data.remote.ProductDto
import kotlin.math.min

private val Ink = Color(0xFF15181D)
private val Lime = Color(0xFFD4F53C)
private val Steel = Color(0xFF8D939B)

/** "#d4f53c" → Color (si el color no es válido, gris). */
internal fun parseHex(hex: String?, fallback: Color = Color(0xFF9AA3AD)): Color {
    val clean = hex?.removePrefix("#") ?: return fallback
    return clean.toLongOrNull(16)?.takeIf { clean.length == 6 }?.let { Color(0xFF000000 or it) } ?: fallback
}

/**
 * Foto del producto: la misma imagen que dibuja la web con su modelo 3D (ver
 * web/scripts/render-product-images.mjs). Si un producto nuevo aún no tiene foto, se dibuja con
 * su forma y sus colores para que la tienda nunca quede vacía.
 */
@Composable
fun ProductArt(product: ProductDto, modifier: Modifier = Modifier) {
    val photo = productImages[productSlug(product.name)]
    if (photo != null) {
        Image(
            painter = painterResource(photo),
            contentDescription = null,
            contentScale = ContentScale.Fit,
            modifier = modifier,
        )
    } else {
        ProductDrawing(product, modifier)
    }
}

/**
 * Dibujo de respaldo: la pala con su forma real (redonda, lágrima o diamante), el bote de pelotas,
 * el paletero, los overgrips o las muñequeras, con los colores del producto.
 */
@Composable
private fun ProductDrawing(product: ProductDto, modifier: Modifier = Modifier) {
    val color = parseHex(product.color)
    val accent = parseHex(product.accent, Lime)
    Canvas(modifier) {
        when (product.model) {
            "PADDLE" -> drawPaddle(color, accent, product.variant)
            "BALLS" -> drawBalls(color, accent)
            "BAG" -> drawBag(color, accent)
            "GRIP" -> drawGrips(color, accent)
            else -> drawWristbands(color, accent)
        }
    }
}

/** Contorno de la cabeza de la pala, en una caja de ancho [w] y alto [h] con la base en (cx, base). */
private fun paddleHead(variant: String?, cx: Float, base: Float, w: Float, h: Float): Path {
    val hw = w / 2
    val neck = w * 0.13f
    fun p(x: Float, y: Float) = Offset(cx + x * hw, base - y * h)
    return Path().apply {
        moveTo(cx - neck, base)
        val curves = when (variant) {
            "DIAMOND" -> listOf(
                listOf(p(-0.85f, 0.22f), p(-1f, 0.55f), p(-0.92f, 0.72f)),
                listOf(p(-0.75f, 0.9f), p(-0.3f, 1f), p(0f, 1f)),
                listOf(p(0.3f, 1f), p(0.75f, 0.9f), p(0.92f, 0.72f)),
                listOf(p(1f, 0.55f), p(0.85f, 0.22f), Offset(cx + neck, base)),
            )
            "TEARDROP" -> listOf(
                listOf(p(-0.9f, 0.15f), p(-1f, 0.5f), p(-0.97f, 0.68f)),
                listOf(p(-0.9f, 0.95f), p(-0.4f, 1f), p(0f, 1f)),
                listOf(p(0.4f, 1f), p(0.9f, 0.95f), p(0.97f, 0.68f)),
                listOf(p(1f, 0.5f), p(0.9f, 0.15f), Offset(cx + neck, base)),
            )
            else -> listOf(
                listOf(p(-0.95f, 0.05f), p(-1f, 0.35f), p(-1f, 0.55f)),
                listOf(p(-1f, 0.85f), p(-0.55f, 1f), p(0f, 1f)),
                listOf(p(0.55f, 1f), p(1f, 0.85f), p(1f, 0.55f)),
                listOf(p(1f, 0.35f), p(0.95f, 0.05f), Offset(cx + neck, base)),
            )
        }
        curves.forEach { (a, b, c) -> cubicTo(a.x, a.y, b.x, b.y, c.x, c.y) }
        close()
    }
}

private fun DrawScope.drawPaddle(color: Color, accent: Color, variant: String?) {
    val s = min(size.width / 0.62f, size.height)
    val cx = size.width / 2
    val headW = s * 0.56f
    val headH = s * 0.6f
    val base = size.height / 2 + s * 0.12f
    val head = paddleHead(variant, cx, base, headW, headH)

    // Empuñadura con grip blanco, anilla de color y tapón
    drawRoundRect(Color(0xFFF4F4F2), Offset(cx - s * 0.04f, base), Size(s * 0.08f, s * 0.3f), CornerRadius(s * 0.02f))
    drawRoundRect(Ink.copy(alpha = 0.35f), Offset(cx - s * 0.04f, base), Size(s * 0.08f, s * 0.3f), CornerRadius(s * 0.02f), style = Stroke(s * 0.006f))
    for (i in 0 until 6) {
        val y = base + s * (0.04f + i * 0.045f)
        drawLine(Color(0xFFC9CCD1), Offset(cx - s * 0.04f, y), Offset(cx + s * 0.04f, y + s * 0.02f), strokeWidth = s * 0.006f)
    }
    drawRect(accent, Offset(cx - s * 0.045f, base), Size(s * 0.09f, s * 0.02f))
    drawRoundRect(accent, Offset(cx - s * 0.048f, base + s * 0.29f), Size(s * 0.096f, s * 0.035f), CornerRadius(s * 0.012f))

    // Cara: color base, franja del diseño y perforación en la zona central
    drawPath(head, color)
    clipPath(head) {
        val band = Path().apply {
            moveTo(cx - headW, base - headH * 0.35f)
            cubicTo(cx - headW * 0.2f, base - headH * 0.55f, cx + headW * 0.2f, base - headH * 0.2f, cx + headW, base - headH * 0.5f)
            lineTo(cx + headW, base - headH * 0.4f)
            cubicTo(cx + headW * 0.2f, base - headH * 0.1f, cx - headW * 0.2f, base - headH * 0.45f, cx - headW, base - headH * 0.25f)
            close()
        }
        drawPath(band, accent)
        val holeColor = Color.Black.copy(alpha = 0.55f)
        val step = headW * 0.085f
        var row = 0
        var y = base - headH * 0.35f
        while (y > base - headH * 0.92f) {
            var x = cx - headW / 2 + if (row % 2 == 0) 0f else step / 2
            while (x < cx + headW / 2) {
                val dx = (x - cx) / (headW * 0.4f)
                val dy = (y - (base - headH * 0.6f)) / (headH * 0.34f)
                if (dx * dx + dy * dy < 1f) drawCircle(holeColor, radius = step * 0.22f, center = Offset(x, y))
                x += step
            }
            y -= step * 0.87f
            row++
        }
    }
    // Hueco del puente y marco
    val bridge = Path().apply {
        moveTo(cx, base - headH * 0.08f)
        lineTo(cx - headW * 0.11f, base - headH * 0.26f)
        quadraticTo(cx, base - headH * 0.32f, cx + headW * 0.11f, base - headH * 0.26f)
        close()
    }
    drawPath(bridge, Color.White.copy(alpha = 0.9f))
    drawPath(head, Ink, style = Stroke(width = s * 0.03f))
}

private fun DrawScope.drawBalls(color: Color, accent: Color) {
    val s = min(size.width, size.height)
    val cx = size.width / 2
    val r = s * 0.13f
    val top = size.height / 2 - r * 3.2f
    // Bote transparente con tapa y etiqueta
    drawRoundRect(Color.White.copy(alpha = 0.35f), Offset(cx - r * 1.15f, top), Size(r * 2.3f, r * 6.4f), CornerRadius(r * 0.3f))
    for (i in 0 until 3) {
        val c = Offset(cx, top + r * (1.1f + i * 2.1f))
        drawCircle(color, r, c)
        drawArc(Color.White, -60f, 120f, false, Offset(c.x - r * 1.4f, c.y - r * 0.7f), Size(r * 1.6f, r * 1.4f), style = Stroke(r * 0.12f))
        drawArc(Color.White, 120f, 120f, false, Offset(c.x - r * 0.2f, c.y - r * 0.7f), Size(r * 1.6f, r * 1.4f), style = Stroke(r * 0.12f))
    }
    drawRect(accent, Offset(cx - r * 1.16f, top + r * 3.6f), Size(r * 2.32f, r * 1.1f))
    drawRoundRect(Ink, Offset(cx - r * 1.22f, top - r * 0.35f), Size(r * 2.44f, r * 0.45f), CornerRadius(r * 0.15f))
    drawRoundRect(Ink, Offset(cx - r * 1.2f, top + r * 6.2f), Size(r * 2.4f, r * 0.35f), CornerRadius(r * 0.15f))
}

private fun DrawScope.drawBag(color: Color, accent: Color) {
    val s = min(size.width, size.height)
    val cx = size.width / 2
    val w = s * 0.62f
    val h = s * 0.66f
    val top = size.height / 2 - h * 0.42f
    val body = Path().apply {
        moveTo(cx - w / 2, top + h)
        lineTo(cx - w / 2, top + h * 0.35f)
        cubicTo(cx - w / 2, top, cx + w / 2, top, cx + w / 2, top + h * 0.35f)
        lineTo(cx + w / 2, top + h)
        close()
    }
    // Asas
    drawArc(Ink, 180f, 180f, false, Offset(cx - w * 0.2f, top - h * 0.12f), Size(w * 0.4f, h * 0.3f), style = Stroke(s * 0.03f))
    drawPath(body, color)
    clipPath(body) {
        drawRect(accent, Offset(cx - w, top + h * 0.62f), Size(w * 2, h * 0.08f))
        drawRoundRect(Color(0xFFC9CED4), Offset(cx - w * 0.32f, top + h * 0.74f), Size(w * 0.64f, h * 0.2f), CornerRadius(s * 0.02f))
    }
    // Cremallera
    drawPath(body, Steel, style = Stroke(s * 0.012f))
}

private fun DrawScope.drawGrips(color: Color, accent: Color) {
    val s = min(size.width, size.height)
    val cx = size.width / 2
    val w = s * 0.5f
    val h = s * 0.72f
    val top = size.height / 2 - h / 2
    drawRoundRect(Ink, Offset(cx - w / 2, top), Size(w, h), CornerRadius(s * 0.03f))
    drawRect(accent, Offset(cx - w / 2, top), Size(w, h * 0.16f))
    listOf(color, accent, Color.White).forEachIndexed { i, c ->
        val y = top + h * (0.3f + i * 0.2f)
        drawRoundRect(c, Offset(cx - w * 0.42f, y), Size(w * 0.84f, h * 0.14f), CornerRadius(h * 0.07f))
        for (k in 0 until 6) {
            val x = cx - w * 0.36f + k * w * 0.14f
            drawLine(Color.Black.copy(alpha = 0.18f), Offset(x, y), Offset(x + w * 0.06f, y + h * 0.14f), strokeWidth = s * 0.008f)
        }
    }
}

private fun DrawScope.drawWristbands(color: Color, accent: Color) {
    val s = min(size.width, size.height)
    val r = s * 0.2f
    listOf(-1f, 1f).forEach { side ->
        val c = Offset(size.width / 2 + side * r * 0.75f, size.height / 2)
        rotate(side * 12f, c) {
            drawOval(color, Offset(c.x - r, c.y - r * 1.15f), Size(r * 2, r * 2.3f), style = Stroke(r * 0.55f))
            drawArc(accent, 200f, 60f, false, Offset(c.x - r, c.y - r * 1.15f), Size(r * 2, r * 2.3f), style = Stroke(r * 0.18f))
        }
    }
}
