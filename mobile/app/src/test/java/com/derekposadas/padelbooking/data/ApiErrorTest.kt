package com.derekposadas.padelbooking.data

import com.derekposadas.padelbooking.data.remote.parseProblem
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ApiErrorTest {

    @Test
    fun `usa el detalle del Problem Details de la API`() {
        val error = parseProblem(
            422,
            """{"type":"about:blank","title":"Regla de negocio","status":422,"detail":"Ya tienes 3 reservas activas"}""",
        )
        assertEquals("Ya tienes 3 reservas activas", error.message)
        assertEquals(422, error.status)
    }

    @Test
    fun `prioriza los errores de campo y los conserva`() {
        val error = parseProblem(
            400,
            """{"title":"Datos no válidos","status":400,"errors":{"email":"El email no es válido"}}""",
        )
        assertEquals("El email no es válido", error.message)
        assertEquals(mapOf("email" to "El email no es válido"), error.fieldErrors)
    }

    @Test
    fun `da un mensaje claro si el cuerpo no es JSON`() {
        val error = parseProblem(401, "<html>Unauthorized</html>")
        assertTrue(error.isUnauthorized)
        assertEquals("Tu sesión ha caducado. Vuelve a iniciar sesión.", error.message)
    }

    @Test
    fun `da un mensaje genérico para errores del servidor sin cuerpo`() {
        assertEquals("El servidor no está disponible ahora mismo.", parseProblem(503, null).message)
    }
}
