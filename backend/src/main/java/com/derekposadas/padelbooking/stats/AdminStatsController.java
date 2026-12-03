package com.derekposadas.padelbooking.stats;

import com.derekposadas.padelbooking.club.ClubSchedule;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/stats")
@Tag(name = "Administración - Estadísticas")
@SecurityRequirement(name = "bearerAuth")
public class AdminStatsController {

    private final StatsService statsService;
    private final ClubSchedule schedule;

    public AdminStatsController(StatsService statsService, ClubSchedule schedule) {
        this.statsService = statsService;
        this.schedule = schedule;
    }

    @GetMapping
    @Operation(summary = "Estadísticas del club", description = "Por defecto, los últimos 30 días (incluido hoy)")
    public StatsResponse stats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate end = to != null ? to : schedule.today();
        LocalDate start = from != null ? from : end.minusDays(29);
        return statsService.compute(start, end);
    }
}
