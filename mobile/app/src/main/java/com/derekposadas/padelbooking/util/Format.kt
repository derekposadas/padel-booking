package com.derekposadas.padelbooking.util

import java.text.NumberFormat
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Currency
import java.util.Locale

/** Formatos en español para fechas y precios. Sin dependencias de Android para poder testearlos. */
object Format {

    private val spanish: Locale = Locale.forLanguageTag("es-ES")

    /** 24.0 -> "24,00 €" */
    fun money(amount: Double): String =
        NumberFormat.getCurrencyInstance(spanish).apply {
            currency = Currency.getInstance("EUR")
        }.format(amount).replace(' ', ' ')

    /** "2026-06-10" -> "miércoles, 10 de junio" (o "Hoy" / "Mañana" respecto a [today]). */
    fun longDate(isoDate: String, today: LocalDate): String {
        val date = LocalDate.parse(isoDate)
        return when (date) {
            today -> "Hoy"
            today.plusDays(1) -> "Mañana"
            else -> {
                val weekday = date.dayOfWeek.getDisplayName(TextStyle.FULL, spanish)
                val month = date.month.getDisplayName(TextStyle.FULL_STANDALONE, spanish)
                "$weekday, ${date.dayOfMonth} de $month"
            }
        }
    }

    /** Abreviatura del día de la semana para la tira de fechas: "lun", "mar"... */
    fun shortWeekday(date: LocalDate): String =
        date.dayOfWeek.getDisplayName(TextStyle.SHORT, spanish).trimEnd('.').lowercase(spanish)

    fun iso(date: LocalDate): String = date.format(DateTimeFormatter.ISO_LOCAL_DATE)

    /** Iniciales para el avatar: "Lucía Martín Pérez" -> "LM". */
    fun initials(fullName: String): String =
        fullName.trim().split(Regex("\\s+"))
            .filter { it.isNotEmpty() }
            .take(2)
            .joinToString("") { it.first().uppercase() }
}
