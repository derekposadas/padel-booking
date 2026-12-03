package com.derekposadas.padelbooking.stats;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Estadísticas del club en un rango de fechas. Las tasas de ocupación van de 0 a 1.
 */
public record StatsResponse(
        LocalDate from,
        LocalDate to,
        long confirmedBookings,
        long cancelledBookings,
        BigDecimal revenue,
        BigDecimal averageTicket,
        double occupancyRate,
        List<DayStat> byDay,
        List<CourtStat> byCourt,
        List<HourStat> byHour
) {

    public record DayStat(LocalDate date, long bookings, BigDecimal revenue, double occupancyRate) {
    }

    public record CourtStat(Long courtId, String courtName, long bookings, BigDecimal revenue,
                            double occupancyRate) {
    }

    public record HourStat(@JsonFormat(pattern = "HH:mm") LocalTime start, long bookings) {
    }
}
