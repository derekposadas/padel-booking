package com.derekposadas.padelbooking.config;

import com.derekposadas.padelbooking.booking.Booking;
import com.derekposadas.padelbooking.booking.BookingRepository;
import com.derekposadas.padelbooking.club.ClubSchedule;
import com.derekposadas.padelbooking.court.Court;
import com.derekposadas.padelbooking.court.CourtRepository;
import com.derekposadas.padelbooking.user.Role;
import com.derekposadas.padelbooking.user.User;
import com.derekposadas.padelbooking.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Random;

/**
 * Al arrancar crea el administrador del club si no existe y, si {@code padel.demo.enabled=true},
 * rellena la base de datos con jugadores y reservas de ejemplo para que el panel tenga datos que mostrar.
 */
@Component
public class DataInitializer implements ApplicationRunner {

    public static final String DEMO_PLAYER_EMAIL = "jugador@padelbooking.local";
    public static final String DEMO_PLAYER_PASSWORD = "jugador1234";

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final List<String> DEMO_NAMES = List.of(
            "Lucía Martín", "Pablo García", "Marta López", "Javier Sánchez", "Laura Fernández",
            "Sergio Romero", "Ana Torres", "David Navarro", "Carmen Ruiz", "Álvaro Díaz",
            "Elena Moreno", "Hugo Jiménez");

    private final AdminProperties admin;
    private final DemoProperties demo;
    private final UserRepository userRepository;
    private final CourtRepository courtRepository;
    private final BookingRepository bookingRepository;
    private final PasswordEncoder passwordEncoder;
    private final ClubSchedule schedule;
    private final Clock clock;

    public DataInitializer(AdminProperties admin, DemoProperties demo, UserRepository userRepository,
                           CourtRepository courtRepository, BookingRepository bookingRepository,
                           PasswordEncoder passwordEncoder, ClubSchedule schedule, Clock clock) {
        this.admin = admin;
        this.demo = demo;
        this.userRepository = userRepository;
        this.courtRepository = courtRepository;
        this.bookingRepository = bookingRepository;
        this.passwordEncoder = passwordEncoder;
        this.schedule = schedule;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        createAdminIfMissing();
        if (demo.enabled() && userRepository.countByRole(Role.PLAYER) == 0) {
            createDemoData();
        }
    }

    private void createAdminIfMissing() {
        String email = admin.email().trim().toLowerCase(Locale.ROOT);
        if (!userRepository.existsByEmailIgnoreCase(email)) {
            userRepository.save(new User(admin.fullName(), email, null, passwordEncoder.encode(admin.password()),
                    Role.ADMIN, clock.instant()));
            log.info("Administrador creado: {}", email);
        }
    }

    private void createDemoData() {
        Random random = new Random(42);
        Instant now = clock.instant();

        List<User> players = new ArrayList<>();
        players.add(userRepository.save(new User("Jugador Demo", DEMO_PLAYER_EMAIL, "600000000",
                passwordEncoder.encode(DEMO_PLAYER_PASSWORD), Role.PLAYER, now)));
        String demoHash = passwordEncoder.encode("demo1234");
        for (int i = 0; i < DEMO_NAMES.size(); i++) {
            String name = DEMO_NAMES.get(i);
            String email = "jugador" + (i + 1) + "@padelbooking.local";
            players.add(userRepository.save(new User(name, email, "6" + String.format("%08d", 10_000_000 + i * 7919),
                    demoHash, Role.PLAYER, now)));
        }

        List<Court> courts = courtRepository.findByActiveTrueOrderByNameAsc();
        LocalDate today = schedule.today();
        List<Booking> bookings = new ArrayList<>();
        // Historial de 45 días y reservas para la próxima semana. El jugador demo (índice 0) se
        // excluye del reparto aleatorio para controlar exactamente cuántas reservas pendientes tiene.
        for (LocalDate date = today.minusDays(45); !date.isAfter(today.plusDays(7)); date = date.plusDays(1)) {
            boolean future = date.isAfter(today);
            for (Court court : courts) {
                for (LocalTime start : schedule.slotStarts()) {
                    double probability = schedule.isPeak(date, start) ? 0.78 : 0.38;
                    if (future) {
                        probability *= 0.6;
                    }
                    if (random.nextDouble() >= probability) {
                        continue;
                    }
                    User player = players.get(1 + random.nextInt(players.size() - 1));
                    Booking booking = new Booking(court, player, date, start, schedule.endOf(start),
                            schedule.priceFor(court, date, start), now);
                    if (!future && random.nextDouble() < 0.08) {
                        booking.cancel(now);
                    }
                    bookings.add(booking);
                }
            }
        }

        // El jugador demo: dos partidos jugados y dos próximos, en turnos que nadie más ocupa
        User demoPlayer = players.getFirst();
        addDemoPlayerBooking(bookings, courts.getFirst(), demoPlayer, today.minusDays(6), now);
        addDemoPlayerBooking(bookings, courts.getLast(), demoPlayer, today.minusDays(2), now);
        addDemoPlayerBooking(bookings, courts.getFirst(), demoPlayer, today.plusDays(2), now);
        addDemoPlayerBooking(bookings, courts.get(1 % courts.size()), demoPlayer, today.plusDays(4), now);

        bookingRepository.saveAll(bookings);
        log.info("Datos de demostración creados: {} jugadores y {} reservas", players.size(), bookings.size());
    }

    /** Reserva al jugador demo en el primer turno desde las 18:30, quitando la reserva aleatoria si la había. */
    private void addDemoPlayerBooking(List<Booking> bookings, Court court, User player, LocalDate date, Instant now) {
        List<LocalTime> starts = schedule.slotStarts();
        LocalTime start = starts.stream()
                .filter(s -> !s.isBefore(LocalTime.of(18, 30)))
                .findFirst()
                .orElse(starts.getLast());
        bookings.removeIf(b -> b.getCourt() == court && b.getDate().equals(date) && b.getStartTime().equals(start));
        bookings.add(new Booking(court, player, date, start, schedule.endOf(start),
                schedule.priceFor(court, date, start), now));
    }
}
