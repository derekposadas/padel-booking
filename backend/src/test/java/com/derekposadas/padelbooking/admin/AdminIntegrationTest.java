package com.derekposadas.padelbooking.admin;

import com.derekposadas.padelbooking.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminIntegrationTest extends IntegrationTest {

    private String admin;

    @BeforeEach
    void setUp() throws Exception {
        admin = loginAdmin();
    }

    @Test
    @DisplayName("Un jugador no puede acceder a la administración")
    void playerCannotAccessAdmin() throws Exception {
        String player = registerPlayer("jugador@test.com");

        getWithToken("/api/admin/stats", player).andExpect(status().isForbidden());
        getWithToken("/api/admin/users", player).andExpect(status().isForbidden());
        getWithToken("/api/admin/stats", null).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("El admin crea, edita y desactiva pistas")
    void courtLifecycle() throws Exception {
        String json = postJson("/api/admin/courts", admin, """
                {"name":"Pista 9","description":"Nueva","indoor":false,"price":20,"peakPrice":28}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.active").value(true))
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(json.replaceAll("^\\{\"id\":(\\d+).*$", "$1").trim());

        postJson("/api/admin/courts", admin, """
                {"name":"pista 9","indoor":true,"price":20,"peakPrice":28}
                """)
                .andExpect(status().isConflict());

        mvc.perform(put("/api/admin/courts/" + id).header("Authorization", "Bearer " + admin)
                        .contentType("application/json")
                        .content("""
                                {"name":"Pista 9 Pro","indoor":true,"price":22,"peakPrice":30}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Pista 9 Pro"));

        getWithToken("/api/courts", null).andExpect(jsonPath("$", hasSize(9)));

        mvc.perform(delete("/api/admin/courts/" + id).header("Authorization", "Bearer " + admin))
                .andExpect(status().isNoContent());

        getWithToken("/api/courts", null).andExpect(jsonPath("$", hasSize(8)));
        getWithToken("/api/admin/courts", admin).andExpect(jsonPath("$", hasSize(9)));
        getWithToken("/api/courts/" + id, null).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Las estadísticas reflejan reservas e ingresos")
    void statsReflectBookings() throws Exception {
        String player = registerPlayer("jugador@test.com");
        postJson("/api/bookings", player, """
                {"courtId":1,"date":"2026-06-10","startTime":"18:30"}
                """).andExpect(status().isCreated());
        postJson("/api/bookings", player, """
                {"courtId":3,"date":"2026-06-10","startTime":"11:00"}
                """).andExpect(status().isCreated());

        getWithToken("/api/admin/stats?from=2026-06-10&to=2026-06-10", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.confirmedBookings").value(2))
                // Todas las pistas cuestan lo mismo: 32 € en hora punta + 24 € a las 11:00
                .andExpect(jsonPath("$.revenue").value(56.00))
                .andExpect(jsonPath("$.averageTicket").value(28.00))
                // 2 reservas de 8 pistas x 10 turnos
                .andExpect(jsonPath("$.occupancyRate").value(0.025))
                .andExpect(jsonPath("$.byDay", hasSize(1)))
                .andExpect(jsonPath("$.byCourt", hasSize(8)))
                .andExpect(jsonPath("$.byHour", hasSize(10)));

        getWithToken("/api/admin/bookings?from=2026-06-10&to=2026-06-10", admin)
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].startTime").value("11:00"))
                .andExpect(jsonPath("$[0].player.email").value("jugador@test.com"));

        getWithToken("/api/admin/stats?from=2026-06-10&to=2026-06-01", admin)
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("El listado de usuarios incluye el número de reservas")
    void usersIncludeBookingCount() throws Exception {
        String player = registerPlayer("jugador@test.com");
        postJson("/api/bookings", player, """
                {"courtId":1,"date":"2026-06-11","startTime":"11:00"}
                """).andExpect(status().isCreated());

        getWithToken("/api/admin/users", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.email == 'jugador@test.com')].confirmedBookings").value(1));
    }
}
