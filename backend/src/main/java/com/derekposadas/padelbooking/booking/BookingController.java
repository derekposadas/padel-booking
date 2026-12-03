package com.derekposadas.padelbooking.booking;

import com.derekposadas.padelbooking.booking.BookingDtos.BookingResponse;
import com.derekposadas.padelbooking.booking.BookingDtos.CreateBookingRequest;
import com.derekposadas.padelbooking.booking.BookingService.BookingScope;
import com.derekposadas.padelbooking.common.ApiException;
import com.derekposadas.padelbooking.security.AuthUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/bookings")
@Tag(name = "Reservas")
@SecurityRequirement(name = "bearerAuth")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Reservar un turno")
    public BookingResponse create(@AuthenticationPrincipal AuthUser user,
                                  @Valid @RequestBody CreateBookingRequest request) {
        return bookingService.create(user, request);
    }

    @GetMapping("/me")
    @Operation(summary = "Mis reservas", description = "scope: upcoming (por defecto), past o all")
    public List<BookingResponse> mine(@AuthenticationPrincipal AuthUser user,
                                      @RequestParam(defaultValue = "upcoming") String scope) {
        BookingScope parsed;
        try {
            parsed = BookingScope.valueOf(scope.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("scope debe ser upcoming, past o all");
        }
        return bookingService.findMine(user, parsed);
    }

    @PostMapping("/{id}/cancel")
    @Operation(summary = "Cancelar una reserva", description = "El jugador puede cancelar las suyas; el admin, cualquiera")
    public BookingResponse cancel(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return bookingService.cancel(user, id);
    }
}
