package com.derekposadas.padelbooking.stats;

import com.derekposadas.padelbooking.booking.Booking;
import com.derekposadas.padelbooking.booking.BookingRepository;
import com.derekposadas.padelbooking.club.ClubSchedule;
import com.derekposadas.padelbooking.common.ApiException;
import com.derekposadas.padelbooking.config.ClubProperties;
import com.derekposadas.padelbooking.court.Court;
import com.derekposadas.padelbooking.court.CourtRepository;
import com.derekposadas.padelbooking.user.Role;
import com.derekposadas.padelbooking.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StatsServiceTest {

    private static final ZoneId ZONE = ZoneId.of("Europe/Madrid");
    private static final LocalDate DAY_1 = LocalDate.of(2026, 6, 8);
    private static final LocalDate DAY_2 = LocalDate.of(2026, 6, 9);

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private CourtRepository courtRepository;

    private StatsService service;
    private Court indoor;
    private Court outdoor;
    private User player;

    @BeforeEach
    void setUp() {
        ClubProperties club = new ClubProperties("Club", ZONE, LocalTime.of(8, 0), LocalTime.of(23, 0), 90,
                LocalTime.of(17, 0));
        ClubSchedule schedule = new ClubSchedule(club, Clock.fixed(Instant.parse("2026-06-10T08:00:00Z"), ZONE));
        service = new StatsService(bookingRepository, courtRepository, schedule);

        indoor = court(1L, "Pista 1");
        outdoor = court(2L, "Pista 2");
        player = new User("Jugador", "j@test.com", null, "hash", Role.PLAYER, Instant.EPOCH);
    }

    private static Court court(long id, String name) {
        Court court = new Court(name, null, true, new BigDecimal("20.00"), new BigDecimal("30.00"), true,
                Instant.EPOCH);
        ReflectionTestUtils.setField(court, "id", id);
        return court;
    }

    private Booking booking(Court court, LocalDate date, String start, String price) {
        LocalTime time = LocalTime.parse(start);
        return new Booking(court, player, date, time, time.plusMinutes(90), new BigDecimal(price), Instant.EPOCH);
    }

    @Test
    @DisplayName("Suma ingresos y calcula la ocupación sin contar las canceladas")
    void computesTotals() {
        Booking cancelled = booking(indoor, DAY_2, "11:00", "20.00");
        cancelled.cancel(Instant.EPOCH);
        when(courtRepository.findAllByOrderByNameAsc()).thenReturn(List.of(indoor, outdoor));
        when(bookingRepository.findByDateBetween(DAY_1, DAY_2)).thenReturn(List.of(
                booking(indoor, DAY_1, "18:30", "30.00"),
                booking(outdoor, DAY_1, "18:30", "30.00"),
                booking(indoor, DAY_2, "08:00", "20.00"),
                cancelled));

        StatsResponse stats = service.compute(DAY_1, DAY_2);

        assertThat(stats.confirmedBookings()).isEqualTo(3);
        assertThat(stats.cancelledBookings()).isEqualTo(1);
        assertThat(stats.revenue()).isEqualByComparingTo("80.00");
        assertThat(stats.averageTicket()).isEqualByComparingTo("26.67");
        // 3 reservas / (2 días x 2 pistas x 10 turnos)
        assertThat(stats.occupancyRate()).isEqualTo(0.075);

        assertThat(stats.byDay()).extracting(StatsResponse.DayStat::bookings).containsExactly(2L, 1L);
        assertThat(stats.byCourt()).extracting(StatsResponse.CourtStat::bookings).containsExactly(2L, 1L);
        assertThat(stats.byHour()).hasSize(10);
        assertThat(stats.byHour().get(7).start()).isEqualTo(LocalTime.of(18, 30));
        assertThat(stats.byHour().get(7).bookings()).isEqualTo(2);
    }

    @Test
    @DisplayName("Sin reservas devuelve ceros, incluidos los días vacíos")
    void emptyPeriod() {
        when(courtRepository.findAllByOrderByNameAsc()).thenReturn(List.of(indoor));
        when(bookingRepository.findByDateBetween(DAY_1, DAY_2)).thenReturn(List.of());

        StatsResponse stats = service.compute(DAY_1, DAY_2);

        assertThat(stats.revenue()).isEqualByComparingTo("0");
        assertThat(stats.averageTicket()).isEqualByComparingTo("0");
        assertThat(stats.occupancyRate()).isZero();
        assertThat(stats.byDay()).hasSize(2);
    }

    @Test
    @DisplayName("Rechaza rangos invertidos o de más de un año")
    void rejectsInvalidRanges() {
        assertThatThrownBy(() -> service.compute(DAY_2, DAY_1)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.compute(DAY_1, DAY_1.plusDays(400))).isInstanceOf(ApiException.class);
    }
}
