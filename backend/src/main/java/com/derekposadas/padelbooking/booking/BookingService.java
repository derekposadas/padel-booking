package com.derekposadas.padelbooking.booking;

import com.derekposadas.padelbooking.booking.BookingDtos.BookingResponse;
import com.derekposadas.padelbooking.booking.BookingDtos.CourtSummary;
import com.derekposadas.padelbooking.booking.BookingDtos.CreateBookingRequest;
import com.derekposadas.padelbooking.booking.BookingDtos.PlayerSummary;
import com.derekposadas.padelbooking.club.ClubSchedule;
import com.derekposadas.padelbooking.common.ApiException;
import com.derekposadas.padelbooking.config.BookingProperties;
import com.derekposadas.padelbooking.court.Court;
import com.derekposadas.padelbooking.court.CourtRepository;
import com.derekposadas.padelbooking.security.AuthUser;
import com.derekposadas.padelbooking.user.User;
import com.derekposadas.padelbooking.user.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class BookingService {

    private static final int MAX_SEARCH_DAYS = 366;

    private final BookingRepository bookingRepository;
    private final CourtRepository courtRepository;
    private final UserRepository userRepository;
    private final ClubSchedule schedule;
    private final BookingProperties rules;
    private final Clock clock;

    public BookingService(BookingRepository bookingRepository, CourtRepository courtRepository,
                          UserRepository userRepository, ClubSchedule schedule, BookingProperties rules,
                          Clock clock) {
        this.bookingRepository = bookingRepository;
        this.courtRepository = courtRepository;
        this.userRepository = userRepository;
        this.schedule = schedule;
        this.rules = rules;
        this.clock = clock;
    }

    @Transactional
    public BookingResponse create(AuthUser authUser, CreateBookingRequest request) {
        // Bloqueo de la pista: dos reservas simultáneas de la misma pista se procesan en orden
        Court court = courtRepository.findByIdForUpdate(request.courtId())
                .orElseThrow(() -> ApiException.notFound("No existe la pista " + request.courtId()));
        User user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.unauthorized("El usuario del token ya no existe"));

        LocalDate date = request.date();
        LocalTime start = request.startTime();
        validateCanBook(user, court, date, start);

        Booking booking = new Booking(court, user, date, start, schedule.endOf(start),
                schedule.priceFor(court, date, start), clock.instant());
        return toResponse(bookingRepository.saveAndFlush(booking));
    }

    private void validateCanBook(User user, Court court, LocalDate date, LocalTime start) {
        if (!court.isActive()) {
            throw ApiException.businessRule("La pista " + court.getName() + " no está disponible");
        }
        if (!schedule.isValidSlotStart(start)) {
            throw ApiException.businessRule("El turno de las " + start + " no existe en el horario del club");
        }
        if (schedule.hasStarted(date, start)) {
            throw ApiException.businessRule("No se puede reservar un turno que ya ha empezado");
        }
        if (date.isAfter(schedule.today().plusDays(rules.maxDaysAhead()))) {
            throw ApiException.businessRule(
                    "Solo se puede reservar con un máximo de " + rules.maxDaysAhead() + " días de antelación");
        }
        if (bookingRepository.existsByCourtIdAndDateAndStartTimeAndStatus(court.getId(), date, start,
                BookingStatus.CONFIRMED)) {
            throw ApiException.conflict("La pista ya está reservada en ese turno");
        }
        if (bookingRepository.existsByUserIdAndDateAndStartTimeAndStatus(user.getId(), date, start,
                BookingStatus.CONFIRMED)) {
            throw ApiException.conflict("Ya tienes otra reserva en ese turno");
        }
        LocalDateTime now = schedule.now();
        long upcoming = bookingRepository.countUpcomingConfirmed(user.getId(), now.toLocalDate(), now.toLocalTime());
        if (upcoming >= rules.maxActivePerUser()) {
            throw ApiException.businessRule(
                    "Solo puedes tener " + rules.maxActivePerUser() + " reservas pendientes a la vez");
        }
    }

    @Transactional
    public BookingResponse cancel(AuthUser authUser, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> ApiException.notFound("No existe la reserva " + bookingId));
        boolean isOwner = booking.getUser().getId().equals(authUser.id());
        if (!isOwner && !authUser.isAdmin()) {
            throw ApiException.forbidden("No puedes cancelar reservas de otros jugadores");
        }
        if (!booking.isConfirmed()) {
            throw ApiException.conflict("La reserva ya está cancelada");
        }
        if (schedule.hasStarted(booking.getDate(), booking.getStartTime())) {
            throw ApiException.businessRule("No se puede cancelar una reserva que ya ha empezado");
        }
        if (!authUser.isAdmin() && !isWithinCancellationMargin(booking)) {
            throw ApiException.businessRule("Solo se puede cancelar hasta " + rules.cancelMinHours()
                    + " horas antes del inicio. Contacta con el club.");
        }
        booking.cancel(clock.instant());
        return toResponse(booking);
    }

    /** Reservas del jugador: próximas (orden cronológico) o pasadas (de la más reciente a la más antigua). */
    @Transactional(readOnly = true)
    public List<BookingResponse> findMine(AuthUser authUser, BookingScope scope) {
        List<BookingResponse> result = new ArrayList<>();
        for (Booking booking : bookingRepository.findByUserIdOrderByDateAscStartTimeAsc(authUser.id())) {
            boolean past = schedule.hasStarted(booking.getDate(), booking.getStartTime());
            if (scope == BookingScope.ALL || (scope == BookingScope.PAST) == past) {
                result.add(toResponse(booking));
            }
        }
        if (scope == BookingScope.PAST) {
            result.sort(Comparator.comparing(BookingResponse::date).thenComparing(BookingResponse::startTime)
                    .reversed());
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> search(LocalDate from, LocalDate to, Long courtId, BookingStatus status) {
        if (from.isAfter(to)) {
            throw ApiException.badRequest("La fecha 'from' no puede ser posterior a 'to'");
        }
        if (from.plusDays(MAX_SEARCH_DAYS).isBefore(to)) {
            throw ApiException.badRequest("El rango de fechas no puede superar los " + MAX_SEARCH_DAYS + " días");
        }
        List<Specification<Booking>> filters = new ArrayList<>();
        filters.add((root, query, cb) -> cb.between(root.get("date"), from, to));
        if (courtId != null) {
            filters.add((root, query, cb) -> cb.equal(root.get("court").get("id"), courtId));
        }
        if (status != null) {
            filters.add((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        Sort sort = Sort.by("date", "startTime", "court.name");
        return bookingRepository.findAll(Specification.allOf(filters), sort).stream()
                .map(this::toResponse)
                .toList();
    }

    private boolean isWithinCancellationMargin(Booking booking) {
        LocalDateTime start = booking.getDate().atTime(booking.getStartTime());
        return !schedule.now().plusHours(rules.cancelMinHours()).isAfter(start);
    }

    private BookingResponse toResponse(Booking booking) {
        Court court = booking.getCourt();
        User user = booking.getUser();
        boolean past = schedule.hasStarted(booking.getDate(), booking.getStartTime());
        boolean cancellable = booking.isConfirmed() && !past && isWithinCancellationMargin(booking);
        return new BookingResponse(
                booking.getId(),
                new CourtSummary(court.getId(), court.getName(), court.isIndoor()),
                new PlayerSummary(user.getId(), user.getFullName(), user.getEmail(), user.getPhone()),
                booking.getDate(), booking.getStartTime(), booking.getEndTime(), booking.getPrice(),
                booking.getStatus(), booking.getCreatedAt(), booking.getCancelledAt(), cancellable, past);
    }

    public enum BookingScope {
        UPCOMING, PAST, ALL
    }
}
