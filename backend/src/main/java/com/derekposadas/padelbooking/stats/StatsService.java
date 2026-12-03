package com.derekposadas.padelbooking.stats;

import com.derekposadas.padelbooking.booking.Booking;
import com.derekposadas.padelbooking.booking.BookingRepository;
import com.derekposadas.padelbooking.club.ClubSchedule;
import com.derekposadas.padelbooking.common.ApiException;
import com.derekposadas.padelbooking.court.Court;
import com.derekposadas.padelbooking.court.CourtRepository;
import com.derekposadas.padelbooking.stats.StatsResponse.CourtStat;
import com.derekposadas.padelbooking.stats.StatsResponse.DayStat;
import com.derekposadas.padelbooking.stats.StatsResponse.HourStat;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Calcula las estadísticas en memoria a partir de las reservas del periodo. Para un club con
 * unas pocas pistas son como mucho unos miles de filas, así que no compensa complicar las consultas.
 */
@Service
public class StatsService {

    private static final int MAX_DAYS = 366;

    private final BookingRepository bookingRepository;
    private final CourtRepository courtRepository;
    private final ClubSchedule schedule;

    public StatsService(BookingRepository bookingRepository, CourtRepository courtRepository,
                        ClubSchedule schedule) {
        this.bookingRepository = bookingRepository;
        this.courtRepository = courtRepository;
        this.schedule = schedule;
    }

    @Transactional(readOnly = true)
    public StatsResponse compute(LocalDate from, LocalDate to) {
        if (from.isAfter(to)) {
            throw ApiException.badRequest("La fecha 'from' no puede ser posterior a 'to'");
        }
        long days = ChronoUnit.DAYS.between(from, to) + 1;
        if (days > MAX_DAYS) {
            throw ApiException.badRequest("El rango de fechas no puede superar los " + MAX_DAYS + " días");
        }

        List<Booking> bookings = bookingRepository.findByDateBetween(from, to);
        List<Court> courts = courtRepository.findAllByOrderByNameAsc();
        long activeCourts = courts.stream().filter(Court::isActive).count();
        int slotsPerDay = schedule.slotsPerDay();

        // Mapas ordenados e inicializados a cero para que los gráficos no tengan huecos
        Map<LocalDate, Accumulator> perDay = new LinkedHashMap<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            perDay.put(d, new Accumulator());
        }
        Map<Long, Accumulator> perCourt = new LinkedHashMap<>();
        for (Court court : courts) {
            perCourt.put(court.getId(), new Accumulator());
        }
        Map<LocalTime, Long> perHour = new LinkedHashMap<>();
        for (LocalTime start : schedule.slotStarts()) {
            perHour.put(start, 0L);
        }

        Accumulator total = new Accumulator();
        long cancelled = 0;
        for (Booking booking : bookings) {
            if (!booking.isConfirmed()) {
                cancelled++;
                continue;
            }
            total.add(booking.getPrice());
            perDay.get(booking.getDate()).add(booking.getPrice());
            perCourt.computeIfAbsent(booking.getCourt().getId(), id -> new Accumulator()).add(booking.getPrice());
            perHour.merge(booking.getStartTime(), 1L, Long::sum);
        }

        List<DayStat> byDay = new ArrayList<>();
        perDay.forEach((date, acc) -> byDay.add(new DayStat(date, acc.count, acc.revenue,
                rate(acc.count, activeCourts * slotsPerDay))));

        List<CourtStat> byCourt = new ArrayList<>();
        for (Court court : courts) {
            Accumulator acc = perCourt.get(court.getId());
            // Las pistas inactivas solo aparecen si tuvieron reservas en el periodo
            if (court.isActive() || acc.count > 0) {
                byCourt.add(new CourtStat(court.getId(), court.getName(), acc.count, acc.revenue,
                        rate(acc.count, days * slotsPerDay)));
            }
        }

        List<HourStat> byHour = new ArrayList<>();
        perHour.forEach((start, count) -> byHour.add(new HourStat(start, count)));

        BigDecimal averageTicket = total.count == 0 ? BigDecimal.ZERO
                : total.revenue.divide(BigDecimal.valueOf(total.count), 2, RoundingMode.HALF_UP);

        return new StatsResponse(from, to, total.count, cancelled, total.revenue, averageTicket,
                rate(total.count, days * activeCourts * slotsPerDay), byDay, byCourt, byHour);
    }

    /** Tasa entre 0 y 1 redondeada a 4 decimales. */
    private static double rate(long part, long whole) {
        if (whole <= 0) {
            return 0;
        }
        return Math.round((double) part / whole * 10_000) / 10_000.0;
    }

    private static final class Accumulator {
        private long count;
        private BigDecimal revenue = BigDecimal.ZERO;

        void add(BigDecimal price) {
            count++;
            revenue = revenue.add(price);
        }
    }
}
