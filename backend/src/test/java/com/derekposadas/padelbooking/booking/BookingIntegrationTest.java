package com.derekposadas.padelbooking.booking;

import com.derekposadas.padelbooking.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Flujo completo de reservas. "Ahora" es el miércoles 10/06/2026 a las 10:00
 * (ver TestClockConfig). La Pista 1 cuesta 24 € y 32 € en hora punta (desde las 17:00).
 */
class BookingIntegrationTest extends IntegrationTest {

    private static final String TODAY = "2026-06-10";
    private static final String TOMORROW = "2026-06-11";

    private String player;

    @BeforeEach
    void setUp() throws Exception {
        player = registerPlayer("jugador@test.com");
    }

    private String booking(long courtId, String date, String start) {
        return """
                {"courtId":%d,"date":"%s","startTime":"%s"}
                """.formatted(courtId, date, start);
    }

    @Test
    @DisplayName("La disponibilidad marca como no reservables los turnos que ya han empezado")
    void availabilityHidesStartedSlots() throws Exception {
        getWithToken("/api/availability?date=" + TODAY, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookable").value(true))
                .andExpect(jsonPath("$.courts", hasSize(4)))
                .andExpect(jsonPath("$.courts[0].slots", hasSize(10)))
                .andExpect(jsonPath("$.courts[0].slots[0].start").value("08:00"))
                .andExpect(jsonPath("$.courts[0].slots[0].available").value(false))
                .andExpect(jsonPath("$.courts[0].slots[1].available").value(false))
                .andExpect(jsonPath("$.courts[0].slots[2].start").value("11:00"))
                .andExpect(jsonPath("$.courts[0].slots[2].available").value(true))
                .andExpect(jsonPath("$.courts[0].slots[2].price").value(24.00))
                .andExpect(jsonPath("$.courts[0].slots[7].start").value("18:30"))
                .andExpect(jsonPath("$.courts[0].slots[7].peak").value(true))
                .andExpect(jsonPath("$.courts[0].slots[7].price").value(32.00));
    }

    @Test
    @DisplayName("Reservar guarda el precio del turno y ocupa la pista")
    void createBookingOccupiesSlot() throws Exception {
        postJson("/api/bookings", player, booking(1, TOMORROW, "18:30"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.endTime").value("20:00"))
                .andExpect(jsonPath("$.price").value(32.00))
                .andExpect(jsonPath("$.cancellable").value(true));

        getWithToken("/api/availability?date=" + TOMORROW, null)
                .andExpect(jsonPath("$.courts[0].slots[7].booked").value(true))
                .andExpect(jsonPath("$.courts[0].slots[7].available").value(false));

        String other = registerPlayer("otro@test.com");
        postJson("/api/bookings", other, booking(1, TOMORROW, "18:30"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("La pista ya está reservada en ese turno"));
    }

    @Test
    @DisplayName("No se puede reservar en el pasado, fuera de horario ni con demasiada antelación")
    void createBookingValidatesRules() throws Exception {
        postJson("/api/bookings", player, booking(1, TODAY, "09:30"))
                .andExpect(status().isUnprocessableContent());

        postJson("/api/bookings", player, booking(1, TOMORROW, "10:00"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("El turno de las 10:00 no existe en el horario del club"));

        postJson("/api/bookings", player, booking(1, "2026-06-25", "11:00"))
                .andExpect(status().isUnprocessableContent());

        postJson("/api/bookings", player, booking(99, TOMORROW, "11:00"))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Un jugador no puede tener más de 3 reservas pendientes")
    void createBookingRespectsActiveLimit() throws Exception {
        postJson("/api/bookings", player, booking(1, TOMORROW, "11:00")).andExpect(status().isCreated());
        postJson("/api/bookings", player, booking(1, TOMORROW, "12:30")).andExpect(status().isCreated());
        postJson("/api/bookings", player, booking(1, TOMORROW, "14:00")).andExpect(status().isCreated());

        postJson("/api/bookings", player, booking(1, TOMORROW, "15:30"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Solo puedes tener 3 reservas pendientes a la vez"));
    }

    @Test
    @DisplayName("El jugador cancela con margen; sin margen solo puede el admin")
    void cancellationRules() throws Exception {
        String admin = loginAdmin();
        long tomorrowId = createAndGetId(player, booking(1, TOMORROW, "11:00"));
        long soonId = createAndGetId(player, booking(2, TODAY, "11:00"));

        postJson("/api/bookings/" + tomorrowId + "/cancel", player, "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        postJson("/api/bookings/" + tomorrowId + "/cancel", player, "")
                .andExpect(status().isConflict());

        // Empieza en 1 hora y el margen mínimo es de 2 horas
        postJson("/api/bookings/" + soonId + "/cancel", player, "")
                .andExpect(status().isUnprocessableContent());

        postJson("/api/bookings/" + soonId + "/cancel", admin, "")
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Un jugador no puede cancelar reservas de otro")
    void cannotCancelOthersBooking() throws Exception {
        long id = createAndGetId(player, booking(1, TOMORROW, "11:00"));
        String other = registerPlayer("otro@test.com");

        postJson("/api/bookings/" + id + "/cancel", other, "")
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Mis reservas separa las próximas de las pasadas")
    void myBookingsByScope() throws Exception {
        postJson("/api/bookings", player, booking(1, TOMORROW, "11:00")).andExpect(status().isCreated());

        getWithToken("/api/bookings/me?scope=upcoming", player)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].court.name").value("Pista 1"));

        getWithToken("/api/bookings/me?scope=past", player)
                .andExpect(jsonPath("$", hasSize(0)));
    }

    private long createAndGetId(String token, String body) throws Exception {
        String json = postJson("/api/bookings", token, body)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(json.replaceAll("^\\{\"id\":(\\d+).*$", "$1").trim());
    }
}
