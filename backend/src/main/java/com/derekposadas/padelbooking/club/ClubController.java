package com.derekposadas.padelbooking.club;

import com.derekposadas.padelbooking.config.BookingProperties;
import com.derekposadas.padelbooking.config.ClubProperties;
import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalTime;

@RestController
@RequestMapping("/api/club")
@Tag(name = "Club")
public class ClubController {

    private final ClubProperties club;
    private final BookingProperties booking;
    private final ClubSchedule schedule;

    public ClubController(ClubProperties club, BookingProperties booking, ClubSchedule schedule) {
        this.club = club;
        this.booking = booking;
        this.schedule = schedule;
    }

    @GetMapping
    @Operation(summary = "Horario y reglas del club", description = "Las apps lo usan para mostrar los límites de reserva")
    public ClubInfoResponse info() {
        return new ClubInfoResponse(club.name(), club.zone().getId(), schedule.today(), club.openingTime(),
                club.closingTime(), club.slotMinutes(), club.peakStart(), booking.maxDaysAhead(),
                booking.maxActivePerUser(), booking.cancelMinHours());
    }

    public record ClubInfoResponse(
            String name,
            String timeZone,
            LocalDate today,
            @JsonFormat(pattern = "HH:mm") LocalTime openingTime,
            @JsonFormat(pattern = "HH:mm") LocalTime closingTime,
            int slotMinutes,
            @JsonFormat(pattern = "HH:mm") LocalTime peakStart,
            int maxDaysAhead,
            int maxActiveBookingsPerUser,
            int cancelMinHours
    ) {
    }
}
