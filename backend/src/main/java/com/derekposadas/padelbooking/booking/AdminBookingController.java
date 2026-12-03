package com.derekposadas.padelbooking.booking;

import com.derekposadas.padelbooking.booking.BookingDtos.BookingResponse;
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
import java.util.List;

@RestController
@RequestMapping("/api/admin/bookings")
@Tag(name = "Administración - Reservas")
@SecurityRequirement(name = "bearerAuth")
public class AdminBookingController {

    private final BookingService bookingService;
    private final ClubSchedule schedule;

    public AdminBookingController(BookingService bookingService, ClubSchedule schedule) {
        this.bookingService = bookingService;
        this.schedule = schedule;
    }

    @GetMapping
    @Operation(summary = "Buscar reservas", description = "Por defecto, desde hoy hasta dentro de 14 días")
    public List<BookingResponse> search(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long courtId,
            @RequestParam(required = false) BookingStatus status) {
        LocalDate start = from != null ? from : schedule.today();
        LocalDate end = to != null ? to : start.plusDays(14);
        return bookingService.search(start, end, courtId, status);
    }
}
