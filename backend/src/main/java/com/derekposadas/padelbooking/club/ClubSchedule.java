package com.derekposadas.padelbooking.club;

import com.derekposadas.padelbooking.config.ClubProperties;
import com.derekposadas.padelbooking.court.Court;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Lógica del horario del club: qué turnos existen, cuáles son de hora punta y cuánto cuestan.
 */
@Component
public class ClubSchedule {

    private final ClubProperties club;
    private final Clock clock;
    private final List<LocalTime> slotStarts;

    public ClubSchedule(ClubProperties club, Clock clock) {
        this.club = club;
        this.clock = clock;
        this.slotStarts = buildSlotStarts(club);
    }

    private static List<LocalTime> buildSlotStarts(ClubProperties club) {
        List<LocalTime> starts = new ArrayList<>();
        LocalTime start = club.openingTime();
        // Se compara en minutos desde medianoche para no tener problemas si un turno acabara a las 00:00
        int closing = club.closingTime().toSecondOfDay() / 60;
        while (start.toSecondOfDay() / 60 + club.slotMinutes() <= closing) {
            starts.add(start);
            LocalTime next = start.plusMinutes(club.slotMinutes());
            if (next.isBefore(start)) {
                break;
            }
            start = next;
        }
        return List.copyOf(starts);
    }

    /** Horas de inicio de todos los turnos de un día (08:00, 09:30, ...). */
    public List<LocalTime> slotStarts() {
        return slotStarts;
    }

    public int slotsPerDay() {
        return slotStarts.size();
    }

    public boolean isValidSlotStart(LocalTime start) {
        return slotStarts.contains(start);
    }

    public LocalTime endOf(LocalTime start) {
        return start.plusMinutes(club.slotMinutes());
    }

    /** Fines de semana todo el día es hora punta; entre semana, a partir de {@code peak-start}. */
    public boolean isPeak(LocalDate date, LocalTime start) {
        DayOfWeek day = date.getDayOfWeek();
        if (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY) {
            return true;
        }
        return !start.isBefore(club.peakStart());
    }

    public BigDecimal priceFor(Court court, LocalDate date, LocalTime start) {
        return isPeak(date, start) ? court.getPeakPrice() : court.getPrice();
    }

    public LocalDate today() {
        return LocalDate.now(clock);
    }

    public LocalDateTime now() {
        return LocalDateTime.now(clock);
    }

    /** ¿El turno ya ha empezado o ha pasado? */
    public boolean hasStarted(LocalDate date, LocalTime start) {
        return !date.atTime(start).isAfter(now());
    }
}
