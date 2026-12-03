package com.derekposadas.padelbooking.availability;

import com.derekposadas.padelbooking.availability.AvailabilityDtos.DayAvailabilityResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/availability")
@Tag(name = "Pistas")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(AvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @GetMapping
    @Operation(summary = "Turnos de cada pista para un día", description = "Incluye el precio de cada turno y si se puede reservar")
    public DayAvailabilityResponse forDate(
            @Parameter(description = "Fecha en formato AAAA-MM-DD", example = "2026-12-24")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return availabilityService.forDate(date);
    }
}
