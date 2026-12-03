package com.derekposadas.padelbooking.booking;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public final class BookingDtos {

    private BookingDtos() {
    }

    public record CreateBookingRequest(
            @NotNull(message = "La pista es obligatoria")
            Long courtId,

            @NotNull(message = "La fecha es obligatoria")
            LocalDate date,

            @NotNull(message = "La hora de inicio es obligatoria")
            @JsonFormat(pattern = "HH:mm")
            LocalTime startTime
    ) {
    }

    public record CourtSummary(Long id, String name, boolean indoor) {
    }

    public record PlayerSummary(Long id, String fullName, String email, String phone) {
    }

    /**
     * @param cancellable el jugador todavía puede cancelarla (confirmada y con margen suficiente)
     * @param past        el turno ya ha empezado o terminado
     */
    public record BookingResponse(
            Long id,
            CourtSummary court,
            PlayerSummary player,
            LocalDate date,
            @JsonFormat(pattern = "HH:mm") LocalTime startTime,
            @JsonFormat(pattern = "HH:mm") LocalTime endTime,
            BigDecimal price,
            BookingStatus status,
            Instant createdAt,
            Instant cancelledAt,
            boolean cancellable,
            boolean past
    ) {
    }
}
