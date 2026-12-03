package com.derekposadas.padelbooking.util

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class FormatTest {

    private val today = LocalDate.of(2026, 6, 10)

    @Test
    fun `formatea precios en euros con coma decimal`() {
        assertEquals("24,00 €", Format.money(24.0))
        assertEquals("12.345,50 €", Format.money(12345.5))
    }

    @Test
    fun `usa hoy y mañana para las fechas cercanas`() {
        assertEquals("Hoy", Format.longDate("2026-06-10", today))
        assertEquals("Mañana", Format.longDate("2026-06-11", today))
    }

    @Test
    fun `escribe el resto de fechas con día de la semana y mes`() {
        assertEquals("sábado, 13 de junio", Format.longDate("2026-06-13", today))
    }

    @Test
    fun `abrevia el día de la semana sin punto`() {
        assertEquals("mié", Format.shortWeekday(today))
    }

    @Test
    fun `saca las iniciales de las dos primeras palabras`() {
        assertEquals("LM", Format.initials("  lucía   Martín Pérez "))
        assertEquals("A", Format.initials("Ana"))
    }
}
