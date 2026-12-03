package com.derekposadas.padelbooking.availability;

import com.derekposadas.padelbooking.court.CourtDtos.CourtResponse;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class AvailabilityDtos {

    private AvailabilityDtos() {
    }

    /**
     * Un turno de una pista.
     *
     * @param booked    hay una reserva confirmada en ese turno
     * @param available se puede reservar ahora mismo (libre, no ha empezado y dentro de la antelación máxima)
     */
    public record SlotResponse(
            @JsonFormat(pattern = "HH:mm") LocalTime start,
            @JsonFormat(pattern = "HH:mm") LocalTime end,
            BigDecimal price,
            boolean peak,
            boolean booked,
            boolean available
    ) {
    }

    public record CourtAvailabilityResponse(CourtResponse court, List<SlotResponse> slots) {
    }

    public record DayAvailabilityResponse(LocalDate date, boolean bookable, List<CourtAvailabilityResponse> courts) {
    }
}
