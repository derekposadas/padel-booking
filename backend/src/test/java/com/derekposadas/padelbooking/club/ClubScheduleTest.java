package com.derekposadas.padelbooking.club;

import com.derekposadas.padelbooking.config.ClubProperties;
import com.derekposadas.padelbooking.court.Court;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

class ClubScheduleTest {

    private static final ZoneId ZONE = ZoneId.of("Europe/Madrid");
    private static final LocalDate WEDNESDAY = LocalDate.of(2026, 6, 10);
    private static final LocalDate SATURDAY = LocalDate.of(2026, 6, 13);

    private final ClubSchedule schedule = scheduleWith(LocalTime.of(8, 0), LocalTime.of(23, 0), 90);

    private static ClubSchedule scheduleWith(LocalTime opening, LocalTime closing, int slotMinutes) {
        ClubProperties club = new ClubProperties("Club", ZONE, opening, closing, slotMinutes, LocalTime.of(17, 0));
        Clock clock = Clock.fixed(WEDNESDAY.atTime(10, 0).atZone(ZONE).toInstant(), ZONE);
        return new ClubSchedule(club, clock);
    }

    @Test
    @DisplayName("De 08:00 a 23:00 con turnos de 90 minutos hay 10 turnos")
    void generatesSlotsWithinOpeningHours() {
        assertThat(schedule.slotStarts()).hasSize(10)
                .startsWith(LocalTime.of(8, 0), LocalTime.of(9, 30))
                .endsWith(LocalTime.of(21, 30));
        assertThat(schedule.endOf(LocalTime.of(21, 30))).isEqualTo(LocalTime.of(23, 0));
    }

    @Test
    @DisplayName("No se crea un turno que acabaría después del cierre")
    void lastSlotMustFitBeforeClosing() {
        ClubSchedule shortDay = scheduleWith(LocalTime.of(9, 0), LocalTime.of(12, 0), 90);
        assertThat(shortDay.slotStarts()).containsExactly(LocalTime.of(9, 0), LocalTime.of(10, 30));

        ClubSchedule untilMidnight = scheduleWith(LocalTime.of(21, 0), LocalTime.of(23, 59), 60);
        assertThat(untilMidnight.slotStarts()).containsExactly(LocalTime.of(21, 0), LocalTime.of(22, 0));
    }

    @Test
    @DisplayName("Solo son válidos los inicios de turno exactos")
    void validatesSlotStarts() {
        assertThat(schedule.isValidSlotStart(LocalTime.of(11, 0))).isTrue();
        assertThat(schedule.isValidSlotStart(LocalTime.of(10, 0))).isFalse();
        assertThat(schedule.isValidSlotStart(LocalTime.of(23, 0))).isFalse();
    }

    @Test
    @DisplayName("Hora punta: entre semana desde las 17:00, y todo el fin de semana")
    void peakHours() {
        assertThat(schedule.isPeak(WEDNESDAY, LocalTime.of(15, 30))).isFalse();
        assertThat(schedule.isPeak(WEDNESDAY, LocalTime.of(17, 0))).isTrue();
        assertThat(schedule.isPeak(SATURDAY, LocalTime.of(8, 0))).isTrue();
    }

    @Test
    @DisplayName("El precio depende de si el turno es de hora punta")
    void priceDependsOnPeak() {
        Court court = new Court("Pista", null, true, new BigDecimal("24.00"), new BigDecimal("32.00"), true,
                Instant.now());
        assertThat(schedule.priceFor(court, WEDNESDAY, LocalTime.of(11, 0))).isEqualByComparingTo("24.00");
        assertThat(schedule.priceFor(court, WEDNESDAY, LocalTime.of(18, 30))).isEqualByComparingTo("32.00");
        assertThat(schedule.priceFor(court, SATURDAY, LocalTime.of(11, 0))).isEqualByComparingTo("32.00");
    }

    @Test
    @DisplayName("Un turno ha empezado si su hora de inicio no es posterior a ahora")
    void hasStarted() {
        assertThat(schedule.hasStarted(WEDNESDAY, LocalTime.of(9, 30))).isTrue();
        assertThat(schedule.hasStarted(WEDNESDAY, LocalTime.of(11, 0))).isFalse();
        assertThat(schedule.hasStarted(WEDNESDAY.minusDays(1), LocalTime.of(21, 30))).isTrue();
    }
}
